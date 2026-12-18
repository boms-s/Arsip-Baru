import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { getArsipData, updateArsipData, type ArsipRecord, type KategoriArsip } from "@/lib/arsip";
import { compareBendelAscending, extractBendelNumber } from "@/lib/bendel";

const VALID_KATEGORI = new Set(["ALL", "PNS", "PPPK"]);
const VALID_STATUS = new Set(["ALL", "lengkap", "tanpa_nip", "perlu_cek"]);

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 5000;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

export async function GET(request: NextRequest) {
  try {
    if (!getRequestUser(request)) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }
    const dataset = getArsipData();
    const { searchParams } = request.nextUrl;

    const rawQuery = (searchParams.get("q") ?? "").trim();
    const normalizedQuery = rawQuery.toLowerCase().replace(/\s+/g, " ");

    const rawKategori = (searchParams.get("kategori") ?? "ALL").trim().toUpperCase();
    const kategori = VALID_KATEGORI.has(rawKategori) ? rawKategori : "ALL";

    const rawStatus = (searchParams.get("status") ?? "ALL").trim();
    const status = VALID_STATUS.has(rawStatus) ? rawStatus : "ALL";

    const page = parsePositiveInt(searchParams.get("page"), DEFAULT_PAGE);
    const requestedLimit = parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT);
    const limit = Math.min(requestedLimit, MAX_LIMIT);

    const bendelQueryMatch = normalizedQuery.match(/^(?:no\.?\s*)?bendel[\s\-:#]*(\d+)$/i);
    const bendelQueryDigits = bendelQueryMatch ? bendelQueryMatch[1] : null;

    const filtered: ArsipRecord[] = dataset.records.filter((item) => {
      if (kategori !== "ALL" && item.kategori !== kategori) {
        return false;
      }

      if (status !== "ALL" && item.statusData !== status) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const bendelNumber = extractBendelNumber(item.noBendel);
      const bendelStr = String(bendelNumber);
      const formattedBendel = `bendel-${String(bendelNumber).padStart(4, "0")}`;

      if (bendelQueryDigits !== null) {
        return (
          bendelStr.includes(bendelQueryDigits) ||
          formattedBendel.includes(`bendel-${bendelQueryDigits}`)
        );
      }

      const bendelSpaced = `bendel ${String(bendelNumber).padStart(4, "0")}`;

      return (
        item.nama.toLowerCase().includes(normalizedQuery) ||
        item.nip.toLowerCase().includes(normalizedQuery) ||
        bendelStr.includes(normalizedQuery) ||
        bendelSpaced.includes(normalizedQuery) ||
        formattedBendel.includes(normalizedQuery)
      );
    }).sort(compareBendelAscending);

    const totalFiltered = filtered.length;
    const totalPages = totalFiltered === 0 ? 0 : Math.ceil(totalFiltered / limit);
    const startIndex = (page - 1) * limit;
    const items = filtered.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      updatedAt: dataset.updatedAt,
      stats: dataset.stats,
      pagination: {
        page,
        limit,
        totalFiltered,
        totalPages,
      },
      items,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data arsip";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as
    | {
        nama?: string;
        nip?: string;
        bendel?: number | string;
        kategori?: string;
        rak?: string;
        kotak?: string;
        catatan?: string;
      }
    | null;
  const nama = body?.nama?.trim() ?? "";
  const nip = body?.nip?.trim() ?? "";
  const noBendel = Number(body?.bendel);
  const rawKategori = body?.kategori ?? "";

  if (!nama || !Number.isSafeInteger(noBendel) || noBendel < 1) {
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

  const kategori: KategoriArsip = rawKategori === "PNS"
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
  const statusData = !nip
    ? "tanpa_nip"
    : /^\d{18}$/.test(nip)
      ? "lengkap"
      : "perlu_cek";
  const result = await updateArsipData<
    | { error: string; record?: never }
    | { record: ArsipRecord; error?: never }
  >((records) => {
    const duplicate = records.find((record) => record.noBendel === noBendel);
    if (duplicate) {
      return {
        records,
        result: {
          error: `Nomor Bendel [${noBendel}] sudah terdaftar atas nama [${duplicate.nama}]`,
        },
      };
    }
    const record: ArsipRecord = {
      id: noBendel,
      noBendel,
      nama,
      nip,
      kategori,
      pppkType,
      statusData,
      duplikatNip: false,
      catatan: body?.catatan?.trim() || (statusData === "perlu_cek" ? "Format NIP perlu diverifikasi" : ""),
      ...(body?.rak?.trim() ? { rak: body.rak.trim() } : {}),
      ...(body?.kotak?.trim() ? { kotak: body.kotak.trim() } : {}),
    };
    return { records: [...records, record], result: { record } };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, suggestion: suggestNextBendel(getArsipData().records) },
      { status: 409 },
    );
  }
  await writeAuditEntry(user.username, "create_record", `Menambahkan ${nama}, bendel ${noBendel}`);
  return NextResponse.json({ item: result.record }, { status: 201 });
}

function suggestNextBendel(records: ArsipRecord[]): number {
  const used = new Set(records.map((record) => record.noBendel));
  let candidate = 1;
  while (used.has(candidate)) candidate++;
  return candidate;
}
