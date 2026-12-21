import type { LucideIcon } from "lucide-react";

export type StatTone = "blue" | "purple" | "gold" | "green" | "red";

const toneStyles: Record<
  StatTone,
  {
    card: string;
    iconWrap: string;
    value: string;
    pill: string;
    bar: string;
    excelBadge?: string;
  }
> = {
  blue: {
    card: "border-[#93C5FD] bg-gradient-to-b from-white via-[#F7FBFF] to-[#EAF3FF] shadow-[0_8px_20px_rgba(37,99,235,0.12)]",
    iconWrap:
      "bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white shadow-[0_5px_12px_rgba(37,99,235,0.34)]",
    value: "text-[#0B2D6E]",
    pill: "bg-[#DBEAFE] text-[#1D4ED8]",
    bar: "from-[#3B82F6] to-[#1D4ED8]",
  },
  purple: {
    card: "border-[#C4B5FD] bg-gradient-to-b from-white via-[#FAF8FF] to-[#EFEAFF] shadow-[0_8px_20px_rgba(124,58,237,0.12)]",
    iconWrap:
      "bg-gradient-to-br from-[#8B5CF6] to-[#5B21B6] text-white shadow-[0_5px_12px_rgba(124,58,237,0.34)]",
    value: "text-[#4C1D95]",
    pill: "bg-[#EDE9FE] text-[#5B21B6]",
    bar: "from-[#8B5CF6] to-[#5B21B6]",
  },
  gold: {
    card: "border-[#FCD34D] bg-gradient-to-b from-white via-[#FFFDF5] to-[#FEF6DA] shadow-[0_8px_20px_rgba(217,119,6,0.13)]",
    iconWrap:
      "bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-white shadow-[0_5px_12px_rgba(217,119,6,0.34)]",
    value: "text-[#B45309]",
    pill: "bg-[#FEF3C7] text-[#B45309]",
    bar: "from-[#FBBF24] to-[#D97706]",
  },
  green: {
    card: "border-[#6EE7B7] bg-gradient-to-b from-white via-[#F5FFF9] to-[#E3FAEE] shadow-[0_8px_20px_rgba(22,163,74,0.13)]",
    iconWrap:
      "bg-gradient-to-br from-[#22C55E] to-[#15803D] text-white shadow-[0_5px_12px_rgba(22,163,74,0.34)]",
    value: "text-[#15803D]",
    pill: "bg-[#DCFCE7] text-[#166534]",
    bar: "from-[#22C55E] to-[#15803D]",
    excelBadge: "bg-[#16A34A] text-white",
  },
  red: {
    card: "border-[#FCA5A5] bg-gradient-to-b from-white via-[#FFF7F7] to-[#FEE8E8] shadow-[0_8px_20px_rgba(220,38,38,0.13)]",
    iconWrap:
      "bg-gradient-to-br from-[#F87171] to-[#DC2626] text-white shadow-[0_5px_12px_rgba(220,38,38,0.34)]",
    value: "text-[#C81E1E]",
    pill: "bg-[#FEE2E2] text-[#B91C1C]",
    bar: "from-[#F87171] to-[#DC2626]",
    excelBadge: "bg-[#DC2626] text-white",
  },
};

export function StatCard({
  title,
  value,
  caption,
  excelLabel,
  icon: Icon,
  tone = "blue",
  valueClassName,
  captionClassName,
}: {
  title: string;
  value: number;
  caption: string;
  excelLabel?: string;
  icon: LucideIcon;
  tone?: StatTone;
  valueClassName?: string;
  captionClassName?: string;
}) {
  const style = toneStyles[tone];

  return (
    <article
      className={`relative flex flex-col justify-between overflow-hidden rounded-[18px] border px-4 pb-3.5 pt-3.5 transition duration-150 hover:-translate-y-0.5 ${style.card}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${style.iconWrap}`}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold leading-tight text-[#08204D]">
            {title}
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <p
              className={`text-[30px] font-extrabold leading-none tracking-tight ${
                valueClassName ?? style.value
              }`}
            >
              {value.toLocaleString("id-ID")}
            </p>
            {excelLabel && style.excelBadge ? (
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-black shadow-2xs ${style.excelBadge}`}
                >
                  X
                </span>
                <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-bold text-[#475569]">
                  {excelLabel}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-2.5 text-center">
        <span
          className={`inline-flex w-full items-center justify-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
            captionClassName ? `${style.pill} ${captionClassName}` : style.pill
          }`}
        >
          {caption}
        </span>
      </div>

      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${style.bar}`}
      />
    </article>
  );
}
