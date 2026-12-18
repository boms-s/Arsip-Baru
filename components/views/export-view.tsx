"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Info } from "lucide-react";
import { PageHeading, Panel } from "@/components/dashboard-ui";
import {
  formatNumber,
  matchesCategory,
  type ArchiveItem,
  type CategoryFilter,
} from "@/components/arsip-types";

const exportOptions: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Semua kategori" },
  { value: "PNS", label: "PNS" },
  { value: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { value: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

export default function ExportView({
  records,
  onNotify,
}: {
  records: ArchiveItem[];
  onNotify: (message: string) => void;
}) {
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [busy, setBusy] = useState(false);
  const count = records.filter((record) =>
    matchesCategory(record, category),
  ).length;

  async function exportExcel() {
    if (count === 0) {
      onNotify("Tidak ada data arsip untuk diekspor.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `/api/arsip/export?kategori=${encodeURIComponent(category)}`,
      );
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error || "Ekspor Excel gagal.");
      }
      const file = await response.blob();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `arsip-djpt-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      onNotify("File Excel berhasil diunduh.");
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Ekspor Excel gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-content-enter">
      <PageHeading
        eyebrow="LAPORAN DAN DOKUMEN"
        title="Export Data"
        description="Tinjau jumlah record sesuai kategori sebelum ekspor."
      />

      <Panel className="mx-auto max-w-3xl p-5 sm:p-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F3E7] text-[#806321]">
          <FileSpreadsheet className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-[#0B2545]">
          Export Master Arsip
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Pilih kategori dan lihat estimasi data yang akan disiapkan.
        </p>

        <label className="mt-6 block text-sm font-semibold text-slate-700">
          Filter kategori
          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as CategoryFilter)
            }
            className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-[#C8A24A] focus:ring-4 focus:ring-[#C8A24A]/15 sm:max-w-sm"
          >
            {exportOptions.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <p className="text-sm font-semibold text-slate-700">
              Record terpilih
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Estimasi mengikuti filter aktif.
            </p>
          </div>
          <p className="text-2xl font-bold text-[#0B2545]">
            {formatNumber(count)}
          </p>
        </div>

        <div className="mt-4 flex gap-3 rounded-xl border border-[#E8D9B3] bg-[#FCF9F1] p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#806321]" />
          <p className="text-xs leading-relaxed text-slate-600">
            File `.xlsx` akan berisi semua kolom data arsip yang sesuai kategori.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void exportExcel()}
          disabled={busy}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#153A65] disabled:opacity-60 sm:w-auto"
        >
          <Download className="h-4 w-4" />
          {busy ? "Menyiapkan Excel..." : "Export Excel (.xlsx)"}
        </button>
      </Panel>
    </div>
  );
}
