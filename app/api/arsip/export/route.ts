import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { getArsipRecords, type ArsipRecord } from "@/lib/arsip";
import { compareBendelAscending } from "@/lib/bendel";

type ExportCategory = "PNS" | "PENUH_WAKTU" | "PARUH_WAKTU";
type ExportColumnKey = "NO" | "NAMA" | "NIP" | "NO_BENDEL" | "KATEGORI" | "CATATAN";
type ExportSortKey = "bendel_asc" | "bendel_desc" | "nama_asc" | "nama_desc";

const VALID_CATEGORIES = new Set<string>([
  "ALL",
  "PNS",
  "PENUH_WAKTU",
  "PARUH_WAKTU",
]);

const VALID_COLUMNS = new Set<ExportColumnKey>([
  "NO",
  "NAMA",
  "NIP",
  "NO_BENDEL",
  "KATEGORI",
  "CATATAN",
]);

const VALID_SORTS = new Set<ExportSortKey>([
  "bendel_asc",
  "bendel_desc",
  "nama_asc",
  "nama_desc",
]);

const COLUMN_DEFS: Record<
  ExportColumnKey,
  { header: string; key: string; width: number }
> = {
  NO: { header: "NO", key: "no", width: 8 },
  NAMA: { header: "NAMA PEGAWAI", key: "nama", width: 36 },
  NIP: { header: "NIP", key: "nip", width: 22 },
  NO_BENDEL: { header: "NO. BENDEL", key: "noBendel", width: 16 },
  KATEGORI: { header: "KATEGORI", key: "kategori", width: 22 },
  CATATAN: { header: "CATATAN", key: "catatan", width: 44 },
};

function formatBendelCode(noBendel: number): string {
  return `BENDEL-${String(noBendel).padStart(4, "0")}`;
}

function formatCategoryLabel(record: ArsipRecord): string {
  if (record.kategori === "PPPK" && record.pppkType) {
    return record.pppkType === "PARUH_WAKTU"
      ? "PPPK Paruh Waktu"
      : "PPPK Penuh Waktu";
  }
  return record.kategori;
}

function formatCompactDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401 },
    );
  }

  const rawCategoriesParam = request.nextUrl.searchParams.get("categories");
  const rawLegacyCategory = request.nextUrl.searchParams.get("kategori");
  const rawColumnsParam = request.nextUrl.searchParams.get("columns");
  const rawSortParam = (
    request.nextUrl.searchParams.get("sort") ?? "bendel_asc"
  ).trim() as ExportSortKey;

  if (!VALID_SORTS.has(rawSortParam)) {
    return NextResponse.json(
      { error: "Parameter urutan ekspor tidak valid." },
      { status: 400 },
    );
  }

  let selectedCategories: ExportCategory[] | "ALL" = "ALL";
  if (rawCategoriesParam) {
    const tokens = rawCategoriesParam
      .split(",")
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);
    if (
      tokens.length === 0 ||
      tokens.some((token) => !VALID_CATEGORIES.has(token))
    ) {
      return NextResponse.json(
        { error: "Kategori ekspor tidak valid." },
        { status: 400 },
      );
    }
    if (!tokens.includes("ALL")) {
      selectedCategories = Array.from(new Set(tokens)) as ExportCategory[];
    }
  } else if (rawLegacyCategory) {
    const normalized = rawLegacyCategory.trim().toUpperCase();
    if (!VALID_CATEGORIES.has(normalized)) {
      return NextResponse.json(
        { error: "Kategori ekspor tidak valid." },
        { status: 400 },
      );
    }
    if (normalized !== "ALL") {
      selectedCategories = [normalized as ExportCategory];
    }
  }

  const isCustomColumnExport = Boolean(rawColumnsParam);
  let selectedColumns: ExportColumnKey[] = [
    "NO",
    "NAMA",
    "NIP",
    "NO_BENDEL",
    "KATEGORI",
    "CATATAN",
  ];
  if (rawColumnsParam) {
    const parsedCols = rawColumnsParam
      .split(",")
      .map((col) => col.trim().toUpperCase() as ExportColumnKey)
      .filter((col) => VALID_COLUMNS.has(col));
    if (parsedCols.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu kolom untuk diekspor." },
        { status: 400 },
      );
    }
    selectedColumns = Array.from(new Set(parsedCols));
  }

  const allRecords = await getArsipRecords();
  const filtered = allRecords.filter((record) => {
    if (selectedCategories === "ALL") return true;
    return selectedCategories.some((cat) => {
      if (cat === "PNS") return record.kategori === "PNS";
      return record.kategori === "PPPK" && record.pppkType === cat;
    });
  });

  const sorted = [...filtered].sort((a, b) => {
    if (rawSortParam === "bendel_desc") {
      return compareBendelAscending(b, a);
    }
    if (rawSortParam === "nama_asc") {
      return (a.nama || "").localeCompare(b.nama || "", "id-ID");
    }
    if (rawSortParam === "nama_desc") {
      return (b.nama || "").localeCompare(a.nama || "", "id-ID");
    }
    return compareBendelAscending(a, b);
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Arsip Pegawai");

  if (isCustomColumnExport) {
    sheet.columns = selectedColumns.map((col) => COLUMN_DEFS[col]);
  } else {
    sheet.columns = [
      { header: "NO", key: "no", width: 8 },
      { header: "Nama Pegawai", key: "nama", width: 36 },
      { header: "NIP", key: "nip", width: 22 },
      { header: "No. Bendel", key: "noBendel", width: 16 },
      { header: "Kategori", key: "kategori", width: 24 },
      { header: "No. Rak", key: "rak", width: 14 },
      { header: "No. Kotak", key: "kotak", width: 14 },
      { header: "Status Data", key: "statusData", width: 18 },
      { header: "Catatan", key: "catatan", width: 44 },
    ];
  }

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B2447" },
  };
  headerRow.height = 24;
  headerRow.alignment = { vertical: "middle" };

  sorted.forEach((record, index) => {
    const rowData: Record<string, string | number> = {
      no: index + 1,
      nama: record.nama,
      nip: record.nip || "-",
      noBendel: formatBendelCode(record.noBendel),
      kategori: formatCategoryLabel(record),
      rak: record.rak ?? "",
      kotak: record.kotak ?? "",
      statusData: record.statusData,
      catatan: record.catatan ?? "",
    };

    const row = sheet.addRow(rowData);

    if (record.kategori === "PPPK" && record.pppkType === "PENUH_WAKTU") {
      row.font = { color: { argb: "FF1D5FE0" } };
    } else if (record.kategori === "PPPK" && record.pppkType === "PARUH_WAKTU") {
      row.font = { color: { argb: "FFD61F26" } };
    }
  });

  const output = Buffer.from(await workbook.xlsx.writeBuffer());
  const fileName = `SIAP_DJPT_Arsip_Pegawai_${formatCompactDate(new Date())}.xlsx`;
  const auditCategory =
    selectedCategories === "ALL" ? "ALL" : selectedCategories.join(",");

  await writeAuditEntry(
    user.username,
    "export_excel",
    `Ekspor ${sorted.length} data, kategori ${auditCategory}, urutan ${rawSortParam}`,
  );

  return new NextResponse(output, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
