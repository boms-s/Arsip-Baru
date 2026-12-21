import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileWarning,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import type { DetailFilterPreset } from "@/components/arsip-types";
import type { ArsipStats } from "@/lib/arsip";

function formatPercent(part: number, total: number): string {
  if (total <= 0) return "0,00%";
  const pct = (part / total) * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export function AnalyticsRow({
  stats,
  onSelectFilter,
}: {
  stats: ArsipStats;
  onSelectFilter?: (preset: DetailFilterPreset) => void;
}) {
  const total = Math.max(0, stats.total);
  const pnsRatio = total > 0 ? stats.pns / total : 0;
  const penuhRatio = total > 0 ? stats.pppkPenuhWaktu / total : 0;
  const paruhRatio = total > 0 ? stats.pppkParuhWaktu / total : 0;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const pnsDash = pnsRatio * circumference;
  const penuhDash = penuhRatio * circumference;
  const paruhDash = paruhRatio * circumference;

  const distributionItems: Array<{
    label: string;
    value: number;
    preset: DetailFilterPreset;
  }> = [
    { label: "Pegawai PNS", value: stats.pns, preset: { category: "PNS" } },
    {
      label: "PPPK Penuh Waktu",
      value: stats.pppkPenuhWaktu,
      preset: { category: "PENUH_WAKTU" },
    },
    {
      label: "PPPK Paruh Waktu",
      value: stats.pppkParuhWaktu,
      preset: { category: "PARUH_WAKTU" },
    },
    {
      label: "Arsip Lengkap",
      value: stats.lengkap,
      preset: { status: "lengkap" },
    },
    {
      label: "Tanpa NIP",
      value: stats.tanpaNip,
      preset: { status: "tanpa_nip" },
    },
  ];
  const maxDistValue = Math.max(
    1,
    ...distributionItems.map((item) => item.value),
  );

  return (
    <section
      aria-label="Analitik komposisi, status, dan distribusi arsip"
      className="grid grid-cols-12 gap-4"
    >
      {/* Card 1: Komposisi Pegawai (Donut) */}
      <Card className="col-span-4 p-4">
        <div className="flex items-center gap-2 border-b border-[#E5ECF7] pb-2.5">
          <BarChart3 className="h-4 w-4 text-[#1D63ED]" />
          <h2 className="text-[14px] font-extrabold text-[#08204D]">
            Komposisi Pegawai
          </h2>
        </div>

        <div className="mt-3.5 flex items-center gap-4">
          <div className="relative flex h-[122px] w-[122px] shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 116 116"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`Komposisi pegawai dari total ${total.toLocaleString("id-ID")} arsip`}
            >
              <circle
                cx="58"
                cy="58"
                r={radius}
                fill="none"
                stroke="#E5ECF7"
                strokeWidth="17"
              />
              {pnsDash > 0 && (
                <circle
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke="#1D63ED"
                  strokeWidth="17"
                  strokeDasharray={`${pnsDash} ${circumference}`}
                  strokeDashoffset={0}
                />
              )}
              {penuhDash > 0 && (
                <circle
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="17"
                  strokeDasharray={`${penuhDash} ${circumference}`}
                  strokeDashoffset={-pnsDash}
                />
              )}
              {paruhDash > 0 && (
                <circle
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="17"
                  strokeDasharray={`${paruhDash} ${circumference}`}
                  strokeDashoffset={-(pnsDash + penuhDash)}
                />
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-[18px] font-extrabold leading-none text-[#08204D]">
                {total.toLocaleString("id-ID")}
              </p>
              <p className="mt-0.5 text-[9.5px] font-semibold text-[#60728D]">
                Total Arsip
              </p>
            </div>
          </div>

          <ul className="min-w-0 flex-1 space-y-2.5 text-[11.5px]">
            <li className="flex items-start justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#1D63ED]" />
                <span className="font-bold text-[#08204D]">PNS</span>
              </div>
              <div className="whitespace-nowrap text-right">
                <span className="font-extrabold text-[#08204D]">
                  {stats.pns.toLocaleString("id-ID")}
                </span>{" "}
                <span className="text-[10.5px] text-[#60728D]">
                  ({formatPercent(stats.pns, total)})
                </span>
              </div>
            </li>

            <li className="flex items-start justify-between gap-1.5">
              <div className="flex items-start gap-1.5">
                <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-xs bg-[#16A34A]" />
                <div>
                  <span className="block font-bold leading-tight text-[#08204D]">
                    PPPK Penuh Waktu
                  </span>
                  <span className="mt-0.5 inline-block rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#166534]">
                    (Font Biru Excel)
                  </span>
                </div>
              </div>
              <div className="whitespace-nowrap text-right">
                <span className="font-extrabold text-[#08204D]">
                  {stats.pppkPenuhWaktu.toLocaleString("id-ID")}
                </span>
                <span className="block text-[10px] text-[#60728D]">
                  ({formatPercent(stats.pppkPenuhWaktu, total)})
                </span>
              </div>
            </li>

            <li className="flex items-start justify-between gap-1.5">
              <div className="flex items-start gap-1.5">
                <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-xs bg-[#F59E0B]" />
                <div>
                  <span className="block font-bold leading-tight text-[#08204D]">
                    PPPK Paruh Waktu
                  </span>
                  <span className="mt-0.5 inline-block rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#DC2626]">
                    (Font Merah Excel)
                  </span>
                </div>
              </div>
              <div className="whitespace-nowrap text-right">
                <span className="font-extrabold text-[#08204D]">
                  {stats.pppkParuhWaktu.toLocaleString("id-ID")}
                </span>
                <span className="block text-[10px] text-[#60728D]">
                  ({formatPercent(stats.pppkParuhWaktu, total)})
                </span>
              </div>
            </li>
          </ul>
        </div>
      </Card>

      {/* Card 2: Status Arsip Pegawai (Clickable 2x2 Mini Cards) */}
      <Card className="col-span-4 p-4">
        <div className="flex items-center gap-2 border-b border-[#E5ECF7] pb-2.5">
          <ShieldCheck className="h-4 w-4 text-[#1D63ED]" />
          <h2 className="text-[14px] font-extrabold text-[#08204D]">
            Status Arsip Pegawai
          </h2>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectFilter?.({ status: "lengkap" })}
            title="Lihat daftar Arsip Terverifikasi"
            className="cursor-pointer rounded-xl border border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] to-white px-3 py-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[#4ADE80] hover:shadow-[0_6px_16px_rgba(22,163,74,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <p className="truncate text-[11px] font-bold text-[#08204D]">
                Arsip Terverifikasi
              </p>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-1">
              <p className="text-[19px] font-extrabold leading-none text-[#15803D]">
                {stats.lengkap.toLocaleString("id-ID")}
              </p>
              <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold text-[#166534]">
                {formatPercent(stats.lengkap, total)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectFilter?.({ status: "tanpa_nip" })}
            title="Lihat daftar Arsip Tanpa NIP"
            className="cursor-pointer rounded-xl border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] to-white px-3 py-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[#FBBF24] hover:shadow-[0_6px_16px_rgba(217,119,6,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                <FileWarning className="h-4 w-4" />
              </span>
              <p className="truncate text-[11px] font-bold text-[#08204D]">
                Tanpa NIP
              </p>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-1">
              <p className="text-[19px] font-extrabold leading-none text-[#B45309]">
                {stats.tanpaNip.toLocaleString("id-ID")}
              </p>
              <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                {formatPercent(stats.tanpaNip, total)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectFilter?.({ category: "PPPK" })}
            title="Lihat daftar semua pegawai PPPK"
            className="cursor-pointer rounded-xl border border-[#BFDBFE] bg-gradient-to-br from-[#EFF6FF] to-white px-3 py-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[#60A5FA] hover:shadow-[0_6px_16px_rgba(29,99,237,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#DBEAFE] text-[#1D63ED]">
                <Briefcase className="h-4 w-4" />
              </span>
              <p className="truncate text-[11px] font-bold text-[#08204D]">
                Total PPPK
              </p>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-1">
              <p className="text-[19px] font-extrabold leading-none text-[#1D4ED8]">
                {stats.pppk.toLocaleString("id-ID")}
              </p>
              <span className="rounded-full bg-[#DBEAFE] px-1.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                {formatPercent(stats.pppk, total)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectFilter?.({ status: "perlu_cek" })}
            title="Lihat daftar Arsip Perlu Cek"
            className="cursor-pointer rounded-xl border border-[#FECACA] bg-gradient-to-br from-[#FEF2F2] to-white px-3 py-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[#F87171] hover:shadow-[0_6px_16px_rgba(220,38,38,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#DC2626]">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <p className="truncate text-[11px] font-bold text-[#08204D]">
                Perlu Cek
              </p>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-1">
              <p className="text-[19px] font-extrabold leading-none text-[#C81E1E]">
                {stats.perluCek.toLocaleString("id-ID")}
              </p>
              <span className="rounded-full bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                {formatPercent(stats.perluCek, total)}
              </span>
            </div>
          </button>
        </div>
      </Card>

      {/* Card 3: Distribusi Arsip per Kategori (Horizontal Bar Chart) */}
      <Card className="col-span-4 p-4">
        <div className="flex items-center gap-2 border-b border-[#E5ECF7] pb-2.5">
          <Layers className="h-4 w-4 text-[#1D63ED]" />
          <h2 className="text-[14px] font-extrabold text-[#08204D]">
            Distribusi Data Arsip
          </h2>
        </div>

        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[#60728D]">
            <span>Kelompok / Status</span>
            <span>Jumlah Bendel</span>
          </div>

          <ul className="space-y-2">
            {distributionItems.map((item) => {
              const widthPct = Math.max(
                6,
                Math.round((item.value / maxDistValue) * 100),
              );
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => onSelectFilter?.(item.preset)}
                    className="grid w-full cursor-pointer grid-cols-[120px_56px_1fr] items-center gap-2 rounded-lg px-1 py-0.5 text-left text-xs transition hover:bg-[#F3F8FF]"
                  >
                    <span className="truncate font-semibold text-[#08204D]">
                      {item.label}
                    </span>
                    <span className="whitespace-nowrap text-right font-bold text-[#0B2D6E]">
                      {item.value.toLocaleString("id-ID")}
                    </span>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5ECF7]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1D63ED] via-[#2563EB] to-[#38BDF8]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </Card>
    </section>
  );
}
