"use client";

import { Check } from "lucide-react";

export function CheckChip({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-55 ${
        checked
          ? "border-[#0B2447] bg-[#F5F7FB] font-semibold text-[#0B2447] shadow-2xs"
          : "border-[#E5EAF2] bg-white text-[#6B7A90] hover:border-[#C9A24B] hover:text-[#0B2447]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition ${
          checked
            ? "border-[#0B2447] bg-[#0B2447] text-white"
            : "border-[#CBD5E1] bg-white"
        }`}
      >
        {checked ? <Check className="h-3 w-3 stroke-[3]" /> : null}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
