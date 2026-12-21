"use client";

import { Trash2, X } from "lucide-react";
import type { CategoryFilter, StatusFilter } from "@/components/arsip-types";

const CATEGORY_OPTIONS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Semua Data" },
  { value: "PNS", label: "PNS" },
  { value: "PPPK", label: "Semua PPPK" },
  { value: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { value: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

const STATUS_LABELS: Record<Exclude<StatusFilter, "ALL">, string> = {
  lengkap: "Arsip Terverifikasi",
  tanpa_nip: "Tanpa NIP",
  perlu_cek: "Perlu Cek",
};

const STATUS_STYLES: Record<Exclude<StatusFilter, "ALL">, string> = {
  lengkap: "border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]",
  tanpa_nip: "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]",
  perlu_cek: "border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]",
};

const STATUS_QUICK_OPTIONS: Array<{
  value: Exclude<StatusFilter, "ALL" | "lengkap">;
  label: string;
}> = [
  { value: "tanpa_nip", label: "Tanpa NIP" },
  { value: "perlu_cek", label: "Perlu Cek" },
];

export function FilterChips({
  activeCategory,
  activeStatus = "ALL",
  onSelectCategory,
  onSelectStatus,
  onClearStatus,
  onReset,
}: {
  activeCategory: CategoryFilter;
  activeStatus?: StatusFilter;
  onSelectCategory: (value: CategoryFilter) => void;
  onSelectStatus?: (value: Exclude<StatusFilter, "ALL" | "lengkap">) => void;
  onClearStatus?: () => void;
  onReset: () => void;
}) {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
      <span className="mr-1 text-xs font-bold uppercase tracking-wider text-[#60728D]">
        Filter cepat
      </span>
      <div className="flex flex-wrap items-center gap-2">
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
                  ? "border-[#1D63ED] bg-gradient-to-b from-[#2470FA] to-[#1551CC] text-white shadow-[0_4px_10px_rgba(29,99,237,0.28)]"
                  : "border-[#DCE6F5] bg-white text-[#08204D] hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
              }`}
            >
              {option.label}
            </button>
          );
        })}

        {STATUS_QUICK_OPTIONS.map((option) => {
          const active = activeStatus === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectStatus?.(option.value)}
              className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? STATUS_STYLES[option.value]
                  : "border-[#DCE6F5] bg-white text-[#08204D] hover:bg-[#EFF6FF]"
              }`}
            >
              {option.label}
            </button>
          );
        })}

        {activeStatus !== "ALL" && (
          <button
            type="button"
            onClick={onClearStatus}
            title="Hapus filter status arsip"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition hover:brightness-95 ${STATUS_STYLES[activeStatus]}`}
          >
            <span>Status: {STATUS_LABELS[activeStatus]}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE6F5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#60728D] transition duration-150 hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED]"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Reset</span>
      </button>
    </div>
  );
}
