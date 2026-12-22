"use client";

import {
  AlertCircle,
  Download,
  Info,
  LoaderCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import {
  formatBendel,
  formatNumber,
  type ArchiveItem,
  type CategoryFilter,
  type StatusFilter,
} from "@/components/arsip-types";

export function ArsipTable({
  title = "Daftar Arsip Pegawai Terbaru",
  records,
  loading = false,
  error = "",
  variant = "dashboard",
  page = 1,
  pageSize = 10,
  totalFiltered = 0,
  totalPages = 1,
  canDelete = false,
  onDeleteRecord,
  onExport,
  exportBusy = false,
  onPageChange,
  onOpenDetail,
  onResetFilters,
  activeCategory,
  activeStatus,
  onSearchAllCategories,
  onRetry,
}: {
  title?: string;
  records: ArchiveItem[];
  loading?: boolean;
  error?: string;
  variant?: "dashboard" | "detail";
  page?: number;
  pageSize?: number;
  totalFiltered?: number;
  totalPages?: number;
  canDelete?: boolean;
  onDeleteRecord?: (record: ArchiveItem) => void;
  onExport?: () => void;
  exportBusy?: boolean;
  onPageChange?: (nextPage: number) => void;
  onOpenDetail: (record: ArchiveItem) => void;
  onResetFilters?: () => void;
  activeCategory?: CategoryFilter;
  activeStatus?: StatusFilter;
  onSearchAllCategories?: () => void;
  onRetry?: () => void;
}) {
  const isDetail = variant === "detail";
  const showRowDelete = isDetail && canDelete && Boolean(onDeleteRecord);
  const categoryLabel =
    activeCategory === "PNS"
      ? "PNS"
      : activeCategory === "PPPK"
        ? "Semua PPPK"
        : activeCategory === "PENUH_WAKTU"
          ? "PPPK Penuh Waktu"
          : activeCategory === "PARUH_WAKTU"
            ? "PPPK Paruh Waktu"
            : "Semua Kategori";
  const statusLabel =
    activeStatus === "tanpa_nip"
      ? "Tanpa NIP"
      : activeStatus === "perlu_cek"
        ? "Perlu Cek"
        : "Arsip Terverifikasi";

  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const firstItem = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastItem = Math.min(firstItem + records.length - 1, totalFiltered);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5ECF7] bg-gradient-to-r from-[#F7FAFF] to-white px-6 py-4">
        <div className="flex items-center gap-3">
          <h2 className="text-[17px] font-extrabold tracking-tight text-[#08204D]">
            {title}
          </h2>
          <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8]">
            {formatNumber(totalFiltered)} data
          </span>
          {loading && records.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-2.5 py-1 text-xs font-semibold text-[#1D63ED]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D63ED]" />
              Memuat
            </span>
          ) : null}
        </div>
        {isDetail && onExport ? (
          <button
            type="button"
            onClick={onExport}
            disabled={exportBusy}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#153A65] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportBusy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Ekspor (.xlsx)
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="px-6 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#DC2626]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-[#08204D]">
            Gagal memuat data arsip
          </p>
          <p className="mt-1 text-sm text-[#60728D]">{error}</p>
          {onRetry ? (
            <Button variant="navy" size="sm" onClick={onRetry} className="mt-4">
              Coba Lagi
            </Button>
          ) : null}
        </div>
      ) : loading && records.length === 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="bg-[#EEF4FC] text-[12px] font-bold uppercase tracking-[0.06em] text-[#3E557B]">
                <th className="w-16 px-6 py-3.5">NO</th>
                <th className="px-4 py-3.5">NAMA</th>
                <th className="px-4 py-3.5">NIP</th>
                <th className="px-4 py-3.5">NO. BENDEL</th>
                <th className="px-4 py-3.5">KATEGORI</th>
                <th className="px-6 py-3.5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5ECF7]">
              {Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="h-[62px]">
                  <td className="px-6 py-3.5">
                    <div className="h-4 w-6 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="h-7 w-24 animate-pulse rounded-full bg-slate-200" />
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="ml-auto h-9 w-28 animate-pulse rounded-lg bg-slate-200" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : records.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FC] text-[#60728D]">
            <Search className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-[#08204D]">
            Data tidak ditemukan
          </p>
          {activeCategory &&
          activeCategory !== "ALL" &&
          activeStatus &&
          activeStatus !== "ALL" ? (
            <>
              <p className="mt-1 text-sm text-[#60728D]">
                Tidak ada data {categoryLabel} dengan status {statusLabel}.
              </p>
              {onSearchAllCategories ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onSearchAllCategories}
                  className="mt-4"
                >
                  Cari di Semua Kategori
                </Button>
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-sm text-[#60728D]">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
          )}
          {onResetFilters ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="mt-4"
            >
              Reset Filter
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#DCE6F5] bg-[#EEF4FC] text-[12px] font-bold uppercase tracking-[0.06em] text-[#3E557B]">
                <th className="w-[72px] py-3.5 pl-6 pr-4 font-bold">NO</th>
                <th className="px-4 py-3.5 font-bold">NAMA</th>
                <th className="px-4 py-3.5 font-bold">NIP</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-bold">
                  NO. BENDEL
                </th>
                <th className="px-4 py-3.5 font-bold">KATEGORI</th>
                <th
                  className={`py-3.5 pl-4 pr-6 text-right font-bold ${
                    showRowDelete ? "w-[216px]" : "w-[168px]"
                  }`}
                >
                  AKSI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5ECF7] bg-white">
              {records.map((record, index) => {
                const rowNumber = onPageChange
                  ? (safePage - 1) * pageSize + index + 1
                  : index + 1;
                const employeeName = record.nama || "Nama belum tersedia";

                return (
                  <tr
                    key={`${record.id}-${record.noBendel}`}
                    onClick={() => onOpenDetail(record)}
                    className={`group cursor-pointer transition duration-150 hover:bg-[#F3F8FF] ${
                      isDetail ? "h-[64px]" : "h-[60px]"
                    }`}
                  >
                    <td className="pl-6 pr-4 text-sm font-semibold text-[#60728D]">
                      {rowNumber}
                    </td>
                    <td className="max-w-[270px] px-4 py-3">
                      <span
                        className="block truncate text-[14.5px] font-bold text-[#08204D]"
                        title={employeeName}
                      >
                        {employeeName}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-identity text-[13.5px] text-[#334155]">
                      {record.nip || "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[13.5px] font-bold text-[#0B2D6E]">
                      {formatBendel(record.noBendel)}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge record={record} />
                    </td>
                    <td className="py-3 pl-4 pr-6 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpenDetail(record);
                          }}
                          className="min-h-[38px] rounded-lg px-3.5 text-xs font-bold"
                        >
                          <Info className="h-4 w-4" />
                          <span>Info Detail</span>
                        </Button>

                        {showRowDelete && (
                          <button
                            type="button"
                            title={`Hapus data ${employeeName}`}
                            aria-label={`Hapus data ${employeeName}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onDeleteRecord?.(record);
                            }}
                            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[#FCA5A5] bg-white text-[#DC2626] transition duration-150 hover:bg-[#FEF2F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!error && totalFiltered > 0 && onPageChange ? (
        <div className="flex flex-row items-center justify-between gap-3 border-t border-[#E5ECF7] bg-[#F8FBFF] px-6 py-3.5">
          <p className="text-xs font-medium text-[#60728D]">
            Menampilkan{" "}
            <span className="font-bold text-[#08204D]">
              {formatNumber(firstItem)}-{formatNumber(lastItem)}
            </span>{" "}
            dari{" "}
            <span className="font-bold text-[#08204D]">
              {formatNumber(totalFiltered)}
            </span>{" "}
            data
          </p>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPageChange={onPageChange}
            disabled={loading}
          />
        </div>
      ) : null}
    </Card>
  );
}
