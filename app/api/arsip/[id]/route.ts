import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { updateArsipData } from "@/lib/arsip";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const user = getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: user ? 403 : 401 });
  }
  const { id } = await context.params;
  const currentId = Number(id);
  const body = (await request.json().catch(() => null)) as
    | { nama?: string; nip?: string; bendel?: number | string; kategori?: string; rak?: string; kotak?: string; catatan?: string }
    | null;
  const nama = body?.nama?.trim() ?? "";
  const nip = body?.nip?.trim() ?? "";
  const noBendel = Number(body?.bendel);
  if (!Number.isSafeInteger(currentId) || !nama || !Number.isSafeInteger(noBendel) || noBendel < 1) {
    return NextResponse.json({ error: "Data perbaikan tidak valid." }, { status: 400 });
  }
  if (nip && !/^\d{1,20}$/.test(nip)) {
    return NextResponse.json({ error: "NIP harus berisi angka saja." }, { status: 400 });
  }
  if (!["PNS", "PPPK_PENUH", "PPPK_PARUH", "LAINNYA"].includes(body?.kategori ?? "")) {
    return NextResponse.json({ error: "Kategori pegawai tidak valid." }, { status: 400 });
  }

  const result = await updateArsipData<
    | { error: string; item?: never }
    | { item: import("@/lib/arsip").ArsipRecord; error?: never }
  >((records) => {
    const index = records.findIndex((record) => record.id === currentId);
    if (index < 0) return { records, result: { error: "Data arsip tidak ditemukan." } };
    const duplicate = records.find((record) => record.id !== currentId && record.noBendel === noBendel);
    if (duplicate) {
      return { records, result: { error: `Nomor Bendel [${noBendel}] sudah terdaftar atas nama [${duplicate.nama}]` } };
    }
    const kategori = body?.kategori === "PNS" ? "PNS" : body?.kategori === "LAINNYA" ? "LAINNYA" : "PPPK";
    const pppkType = body?.kategori === "PPPK_PARUH" ? "PARUH_WAKTU" : body?.kategori === "PPPK_PENUH" ? "PENUH_WAKTU" : null;
    const updated = [...records];
    updated[index] = {
      ...records[index],
      id: noBendel,
      noBendel,
      nama,
      nip,
      kategori,
      pppkType,
      statusData: !nip ? "tanpa_nip" : /^\d{18}$/.test(nip) ? "lengkap" : "perlu_cek",
      catatan: body?.catatan?.trim() ?? "",
      rak: body?.rak?.trim() ?? "",
      kotak: body?.kotak?.trim() ?? "",
    };
    return { records: updated, result: { item: updated[index] } };
  });
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  await writeAuditEntry(user.username, "update_record", `Memperbaiki data bendel ${currentId} menjadi ${noBendel}`);
  return NextResponse.json({ item: result.item });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const user = getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: user ? 403 : 401 });
  }
  const { id } = await context.params;
  const currentId = Number(id);
  if (!Number.isSafeInteger(currentId)) {
    return NextResponse.json({ error: "ID arsip tidak valid." }, { status: 400 });
  }
  const result = await updateArsipData((records) => {
    const item = records.find((record) => record.id === currentId);
    if (!item) return { records, result: null };
    return { records: records.filter((record) => record.id !== currentId), result: item };
  });
  if (!result) {
    return NextResponse.json({ error: "Data arsip tidak ditemukan." }, { status: 404 });
  }
  await writeAuditEntry(user.username, "delete_record", `Menghapus ${result.nama}, bendel ${result.noBendel}`);
  return NextResponse.json({ success: true });
}
