"use client";

import { useEffect } from "react";
import Sidebar, { type NavItem } from "@/components/layout/sidebar";
import type { ViewId } from "@/components/arsip-types";

export default function MobileDrawer({
  open,
  currentView,
  items,
  onNavigate,
  onClose,
}: {
  open: boolean;
  currentView: ViewId;
  items: NavItem[];
  onNavigate: (view: ViewId) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${
        open ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-[#081B38]/60 backdrop-blur-[2px] transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`fixed inset-y-0 left-0 z-10 h-full transition-transform duration-200 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar
          currentView={currentView}
          items={items}
          onNavigate={onNavigate}
          onCloseMobile={onClose}
          isMobile
        />
      </div>
    </div>
  );
}
