"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Archive, Briefcase, UserPlus, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { SearchFilterCard } from "@/components/dashboard/search-filter-card";
import { ArsipTable } from "@/components/dashboard/arsip-table";
import { EmployeeDetailModal } from "@/components/dashboard/employee-detail-modal";
import { useDebounce } from "@/hooks/use-debounce";
import type {
  ArchiveItem,
  CategoryFilter,
  RecordSearch,
  ViewId,
} from "@/components/arsip-types";
import type { ArsipStats } from "@/lib/arsip";

const DASHBOARD_LIMIT = 8;
const DETAIL_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

export default function DashboardView({
  records,
  stats,
  mode = "dashboard",
  isAdmin = false,
  canAddPegawai = false,
  dataVersion = 0,
  onSelect,
  onSearchRecords,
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
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string) => void;
}) {
  const isDetail = mode === "detail";
  const pageSize = isDetail ? DETAIL_PAGE_SIZE : DASHBOARD_LIMIT;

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
        onNotify(message);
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

  function handleResetFilters() {
    const changed = query !== "" || category !== "ALL" || page !== 1;
    setSearching(changed);
    setFetchError("");
    setQuery("");
    setCategory("ALL");
    setPage(1);
    searchInputRef.current?.focus();
  }

  function handleOpenDetail(record: ArchiveItem) {
    onSelect(record);
    setDetailModalRecord(record);
  }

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
            caption=""
            icon={Archive}
            tone="blue"
          />
          <StatCard
            title="Pegawai PNS"
            value={stats.pns}
            caption=""
            icon={Users}
            tone="blue"
          />
          <StatCard
            title="PPPK Penuh Waktu"
            value={stats.pppkPenuhWaktu}
            caption=""
            icon={Briefcase}
            tone="gold"
            captionClassName="text-[#1D5FE0]"
          />
          <StatCard
            title="PPPK Paruh Waktu"
            value={stats.pppkParuhWaktu}
            caption=""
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
        title="Daftar Arsip Pegawai"
        records={resultRecords}
        loading={searching}
        error={fetchError}
        variant={isDetail ? "detail" : "dashboard"}
        page={page}
        pageSize={pageSize}
        totalFiltered={totalFiltered}
        totalPages={totalPages}
        onPageChange={(nextPage) => {
          setSearching(true);
          setFetchError("");
          setPage(nextPage);
        }}
        onOpenDetail={handleOpenDetail}
        onResetFilters={handleResetFilters}
        onRetry={() => {
          setSearching(true);
          setFetchError("");
          setRetryToken((count) => count + 1);
        }}
      />

      <EmployeeDetailModal
        key={detailModalRecord?.noBendel ?? "closed"}
        record={detailModalRecord}
        isAdmin={isAdmin}
        onClose={() => setDetailModalRecord(null)}
        onNavigate={onNavigate}
        onNotify={onNotify}
      />
    </div>
  );
}
