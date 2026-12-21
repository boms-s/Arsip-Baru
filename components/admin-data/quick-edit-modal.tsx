"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, Wrench, X } from "lucide-react";
import type { ArchiveItem } from "@/components/arsip-types";

export interface QuickEditValues {
  nama: string;
  nip: string;
  bendel: number;
  kategori: "PNS" | "PPPK_PENUH" | "PPPK_PARUH" | "LAINNYA";
  catatan: string;
}

function categoryValue(record: ArchiveItem): QuickEditValues["kategori"] {
  if (record.kategori === "PNS") return "PNS";
  if (record.kategori === "LAINNYA") return "LAINNYA";
  return record.pppkType === "PARUH_WAKTU"
    ? "PPPK_PARUH"
    : "PPPK_PENUH";
}

function issueReason(record: ArchiveItem): string {
  if (record.statusData === "tanpa_nip") {
    return "NIP belum tersedia di Excel.";
  }
  if (record.statusData === "perlu_cek") {
    return "NIP perlu diverifikasi atau diperbaiki.";
  }
  if (record.duplikatNip) {
    return "NIP terdeteksi digunakan oleh lebih dari satu bendel.";
  }
  return record.catatan?.trim() || "Data arsip perlu diperiksa.";
}

export function QuickEditModal({
  record,
  onClose,
  onSave,
}: {
  record: ArchiveItem;
  onClose: () => void;
  onSave: (values: QuickEditValues) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await onSave({
        nama: String(form.get("nama") ?? "").trim(),
        nip: String(form.get("nip") ?? "").trim(),
        bendel: Number(form.get("bendel")),
        kategori: String(form.get("kategori")) as QuickEditValues["kategori"],
        catatan: String(form.get("catatan") ?? "").trim(),
      });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Perbaikan data gagal.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B38]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-content-enter w-full max-w-xl rounded-2xl border border-[#E2E8F0] bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-5">
          <div className="flex gap-3">
            <Wrench className="mt-0.5 h-5 w-5 text-[#C8A24A]" />
            <div>
              <h2 id="quick-edit-title" className="font-bold text-[#0B2545]">
                Perbaiki Data Pegawai
              </h2>
              <p className="mt-1 text-xs text-[#475569]">
                Perbarui data lalu simpan ke Supabase.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup modal perbaikan"
            onClick={onClose}
            className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="p-6">
          <div className="mb-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <p className="text-xs leading-5">{issueReason(record)}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama Pegawai" name="nama" defaultValue={record.nama} required />
            <Field
              label="NIP"
              name="nip"
              defaultValue={record.nip}
              autoFocus={record.statusData !== "lengkap"}
            />
            <label className="text-sm font-semibold text-slate-700">
              Kategori
              <select
                name="kategori"
                defaultValue={categoryValue(record)}
                className={fieldClass}
              >
                <option value="PNS">PNS</option>
                <option value="PPPK_PENUH">PPPK Penuh Waktu</option>
                <option value="PPPK_PARUH">PPPK Paruh Waktu</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </label>
            <Field
              label="No. Bendel"
              name="bendel"
              defaultValue={String(record.noBendel)}
              required
            />
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
              Catatan
              <textarea
                name="catatan"
                defaultValue={record.catatan}
                rows={2}
                className={`${fieldClass} h-auto py-3`}
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Menyimpan..." : "Simpan perbaikan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required = false,
  autoFocus = false,
}: {
  label: string;
  name: string;
  defaultValue: string;
  required?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label className="text-sm font-semibold text-slate-700">
      {label}
      <input
        name={name}
        defaultValue={defaultValue}
        required={required}
        autoFocus={autoFocus}
        className={fieldClass}
      />
    </label>
  );
}

const fieldClass =
  "mt-1.5 h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#0F172A] outline-none focus:border-[#C8A24A]";
