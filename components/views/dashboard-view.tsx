"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Archive,
  Briefcase,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatCard } from "@/components/dashboard/stat-card";
import { AnalyticsRow } from "@/components/dashboard/analytics-row";
import { DashboardSearchSection } from "@/components/dashboard/dashboard-search-section";
import { SearchFilterCard } from "@/components/dashboard/search-filter-card";
import { ArsipTable } from "@/components/dashboard/arsip-table";
import { EmployeeDetailModal } from "@/components/dashboard/employee-detail-modal";
import { useDebounce } from "@/hooks/use-debounce";
import {
  formatBendel,
  type ArchiveItem,
  type ArsipFieldFilters,
  type CategoryFilter,
  type DetailFilterPreset,
  type RecordSearch,
  type StatusFilter,
  type ViewId,
} from "@/components/arsip-types";
import type { ArsipStats } from "@/lib/arsip";
import { triggerArsipExport } from "@/lib/arsip-export-client";

const DEFAULT_DASHBOARD_LIMIT = 5;
const DETAIL_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

function formatPercentCaption(part: number, total: number): string {
  if (total <= 0) return "0,00% dari total";
  const pct = (part / total) * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}% dari total`;
}

function formatSyncTimestamp(iso?: string): string {
  if (!iso) return "Tersinkronisasi";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Tersinkronisasi";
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
  return `${datePart}, ${timePart} WIB`;
}

export default function DashboardView({
  records,
  stats,
  updatedAt,
  mode = "dashboard",
  initialCategory = "ALL",
  initialStatus = "ALL",
  isAdmin = false,
  canAddPegawai = false,
  dataVersion = 0,
  onSelect,
  onSearchRecords,
  onDataMutated,
  onOpenDetailWithFilter,
  onNavigate,
  onNotify,
}: {
  records: ArchiveItem[];
  stats: ArsipStats;
  updatedAt?: string;
  mode?: "dashboard" | "detail";
  initialCategory?: CategoryFilter;
  initialStatus?: StatusFilter;
  selectedRecord?: ArchiveItem | null;
  isAdmin?: boolean;
  canAddPegawai?: boolean;
  dataVersion?: number;
  onSelect: (record: ArchiveItem) => void;
  onSearchRecords: RecordSearch;
  onDataMutated?: () => void;
  onOpenDetailWithFilter?: (preset: DetailFilterPreset) => void;
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string, tone?: "default" | "error") => void;
}) {
  const isDetail = mode === "detail";
  const canDelete = isAdmin;

  const [dashboardPageSize, setDashboardPageSize] = useState(
    DEFAULT_DASHBOARD_LIMIT,
  );
  const pageSize = isDetail ? DETAIL_PAGE_SIZE : dashboardPageSize;

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [fieldFilters, setFieldFilters] = useState<ArsipFieldFilters>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus);
  const [page, setPage] = useState(1);
  const [retryToken, setRetryToken] = useState(0);
  const [exportBusy, setExportBusy] = useState(false);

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

  const [deleteTarget, setDeleteTarget] = useState<ArchiveItem | null>(null);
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
      statusFilter,
      fieldFilters,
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
    fieldFilters,
    onNotify,
    onSearchRecords,
    page,
    pageSize,
    retryToken,
    statusFilter,
  ]);

  function handleQueryChange(nextValue: string) {
    setSearching(true);
    setFetchError("");
    setQuery(nextValue);
    setPage(1);
  }

  function handleClearQuery() {
    setSearching(query !== "");
    setFetchError("");
    setQuery("");
    setPage(1);
    searchInputRef.current?.focus();
  }

  function handleSelectCategory(nextCategory: CategoryFilter) {
    if (nextCategory === category) return;
    setSearching(true);
    setFetchError("");
    setCategory(nextCategory);
    setPage(1);
  }

  function handleApplyDashboardSearch(
    nextFilters: ArsipFieldFilters,
    nextCategory: CategoryFilter,
  ) {
    setSearching(true);
    setFetchError("");
    setFieldFilters(nextFilters);
    setCategory(nextCategory);
    setPage(1);
  }

  function handleClearStatus() {
    if (statusFilter === "ALL") return;
    setSearching(true);
    setFetchError("");
    setStatusFilter("ALL");
    setPage(1);
  }

  function handleSelectStatus(
    nextStatus: Exclude<StatusFilter, "ALL" | "lengkap">,
  ) {
    setSearching(true);
    setFetchError("");
    setStatusFilter(nextStatus);
    setPage(1);
  }

  async function handleExportCurrentFilter() {
    setExportBusy(true);
    try {
      const kategori =
        category === "PNS"
          ? "pns"
          : category === "PPPK"
            ? "pppk"
            : category === "PENUH_WAKTU"
              ? "pppk_penuh"
              : category === "PARUH_WAKTU"
                ? "pppk_paruh"
                : "all";
      await triggerArsipExport({
        kategori,
        status:
          statusFilter === "lengkap" || statusFilter === "ALL"
            ? "all"
            : statusFilter,
        q: query.trim(),
      });
      onNotify("Ekspor Excel berhasil diunduh.");
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : "Ekspor Excel gagal.",
        "error",
      );
    } finally {
      setExportBusy(false);
    }
  }

  function handleResetFilters() {
    const changed =
      query !== "" ||
      Object.values(fieldFilters).some(Boolean) ||
      category !== "ALL" ||
      statusFilter !== "ALL" ||
      page !== 1;
    setSearching(changed);
    setFetchError("");
    setQuery("");
    setFieldFilters({});
    setCategory("ALL");
    setStatusFilter("ALL");
    setPage(1);
    searchInputRef.current?.focus();
  }

  function handlePageChange(nextPage: number) {
    setSearching(true);
    setFetchError("");
    setPage(nextPage);
  }

  function handlePageSizeChange(nextSize: number) {
    setSearching(true);
    setFetchError("");
    setDashboardPageSize(nextSize);
    setPage(1);
  }

  function handleOpenDetail(record: ArchiveItem) {
    onSelect(record);
    setDetailModalRecord(record);
  }

  function handleQuickPrintLabel(record: ArchiveItem) {
    onSelect(record);
    onNavigate("labels");
  }

  function openSingleDelete(record: ArchiveItem) {
    setDeleteError("");
    setDeleteTarget(record);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch(`/api/arsip/${deleteTarget.id}`, {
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

      const employeeName =
        deleteTarget.nama || formatBendel(deleteTarget.noBendel);
      const remainingOnPage = resultRecords.filter(
        (item) => item.id !== deleteTarget.id,
      ).length;

      setDeleteTarget(null);
      if (detailModalRecord?.id === deleteTarget.id) {
        setDetailModalRecord(null);
      }
      onNotify(`Data ${employeeName} berhasil dihapus.`);
      onDataMutated?.();
      setSearching(true);
      if (remainingOnPage === 0 && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      } else {
        setRetryToken((count) => count + 1);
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

  const confirmDescription = deleteTarget
    ? `Data ${deleteTarget.nama || "pegawai"} (${formatBendel(deleteTarget.noBendel)}) akan dihapus permanen dari arsip dan dicatat di log audit. Tindakan ini tidak dapat dibatalkan.`
    : "";

  return (
    <div className="animate-content-enter space-y-4">
      <PageHeader
        eyebrow={isDetail ? "DATA KEPEGAWAIAN" : undefined}
        title={isDetail ? "Detail Pegawai" : "Overview"}
        accentTitle={isDetail ? "& Locator" : "Dashboard"}
        subtitle={
          isDetail
            ? "Pilih pegawai untuk meninjau profil, kategori, dan detail arsip."
            : "Ringkasan pengelolaan arsip kepegawaian di lingkungan DJPT."
        }
        action={
          isDetail && canAddPegawai ? (
            <Link
              href="/pegawai/tambah"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#22B55C] to-[#15803D] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] transition duration-150 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2"
            >
              <UserPlus className="h-4 w-4" />
              <span>Tambah Pegawai</span>
            </Link>
          ) : !isDetail ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#DCE6F5] bg-white px-4 py-2 shadow-xs">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                <RefreshCw className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[10.5px] font-semibold text-[#60728D]">
                  Sinkronisasi Data Terakhir
                </p>
                <p className="text-xs font-bold text-[#08204D]">
                  {formatSyncTimestamp(updatedAt)}
                </p>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            </div>
          ) : undefined
        }
      />

      {!isDetail ? (
        <>
          <section
            aria-label="Statistik arsip kepegawaian"
            className="grid grid-cols-5 gap-3.5"
          >
            <StatCard
              title="Total Arsip Pegawai (Bendel)"
              value={stats.total}
              caption="Indexed Archive Records"
              icon={Archive}
              tone="blue"
            />
            <StatCard
              title="Arsip Lengkap"
              value={stats.lengkap}
              caption={formatPercentCaption(stats.lengkap, stats.total)}
              icon={ShieldCheck}
              tone="purple"
            />
            <StatCard
              title="Pegawai PNS"
              value={stats.pns}
              caption={formatPercentCaption(stats.pns, stats.total)}
              icon={Users}
              tone="gold"
            />
            <StatCard
              title="PPPK Penuh Waktu"
              value={stats.pppkPenuhWaktu}
              caption={formatPercentCaption(stats.pppkPenuhWaktu, stats.total)}
              icon={Briefcase}
              tone="green"
            />
            <StatCard
              title="PPPK Paruh Waktu"
              value={stats.pppkParuhWaktu}
              caption={formatPercentCaption(stats.pppkParuhWaktu, stats.total)}
              icon={Briefcase}
              tone="red"
            />
          </section>

          <AnalyticsRow
            stats={stats}
            onSelectFilter={(preset) => onOpenDetailWithFilter?.(preset)}
          />

          <DashboardSearchSection
            records={resultRecords}
            loading={searching}
            error={fetchError}
            fieldFilters={fieldFilters}
            category={category}
            page={page}
            pageSize={pageSize}
            totalFiltered={totalFiltered}
            totalPages={totalPages}
            canAddPegawai={canAddPegawai}
            canDelete={canDelete}
            onApplySearch={handleApplyDashboardSearch}
            onCategoryChange={handleSelectCategory}
            onReset={handleResetFilters}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            onOpenDetail={handleOpenDetail}
            onQuickPrintLabel={handleQuickPrintLabel}
            onDeleteRecord={canDelete ? openSingleDelete : undefined}
            onNavigate={onNavigate}
            onRetry={() => {
              setSearching(true);
              setFetchError("");
              setRetryToken((count) => count + 1);
            }}
          />
        </>
      ) : (
        <>
          <SearchFilterCard
            inputRef={searchInputRef}
            query={query}
            onQueryChange={handleQueryChange}
            onClearQuery={handleClearQuery}
            category={category}
            status={statusFilter}
            onSelectCategory={handleSelectCategory}
            onSelectStatus={handleSelectStatus}
            onClearStatus={handleClearStatus}
            onReset={handleResetFilters}
            hasActiveFilters={
              query.trim() !== "" ||
              category !== "ALL" ||
              statusFilter !== "ALL"
            }
            ribbonTitle="Pencarian & Filter Direktori Pegawai"
          />

          <ArsipTable
            title="Daftar Arsip Pegawai Terbaru"
            records={resultRecords}
            loading={searching}
            error={fetchError}
            variant="detail"
            page={page}
            pageSize={pageSize}
            totalFiltered={totalFiltered}
            totalPages={totalPages}
            canDelete={canDelete}
            onDeleteRecord={openSingleDelete}
            onExport={() => void handleExportCurrentFilter()}
            exportBusy={exportBusy}
            onPageChange={handlePageChange}
            onOpenDetail={handleOpenDetail}
            onResetFilters={handleResetFilters}
            activeCategory={category}
            activeStatus={statusFilter}
            onSearchAllCategories={() =>
              handleSelectCategory("ALL")
            }
            onRetry={() => {
              setSearching(true);
              setFetchError("");
              setRetryToken((count) => count + 1);
            }}
          />
        </>
      )}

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
        title="Hapus data pegawai?"
        description={confirmDescription}
        confirmLabel="Ya, hapus"
        cancelLabel="Batal"
        loading={deleting}
        error={deleteError}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          setDeleteError("");
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
