"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import * as XLSX from "xlsx";
import {
  Download,
  FileSpreadsheet,
  FileUp,
  Info,
  LoaderCircle,
  Upload,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ApiResult {
  error?: string;
  added?: number;
  identical?: number;
  conflicts?: number;
  invalid?: number;
}

interface ExcelPreviewSummary {
  sheetName: string;
  totalRows: number;
  rowIssues: Array<{ rowNumber: number; message: string }>;
  sampleRows: Array<{ nama: string; nip: string; bendel: string }>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function ImportExcelPanel({
  onNotify,
  onSaved,
  onCancel,
  onDirtyChange,
  onBusyChange,
}: {
  onNotify: (message: string) => void;
  onSaved: (summaryMessage: string) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ExcelPreviewSummary | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onDirtyChange?.(file !== null);
  }, [file, onDirtyChange]);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  async function inspectExcelFile(selected: File) {
    setPreview(null);
    setPreviewError("");
    try {
      const buffer = await selected.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        setPreviewError("Workbook tidak memiliki lembar kerja (sheet).");
        return;
      }
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      const rowIssues: Array<{ rowNumber: number; message: string }> = [];
      const sampleRows: Array<{ nama: string; nip: string; bendel: string }> =
        [];

      rows.forEach((row, idx) => {
        const entries = Object.entries(row);
        const findCol = (patterns: RegExp[]) => {
          const hit = entries.find(([key]) =>
            patterns.some((pattern) => pattern.test(key.trim())),
          );
          return hit ? String(hit[1] ?? "").trim() : "";
        };

        const rowNama = findCol([/nama/i]);
        const rowNip = findCol([/^nip$/i, /nip/i]);
        const rowBendel = findCol([/bendel/i, /^no\.?$/i]);

        if (sampleRows.length < 3 && (rowNama || rowNip || rowBendel)) {
          sampleRows.push({
            nama: rowNama || "-",
            nip: rowNip || "-",
            bendel: rowBendel || "-",
          });
        }

        if (!rowNama) {
          rowIssues.push({
            rowNumber: idx + 2,
            message: "Nama pegawai kosong",
          });
        } else if (rowNip && !/^\d{1,20}$/.test(rowNip.replace(/\s+/g, ""))) {
          rowIssues.push({
            rowNumber: idx + 2,
            message: `Format NIP "${rowNip}" bukan angka`,
          });
        }
      });

      setPreview({
        sheetName,
        totalRows: rows.length,
        rowIssues,
        sampleRows,
      });
    } catch {
      setPreviewError(
        "Pratinjau lokal tidak tersedia untuk format workbook ini, namun file tetap dapat diimpor melalui server.",
      );
    }
  }

  function selectFile(selected?: File) {
    if (!selected) return;
    if (!/\.(xlsx|xls)$/i.test(selected.name)) {
      setFile(null);
      setPreview(null);
      onNotify("Format file harus .xlsx atau .xls.");
      return;
    }
    setFile(selected);
    void inspectExcelFile(selected);
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  function clearFile() {
    setFile(null);
    setPreview(null);
    setPreviewError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function downloadTemplate() {
    const templateRows = [
      {
        "No. Bendel": 1,
        "Nama Pegawai": "Contoh Pegawai PNS",
        NIP: "198506122011012015",
        Kategori: "PNS",
        Catatan: "Lengkap dengan SK terakhir",
      },
      {
        "No. Bendel": 2,
        "Nama Pegawai": "Contoh Pegawai PPPK",
        NIP: "",
        Kategori: "PPPK",
        Catatan:
          "Gunakan font biru untuk Penuh Waktu, font merah untuk Paruh Waktu",
      },
    ];
    const sheet = XLSX.utils.json_to_sheet(templateRows);
    sheet["!cols"] = [
      { wch: 14 },
      { wch: 30 },
      { wch: 22 },
      { wch: 16 },
      { wch: 48 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Template Arsip");
    XLSX.writeFile(workbook, "Template_Impor_SIAP_DJPT.xlsx");
    onNotify("Template Excel berhasil diunduh.");
  }

  async function importExcel() {
    if (!file) return;
    setBusy(true);
    const formData = new FormData();
    formData.set("file", file);
    try {
      const response = await fetch("/api/arsip/import", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok) throw new Error(result.error || "Impor Excel gagal.");
      const summary =
        `${result.added ?? 0} data baru ditambahkan, ${result.identical ?? 0} data identik dilewati` +
        `${result.conflicts ? `, ${result.conflicts} konflik tidak diimpor` : ""}` +
        `${result.invalid ? `, ${result.invalid} baris tidak valid` : ""}.`;
      clearFile();
      onNotify(summary);
      onSaved(summary);
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Impor Excel gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0B2447]">
              Impor Workbook Excel (.xlsx / .xls)
            </h2>
            <p className="mt-0.5 text-sm text-[#6B7A90]">
              Unggah file arsip pegawai untuk ditambahkan secara massal.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5EAF2] bg-white px-4 py-2 text-sm font-semibold text-[#1D5FE0] transition hover:bg-[#EEF4FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
          >
            <Download className="h-4 w-4" />
            <span>Unduh template</span>
          </button>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={(event) => {
            if (
              event.target === fileInputRef.current ||
              (event.target as HTMLElement).closest("button")
            ) {
              return;
            }
            openFilePicker();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openFilePicker();
            }
          }}
          role="group"
          tabIndex={0}
          aria-label="Area pemilihan atau drag-and-drop file Excel"
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] sm:p-11 ${
            isDragging
              ? "border-[#1D5FE0] bg-[#EEF4FF]/60"
              : "border-[#CBD5E1] bg-[#F5F7FB]/80 hover:border-[#0B2447]/40"
          }`}
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0B2447] shadow-sm">
            <Upload className="h-6 w-6 text-[#1D5FE0]" />
          </span>
          <h3 className="mt-4 text-base font-bold text-[#0B2447]">
            Tarik &amp; lepas file Excel di sini
          </h3>
          <p className="mt-1 text-sm text-[#6B7A90]">
            Format yang didukung: <span className="font-semibold">.xlsx</span>{" "}
            atau <span className="font-semibold">.xls</span> (maksimal 25 MB).
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="hidden"
            onChange={(event) => {
              selectFile(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />

          <div className="mt-5">
            <Button variant="navy" onClick={openFilePicker}>
              <FileUp className="h-4 w-4" />
              <span>Pilih File</span>
            </Button>
          </div>
        </div>

        {file && (
          <div className="rounded-2xl border border-[#E5EAF2] bg-[#FAFBFD] p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#1E8E5A]">
                  <FileSpreadsheet className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0B2447]">
                    {file.name}
                  </p>
                  <p className="text-xs text-[#6B7A90]">
                    {formatBytes(file.size)}
                    {preview
                      ? ` • Sheet "${preview.sheetName}" • ${preview.totalRows.toLocaleString("id-ID")} baris terdeteksi`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearFile}
                aria-label="Hapus file terpilih"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6B7A90] transition hover:bg-[#E5EAF2]/60 hover:text-[#0B2447]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {previewError && (
              <p className="mt-3 text-xs text-[#6B7A90]">{previewError}</p>
            )}

            {preview && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E5EAF2] bg-white px-4 py-3">
                    <p className="text-xs font-medium text-[#6B7A90]">
                      Total Baris Dibaca
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#0B2447]">
                      {preview.totalRows.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EAF2] bg-white px-4 py-3">
                    <p className="text-xs font-medium text-[#6B7A90]">
                      Estimasi Valid
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#1E8E5A]">
                      {Math.max(
                        0,
                        preview.totalRows - preview.rowIssues.length,
                      ).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EAF2] bg-white px-4 py-3">
                    <p className="text-xs font-medium text-[#6B7A90]">
                      Catatan / Peringatan Baris
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#C81E1E]">
                      {preview.rowIssues.length.toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>

                {preview.rowIssues.length > 0 && (
                  <div className="rounded-xl border border-[#FCD34D] bg-[#FEF3C7]/60 p-3.5 text-xs text-[#92400E]">
                    <p className="font-semibold">
                      Peringatan pada beberapa baris (menampilkan maks. 5):
                    </p>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                      {preview.rowIssues.slice(0, 5).map((issue) => (
                        <li key={`${issue.rowNumber}-${issue.message}`}>
                          Baris {issue.rowNumber}: {issue.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 rounded-2xl border border-[#F3DFA8] bg-[#FFFBEB] p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
          <div>
            <p className="text-sm font-bold text-[#0B2447]">
              Deteksi Kategori PPPK dari Warna Font Excel
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#6B7A90]">
              Pada baris PPPK, font{" "}
              <span className="font-semibold text-[#1D5FE0]">biru</span>{" "}
              otomatis dibaca sebagai PPPK Penuh Waktu dan font{" "}
              <span className="font-semibold text-[#D61F26]">merah</span>{" "}
              sebagai PPPK Paruh Waktu. Salinan file asli disimpan otomatis
              sebagai backup.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-[#E5EAF2] bg-[#FAFBFD] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="text-xs text-[#6B7A90] sm:text-sm">
          Nomor NIP (atau nomor bendel bila NIP kosong) dipakai untuk mencegah
          duplikasi data.
        </p>
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="navy"
            disabled={!file || busy}
            onClick={() => void importExcel()}
            className="w-full sm:w-auto"
          >
            {busy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="h-4 w-4" />
            )}
            <span>{busy ? "Memproses Impor..." : "Impor Data"}</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
