import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  accentTitle,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  accentTitle?: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-row items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C89226]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight tracking-tight text-[#08204D]">
          {title}
          {accentTitle ? (
            <>
              {" "}
              <span className="text-[#1D63ED]">{accentTitle}</span>
            </>
          ) : null}
        </h1>
        <p className="mt-1 text-[14.5px] leading-relaxed text-[#60728D]">
          {subtitle}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
