"use client";

import { ChevronDown, Download, LoaderCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CheckChip } from "@/components/ui/check-chip";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/components/arsip-types";

export type ExportCategoryKey = "PNS" | "PENUH_WAKTU" | "PARUH_WAKTU";
export type ExportColumnKey =
  | "NO"
  | "NAMA"
  | "NIP"
  | "NO_BENDEL"
  | "KATEGORI"
  | "CATATAN";
export type ExportSortKey =
  | "bendel_asc"
  | "bendel_desc"
  | "nama_asc"
  | "nama_desc";

const CATEGORY_ITEMS: Array<{ key: ExportCategoryKey; label: string }> = [
  { key: "PNS", label: "PNS" },
  { key: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { key: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

const COLUMN_ITEMS: Array<{ key: ExportColumnKey; label: string }> = [
  { key: "NO", label: "NO" },
  { key: "NAMA", label: "NAMA" },
  { key: "NIP", label: "NIP" },
  { key: "NO_BENDEL", label: "NO. BENDEL" },
  { key: "KATEGORI", label: "KATEGORI" },
  { key: "CATATAN", label: "CATATAN" },
];

const SORT_OPTIONS: Array<{ value: ExportSortKey; label: string }> = [
  { value: "bendel_asc", label: "Berdasarkan No. Bendel (A-Z)" },
  { value: "bendel_desc", label: "Berdasarkan No. Bendel (Z-A)" },
  { value: "nama_asc", label: "Berdasarkan Nama Pegawai (A-Z)" },
  { value: "nama_desc", label: "Berdasarkan Nama Pegawai (Z-A)" },
];

export function ExportSettingsCard({
  isAllSelected,
  selectedCategories,
  selectedColumns,
  sortBy,
  exportCount,
  busy,
  onSelectAllCategories,
  onToggleCategory,
  onToggleColumn,
  onSortChange,
  onDownload,
}: {
  isAllSelected: boolean;
  selectedCategories: ExportCategoryKey[];
  selectedColumns: ExportColumnKey[];
  sortBy: ExportSortKey;
  exportCount: number;
  busy: boolean;
  onSelectAllCategories: () => void;
  onToggleCategory: (category: ExportCategoryKey) => void;
  onToggleColumn: (column: ExportColumnKey) => void;
  onSortChange: (sort: ExportSortKey) => void;
  onDownload: () => void;
}) {
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-[#C9A24B]">
        PENGATURAN EKSPOR DATA
      </p>

      <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-2">
        <div>
          <p className="text-[14px] font-semibold text-[#0B2447]">
            Filter Kategori
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <CheckChip
              label="Semua Data"
              checked={isAllSelected}
              onChange={onSelectAllCategories}
            />
            {CATEGORY_ITEMS.map((item) => (
              <CheckChip
                key={item.key}
                label={item.label}
                checked={!isAllSelected && selectedCategories.includes(item.key)}
                onChange={() => onToggleCategory(item.key)}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="text-[14px] font-semibold text-[#0B2447]">
            Kolom yang Diekspor
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {COLUMN_ITEMS.map((item) => (
              <CheckChip
                key={item.key}
                label={item.label}
                checked={selectedColumns.includes(item.key)}
                onChange={() => onToggleColumn(item.key)}
              />
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="export-sort-select"
            className="block text-[14px] font-semibold text-[#0B2447]"
          >
            Urutan Data
          </label>
          <div className="relative mt-2.5">
            <select
              id="export-sort-select"
              value={sortBy}
              onChange={(event) =>
                onSortChange(event.target.value as ExportSortKey)
              }
              className="h-12 w-full appearance-none rounded-xl border border-[#E5EAF2] bg-white px-4 pr-10 text-sm font-medium text-[#0B2447] outline-none transition duration-150 focus:border-[#1D5FE0] focus:ring-4 focus:ring-[#1D5FE0]/10"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90]" />
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 rounded-2xl border border-[#E5EAF2] bg-[#FAFBFD] p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-[#0B2447]">
            Jumlah Data Siap Diekspor:
          </p>
          <p className="mt-1 text-sm text-[#6B7A90]">
            <span className="font-semibold text-[#0B2447]">
              {formatNumber(exportCount)}
            </span>{" "}
            baris data arsip kepegawaian.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-[#0B2447]">Format Output:</p>
          <p className="mt-1 text-sm text-[#6B7A90]">Microsoft Excel (.xlsx)</p>
        </div>
      </div>

      <div className="mt-6">
        <Button
          variant="success"
          size="lg"
          disabled={busy || exportCount === 0}
          onClick={onDownload}
          className="w-full sm:w-auto"
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>
            {busy ? "Menyiapkan File Excel..." : "Unduh File Excel (.xlsx)"}
          </span>
        </Button>
      </div>
    </Card>
  );
}
