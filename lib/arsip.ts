import fs from "node:fs";
import path from "node:path";

export type KategoriArsip = "PNS" | "PPPK" | "LAINNYA";
export type StatusDataArsip = "lengkap" | "tanpa_nip" | "perlu_cek";

export interface ArsipRecord {
  id: number;
  noBendel: number;
  nama: string;
  nip: string;
  kategori: KategoriArsip;
  statusData: StatusDataArsip;
  duplikatNip: boolean;
  catatan: string;
}

export interface ArsipStats {
  total: number;
  pns: number;
  pppk: number;
  lengkap: number;
  tanpaNip: number;
  perluCek: number;
}

export interface ArsipFileData {
  updatedAt: string;
  total: number;
  records: ArsipRecord[];
}

export interface ArsipDataset extends ArsipFileData {
  stats: ArsipStats;
}

const ARSIP_JSON_PATH = path.join(process.cwd(), "data", "arsip.json");

let cachedMtimeMs: number | null = null;
let cachedDataset: ArsipDataset | null = null;

function computeStats(records: ArsipRecord[]): ArsipStats {
  let pns = 0;
  let pppk = 0;
  let lengkap = 0;
  let tanpaNip = 0;
  let perluCek = 0;

  for (const record of records) {
    if (record.kategori === "PNS") pns++;
    else if (record.kategori === "PPPK") pppk++;

    if (record.statusData === "lengkap") lengkap++;
    else if (record.statusData === "tanpa_nip") tanpaNip++;
    else if (record.statusData === "perlu_cek") perluCek++;
  }

  return {
    total: records.length,
    pns,
    pppk,
    lengkap,
    tanpaNip,
    perluCek,
  };
}

export function getArsipData(): ArsipDataset {
  if (!fs.existsSync(ARSIP_JSON_PATH)) {
    throw new Error(
      "File data/arsip.json belum tersedia. Jalankan `npm run sync:excel` terlebih dahulu."
    );
  }

  const stat = fs.statSync(ARSIP_JSON_PATH);

  if (cachedDataset !== null && cachedMtimeMs === stat.mtimeMs) {
    return cachedDataset;
  }

  const rawContent = fs.readFileSync(ARSIP_JSON_PATH, "utf8");
  const parsed = JSON.parse(rawContent) as ArsipFileData;
  const records = Array.isArray(parsed.records) ? parsed.records : [];

  cachedDataset = {
    updatedAt: parsed.updatedAt ?? new Date(stat.mtimeMs).toISOString(),
    total: typeof parsed.total === "number" ? parsed.total : records.length,
    records,
    stats: computeStats(records),
  };
  cachedMtimeMs = stat.mtimeMs;

  return cachedDataset;
}
