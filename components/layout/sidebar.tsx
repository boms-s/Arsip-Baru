"use client";

import Image from "next/image";
import type { LucideIcon } from "lucide-react";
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
}: {
  currentView: ViewId;
  items: NavItem[];
  onNavigate: (view: ViewId) => void;
}) {
  const mainItems = items.filter((item) => item.section !== "admin");
  const adminItems = items.filter((item) => item.section === "admin");

  return (
    <aside className="flex h-full w-[252px] shrink-0 flex-col overflow-hidden px-3.5 py-4 text-white">
      <nav
        aria-label="Navigasi utama"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-0.5"
      >
        <div>
          <ul className="flex flex-col gap-1.5">
            {mainItems.map(({ id, label, icon: Icon }) => {
              const active = currentView === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D67B] ${
                      active
                        ? "bg-gradient-to-r from-[#FCE9A8] via-[#F4CE65] to-[#E5B13B] font-bold text-[#08204D] shadow-[0_6px_18px_rgba(234,185,73,0.35)]"
                        : "font-medium text-blue-50/90 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? "text-[#08204D]" : "text-[#93C5FD]"
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {adminItems.length > 0 && (
          <div className="border-t border-white/15 pt-4">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#93C5FD]/85">
              ADMINISTRASI SISTEM
            </p>
            <ul className="mt-2.5 flex flex-col gap-1.5">
              {adminItems.map(({ id, label, icon: Icon }) => {
                const active = currentView === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(id)}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-[13px] transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D67B] ${
                        active
                          ? "bg-gradient-to-r from-[#FCE9A8] via-[#F4CE65] to-[#E5B13B] font-bold text-[#08204D] shadow-[0_6px_18px_rgba(234,185,73,0.35)]"
                          : "font-medium text-blue-50/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-[17px] w-[17px] shrink-0 ${
                          active ? "text-[#08204D]" : "text-[#93C5FD]"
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

      <div
        aria-hidden="true"
        className="sidebar-illustration pointer-events-none relative mt-auto hidden shrink-0 pt-3 select-none lg:block"
      >
        <div
          className="relative overflow-hidden rounded-2xl"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 22%, black 90%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 22%, black 90%, transparent 100%)",
          }}
        >
          <Image
            src="/images/ilustrasi-arsip.png"
            alt=""
            width={1152}
            height={864}
            loading="lazy"
            className="block h-auto w-full object-contain"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#09275F] to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#071D49] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#082356] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-[#082356] to-transparent" />
        </div>
      </div>
    </aside>
  );
}
