"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { formatBendel, type ArchiveItem } from "@/components/arsip-types";
import {
  QuickEditModal,
  type QuickEditValues,
} from "@/components/admin-data/quick-edit-modal";
import {
  ARSIP_EXPORT_PRESETS,
  triggerArsipExport,
  type ArsipExportPreset,
} from "@/lib/arsip-export-client";

const ADMIN_DATA_EXPORT_PRESETS = [
  "semua-bermasalah",
  "tanpa-nip",
  "perlu-cek",
]
  .map((key) =>
    ARSIP_EXPORT_PRESETS.find((preset) => preset.key === key),
  )
  .filter((preset): preset is ArsipExportPreset => Boolean(preset));

export default function AdminDataView({
  records,
  onChanged,
  onNotify,
}: {
  records: ArchiveItem[];
  onChanged: () => void;
  onNotify: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [selectedExportKey, setSelectedExportKey] = useState(
    "semua-bermasalah",
  );
  const [showAll, setShowAll] = useState(false);
  const selected = records.find((item) => item.id === selectedId) ?? null;
  const needsReview = useMemo(
    () =>
      records.filter(
        (item) =>
          item.statusData === "tanpa_nip" ||
          item.statusData === "perlu_cek",
      ),
    [records],
  );
  const filtered = (showAll ? records : needsReview).filter((item) =>
    `${item.nama} ${item.nip} ${item.noBendel}`
      .toLocaleLowerCase("id-ID")
      .includes(query.trim().toLocaleLowerCase("id-ID")),
  );
  const selectedExportPreset =
    ADMIN_DATA_EXPORT_PRESETS.find(
      (preset) => preset.key === selectedExportKey,
    ) ?? ADMIN_DATA_EXPORT_PRESETS[0];
  const selectedExportCount = useMemo(() => {
    const params = selectedExportPreset.params;
    return records.filter((item) => {
      if (params.status === "tanpa_nip") {
        return item.statusData === "tanpa_nip";
      }
      if (params.status === "perlu_cek") {
        return item.statusData === "perlu_cek";
      }
      if (params.status === "bermasalah") {
        return (
          item.statusData === "tanpa_nip" ||
          item.statusData === "perlu_cek"
        );
      }
      return true;
    }).length;
  }, [records, selectedExportPreset]);

  async function save(values: QuickEditValues) {
    if (!selected) return;
    try {
      const response = await fetch(`/api/arsip/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: values.nama,
          nip: values.nip,
          bendel: values.bendel,
          kategori: values.kategori,
          catatan: values.catatan,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Perbaikan data gagal.");
      onNotify("Perbaikan data berhasil disimpan.");
      setSelectedId(null);
      onChanged();
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error("Perbaikan data gagal.");
    }
  }

  async function remove(item: ArchiveItem) {
    if (!window.confirm(`Hapus arsip ${item.nama} (${formatBendel(item.noBendel)})?`)) return;
    setDeletingId(item.id);
    try {
      const response = await fetch(`/api/arsip/${item.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Penghapusan gagal.");
      onNotify("Data arsip berhasil dihapus.");
      if (selectedId === item.id) setSelectedId(null);
      onChanged();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Penghapusan gagal.");
    } finally {
      setDeletingId(null);
    }

  }

  async function exportQuick(key: string) {
    const preset = ADMIN_DATA_EXPORT_PRESETS.find(
      (item) => item.key === key,
    );
    if (!preset || exportingKey) return;
    setExportingKey(key);
    try {
      const filename = await triggerArsipExport(preset.params);
      onNotify(
        `Ekspor ${preset.label} berhasil diunduh (${filename}).`,
      );
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : "Ekspor Excel gagal.",
      );
    } finally {
      setExportingKey(null);
    }
  }

  return (
    <div className="animate-content-enter space-y-5">
      <PageHeader
        eyebrow="AKSES ADMIN UTAMA"
        title="Perbaikan Data Arsip"
        subtitle="Tinjau data bermasalah, perbaiki nomor dokumen, atau hapus arsip yang tidak sesuai."
      />
      <Card className="p-5">
        <div className="flex items-center gap-2 text-[#0B2545]">
          <FileSpreadsheet className="h-5 w-5 text-[#C8A24A]" />
          <h2 className="text-base font-bold">Ekspor Data ke Excel</h2>
        </div>
        <p className="mt-1 text-sm leading-6 text-[#64748B]">
          Pilih jenis data bermasalah yang ingin diambil, lalu klik{" "}
          <strong className="font-semibold text-[#0B2545]">
            Export Excel (.xlsx)
          </strong>
          .
        </p>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div
            className="flex flex-wrap gap-2"
            aria-label="Jenis data untuk ekspor"
          >
            {ADMIN_DATA_EXPORT_PRESETS.map((preset) => {
              const active = selectedExportKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={active}
                  disabled={Boolean(exportingKey)}
                  onClick={() => setSelectedExportKey(preset.key)}
                  className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "border-[#062458] bg-[#062458] text-white shadow-sm"
                      : "border-[#DCE6F5] bg-white text-[#0B2545] hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <p className="text-xs font-medium text-[#64748B]">
              Siap unduh:{" "}
              <strong className="font-semibold text-[#0B2545]">
                {selectedExportPreset.label}
              </strong>{" "}
              · {selectedExportCount.toLocaleString("id-ID")} data (.xlsx)
            </p>
            <button
              type="button"
              disabled={Boolean(exportingKey)}
              onClick={() => void exportQuick(selectedExportKey)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exportingKey ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <FileSpreadsheet className="h-4 w-4" />
                  <Download className="h-4 w-4" />
                </>
              )}
              <span>
                {exportingKey
                  ? "Menyiapkan Excel..."
                  : "Export Excel (.xlsx)"}
              </span>
            </button>
          </div>
        </div>
      </Card>
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p className="text-sm">
          {needsReview.length} data memerlukan pemeriksaan, termasuk NIP yang
          belum tersedia atau perlu diverifikasi.
        </p>
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-bold text-[#0B2545]">
              {showAll ? "Semua data arsip" : "Data yang perlu diperiksa"}
            </h2>
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="text-xs font-semibold text-[#806321] hover:underline"
            >
              {showAll ? "Tampilkan bermasalah" : "Tampilkan semua"}
            </button>
            <span className="text-xs text-[#64748B]">
              {showAll
                ? `Menampilkan ${records.length} data`
                : `Menampilkan ${needsReview.length} dari ${records.length}`}
            </span>
          </div>
          <label className="relative block sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, NIP, atau bendel"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 text-sm outline-none focus:border-[#C8A24A]"
            />
          </label>
        </div>
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Tidak ada data yang cocok.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                <div className="min-w-[220px] flex-1">
                  <p className="font-semibold text-[#0F172A]">{item.nama}</p>
                  <p className="mt-1 text-xs text-[#475569]">
                    NIP <span className="font-identity">{item.nip || "Belum tersedia"}</span>
                    {" · "}
                    <span className="font-identity">{formatBendel(item.noBendel)}</span>
                  </p>
                  <p className="mt-1 text-xs font-medium text-amber-700">{item.catatan || item.statusData}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Perbaiki
                </button>
                <button
                  type="button"
                  onClick={() => void remove(item)}
                  disabled={deletingId === item.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === item.id ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {selected && (
        <QuickEditModal
          record={selected}
          onClose={() => setSelectedId(null)}
          onSave={save}
        />
      )}
    </div>
  );
}
