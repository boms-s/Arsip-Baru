"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import { useClickOutside } from "@/hooks/use-click-outside";

export interface ProfileUserInfo {
  displayName: string;
  username: string;
  roleLabel: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function ProfileDropdown({
  user,
  onOpenProfile,
  onOpenSettings,
  onLogout,
}: {
  user: ProfileUserInfo;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(containerRef, close, open);

  const initials = getInitials(user.displayName || user.username);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu akun ${user.displayName}`}
        className="flex h-[42px] items-center gap-2.5 rounded-full border border-white/25 bg-[#061A42]/80 pl-1.5 pr-3.5 text-left text-white shadow-[0_6px_18px_rgba(3,14,38,0.35)] backdrop-blur-md transition duration-150 hover:border-[#F5D67B]/70 hover:bg-[#0A255B]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D67B]"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FCE596] via-[#EAB949] to-[#C98E23] text-xs font-extrabold text-[#071D49] shadow-xs">
          {initials}
        </span>
        <span className="block min-w-0">
          <span className="block max-w-[155px] truncate text-[13px] font-bold leading-tight text-white">
            {user.displayName}
          </span>
          <span className="block text-[10px] font-medium leading-tight tracking-wide text-[#B7D0F8]">
            {user.roleLabel}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-blue-100 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu profil pengguna"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 rounded-2xl border border-[#DCE6F5] bg-white p-2 shadow-[0_18px_40px_rgba(6,27,71,0.22)]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenProfile();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#08204D] transition duration-150 hover:bg-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED]"
          >
            <User className="h-4 w-4 text-[#1D63ED]" />
            <span>Profil Saya</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenSettings();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#08204D] transition duration-150 hover:bg-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D63ED]"
          >
            <Settings className="h-4 w-4 text-[#1D63ED]" />
            <span>Pengaturan</span>
          </button>
          <div className="my-1.5 border-t border-[#E5ECF7]" role="separator" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl bg-[#FEF2F2] px-3 py-2 text-left text-sm font-semibold text-[#DC2626] transition duration-150 hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
          >
            <LogOut className="h-4 w-4 text-[#DC2626]" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );
}
