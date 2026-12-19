"use client";

import type { RefObject } from "react";
import { Search, X } from "lucide-react";

export function SearchInput({
  inputRef,
  value,
  onChange,
  onClear,
  placeholder = "Cari nama, NIP, atau No. Bendel...",
  ariaLabel = "Cari arsip pegawai",
}: {
  inputRef?: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B7A90]" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-[52px] w-full rounded-xl border border-[#E5EAF2] bg-white pl-12 pr-11 text-[15px] text-[#0B2447] outline-none transition duration-150 placeholder:text-[#6B7A90]/80 focus:border-[#1D5FE0] focus:ring-4 focus:ring-[#1D5FE0]/10"
      />
      {value && onClear ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Hapus pencarian"
          className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B7A90] transition hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </label>
  );
}
