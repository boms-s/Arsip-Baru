"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Camera, MapPin, Printer, Trash2, Wrench, X } from "lucide-react";
import { CategoryBadge } from "@/components/ui/badge";
import {
  boxValue,
  formatBendel,
  rackValue,
  type ArchiveItem,
  type ViewId,
} from "@/components/arsip-types";

function getSingleInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "?";
}

export function EmployeeDetailModal({
  record,
  isAdmin,
  onClose,
  onDeleteRecord,
  onNavigate,
  onNotify,
}: {
  record: ArchiveItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onDeleteRecord?: (record: ArchiveItem) => void;
  onNavigate: (view: ViewId) => void;
  onNotify: (message: string) => void;
}) {
  const photoInput = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState(false);

  useEffect(() => {
    if (!record) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [record, onClose]);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  if (!record) return null;

  const imageUrl =
    previewUrl ||
    (record.nip ? `/api/foto/${encodeURIComponent(record.nip)}` : "");
  const initial = getSingleInitial(record.nama || "Pegawai");

  function handlePhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Pilih file gambar untuk pratinjau.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setPhotoError(false);
    onNotify("Pratinjau foto diperbarui (belum tersimpan ke server).");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B38]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-detail-title"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-content-enter max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-[24px] border border-[#E5EAF2] bg-white shadow-[0_24px_60px_rgba(11,36,71,0.22)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5EAF2] px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C9A24B]">
              PROFIL PEGAWAI
            </p>
            <h2
              id="employee-detail-title"
              className="mt-0.5 text-xl font-bold tracking-tight text-[#0B2447]"
            >
              Detail Profil &amp; Archive Locator
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail pegawai"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#6B7A90] transition duration-150 hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-5">
          <div className="relative flex flex-col items-center text-center">
            <span
              aria-hidden="true"
              className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full bg-[#FEF6E4] text-[#C9A24B]"
            >
              <MapPin className="h-4 w-4" />
            </span>

            {imageUrl && !photoError ? (
              <Image
                src={imageUrl}
                alt={`Foto ${record.nama}`}
                width={96}
                height={96}
                unoptimized
                onError={() => setPhotoError(true)}
                className="h-24 w-24 rounded-full border-2 border-[#F3DFA8] object-cover shadow-xs"
              />
            ) : (
              <div
                aria-label={`Avatar ${record.nama || "Pegawai"}`}
                className="flex h-24 w-24 items-center justify-center rounded-full bg-[#E3C17A] text-4xl font-bold text-[#0B2447] shadow-xs"
              >
                {initial}
              </div>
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
              className="mt-3 inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#6B7A90] transition duration-150 hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Unggah / Ubah Foto</span>
            </button>

            <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#0B2447]">
              {record.nama || "Nama belum tersedia"}
            </h3>
            <p className="mt-1 break-all font-identity text-sm text-[#6B7A90]">
              NIP. {record.nip || "-"}
            </p>
            <div className="mt-3">
              <CategoryBadge record={record} />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B7A90]">
              ARCHIVE LOCATOR
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-4 rounded-2xl bg-[#0B1C38] px-5 py-4 text-white shadow-sm">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300/85">
                  NO. BENDEL
                </p>
                <p className="mt-1 font-mono text-[26px] font-bold leading-none tracking-tight text-white">
                  {formatBendel(record.noBendel)}
                </p>
              </div>
              {(record.rackLabel || record.boxLabel) && (
                <div className="flex gap-2 text-right">
                  {record.rackLabel && (
                    <div className="rounded-xl bg-white/10 px-3 py-1.5">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                        Rak
                      </p>
                      <p className="text-xs font-bold text-white">
                        {rackValue(record)}
                      </p>
                    </div>
                  )}
                  {record.boxLabel && (
                    <div className="rounded-xl bg-white/10 px-3 py-1.5">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                        Kotak
                      </p>
                      <p className="text-xs font-bold text-white">
                        {boxValue(record)}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-[#F5F7FB] px-4 py-3.5">
            <p className="text-xs font-semibold text-[#0B2447]">Catatan:</p>
            <p className="mt-1 text-sm leading-relaxed text-[#6B7A90]">
              {record.catatan?.trim() || "Tidak ada catatan tambahan."}
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate("labels");
              }}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#DCE3EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2447] shadow-2xs transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
            >
              <Printer className="h-4 w-4 text-[#0B2447]" />
              <span>Cetak Label SIK</span>
            </button>

            {isAdmin && onDeleteRecord && (
              <button
                type="button"
                onClick={() => onDeleteRecord(record)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F8B4B4] bg-white px-4 py-2.5 text-sm font-semibold text-[#D61F26] transition duration-150 hover:bg-[#FEF2F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F26]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus Data</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate("adminData");
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#6B7A90] transition duration-150 hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Perbaiki Data Pegawai</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
