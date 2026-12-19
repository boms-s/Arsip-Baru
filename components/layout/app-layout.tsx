"use client";

import type { ReactNode, RefObject } from "react";
import Sidebar, { type NavItem } from "@/components/layout/sidebar";
import MobileDrawer from "@/components/layout/mobile-drawer";
import HeroHeader from "@/components/layout/hero-header";
import type { ProfileUserInfo } from "@/components/layout/profile-dropdown";
import type { ViewId } from "@/components/arsip-types";

export default function AppLayout({
  currentView,
  navigationItems,
  onNavigate,
  dateLabel,
  user,
  mobileMenuOpen,
  onOpenMobileMenu,
  onCloseMobileMenu,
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
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onCloseMobileMenu: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  contentRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F5F7FB] text-[#0B2447]">
      <div className="hidden h-full lg:flex">
        <Sidebar
          currentView={currentView}
          items={navigationItems}
          onNavigate={onNavigate}
        />
      </div>

      <MobileDrawer
        open={mobileMenuOpen}
        currentView={currentView}
        items={navigationItems}
        onNavigate={onNavigate}
        onClose={onCloseMobileMenu}
      />

      <div
        ref={contentRef}
        className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-[#F5F7FB]"
      >
        <HeroHeader
          dateLabel={dateLabel}
          user={user}
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={onOpenMobileMenu}
          onOpenProfile={onOpenProfile}
          onOpenSettings={onOpenSettings}
          onLogout={onLogout}
        />

        <main className="relative z-10 -mt-4 flex-1 rounded-t-3xl bg-[#F5F7FB]">
          <div className="mx-auto max-w-[1680px] px-5 py-8 sm:px-8 lg:px-11 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
