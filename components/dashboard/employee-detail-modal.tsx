"use client";

import { useEffect, useState } from "react";
import { Printer, Trash2, Wrench, X } from "lucide-react";
import { LabelSIK } from "@/components/label/label-sik";
import type { ArchiveItem, ViewId } from "@/components/arsip-types";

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
        className="animate-content-enter max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#E5EAF2] bg-white shadow-[0_24px_60px_rgba(11,36,71,0.22)]"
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

        <div className="px-4 pb-6 pt-5 sm:px-6">
          <LabelSIK
            record={record}
            mode="profile"
            qrMode="bendel"
            photoUrl={imageUrl}
            photoError={photoError}
            onPhotoError={() => setPhotoError(true)}
            onPhotoUpload={handlePhoto}
          />

          {record.catatan?.trim() && (
            <div className="mt-4 rounded-2xl bg-[#F5F7FB] px-4 py-3.5">
              <p className="text-xs font-semibold text-[#0B2447]">Catatan:</p>
              <p className="mt-1 text-sm leading-relaxed text-[#6B7A90]">
                {record.catatan.trim()}
              </p>
            </div>
          )}

          <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate("labels");
              }}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#1D5FE0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1D5FE0] shadow-2xs transition duration-150 hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Label SIK</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate("adminData");
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DCE3EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2447] transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Perbaiki / Edit Data</span>
              </button>
            )}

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
          </div>
        </div>
      </div>
    </div>
  );
}
