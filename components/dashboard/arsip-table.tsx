"use client";

import { AlertCircle, Info, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import {
  formatBendel,
  formatNumber,
  type ArchiveItem,
} from "@/components/arsip-types";

export function ArsipTable({
  title = "Daftar Arsip Pegawai",
  records,
  loading = false,
  error = "",
  variant = "dashboard",
  page = 1,
  pageSize = 10,
  totalFiltered = 0,
  totalPages = 1,
  onPageChange,
  onOpenDetail,
  onResetFilters,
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
  onPageChange?: (nextPage: number) => void;
  onOpenDetail: (record: ArchiveItem) => void;
  onResetFilters?: () => void;
  onRetry?: () => void;
}) {
  const isDetail = variant === "detail";
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const firstItem = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastItem = Math.min(firstItem + records.length - 1, totalFiltered);

  return (
    <Card className="overflow-hidden">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          isDetail ? "px-6 py-5 sm:px-7" : "px-6 pb-4 pt-6 sm:px-7"
        }`}
      >
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[#0B2447]">
            {title}
          </h2>
          {loading && records.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-2.5 py-1 text-xs font-semibold text-[#1D5FE0]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D5FE0]" />
              Memuat
            </span>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="px-6 pb-10 pt-4 text-center sm:px-7">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDE8E8] text-[#D61F26]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-semibold text-[#0B2447]">
            Gagal memuat data arsip
          </p>
          <p className="mt-1 text-sm text-[#6B7A90]">{error}</p>
          {onRetry ? (
            <Button variant="navy" size="sm" onClick={onRetry} className="mt-4">
              Coba Lagi
            </Button>
          ) : null}
        </div>
      ) : loading && records.length === 0 ? (
        <div className={isDetail ? "" : "px-6 pb-6 sm:px-7"}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-[0.06em] text-[#6B7A90]">
                  <th className="w-16 px-6 py-3.5">NO</th>
                  <th className="px-4 py-3.5">NAMA</th>
                  <th className="px-4 py-3.5">NIP</th>
                  <th className="px-4 py-3.5">NO. BENDEL</th>
                  <th className="px-4 py-3.5">KATEGORI</th>
                  <th className="px-6 py-3.5 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF2]">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-[68px]">
                    <td className="px-6 py-4">
                      <div className="h-4 w-6 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-4">
                      <div className="h-7 w-24 animate-pulse rounded-full bg-slate-200" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="ml-auto h-9 w-28 animate-pulse rounded-lg bg-slate-200" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : records.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5F7FB] text-[#6B7A90]">
            <Search className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-semibold text-[#0B2447]">
            Data tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-[#6B7A90]">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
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
        <div className={isDetail ? "" : "px-6 pb-6 sm:px-7"}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr
                  className={`border-y border-[#E5EAF2] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-[0.06em] text-[#6B7A90] ${
                    isDetail ? "" : "border-t-0"
                  }`}
                >
                  <th
                    className={`w-[72px] py-3.5 font-semibold ${
                      isDetail ? "pl-7 pr-4" : "rounded-l-xl pl-5 pr-4"
                    }`}
                  >
                    NO
                  </th>
                  <th className="px-4 py-3.5 font-semibold">NAMA</th>
                  <th className="px-4 py-3.5 font-semibold">NIP</th>
                  <th className="px-4 py-3.5 font-semibold">NO. BENDEL</th>
                  <th className="px-4 py-3.5 font-semibold">KATEGORI</th>
                  <th
                    className={`w-[168px] py-3.5 text-right font-semibold ${
                      isDetail ? "pl-4 pr-7" : "rounded-r-xl pl-4 pr-5"
                    }`}
                  >
                    AKSI
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF2]">
                {records.map((record, index) => {
                  const rowNumber = onPageChange
                    ? (safePage - 1) * pageSize + index + 1
                    : index + 1;
                  return (
                    <tr
                      key={`${record.id}-${record.noBendel}`}
                      onClick={() => onOpenDetail(record)}
                      className={`group cursor-pointer transition duration-150 hover:bg-[#F8FAFC] ${
                        isDetail ? "h-[70px]" : "h-[64px]"
                      }`}
                    >
                      <td
                        className={`text-sm font-medium text-[#6B7A90] ${
                          isDetail ? "pl-7 pr-4" : "pl-5 pr-4"
                        }`}
                      >
                        {rowNumber}
                      </td>
                      <td className="max-w-[260px] px-4 py-3.5">
                        <span
                          className="block truncate text-[15px] font-semibold text-[#0B2447]"
                          title={record.nama || "Nama belum tersedia"}
                        >
                          {record.nama || "Nama belum tersedia"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-identity text-sm text-[#0B2447]/85">
                        {record.nip || "-"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-sm font-semibold text-[#0B2447]">
                        {formatBendel(record.noBendel)}
                      </td>
                      <td className="px-4 py-3.5">
                        <CategoryBadge record={record} />
                      </td>
                      <td
                        className={`py-3.5 text-right ${
                          isDetail ? "pl-4 pr-7" : "pl-4 pr-5"
                        }`}
                      >
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpenDetail(record);
                          }}
                          className="min-h-[38px] rounded-lg px-3.5 text-xs font-semibold"
                        >
                          <Info className="h-4 w-4" />
                          <span>Info Detail</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!error && totalFiltered > 0 && onPageChange ? (
        <div className="flex flex-col gap-3 border-t border-[#E5EAF2] bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-sm text-[#6B7A90]">
            Menampilkan{" "}
            <span className="font-semibold text-[#0B2447]">
              {formatNumber(firstItem)}-{formatNumber(lastItem)}
            </span>{" "}
            dari{" "}
            <span className="font-semibold text-[#0B2447]">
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
