import { NextRequest, NextResponse } from "next/server";
import { getArsipData, type ArsipRecord } from "@/lib/arsip";

const VALID_KATEGORI = new Set(["ALL", "PNS", "PPPK"]);
const VALID_STATUS = new Set(["ALL", "lengkap", "tanpa_nip", "perlu_cek"]);

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 50;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

export async function GET(request: NextRequest) {
  try {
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

    const isPureNumber = /^\d+$/.test(rawQuery);
    const bendelQueryMatch = normalizedQuery.match(/^(?:no\.?\s*)?bendel[\s\-:#]*(\d+)$/i);
    const bendelQueryDigits = bendelQueryMatch ? bendelQueryMatch[1] : null;

    let filtered: ArsipRecord[] = dataset.records.filter((item) => {
      if (kategori !== "ALL" && item.kategori !== kategori) {
        return false;
      }

      if (status !== "ALL" && item.statusData !== status) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const bendelStr = String(item.noBendel);

      if (bendelQueryDigits !== null) {
        return (
          bendelStr === bendelQueryDigits ||
          bendelStr.includes(bendelQueryDigits)
        );
      }

      const bendelSpaced = `bendel ${bendelStr}`;
      const bendelHyphen = `bendel-${bendelStr}`;

      return (
        item.nama.toLowerCase().includes(normalizedQuery) ||
        item.nip.toLowerCase().includes(normalizedQuery) ||
        bendelStr.includes(normalizedQuery) ||
        bendelSpaced.includes(normalizedQuery) ||
        bendelHyphen.includes(normalizedQuery)
      );
    });

    if (isPureNumber) {
      const exactBendel = Number(rawQuery);
      filtered = [...filtered].sort((a, b) => {
        const aExactBendel = a.noBendel === exactBendel ? 0 : 1;
        const bExactBendel = b.noBendel === exactBendel ? 0 : 1;
        if (aExactBendel !== bExactBendel) return aExactBendel - bExactBendel;

        const aExactNip = a.nip === rawQuery ? 0 : 1;
        const bExactNip = b.nip === rawQuery ? 0 : 1;
        if (aExactNip !== bExactNip) return aExactNip - bExactNip;

        return a.noBendel - b.noBendel;
      });
    } else if (bendelQueryDigits !== null) {
      const exactBendel = Number(bendelQueryDigits);
      filtered = [...filtered].sort((a, b) => {
        const aExact = a.noBendel === exactBendel ? 0 : 1;
        const bExact = b.noBendel === exactBendel ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return a.noBendel - b.noBendel;
      });
    }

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
