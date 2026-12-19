"use client";

import { Trash2 } from "lucide-react";
import type { CategoryFilter } from "@/components/arsip-types";

const CATEGORY_OPTIONS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Semua Data" },
  { value: "PNS", label: "PNS" },
  { value: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { value: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

export function FilterChips({
  activeCategory,
  onSelectCategory,
  onReset,
}: {
  activeCategory: CategoryFilter;
  onSelectCategory: (value: CategoryFilter) => void;
  onReset: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2.5">
      <span className="mr-1 text-sm font-medium text-[#6B7A90]">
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
              className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] focus-visible:ring-offset-1 ${
                active
                  ? "border-[#0B2447] bg-[#0B2447] text-white shadow-xs"
                  : "border-[#E5EAF2] bg-white text-[#0B2447] hover:border-[#0B2447]/35 hover:bg-[#F5F7FB]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="ml-auto inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold text-[#6B7A90] transition duration-150 hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
      >
        <Trash2 className="h-4 w-4" />
        <span>Reset</span>
      </button>
    </div>
  );
}
