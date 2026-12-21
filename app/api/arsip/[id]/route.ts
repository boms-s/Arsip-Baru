import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import {
  getArsipRecordById,
  getArsipRecordByNoBendel,
  updateArsipRecord,
  deleteArsipRecord,
  type KategoriArsip,
  type StatusDataArsip,
} from "@/lib/arsip";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const user = await getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json(
      { error: "Akses khusus ADMIN_UTAMA." },
      { status: user ? 403 : 401 },
    );
  }
  const { id } = await context.params;
  const currentId = Number(id);
  const body = (await request.json().catch(() => null)) as
    | {
        nama?: string;
        nip?: string;
        bendel?: number | string;
        kategori?: string;
        catatan?: string;
      }
    | null;
  const nama = body?.nama?.trim() ?? "";
  const nip = body?.nip?.trim() ?? "";
  const noBendel = Number(body?.bendel);
  if (
    !Number.isSafeInteger(currentId) ||
    !nama ||
    !Number.isSafeInteger(noBendel) ||
    noBendel < 1
  ) {
    return NextResponse.json(
      { error: "Data perbaikan tidak valid." },
      { status: 400 },
    );
  }
  if (nip && !/^\d{1,20}$/.test(nip)) {
    return NextResponse.json(
      { error: "NIP harus berisi angka saja." },
      { status: 400 },
    );
  }
  if (!["PNS", "PPPK_PENUH", "PPPK_PARUH", "LAINNYA"].includes(body?.kategori ?? "")) {
    return NextResponse.json(
      { error: "Kategori pegawai tidak valid." },
      { status: 400 },
    );
  }

  const kategori: KategoriArsip =
    body?.kategori === "PNS"
      ? "PNS"
      : body?.kategori === "LAINNYA"
        ? "LAINNYA"
        : "PPPK";
  const pppkType =
    body?.kategori === "PPPK_PARUH"
      ? "PARUH_WAKTU"
      : body?.kategori === "PPPK_PENUH"
        ? "PENUH_WAKTU"
        : null;
  const statusData: StatusDataArsip = !nip
    ? "tanpa_nip"
    : /^\d{18}$/.test(nip)
      ? "lengkap"
      : "perlu_cek";

  try {
    const current = await getArsipRecordById(currentId);
    if (!current) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 },
      );
    }
    const duplicate = await getArsipRecordByNoBendel(noBendel);
    if (duplicate && duplicate.id !== currentId) {
      return NextResponse.json(
        {
          error: `Nomor Bendel [${noBendel}] sudah terdaftar atas nama [${duplicate.nama}]`,
        },
        { status: 409 },
      );
    }

    const item = await updateArsipRecord(currentId, {
      noBendel,
      nama,
      nip,
      kategori,
      pppkType,
      statusData,
      duplikatNip: false,
      catatan: body?.catatan?.trim() ?? "",
    });
    if (!item) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 },
      );
    }
    await writeAuditEntry(
      user.username,
      "update_record",
      `Memperbaiki data bendel ${current.noBendel} menjadi ${noBendel}`,
    );
    return NextResponse.json({ item });
  } catch (error) {
    if (error instanceof Error && /23505|duplicate key/i.test(error.message)) {
      return NextResponse.json(
        { error: `Nomor Bendel [${noBendel}] sudah terdaftar.` },
        { status: 409 },
      );
    }
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui data arsip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const user = await getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json(
      { error: "Akses khusus ADMIN_UTAMA." },
      { status: user ? 403 : 401 },
    );
  }
  const { id } = await context.params;
  const currentId = Number(id);
  if (!Number.isSafeInteger(currentId)) {
    return NextResponse.json({ error: "ID arsip tidak valid." }, { status: 400 });
  }
  try {
    const item = await deleteArsipRecord(currentId);
    if (!item) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 },
      );
    }
    await writeAuditEntry(
      user.username,
      "delete_record",
      `Menghapus ${item.nama}, bendel ${item.noBendel}`,
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus data arsip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
