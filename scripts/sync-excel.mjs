import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import XLSX from "xlsx";
import {
  classifyPppkFontColor,
  getXlsCellColor,
  parseXlsFontColors,
} from "../lib/xlsColorParserCore.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const EXCEL_PATH = path.join(ROOT_DIR, "data", "master_arsip.xls");
const OUTPUT_PATH = path.join(ROOT_DIR, "data", "arsip.json");

function readSheetRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" tidak ditemukan di ${EXCEL_PATH}`);
  }
  const ref = sheet["!ref"];
  if (!ref) return [];

  // Mulai range dari sel A1 (r: 0, c: 0) agar indeks kolom selalu sesuai kolom Excel absolut:
  // index 1 = B (NAMA), index 2 = C (NIP), index 3 = D (NO BENDEL), index 7 = H (NO BENDEL label map)
  const range = XLSX.utils.decode_range(ref);
  range.s.r = 0;
  range.s.c = 0;

  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    range,
    defval: null,
  });
}

function colorForCell(styleWorkbook, xlsColors, sheetName, rowIndex, columnIndex) {
  const legacyColor = xlsColors
    ? getXlsCellColor(xlsColors, sheetName, rowIndex, columnIndex)
    : undefined;
  if (legacyColor) return legacyColor;
  const color = styleWorkbook
    ?.getWorksheet(sheetName)
    ?.getCell(rowIndex + 1, columnIndex + 1).font?.color;
  if (typeof color?.argb === "string") {
    return { rgb: color.argb.toUpperCase().replace(/^#/, "").slice(-6) };
  }
  if (typeof color?.theme === "number") {
    const themeColors = [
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
    ];
    return { rgb: themeColors[color.theme] ?? "" };
  }
  return null;
}

async function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`File Excel tidak ditemukan di: ${EXCEL_PATH}`);
  }

  const source = fs.readFileSync(EXCEL_PATH);
  const isLegacyXls = source.subarray(0, 8).equals(
    Buffer.from("D0CF11E0A1B11AE1", "hex"),
  );
  const xlsColors = isLegacyXls ? parseXlsFontColors(source) : null;
  const workbook = XLSX.read(source, { type: "buffer", raw: true, cellStyles: true });
  let styleWorkbook = null;
  if (!isLegacyXls) {
    styleWorkbook = new ExcelJS.Workbook();
    const arrayBuffer = new ArrayBuffer(source.byteLength);
    new Uint8Array(arrayBuffer).set(source);
    await styleWorkbook.xlsx.load(arrayBuffer);
  }

  const masterRows = readSheetRows(workbook, "no bendel");
  const pppkRows = readSheetRows(workbook, "label map pppk");

  // Kolom D berisi nama dan kolom H berisi nomor bendel pada label map PPPK.
  const pppkTypesByBendel = new Map();
  for (let rowIndex = 1; rowIndex < pppkRows.length; rowIndex++) {
    const row = pppkRows[rowIndex];
    if (!row) continue;
    const value = row[7];
    const noBendel =
      typeof value === "number" ? value : Number(String(value ?? "").trim());
    if (!Number.isFinite(noBendel) || noBendel <= 0) continue;
    const color = colorForCell(
      styleWorkbook,
      xlsColors,
      "label map pppk",
      rowIndex,
      3,
    );
    pppkTypesByBendel.set(
      noBendel,
      classifyPppkFontColor(color) ?? "PENUH_WAKTU",
    );
  }

  const records = [];

  // Baris index 0 adalah header ("NAMA", "NIP", "NO BENDEL")
  for (let i = 1; i < masterRows.length; i++) {
    const row = masterRows[i];
    if (!row) continue;

    const rawNama = row[1];
    const rawNip = row[2];
    const rawNoBendel = row[3];

    // Lewati baris kosong sepenuhnya
    if (
      (rawNama === null || rawNama === undefined || String(rawNama).trim() === "") &&
      (rawNoBendel === null || rawNoBendel === undefined || String(rawNoBendel).trim() === "")
    ) {
      continue;
    }

    const noBendel =
      typeof rawNoBendel === "number"
        ? rawNoBendel
        : Number(String(rawNoBendel).trim());

    if (!Number.isFinite(noBendel)) {
      continue;
    }

    const nama = rawNama === null || rawNama === undefined ? "" : String(rawNama).trim();

    const masterColor = colorForCell(
      styleWorkbook,
      xlsColors,
      "no bendel",
      i,
      1,
    );
    const pppkType =
      classifyPppkFontColor(masterColor) ??
      pppkTypesByBendel.get(noBendel) ??
      null;
    const kategori = pppkType ? "PPPK" : "PNS";

    let nip = "";
    let statusData = "lengkap";
    let catatan = "";

    const isEmptyOrDash =
      rawNip === null ||
      rawNip === undefined ||
      (typeof rawNip === "string" &&
        (rawNip.trim() === "" || /^-+$/.test(rawNip.trim())));

    if (isEmptyOrDash) {
      nip = "";
      statusData = "tanpa_nip";
      catatan = "Belum memiliki NIP di Excel";
    } else if (typeof rawNip === "number") {
      nip = rawNip.toFixed(0);
      statusData = "perlu_cek";
      catatan = "NIP tersimpan sebagai Number di Excel (digit akhir perlu diverifikasi)";
    } else {
      const cleanedNip = String(rawNip).trim();
      if (!/^\d{18}$/.test(cleanedNip)) {
        nip = cleanedNip;
        statusData = "perlu_cek";
        catatan = `Format NIP tidak standar (${cleanedNip.length} karakter, bukan 18 digit angka murni)`;
      } else {
        nip = cleanedNip;
        statusData = "lengkap";
        catatan = "";
      }
    }

    records.push({
      id: noBendel,
      noBendel,
      nama,
      nip,
      kategori,
      pppkType,
      statusData,
      duplikatNip: false,
      catatan,
    });
  }

  // Deteksi NIP 18 digit valid yang muncul lebih dari 1 kali di bendel berbeda
  const nipToBendels = new Map();
  for (const rec of records) {
    if (/^\d{18}$/.test(rec.nip)) {
      if (!nipToBendels.has(rec.nip)) {
        nipToBendels.set(rec.nip, new Set());
      }
      nipToBendels.get(rec.nip).add(rec.noBendel);
    }
  }

  for (const rec of records) {
    if (/^\d{18}$/.test(rec.nip)) {
      const bendelSet = nipToBendels.get(rec.nip);
      if (bendelSet && bendelSet.size > 1) {
        const bendelList = Array.from(bendelSet).sort((a, b) => a - b);
        rec.duplikatNip = true;
        if (rec.statusData === "lengkap") {
          rec.statusData = "perlu_cek";
          rec.catatan = `NIP duplikat: digunakan pada ${bendelList.length} bendel (No. ${bendelList.join(", ")})`;
        } else if (rec.catatan) {
          rec.catatan += `; NIP juga muncul di ${bendelList.length} bendel (No. ${bendelList.join(", ")})`;
        }
      }
    }
  }

  records.sort((a, b) => a.noBendel - b.noBendel);

  const output = {
    updatedAt: new Date().toISOString(),
    total: records.length,
    records,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), "utf8");

  // Ringkasan statistik
  const summary = {
    total: records.length,
    pns: 0,
    pppk: 0,
    pppk_penuh_waktu: 0,
    pppk_paruh_waktu: 0,
    lainnya: 0,
    lengkap: 0,
    tanpa_nip: 0,
    perlu_cek: 0,
    duplikat_nip: 0,
  };

  for (const rec of records) {
    if (rec.kategori === "PNS") summary.pns++;
    else if (rec.kategori === "PPPK") summary.pppk++;
    else summary.lainnya++;
    if (rec.pppkType === "PENUH_WAKTU") summary.pppk_penuh_waktu++;
    else if (rec.pppkType === "PARUH_WAKTU") summary.pppk_paruh_waktu++;

    if (rec.statusData === "lengkap") summary.lengkap++;
    else if (rec.statusData === "tanpa_nip") summary.tanpa_nip++;
    else if (rec.statusData === "perlu_cek") summary.perlu_cek++;

    if (rec.duplikatNip) summary.duplikat_nip++;
  }

  console.log("Sinkronisasi Excel berhasil!");
  console.log(`Output      : ${OUTPUT_PATH}`);
  console.log(`Updated At  : ${output.updatedAt}`);
  console.log(`Total Data  : ${summary.total}`);
  console.log(`- PNS       : ${summary.pns}`);
  console.log(`- PPPK      : ${summary.pppk}`);
  console.log(`  - penuh   : ${summary.pppk_penuh_waktu}`);
  console.log(`  - paruh   : ${summary.pppk_paruh_waktu}`);
  console.log(`- LAINNYA   : ${summary.lainnya}`);
  console.log(`Status Data :`);
  console.log(`- lengkap   : ${summary.lengkap}`);
  console.log(`- tanpa_nip : ${summary.tanpa_nip}`);
  console.log(`- perlu_cek : ${summary.perlu_cek} (termasuk ${summary.duplikat_nip} baris duplikat NIP)`);
}

main().catch((error) => {
  console.error("Sinkronisasi Excel gagal:", error);
  process.exitCode = 1;
});
