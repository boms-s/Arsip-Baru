import {
  categoryLabel,
  type ArchiveItem,
} from "@/components/arsip-types";

export function CategoryBadge({
  record,
  className = "",
}: {
  record: Pick<ArchiveItem, "kategori" | "pppkType">;
  className?: string;
}) {
  const isPns = record.kategori === "PNS";
  const isFullTime = record.pppkType === "PENUH_WAKTU";
  const isPartTime = record.pppkType === "PARUH_WAKTU";

  const toneClass = isPns
    ? "border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]"
    : isFullTime
      ? "border-[#BFD6FF] bg-[#E0EDFF] text-[#1D4ED8]"
      : isPartTime
        ? "border-[#F8B4B4] bg-[#FDE8E8] text-[#C81E1E]"
        : "border-[#E5EAF2] bg-[#F5F7FB] text-[#6B7A90]";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold leading-none sm:text-sm ${toneClass} ${className}`}
    >
      {categoryLabel(record as ArchiveItem)}
    </span>
  );
}

export function StatusPill({
  label,
  tone = "success",
}: {
  label: string;
  tone?: "success" | "warning" | "danger" | "neutral";
}) {
  const styles = {
    success: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
    warning: "bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]",
    danger: "bg-[#FDE8E8] text-[#C81E1E] border-[#F8B4B4]",
    neutral: "bg-[#F5F7FB] text-[#6B7A90] border-[#E5EAF2]",
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${styles[tone]}`}
    >
      {label}
    </span>
  );
}
