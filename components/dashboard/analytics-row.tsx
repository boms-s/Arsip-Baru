import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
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
  const [showUnverifiedDetails, setShowUnverifiedDetails] = useState(false);
  const total = Math.max(0, stats.total);
  const unverifiedTotal = stats.tanpaNip + stats.perluCek;
  const totalPppk = stats.pppkPenuhWaktu + stats.pppkParuhWaktu;
  const pnsRatio = total > 0 ? stats.pns / total : 0;
  const pppkRatio = total > 0 ? totalPppk / total : 0;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const pnsDash = pnsRatio * circumference;
  const pppkDash = pppkRatio * circumference;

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
    {
      label: "Perlu Cek",
      value: stats.perluCek,
      preset: { status: "perlu_cek" },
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
              {pppkDash > 0 && (
                <circle
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="17"
                  strokeDasharray={`${pppkDash} ${circumference}`}
                  strokeDashoffset={-pnsDash}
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
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#16A34A]" />
                <span className="font-bold text-[#08204D]">PPPK</span>
              </div>
              <div className="whitespace-nowrap text-right">
                <span className="font-extrabold text-[#08204D]">
                  {totalPppk.toLocaleString("id-ID")}
                </span>{" "}
                <span className="text-[10.5px] text-[#60728D]">
                  ({formatPercent(totalPppk, total)})
                </span>
              </div>
            </li>
          </ul>
        </div>
      </Card>

      {/* Card 2: Status Arsip Pegawai */}
      <Card className="col-span-4 p-4">
        <div className="flex items-center gap-2 border-b border-[#E5ECF7] pb-2.5">
          <ShieldCheck className="h-4 w-4 text-[#1D63ED]" />
          <h2 className="text-[14px] font-extrabold text-[#08204D]">
            Status Arsip Pegawai
          </h2>
        </div>

        <div className="mt-3.5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onSelectFilter?.({ status: "lengkap" })}
            title="Lihat daftar Arsip Terverifikasi"
            className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] to-white px-3 py-2.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-[#4ADE80] hover:shadow-[0_6px_16px_rgba(22,163,74,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <p className="text-[11px] font-bold text-[#08204D]">
                Arsip Terverifikasi
              </p>
            </div>
            <div className="flex shrink-0 items-baseline justify-end gap-2">
              <p className="text-[19px] font-extrabold leading-none text-[#15803D]">
                {stats.lengkap.toLocaleString("id-ID")}
              </p>
              <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold text-[#166534]">
                {formatPercent(stats.lengkap, total)}
              </span>
            </div>
          </button>

          <div className="rounded-xl border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] to-white">
            <button
              type="button"
              aria-expanded={showUnverifiedDetails}
              onClick={() => setShowUnverifiedDetails((current) => !current)}
              title="Tampilkan rincian arsip belum terverifikasi"
              className="w-full cursor-pointer rounded-xl px-3 py-2.5 text-left transition duration-150 hover:bg-[#FEF3C7]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                    <FileWarning className="h-4 w-4" />
                  </span>
                  <p className="text-[11px] font-bold text-[#08204D]">
                    Belum Terverifikasi
                  </p>
                </div>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-[#B45309] transition-transform ${
                    showUnverifiedDetails ? "rotate-180" : ""
                  }`}
                />
              </div>
              <div className="mt-2 flex items-baseline justify-end gap-2">
                <p className="text-[19px] font-extrabold leading-none text-[#B45309]">
                  {unverifiedTotal.toLocaleString("id-ID")}
                </p>
                <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                  {formatPercent(unverifiedTotal, total)}
                </span>
              </div>
            </button>

            {showUnverifiedDetails && (
              <div className="grid grid-cols-2 gap-2.5 border-t border-[#FDE68A] p-2.5">
                <button
                  type="button"
                  onClick={() => onSelectFilter?.({ status: "tanpa_nip" })}
                  className="cursor-pointer rounded-lg bg-white px-2 py-2 text-left transition hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                >
                  <span className="flex items-center gap-1 whitespace-nowrap text-[10px] font-bold text-[#08204D]">
                    <FileWarning className="h-3 w-3 text-[#D97706]" />
                    Tanpa NIP
                  </span>
                  <span className="mt-1 flex items-baseline justify-between gap-2">
                    <strong className="text-[13px] text-[#B45309]">
                      {stats.tanpaNip.toLocaleString("id-ID")}
                    </strong>
                    <small className="text-[9px] text-[#B45309]">
                      {formatPercent(stats.tanpaNip, total)}
                    </small>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectFilter?.({ status: "perlu_cek" })}
                  className="cursor-pointer rounded-lg bg-white px-2 py-2 text-left transition hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                >
                  <span className="flex items-center gap-1 whitespace-nowrap text-[10px] font-bold text-[#08204D]">
                    <AlertTriangle className="h-3 w-3 text-[#DC2626]" />
                    Perlu Cek
                  </span>
                  <span className="mt-1 flex items-baseline justify-between gap-2">
                    <strong className="text-[13px] text-[#B91C1C]">
                      {stats.perluCek.toLocaleString("id-ID")}
                    </strong>
                    <small className="text-[9px] text-[#B91C1C]">
                      {formatPercent(stats.perluCek, total)}
                    </small>
                  </span>
                </button>
              </div>
            )}
          </div>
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
