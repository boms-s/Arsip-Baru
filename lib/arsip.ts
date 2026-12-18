import { readJsonFile, updateJsonFile } from "@/lib/local-store";
import { compareBendelAscending } from "@/lib/bendel";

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
  rak?: string;
  kotak?: string;
  pppkType?: "PENUH_WAKTU" | "PARUH_WAKTU" | null;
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

const EMPTY_FILE: ArsipFileData = {
  updatedAt: new Date().toISOString(),
  total: 0,
  records: [],
};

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
  const parsed = readJsonFile<ArsipFileData>("arsip.json", EMPTY_FILE);
  const records = Array.isArray(parsed.records)
    ? [...parsed.records].sort(compareBendelAscending)
    : [];
  return {
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    total: records.length,
    records,
    stats: computeStats(records),
  };
}

export async function updateArsipData<T>(
  update: (records: ArsipRecord[]) => { records: ArsipRecord[]; result: T },
): Promise<T> {
  return updateJsonFile<ArsipFileData, T>("arsip.json", EMPTY_FILE, (current) => {
    const next = update(Array.isArray(current.records) ? current.records : []);
    const records = [...next.records].sort(compareBendelAscending);
    const value = {
      updatedAt: new Date().toISOString(),
      total: records.length,
      records,
    };
    return { value, result: next.result };
  });
}
