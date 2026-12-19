"use client";

import Image from "next/image";
import { Calendar, Menu } from "lucide-react";
import ProfileDropdown, {
  type ProfileUserInfo,
} from "@/components/layout/profile-dropdown";

export default function HeroHeader({
  dateLabel,
  user,
  mobileMenuOpen,
  onOpenMobileMenu,
  onOpenProfile,
  onOpenSettings,
  onLogout,
}: {
  dateLabel: string;
  user: ProfileUserInfo;
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="relative z-30 shrink-0 bg-[#0B2447] text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-full overflow-hidden sm:w-[62%] lg:w-[56%]">
          <div className="absolute inset-y-0 right-0 w-[215%]">
            <Image
              src="/header-djpt.jpg"
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 56vw"
              className="object-cover object-[100%_24%]"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B2447] via-[#0B2447]/80 via-30% to-[#0B2447]/15" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#081B38]/20 via-transparent to-[#081B38]/45" />
        </div>
      </div>

      <div className="relative mx-auto flex min-h-[185px] max-w-[1680px] flex-col justify-between gap-5 px-5 py-6 sm:px-8 lg:flex-row lg:items-center lg:px-11 lg:py-7">
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={mobileMenuOpen}
            onClick={onOpenMobileMenu}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#081B38]/65 text-white backdrop-blur-md transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-lg sm:h-[68px] sm:w-[68px]">
            <Image
              src="/logo-djpt.png"
              alt="Logo Direktorat Jenderal Perikanan Tangkap"
              width={60}
              height={60}
              priority
              className="h-full w-full object-contain"
            />
          </div>

          <div className="flex min-w-0 flex-col justify-center">
            <p className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-[34px]">
              ARSIP KEPEGAWAIAN DJPT
            </p>
            <p className="mt-1.5 max-w-2xl text-[10px] font-medium uppercase tracking-[0.08em] text-blue-100/85 sm:text-[11px]">
              SISTEM INFORMASI ARSIP KEPEGAWAIAN &bull; DIREKTORAT JENDERAL
              PERIKANAN TANGKAP
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:gap-3 lg:self-start lg:pt-1">
          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#081B38]/70 px-3.5 py-2 text-xs font-medium text-white shadow-sm backdrop-blur-md sm:text-sm">
            <Calendar className="h-4 w-4 shrink-0 text-[#C9A24B]" />
            <span className="whitespace-nowrap">{dateLabel || "Memuat tanggal..."}</span>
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
