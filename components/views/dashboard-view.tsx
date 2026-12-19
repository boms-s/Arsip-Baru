"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BriefcaseBusiness,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileWarning,
  Printer,
  Search,
  Users,
  X,
} from "lucide-react";
import { Avatar, PageHeading, Panel } from "@/components/dashboard-ui";
import { compareBendelAscending } from "@/lib/bendel";
import {
  categoryLabel,
  formatBendel,
  formatNumber,
  matchesCategory,
  type ArchiveItem,
  type CategoryFilter,
  type ViewId,
} from "@/components/arsip-types";

const PAGE_SIZE = 8;
const DETAIL_ROW_HEIGHT = 36;
const DETAIL_VISIBLE_ROWS = 70;
const DETAIL_OVERSCAN = 10;

const categoryFilters: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Semua Data" },
  { value: "PNS", label: "PNS" },
  { value: "PENUH_WAKTU", label: "PPPK Penuh Waktu" },
  { value: "PARUH_WAKTU", label: "PPPK Paruh Waktu" },
];

export default function DashboardView({
  records,
  updatedAt,
  mode = "dashboard",
  selectedRecord,
  isAdmin = false,
  onSelect,
  onNavigate,
  onNotify,
}: {
  records: ArchiveItem[];
  updatedAt: string;
  mode?: "dashboard" | "detail";
  selectedRecord: ArchiveItem | null;
  isAdmin?: boolean;
  onSelect: (record: ArchiveItem) => void;
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string) => void;
}) {
  const compact = mode !== "dashboard";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [page, setPage] = useState(1);
  const [virtualStart, setVirtualStart] = useState(0);
  const searchInput = useRef<HTMLInputElement>(null);
  const tableScrollContainer = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("id-ID");
    return records
      .filter((record) => {
        if (!matchesCategory(record, category)) return false;
        if (!needle) return true;
        return [
          record.nama,
          record.nip,
          String(record.noBendel),
          formatBendel(record.noBendel),
          record.rackLabel,
          record.boxLabel,
          record.rackLabel ? `rak ${record.rackLabel}` : "",
          record.boxLabel ? `kotak ${record.boxLabel}` : "",
        ]
          .join(" ")
          .toLocaleLowerCase("id-ID")
          .includes(needle);
      })
      .sort(compareBendelAscending);
  }, [category, query, records]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, pageCount);
  const pageRecords = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const rowStart = compact
    ? Math.min(virtualStart, Math.max(0, filtered.length - DETAIL_VISIBLE_ROWS))
    : 0;
  const tableRecords = compact
    ? filtered.slice(rowStart, rowStart + DETAIL_VISIBLE_ROWS)
    : pageRecords;
  const topSpacerHeight = compact ? rowStart * DETAIL_ROW_HEIGHT : 0;
  const bottomSpacerHeight = compact
    ? Math.max(0, (filtered.length - rowStart - tableRecords.length) * DETAIL_ROW_HEIGHT)
    : 0;
  const stats = [
    {
      label: "Total Arsip Pegawai (Bendel)",
      value: formatNumber(records.length),
      note: "Record terindeks",
      icon: Archive,
      className: "text-[#0B2545] bg-blue-50",
    },
    {
      label: "Pegawai PNS",
      value: formatNumber(
        records.filter((record) => record.kategori === "PNS").length,
      ),
      note: "Kategori dari API arsip",
      icon: Users,
      className: "text-[#0B2545] bg-blue-50",
    },
    {
      label: "PPPK Penuh Waktu",
      value: formatNumber(
        records.filter((record) => record.pppkType === "PENUH_WAKTU").length,
      ),
      note: "Font Biru Excel",
      icon: BriefcaseBusiness,
      className: "text-[#8A6B25] bg-[#FAF5E9]",
    },
    {
      label: "PPPK Paruh Waktu",
      value: formatNumber(
        records.filter((record) => record.pppkType === "PARUH_WAKTU").length,
      ),
      note: "Font Merah Excel",
      icon: BriefcaseBusiness,
      className: "text-red-700 bg-red-50",
    },
  ];

  function resetFilters() {
    setQuery("");
    setCategory("ALL");
    setPage(1);
    setVirtualStart(0);
    tableScrollContainer.current?.scrollTo({ top: 0 });
    searchInput.current?.focus();
  }

  function setCategoryFilter(value: CategoryFilter) {
    setCategory(value);
    setPage(1);
    setVirtualStart(0);
    tableScrollContainer.current?.scrollTo({ top: 0 });
  }

  const firstItem = filtered.length ? (activePage - 1) * PAGE_SIZE + 1 : 0;
  const lastItem = Math.min(activePage * PAGE_SIZE, filtered.length);
  const headCellClass = compact
    ? "sticky top-0 z-10 border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-700"
    : "px-2.5 py-3 font-semibold";
  const bodyCellClass = compact
    ? "h-9 border border-slate-300 px-2.5 py-1.5 text-xs"
    : "px-2.5 py-3.5";
  const numberCellClass = compact
    ? "h-9 border border-slate-300 px-1 py-1.5 text-xs"
    : headCellClass;

  function handleTableScroll(event: React.UIEvent<HTMLDivElement>) {
    if (!compact) return;
    const nextStart = Math.max(
      0,
      Math.floor(event.currentTarget.scrollTop / DETAIL_ROW_HEIGHT) -
        DETAIL_OVERSCAN,
    );
    setVirtualStart((current) => (current === nextStart ? current : nextStart));
  }

  return (
    <div className="animate-content-enter">
      <PageHeading
        eyebrow={compact ? "DATA KEPEGAWAIAN" : "RINGKASAN ARSIP"}
        title={
          mode === "detail"
            ? "Detail Pegawai & Locator"
            : "Beranda / Dashboard"
        }
        description={
          mode === "detail"
            ? "Pilih pegawai untuk meninjau profil, kategori, dan lokasi arsip."
            : compact
            ? "Cari arsip pegawai dan tinjau profil serta lokasi fisiknya."
            : "Ringkasan data arsip kepegawaian dan locator fisik."
        }
        action={
          updatedAt ? (
            <p className="text-xs text-slate-500">
              Sinkronisasi{" "}
              <span className="font-semibold text-slate-700">
                {formatDate(updatedAt)}
              </span>
            </p>
          ) : undefined
        }
      />

      {!compact && (
        <section
          aria-label="Statistik arsip"
          className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {stats.map(({ label, value, note, icon: Icon, className }) => (
            <Panel key={label} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="min-h-10 text-sm font-semibold leading-relaxed text-slate-600">
                  {label}
                </p>
                <span className={`rounded-xl p-2 ${className}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p
                className={`mt-2 text-3xl font-bold tracking-tight sm:text-4xl ${
                  label === "PPPK Paruh Waktu"
                    ? "text-red-700"
                    : "text-[#0B2545]"
                }`}
              >
                {value}
              </p>
              <p
                className={`mt-2 text-xs font-medium ${
                  label === "PPPK Paruh Waktu"
                    ? "text-rose-600"
                    : "text-slate-600"
                }`}
              >
                {note}
              </p>
            </Panel>
          ))}
        </section>
      )}

      <Panel className="mb-5 p-4 sm:p-5">
        <label className="relative block">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInput}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
              setVirtualStart(0);
              tableScrollContainer.current?.scrollTo({ top: 0 });
            }}
            placeholder="Cari nama, NIP, No. Bendel, Rak, atau Kotak..."
            aria-label="Smart Search arsip pegawai"
            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm outline-none transition focus:border-[#C8A24A] focus:ring-4 focus:ring-[#C8A24A]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(1);
                setVirtualStart(0);
                tableScrollContainer.current?.scrollTo({ top: 0 });
              }}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-slate-500">
            Filter cepat
          </span>
          {categoryFilters.map((filter) => {
            const active = category === filter.value;
            return (
              <button
                type="button"
                key={filter.value}
                onClick={() => setCategoryFilter(filter.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#0B2545] bg-[#0B2545] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#C8A24A] hover:bg-[#FCF9F1]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-[#0B2545]"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Lokasi fisik dan subkategori PPPK ditampilkan jika tersedia di data
          arsip.
        </p>
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(310px,1fr)]">
        <Panel className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-bold text-[#0B2545]">
                Daftar Arsip Pegawai Terbaru
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Klik baris untuk melihat profil dan locator.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
              {formatNumber(filtered.length)} data
            </span>
          </div>
          {tableRecords.length === 0 ? (
            <div className="p-10 text-center">
              <Search className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                {records.length === 0
                  ? "Belum ada data arsip pegawai"
                  : "Tidak ada data yang cocok"}
              </p>
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 text-xs font-semibold text-[#806321] hover:underline"
                >
                  Reset filter
                </button>
              )}
            </div>
          ) : (
            <div
              ref={tableScrollContainer}
              onScroll={handleTableScroll}
              className={
                compact
                  ? "max-h-[72vh] overflow-y-auto overflow-x-hidden"
                  : "overflow-hidden"
              }
            >
              <table
                className={`w-full table-fixed text-left text-xs ${
                  compact ? "border-collapse" : ""
                }`}
              >
                <colgroup>
                  {compact ? (
                    <>
                      <col className="w-[8%]" />
                      <col className="w-[30%]" />
                      <col className="w-[22%]" />
                      <col className="w-[20%]" />
                      <col className="w-[20%]" />
                    </>
                  ) : (
                    <>
                      <col className="w-[19%]" />
                      <col className="w-[29%]" />
                      <col className="w-[19%]" />
                      <col className="w-[17%]" />
                      <col className="w-[16%]" />
                    </>
                  )}
                </colgroup>
                <thead
                  className={
                    compact
                      ? "bg-slate-100 text-xs uppercase tracking-wide text-slate-700"
                      : "bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"
                  }
                >
                  <tr>
                    {compact ? (
                      <>
                        <th className={numberCellClass}>No</th>
                        <th className={headCellClass}>Nama</th>
                        <th className={headCellClass}>NIP</th>
                        <th className={headCellClass}>No Bendel</th>
                        <th className={headCellClass}>Kategori</th>
                      </>
                    ) : (
                      <>
                        <th className={headCellClass}>NIP</th>
                        <th className={headCellClass}>Nama Pegawai</th>
                        <th className={headCellClass}>Kategori</th>
                        <th className={headCellClass}>No. Bendel</th>
                        <th className={headCellClass}>Status</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className={compact ? "" : "divide-y divide-slate-100"}>
                  {topSpacerHeight > 0 && (
                    <tr aria-hidden="true">
                      <td
                        colSpan={5}
                        className="border-0 p-0"
                        style={{ height: topSpacerHeight }}
                      />
                    </tr>
                  )}
                  {tableRecords.map((record, index) => {
                    const selected =
                      selectedRecord?.noBendel === record.noBendel;
                    return (
                      <tr
                        key={`${record.id}-${record.noBendel}`}
                        style={compact ? { height: DETAIL_ROW_HEIGHT } : undefined}
                        tabIndex={0}
                        onClick={() => onSelect(record)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onSelect(record);
                          }
                        }}
                        className={`${compact ? "h-9" : ""} cursor-pointer transition ${
                          selected
                            ? compact
                              ? "bg-blue-100"
                              : "bg-[#FCF9F1]"
                            : compact
                              ? "hover:bg-blue-50 focus:bg-blue-50"
                              : "hover:bg-slate-50 focus:bg-slate-50"
                        }`}
                      >
                        {compact ? (
                          <>
                            <td className={`${numberCellClass} text-center text-slate-500`}>
                              {rowStart + index + 1}
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden`}>
                              <span className="block truncate font-semibold text-slate-800" title={record.nama}>
                                {record.nama || "Nama belum tersedia"}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden font-identity text-slate-600`}>
                              <span className="block truncate" title={record.nip || "-"}>
                                {record.nip || "-"}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden font-mono font-semibold text-slate-800`}>
                              <span className="block truncate" title={formatBendel(record.noBendel)}>
                                {formatBendel(record.noBendel)}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden`}>
                              <CategoryBadge record={record} />
                            </td>
                          </>
                        ) : (
                          <>
                            <td className={`${bodyCellClass} overflow-hidden font-identity text-[10px] text-slate-500`}>
                              <span className="block truncate" title={record.nip || "-"}>
                                {record.nip || "-"}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden`}>
                              <span className="block truncate font-semibold text-slate-800" title={record.nama}>
                                {record.nama || "Nama belum tersedia"}
                              </span>
                              <span className="mt-0.5 block truncate font-identity text-[10px] text-slate-400">
                                {formatBendel(record.noBendel)}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden`}>
                              <CategoryBadge record={record} />
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden font-mono text-xs font-semibold text-slate-800`}>
                              <span className="block truncate" title={formatBendel(record.noBendel)}>
                                {formatBendel(record.noBendel)}
                              </span>
                            </td>
                            <td className={`${bodyCellClass} overflow-hidden`}>
                              <RecordStatus status={record.statusData} />
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                  {bottomSpacerHeight > 0 && (
                    <tr aria-hidden="true">
                      <td
                        colSpan={5}
                        className="border-0 p-0"
                        style={{ height: bottomSpacerHeight }}
                      />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {!compact && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
              <p className="text-xs text-slate-500">
                {firstItem}–{lastItem} dari {formatNumber(filtered.length)}
              </p>
              <div className="flex items-center gap-2">
                <span className="mr-1 text-xs text-slate-500">
                  {activePage}/{pageCount}
                </span>
                <PaginationButton
                  label="Halaman sebelumnya"
                  disabled={activePage <= 1}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </PaginationButton>
                <PaginationButton
                  label="Halaman berikutnya"
                  disabled={activePage >= pageCount}
                  onClick={() =>
                    setPage((current) => Math.min(pageCount, current + 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </PaginationButton>
              </div>
            </div>
          )}
        </Panel>

        <ProfileLocatorPanel
          key={selectedRecord?.noBendel ?? "empty"}
          record={selectedRecord}
          isAdmin={isAdmin}
          onNavigate={onNavigate}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
}

function ProfileLocatorPanel({
  record,
  isAdmin,
  onNavigate,
  onNotify,
}: {
  record: ArchiveItem | null;
  isAdmin: boolean;
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string) => void;
}) {
  const photoInput = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState(false);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  if (!record) {
    return (
      <Panel className="p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A78332]">
          Profil Pegawai
        </p>
        <h2 className="mt-1 font-bold text-[#0B2545]">
          Detail Profil & Archive Locator
        </h2>
        <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
          <Archive className="h-9 w-9 text-slate-300" />
          <p className="mt-3 max-w-xs text-sm text-slate-500">
            Pilih pegawai untuk melihat detail & lokasi arsip
          </p>
        </div>
      </Panel>
    );
  }

  const imageUrl =
    previewUrl || (record.nip ? `/api/foto/${encodeURIComponent(record.nip)}` : "");

  function handlePhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Pilih file gambar untuk pratinjau.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setPhotoError(false);
    onNotify("Foto belum tersimpan ke server.");
  }

  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A78332]">
          Profil Pegawai
        </p>
        <h2 className="mt-1 font-bold text-[#0B2545]">
          Detail Profil & Archive Locator
        </h2>
      </div>
      <div className="p-5">
        <div className="flex flex-col items-center text-center">
          {imageUrl && !photoError ? (
            <Image
              src={imageUrl}
              alt={`Foto ${record.nama}`}
              width={88}
              height={88}
              unoptimized
              onError={() => setPhotoError(true)}
              className="h-[88px] w-[88px] rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <Avatar name={record.nama} size="lg" />
          )}
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => handlePhoto(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => photoInput.current?.click()}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#806321] hover:underline"
          >
            <Camera className="h-3.5 w-3.5" />
            {previewUrl ? "Ubah Foto" : "Unggah / Ubah Foto"}
          </button>
          <h3 className="mt-3 text-lg font-bold text-[#0B2545]">
            {record.nama || "Nama belum tersedia"}
          </h3>
          <p className="mt-1 break-all font-identity text-xs text-slate-500">
            {record.nip || "NIP belum tersedia"}
          </p>
          <div className="mt-2">
            <CategoryBadge record={record} />
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#E8D9B3] bg-[#FCF9F1] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#806321]">
              Archive Locator
            </p>
          </div>
          <div className="mt-3 w-full rounded-xl border border-[#E2E8F0] bg-white p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Nomor Bendel
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-[#0B2545] sm:text-4xl">
              {formatBendel(record.noBendel)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 md:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
          <ActionButton
            className="bg-[#C8A24A] text-white hover:bg-[#B48D36]"
            onClick={() => onNavigate("labels")}
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Label SIK
          </ActionButton>
          <ActionButton
            className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            onClick={() => onNavigate(isAdmin ? "adminData" : "manage")}
          >
            {isAdmin ? "Perbaiki Data" : "Tambah Data"}
          </ActionButton>
          <ActionButton
            className="bg-[#0B2545] text-white hover:bg-[#153A65]"
            onClick={() => onNavigate("export")}
          >
            Ekspor .xlsx
          </ActionButton>
        </div>
      </div>
    </Panel>
  );
}

function CategoryBadge({ record }: { record: ArchiveItem }) {
  const isPartTime = record.pppkType === "PARUH_WAKTU";
  const isFullTime = record.pppkType === "PENUH_WAKTU";
  return (
    <span
      className={`inline-flex max-w-full truncate rounded-full border px-2 py-1 text-[10px] font-semibold ${
        isPartTime
          ? "border-red-200 bg-red-50 text-red-700"
          : isFullTime
            ? "border-[#E8D9B3] bg-[#FCF9F1] text-[#806321]"
            : record.kategori === "PNS"
              ? "border-blue-200 bg-blue-50 text-[#0B2545]"
              : "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      {categoryLabel(record)}
    </span>
  );
}

function RecordStatus({ status }: { status: ArchiveItem["statusData"] }) {
  const content =
    status === "lengkap"
      ? {
          label: "Lengkap",
          className: "bg-emerald-50 text-emerald-700",
          icon: <CheckCircle2 className="h-3 w-3" />,
        }
      : status === "tanpa_nip"
        ? {
            label: "Tanpa NIP",
            className: "bg-slate-100 text-slate-600",
            icon: null,
          }
        : {
            label: "Perlu Cek",
            className: "bg-amber-50 text-amber-800",
            icon: <FileWarning className="h-3 w-3" />,
          };
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${content.className}`}
    >
      {content.icon}
      {content.label}
    </span>
  );
}

function ActionButton({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-center text-[10px] font-semibold transition ${className}`}
    >
      {children}
    </button>
  );
}

function PaginationButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
