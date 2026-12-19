"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import {
  categoryLabel,
  formatBendel,
  type ArchiveItem,
} from "@/components/arsip-types";

export function LabelSIK({ record }: { record: ArchiveItem }) {
  const barcodeRef = useRef<SVGSVGElement>(null);
  const bendelCode = formatBendel(record.noBendel);

  useEffect(() => {
    if (!barcodeRef.current) return;
    try {
      JsBarcode(barcodeRef.current, bendelCode, {
        format: "CODE128",
        displayValue: false,
        lineColor: "#0B2447",
        background: "transparent",
        width: 1.4,
        height: 28,
        margin: 0,
      });
    } catch (error) {
      console.error("Gagal merender barcode Code128.", error);
    }
  }, [bendelCode]);

  return (
    <div className="relative mx-auto w-full max-w-[430px] pt-3">
      <article className="printable-label relative flex aspect-[100/70] w-full flex-col justify-between rounded-2xl border border-[#DCE3EE] bg-white px-6 py-4 shadow-[0_6px_22px_rgba(11,36,71,0.06)]">
        <span className="absolute -top-3 right-4 rounded-md bg-[#1D5FE0] px-3 py-1 text-[11px] font-bold tracking-wider text-white shadow-xs print:right-3 print:top-2">
          ARSIP SIK
        </span>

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

          <div className="mt-2.5 inline-flex items-center rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-4 py-1 text-xs font-extrabold tracking-wide text-[#92400E]">
            NO. BENDEL: {bendelCode}
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[#E5EAF2] pt-2.5">
          <div className="flex max-w-[58%] items-center overflow-hidden">
            <svg
              ref={barcodeRef}
              aria-label={`Barcode Code128 ${bendelCode}`}
              className="h-7 w-auto max-w-full"
            />
          </div>
          <p className="shrink-0 font-mono text-[11px] font-semibold text-[#0B2447]">
            No. Bendel: {bendelCode}
          </p>
        </footer>
      </article>
    </div>
  );
}
