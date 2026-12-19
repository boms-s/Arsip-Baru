import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

export type StatTone = "blue" | "gold" | "red";

const bubbleClasses: Record<StatTone, string> = {
  blue: "bg-[#EEF4FF] text-[#1D5FE0]",
  gold: "bg-[#FEF6E4] text-[#C9A24B]",
  red: "bg-[#FEECEC] text-[#D61F26]",
};

export function StatCard({
  title,
  value,
  caption,
  icon: Icon,
  tone = "blue",
  valueClassName = "text-[#0B2447]",
  captionClassName = "text-[#6B7A90]",
}: {
  title: string;
  value: number;
  caption: string;
  icon: LucideIcon;
  tone?: StatTone;
  valueClassName?: string;
  captionClassName?: string;
}) {
  return (
    <Card className="p-6 transition duration-150 hover:shadow-[0_6px_20px_rgba(11,36,71,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] font-semibold leading-snug text-[#0B2447]">
          {title}
        </p>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bubbleClasses[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p
        className={`mt-4 text-[44px] font-bold leading-none tracking-tight sm:text-[52px] ${valueClassName}`}
      >
        {value.toLocaleString("id-ID")}
      </p>
      <p className={`mt-3 text-sm font-medium ${captionClassName}`}>
        {caption}
      </p>
    </Card>
  );
}
