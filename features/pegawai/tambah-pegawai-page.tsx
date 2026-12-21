"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  SquarePen,
  X,
} from "lucide-react";
import AppLayout from "@/components/layout/app-layout";
import { AccountDialog } from "@/components/layout/account-dialog";
import { getVisibleNavigation } from "@/components/layout/navigation-config";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AddPegawaiForm } from "@/features/pegawai/add-pegawai-form";
import { ImportExcelPanel } from "@/features/pegawai/import-excel-panel";
import type { ViewId } from "@/components/arsip-types";

type TambahTab = "manual" | "impor";

interface ActiveUser {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN_UTAMA" | "USER";
}

const FLASH_TOAST_KEY = "siap_djpt_flash_toast";

function viewToHref(view: ViewId): string {
  return view === "dashboard" ? "/" : `/?view=${view}`;
}

export default function TambahPegawaiPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TambahTab>("manual");
  const [activeUser, setActiveUser] = useState<ActiveUser | null>(null);
  const [dateLabel, setDateLabel] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDialogMode, setProfileDialogMode] = useState<
    "profile" | "settings" | null
  >(null);

  const [manualDirty, setManualDirty] = useState(false);
  const [importDirty, setImportDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastSavedName, setLastSavedName] = useState("");
  const [toast, setToast] = useState("");
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const hasUnsavedChanges = manualDirty || importDirty;
  const visibleNavigation = getVisibleNavigation(activeUser?.role);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (param === "impor") {
        setActiveTab("impor");
      } else {
        setActiveTab("manual");
        window.requestAnimationFrame(() => {
          firstInputRef.current?.focus();
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as {
          user?: ActiveUser;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error || "Sesi pengguna tidak valid.");
        }
        if (mounted) setActiveUser(result.user ?? null);
      })
      .catch((error: unknown) => {
        console.error("Gagal memuat sesi pengguna.", error);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDateLabel(
        new Date().toLocaleDateString("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!pendingHref) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPendingHref(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pendingHref]);

  function handleTabChange(nextTab: TambahTab) {
    if (busy) return;
    setActiveTab(nextTab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", nextTab);
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    if (nextTab === "manual") {
      window.requestAnimationFrame(() => {
        firstInputRef.current?.focus();
      });
    }
  }

  function requestNavigation(href: string) {
    if (busy) return;
    setMobileMenuOpen(false);
    if (hasUnsavedChanges) {
      setPendingHref(href);
      return;
    }
    router.push(href);
  }

  function handleNavigateView(nextView: ViewId) {
    requestNavigation(viewToHref(nextView));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  function handleImportSuccess(summaryMessage: string) {
    try {
      window.sessionStorage.setItem(FLASH_TOAST_KEY, summaryMessage);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
    setImportDirty(false);
    router.push("/?view=detail");
  }

  const userName =
    activeUser?.displayName || activeUser?.username || "Memuat akun";
  const userRoleLabel =
    activeUser?.role === "ADMIN_UTAMA" ? "ADMIN UTAMA" : "USER";

  return (
    <>
      <AppLayout
        currentView="detail"
        navigationItems={visibleNavigation}
        onNavigate={handleNavigateView}
        dateLabel={dateLabel}
        user={{
          displayName: userName,
          username: activeUser?.username || "-",
          roleLabel: userRoleLabel,
        }}
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
        onOpenProfile={() => setProfileDialogMode("profile")}
        onOpenSettings={() => {
          if (activeUser?.role === "ADMIN_UTAMA") {
            requestNavigation("/?view=accounts");
          } else {
            setProfileDialogMode("settings");
          }
        }}
        onLogout={() => void logout()}
      >
        <div className="animate-content-enter">
          <button
            type="button"
            onClick={() => requestNavigation("/?view=detail")}
            className="mb-4 inline-flex min-h-[36px] items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-[#6B7A90] transition duration-150 hover:text-[#0B2447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Detail Pegawai</span>
          </button>

          <PageHeader
            eyebrow="PENGELOLAAN DATA"
            title="Tambah"
            accentTitle="Pegawai"
            subtitle="Input data pegawai secara manual atau impor dari workbook Excel."
          />

          <Tabs
            idPrefix="tambah-pegawai"
            activeTab={activeTab}
            onChange={handleTabChange}
            className="mb-6"
            tabs={[
              {
                id: "manual",
                label: "Input Manual",
                icon: <SquarePen className="h-4 w-4" />,
              },
              {
                id: "impor",
                label: "Impor Excel",
                icon: <FileUp className="h-4 w-4" />,
              },
            ]}
          />

          {lastSavedName && activeTab === "manual" && (
            <div
              role="status"
              className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 text-sm text-[#166534]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E8E5A]" />
                <p>
                  Data <span className="font-bold">{lastSavedName}</span>{" "}
                  berhasil disimpan. Form sudah siap untuk input berikutnya.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLastSavedName("");
                    firstInputRef.current?.focus();
                  }}
                >
                  Tambah lagi
                </Button>
                <Button
                  variant="navy"
                  size="sm"
                  onClick={() => requestNavigation("/?view=detail")}
                >
                  Lihat daftar
                </Button>
              </div>
            </div>
          )}

          <div
            id="tambah-pegawai-panel-manual"
            role="tabpanel"
            aria-labelledby="tambah-pegawai-tab-manual"
            hidden={activeTab !== "manual"}
          >
            <AddPegawaiForm
              firstInputRef={firstInputRef}
              onNotify={notify}
              onSaved={(savedName) => setLastSavedName(savedName)}
              onCancel={() => requestNavigation("/?view=detail")}
              onDirtyChange={setManualDirty}
              onBusyChange={setBusy}
            />
          </div>

          <div
            id="tambah-pegawai-panel-impor"
            role="tabpanel"
            aria-labelledby="tambah-pegawai-tab-impor"
            hidden={activeTab !== "impor"}
          >
            <ImportExcelPanel
              onNotify={notify}
              onSaved={handleImportSuccess}
              onCancel={() => requestNavigation("/?view=detail")}
              onDirtyChange={setImportDirty}
              onBusyChange={setBusy}
            />
          </div>
        </div>
      </AppLayout>

      {pendingHref && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="leave-page-confirm-title"
          onClick={() => setPendingHref(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2447]/50 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="animate-content-enter w-full max-w-md rounded-2xl border border-[#E5EAF2] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="leave-page-confirm-title"
                  className="text-base font-bold text-[#0B2447]"
                >
                  Perubahan belum disimpan. Tinggalkan halaman?
                </h2>
                <p className="mt-1 text-sm text-[#6B7A90]">
                  Data yang sudah Anda isi belum disimpan dan akan hilang jika
                  berpindah halaman sekarang.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPendingHref(null)}
              >
                Tetap di Halaman
              </Button>
              <Button
                variant="navy"
                size="sm"
                onClick={() => {
                  const target = pendingHref;
                  setPendingHref(null);
                  setManualDirty(false);
                  setImportDirty(false);
                  router.push(target);
                }}
              >
                Tinggalkan Halaman
              </Button>
            </div>
          </div>
        </div>
      )}

      <AccountDialog
        mode={profileDialogMode}
        userName={userName}
        username={activeUser?.username || "-"}
        roleLabel={userRoleLabel}
        onClose={() => setProfileDialogMode(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#0B2447] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast("")}
            className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
