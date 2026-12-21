import { compareBendelAscending, extractBendelNumber } from "@/lib/bendel";
import { runLegacyMigrationOnce } from "@/lib/legacy-migration";
import { readJsonFile } from "@/lib/local-store";
import {
  getSupabaseAdminClient,
  SupabaseOperationError,
} from "@/lib/supabase";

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
  photoPath?: string;
  pppkType?: "PENUH_WAKTU" | "PARUH_WAKTU" | null;
}

export interface ArsipStats {
  total: number;
  pns: number;
  pppk: number;
  pppkPenuhWaktu: number;
  pppkParuhWaktu: number;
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

interface EmployeeRow {
  id: string;
  no_bendel_sort: number | null;
  full_name: string | null;
  nama: string;
  nip: string;
  no_bendel: string;
  kategori: KategoriArsip;
  pppk_type: ArsipRecord["pppkType"];
  status_data: StatusDataArsip;
  duplikat_nip: boolean;
  catatan: string;
  no_rak: string | null;
  no_kotak: string | null;
  photo_path: string | null;
  created_at?: string;
  updated_at?: string;
}

const EMPLOYEE_SELECT =
  "id,full_name,nama,nip,no_bendel,no_bendel_sort,kategori,pppk_type,status_data,duplikat_nip,catatan,no_rak,no_kotak,photo_path,created_at,updated_at";
const PAGE_SIZE = 1000;
const IMPORT_CHUNK_SIZE = 500;
const STATS_CACHE_TTL_MS = 45_000;
let legacyEmployeesSeeded: Promise<void> | undefined;
let cachedStats:
  | { value: ArsipStats; expiresAt: number }
  | undefined;
let statsRequest: Promise<ArsipStats> | undefined;
let statsRevision = 0;

function throwDatabaseError(
  operation: string,
  error: { code?: string; message: string },
): never {
  throw new SupabaseOperationError(operation, error);
}

async function ensureLegacyEmployeesSeeded(): Promise<void> {
  if (legacyEmployeesSeeded) return legacyEmployeesSeeded;
  legacyEmployeesSeeded = runLegacyMigrationOnce("employees", async () => {
    const legacy = readJsonFile<ArsipFileData | ArsipRecord[]>("arsip.json", {
      updatedAt: "",
      total: 0,
      records: [],
    });
    const records = Array.isArray(legacy) ? legacy : legacy.records;
    for (let offset = 0; offset < records.length; offset += IMPORT_CHUNK_SIZE) {
      await insertArsipRecordsChunk(
        records.slice(offset, offset + IMPORT_CHUNK_SIZE),
      );
    }
  });
  try {
    await legacyEmployeesSeeded;
  } catch (error) {
    legacyEmployeesSeeded = undefined;
    throw error;
  }
}

export function mapEmployeeRow(row: EmployeeRow): ArsipRecord {
  const noBendel = extractBendelNumber(row.no_bendel);
  return {
    id: noBendel,
    noBendel,
    nama: row.full_name || row.nama,
    nip: row.nip ?? "",
    kategori: row.kategori,
    pppkType: row.pppk_type ?? null,
    statusData: row.status_data,
    duplikatNip: row.duplikat_nip,
    catatan: row.catatan ?? "",
    ...(row.no_rak ? { rak: row.no_rak } : {}),
    ...(row.no_kotak ? { kotak: row.no_kotak } : {}),
    ...(row.photo_path ? { photoPath: row.photo_path } : {}),
  };
}

export function mapArsipRecordToEmployeeRow(
  record: Omit<ArsipRecord, "id">,
) {
  return {
    nama: record.nama,
    full_name: record.nama,
    nip: record.nip,
    no_bendel: String(record.noBendel),
    kategori: record.kategori,
    pppk_type: record.pppkType ?? null,
    status_data: record.statusData,
    duplikat_nip: record.duplikatNip,
    catatan: record.catatan,
    no_rak: record.rak ?? null,
    no_kotak: record.kotak ?? null,
    photo_path: record.photoPath ?? null,
  };
}

function computeStats(records: ArsipRecord[]): ArsipStats {
  let pns = 0;
  let pppk = 0;
  let pppkPenuhWaktu = 0;
  let pppkParuhWaktu = 0;
  let lengkap = 0;
  let tanpaNip = 0;
  let perluCek = 0;

  for (const record of records) {
    if (record.kategori === "PNS") pns++;
    else if (record.kategori === "PPPK") {
      pppk++;
      if (record.pppkType === "PENUH_WAKTU") pppkPenuhWaktu++;
      if (record.pppkType === "PARUH_WAKTU") pppkParuhWaktu++;
    }

    if (record.statusData === "lengkap") lengkap++;
    else if (record.statusData === "tanpa_nip") tanpaNip++;
    else if (record.statusData === "perlu_cek") perluCek++;
  }

  return {
    total: records.length,
    pns,
    pppk,
    pppkPenuhWaktu,
    pppkParuhWaktu,
    lengkap,
    tanpaNip,
    perluCek,
  };
}

export async function getArsipRecords(): Promise<ArsipRecord[]> {
  await ensureLegacyEmployeesSeeded();
  const client = getSupabaseAdminClient();
  const records: ArsipRecord[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from("employees")
      .select(EMPLOYEE_SELECT)
      .order("no_bendel_sort", { ascending: true, nullsFirst: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throwDatabaseError("Gagal membaca data pegawai", error);
    const rows = (data ?? []) as EmployeeRow[];
    records.push(...rows.map(mapEmployeeRow));
    if (rows.length < PAGE_SIZE) break;
  }
  return records.sort(compareBendelAscending);
}

export async function getArsipData(): Promise<ArsipDataset> {
  const records = await getArsipRecords();
  return {
    updatedAt: new Date().toISOString(),
    total: records.length,
    records,
    stats: computeStats(records),
  };
}

export async function getArsipStats(): Promise<ArsipStats> {
  if (cachedStats && cachedStats.expiresAt > Date.now()) {
    return cachedStats.value;
  }
  if (statsRequest) return statsRequest;

  const revision = statsRevision;
  const request = loadArsipStats();
  statsRequest = request;
  try {
    const stats = await request;
    if (revision === statsRevision) {
      cachedStats = {
        value: stats,
        expiresAt: Date.now() + STATS_CACHE_TTL_MS,
      };
    }
    return stats;
  } finally {
    if (statsRequest === request) statsRequest = undefined;
  }
}

export function invalidateArsipStatsCache(): void {
  statsRevision++;
  cachedStats = undefined;
  statsRequest = undefined;
}

async function loadArsipStats(): Promise<ArsipStats> {
  await ensureLegacyEmployeesSeeded();
  const client = getSupabaseAdminClient();
  const count = async (filters: Array<[string, string]> = []) => {
    let query = client.from("employees").select("id", {
      count: "exact",
      head: true,
    });
    for (const [column, value] of filters) query = query.eq(column, value);
    const { count: result, error } = await query;
    if (error) throwDatabaseError("Gagal menghitung statistik arsip", error);
    return result ?? 0;
  };
  const [
    total,
    pns,
    pppk,
    pppkPenuhWaktu,
    pppkParuhWaktu,
    lengkap,
    tanpaNip,
    perluCek,
  ] = await Promise.all([
    count(),
    count([["kategori", "PNS"]]),
    count([["kategori", "PPPK"]]),
    count([
      ["kategori", "PPPK"],
      ["pppk_type", "PENUH_WAKTU"],
    ]),
    count([
      ["kategori", "PPPK"],
      ["pppk_type", "PARUH_WAKTU"],
    ]),
    count([["status_data", "lengkap"]]),
    count([["status_data", "tanpa_nip"]]),
    count([["status_data", "perlu_cek"]]),
  ]);
  return {
    total,
    pns,
    pppk,
    pppkPenuhWaktu,
    pppkParuhWaktu,
    lengkap,
    tanpaNip,
    perluCek,
  };
}

export interface ArsipQuery {
  query: string;
  nama?: string;
  nip?: string;
  noBendel?: string;
  bendelFrom?: string;
  bendelTo?: string;
  kategori: "ALL" | "PNS" | "PPPK";
  pppkType?: "PENUH_WAKTU" | "PARUH_WAKTU";
  status: "ALL" | StatusDataArsip | "bermasalah";
  page: number;
  limit: number;
  sort?: "bendel_asc" | "bendel_desc" | "nama_asc" | "nama_desc";
}

interface ArsipFilterBuilder<T> {
  ilike(column: string, pattern: string): T;
  eq(column: string, value: unknown): T;
  gte(column: string, value: number): T;
  lte(column: string, value: number): T;
  or(filters: string): T;
}

function applyArsipFilters<T extends ArsipFilterBuilder<T>>(
  query: T,
  input: ArsipQuery,
): T {
  let filtered = query;
  const nama = input.nama?.trim();
  const nip = input.nip?.trim();
  const noBendel = input.noBendel?.trim();
  const bendelFrom = Number(input.bendelFrom);
  const bendelTo = Number(input.bendelTo);

  if (nama) filtered = filtered.ilike("nama", `%${nama}%`);
  if (nip) filtered = filtered.ilike("nip", `%${nip}%`);
  if (noBendel) {
    const exactBendel = noBendel.match(
      /^(?:no\.?\s*)?bendel[\s\-:#]*(\d+)$/i,
    )?.[1];
    const numericBendel =
      exactBendel ?? (/^\d+$/.test(noBendel) ? noBendel : null);
    if (numericBendel && Number.isSafeInteger(Number(numericBendel))) {
      filtered = filtered.eq("no_bendel_sort", Number(numericBendel));
    } else {
      filtered = filtered.ilike("no_bendel", `%${noBendel}%`);
    }
    if (
      input.bendelFrom?.trim() &&
      Number.isSafeInteger(bendelFrom) &&
      bendelFrom >= 1
    ) {
      filtered = filtered.gte("no_bendel_sort", bendelFrom);
    }
    if (
      input.bendelTo?.trim() &&
      Number.isSafeInteger(bendelTo) &&
      bendelTo >= 1
    ) {
      filtered = filtered.lte("no_bendel_sort", bendelTo);
    }
  }

  if (input.kategori !== "ALL") {
    filtered = filtered.eq("kategori", input.kategori);
  }
  if (input.pppkType) {
    filtered = filtered.eq("pppk_type", input.pppkType);
  }
  if (input.status !== "ALL") {
    if (input.status === "bermasalah") {
      filtered = filtered.or(
        "status_data.eq.tanpa_nip,status_data.eq.perlu_cek",
      );
    } else {
      filtered = filtered.eq("status_data", input.status);
    }
  }

  const search = input.query.trim();
  if (search) {
    const bendelMatch = search.match(
      /^(?:no\.?\s*)?bendel[\s\-:#]*(\d+)$/i,
    );
    const exactBendel =
      bendelMatch?.[1] ?? (/^\d+$/.test(search) ? search : null);
    const safeText = search.replace(/[^\p{L}\p{N}\s-]/gu, "").trim();
    const searchClauses: string[] = [];
    if (safeText) {
      searchClauses.push(
        `full_name.ilike.%${safeText}%`,
        `nama.ilike.%${safeText}%`,
        `nip.ilike.%${safeText}%`,
        `no_bendel.ilike.%${safeText}%`,
      );
    }
    if (exactBendel && Number.isSafeInteger(Number(exactBendel))) {
      searchClauses.push(`no_bendel_sort.eq.${Number(exactBendel)}`);
    }
    if (searchClauses.length > 0) {
      filtered = filtered.or(searchClauses.join(","));
    } else {
      filtered = filtered.eq("no_bendel_sort", -1);
    }
  }

  return filtered;
}

export async function queryArsipRecords(input: ArsipQuery): Promise<{
  items: ArsipRecord[];
  totalFiltered: number;
}> {
  await ensureLegacyEmployeesSeeded();
  const client = getSupabaseAdminClient();

  const from = (input.page - 1) * input.limit;
  const to = from + input.limit - 1;
  const rows: EmployeeRow[] = [];
  let totalFiltered = 0;
  for (let offset = from; offset <= to; offset += PAGE_SIZE) {
    const end = Math.min(offset + PAGE_SIZE - 1, to);
    const sort = input.sort ?? "bendel_asc";
    const sortColumn =
      sort === "nama_asc" || sort === "nama_desc"
        ? "full_name"
        : "no_bendel_sort";
    const ascending = sort === "bendel_asc" || sort === "nama_asc";
    let query = client
      .from("employees")
      .select(EMPLOYEE_SELECT, { count: "exact" })
      .order(sortColumn, {
        ascending,
        nullsFirst: false,
      });
    query = applyArsipFilters(query, input);

    const { data, error, count } = await query.range(offset, end);
    if (error) throwDatabaseError("Gagal mencari data pegawai", error);
    const pageRows = (data ?? []) as EmployeeRow[];
    rows.push(...pageRows);
    totalFiltered = count ?? totalFiltered;
    if (pageRows.length < end - offset + 1) break;
  }
  return {
    items: rows.map(mapEmployeeRow),
    totalFiltered,
  };
}

export async function getArsipRecordByNoBendel(
  noBendel: number,
): Promise<ArsipRecord | null> {
  await ensureLegacyEmployeesSeeded();
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .select(EMPLOYEE_SELECT)
    .eq("no_bendel_sort", noBendel)
    .maybeSingle();
  if (error) throwDatabaseError("Gagal mencari nomor bendel", error);
  return data ? mapEmployeeRow(data as EmployeeRow) : null;
}

export async function getArsipRecordById(id: number): Promise<ArsipRecord | null> {
  await ensureLegacyEmployeesSeeded();
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .select(EMPLOYEE_SELECT)
    .eq("no_bendel_sort", id)
    .maybeSingle();
  if (error) throwDatabaseError("Gagal mencari data pegawai", error);
  return data ? mapEmployeeRow(data as EmployeeRow) : null;
}

export async function createArsipRecord(
  record: Omit<ArsipRecord, "id">,
): Promise<ArsipRecord> {
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .insert(mapArsipRecordToEmployeeRow(record))
    .select(EMPLOYEE_SELECT)
    .single();
  if (error) throwDatabaseError("Gagal menyimpan data pegawai", error);
  invalidateArsipStatsCache();
  return mapEmployeeRow(data as EmployeeRow);
}

export async function updateArsipRecord(
  id: number,
  record: Omit<ArsipRecord, "id">,
): Promise<ArsipRecord | null> {
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .update({
      ...mapArsipRecordToEmployeeRow(record),
      updated_at: new Date().toISOString(),
    })
    .eq("no_bendel_sort", id)
    .select(EMPLOYEE_SELECT)
    .maybeSingle();
  if (error) throwDatabaseError("Gagal memperbarui data pegawai", error);
  if (data) invalidateArsipStatsCache();
  return data ? mapEmployeeRow(data as EmployeeRow) : null;
}

export async function deleteArsipRecord(id: number): Promise<ArsipRecord | null> {
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .delete()
    .eq("no_bendel_sort", id)
    .select(EMPLOYEE_SELECT)
    .maybeSingle();
  if (error) throwDatabaseError("Gagal menghapus data pegawai", error);
  if (data) invalidateArsipStatsCache();
  return data ? mapEmployeeRow(data as EmployeeRow) : null;
}

export async function deleteArsipRecordsBulk(
  ids: number[],
): Promise<ArsipRecord[]> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0)),
  );
  if (uniqueIds.length === 0) return [];
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .delete()
    .in("no_bendel_sort", uniqueIds)
    .select(EMPLOYEE_SELECT);
  if (error) throwDatabaseError("Gagal menghapus beberapa data pegawai", error);
  const deleted = ((data ?? []) as EmployeeRow[]).map(mapEmployeeRow);
  if (deleted.length > 0) invalidateArsipStatsCache();
  return deleted;
}

export async function insertArsipRecordsChunk(
  records: ArsipRecord[],
): Promise<ArsipRecord[]> {
  if (records.length === 0) return [];
  const { data, error } = await getSupabaseAdminClient()
    .from("employees")
    .upsert(
      records.map((record) => mapArsipRecordToEmployeeRow(record)),
      { onConflict: "no_bendel", ignoreDuplicates: true },
    )
    .select(EMPLOYEE_SELECT);
  if (error) throwDatabaseError("Gagal mengimpor data pegawai", error);
  const inserted = ((data ?? []) as EmployeeRow[]).map(mapEmployeeRow);
  if (inserted.length > 0) invalidateArsipStatsCache();
  return inserted;
}
