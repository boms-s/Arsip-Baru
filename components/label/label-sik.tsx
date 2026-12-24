"use client";

import {
  memo,
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
} from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { formatBendel, type ArchiveItem } from "@/components/arsip-types";
import { APP_YEAR } from "@/lib/app-config";
import {
  buildLabelQrPath,
  buildLabelQrValue,
  getLabelCategory,
  getLabelTheme,
  type QrContentMode,
} from "@/lib/label-sik";
import {
  BUNDEL_PNS,
  BUNDEL_PPPK,
  type BundlePreset,
} from "@/lib/label-presets";

export interface LabelEmployee {
  nama: string;
  nip: string;
  kategori: "PNS" | "PPPK";
  pppk_type: "PENUH_WAKTU" | "PARUH_WAKTU" | null;
  no_bendel: number | string;
  foto_url?: string;
}

type BundlePrintStyle = CSSProperties & {
  "--bundle-width": string;
  "--bundle-height": string;
  "--front-width": string;
  "--front-height": string;
  "--spine-width": string;
  "--spine-height": string;
  "--bundle-gap": string;
  "--bundle-bleed": string;
  "--bundle-line": string;
  "--category-accent": string;
  "--front-grow": number;
  "--spine-grow": number;
  "--fold-gutter": string;
  "--spine-accent-width": string;
};

function getBundleCategory(employee: LabelEmployee) {
  if (employee.kategori !== "PPPK") return "PNS" as const;
  return employee.pppk_type === "PARUH_WAKTU"
    ? ("PPPK_PARUH_WAKTU" as const)
    : ("PPPK_PENUH_WAKTU" as const);
}

function formatBundleNumber(value: number | string): string {
  const digits = String(value).replace(/\D/g, "");
  const number = Number.parseInt(digits, 10);
  return String(Number.isNaN(number) ? 0 : number).padStart(4, "0");
}

function PersonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[2.8cqw] w-[2.8cqw] fill-current"
    >
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0H5Z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[2.8cqw] w-[2.8cqw] fill-current"
    >
      <path d="M3 6h7l2 2h9v11H3z" />
    </svg>
  );
}

function BinderIllustration() {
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
      <path
        d="M24 34L86 16V128L24 143Z"
        fill={`url(#binder-blue-${id})`}
        stroke="#0B2545"
        strokeWidth="3"
      />
      <path
        d="M86 16L146 34V143L86 128Z"
        fill="#FFFFFF"
        stroke="#0B2545"
        strokeWidth="3"
      />
      <path
        d="M62 24L116 38V130L62 116Z"
        fill={`url(#binder-gold-${id})`}
        stroke="#0B2545"
        strokeWidth="3"
      />
      <path
        d="M116 38L158 25V128L116 130Z"
        fill="#FFFFFF"
        stroke="#0B2545"
        strokeWidth="3"
      />
      <circle cx="47" cy="72" r="5" fill="#0B2545" />
      <circle cx="47" cy="95" r="5" fill="#0B2545" />
      <circle cx="47" cy="118" r="5" fill="#0B2545" />
    </svg>
  );
}

function LabelSIKPrint({
  record,
  employee,
  theme,
  previewScale,
  bundlePreset,
  fullWidth,
}: {
  record: ArchiveItem;
  employee?: LabelEmployee;
  theme: ReturnType<typeof getLabelTheme>;
  previewScale?: number;
  bundlePreset?: BundlePreset;
  fullWidth?: boolean;
}) {
  const nameRef = useRef<HTMLParagraphElement>(null);
  const identityRef = useRef<HTMLParagraphElement>(null);
  const bendelRef = useRef<HTMLElement>(null);
  const source: LabelEmployee = employee ?? {
    nama: record.nama,
    nip: record.nip,
    kategori: record.kategori === "PPPK" ? "PPPK" : "PNS",
    pppk_type: record.pppkType,
    no_bendel: record.noBendel,
  };
  const activePreset =
    bundlePreset ??
    (source.kategori === "PPPK" ? BUNDEL_PPPK : BUNDEL_PNS);
  const isHorizontalSpine =
    activePreset.spineWidthMm >= activePreset.spineHeightMm;
  const categoryAccent =
    source.kategori === "PPPK" ? "is-pppk" : "is-pns";
  const bundleWidth =
    activePreset.frontWidthMm +
    activePreset.spineWidthMm +
    activePreset.gapMm +
    activePreset.bleedMm * 2;
  const bundleHeight =
    Math.max(
      activePreset.frontHeightMm,
      activePreset.spineHeightMm,
    ) +
    activePreset.bleedMm * 2;
  const bundleStyle: BundlePrintStyle = {
    "--bundle-width": `${bundleWidth}mm`,
    "--bundle-height": `${bundleHeight}mm`,
    "--front-width": `${activePreset.frontWidthMm}mm`,
    "--front-height": `${activePreset.frontHeightMm}mm`,
    "--spine-width": `${activePreset.spineWidthMm}mm`,
    "--spine-height": `${activePreset.spineHeightMm}mm`,
    "--bundle-gap": `${activePreset.gapMm}mm`,
    "--bundle-bleed": `${activePreset.bleedMm}mm`,
    "--bundle-line": activePreset.lineColor,
    "--category-accent": activePreset.lineColor,
    "--front-grow": activePreset.frontWidthMm,
    "--spine-grow": activePreset.spineWidthMm,
    "--fold-gutter": `${activePreset.foldGutterMm}mm`,
    "--spine-accent-width": `${activePreset.spineAccentWidthMm}mm`,
  };
  useLayoutEffect(() => {
    const fitText = (
      element: HTMLElement | null,
      startSize: number,
      minimumSize: number,
    ) => {
      if (!element) return;
      let fontSize = startSize;
      element.style.fontSize = `${fontSize}mm`;
      while (
        fontSize > minimumSize &&
        element.scrollWidth > element.clientWidth
      ) {
        fontSize -= 0.2;
        element.style.fontSize = `${fontSize}mm`;
      }
    };

    fitText(nameRef.current, source.nama.length > 24 ? 5.5 : 6.5, 3.8);
    fitText(identityRef.current, 3.5, 2.4);
    fitText(bendelRef.current, 26, 12);
  }, [source.nama, source.nip, source.no_bendel]);

  return (
    <article
      className={`label-sik-print ${bundlePreset ? "is-bundle" : ""} ${
        fullWidth ? "is-full-width" : ""
      }`}
      aria-label={`Label SIK ${source.nama}`}
      style={{
        ...bundleStyle,
        transform:
          previewScale && previewScale !== 1
            ? `scale(${previewScale})`
            : undefined,
        transformOrigin: "top left",
      }}
    >
      <section className="label-sik-print-front">
        <header className="label-sik-print-front-header">
          <div className="label-sik-print-logo">
            <Image
              src="/logo kkp.png"
              alt="Logo KKP"
              width={48}
              height={48}
              unoptimized
            />
          </div>
          <div className="label-sik-print-kkp">
            <span>KEMENTERIAN KELAUTAN</span>
            <span>DAN PERIKANAN</span>
          </div>
          <span className="label-sik-print-header-line" />
          <div className="label-sik-print-djpt">
            <span>SEKRETARIAT DITJEN</span>
            <span>PERIKANAN TANGKAP</span>
          </div>
        </header>

        <div className="label-sik-print-brand">
          <strong>SIAP DJPT 2026</strong>
          <span>Sistem Informasi Arsip Pegawai</span>
        </div>

        <div className="label-sik-print-strip">
          <span />
          <div className="label-sik-print-strip-pill">
            <FolderIcon />
            ARSIP KEPEGAWAIAN
          </div>
          <span />
        </div>

        <div className="label-sik-print-identity">
          <div className="label-sik-print-identity-main">
            <div>
              <p ref={nameRef} className="label-sik-print-name">
                {source.nama || "Nama belum tersedia"}
              </p>
              <p
                ref={identityRef}
                className="label-sik-print-identity-value"
              >
                {theme.nipLabel} : {source.nip || "-"}
              </p>
            </div>
            <div className="label-sik-print-identity-art">
              <BinderIllustration />
            </div>
          </div>
          <div
            className={`label-sik-print-badge ${
              theme.category === "PNS" ? "is-pns" : "is-pppk"
            }`}
          >
            <PersonIcon />
            <span>{theme.badgeLabel}</span>
          </div>
        </div>
      </section>

      <aside
        className={`label-sik-print-spine ${categoryAccent} ${
          isHorizontalSpine ? "is-horizontal" : "is-vertical"
        }`}
      >
        <div className="label-sik-print-spine-accent" aria-hidden="true" />
        <div className="label-sik-print-spine-content">
          <span className="label-sik-print-spine-title">NO. BENDEL</span>
          <div className="label-sik-print-bendel-wrap">
            <strong ref={bendelRef} className="label-sik-print-bendel">
              {formatBundleNumber(source.no_bendel)}
            </strong>
          </div>
          <div className="label-sik-print-spine-status">
            {theme.badgeLabel}
          </div>
        </div>
      </aside>
    </article>
  );
}

function LabelSIKComponent({
  record,
  employee,
  mode,
  qrMode = "bendel",
  origin = "",
  photoUrl,
  photoError = false,
  onPhotoError,
  onPhotoUpload,
  previewScale,
  bundlePreset,
  fullWidth,
}: {
  record: ArchiveItem;
  employee?: LabelEmployee;
  mode: "profile" | "print";
  qrMode?: QrContentMode;
  origin?: string;
  photoUrl?: string;
  photoError?: boolean;
  onPhotoError?: () => void;
  onPhotoUpload?: (file: File) => void;
  previewScale?: number;
  bundlePreset?: BundlePreset;
  fullWidth?: boolean;
}) {
  const nameRef = useRef<HTMLParagraphElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const theme = getLabelTheme(
    employee ? getBundleCategory(employee) : getLabelCategory(record),
  );
  const qrPath = buildLabelQrPath(
    buildLabelQrValue(qrMode, record, origin),
  );
  const isFull = theme.category === "PPPK_PENUH_WAKTU";
  const bendelCode = formatBendel(record.noBendel);
  const initial = record.nama.trim()[0]?.toUpperCase() || "?";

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

  if (mode === "print") {
    return (
      <LabelSIKPrint
        record={record}
        employee={employee}
        theme={theme}
        previewScale={previewScale}
        bundlePreset={bundlePreset}
        fullWidth={fullWidth}
      />
    );
  }

  return (
    <article
      className="aspect-[2/1] w-full [container-type:inline-size] flex flex-col overflow-hidden rounded-[2cqw] border border-sky-200 bg-gradient-to-b from-white via-white to-sky-50 font-[Poppins,Montserrat,sans-serif]"
      aria-label={`Kartu identitas arsip ${record.nama}`}
      style={{
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      <header className="flex h-[24%] w-full shrink-0 items-stretch">
        <div className="flex w-[62%] items-center gap-[1.5cqw] rounded-br-[3.5cqw] border-b-[0.45cqw] border-[#E0A922] bg-gradient-to-r from-[#051F4E] via-[#0B4B94] to-[#1272BA] px-[2.2cqw]">
          <div className="h-[6.2cqw] w-[6.2cqw] shrink-0 rounded-full bg-white p-[0.65cqw]">
            <Image
              src="/logo kkp.png"
              alt="Logo KKP"
              width={48}
              height={48}
              unoptimized
              className="h-full w-full object-contain"
            />
          </div>
          <div className="shrink-0 text-[clamp(5px,1.5cqw,9px)] font-bold leading-[1.12] text-white">
            <p>KEMENTERIAN KELAUTAN</p>
            <p>DAN PERIKANAN</p>
          </div>
          <span className="h-[60%] w-[0.2cqw] shrink-0 bg-[#E0A922]" />
          <div className="whitespace-nowrap text-[clamp(5px,1.25cqw,7.5px)] font-extrabold leading-tight text-white/90">
            <p className="whitespace-nowrap leading-tight">
              SEKRETARIAT DITJEN
            </p>
            <p className="whitespace-nowrap leading-tight">
              PERIKANAN TANGKAP
            </p>
          </div>
        </div>

        <div className="flex w-[38%] items-center justify-end gap-[1.4cqw] bg-white px-[1.8cqw]">
          <div className="flex min-w-0 items-center gap-[0.7cqw]">
            <span className="flex shrink-0 -skew-x-12 gap-[0.25cqw]">
              <i className="h-[3.5cqw] w-[0.7cqw] bg-[#0B4B94]" />
              <i className="h-[3.5cqw] w-[0.7cqw] bg-[#E0A922]" />
            </span>
            <div className="min-w-0">
              <p className="text-[clamp(8px,2.5cqw,15px)] font-extrabold italic leading-none text-[#062458]">
                SIAP DJPT
              </p>
              <p className="text-[clamp(4px,1.05cqw,7px)] leading-tight text-slate-600">
                Sistem Informasi Arsip Pegawai
              </p>
            </div>
          </div>
          <span className="h-[55%] w-[0.18cqw] shrink-0 bg-[#062458]/40" />
          <div className="flex shrink-0 flex-col items-center">
            <p className="text-[clamp(8px,2.9cqw,17px)] font-extrabold leading-none text-[#062458]">
              {APP_YEAR}
            </p>
            <span className="mt-[0.35cqw] h-[0.25cqw] w-[5cqw] rounded-full bg-[#E0A922]" />
          </div>
        </div>
      </header>

      <div className="flex h-[13%] shrink-0 items-center justify-center gap-[2cqw] px-[3cqw]">
        <span className="h-[0.25cqw] flex-1 bg-gradient-to-r from-transparent via-[#E0A922] to-[#E0A922]" />
        <div
          className={`flex items-center gap-[1cqw] whitespace-nowrap rounded-full border-[0.3cqw] border-[#E0A922] px-[3.2cqw] py-[0.5cqw] text-[clamp(6px,2.2cqw,13px)] font-extrabold tracking-wide ${
            theme.category === "PNS"
              ? "bg-white text-[#062458]"
              : "bg-gradient-to-r from-[#052359] to-[#0E56A3] text-white italic"
          }`}
        >
          {theme.category !== "PNS" && <FolderIcon />}
          <span>ARSIP KEPEGAWAIAN</span>
        </div>
        <span className="h-[0.25cqw] flex-1 bg-gradient-to-r from-[#E0A922] via-[#E0A922] to-transparent" />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[17%_1fr_19%] items-center gap-[1.8cqw] px-[2.6cqw] py-[0.8cqw]">
        <div className="flex h-full min-h-0 items-center justify-center">
          {mode === "profile" ? (
            <div className="flex flex-col items-center justify-center">
              {photoUrl && !photoError ? (
                <Image
                  src={photoUrl}
                  alt={`Foto ${record.nama}`}
                  width={96}
                  height={96}
                  unoptimized
                  onError={onPhotoError}
                  className="h-[13cqw] w-[13cqw] rounded-full border-[0.35cqw] border-[#E0A922] object-cover"
                />
              ) : (
                <div
                  aria-label={`Avatar ${record.nama || "Pegawai"}`}
                  className="flex h-[13cqw] w-[13cqw] items-center justify-center rounded-full border-[0.35cqw] border-[#E0A922] bg-[#E3C17A] text-[clamp(12px,4cqw,24px)] font-bold text-[#0B2447]"
                >
                  {initial}
                </div>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) =>
                  event.target.files?.[0] &&
                  onPhotoUpload?.(event.target.files[0])
                }
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="mt-[0.6cqw] inline-flex items-center gap-[0.4cqw] text-[clamp(5px,1.05cqw,7px)] font-semibold text-[#0B2447]"
              >
                <Camera className="h-[2.1cqw] w-[2.1cqw]" />
                <span>Unggah / Ubah Foto</span>
              </button>
            </div>
          ) : (
            <div className="flex h-full max-h-[16cqw] w-full items-center justify-center rounded-[1.8cqw] border border-sky-200 bg-sky-100/70">
              <BinderIllustration />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-[0.9cqw] border-x-[0.2cqw] border-[#062458]/30 px-[2cqw]">
          <p
            ref={nameRef}
            className="line-clamp-2 text-[#061D46] font-extrabold leading-[1.15]"
          >
            {record.nama || "Nama belum tersedia"}
          </p>
          <p
            className={`text-[clamp(6px,2.1cqw,12px)] font-bold leading-none text-[#0A2252] ${
              isFull
                ? "w-fit rounded-[0.8cqw] bg-sky-100/90 px-[1.2cqw] py-[0.35cqw]"
                : ""
            }`}
          >
            {theme.nipLabel} : {record.nip || "-"}
          </p>
          <div
            className={`inline-flex w-fit items-center gap-[1cqw] rounded-full border-[0.3cqw] border-[#E0A922] px-[2.2cqw] py-[0.55cqw] text-[clamp(6px,1.95cqw,11px)] font-extrabold leading-none text-white ${
              theme.category === "PNS"
                ? "bg-gradient-to-r from-[#0A4396] to-[#1A73D4]"
                : theme.category === "PPPK_PENUH_WAKTU"
                  ? "bg-gradient-to-r from-[#171717] to-[#3A3A3A]"
                  : "bg-gradient-to-r from-[#7B0912] to-[#C61A26]"
            }`}
          >
            <PersonIcon />
            {isFull && (
              <span className="h-[2.5cqw] w-[0.18cqw] bg-[#E0A922]" />
            )}
            <span>{theme.badgeLabel}</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center">
          <div className="flex flex-col items-center rounded-[1.4cqw] border-[0.3cqw] border-[#E0A922] bg-white p-[0.8cqw]">
            <svg
              viewBox="0 0 132 132"
              aria-label="QR Code"
              className="h-[12.5cqw] w-[12.5cqw]"
            >
              <path d={qrPath} fill="#0A2252" />
            </svg>
            <span className="mt-[0.5cqw] inline-block max-w-full whitespace-nowrap rounded-full bg-[#062458] px-[0.8cqw] py-[0.2cqw] text-[clamp(4px,1.05cqw,7px)] font-bold text-white">
              QR CODE
            </span>
          </div>
        </div>
      </div>

      <footer className="flex h-[20%] shrink-0 items-center justify-center border-b-[0.6cqw] border-[#062458] bg-gradient-to-t from-[#062458] via-[#0B4F99]/15 to-transparent px-[3cqw] pb-[1cqw]">
        <div className="flex items-center gap-[1.8cqw] rounded-full border-[0.3cqw] border-[#E0A922] bg-white px-[3cqw] py-[0.7cqw] shadow-sm">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-[3.2cqw] w-[3.2cqw] fill-[#062458]"
          >
            <path d="M3 7h18v12H3zM6 4h12v3H6z" />
          </svg>
          <span className="h-[3cqw] w-[0.18cqw] bg-[#E0A922]" />
          <span className="text-[clamp(7px,2.2cqw,13px)] font-extrabold text-[#062458]">
            NO. BENDEL
          </span>
          <span className="-skew-x-12 rounded-[0.9cqw] border-[0.25cqw] border-[#E0A922] bg-gradient-to-r from-[#062458] to-[#1167B1] px-[2.4cqw] py-[0.35cqw]">
            <span className="inline-flex skew-x-12 items-center justify-center text-[clamp(7px,2.3cqw,14px)] font-extrabold leading-none text-white">
              {bendelCode}
            </span>
          </span>
        </div>
      </footer>
    </article>
  );
}

export const LabelSIK = memo(LabelSIKComponent);
