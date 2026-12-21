import type { ArsipRecord, ArsipStats } from "@/lib/arsip";

export type PppkType = "PENUH_WAKTU" | "PARUH_WAKTU" | null;
export type CategoryFilter =
  | "ALL"
  | "PNS"
  | "PPPK"
  | "PENUH_WAKTU"
  | "PARUH_WAKTU";
export type StatusFilter = "ALL" | "lengkap" | "tanpa_nip" | "perlu_cek";

export interface DetailFilterPreset {
  category?: CategoryFilter;
  status?: StatusFilter;
}
export type ViewId =
  | "dashboard"
  | "detail"
  | "labels"
  | "export"
  | "audit"
  | "adminData"
  | "accounts";

export interface ArsipApiResponse {
  updatedAt: string;
  pagination: {
    page: number;
    limit: number;
    totalFiltered: number;
    totalPages: number;
  };
  items: ArsipRecord[];
  stats: ArsipStats;
  error?: string;
}

export interface RecordSearchResult {
  records: ArchiveItem[];
  totalFiltered: number;
  totalPages: number;
  stats?: ArsipStats;
}

export interface ArsipFieldFilters {
  nama?: string;
  nip?: string;
  noBendel?: string;
  bendelFrom?: string;
  bendelTo?: string;
}

export type RecordSearch = (
  query: string,
  category: CategoryFilter,
  page: number,
  limit: number,
  signal: AbortSignal,
  status?: StatusFilter,
  fieldFilters?: ArsipFieldFilters,
) => Promise<RecordSearchResult>;

export type ArsipRecordWithOptionalFields = Omit<
  ArsipRecord,
  "rak" | "kotak" | "pppkType"
> & {
  rak?: string | number | null;
  noRak?: string | number | null;
  nomorRak?: string | number | null;
  kotak?: string | number | null;
  noKotak?: string | number | null;
  nomorKotak?: string | number | null;
  pppkType?: string | null;
  kategoriPppk?: string | null;
  subKategori?: string | null;
}

export interface ArchiveItem extends ArsipRecord {
  rackLabel: string;
  boxLabel: string;
  pppkType: PppkType;
}

export function normalizeArsipRecord(
  input: ArsipRecordWithOptionalFields,
): ArchiveItem {
  const rawRack = input.rak ?? input.noRak ?? input.nomorRak;
  const rawBox = input.kotak ?? input.noKotak ?? input.nomorKotak;
  const explicitPppkType = input.pppkType ?? input.kategoriPppk ?? input.subKategori;
  const pppkType: PppkType =
    input.kategori === "PPPK" &&
    explicitPppkType?.toLocaleUpperCase("id-ID").includes("PARUH")
      ? "PARUH_WAKTU"
      : input.kategori === "PPPK" &&
          explicitPppkType?.toLocaleUpperCase("id-ID").includes("PENUH")
        ? "PENUH_WAKTU"
        : null;

  return {
    ...input,
    rak: rawRack == null ? undefined : String(rawRack).trim(),
    kotak: rawBox == null ? undefined : String(rawBox).trim(),
    rackLabel: rawRack == null ? "" : String(rawRack).trim(),
    boxLabel: rawBox == null ? "" : String(rawBox).trim(),
    pppkType,
  };
}

export function formatNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

export function formatBendel(value: number): string {
  return `BENDEL-${String(value).padStart(4, "0")}`;
}

export function rackValue(item: ArchiveItem): string {
  return item.rackLabel || "—";
}

export function boxValue(item: ArchiveItem): string {
  return item.boxLabel || "—";
}

export function categoryLabel(item: ArchiveItem): string {
  if (item.kategori === "PNS") return "PNS";
  if (item.pppkType === "PENUH_WAKTU") return "PPPK Penuh Waktu";
  if (item.pppkType === "PARUH_WAKTU") return "PPPK Paruh Waktu";
  return item.kategori;
}
