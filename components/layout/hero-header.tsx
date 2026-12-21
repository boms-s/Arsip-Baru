"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Calendar } from "lucide-react";
import ProfileDropdown, {
  type ProfileUserInfo,
} from "@/components/layout/profile-dropdown";

export default function HeroHeader({
  dateLabel,
  user,
  onOpenProfile,
  onOpenSettings,
  onLogout,
}: {
  dateLabel: string;
  user: ProfileUserInfo;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}) {
  const [timeLabel, setTimeLabel] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const formatted = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
        .format(new Date())
        .replace(".", ":");
      setTimeLabel(`${formatted} WIB`);
    };
    const initial = window.setTimeout(updateClock, 0);
    const interval = window.setInterval(updateClock, 30_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <header className="relative z-30 shrink-0 overflow-visible bg-gradient-to-r from-[#061D4A] via-[#0B357D] to-[#0E3D8F] text-white shadow-[0_8px_28px_rgba(4,16,44,0.38)]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-[42%] overflow-hidden">
          <div className="absolute inset-y-0 right-0 w-[205%]">
            <Image
              src="/header-djpt.jpg"
              alt=""
              fill
              priority
              sizes="42vw"
              className="object-cover object-[100%_22%] opacity-95"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B357D] via-[#0B357D]/55 via-28% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#061B47]/20 via-transparent to-[#061B47]/35" />
        </div>

        {/* Clean golden wave strictly on the left side matching reference */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 96"
          preserveAspectRatio="none"
          className="absolute inset-y-0 left-0 h-full w-[38%]"
        >
          <defs>
            <linearGradient id="goldArc" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D79E28" />
              <stop offset="55%" stopColor="#FBE69B" />
              <stop offset="100%" stopColor="#E4B444" />
            </linearGradient>
          </defs>
          <path
            d="M0,96 C85,62 195,88 315,74 C405,64 475,30 552,0 L560,0 C482,36 410,72 318,82 C196,95 92,72 0,96 Z"
            fill="url(#goldArc)"
            opacity="0.95"
          />
        </svg>
      </div>

      <div className="relative flex h-[92px] w-full items-center justify-between gap-4 px-5">
        {/* Left: KKP + DJPT Official Branding */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-[0_4px_14px_rgba(0,0,0,0.3)] ring-2 ring-[#F5D67B]/80">
              <Image
                src="/logo kkp.png"
                alt="Logo Kementerian Kelautan dan Perikanan"
                width={42}
                height={42}
                priority
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-[1.15]">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-white">
                KEMENTERIAN
              </p>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-white">
                KELAUTAN DAN
              </p>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#FCE596]">
                PERIKANAN
              </p>
            </div>
          </div>

          <span className="h-10 w-px bg-white/30" aria-hidden="true" />

          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 shadow-md">
              <Image
                src="/logo-djpt.png"
                alt="Logo Direktorat Jenderal Perikanan Tangkap"
                width={38}
                height={38}
                priority
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-[1.2]">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.04em] text-white">
                DIREKTORAT JENDERAL
              </p>
              <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-blue-100/95">
                PERIKANAN TANGKAP
              </p>
            </div>
          </div>
        </div>

        {/* Right: Date-Time Pill + Profile Dropdown */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="inline-flex h-[42px] items-center gap-2 rounded-full border border-white/25 bg-[#061A42]/80 px-4 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(3,14,38,0.35)] backdrop-blur-md">
            <Calendar className="h-4 w-4 shrink-0 text-[#F5D67B]" />
            <span className="whitespace-nowrap">
              {dateLabel || "Memuat tanggal"}
              {timeLabel ? ` | ${timeLabel}` : ""}
            </span>
          </div>

          <ProfileDropdown
            user={user}
            onOpenProfile={onOpenProfile}
            onOpenSettings={onOpenSettings}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}
