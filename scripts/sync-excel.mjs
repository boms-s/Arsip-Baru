import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import XLSX from "xlsx";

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

function extractBendelSet(rows, colIndex) {
  const bendelSet = new Set();
  for (const row of rows) {
    const val = row[colIndex];
    if (val === null || val === undefined || val === "") continue;
    const num = typeof val === "number" ? val : Number(String(val).trim());
    if (Number.isFinite(num) && num > 0) {
      bendelSet.add(num);
    }
  }
  return bendelSet;
}

function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`File Excel tidak ditemukan di: ${EXCEL_PATH}`);
  }

  const workbook = XLSX.readFile(EXCEL_PATH, { raw: true });

  const masterRows = readSheetRows(workbook, "no bendel");
  const pnsRows = readSheetRows(workbook, "label map pns");
  const pppkRows = readSheetRows(workbook, "label map pppk");

  // Kolom index 7 (kolom H) berisi nomor bendel PNS / PPPK
  const pnsSet = extractBendelSet(pnsRows, 7);
  const pppkSet = extractBendelSet(pppkRows, 7);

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

    let kategori = "LAINNYA";
    if (pnsSet.has(noBendel)) {
      kategori = "PNS";
    } else if (pppkSet.has(noBendel)) {
      kategori = "PPPK";
    }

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
  console.log(`- LAINNYA   : ${summary.lainnya}`);
  console.log(`Status Data :`);
  console.log(`- lengkap   : ${summary.lengkap}`);
  console.log(`- tanpa_nip : ${summary.tanpa_nip}`);
  console.log(`- perlu_cek : ${summary.perlu_cek} (termasuk ${summary.duplikat_nip} baris duplikat NIP)`);
}

main();
