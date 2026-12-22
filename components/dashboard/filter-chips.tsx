"use client";

import {
  AlertTriangle,
  FileWarning,
  Trash2,
  X,
} from "lucide-react";
import type { CategoryFilter, StatusFilter } from "@/components/arsip-types";

const CATEGORY_OPTIONS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Semua Data" },
  { value: "PNS", label: "PNS" },
  { value: "PPPK", label: "Semua PPPK" },
  { value: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { value: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

const STATUS_QUICK_OPTIONS: Array<{
  value: Exclude<StatusFilter, "ALL" | "lengkap">;
  label: string;
  icon: typeof FileWarning;
  idleClass: string;
  activeClass: string;
}> = [
  {
    value: "tanpa_nip",
    label: "Tanpa NIP",
    icon: FileWarning,
    idleClass:
      "border-amber-300 bg-amber-50/60 text-amber-800 hover:bg-amber-100",
    activeClass: "border-amber-500 bg-amber-500 text-white",
  },
  {
    value: "perlu_cek",
    label: "Perlu Cek",
    icon: AlertTriangle,
    idleClass:
      "border-rose-300 bg-rose-50/60 text-rose-800 hover:bg-rose-100",
    activeClass: "border-rose-600 bg-rose-600 text-white",
  },
];

export function FilterChips({
  activeCategory,
  activeStatus = "ALL",
  onSelectCategory,
  onSelectStatus,
  onClearStatus,
  onReset,
  hasActiveFilters,
}: {
  activeCategory: CategoryFilter;
  activeStatus?: StatusFilter;
  onSelectCategory: (value: CategoryFilter) => void;
  onSelectStatus?: (value: Exclude<StatusFilter, "ALL" | "lengkap">) => void;
  onClearStatus?: () => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}) {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-y-2.5 gap-x-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#60728D]">
          KATEGORI
        </span>
        {CATEGORY_OPTIONS.map((option) => {
          const active = activeCategory === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectCategory(option.value)}
              className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-bold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED] focus-visible:ring-offset-1 ${
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-[0_4px_10px_rgba(37,99,235,0.24)]"
                  : "border-[#DCE6F5] bg-white text-[#08204D] hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
              }`}
            >
              {option.label}
            </button>
          );
        })}

      </div>

      <span
        aria-hidden="true"
        className="hidden h-5 w-px bg-slate-200 lg:block"
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#60728D]">
          STATUS DATA
        </span>
        {STATUS_QUICK_OPTIONS.map((option) => {
          const active = activeStatus === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              aria-label={
                active
                  ? `Matikan filter ${option.label}`
                  : `Aktifkan filter ${option.label}`
              }
              onClick={() =>
                active
                  ? onClearStatus?.()
                  : onSelectStatus?.(option.value)
              }
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active ? option.activeClass : option.idleClass
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {option.label}
              {active && <X className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE6F5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#60728D] transition duration-150 hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
