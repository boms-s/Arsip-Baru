"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileUp,
  FileWarning,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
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
  type ViewId,
} from "@/components/arsip-types";

function EmployeeRowAvatar({ record }: { record: ArchiveItem }) {
  const [imgError, setImgError] = useState(false);
  const initial = (record.nama?.trim()[0] || "P").toUpperCase();
  const src = record.nip ? `/api/foto/${encodeURIComponent(record.nip)}` : "";

  if (src && !imgError) {
    return (
      <Image
        src={src}
        alt=""
        width={30}
        height={30}
        unoptimized
        onError={() => setImgError(true)}
        className="h-[30px] w-[30px] shrink-0 rounded-full border border-[#DCE6F5] object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#DBEAFE] to-[#BFDBFE] text-[11px] font-extrabold text-[#0B2D6E]"
    >
      {initial}
    </span>
  );
}

function StatusArsipPill({ status }: { status: ArchiveItem["statusData"] }) {
  if (status === "lengkap") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
        <CheckCircle2 className="h-3 w-3 text-[#16A34A]" />
        Terverifikasi
      </span>
    );
  }
  if (status === "tanpa_nip") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
        <FileWarning className="h-3 w-3 text-[#D97706]" />
        Tanpa NIP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
      <AlertCircle className="h-3 w-3 text-[#DC2626]" />
      Perlu Cek
    </span>
  );
}

export function DashboardSearchSection({
  records,
  loading,
  error,
  query,
  category,
  page,
  pageSize,
  totalFiltered,
  totalPages,
  canAddPegawai,
  canDelete,
  onApplySearch,
  onCategoryChange,
  onReset,
  onPageChange,
  onPageSizeChange,
  onOpenDetail,
  onQuickPrintLabel,
  onDeleteRecord,
  onNavigate,
  onRetry,
}: {
  records: ArchiveItem[];
  loading: boolean;
  error: string;
  query: string;
  category: CategoryFilter;
  page: number;
  pageSize: number;
  totalFiltered: number;
  totalPages: number;
  canAddPegawai: boolean;
  canDelete: boolean;
  onApplySearch: (nextQuery: string, nextCategory: CategoryFilter) => void;
  onCategoryChange: (nextCategory: CategoryFilter) => void;
  onReset: () => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onOpenDetail: (record: ArchiveItem) => void;
  onQuickPrintLabel: (record: ArchiveItem) => void;
  onDeleteRecord?: (record: ArchiveItem) => void;
  onNavigate: (view: ViewId) => void;
  onRetry: () => void;
}) {
  const [nameInput, setNameInput] = useState(query);
  const [nipInput, setNipInput] = useState("");
  const [bendelInput, setBendelInput] = useState("");

  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const combined =
      nipInput.trim() || bendelInput.trim() || nameInput.trim();
    onApplySearch(combined, category);
  }

  function handleResetAll() {
    setNameInput("");
    setNipInput("");
    setBendelInput("");
    onReset();
  }

  return (
    <Card className="overflow-hidden">
      {/* Top Tab Ribbon + 3 Colored Action Buttons */}
      <div className="flex items-center justify-between gap-3 border-b border-[#DCE6F5] bg-gradient-to-r from-[#F0F6FF] to-white pr-4">
        <div className="flex items-center">
          <div className="inline-flex items-center gap-2 rounded-br-2xl bg-gradient-to-r from-[#082356] via-[#0F3D8F] to-[#1D63ED] px-5 py-3 text-[13.5px] font-bold text-white shadow-xs">
            <Search className="h-4 w-4 text-[#FCE596]" />
            <span>Pencarian Arsip &amp; Data Pegawai</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("detail")}
            className="px-4 py-3 text-[13px] font-bold text-[#3E557B] transition hover:text-[#1D63ED]"
          >
            Direktori Pegawai
          </button>
          <button
            type="button"
            onClick={() => onNavigate("labels")}
            className="px-4 py-3 text-[13px] font-bold text-[#3E557B] transition hover:text-[#1D63ED]"
          >
            Cetak Label SIK
          </button>
          <button
            type="button"
            onClick={() => onNavigate("export")}
            className="px-4 py-3 text-[13px] font-bold text-[#3E557B] transition hover:text-[#1D63ED]"
          >
            Ekspor Data (.xlsx)
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 py-2">
          {canAddPegawai && (
            <>
              <Link
                href="/pegawai/tambah"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#22B55C] to-[#15803D] px-3.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(22,163,74,0.28)] transition hover:brightness-105"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Data</span>
              </Link>
              <Link
                href="/pegawai/tambah?tab=impor"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#7C5CFF] to-[#5B3CE0] px-3.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(124,92,255,0.28)] transition hover:brightness-105"
              >
                <FileUp className="h-3.5 w-3.5" />
                <span>Impor Excel</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => onNavigate("export")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#2470FA] to-[#1551CC] px-3.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(29,99,237,0.28)] transition hover:brightness-105"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor Data</span>
          </button>
        </div>
      </div>

      {/* Body: Left Filter Form + Right Results Table */}
      <div className="grid grid-cols-12 divide-x divide-[#E5ECF7]">
        {/* Left: Filter Pencarian */}
        <form
          onSubmit={handleFilterSubmit}
          className="col-span-3 flex flex-col justify-between bg-[#F9FBFF] p-4"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[13.5px] font-extrabold text-[#08204D]">
              <SlidersHorizontal className="h-4 w-4 text-[#1D63ED]" />
              <span>Filter Pencarian</span>
            </div>

            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <label
                htmlFor="dash-filter-nama"
                className="text-xs font-semibold text-[#334155]"
              >
                Nama Pegawai
              </label>
              <input
                id="dash-filter-nama"
                type="text"
                value={nameInput}
                onChange={(event) => {
                  const val = event.target.value;
                  setNameInput(val);
                  if (val) {
                    setNipInput("");
                    setBendelInput("");
                  }
                  onApplySearch(val, category);
                }}
                placeholder="Masukkan nama..."
                className="h-9 w-full rounded-lg border border-[#D4E0F2] bg-white px-2.5 text-xs text-[#08204D] outline-none transition placeholder:text-[#94A3B8] focus:border-[#1D63ED] focus:ring-2 focus:ring-[#1D63ED]/15"
              />
            </div>

            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <label
                htmlFor="dash-filter-nip"
                className="text-xs font-semibold text-[#334155]"
              >
                NIP
              </label>
              <input
                id="dash-filter-nip"
                type="text"
                inputMode="numeric"
                value={nipInput}
                onChange={(event) => {
                  const val = event.target.value;
                  setNipInput(val);
                  if (val) {
                    setNameInput("");
                    setBendelInput("");
                  }
                  onApplySearch(val, category);
                }}
                placeholder="Masukkan NIP..."
                className="h-9 w-full rounded-lg border border-[#D4E0F2] bg-white px-2.5 font-identity text-xs text-[#08204D] outline-none transition placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1D63ED] focus:ring-2 focus:ring-[#1D63ED]/15"
              />
            </div>

            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <label
                htmlFor="dash-filter-bendel"
                className="text-xs font-semibold text-[#334155]"
              >
                No. Bendel
              </label>
              <input
                id="dash-filter-bendel"
                type="text"
                value={bendelInput}
                onChange={(event) => {
                  const val = event.target.value;
                  setBendelInput(val);
                  if (val) {
                    setNameInput("");
                    setNipInput("");
                  }
                  onApplySearch(val, category);
                }}
                placeholder="Contoh: 0001..."
                className="h-9 w-full rounded-lg border border-[#D4E0F2] bg-white px-2.5 font-mono text-xs text-[#08204D] outline-none transition placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1D63ED] focus:ring-2 focus:ring-[#1D63ED]/15"
              />
            </div>

            <div className="grid grid-cols-[88px_1fr] items-center gap-2">
              <label
                htmlFor="dash-filter-kategori"
                className="text-xs font-semibold text-[#334155]"
              >
                Jenis Pegawai
              </label>
              <div className="relative">
                <select
                  id="dash-filter-kategori"
                  value={category}
                  onChange={(event) =>
                    onCategoryChange(event.target.value as CategoryFilter)
                  }
                  className="h-9 w-full appearance-none rounded-lg border border-[#D4E0F2] bg-white pl-2.5 pr-7 text-xs font-semibold text-[#08204D] outline-none transition focus:border-[#1D63ED] focus:ring-2 focus:ring-[#1D63ED]/15"
                >
                  <option value="ALL">Semua</option>
                  <option value="PNS">PNS</option>
                  <option value="PENUH_WAKTU">PPPK Penuh Waktu</option>
                  <option value="PARUH_WAKTU">PPPK Paruh Waktu</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#60728D]" />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 pt-2">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="min-h-[38px] flex-1"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Cari Data</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetAll}
              className="min-h-[38px] px-4"
            >
              Reset
            </Button>
          </div>
        </form>

        {/* Right: Hasil Pencarian Data Pegawai */}
        <div className="col-span-9 flex flex-col bg-white">
          <div className="flex items-center justify-between gap-2 px-5 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[14px] font-extrabold text-[#08204D]">
                Hasil Pencarian Data Pegawai
              </h2>
              <span className="text-xs font-semibold text-[#60728D]">
                ({formatNumber(totalFiltered)} data)
              </span>
              {loading && records.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D63ED]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D63ED]" />
                  Memuat
                </span>
              ) : null}
            </div>
          </div>

          {error ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-bold text-[#DC2626]">{error}</p>
              <Button
                variant="navy"
                size="sm"
                onClick={onRetry}
                className="mt-3"
              >
                Coba Lagi
              </Button>
            </div>
          ) : loading && records.length === 0 ? (
            <div className="space-y-2 px-5 pb-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-11 w-full animate-pulse rounded-lg bg-[#EEF4FC]"
                />
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-bold text-[#08204D]">
                Data tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-[#60728D]">
                Ubah kata kunci pencarian atau tekan Reset untuk melihat semua
                arsip.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-y border-[#DCE6F5] bg-[#EEF4FC] text-[11.5px] font-bold text-[#3E557B]">
                    <th className="w-[46px] py-2.5 pl-4 pr-2">No</th>
                    <th className="w-[44px] px-2 py-2.5">Foto</th>
                    <th className="px-3 py-2.5">Nama Pegawai</th>
                    <th className="px-3 py-2.5">NIP</th>
                    <th className="px-3 py-2.5">Jenis Pegawai</th>
                    <th className="whitespace-nowrap px-3 py-2.5">
                      No. Bendel
                    </th>
                    <th className="px-3 py-2.5">Status Arsip</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5ECF7] text-xs">
                  {records.map((record, index) => {
                    const rowNumber = (safePage - 1) * pageSize + index + 1;
                    const employeeName = record.nama || "Nama belum tersedia";

                    return (
                      <tr
                        key={`${record.id}-${record.noBendel}`}
                        onClick={() => onOpenDetail(record)}
                        className="h-[52px] cursor-pointer transition hover:bg-[#F3F8FF]"
                      >
                        <td className="pl-4 pr-2 font-semibold text-[#60728D]">
                          {rowNumber}
                        </td>
                        <td className="px-2 py-2">
                          <EmployeeRowAvatar record={record} />
                        </td>
                        <td className="max-w-[200px] px-3 py-2">
                          <span
                            className="block truncate text-[13px] font-bold text-[#08204D]"
                            title={employeeName}
                          >
                            {employeeName}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-identity text-[12px] text-[#334155]">
                          {record.nip || "-"}
                        </td>
                        <td className="px-3 py-2">
                          <CategoryBadge
                            record={record}
                            className="px-2.5 py-0.5 text-[11px] sm:text-[11px]"
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[12px] font-bold text-[#0B2D6E]">
                          {formatBendel(record.noBendel)}
                        </td>
                        <td className="px-3 py-2">
                          <StatusArsipPill status={record.statusData} />
                        </td>
                        <td className="py-2 pl-2 pr-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title={`Info detail ${employeeName}`}
                              aria-label={`Info detail ${employeeName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onOpenDetail(record);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1D63ED] transition hover:bg-[#DBEAFE]"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title={`Cetak label ${employeeName}`}
                              aria-label={`Cetak label ${employeeName}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onQuickPrintLabel(record);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#0B2D6E] transition hover:bg-[#EEF4FC]"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                            {canDelete && onDeleteRecord && (
                              <button
                                type="button"
                                title={`Hapus data ${employeeName}`}
                                aria-label={`Hapus data ${employeeName}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onDeleteRecord(record);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#DC2626] transition hover:bg-[#FEE2E2]"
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

          {/* Bottom Bar: Rows Per Page + Pagination */}
          {!error && totalFiltered > 0 && (
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E5ECF7] bg-[#F8FBFF] px-5 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#60728D]">
                <span>Tampilkan</span>
                <div className="relative">
                  <select
                    aria-label="Jumlah data per halaman"
                    value={pageSize}
                    onChange={(event) =>
                      onPageSizeChange(Number(event.target.value))
                    }
                    className="h-8 appearance-none rounded-lg border border-[#D4E0F2] bg-white pl-2.5 pr-6 text-xs font-bold text-[#08204D] outline-none focus:border-[#1D63ED]"
                  >
                    <option value={5}>5</option>
                    <option value={8}>8</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#60728D]" />
                </div>
                <span>data per halaman</span>
              </div>

              <Pagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={onPageChange}
                disabled={loading}
              />
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
