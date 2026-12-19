"use client";

import Image from "next/image";
import { X, type LucideIcon } from "lucide-react";
import type { ViewId } from "@/components/arsip-types";

export interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
  section?: "main" | "admin";
}

export default function Sidebar({
  currentView,
  items,
  onNavigate,
  onCloseMobile,
  isMobile = false,
}: {
  currentView: ViewId;
  items: NavItem[];
  onNavigate: (view: ViewId) => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}) {
  const mainItems = items.filter((item) => item.section !== "admin");
  const adminItems = items.filter((item) => item.section === "admin");

  return (
    <aside className="flex h-full w-[270px] shrink-0 flex-col overflow-y-auto bg-[#0B2447] text-white">
      <div className="flex h-[84px] shrink-0 items-center gap-3.5 border-b border-white/10 px-6">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
          <Image
            src="/logo kkp.png"
            alt="Logo Kementerian Kelautan dan Perikanan"
            width={38}
            height={38}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase leading-snug tracking-[0.04em] text-white">
            KEMENTERIAN KELAUTAN DAN PERIKANAN
          </p>
        </div>
        {isMobile && onCloseMobile && (
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={onCloseMobile}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl text-slate-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 px-4 py-6">
        <p className="px-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          NAVIGASI
        </p>
        <ul className="mt-3.5 flex flex-col gap-1.5">
          {mainItems.map(({ id, label, icon: Icon }) => {
            const active = currentView === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B] ${
                    active
                      ? "bg-white font-semibold text-[#0B2447] shadow-sm"
                      : "font-medium text-slate-200/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? "text-[#0B2447]" : "text-slate-300"
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {adminItems.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="px-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              ADMINISTRASI
            </p>
            <ul className="mt-3 flex flex-col gap-1.5">
              {adminItems.map(({ id, label, icon: Icon }) => {
                const active = currentView === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B] ${
                        active
                          ? "bg-white font-semibold text-[#0B2447] shadow-sm"
                          : "font-medium text-slate-200/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          active ? "text-[#0B2447]" : "text-slate-300"
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>
    </aside>
  );
}
