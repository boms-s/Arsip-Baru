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
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#0B2447] transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>Sebelumnya</span>
      </button>

      {items.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            aria-hidden="true"
            className="flex h-10 min-w-[32px] items-center justify-center px-1 text-sm font-medium text-[#6B7A90]"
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
            className={`flex h-10 min-w-[40px] items-center justify-center rounded-xl border px-3 text-sm font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] ${
              item === safePage
                ? "border-[#0B2447] bg-[#0B2447] text-white shadow-xs"
                : "border-[#E5EAF2] bg-white text-[#0B2447] hover:bg-[#F5F7FB]"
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
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5EAF2] bg-white px-3.5 py-2 text-sm font-medium text-[#0B2447] transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span>Berikutnya</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
