"use client";

import { useEffect, useState, type FormEvent, type RefObject } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FormField,
  fieldInputClass,
  fieldInputErrorClass,
} from "@/components/ui/form-field";

interface ApiResult {
  error?: string;
  suggestion?: number;
}

interface FieldErrors {
  nama?: string;
  nip?: string;
  kategori?: string;
  bendel?: string;
}

function parseBendelInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/^bendel[\s\-_:]*/i, "");
  if (!/^\d+$/.test(normalized)) return null;
  const parsed = Number.parseInt(normalized, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function AddPegawaiForm({
  firstInputRef,
  onNotify,
  onSaved,
  onCancel,
  onDirtyChange,
  onBusyChange,
}: {
  firstInputRef?: RefObject<HTMLInputElement | null>;
  onNotify: (message: string) => void;
  onSaved: (savedName: string) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [nama, setNama] = useState("");
  const [nip, setNip] = useState("");
  const [kategori, setKategori] = useState("");
  const [bendel, setBendel] = useState("");
  const [catatan, setCatatan] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [manualError, setManualError] = useState("");
  const [suggestion, setSuggestion] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const isDirty = Boolean(
    nama.trim() || nip.trim() || kategori || bendel.trim() || catatan.trim(),
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  function validateManualFields(): {
    valid: boolean;
    parsedBendel: number | null;
  } {
    const errors: FieldErrors = {};
    const trimmedNama = nama.trim();
    const trimmedNip = nip.trim();
    const parsedBendel = parseBendelInput(bendel);

    if (!trimmedNama) {
      errors.nama = "Nama pegawai wajib diisi.";
    }
    if (trimmedNip && !/^\d{1,20}$/.test(trimmedNip)) {
      errors.nip = "NIP harus berisi angka saja (maksimal 20 digit).";
    }
    if (!kategori) {
      errors.kategori = "Kategori pegawai wajib dipilih.";
    }
    if (parsedBendel === null) {
      errors.bendel =
        "Masukkan nomor bendel positif (contoh: 3 atau BENDEL-0003).";
    }

    setFieldErrors(errors);
    return { valid: Object.keys(errors).length === 0, parsedBendel };
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setManualError("");
    setSuggestion(null);

    const { valid, parsedBendel } = validateManualFields();
    if (!valid || parsedBendel === null) return;

    const savedName = nama.trim();
    setBusy(true);
    try {
      const response = await fetch("/api/arsip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: savedName,
          nip: nip.trim(),
          kategori,
          bendel: parsedBendel,
          catatan: catatan.trim(),
        }),
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok) {
        const message = result.error || "Data pegawai gagal disimpan.";
        setManualError(message);
        if (response.status === 409) {
          setFieldErrors((prev) => ({ ...prev, bendel: message }));
        }
        setSuggestion(result.suggestion ?? null);
        onNotify(message);
        return;
      }

      setNama("");
      setNip("");
      setKategori("");
      setBendel("");
      setCatatan("");
      setFieldErrors({});
      onNotify("Data pegawai berhasil disimpan.");
      onSaved(savedName);
      window.requestAnimationFrame(() => {
        firstInputRef?.current?.focus();
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Data pegawai gagal disimpan.";
      setManualError(message);
      onNotify(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <form onSubmit={handleManualSubmit} noValidate>
        <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 md:grid-cols-2">
          <FormField
            label="Nama Pegawai"
            htmlFor="pegawai-input-nama"
            error={fieldErrors.nama}
            errorId="pegawai-input-nama-error"
          >
            <input
              ref={firstInputRef}
              id="pegawai-input-nama"
              name="nama"
              type="text"
              required
              aria-invalid={Boolean(fieldErrors.nama)}
              aria-describedby={
                fieldErrors.nama ? "pegawai-input-nama-error" : undefined
              }
              value={nama}
              onChange={(event) => {
                setNama(event.target.value);
                if (fieldErrors.nama) {
                  setFieldErrors((prev) => ({ ...prev, nama: undefined }));
                }
              }}
              placeholder="Nama lengkap"
              className={`${fieldInputClass} ${
                fieldErrors.nama ? fieldInputErrorClass : ""
              }`}
            />
          </FormField>

          <FormField
            label="NIP"
            htmlFor="pegawai-input-nip"
            error={fieldErrors.nip}
            errorId="pegawai-input-nip-error"
          >
            <input
              id="pegawai-input-nip"
              name="nip"
              type="text"
              inputMode="numeric"
              aria-invalid={Boolean(fieldErrors.nip)}
              aria-describedby={
                fieldErrors.nip ? "pegawai-input-nip-error" : undefined
              }
              value={nip}
              onChange={(event) => {
                setNip(event.target.value);
                if (fieldErrors.nip) {
                  setFieldErrors((prev) => ({ ...prev, nip: undefined }));
                }
              }}
              placeholder="18 digit NIP"
              className={`${fieldInputClass} font-identity ${
                fieldErrors.nip ? fieldInputErrorClass : ""
              }`}
            />
          </FormField>

          <FormField
            label="Kategori"
            htmlFor="pegawai-input-kategori"
            error={fieldErrors.kategori}
            errorId="pegawai-input-kategori-error"
          >
            <div className="relative mt-2">
              <select
                id="pegawai-input-kategori"
                name="kategori"
                required
                aria-invalid={Boolean(fieldErrors.kategori)}
                aria-describedby={
                  fieldErrors.kategori
                    ? "pegawai-input-kategori-error"
                    : undefined
                }
                value={kategori}
                onChange={(event) => {
                  setKategori(event.target.value);
                  if (fieldErrors.kategori) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      kategori: undefined,
                    }));
                  }
                }}
                className={`${fieldInputClass} mt-0 appearance-none pr-10 ${
                  !kategori ? "text-[#6B7A90]" : "text-[#0B2447]"
                } ${fieldErrors.kategori ? fieldInputErrorClass : ""}`}
              >
                <option value="" disabled>
                  Pilih kategori
                </option>
                <option value="PNS">PNS</option>
                <option value="PPPK_PENUH">PPPK Penuh Waktu</option>
                <option value="PPPK_PARUH">PPPK Paruh Waktu</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90]" />
            </div>
          </FormField>

          <FormField
            label="No. Bendel"
            htmlFor="pegawai-input-bendel"
            error={fieldErrors.bendel}
            errorId="pegawai-input-bendel-error"
          >
            <input
              id="pegawai-input-bendel"
              name="bendel"
              type="text"
              required
              aria-invalid={Boolean(fieldErrors.bendel)}
              aria-describedby={
                fieldErrors.bendel ? "pegawai-input-bendel-error" : undefined
              }
              value={bendel}
              onChange={(event) => {
                setBendel(event.target.value);
                if (fieldErrors.bendel) {
                  setFieldErrors((prev) => ({ ...prev, bendel: undefined }));
                }
              }}
              placeholder="Nomor bendel (contoh: BENDEL-0003)"
              className={`${fieldInputClass} font-identity ${
                fieldErrors.bendel ? fieldInputErrorClass : ""
              }`}
            />
          </FormField>

          <FormField
            label="Catatan"
            htmlFor="pegawai-input-catatan"
            className="md:col-span-2"
          >
            <textarea
              id="pegawai-input-catatan"
              name="catatan"
              rows={4}
              value={catatan}
              onChange={(event) => setCatatan(event.target.value)}
              placeholder="Catatan tambahan (opsional) - contoh: Lengkap dengan SK terakhir"
              className={`${fieldInputClass} h-auto min-h-[112px] py-3.5 leading-relaxed`}
            />
          </FormField>

          {manualError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F8B4B4] bg-[#FDE8E8] px-4 py-3 text-sm text-[#C81E1E] md:col-span-2"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{manualError}</p>
              </div>
              {suggestion !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setBendel(`BENDEL-${String(suggestion).padStart(4, "0")}`);
                    setManualError("");
                    setFieldErrors((prev) => ({ ...prev, bendel: undefined }));
                  }}
                  className="rounded-lg border border-[#F8B4B4] bg-white px-3 py-1.5 text-xs font-bold text-[#C81E1E] transition hover:bg-[#FEF2F2]"
                >
                  Gunakan bendel kosong: BENDEL-
                  {String(suggestion).padStart(4, "0")}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-[#E5EAF2] bg-[#FAFBFD] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-xs text-[#6B7A90] sm:text-sm">
            * Nomor bendel yang sudah terdaftar tidak dapat disimpan ulang.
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
              type="submit"
              variant="navy"
              disabled={busy}
              className="w-full sm:w-auto"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{busy ? "Menyimpan..." : "Simpan Data"}</span>
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
