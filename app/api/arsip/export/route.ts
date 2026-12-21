import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { queryArsipRecords, type ArsipRecord } from "@/lib/arsip";

type ExportCategory = "all" | "pns" | "pppk" | "pppk_penuh" | "pppk_paruh";
type ExportStatus = "all" | "tanpa_nip" | "perlu_cek" | "bermasalah";

const VALID_CATEGORIES = new Set<ExportCategory>([
  "all",
  "pns",
  "pppk",
  "pppk_penuh",
  "pppk_paruh",
]);
const VALID_STATUSES = new Set<ExportStatus>([
  "all",
  "tanpa_nip",
  "perlu_cek",
  "bermasalah",
]);
const VALID_SORTS = new Set([
  "bendel_asc",
  "bendel_desc",
  "nama_asc",
  "nama_desc",
]);

function formatBendelCode(noBendel: number): string {
  return `BENDEL-${String(noBendel).padStart(4, "0")}`;
}

function formatCompactDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function fileNameSlug(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("id-ID")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildFileName(
  category: ExportCategory,
  status: ExportStatus,
  query: string,
): string {
  const categorySlug =
    category === "pppk"
      ? "full-pppk"
      : category === "pppk_penuh"
        ? "pppk-penuh"
        : category === "pppk_paruh"
          ? "pppk-paruh"
          : category;
  const statusSlug =
    status === "bermasalah"
      ? "semua-bermasalah"
      : status === "all"
        ? ""
        : status.replace(/_/g, "-");
  const querySlug = query ? `pencarian-${fileNameSlug(query)}` : "";
  const parts = ["arsip-djpt", categorySlug, statusSlug, querySlug].filter(
    Boolean,
  );
  return `${parts.join("-")}-${formatCompactDate(new Date())}.xlsx`;
}

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401 },
    );
  }

  const rawCategory = (
    request.nextUrl.searchParams.get("kategori") ?? "all"
  ).trim().toLocaleLowerCase("id-ID");
  const rawCategories = request.nextUrl.searchParams.get("categories");
  const rawStatus = (
    request.nextUrl.searchParams.get("status") ?? "all"
  ).trim().toLocaleLowerCase("id-ID");
  const rawSort = (request.nextUrl.searchParams.get("sort") ?? "bendel_asc")
    .trim()
    .toLocaleLowerCase("id-ID");
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const category = VALID_CATEGORIES.has(rawCategory as ExportCategory)
    ? (rawCategory as ExportCategory)
    : null;
  const status = VALID_STATUSES.has(rawStatus as ExportStatus)
    ? (rawStatus as ExportStatus)
    : null;
  const sort = VALID_SORTS.has(rawSort)
    ? (rawSort as
        | "bendel_asc"
        | "bendel_desc"
        | "nama_asc"
        | "nama_desc")
    : "bendel_asc";

  if (!category || !status) {
    return NextResponse.json(
      { error: "Filter ekspor tidak valid." },
      { status: 400 },
    );
  }

  const legacyCategories = rawCategories
    ? rawCategories
        .split(",")
        .map((item) => item.trim().toUpperCase())
        .filter(Boolean)
    : null;
  if (
    legacyCategories &&
    (legacyCategories.length === 0 ||
      legacyCategories.some(
        (item) =>
          !["ALL", "PNS", "PENUH_WAKTU", "PARUH_WAKTU"].includes(item),
      ))
  ) {
    return NextResponse.json(
      { error: "Filter kategori ekspor tidak valid." },
      { status: 400 },
    );
  }

  const kategori =
    category === "pns"
      ? "PNS"
      : category === "pppk" ||
          category === "pppk_penuh" ||
          category === "pppk_paruh"
        ? "PPPK"
        : "ALL";
  const pppkType =
    category === "pppk_penuh"
      ? "PENUH_WAKTU"
      : category === "pppk_paruh"
        ? "PARUH_WAKTU"
        : undefined;

  try {
    const result = await queryArsipRecords({
      query,
      kategori,
      pppkType,
      status:
        status === "bermasalah"
          ? "bermasalah"
          : status === "all"
            ? "ALL"
            : status,
      page: 1,
      limit: 5000,
      sort,
    });
    const filteredLegacy =
      legacyCategories && !legacyCategories.includes("ALL")
        ? result.items.filter((record) =>
            legacyCategories.some((legacyCategory) => {
              if (legacyCategory === "PNS") {
                return record.kategori === "PNS";
              }
              return (
                record.kategori === "PPPK" &&
                record.pppkType === legacyCategory
              );
            }),
          )
        : result.items;
    const sorted = filteredLegacy;

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Arsip Pegawai");
    sheet.columns = [
      { header: "NO", key: "no", width: 8 },
      { header: "NAMA PEGAWAI", key: "nama", width: 36 },
      { header: "NIP", key: "nip", width: 22 },
      { header: "NO. BENDEL", key: "noBendel", width: 16 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B2447" },
    };
    headerRow.height = 24;
    headerRow.alignment = { vertical: "middle" };

    sorted.forEach((record: ArsipRecord, index) => {
      const row = sheet.addRow({
        no: index + 1,
        nama: record.nama,
        nip: record.nip || "-",
        noBendel: formatBendelCode(record.noBendel),
      });
      if (record.kategori === "PPPK" && record.pppkType === "PENUH_WAKTU") {
        row.font = { color: { argb: "FF1D5FE0" } };
      } else if (
        record.kategori === "PPPK" &&
        record.pppkType === "PARUH_WAKTU"
      ) {
        row.font = { color: { argb: "FFD61F26" } };
      }
    });

    const output = Buffer.from(await workbook.xlsx.writeBuffer());
    const fileName = buildFileName(category, status, query);
    await writeAuditEntry(
      user.username,
      "export_excel",
      JSON.stringify({
        filter: { kategori: category, status, q: query },
        count: sorted.length,
      }),
    );

    return new NextResponse(output, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Ekspor Excel gagal.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
