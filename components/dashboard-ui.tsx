import type { ReactNode } from "react";
import Image from "next/image";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#E2E8F0] bg-white shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A78332]">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Avatar({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";
  const sizeClass =
    size === "lg"
      ? "h-20 w-20 text-xl"
      : size === "sm"
        ? "h-9 w-9 text-xs"
        : "h-12 w-12 text-sm";

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border border-[#E8D9B3] bg-[#F8F3E7] font-bold text-[#806321] ${sizeClass}`}
      aria-label={`Avatar ${name}`}
    >
      {initials}
    </div>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Image
        src="/logo-djpt.png"
        alt="Logo Direktorat Jenderal Perikanan Tangkap"
        width={48}
        height={48}
        priority
        className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-0.5"
      />
      {!compact && (
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#0B2545]">
            SIAP DJPT
          </p>
          <p className="truncate text-xs text-slate-500">
            Arsip Kepegawaian
          </p>
        </div>
      )}
    </div>
  );
}
