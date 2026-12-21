"use client";

import {
  categoryLabel,
  formatBendel,
  type ArchiveItem,
} from "@/components/arsip-types";

export function LabelSIK({ record }: { record: ArchiveItem }) {
  const bendelCode = formatBendel(record.noBendel);

  return (
    <div className="mx-auto w-full max-w-[430px]">
      <article className="printable-label flex aspect-[100/70] w-full flex-col rounded-2xl border border-[#DCE3EE] bg-white px-6 py-4 shadow-[0_6px_22px_rgba(11,36,71,0.06)]">
        <header className="border-b border-[#E5EAF2] pb-2.5 text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#0B2447]">
            KEMENTERIAN KELAUTAN DAN PERIKANAN
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#0B2447]/85">
            Arsip Kepegawaian DJPT
          </p>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center py-2 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7A90]">
            ARSIP SIK PEGAWAI
          </p>
          <h3 className="mt-1 line-clamp-2 text-xl font-bold leading-tight text-[#0B2447] sm:text-2xl">
            {record.nama || "Nama belum tersedia"}
          </h3>
          <p className="mt-1 font-identity text-xs text-[#6B7A90]">
            NIP. {record.nip || "-"}
          </p>

          <span className="mt-2 inline-flex rounded-full border border-[#E5EAF2] bg-[#F1F5F9] px-3 py-0.5 text-[11px] font-semibold text-[#475569]">
            {categoryLabel(record)}
          </span>

          <div className="mt-3 inline-flex items-center rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-5 py-2 font-mono text-sm font-black tracking-wide text-[#92400E] sm:text-base">
            NO. BENDEL: {bendelCode}
          </div>
        </div>
      </article>
    </div>
  );
}
