"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Printer, QrCode, Settings2, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import RecordCombobox from "@/components/label/record-combobox";
import { LabelPrintSheet } from "@/components/label/label-print-sheet";
import {
  formatBendel,
  type ArchiveItem,
  type CategoryFilter,
  type RecordSearch,
} from "@/components/arsip-types";
import {
  LABEL_PRESETS,
  type LabelPreset,
  type QrContentMode,
} from "@/lib/label-sik";

type GridPresetId = "sticker-2x5" | "sticker-2x6" | "sticker-3x6" | "custom";
type SearchType = "bendel" | "nama" | "nip";

const MILLIMETERS_TO_PX = 96 / 25.4;

function createCustomPreset(columns: number, rows: number): LabelPreset {
  return {
    id: "sticker-2x5",
    label: `Custom ${columns} × ${rows}`,
    columns,
    rows,
    sheetWidth: "210mm",
    sheetHeight: "297mm",
    labelWidth: "96mm",
    labelHeight: "48mm",
    gapX: "5mm",
    gapY: "6mm",
    padTop: "20.5mm",
    padLeft: "7mm",
  };
}

function buildPages(slots: Array<ArchiveItem | null>, capacity: number) {
  const pages: Array<Array<ArchiveItem | null>> = [];
  let lastFilledIndex = -1;
  for (let index = 0; index < slots.length; index++) {
    if (slots[index]) lastFilledIndex = index;
  }
  const pageCount = Math.max(1, Math.ceil((lastFilledIndex + 1) / capacity));
  for (let page = 0; page < pageCount; page++) {
    const offset = page * capacity;
    pages.push(
      Array.from(
        { length: capacity },
        (_, index) => slots[offset + index] ?? null,
      ),
    );
  }
  return pages;
}

function categoryLabel(category: CategoryFilter): string {
  if (category === "PNS") return "PNS";
  if (category === "PENUH_WAKTU") return "PPPK Penuh Waktu";
  if (category === "PARUH_WAKTU") return "PPPK Paruh Waktu";
  return "Semua Pegawai";
}

export default function LabelView({
  records,
  initialRecord,
  onSearchRecords,
  onNotify,
}: {
  records: ArchiveItem[];
  initialRecord: ArchiveItem | null;
  onSearchRecords: RecordSearch;
  onNotify: (message: string) => void;
}) {
  const [selected, setSelected] = useState<ArchiveItem | null>(
    initialRecord ?? records[0] ?? null,
  );
  const [slots, setSlots] = useState<Array<ArchiveItem | null>>(() =>
    Array.from({ length: 10 }, (_, index) =>
      index === 0 && initialRecord ? initialRecord : null,
    ),
  );
  const [activeSlot, setActiveSlot] = useState(0);
  const [previewPage, setPreviewPage] = useState(0);
  const [searchType, setSearchType] = useState<SearchType>("bendel");
  const [fullCategory, setFullCategory] = useState<CategoryFilter>("ALL");
  const [busy, setBusy] = useState(false);
  const [gridPreset, setGridPreset] =
    useState<GridPresetId>("sticker-2x5");
  const [customColumns, setCustomColumns] = useState(2);
  const [customRows, setCustomRows] = useState(5);
  const [qrMode, setQrMode] = useState<QrContentMode>("bendel");
  const [showCutLines, setShowCutLines] = useState(false);
  const [origin, setOrigin] = useState("");
  const [calibration, setCalibration] = useState({
    gapX: 5,
    gapY: 6,
    padTop: 20.5,
    padLeft: 7,
  });
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      setAvailableWidth(Math.max(200, entry.contentRect.width));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const preset = useMemo<LabelPreset>(() => {
    if (gridPreset === "custom") {
      return createCustomPreset(customColumns, customRows);
    }
    return LABEL_PRESETS[gridPreset];
  }, [customColumns, customRows, gridPreset]);

  const capacity = preset.columns * preset.rows;
  const sheetWMm = Number.parseFloat(preset.sheetWidth);
  const sheetHMm = Number.parseFloat(preset.sheetHeight);
  const sheetWPx = sheetWMm * MILLIMETERS_TO_PX;
  const sheetHPx = sheetHMm * MILLIMETERS_TO_PX;
  const pages = useMemo(
    () => buildPages(slots, capacity),
    [capacity, slots],
  );
  const filledCount = slots.filter(Boolean).length;
  const pageCount = pages.length;
  const safePreviewPage = Math.min(
    previewPage,
    Math.max(0, pageCount - 1),
  );
  const scale =
    availableWidth > 0
      ? Math.min(1, availableWidth / sheetWPx)
      : 1;

  function resizeSlots(columns: number, rows: number) {
    const nextCapacity = columns * rows;
    setSlots((current) =>
      Array.from(
        { length: Math.max(current.length, nextCapacity) },
        (_, index) => current[index] ?? null,
      ),
    );
    setActiveSlot((current) => Math.min(current, nextCapacity - 1));
  }

  function changeGridPreset(next: GridPresetId) {
    setGridPreset(next);
    setPreviewPage(0);
    if (next === "sticker-2x5") {
      resizeSlots(2, 5);
      setCalibration({ gapX: 5, gapY: 6, padTop: 20.5, padLeft: 7 });
    } else if (next === "sticker-2x6") {
      resizeSlots(2, 6);
      setCalibration({ gapX: 4, gapY: 3.5, padTop: 8.5, padLeft: 12 });
    } else if (next === "sticker-3x6") {
      resizeSlots(3, 6);
      setCalibration({ gapX: 4, gapY: 7, padTop: 8.5, padLeft: 7 });
    } else {
      resizeSlots(customColumns, customRows);
    }
  }

  function putRecord(record: ArchiveItem) {
    setSelected(record);
    setSlots((current) => {
      const next = [...current];
      const target =
        current[activeSlot] !== null
          ? activeSlot
          : current.findIndex((item) => item === null);
      const insertAt = target >= 0 ? target : activeSlot;
      next[insertAt] = record;
      return next;
    });
    setActiveSlot((current) =>
      current + 1 < slots.length ? current + 1 : current,
    );
  }

  function removeSlot(index: number) {
    setSlots((current) =>
      current.map((item, slot) => (slot === index ? null : item)),
    );
    setActiveSlot(index);
  }

  async function loadFullCategory() {
    setBusy(true);
    const controller = new AbortController();
    try {
      const allRecords: ArchiveItem[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const result = await onSearchRecords(
          "",
          fullCategory,
          page,
          5000,
          controller.signal,
        );
        allRecords.push(...result.records);
        totalPages = result.totalPages;
        page++;
      } while (page <= totalPages);

      setSlots((current) => {
        const next = [...current];
        let cursor = current.findIndex((item) => item === null);
        for (const record of allRecords) {
          if (cursor < 0) {
            next.push(record);
            cursor = next.length;
          } else {
            next[cursor] = record;
            cursor = next.findIndex(
              (item, index) => index > cursor && item === null,
            );
          }
        }
        return next;
      });
      setPreviewPage(0);
      onNotify(
        allRecords.length
          ? `${allRecords.length} data ${categoryLabel(fullCategory)} dimuat ke antrean.`
          : `Tidak ada data ${categoryLabel(fullCategory)}.`,
      );
    } catch (error) {
      onNotify(
        error instanceof Error
          ? error.message
          : "Gagal memuat data kategori.",
      );
    } finally {
      setBusy(false);
    }
  }

  function printLabels() {
    if (filledCount === 0) {
      onNotify("Belum ada label untuk dicetak.");
      return;
    }
    window.print();
  }

  return (
    <div className="animate-content-enter">
      <PageHeader
        eyebrow="DOKUMEN FISIK"
        title="Cetak Label"
        accentTitle="SIK"
        subtitle="Pilih pegawai, atur ukuran stiker, lalu cetak."
      />

      <div className="grid grid-cols-12 items-start gap-6">
        <Card className="col-span-5 p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B2447]">
            1. Pilih Pegawai
          </h2>

          <div className="mt-4">
            <label
              htmlFor="label-employee-search"
              className="text-xs font-semibold text-[#334155]"
            >
              Tambah Manual (Pencarian Spesifik)
            </label>
            <div className="mt-2 flex items-center gap-2">
              <select
                value={searchType}
                onChange={(event) =>
                  setSearchType(event.target.value as SearchType)
                }
                className="h-11 w-32 shrink-0 rounded-xl border border-[#E5EAF2] bg-white px-3 text-xs font-semibold text-[#0B2545]"
              >
                <option value="bendel">No. Bendel</option>
                <option value="nama">Nama</option>
                <option value="nip">NIP</option>
              </select>
              <div className="min-w-0 flex-1">
                <RecordCombobox
                  inputId="label-employee-search"
                  selected={selected}
                  onSelect={putRecord}
                  onSearch={onSearchRecords}
                  searchType={searchType}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-[#E5EAF2] p-4">
            <p className="text-xs font-bold text-[#0B2545]">
              Cetak / Download Full per Kategori
            </p>
            <select
              value={fullCategory}
              onChange={(event) =>
                setFullCategory(event.target.value as CategoryFilter)
              }
              className="mt-3 h-10 w-full rounded-lg border border-[#D4E0F2] px-3 text-xs"
            >
              <option value="ALL">Semua Pegawai</option>
              <option value="PNS">PNS</option>
              <option value="PENUH_WAKTU">PPPK Penuh Waktu</option>
              <option value="PARUH_WAKTU">PPPK Paruh Waktu</option>
            </select>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => void loadFullCategory()}
              className="mt-3 w-full"
            >
              {busy
                ? "Memuat..."
                : fullCategory === "ALL"
                  ? "Muat Semua Pegawai"
                  : `Muat Semua ${categoryLabel(fullCategory)}`}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filledCount === 0}
              onClick={printLabels}
              className="mt-2 w-full"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </Button>
            <p className="mt-2 text-[11px] leading-4 text-[#64748B]">
              Pilih &quot;Save as PDF&quot; pada dialog cetak untuk mengunduh PDF.
            </p>
          </div>

          <div className="mt-6 border-t border-[#E5EAF2] pt-5">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B2447]">
              2. Ukuran Stiker
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  ["sticker-2x5", "Besar", "2 × 5", "10 label", 2, 5],
                  ["sticker-2x6", "Sedang", "2 × 6", "12 label", 2, 6],
                  ["sticker-3x6", "Kecil", "3 × 6", "18 label", 3, 6],
                ] as const
              ).map(([id, name, grid, count, columns, rows]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => changeGridPreset(id)}
                  className={`rounded-xl border p-2 text-left ${
                    gridPreset === id
                      ? "border-[#1D4ED8] bg-[#EFF6FF]"
                      : "border-[#D4E0F2]"
                  }`}
                >
                  <span
                    className="mb-2 grid h-8 gap-0.5"
                    style={{
                      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                    }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: columns * rows }, (_, index) => (
                      <i
                        key={index}
                        className="rounded-[1px] border border-[#94A3B8] bg-white"
                      />
                    ))}
                  </span>
                  <span className="block text-xs font-bold text-[#0B2545]">
                    {name}
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold text-[#475569]">
                    {grid}
                  </span>
                  <span className="block text-[10px] text-[#64748B]">
                    {count}
                  </span>
                </button>
              ))}
            </div>

            <details className="mt-4 rounded-xl border border-[#E5EAF2] p-3">
              <summary className="cursor-pointer text-xs font-bold text-[#334155]">
                <Settings2 className="mr-2 inline h-4 w-4" />
                Pengaturan Lanjutan (Opsional)
              </summary>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="text-xs text-[#475569]">
                  Kolom
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={customColumns}
                    onChange={(event) => {
                      const value = Math.min(
                        3,
                        Math.max(1, Number(event.target.value)),
                      );
                      setCustomColumns(value);
                      setGridPreset("custom");
                      resizeSlots(value, customRows);
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#D4E0F2] px-2"
                  />
                </label>
                <label className="text-xs text-[#475569]">
                  Baris
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={customRows}
                    onChange={(event) => {
                      const value = Math.min(
                        8,
                        Math.max(1, Number(event.target.value)),
                      );
                      setCustomRows(value);
                      setGridPreset("custom");
                      resizeSlots(customColumns, value);
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#D4E0F2] px-2"
                  />
                </label>
              </div>
              <label className="mt-3 block text-xs text-[#475569]">
                Isi QR Code
                <select
                  value={qrMode}
                  onChange={(event) =>
                    setQrMode(event.target.value as QrContentMode)
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#D4E0F2] px-2"
                >
                  <option value="bendel">No. Bendel</option>
                  <option value="url">Link Detail</option>
                  <option value="offline">Info Offline</option>
                </select>
              </label>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(
                  [
                    ["padTop", "Margin atas"],
                    ["padLeft", "Margin kiri"],
                    ["gapX", "Jarak Kolom (mm)"],
                    ["gapY", "Jarak Baris (mm)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-[11px] text-[#475569]">
                    {label}
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={calibration[key]}
                      onChange={(event) =>
                        setCalibration((current) => ({
                          ...current,
                          [key]: Number(event.target.value),
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#D4E0F2] px-2"
                    />
                  </label>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-[#334155]">
                <input
                  type="checkbox"
                  checked={showCutLines}
                  onChange={(event) => setShowCutLines(event.target.checked)}
                />
                Garis bantu potong saat print
              </label>
            </details>
          </div>

          <div className="mt-6 border-t border-[#E5EAF2] pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B2447]">
                3. Ringkasan &amp; Cetak
              </h2>
              {filledCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSlots((current) => current.map(() => null))
                  }
                  className="text-xs font-semibold text-red-600"
                >
                  Kosongkan
                </button>
              )}
            </div>
            <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
              {slots.map((record, index) =>
                record ? (
                  <div
                    key={`${record.noBendel}-${index}`}
                    className="flex items-center justify-between rounded-lg border border-[#E5EAF2] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0B2545]">
                        {record.nama}
                      </p>
                      <p className="font-mono text-[10px] text-[#64748B]">
                        {formatBendel(record.noBendel)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSlot(index)}
                      className="rounded p-1.5 text-[#64748B] hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null,
              )}
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={printLabels}
              disabled={filledCount === 0}
              className="mt-4 w-full"
            >
              <Printer className="h-4 w-4" />
              Cetak {filledCount} Label
            </Button>
          </div>
        </Card>

        <Card className="col-span-7 p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6B7A90]">
                PRINT PREVIEW
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#0B2545]">
                {pageCount} lembar · {filledCount} label
              </h2>
            </div>
            <QrCode className="h-5 w-5 text-[#C8A24A]" />
          </div>
          <div
            ref={previewContainerRef}
            className="label-preview-scroll mt-5 w-full max-h-[72vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-[#E5EAF2] bg-[#F1F5E9] p-4 box-border"
          >
            {pages[safePreviewPage] && (
              <LabelPrintSheet
                key={safePreviewPage}
                preset={preset}
                slots={pages[safePreviewPage]}
                qrMode={qrMode}
                origin={origin}
                calibration={calibration}
                showCutLines={showCutLines}
                activeSlot={activeSlot - safePreviewPage * capacity}
                scale={scale}
                onRemove={(slot) =>
                  removeSlot(safePreviewPage * capacity + slot)
                }
                onSelectSlot={(slot) =>
                  setActiveSlot(safePreviewPage * capacity + slot)
                }
              />
            )}
          </div>
          {pageCount > 1 && (
            <div className="mt-3 flex items-center justify-center gap-3 text-xs font-semibold text-[#475569]">
              <button
                type="button"
                disabled={safePreviewPage === 0}
                onClick={() =>
                  setPreviewPage((current) => Math.max(0, current - 1))
                }
                className="rounded-lg border border-[#D4E0F2] px-3 py-2 disabled:opacity-40"
              >
                &lt;
              </button>
              <span>
                Lembar {safePreviewPage + 1} / {pageCount}
              </span>
              <button
                type="button"
                disabled={safePreviewPage >= pageCount - 1}
                onClick={() =>
                  setPreviewPage((current) =>
                    Math.min(pageCount - 1, current + 1),
                  )
                }
                className="rounded-lg border border-[#D4E0F2] px-3 py-2 disabled:opacity-40"
              >
                &gt;
              </button>
            </div>
          )}
        </Card>
      </div>

      <div className="label-print-area" aria-hidden="true">
        {pages.map((pageSlots, pageIndex) => (
          <LabelPrintSheet
            key={`print-${pageIndex}`}
            preset={preset}
            slots={pageSlots}
            qrMode={qrMode}
            origin={origin}
            calibration={calibration}
            showCutLines={showCutLines}
            activeSlot={-1}
            scale={1}
            onRemove={() => undefined}
            onSelectSlot={() => undefined}
          />
        ))}
      </div>
    </div>
  );
}
