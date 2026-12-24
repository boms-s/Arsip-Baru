"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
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
import {
  formatBendelNumber,
  normalizeBendelNumber,
} from "@/lib/bendel";

interface ApiResult {
  error?: string;
  suggestion?: number;
  exists?: boolean;
  existingName?: string | null;
  lastNumber?: number;
  nextNumber?: number;
}

interface FieldErrors {
  nama?: string;
  nip?: string;
  kategori?: string;
  bendel?: string;
}

function sequenceQuery(kategori: string): string {
  const params = new URLSearchParams({ action: "bendel-sequence" });
  if (kategori === "PNS") params.set("kategori", "PNS");
  if (kategori === "PPPK_PENUH") {
    params.set("kategori", "PPPK");
    params.set("pppkType", "PENUH_WAKTU");
  }
  if (kategori === "PPPK_PARUH") {
    params.set("kategori", "PPPK");
    params.set("pppkType", "PARUH_WAKTU");
  }
  return params.toString();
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
  const [sequence, setSequence] = useState<{
    lastNumber: number;
    nextNumber: number;
  } | null>(null);
  const [sequenceBusy, setSequenceBusy] = useState(false);
  const [sequenceError, setSequenceError] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState("");
  const [duplicateCheckBusy, setDuplicateCheckBusy] = useState(false);
  const bendelEditedRef = useRef(false);

  const isDirty = Boolean(
    nama.trim() || nip.trim() || kategori || bendel.trim() || catatan.trim(),
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const refreshSequence = useCallback(
    async (signal?: AbortSignal) => {
      setSequenceBusy(true);
      setSequenceError("");
      try {
        const response = await fetch(
          `/api/arsip?${sequenceQuery(kategori)}`,
          { signal },
        );
        const result = (await response.json()) as ApiResult;
        if (!response.ok) {
          throw new Error(result.error || "Gagal mengecek urutan bendel.");
        }
        if (
          typeof result.lastNumber !== "number" ||
          typeof result.nextNumber !== "number"
        ) {
          throw new Error("Respons urutan bendel tidak valid.");
        }
        setSequence({
          lastNumber: result.lastNumber,
          nextNumber: result.nextNumber,
        });
        if (!bendelEditedRef.current) {
          setBendel(formatBendelNumber(result.nextNumber));
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSequenceError(
          error instanceof Error
            ? error.message
            : "Gagal mengecek urutan bendel.",
        );
      } finally {
        setSequenceBusy(false);
      }
    },
    [kategori],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void refreshSequence(controller.signal),
      0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshSequence]);

  useEffect(() => {
    const parsedBendel = normalizeBendelNumber(bendel);
    if (!bendelEditedRef.current || parsedBendel === null) {
      setDuplicateWarning("");
      setDuplicateCheckBusy(false);
      return;
    }

    const controller = new AbortController();
    setDuplicateCheckBusy(true);
    setDuplicateWarning("");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/arsip?action=check-bendel&bendel=${parsedBendel}`,
          { signal: controller.signal },
        );
        const result = (await response.json()) as ApiResult;
        if (!response.ok) {
          throw new Error(result.error || "Gagal mengecek nomor bendel.");
        }
        setDuplicateWarning(
          result.exists
            ? `Nomor Bendel ${String(parsedBendel).padStart(4, "0")} sudah terdaftar${
                result.existingName ? ` atas nama ${result.existingName}` : ""
              }.`
            : "",
        );
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setDuplicateWarning(
          error instanceof Error
            ? error.message
            : "Gagal mengecek nomor bendel.",
        );
      } finally {
        setDuplicateCheckBusy(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [bendel]);

  function validateManualFields(): {
    valid: boolean;
    parsedBendel: number | null;
  } {
    const errors: FieldErrors = {};
    const trimmedNama = nama.trim();
    const trimmedNip = nip.trim();
    const parsedBendel = normalizeBendelNumber(bendel);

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
    if (duplicateCheckBusy) {
      errors.bendel = "Sedang mengecek nomor bendel...";
    }
    if (duplicateWarning) {
      errors.bendel = duplicateWarning;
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
      bendelEditedRef.current = false;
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
        <div className="grid grid-cols-2 gap-6 p-8">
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
            error={fieldErrors.bendel ?? duplicateWarning}
            errorId="pegawai-input-bendel-error"
          >
            <input
              id="pegawai-input-bendel"
              name="bendel"
              type="text"
              required
              aria-invalid={Boolean(fieldErrors.bendel || duplicateWarning)}
              aria-describedby={
                fieldErrors.bendel || duplicateWarning
                  ? "pegawai-input-bendel-error"
                  : undefined
              }
              value={bendel}
              onChange={(event) => {
                bendelEditedRef.current = true;
                setBendel(event.target.value);
                setDuplicateWarning("");
                setDuplicateCheckBusy(true);
                if (fieldErrors.bendel) {
                  setFieldErrors((prev) => ({ ...prev, bendel: undefined }));
                }
              }}
              placeholder="Nomor bendel (contoh: BENDEL-0003)"
              className={`${fieldInputClass} font-identity ${
                fieldErrors.bendel || duplicateWarning
                  ? fieldInputErrorClass
                  : ""
              }`}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F5F7FB] px-3 py-2">
              <div className="text-xs text-[#6B7A90]">
                {sequence ? (
                  <p>
                    Bundel terakhir: {sequence.lastNumber} · Otomatis terisi:{" "}
                    {sequence.nextNumber}
                  </p>
                ) : (
                  <p>{sequenceError || "Mengecek urutan bundel..."}</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={sequenceBusy}
                onClick={() => void refreshSequence()}
              >
                {sequenceBusy ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : null}
                Cek Urutan Terakhir
              </Button>
            </div>
          </FormField>

          <FormField
            label="Catatan"
            htmlFor="pegawai-input-catatan"
            className="col-span-2"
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
              className="col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F8B4B4] bg-[#FDE8E8] px-4 py-3 text-sm text-[#C81E1E]"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="font-medium">{manualError}</p>
              </div>
              {suggestion !== null && (
                <button
                  type="button"
                  onClick={() => {
                    bendelEditedRef.current = true;
                    setBendel(formatBendelNumber(suggestion));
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

        <div className="flex flex-row items-center justify-between gap-4 border-t border-[#E5EAF2] bg-[#FAFBFD] px-8 py-5">
          <p className="text-sm text-[#6B7A90]">
            * Nomor bendel yang sudah terdaftar tidak dapat disimpan ulang.
          </p>
          <div className="flex flex-row items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={onCancel}
            >
              Batal
            </Button>
            <Button type="submit" variant="navy" disabled={busy}>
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
