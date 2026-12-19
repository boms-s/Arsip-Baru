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
        className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-white/15 bg-[#081B38]/65 px-3 py-1.5 text-left text-white backdrop-blur-md transition duration-150 hover:bg-[#081B38]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B]"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C9A24B] text-xs font-extrabold text-[#0B2447] shadow-sm">
          {initials}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-white">
            {user.displayName}
          </span>
          <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300">
            {user.roleLabel}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-200 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu profil pengguna"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 rounded-2xl border border-[#E5EAF2] bg-white p-2 shadow-[0_14px_34px_rgba(11,36,71,0.16)]"
        >
          <div className="mb-1 border-b border-[#E5EAF2] px-3 py-2 sm:hidden">
            <p className="truncate text-sm font-semibold text-[#0B2447]">
              {user.displayName}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7A90]">
              {user.roleLabel}
            </p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenProfile();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#0B2447] transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
          >
            <User className="h-4 w-4 text-[#6B7A90]" />
            <span>Profil Saya</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenSettings();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#0B2447] transition duration-150 hover:bg-[#F5F7FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
          >
            <Settings className="h-4 w-4 text-[#6B7A90]" />
            <span>Pengaturan</span>
          </button>
          <div className="my-1.5 border-t border-[#E5EAF2]" role="separator" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex min-h-[40px] w-full items-center gap-3 rounded-xl bg-[#FEF2F2]/75 px-3 py-2 text-left text-sm font-semibold text-[#D61F26] transition duration-150 hover:bg-[#FDE8E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F26]"
          >
            <LogOut className="h-4 w-4 text-[#D61F26]" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );
}
