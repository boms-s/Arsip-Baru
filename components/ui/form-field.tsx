import type { ReactNode } from "react";

export const fieldInputClass =
  "mt-2 h-12 w-full rounded-xl border border-[#E5EAF2] bg-white px-4 text-sm text-[#0B2447] outline-none transition duration-150 placeholder:text-[#6B7A90]/75 focus:border-[#1D5FE0] focus:ring-4 focus:ring-[#1D5FE0]/10 disabled:bg-[#F5F7FB] disabled:text-[#6B7A90]";

export const fieldInputErrorClass =
  "border-[#D61F26] focus:border-[#D61F26] focus:ring-[#D61F26]/15";

export function FormField({
  label,
  htmlFor,
  error,
  errorId,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  errorId?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="block text-[14px] font-semibold text-[#0B2447]"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs font-medium text-[#D61F26]"
        >
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[#6B7A90]">{hint}</p>
      ) : null}
    </div>
  );
}
