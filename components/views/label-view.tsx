GJ"use client";

import { useMemo, useState } from "react";
import { Printer, Scissors, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import RecordCombobox from "@/components/label/record-combobox";
import {
  LabelSIK,
  type LabelEmployee,
} from "@/components/label/label-sik";
import {
  formatBendel,
  type ArchiveItem,
  type CategoryFilter,
  type RecordSearch,
} from "@/components/arsip-types";
import {
  BUNDEL_PNS,
  BUNDEL_PPPK,
  type BundlePreset,
} from "@/lib/label-presets";
type SearchType = "bendel" | "nama" | "nip";

function getRecordKey(record: ArchiveItem, index: number): string {
  const identity = getRecordIdentity(record);
  return `${identity}-${index}`;
}

function getRecordIdentity(record: ArchiveItem): string {
  if (record.id != null && String(record.id).trim()) {
    return String(record.id);
  }
  if (record.nip?.trim()) return record.nip.trim();
  if (record.noBendel != null) return String(record.noBendel);
  return "row";
}

function dedupeRecords(records: ArchiveItem[]): ArchiveItem[] {
  const seen = new Set<string>();
  return records.filter((record) => {
    const keys = [
      record.id != null ? `id:${record.id}` : "",
      record.nip?.trim() ? `nip:${record.nip.trim()}` : "",
      record.noBendel != null ? `bendel:${record.noBendel}` : "",
    ].filter(Boolean);

    if (keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  });
}

function categoryLabel(category: CategoryFilter): string {
  if (category === "PNS") return "PNS";
  if (category === "PENUH_WAKTU") return "PPPK Penuh Waktu";
  if (category === "PARUH_WAKTU") return "PPPK Paruh Waktu";
  return "Semua Pegawai";
}

function toLabelEmployee(record: ArchiveItem): LabelEmployee {
  return {
    nama: record.nama,
    nip: record.nip,
    kategori: record.kategori === "PPPK" ? "PPPK" : "PNS",
    pppk_type: record.pppkType,
    no_bendel: record.noBendel,
    foto_url: record.nip
      ? `/api/foto/${encodeURIComponent(record.nip)}`
      : undefined,
  };
}

function getBundlePreset(record: ArchiveItem): BundlePreset {
  return record.kategori === "PPPK" ? BUNDEL_PPPK : BUNDEL_PNS;
}

function BundleCutLine() {
  return (
    <div className="bundle-cut-line" aria-hidden="true">
      <Scissors />
      <span />
    </div>
  );
}

export default function LabelView({
  onSearchRecords,
  onNotify,
}: {
  records: ArchiveItem[];
  initialRecord: ArchiveItem | null;
  onSearchRecords: RecordSearch;
  onNotify: (message: string) => void;
}) {
  const [selected, setSelected] = useState<ArchiveItem | null>(null);
  const [queue, setQueue] = useState<ArchiveItem[]>([]);
  const [searchType, setSearchType] = useState<SearchType>("bendel");
  const [fullCategory, setFullCategory] = useState<CategoryFilter>("ALL");
  const [busy, setBusy] = useState(false);
  const filledCount = queue.length;
  const queueLookup = useMemo(
    () =>
      new Map(
        queue.map((record) => [getRecordIdentity(record), record]),
      ),
    [queue],
  );
  const employeeLookup = useMemo(
    () =>
      new Map(
        queue.map((record) => [
          getRecordIdentity(record),
          toLabelEmployee(record),
        ]),
      ),
    [queue],
  );

  function putRecord(record: ArchiveItem) {
    setSelected(record);
    const identity = getRecordIdentity(record);
    if (queueLookup.has(identity)) return;
    setQueue((current) =>
      current.some((item) => getRecordIdentity(item) === identity)
        ? current
        : [...current, record],
    );
  }

  function removeSlot(index: number) {
    setQueue((current) =>
      current.filter((_, slot) => slot !== index),
    );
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

      const uniqueCategoryRecords = dedupeRecords(allRecords);
      setQueue((current) => {
        return dedupeRecords([
          ...current,
          ...uniqueCategoryRecords,
        ]);
      });
      onNotify(
        uniqueCategoryRecords.length
          ? `${uniqueCategoryRecords.length} data ${categoryLabel(fullCategory)} dimuat ke antrean.`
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
        subtitle="Pilih pegawai, lalu cetak full-width."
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
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B2447]">
                2. Ringkasan &amp; Cetak
              </h2>
              {filledCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setQueue([])
                  }
                  className="text-xs font-semibold text-red-600"
                >
                  Kosongkan
                </button>
              )}
            </div>
            <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
              {queue.map((record, index) => (
                  <div
                    key={`summary-${getRecordKey(record, index)}`}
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
              ))}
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
                {filledCount} label · 1 kolom
              </h2>
            </div>
          </div>
          <div
            className="label-preview-scroll mt-5 w-full max-h-[72vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-[#E5EAF2] bg-[#F1F5E9] p-4 box-border"
          >
            <div className="bundle-preview-list">
              {queue.length === 0 ? (
                <p className="label-preview-empty">
                  Belum ada label. Pilih pegawai atau muat kategori.
                </p>
              ) : (
                queue.map((record, index) => (
                  <div
                    key={`preview-${getRecordKey(record, index)}`}
                    className="bundle-preview-row"
                  >
                    <div className="bundle-preview-label">
                      <LabelSIK
                        record={record}
                        employee={
                          employeeLookup.get(getRecordIdentity(record)) ??
                          toLabelEmployee(record)
                        }
                        mode="print"
                        fullWidth
                        bundlePreset={getBundlePreset(record)}
                      />
                    </div>
                    <BundleCutLine />
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="label-print-area" aria-hidden="true">
        <div className="bundle-print-sheet">
          {queue.map((record, index) => (
            <div
              key={`bundle-print-${getRecordKey(record, index)}`}
              className="bundle-print-row"
            >
              <LabelSIK
                record={record}
                employee={
                  employeeLookup.get(getRecordIdentity(record)) ??
                  toLabelEmployee(record)
                }
                mode="print"
                fullWidth
                bundlePreset={getBundlePreset(record)}
              />
              <BundleCutLine />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
