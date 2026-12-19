"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Archive, Briefcase, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchFilterCard } from "@/components/dashboard/search-filter-card";
import { ArsipTable } from "@/components/dashboard/arsip-table";
import { EmployeeDetailModal } from "@/components/dashboard/employee-detail-modal";
import { useDebounce } from "@/hooks/use-debounce";
import {
  formatBendel,
  type ArchiveItem,
  type CategoryFilter,
  type RecordSearch,
  type ViewId,
} from "@/components/arsip-types";
import type { ArsipStats } from "@/lib/arsip";

const DASHBOARD_LIMIT = 8;
const DETAIL_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

type DeleteTarget =
  | { type: "single"; record: ArchiveItem }
  | { type: "bulk"; ids: number[] };

export default function DashboardView({
  records,
  stats,
  mode = "dashboard",
  isAdmin = false,
  canAddPegawai = false,
  dataVersion = 0,
  onSelect,
  onSearchRecords,
  onDataMutated,
  onNavigate,
  onNotify,
}: {
  records: ArchiveItem[];
  stats: ArsipStats;
  updatedAt?: string;
  mode?: "dashboard" | "detail";
  selectedRecord?: ArchiveItem | null;
  isAdmin?: boolean;
  canAddPegawai?: boolean;
  dataVersion?: number;
  onSelect: (record: ArchiveItem) => void;
  onSearchRecords: RecordSearch;
  onDataMutated?: () => void;
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string, tone?: "default" | "error") => void;
}) {
  const isDetail = mode === "detail";
  const pageSize = isDetail ? DETAIL_PAGE_SIZE : DASHBOARD_LIMIT;
  const canDelete = isAdmin;

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS);
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [page, setPage] = useState(1);
  const [retryToken, setRetryToken] = useState(0);

  const [resultRecords, setResultRecords] = useState<ArchiveItem[]>(
    records.slice(0, pageSize),
  );
  const [totalFiltered, setTotalFiltered] = useState(
    stats.total || records.length,
  );
  const [totalPages, setTotalPages] = useState(
    Math.max(1, Math.ceil((stats.total || records.length) / pageSize)),
  );
  const [searching, setSearching] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [detailModalRecord, setDetailModalRecord] =
    useState<ArchiveItem | null>(null);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    resultControllerRef.current?.abort();
    resultControllerRef.current = controller;

    let active = true;

    void onSearchRecords(
      debouncedQuery,
      category,
      page,
      pageSize,
      controller.signal,
    )
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        setFetchError("");
        setResultRecords(result.records);
        setTotalFiltered(result.totalFiltered);
        setTotalPages(Math.max(1, result.totalPages));
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        const message =
          error instanceof Error ? error.message : "Gagal memuat data arsip.";
        console.error("Gagal mencari arsip melalui server.", error);
        setFetchError(message);
        setResultRecords([]);
        setTotalFiltered(0);
        setTotalPages(1);
        onNotify(message, "error");
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setSearching(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    category,
    dataVersion,
    debouncedQuery,
    onNotify,
    onSearchRecords,
    page,
    pageSize,
    retryToken,
  ]);

  function handleQueryChange(nextValue: string) {
    setSearching(true);
    setFetchError("");
    setQuery(nextValue);
    setSelectedIds([]);
    setPage(1);
  }

  function handleClearQuery() {
    setSearching(query !== "");
    setFetchError("");
    setQuery("");
    setSelectedIds([]);
    setPage(1);
    searchInputRef.current?.focus();
  }

  function handleSelectCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;
    setSearching(true);
    setFetchError("");
    setCategory(nextCategory);
    setSelectedIds([]);
    setPage(1);
  }

  function handleResetFilters() {
    const changed = query !== "" || category !== "ALL" || page !== 1;
    setSearching(changed);
    setFetchError("");
    setQuery("");
    setCategory("ALL");
    setSelectedIds([]);
    setPage(1);
    searchInputRef.current?.focus();
  }

  function handlePageChange(nextPage: number) {
    setSearching(true);
    setFetchError("");
    setSelectedIds([]);
    setPage(nextPage);
  }

  function handleOpenDetail(record: ArchiveItem) {
    onSelect(record);
    setDetailModalRecord(record);
  }

  function handleToggleSelect(id: number) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function handleToggleSelectAll() {
    const pageIds = resultRecords.map((record) => record.id);
    if (pageIds.length === 0) return;
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !pageIds.includes(id)),
      );
    } else {
      setSelectedIds((current) => Array.from(new Set([...current, ...pageIds])));
    }
  }

  function openSingleDelete(record: ArchiveItem) {
    setDeleteError("");
    setDeleteTarget({ type: "single", record });
  }

  function openBulkDelete() {
    if (selectedIds.length === 0) return;
    setDeleteError("");
    setDeleteTarget({ type: "bulk", ids: [...selectedIds] });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");

    try {
      if (deleteTarget.type === "single") {
        const targetRecord = deleteTarget.record;
        const response = await fetch(`/api/arsip/${targetRecord.id}`, {
          method: "DELETE",
        });
        const result = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          throw new Error(
            result?.error || "Gagal menghapus data pegawai. Coba lagi.",
          );
        }

        const employeeName = targetRecord.nama || formatBendel(targetRecord.noBendel);
        const remainingOnPage = resultRecords.filter(
          (item) => item.id !== targetRecord.id,
        ).length;

        setDeleteTarget(null);
        if (detailModalRecord?.id === targetRecord.id) {
          setDetailModalRecord(null);
        }
        setSelectedIds((current) =>
          current.filter((id) => id !== targetRecord.id),
        );
        onNotify(`Data ${employeeName} berhasil dihapus.`);
        onDataMutated?.();
        setSearching(true);
        if (remainingOnPage === 0 && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        } else {
          setRetryToken((count) => count + 1);
        }
      } else {
        const targetIds = deleteTarget.ids;
        const response = await fetch("/api/arsip", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: targetIds }),
        });
        const result = (await response.json().catch(() => null)) as {
          error?: string;
          deletedCount?: number;
        } | null;
        if (!response.ok) {
          throw new Error(
            result?.error || "Gagal menghapus data pegawai yang dipilih.",
          );
        }

        const deletedCount = result?.deletedCount ?? targetIds.length;
        const deletedSet = new Set(targetIds);
        const remainingOnPage = resultRecords.filter(
          (item) => !deletedSet.has(item.id),
        ).length;

        setDeleteTarget(null);
        if (detailModalRecord && deletedSet.has(detailModalRecord.id)) {
          setDetailModalRecord(null);
        }
        setSelectedIds([]);
        onNotify(`${deletedCount} data berhasil dihapus.`);
        onDataMutated?.();
        setSearching(true);
        if (remainingOnPage === 0 && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        } else {
          setRetryToken((count) => count + 1);
        }
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan jaringan saat menghapus data.";
      setDeleteError(message);
      onNotify(message, "error");
    } finally {
      setDeleting(false);
    }
  }

  const confirmTitle =
    deleteTarget?.type === "bulk"
      ? `Hapus ${deleteTarget.ids.length} data pegawai?`
      : "Hapus data pegawai?";

  const confirmDescription =
    deleteTarget?.type === "single"
      ? `Data ${deleteTarget.record.nama || "pegawai"} (${formatBendel(deleteTarget.record.noBendel)}) akan dihapus permanen dari arsip dan dicatat di log audit. Tindakan ini tidak dapat dibatalkan.`
      : deleteTarget?.type === "bulk"
        ? `Hapus ${deleteTarget.ids.length} data pegawai yang dipilih? Tindakan ini tidak dapat dibatalkan.`
        : "";

  return (
    <div className="animate-content-enter space-y-6">
      <PageHeader
        eyebrow={isDetail ? "DATA KEPEGAWAIAN" : "RINGKASAN ARSIP"}
        title={isDetail ? "Detail Pegawai & Locator" : "Beranda / Dashboard"}
        subtitle={
          isDetail
            ? "Pilih pegawai untuk meninjau profil, kategori, dan detail arsip."
            : "Ringkasan data arsip kepegawaian."
        }
        action={
          isDetail && canAddPegawai ? (
            <Link
              href="/pegawai/tambah"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B2447] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition duration-150 hover:bg-[#123463] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2447] focus-visible:ring-offset-2 sm:w-auto"
            >
              <UserPlus className="h-4 w-4" />
              <span>Tambah Pegawai</span>
            </Link>
          ) : undefined
        }
      />

      {!isDetail && (
        <section
          aria-label="Statistik arsip kepegawaian"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            title="Total Arsip Pegawai (Bendel)"
            value={stats.total}
            caption="Record terindeks"
            icon={Archive}
            tone="blue"
          />
          <StatCard
            title="Pegawai PNS"
            value={stats.pns}
            caption="Kategori dari API arsip"
            icon={Users}
            tone="blue"
          />
          <StatCard
            title="PPPK Penuh Waktu"
            value={stats.pppkPenuhWaktu}
            caption="Font Biru Excel"
            icon={Briefcase}
            tone="gold"
            captionClassName="text-[#1D5FE0]"
          />
          <StatCard
            title="PPPK Paruh Waktu"
            value={stats.pppkParuhWaktu}
            caption="Font Merah Excel"
            icon={Briefcase}
            tone="red"
            valueClassName="text-[#D61F26]"
            captionClassName="text-[#D61F26]"
          />
        </section>
      )}

      <SearchFilterCard
        inputRef={searchInputRef}
        query={query}
        onQueryChange={handleQueryChange}
        onClearQuery={handleClearQuery}
        category={category}
        onSelectCategory={handleSelectCategory}
        onReset={handleResetFilters}
      />

      <ArsipTable
        title="Daftar Arsip Pegawai Terbaru"
        records={resultRecords}
        loading={searching}
        error={fetchError}
        variant={isDetail ? "detail" : "dashboard"}
        page={page}
        pageSize={pageSize}
        totalFiltered={totalFiltered}
        totalPages={totalPages}
        canDelete={canDelete}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
        onClearSelection={() => setSelectedIds([])}
        onDeleteRecord={openSingleDelete}
        onDeleteSelected={openBulkDelete}
        onPageChange={handlePageChange}
        onOpenDetail={handleOpenDetail}
        onResetFilters={handleResetFilters}
        onRetry={() => {
          setSearching(true);
          setFetchError("");
          setRetryToken((count) => count + 1);
        }}
      />

      {detailModalRecord && (
        <EmployeeDetailModal
          key={detailModalRecord.noBendel}
          record={detailModalRecord}
          isAdmin={isAdmin}
          onClose={() => setDetailModalRecord(null)}
          onDeleteRecord={canDelete ? openSingleDelete : undefined}
          onNavigate={onNavigate}
          onNotify={onNotify}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel="Ya, hapus"
        cancelLabel="Batal"
        loading={deleting}
        error={deleteError}
        requireConfirmText={
          deleteTarget?.type === "bulk" && deleteTarget.ids.length >= 5
            ? "HAPUS"
            : undefined
        }
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          setDeleteError("");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
