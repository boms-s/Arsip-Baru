import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import {
  getBendelSequence,
  normalizeBendelNumber,
  type BendelSequenceFilter,
} from "@/lib/bendel";
import {
  createArsipRecord,
  deleteArsipRecordsBulk,
  getArsipRecordByNoBendel,
  getArsipRecords,
  getArsipStats,
  queryArsipRecords,
  type ArsipRecord,
  type KategoriArsip,
  type StatusDataArsip,
} from "@/lib/arsip";

const VALID_KATEGORI = new Set(["ALL", "PNS", "PPPK"]);
const VALID_PPPK_TYPE = new Set(["PENUH_WAKTU", "PARUH_WAKTU"]);
const VALID_STATUS = new Set(["ALL", "lengkap", "tanpa_nip", "perlu_cek"]);
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 5000;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function isUniqueViolation(error: unknown): boolean {
  if (
    error instanceof Error &&
    "code" in error &&
    error.code === "23505"
  ) {
    return true;
  }
  return (
    error instanceof Error &&
    /23505|duplicate key|unique constraint/i.test(error.message)
  );
}

export async function GET(request: NextRequest) {
  try {
    if (!(await getRequestUser(request))) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const rawKategori = (searchParams.get("kategori") ?? "ALL")
      .trim()
      .toUpperCase();
    const rawStatus = (searchParams.get("status") ?? "ALL").trim();
    const rawPppkType = (searchParams.get("pppkType") ?? "").trim().toUpperCase();
    const page = parsePositiveInt(searchParams.get("page"), DEFAULT_PAGE);
    const limit = Math.min(
      parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT),
      MAX_LIMIT,
    );
    const kategori = VALID_KATEGORI.has(rawKategori)
      ? (rawKategori as "ALL" | "PNS" | "PPPK")
      : "ALL";
    const status = VALID_STATUS.has(rawStatus)
      ? (rawStatus as "ALL" | StatusDataArsip)
      : "ALL";

    const action = (searchParams.get("action") ?? "").trim();
    if (action === "bendel-sequence") {
      const sequenceFilter: BendelSequenceFilter = {
        kategori:
          rawKategori === "PNS" || rawKategori === "PPPK"
            ? rawKategori
            : "ALL",
        pppkType: VALID_PPPK_TYPE.has(rawPppkType)
          ? (rawPppkType as "PENUH_WAKTU" | "PARUH_WAKTU")
          : undefined,
      };
      const sequence = getBendelSequence(
        await getArsipRecords(),
        sequenceFilter,
      );
      return NextResponse.json({ ...sequence, updatedAt: new Date().toISOString() });
    }

    if (action === "check-bendel") {
      const noBendel = normalizeBendelNumber(
        searchParams.get("bendel") ?? "",
      );
      if (noBendel === null) {
        return NextResponse.json(
          { error: "Nomor bendel tidak valid." },
          { status: 400 },
        );
      }
      const duplicate = await getArsipRecordByNoBendel(noBendel);
      const suggestion = duplicate
        ? getBendelSequence(await getArsipRecords()).nextNumber
        : undefined;
      return NextResponse.json({
        exists: Boolean(duplicate),
        existingName: duplicate?.nama ?? null,
        suggestion,
      });
    }

    const [stats, result] = await Promise.all([
      getArsipStats(),
      queryArsipRecords({
        query: searchParams.get("q") ?? "",
        nama: searchParams.get("nama") ?? "",
        nip: searchParams.get("nip") ?? "",
        noBendel: searchParams.get("no_bendel") ?? "",
        bendelFrom: searchParams.get("bendel_from") ?? "",
        bendelTo: searchParams.get("bendel_to") ?? "",
        kategori,
        pppkType: VALID_PPPK_TYPE.has(rawPppkType)
          ? (rawPppkType as "PENUH_WAKTU" | "PARUH_WAKTU")
          : undefined,
        status,
        page,
        limit,
      }),
    ]);
    const totalPages =
      result.totalFiltered === 0
        ? 0
        : Math.ceil(result.totalFiltered / limit);

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      stats,
      pagination: {
        page,
        limit,
        totalFiltered: result.totalFiltered,
        totalPages,
      },
      items: result.items,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data arsip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let user: Awaited<ReturnType<typeof getRequestUser>>;
  try {
    user = await getRequestUser(request);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memvalidasi sesi Supabase.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }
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
  const noBendel = normalizeBendelNumber(body?.bendel ?? "");
  const rawKategori = body?.kategori ?? "";

  if (!nama || noBendel === null) {
    return NextResponse.json(
      { error: "Nama pegawai dan nomor bendel positif wajib diisi." },
      { status: 400 },
    );
  }
  if (nip && !/^\d{1,20}$/.test(nip)) {
    return NextResponse.json({ error: "NIP harus berisi angka saja." }, { status: 400 });
  }
  if (!["PNS", "PPPK_PENUH", "PPPK_PARUH", "LAINNYA"].includes(rawKategori)) {
    return NextResponse.json({ error: "Kategori pegawai tidak valid." }, { status: 400 });
  }

  const kategori: KategoriArsip =
    rawKategori === "PNS"
      ? "PNS"
      : rawKategori === "LAINNYA"
        ? "LAINNYA"
        : "PPPK";
  const pppkType =
    rawKategori === "PPPK_PENUH"
      ? "PENUH_WAKTU"
      : rawKategori === "PPPK_PARUH"
        ? "PARUH_WAKTU"
        : null;
  const statusData: StatusDataArsip = !nip
    ? "tanpa_nip"
    : /^\d{18}$/.test(nip)
      ? "lengkap"
      : "perlu_cek";

  let createdRecord: ArsipRecord | null = null;
  try {
    const duplicate = await getArsipRecordByNoBendel(noBendel);
    if (duplicate) {
      return NextResponse.json(
        {
          error: `Nomor Bendel [${noBendel}] sudah terdaftar atas nama [${duplicate.nama}]`,
          suggestion: getBendelSequence(await getArsipRecords()).nextNumber,
        },
        { status: 409 },
      );
    }

    createdRecord = await createArsipRecord({
      noBendel,
      nama,
      nip,
      kategori,
      pppkType,
      statusData,
      duplikatNip: false,
      catatan:
        body?.catatan?.trim() ||
        (statusData === "perlu_cek" ? "Format NIP perlu diverifikasi" : ""),
    });
    await writeAuditEntry(
      user.username,
      "create_record",
      `Menambahkan ${nama}, bendel ${noBendel}`,
    );
    return NextResponse.json({ item: createdRecord }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Data pegawai gagal disimpan ke Supabase.";
    if (createdRecord) {
      return NextResponse.json(
        {
          error: `Data bendel ${createdRecord.noBendel} sudah tersimpan, tetapi proses audit gagal: ${message}`,
          item: createdRecord,
        },
        { status: 500 },
      );
    }
    if (isUniqueViolation(error)) {
      try {
        return NextResponse.json(
          {
            error: `Nomor Bendel [${noBendel}] sudah terdaftar.`,
            suggestion: getBendelSequence(await getArsipRecords()).nextNumber,
          },
          { status: 409 },
        );
      } catch (suggestionError) {
        const message =
          suggestionError instanceof Error
            ? suggestionError.message
            : "Gagal memuat saran nomor bendel.";
        return NextResponse.json({ error: message }, { status: 500 });
      }
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  let user: Awaited<ReturnType<typeof getRequestUser>>;
  try {
    user = await getRequestUser(request);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memvalidasi sesi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json(
      { error: "Akses khusus ADMIN_UTAMA." },
      { status: user ? 403 : 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    ids?: unknown;
  } | null;
  if (!Array.isArray(body?.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu data pegawai untuk dihapus." },
      { status: 400 },
    );
  }
  if (body.ids.length > 200) {
    return NextResponse.json(
      { error: "Maksimal 200 data dapat dihapus sekaligus." },
      { status: 400 },
    );
  }

  const parsedIds = body.ids
    .map((value) => Number(value))
    .filter((value) => Number.isSafeInteger(value) && value > 0);
  if (parsedIds.length === 0) {
    return NextResponse.json(
      { error: "Daftar ID arsip tidak valid." },
      { status: 400 },
    );
  }

  try {
    const deleted = await deleteArsipRecordsBulk(parsedIds);
    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Data arsip yang dipilih tidak ditemukan." },
        { status: 404 },
      );
    }

    const previewBendels = deleted
      .slice(0, 5)
      .map((item) => item.noBendel)
      .join(", ");
    const suffix = deleted.length > 5 ? `, dan ${deleted.length - 5} lainnya` : "";
    await writeAuditEntry(
      user.username,
      "delete_records_bulk",
      `Menghapus ${deleted.length} data arsip (bendel ${previewBendels}${suffix})`,
    );

    return NextResponse.json({
      success: true,
      deletedCount: deleted.length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus data arsip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
