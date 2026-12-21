"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageRange(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages: Array<number | "ellipsis"> = [];
  if (current <= 3) {
    pages.push(1, 2, 3, "ellipsis", total);
  } else if (current >= total - 2) {
    pages.push(1, "ellipsis", total - 2, total - 1, total);
  } else {
    pages.push(1, "ellipsis", current - 1, current, current + 1, "ellipsis", total);
  }
  return pages;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);
  const items = buildPageRange(safePage, safeTotal);

  return (
    <nav
      aria-label="Navigasi halaman tabel"
      className="flex flex-wrap items-center gap-1.5"
    >
      <button
        type="button"
        disabled={disabled || safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#DCE6F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#08204D] transition duration-150 hover:bg-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>Sebelumnya</span>
      </button>

      {items.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            aria-hidden="true"
            className="flex h-9 min-w-[28px] items-center justify-center px-1 text-xs font-semibold text-[#60728D]"
          >
            &hellip;
          </span>
        ) : (
          <button
            key={item}
            type="button"
            disabled={disabled}
            aria-current={item === safePage ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED] ${
              item === safePage
                ? "border-[#1D63ED] bg-gradient-to-b from-[#2470FA] to-[#1551CC] text-white shadow-[0_4px_10px_rgba(29,99,237,0.3)]"
                : "border-[#DCE6F5] bg-white text-[#08204D] hover:bg-[#EEF4FC]"
            }`}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        disabled={disabled || safePage >= safeTotal}
        onClick={() => onPageChange(safePage + 1)}
        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#DCE6F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#08204D] transition duration-150 hover:bg-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span>Berikutnya</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
