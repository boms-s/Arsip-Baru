"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import {
  ExportSettingsCard,
  type ExportCategoryKey,
  type ExportColumnKey,
  type ExportSortKey,
} from "@/components/export/export-settings-card";
import {
  ExportHistoryTable,
  type ExportHistoryEntry,
} from "@/components/export/export-history-table";
import type { ArchiveItem } from "@/components/arsip-types";
import type { ArsipStats } from "@/lib/arsip";

const HISTORY_STORAGE_KEY = "siap_djpt_export_history_v1";
const ALL_COLUMNS: ExportColumnKey[] = [
  "NO",
  "NAMA",
  "NIP",
  "NO_BENDEL",
  "KATEGORI",
  "CATATAN",
];

function formatCompactDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function formatHistoryDate(date: Date): string {
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
  return `${datePart}, ${timePart}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function ExportView({
  records,
  stats,
  onNotify,
}: {
  records: ArchiveItem[];
  stats: ArsipStats;
  onNotify: (message: string) => void;
}) {
  const [isAllSelected, setIsAllSelected] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<
    ExportCategoryKey[]
  >([]);
  const [selectedColumns, setSelectedColumns] =
    useState<ExportColumnKey[]>(ALL_COLUMNS);
  const [sortBy, setSortBy] = useState<ExportSortKey>("bendel_asc");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as ExportHistoryEntry[];
        if (Array.isArray(parsed)) {
          setHistory(parsed.slice(0, 10));
        }
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const exportCount = useMemo(() => {
    const hasStats = stats.total > 0;
    if (isAllSelected) {
      return hasStats ? stats.total : records.length;
    }
    if (selectedCategories.length === 0) return 0;

    if (hasStats) {
      return selectedCategories.reduce((sum, cat) => {
        if (cat === "PNS") return sum + stats.pns;
        if (cat === "PENUH_WAKTU") return sum + stats.pppkPenuhWaktu;
        if (cat === "PARUH_WAKTU") return sum + stats.pppkParuhWaktu;
        return sum;
      }, 0);
    }

    return records.filter((record) =>
      selectedCategories.some((cat) =>
        cat === "PNS"
          ? record.kategori === "PNS"
          : record.kategori === "PPPK" && record.pppkType === cat,
      ),
    ).length;
  }, [isAllSelected, records, selectedCategories, stats]);

  function handleSelectAllCategories() {
    setIsAllSelected(true);
    setSelectedCategories([]);
  }

  function handleToggleCategory(category: ExportCategoryKey) {
    if (isAllSelected) {
      setIsAllSelected(false);
      setSelectedCategories([category]);
      return;
    }

    setSelectedCategories((current) => {
      if (current.includes(category)) {
        const next = current.filter((item) => item !== category);
        if (next.length === 0) {
          setIsAllSelected(true);
        }
        return next;
      }
      return [...current, category];
    });
  }

  function handleToggleColumn(column: ExportColumnKey) {
    setSelectedColumns((current) => {
      if (current.includes(column)) {
        if (current.length <= 1) {
          onNotify("Minimal satu kolom harus dipilih untuk ekspor.");
          return current;
        }
        return current.filter((item) => item !== column);
      }
      const nextSet = new Set([...current, column]);
      return ALL_COLUMNS.filter((item) => nextSet.has(item));
    });
  }

  async function handleDownload() {
    if (exportCount === 0) {
      onNotify("Tidak ada data arsip untuk diekspor.");
      return;
    }

    setBusy(true);
    try {
      const params = new URLSearchParams({
        categories: isAllSelected ? "ALL" : selectedCategories.join(","),
        columns: selectedColumns.join(","),
        sort: sortBy,
      });

      const response = await fetch(`/api/arsip/export?${params.toString()}`);
      if (!response.ok) {
        const result = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(result.error || "Ekspor Excel gagal.");
      }

      const blob = await response.blob();
      const now = new Date();
      const fileName = `SIAP_DJPT_Arsip_Pegawai_${formatCompactDate(now)}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      const newEntry: ExportHistoryEntry = {
        id: `${now.getTime()}`,
        fileName,
        downloadedAt: formatHistoryDate(now),
        sizeLabel: formatFileSize(blob.size),
        status: "Selesai",
      };

      setHistory((prev) => {
        const next = [newEntry, ...prev].slice(0, 10);
        try {
          window.localStorage.setItem(
            HISTORY_STORAGE_KEY,
            JSON.stringify(next),
          );
        } catch {
          // Abaikan jika penyimpanan lokal penuh
        }
        return next;
      });

      onNotify(`File ${fileName} berhasil diunduh.`);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Ekspor Excel gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-content-enter space-y-6">
      <PageHeader
        eyebrow="LAPORAN & EKSPOR"
        title="Ekspor Data (.xlsx)"
        subtitle="Unduh rekapan data arsip kepegawaian dalam format Excel spreadsheet."
      />

      <ExportSettingsCard
        isAllSelected={isAllSelected}
        selectedCategories={selectedCategories}
        selectedColumns={selectedColumns}
        sortBy={sortBy}
        exportCount={exportCount}
        busy={busy}
        onSelectAllCategories={handleSelectAllCategories}
        onToggleCategory={handleToggleCategory}
        onToggleColumn={handleToggleColumn}
        onSortChange={setSortBy}
        onDownload={() => void handleDownload()}
      />

      <ExportHistoryTable entries={history} />
    </div>
  );
}
