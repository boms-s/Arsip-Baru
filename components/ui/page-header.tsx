import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#C9A24B] sm:text-[14px]">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#0B2447] sm:text-[40px] sm:leading-[1.15]">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-base text-[#6B7A90] sm:text-[18px] sm:leading-relaxed">
          {subtitle}
        </p>
      </div>
      {action ? <div className="w-full shrink-0 sm:w-auto">{action}</div> : null}
    </div>
  );
}
