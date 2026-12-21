"use client";

import { useId, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { formatBendel, type ArchiveItem } from "@/components/arsip-types";
import {
  buildLabelQrPath,
  buildLabelQrValue,
  getLabelCategory,
  getLabelTheme,
  type QrContentMode,
} from "@/lib/label-sik";

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.8cqw] w-[2.8cqw] fill-current">
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H5Z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.8cqw] w-[2.8cqw] fill-current">
      <path d="M3 6h7l2 2h9v11H3z" />
    </svg>
  );
}

function BinderIllustration({ full }: { full: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 180 150" aria-hidden="true" className="h-full w-full">
      <defs>
        <linearGradient id={`binder-blue-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#2C83D8" />
          <stop offset="1" stopColor="#0B4F99" />
        </linearGradient>
        <linearGradient id={`binder-gold-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#F9E98B" />
          <stop offset="1" stopColor="#D49B1A" />
        </linearGradient>
      </defs>
      <path d="M24 34L86 16V128L24 143Z" fill={`url(#binder-blue-${id})`} stroke="#0B2545" strokeWidth="3" />
      <path d="M86 16L146 34V143L86 128Z" fill="#FFFFFF" stroke="#0B2545" strokeWidth="3" />
      <path d="M62 24L116 38V130L62 116Z" fill={`url(#binder-gold-${id})`} stroke="#0B2545" strokeWidth="3" />
      <path d="M116 38L158 25V128L116 130Z" fill={full ? "#70C9C4" : "#FFFFFF"} stroke="#0B2545" strokeWidth="3" />
      <circle cx="47" cy="72" r="5" fill="#0B2545" />
      <circle cx="47" cy="95" r="5" fill="#0B2545" />
      <circle cx="47" cy="118" r="5" fill="#0B2545" />
    </svg>
  );
}

export function LabelSIK({
  record,
  qrMode,
  origin,
}: {
  record: ArchiveItem;
  qrMode: QrContentMode;
  origin: string;
}) {
  const nameRef = useRef<HTMLParagraphElement>(null);
  const theme = getLabelTheme(getLabelCategory(record));
  const qrPath = buildLabelQrPath(
    buildLabelQrValue(qrMode, record, origin),
  );
  const currentYear = 2027;
  const idValue = record.nip || "..........................";
  const isFull = theme.category === "PPPK_PENUH_WAKTU";
  const bendelCode = formatBendel(record.noBendel);

  useLayoutEffect(() => {
    const element = nameRef.current;
    if (!element) return;
    let fontSize = record.nama.length > 22 ? 2.7 : 3.4;
    element.style.fontSize = `${fontSize}cqw`;
    while (
      fontSize > 2.2 &&
      (element.scrollWidth > element.clientWidth ||
        element.scrollHeight > element.clientHeight)
    ) {
      fontSize -= 0.1;
      element.style.fontSize = `${fontSize}cqw`;
    }
  }, [record.nama]);

  return (
    <article
      className="aspect-[2/1] w-full [container-type:inline-size] flex flex-col justify-between overflow-hidden rounded-[2cqw] border border-sky-200 bg-gradient-to-b from-white via-white to-sky-50 font-[Poppins,Montserrat,sans-serif]"
      aria-label={`Label SIK ${record.nama}`}
      style={{
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      <header className="h-[24%] flex items-stretch w-full shrink-0">
        <div className="w-[62%] bg-gradient-to-r from-[#051F4E] via-[#0B4B94] to-[#1272BA] border-b-[0.45cqw] border-[#E0A922] rounded-br-[3.5cqw] px-[2.2cqw] flex items-center gap-[1.5cqw]">
          <div className="w-[6.2cqw] h-[6.2cqw] shrink-0 rounded-full bg-white p-[0.65cqw]">
            <Image
              src="/logo kkp.png"
              alt="Logo KKP"
              width={48}
              height={48}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>
          <div className="text-[1.65cqw] leading-[1.15] font-bold text-white shrink-0">
            <p>KEMENTERIAN KELAUTAN</p>
            <p>DAN PERIKANAN</p>
          </div>
          <span className="w-[0.2cqw] h-[60%] bg-[#E0A922] shrink-0" />
          <div className="text-[1.5cqw] leading-[1.12] font-extrabold text-white/90 whitespace-nowrap">
            <p>SEKRETARIAT DITJEN</p>
            <p>PERIKANAN TANGKAP</p>
          </div>
        </div>

        <div className="w-[38%] bg-white px-[1.8cqw] flex items-center justify-end gap-[1.4cqw]">
          <div className="flex items-center gap-[0.7cqw] min-w-0">
            <span className="flex -skew-x-12 gap-[0.25cqw] shrink-0">
              <i className="h-[3.5cqw] w-[0.7cqw] bg-[#0B4B94]" />
              <i className="h-[3.5cqw] w-[0.7cqw] bg-[#E0A922]" />
            </span>
            <div className="min-w-0">
              <p className="text-[2.5cqw] font-extrabold italic text-[#062458] leading-none whitespace-nowrap">
                SIAP DJPT
              </p>
              <p className="text-[1.05cqw] text-slate-600 leading-tight whitespace-nowrap">
                Sistem Informasi Arsip Pegawai
              </p>
            </div>
          </div>
          <span className="w-[0.18cqw] h-[55%] bg-[#062458]/40 shrink-0" />
          <div className="flex flex-col items-center shrink-0">
            <p className="text-[2.9cqw] font-extrabold text-[#062458] leading-none">
              {currentYear}
            </p>
            <span className="mt-[0.35cqw] h-[0.25cqw] w-[5cqw] rounded-full bg-[#E0A922]" />
          </div>
        </div>
      </header>

      <div className="h-[13%] px-[3cqw] flex items-center justify-center gap-[2cqw] shrink-0">
        <span className="flex-1 h-[0.25cqw] bg-gradient-to-r from-transparent via-[#E0A922] to-[#E0A922]" />
        <div
          className={`px-[3.2cqw] py-[0.5cqw] rounded-full border-[0.3cqw] border-[#E0A922] text-[2.2cqw] font-extrabold tracking-wide whitespace-nowrap flex items-center gap-[1cqw] ${
            theme.category === "PNS"
              ? "bg-white text-[#062458]"
              : "bg-gradient-to-r from-[#052359] to-[#0E56A3] text-white italic"
          }`}
        >
          {theme.category !== "PNS" && <FolderIcon />}
          <span>ARSIP KEPEGAWAIAN</span>
        </div>
        <span className="flex-1 h-[0.25cqw] bg-gradient-to-r from-[#E0A922] via-[#E0A922] to-transparent" />
      </div>

      <div className="flex-1 min-h-0 px-[2.6cqw] py-[0.8cqw] grid grid-cols-[17%_1fr_19%] items-center gap-[1.8cqw]">
        <div className="h-full min-h-0 flex items-center justify-center">
          <div className="w-full h-full max-h-[16cqw] rounded-[1.8cqw] bg-sky-100/70 border border-sky-200 flex items-center justify-center">
            <BinderIllustration full={isFull} />
          </div>
        </div>

        <div className="border-x-[0.2cqw] border-[#062458]/30 px-[2cqw] flex flex-col justify-center gap-[0.9cqw] min-w-0">
          <p ref={nameRef} className="text-[#061D46] font-extrabold leading-[1.15] line-clamp-2">
            {record.nama || "Nama belum tersedia"}
          </p>
          <p
            className={`text-[2.1cqw] font-bold text-[#0A2252] leading-none whitespace-nowrap ${
              isFull
                ? "w-fit bg-sky-100/90 px-[1.2cqw] py-[0.35cqw] rounded-[0.8cqw]"
                : ""
            }`}
          >
            {theme.nipLabel} : {idValue}
          </p>
          <div
            className={`w-fit inline-flex items-center gap-[1cqw] px-[2.2cqw] py-[0.55cqw] rounded-full border-[0.3cqw] border-[#E0A922] text-white font-extrabold text-[1.95cqw] leading-none shadow-sm ${
              theme.category === "PNS"
                ? "bg-gradient-to-r from-[#0A4296] to-[#1A73D4]"
                : theme.category === "PPPK_PENUH_WAKTU"
                  ? "bg-gradient-to-r from-[#171717] to-[#3A3A3A]"
                  : "bg-gradient-to-r from-[#7B0912] to-[#C61A26]"
            }`}
          >
            <PersonIcon />
            {isFull && <span className="w-[0.18cqw] h-[2.5cqw] bg-[#E0A922]" />}
            <span>{theme.badgeLabel}</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center">
          <div className="p-[0.8cqw] rounded-[1.4cqw] border-[0.3cqw] border-[#E0A922] bg-white flex flex-col items-center">
            <svg viewBox="0 0 132 132" aria-label="QR Code" className="w-[12.5cqw] h-[12.5cqw]">
              <path d={qrPath} fill="#0A2252" />
            </svg>
            <span className="mt-[0.5cqw] px-[1.5cqw] py-[0.2cqw] rounded-full bg-[#062458] text-white text-[1.15cqw] font-bold">
              QR CODE
            </span>
          </div>
        </div>
      </div>

      <footer className="h-[20%] px-[3cqw] pb-[0.8cqw] flex items-center justify-center bg-gradient-to-t from-[#062458] via-[#0B4F99]/15 to-transparent border-b-[0.6cqw] border-[#062458] shrink-0">
        <div className="px-[3cqw] py-[0.7cqw] rounded-full bg-white border-[0.3cqw] border-[#E0A922] shadow-sm flex items-center gap-[1.8cqw]">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="w-[3.2cqw] h-[3.2cqw] fill-[#062458]">
            <path d="M3 7h18v12H3zM6 4h12v3H6z" />
          </svg>
          <span className="w-[0.18cqw] h-[3cqw] bg-[#E0A922]" />
          <span className="text-[2.2cqw] font-extrabold text-[#062458]">NO. BENDEL</span>
          <span className="px-[2.4cqw] py-[0.35cqw] rounded-[0.9cqw] -skew-x-12 bg-gradient-to-r from-[#062458] to-[#1167B1] border-[0.25cqw] border-[#E0A922]">
            <span className="inline-block skew-x-12 text-white font-extrabold text-[2.3cqw]">
              {bendelCode}
            </span>
          </span>
        </div>
      </footer>

    </article>
  );
}
