import ExcelJS from "exceljs";
import { read as readXlsx, utils as xlsxUtils } from "xlsx";
import type { ArsipRecord, KategoriArsip, StatusDataArsip } from "@/lib/arsip";
import {
  classifyPppkFontColor,
  getXlsCellColor,
  parseXlsFontColors,
  type XlsCellColorMap,
} from "./xlsColorParserCore.mjs";

export interface ParsedExcelRows {
  records: ArsipRecord[];
  invalid: number;
}

function normalizedHeader(value: string): string {
  return value.toLocaleLowerCase("id-ID").replace(/[^a-z0-9]/g, "");
}

function cellText(cell: ExcelJS.Cell): string {
  if (cell.value === null || cell.value === undefined) return "";
  return String(cell.text ?? cell.value).trim();
}

function numberValue(value: string): number | null {
  const cleaned = value.replace(/[^\d]/g, "");
  const number = Number(cleaned);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function fontColor(cell: ExcelJS.Cell): string {
  const color = cell.font?.color;
  if (typeof color?.argb === "string") {
    return color.argb.toUpperCase().replace(/^#/, "").slice(-6);
  }
  if (typeof color?.theme === "number") {
    return [
      "FFFFFF",
      "000000",
      "EEECE1",
      "1F497D",
      "4F81BD",
      "C0504D",
      "9BBB59",
      "8064A2",
      "4BACC6",
      "F79646",
      "0000FF",
      "800080",
    ][color.theme] ?? "";
  }
  return "";
}

function cellPppkKind(
  cell: ExcelJS.Cell,
  sheetName: string,
  rowNumber: number,
  columnNumber: number,
  xlsColors?: XlsCellColorMap,
): "PARUH_WAKTU" | "PENUH_WAKTU" | null {
  const legacyColor = xlsColors
    ? getXlsCellColor(xlsColors, sheetName, rowNumber - 1, columnNumber - 1)
    : undefined;
  const rgb = fontColor(cell);
  const color =
    legacyColor ??
    (rgb ? { rgb } : null);
  return classifyPppkFontColor(color);
}

function statusFromNip(nip: string): {
  statusData: StatusDataArsip;
  catatan: string;
} {
  if (!nip || /^-+$/.test(nip)) {
    return { statusData: "tanpa_nip", catatan: "NIP belum tersedia di Excel" };
  }
  if (!/^\d{18}$/.test(nip)) {
    return {
      statusData: "perlu_cek",
      catatan: `Format NIP tidak standar (${nip.length} karakter)`,
    };
  }
  return { statusData: "lengkap", catatan: "" };
}

function isPppkSheet(sheetName: string): boolean {
  return normalizedHeader(sheetName).includes("pppk");
}

export async function parseExcelArchive(
  buffer: Buffer,
  fileName = "arsip.xlsx",
  xlsColors?: XlsCellColorMap,
): Promise<ParsedExcelRows> {
  if (/\.xls$/i.test(fileName) && !/\.xlsx$/i.test(fileName)) {
    const legacyColors = parseXlsFontColors(buffer);
    const convertedWorkbook = await convertLegacyWorkbook(buffer);
    return parseExcelArchive(convertedWorkbook, "converted.xlsx", legacyColors);
  }

  const workbook = new ExcelJS.Workbook();
  const workbookData = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(workbookData).set(buffer);
  await workbook.xlsx.load(workbookData);
  const masterSheet =
    workbook.worksheets.find((sheet) =>
      normalizedHeader(sheet.name).includes("nobendel"),
    ) ?? workbook.worksheets[0];
  if (!masterSheet) throw new Error("Workbook tidak memiliki worksheet.");

  const pppkTypeByBendel = new Map<number, "PARUH_WAKTU" | "PENUH_WAKTU">();
  const pppkSheet = workbook.worksheets.find((sheet) =>
    normalizedHeader(sheet.name).includes("labelmappppk"),
  );
  if (pppkSheet) {
    pppkSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const noBendel = numberValue(cellText(row.getCell(8)));
      if (noBendel !== null) {
        pppkTypeByBendel.set(
          noBendel,
          cellPppkKind(row.getCell(4), pppkSheet.name, rowNumber, 4, xlsColors) ??
            "PENUH_WAKTU",
        );
      }
    });
  }
  const headerRowNumber = (() => {
    for (let rowNumber = 1; rowNumber <= Math.min(masterSheet.rowCount, 10); rowNumber++) {
      const values = masterSheet.getRow(rowNumber).values as ExcelJS.CellValue[];
      const headers = values.map((value) =>
        normalizedHeader(value === null || value === undefined ? "" : String(value)),
      );
      if (
        headers.some((value) => value.includes("nama")) &&
        headers.some((value) => value === "nip") &&
        headers.some((value) => value.includes("bendel"))
      ) {
        return rowNumber;
      }
    }
    return 0;
  })();

  const columns = headerRowNumber
    ? (() => {
        const row = masterSheet.getRow(headerRowNumber);
        const found: Record<string, number> = {};
        row.eachCell((cell, columnNumber) => {
          const header = normalizedHeader(cellText(cell));
          if (header.includes("nama")) found.nama = columnNumber;
          else if (header === "nip") found.nip = columnNumber;
          else if (header.includes("bendel")) found.bendel = columnNumber;
          else if (header.includes("kategori") || header.includes("status")) {
            found.kategori = columnNumber;
          } else if (header.includes("rak")) found.rak = columnNumber;
          else if (header.includes("kotak")) found.kotak = columnNumber;
        });
        return {
          nama: found.nama ?? 2,
          nip: found.nip ?? 3,
          bendel: found.bendel ?? 4,
          kategori: found.kategori,
          rak: found.rak,
          kotak: found.kotak,
        };
      })()
    : { nama: 2, nip: 3, bendel: 4, kategori: undefined, rak: undefined, kotak: undefined };

  const firstDataRow = headerRowNumber ? headerRowNumber + 1 : 2;
  const records: ArsipRecord[] = [];
  let invalid = 0;

  masterSheet.eachRow((row, rowNumber) => {
    if (rowNumber < firstDataRow) return;
    const nameCell = row.getCell(columns.nama);
    const nipCell = row.getCell(columns.nip);
    const bendelCell = row.getCell(columns.bendel);
    const nama = cellText(nameCell);
    const nipValue = nipCell.value;
    const nip =
      typeof nipValue === "number"
        ? nipValue.toFixed(0)
        : cellText(nipCell).replace(/\.0$/, "");
    const noBendel = numberValue(cellText(bendelCell));
    if (!nama && !nip && noBendel === null) return;
    if (!nama || noBendel === null) {
      invalid++;
      return;
    }

    const rawCategory = columns.kategori
      ? cellText(row.getCell(columns.kategori)).toLocaleUpperCase("id-ID")
      : "";
    const fontPppkType = cellPppkKind(
      nameCell,
      masterSheet.name,
      rowNumber,
      columns.nama,
      xlsColors,
    );
    const mappedPppkType = pppkTypeByBendel.get(noBendel);
    const isPppk =
      fontPppkType !== null ||
      mappedPppkType !== undefined ||
      isPppkSheet(masterSheet.name);
    const kategori: KategoriArsip = isPppk
      ? "PPPK"
      : rawCategory.includes("LAINNYA")
        ? "LAINNYA"
        : "PNS";
    const pppkType =
      kategori !== "PPPK"
        ? null
        : fontPppkType ??
          mappedPppkType ??
          (rawCategory.includes("PARUH") ? "PARUH_WAKTU" : "PENUH_WAKTU");
    const status =
      typeof nipValue === "number" && nip
        ? {
            statusData: "perlu_cek" as const,
            catatan: "NIP tersimpan sebagai Number di Excel dan perlu diverifikasi",
          }
        : statusFromNip(nip);
    records.push({
      id: noBendel,
      noBendel,
      nama,
      nip: /^-+$/.test(nip) ? "" : nip,
      kategori,
      pppkType,
      statusData: status.statusData,
      duplikatNip: false,
      catatan: status.catatan,
      ...(columns.rak ? { rak: cellText(row.getCell(columns.rak)) } : {}),
      ...(columns.kotak ? { kotak: cellText(row.getCell(columns.kotak)) } : {}),
    });
  });

  return { records, invalid };
}

async function convertLegacyWorkbook(buffer: Buffer): Promise<Buffer> {
  const legacyWorkbook = readXlsx(buffer, {
    type: "buffer",
    cellStyles: true,
    cellFormula: false,
  });
  const workbook = new ExcelJS.Workbook();

  for (const sheetName of legacyWorkbook.SheetNames) {
    const legacySheet = legacyWorkbook.Sheets[sheetName];
    if (!legacySheet) continue;
    const range = legacySheet["!ref"]
      ? xlsxUtils.decode_range(legacySheet["!ref"])
      : { s: { r: 0, c: 0 }, e: { r: -1, c: -1 } };
    const sheet = workbook.addWorksheet(sheetName.slice(0, 31));
    for (let rowIndex = range.s.r; rowIndex <= range.e.r; rowIndex++) {
      for (let columnIndex = range.s.c; columnIndex <= range.e.c; columnIndex++) {
        const address = xlsxUtils.encode_cell({ r: rowIndex, c: columnIndex });
        const cell = legacySheet[address];
        if (!cell || cell.v === undefined || cell.v === null) continue;
        const target = sheet.getCell(rowIndex + 1, columnIndex + 1);
        target.value = cell.v;

        const style = cell.s as
          | { font?: { color?: string | { rgb?: string; argb?: string } } }
          | undefined;
        const color = style?.font?.color;
        const rawColor =
          typeof color === "string"
            ? color
            : color?.argb ?? color?.rgb ?? "";
        const normalizedColor = rawColor.replace(/^#/, "").toUpperCase().slice(-6);
        if (/^[0-9A-F]{6}$/.test(normalizedColor)) {
          target.font = { color: { argb: normalizedColor } };
        }
      }
    }
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function identityKey(record: ArsipRecord): string {
  return record.nip.trim()
    ? `nip:${record.nip.trim()}`
    : `bendel:${record.noBendel}`;
}

function identicalRecords(left: ArsipRecord, right: ArsipRecord): boolean {
  return (
    left.noBendel === right.noBendel &&
    left.nama.trim().toLocaleLowerCase("id-ID") ===
      right.nama.trim().toLocaleLowerCase("id-ID") &&
    left.nip.trim() === right.nip.trim() &&
    left.kategori === right.kategori &&
    (left.pppkType ?? null) === (right.pppkType ?? null) &&
    left.statusData === right.statusData &&
    left.catatan === right.catatan &&
    (left.rak ?? "") === (right.rak ?? "") &&
    (left.kotak ?? "") === (right.kotak ?? "")
  );
}

export function applySmartDiff(
  existing: ArsipRecord[],
  imported: ArsipRecord[],
): {
  records: ArsipRecord[];
  inserted: ArsipRecord[];
  added: number;
  identical: number;
  conflicts: number;
} {
  const byIdentity = new Map<string, ArsipRecord>();
  const occupiedBendels = new Map<number, ArsipRecord>();
  for (const record of existing) {
    byIdentity.set(identityKey(record), record);
    occupiedBendels.set(record.noBendel, record);
  }

  let added = 0;
  let identical = 0;
  let conflicts = 0;
  const inserted: ArsipRecord[] = [];

  for (const record of imported) {
    const matched = byIdentity.get(identityKey(record));
    if (matched) {
      if (identicalRecords(matched, record)) identical++;
      else conflicts++;
      continue;
    }
    const bendelOwner = occupiedBendels.get(record.noBendel);
    if (bendelOwner) {
      if (identicalRecords(bendelOwner, record)) identical++;
      else conflicts++;
      continue;
    }
    const withId = { ...record, id: record.noBendel };
    inserted.push(withId);
    byIdentity.set(identityKey(withId), withId);
    occupiedBendels.set(withId.noBendel, withId);
    added++;
  }

  return {
    records: [...existing, ...inserted].sort((a, b) => a.noBendel - b.noBendel),
    inserted,
    added,
    identical,
    conflicts,
  };
}
