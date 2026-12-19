"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AccountDialog({
  mode,
  userName,
  username,
  roleLabel,
  onClose,
}: {
  mode: "profile" | "settings" | null;
  userName: string;
  username: string;
  roleLabel: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!mode) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B38]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-[20px] border border-[#E5EAF2] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C9A24B]">
              {mode === "profile" ? "PROFIL PENGGUNA" : "PENGATURAN AKUN"}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#0B2447]">
              {mode === "profile" ? "Profil Saya" : "Pengaturan"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B7A90] hover:bg-[#F5F7FB] hover:text-[#0B2447]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "profile" ? (
          <div className="mt-5 space-y-3 rounded-2xl border border-[#E5EAF2] bg-[#FAFBFD] p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6B7A90]">Nama Tampilan</span>
              <span className="font-semibold text-[#0B2447]">{userName}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF2] pt-3">
              <span className="text-[#6B7A90]">Username</span>
              <span className="font-identity font-semibold text-[#0B2447]">
                {username}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF2] pt-3">
              <span className="text-[#6B7A90]">Peran</span>
              <span className="rounded-full border border-[#BFD6FF] bg-[#E0EDFF] px-3 py-0.5 text-xs font-semibold text-[#1D4ED8]">
                {roleLabel}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-[#6B7A90]">
            Pengelolaan akun dan kata sandi dikelola oleh Admin Utama SIAP DJPT.
            Hubungi administrator apabila perlu memperbarui data akun Anda.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="navy" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
