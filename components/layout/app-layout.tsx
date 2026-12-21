"use client";

import type { ReactNode, RefObject } from "react";
import { Lock } from "lucide-react";
import Sidebar, { type NavItem } from "@/components/layout/sidebar";
import HeroHeader from "@/components/layout/hero-header";
import type { ProfileUserInfo } from "@/components/layout/profile-dropdown";
import type { ViewId } from "@/components/arsip-types";
import { APP_YEAR } from "@/lib/app-config";

export default function AppLayout({
  currentView,
  navigationItems,
  onNavigate,
  dateLabel,
  user,
  onOpenProfile,
  onOpenSettings,
  onLogout,
  contentRef,
  children,
}: {
  currentView: ViewId;
  navigationItems: NavItem[];
  onNavigate: (view: ViewId) => void;
  dateLabel: string;
  user: ProfileUserInfo;
  mobileMenuOpen?: boolean;
  onOpenMobileMenu?: () => void;
  onCloseMobileMenu?: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  contentRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div className="siap-shell-bg h-screen w-full overflow-x-auto overflow-y-hidden text-[#08204D]">
      <div className="flex h-full min-w-[1366px] w-full flex-col">
        <HeroHeader
          dateLabel={dateLabel}
          user={user}
          onOpenProfile={onOpenProfile}
          onOpenSettings={onOpenSettings}
          onLogout={onLogout}
        />

        <div className="flex min-h-0 flex-1">
          <Sidebar
            currentView={currentView}
            items={navigationItems}
            onNavigate={onNavigate}
          />

          <div
            ref={contentRef}
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pb-3 pt-3 [scrollbar-gutter:stable]"
          >
            <main className="flex-1 rounded-[26px] border border-white/80 bg-gradient-to-b from-[#FFFFFF] via-[#F7FAFF] to-[#EEF4FC] px-8 py-7 shadow-[0_18px_48px_rgba(4,18,48,0.34)]">
              <div className="mx-auto max-w-[1520px]">{children}</div>
            </main>
          </div>
        </div>

        <footer className="relative shrink-0 border-t border-[#EAB949]/35 bg-gradient-to-r from-[#05163B] via-[#0B2D6E] to-[#061B47] px-6 py-2 text-[11px] font-medium text-blue-100/85">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#F5D67B]" />
              <span>
                &copy; {APP_YEAR} Direktorat Jenderal Perikanan Tangkap &nbsp;|&nbsp;
                <span className="font-semibold text-[#FCE596]">SIAP DJPT</span>
              </span>
            </div>
            <div className="flex items-center gap-2 font-semibold text-blue-100/90">
              <span>Integrated Data</span>
              <span className="text-[#F5D67B]">&bull;</span>
              <span>Smart Archive</span>
              <span className="text-[#F5D67B]">&bull;</span>
              <span>Secure Access</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
