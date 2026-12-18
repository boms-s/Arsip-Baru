"use client";

import {
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Upload,
  UserRoundPlus,
} from "lucide-react";
import { PageHeading, Panel } from "@/components/dashboard-ui";

type AddTab = "excel" | "manual";
interface ApiResult {
  error?: string;
  suggestion?: number;
  added?: number;
  identical?: number;
  conflicts?: number;
  invalid?: number;
}

export default function AddDataView({
  onNotify,
  onSaved,
}: {
  onNotify: (message: string) => void;
  onSaved: () => void;
}) {
  const [tab, setTab] = useState<AddTab>("manual");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualError, setManualError] = useState("");
  const [suggestion, setSuggestion] = useState<number | null>(null);
  const [bendel, setBendel] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function selectFile(selected?: File) {
    if (!selected) return;
    if (!/\.(xlsx|xls)$/i.test(selected.name)) {
      setFile(null);
      onNotify("Format file harus .xlsx atau .xls.");
      return;
    }
    setFile(selected);
  }

  function openFilePicker() {
    fileInput.current?.click();
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  async function importExcel() {
    if (!file) return;
    setBusy(true);
    const formData = new FormData();
    formData.set("file", file);
    try {
      const response = await fetch("/api/arsip/import", { method: "POST", body: formData });
      const result = (await response.json()) as ApiResult;
      if (!response.ok) throw new Error(result.error || "Impor Excel gagal.");
      onNotify(
        `${result.added ?? 0} data baru ditambahkan, ${result.identical ?? 0} data identik dilewati` +
          `${result.conflicts ? `, ${result.conflicts} konflik tidak diimpor` : ""}` +
          `${result.invalid ? `, ${result.invalid} baris tidak valid` : ""}.`,
      );
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      onSaved();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Impor Excel gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setManualError("");
    setSuggestion(null);
    setBusy(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/arsip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: form.get("nama"),
          nip: form.get("nip"),
          kategori: form.get("kategori"),
          rak: form.get("rak"),
          kotak: form.get("kotak"),
          bendel: form.get("bendel"),
          catatan: form.get("catatan"),
        }),
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok) {
        setManualError(result.error || "Data pegawai gagal disimpan.");
        setSuggestion(result.suggestion ?? null);
        return;
      }
      formElement.reset();
      setBendel("");
      onNotify("Data pegawai berhasil disimpan.");
      onSaved();
    } catch (error) {
      setManualError(error instanceof Error ? error.message : "Data pegawai gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-content-enter">
      <PageHeading
        eyebrow="PENGELOLAAN DATA"
        title="Tambah Data"
        description="Input data pegawai secara manual atau impor dari workbook Excel."
      />

      <Panel className="overflow-hidden">
        <div className="flex border-b border-[#E2E8F0] bg-[#F4F7FB] p-2">
          <TabButton active={tab === "manual"} onClick={() => setTab("manual")} icon={<UserRoundPlus className="h-4 w-4" />}>
            Input Manual
          </TabButton>
          <TabButton active={tab === "excel"} onClick={() => setTab("excel")} icon={<FileSpreadsheet className="h-4 w-4" />}>
            Impor Excel
          </TabButton>
        </div>

        {tab === "excel" ? (
          <div className="space-y-5 p-4 sm:p-6">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={(event) => {
                if (
                  event.target === fileInput.current ||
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
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-7 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A] sm:p-10 ${
                isDragging
                  ? "border-[#C8A24A] bg-[#FCF9F1]"
                  : "border-slate-300 bg-slate-50/70"
              }`}
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#806321] shadow-sm">
                <Upload className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-bold text-[#0B2545]">Tarik file Excel ke area ini</h2>
              <p className="mt-1 text-sm text-slate-500">
                Klik area ini atau jatuhkan file `.xlsx` / `.xls` (maksimal 25 MB).
              </p>
              <input
                ref={fileInput}
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                className="hidden"
                onChange={(event) => {
                  selectFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
              <button
                type="button"
                onClick={openFilePicker}
                className="mt-4 rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#153A65]"
              >
                Pilih File
              </button>
              {file && (
                <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3 rounded-xl border border-[#E8D9B3] bg-[#FCF9F1] p-4">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#806321]" />
              <div>
                <p className="text-sm font-bold text-[#0B2545]">Kategori PPPK dari warna font</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Pada baris PPPK, font biru dibaca sebagai PPPK Penuh Waktu dan
                  font merah sebagai PPPK Paruh Waktu. File asli disimpan sebagai backup.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-5 text-slate-500">
                Nomor NIP (atau nomor bendel jika NIP kosong) digunakan untuk
                membandingkan data dan mencegah duplikasi.
              </p>
              <button
                type="button"
                disabled={!file || busy}
                onClick={() => void importExcel()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#153A65] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {busy ? "Memproses..." : "Impor dan Simpan"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <FormField label="Nama Pegawai">
              <input required name="nama" placeholder="Nama lengkap" className={inputClass} />
            </FormField>
            <FormField label="NIP">
              <input name="nip" inputMode="numeric" placeholder="18 digit NIP" className={`${inputClass} font-identity`} />
            </FormField>
            <FormField label="Kategori">
              <select name="kategori" required defaultValue="" className={inputClass}>
                <option value="" disabled>Pilih kategori</option>
                <option value="PNS">PNS</option>
                <option value="PPPK_PENUH">PPPK Penuh Waktu</option>
                <option value="PPPK_PARUH">PPPK Paruh Waktu</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </FormField>
            <FormField label="No. Rak">
              <input name="rak" placeholder="Nomor rak" className={inputClass} />
            </FormField>
            <FormField label="No. Kotak">
              <input name="kotak" placeholder="Nomor kotak" className={inputClass} />
            </FormField>
            <FormField label="No. Bendel">
              <input
                required
                name="bendel"
                type="number"
                min={1}
                inputMode="numeric"
                placeholder="Nomor bendel"
                value={bendel}
                onChange={(event) => setBendel(event.target.value)}
                className={`${inputClass} font-identity`}
              />
            </FormField>
            <FormField label="Catatan" className="sm:col-span-2">
              <textarea name="catatan" rows={3} placeholder="Catatan tambahan (opsional)" className={`${inputClass} h-auto py-3`} />
            </FormField>
            {manualError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 sm:col-span-2">
                <p role="alert">{manualError}</p>
                {suggestion !== null && (
                  <button type="button" onClick={() => setBendel(String(suggestion))} className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100">
                    Gunakan bendel kosong: {suggestion}
                  </button>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:col-span-2">
              <p className="text-xs text-slate-500">Nomor bendel yang sudah terdaftar tidak dapat disimpan ulang.</p>
              <button type="submit" disabled={busy} className="rounded-lg bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#153A65] disabled:opacity-60">
                {busy ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
}

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#C8A24A] focus:ring-4 focus:ring-[#C8A24A]/15";

function FormField({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm font-semibold text-slate-700 ${className}`}>
      {label}
      {children}
    </label>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
        active ? "bg-white text-[#0B2545] shadow-sm" : "text-slate-500 hover:bg-white/70 hover:text-slate-700"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
