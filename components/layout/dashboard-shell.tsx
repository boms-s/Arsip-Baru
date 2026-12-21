"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, X } from "lucide-react";
import AppLayout from "@/components/layout/app-layout";
import { AccountDialog } from "@/components/layout/account-dialog";
import { getVisibleNavigation } from "@/components/layout/navigation-config";
import DashboardView from "@/components/views/dashboard-view";
import ExportView from "@/components/views/export-view";
import LabelView from "@/components/views/label-view";
import AuditView from "@/components/views/audit-view";
import AdminDataView from "@/components/views/admin-data-view";
import AccountsView from "@/components/views/accounts-view";
import {
  normalizeArsipRecord,
  type ArchiveItem,
  type ArsipApiResponse,
  type DetailFilterPreset,
  type RecordSearch,
  type ViewId,
} from "@/components/arsip-types";
import type { ArsipRecord, ArsipStats } from "@/lib/arsip";

const API_PAGE_SIZE = 100;
const RECORDS_CACHE_TTL_MS = 15_000;

interface ActiveUser {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN_UTAMA" | "USER";
}

function normalizeRecords(records: ArsipRecord[]): ArchiveItem[] {
  return records.map(normalizeArsipRecord);
}

const EMPTY_STATS: ArsipStats = {
  total: 0,
  pns: 0,
  pppk: 0,
  pppkPenuhWaktu: 0,
  pppkParuhWaktu: 0,
  lengkap: 0,
  tanpaNip: 0,
  perluCek: 0,
};

export default function DashboardShell() {
  const router = useRouter();
  const [view, setView] = useState<ViewId>("dashboard");
  const [detailPreset, setDetailPreset] = useState<DetailFilterPreset>({});
  const [detailPresetNonce, setDetailPresetNonce] = useState(0);
  const [records, setRecords] = useState<ArchiveItem[]>([]);
  const [stats, setStats] = useState<ArsipStats>(EMPTY_STATS);
  const [updatedAt, setUpdatedAt] = useState("");
  const [dataVersion, setDataVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedBendel, setSelectedBendel] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<ArchiveItem | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: "default" | "error";
  } | null>(null);
  const [dateLabel, setDateLabel] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<ActiveUser | null>(null);
  const [profileDialogMode, setProfileDialogMode] = useState<
    "profile" | "settings" | null
  >(null);

  const contentColumn = useRef<HTMLDivElement>(null);
  const recordsCache = useRef(
    new Map<
      string,
      {
        result: {
          records: ArchiveItem[];
          totalFiltered: number;
          totalPages: number;
          stats?: ArsipStats;
        };
        expiresAt: number;
      }
    >(),
  );

  const visibleNavigation = getVisibleNavigation(activeUser?.role);

  const selectedRecord =
    selectedItem ??
    records.find((record) => record.noBendel === selectedBendel) ??
    records[0] ??
    null;

  const notify = useCallback(
    (message: string, tone: "default" | "error" = "default") => {
      setToast({ message, tone });
    },
    [],
  );

  const searchRecords = useCallback<RecordSearch>(
    async (
      query,
      category,
      page,
      limit,
      signal,
      status = "ALL",
      fieldFilters,
    ) => {
      const normalizedFilters = {
        nama: fieldFilters?.nama?.trim() ?? "",
        nip: fieldFilters?.nip?.trim() ?? "",
        noBendel: fieldFilters?.noBendel?.trim() ?? "",
        bendelFrom: fieldFilters?.bendelFrom?.trim() ?? "",
        bendelTo: fieldFilters?.bendelTo?.trim() ?? "",
      };
      const cacheKey = JSON.stringify([
        query.trim(),
        category,
        status,
        page,
        limit,
        normalizedFilters,
      ]);
      const cached = recordsCache.current.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) return cached.result;

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        kategori:
          category === "PENUH_WAKTU" || category === "PARUH_WAKTU"
            ? "PPPK"
            : category,
        status,
      });
      if (query.trim()) params.set("q", query.trim());
      if (normalizedFilters.nama) params.set("nama", normalizedFilters.nama);
      if (normalizedFilters.nip) params.set("nip", normalizedFilters.nip);
      if (normalizedFilters.noBendel) {
        params.set("no_bendel", normalizedFilters.noBendel);
      }
      if (normalizedFilters.bendelFrom) {
        params.set("bendel_from", normalizedFilters.bendelFrom);
      }
      if (normalizedFilters.bendelTo) {
        params.set("bendel_to", normalizedFilters.bendelTo);
      }
      if (category === "PENUH_WAKTU" || category === "PARUH_WAKTU") {
        params.set("pppkType", category);
      }
      const response = await fetch(`/api/arsip?${params}`, {
        cache: "no-store",
        signal,
      });
      const data = (await response.json()) as ArsipApiResponse;
      if (!response.ok) throw new Error(data.error || "Gagal memuat data arsip.");
      const result = {
        records: normalizeRecords(Array.isArray(data.items) ? data.items : []),
        totalFiltered: data.pagination?.totalFiltered ?? 0,
        totalPages: data.pagination?.totalPages ?? 0,
        stats: data.stats,
      };
      recordsCache.current.set(cacheKey, {
        result,
        expiresAt: Date.now() + RECORDS_CACHE_TTL_MS,
      });
      return result;
    },
    [],
  );

  const refreshRecords = useCallback(
    async (force = false, signal?: AbortSignal) => {
      if (force) recordsCache.current.clear();
      const result = await searchRecords(
        "",
        "ALL",
        1,
        API_PAGE_SIZE,
        signal ?? new AbortController().signal,
      );
      setRecords(result.records);
      if (result.stats) setStats(result.stats);
      setSelectedBendel((current) =>
        current && result.records.some((record) => record.noBendel === current)
          ? current
          : result.records[0]?.noBendel ?? null,
      );
      setSelectedItem((current) =>
        current &&
        result.records.some((record) => record.noBendel === current.noBendel)
          ? current
          : result.records[0] ?? null,
      );
      setUpdatedAt(new Date().toISOString());
    },
    [searchRecords],
  );

  const refreshWithNotice = useCallback(async () => {
    recordsCache.current.clear();
    try {
      await refreshRecords(true);
      setDataVersion((version) => version + 1);
    } catch (error) {
      console.error("Gagal memperbarui data arsip.", error);
      notify(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui data arsip.",
      );
    }
  }, [notify, refreshRecords]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const requestedView = new URLSearchParams(window.location.search).get(
        "view",
      );
      if (
        requestedView === "detail" ||
        requestedView === "labels" ||
        requestedView === "export" ||
        requestedView === "dashboard" ||
        requestedView === "adminData" ||
        requestedView === "accounts" ||
        requestedView === "audit"
      ) {
        setView(requestedView);
        window.history.replaceState(null, "", "/");
      }

      try {
        const flashMessage = window.sessionStorage.getItem(
          "siap_djpt_flash_toast",
        );
        if (flashMessage) {
          window.sessionStorage.removeItem("siap_djpt_flash_toast");
          setToast({ message: flashMessage, tone: "default" });
        }
      } catch {
        // Abaikan jika sessionStorage tidak tersedia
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
        if (!response.ok)
          throw new Error(result.error || "Sesi pengguna tidak valid.");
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
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecords() {
      setLoading(true);
      try {
        await refreshRecords(false, controller.signal);
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") {
          return;
        }
        console.error("Gagal memuat data arsip.", cause);
        setRecords([]);
        setStats(EMPTY_STATS);
        setSelectedBendel(null);
        setSelectedItem(null);
        setUpdatedAt("");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadRecords();
    return () => controller.abort();
  }, [refreshRecords]);

  function navigate(nextView: ViewId) {
    if (nextView === "detail") {
      setDetailPreset({});
      setDetailPresetNonce((count) => count + 1);
    }
    setView(nextView);
    setMobileMenuOpen(false);
    contentColumn.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openDetailWithFilter(preset: DetailFilterPreset) {
    setDetailPreset(preset);
    setDetailPresetNonce((count) => count + 1);
    setView("detail");
    setMobileMenuOpen(false);
    contentColumn.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const userName =
    activeUser?.displayName || activeUser?.username || "Memuat akun";
  const userRoleLabel =
    activeUser?.role === "ADMIN_UTAMA" ? "ADMIN UTAMA" : "USER";

  return (
    <>
      <AppLayout
        currentView={view}
        navigationItems={visibleNavigation}
        onNavigate={navigate}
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
            navigate("accounts");
          } else {
            setProfileDialogMode("settings");
          }
        }}
        onLogout={() => void logout()}
        contentRef={contentColumn}
      >
        {loading && records.length === 0 ? (
          <div className="flex min-h-[45vh] items-center justify-center">
            <div className="flex items-center gap-3 rounded-2xl border border-[#E5EAF2] bg-white px-6 py-4 text-sm font-medium text-[#6B7A90] shadow-xs">
              <LoaderCircle className="h-5 w-5 animate-spin text-[#C9A24B]" />
              <span>Memuat data arsip kepegawaian...</span>
            </div>
          </div>
        ) : view === "dashboard" || view === "detail" ? (
          <DashboardView
            key={view === "detail" ? `detail-${detailPresetNonce}` : "dashboard"}
            records={records}
            stats={stats}
            updatedAt={updatedAt}
            mode={view}
            initialCategory={view === "detail" ? detailPreset.category : undefined}
            initialStatus={view === "detail" ? detailPreset.status : undefined}
            selectedRecord={selectedRecord}
            isAdmin={activeUser?.role === "ADMIN_UTAMA"}
            canAddPegawai={Boolean(activeUser)}
            dataVersion={dataVersion}
            onSelect={(record) => {
              setSelectedBendel(record.noBendel);
              setSelectedItem(record);
            }}
            onSearchRecords={searchRecords}
            onDataMutated={() => void refreshWithNotice()}
            onOpenDetailWithFilter={openDetailWithFilter}
            onNavigate={navigate}
            onNotify={notify}
          />
        ) : view === "adminData" && activeUser?.role === "ADMIN_UTAMA" ? (
          <AdminDataView
            records={records}
            onNotify={notify}
            onChanged={() => void refreshWithNotice()}
          />
        ) : view === "accounts" && activeUser?.role === "ADMIN_UTAMA" ? (
          <AccountsView currentUserId={activeUser.id} onNotify={notify} />
        ) : view === "labels" ? (
          <LabelView
            records={records}
            initialRecord={selectedRecord}
            onSearchRecords={searchRecords}
            onNotify={notify}
          />
        ) : view === "export" ? (
          <ExportView records={records} stats={stats} onNotify={notify} />
        ) : view === "audit" && activeUser?.role === "ADMIN_UTAMA" ? (
          <AuditView onNotify={notify} />
        ) : (
          <DashboardView
            key="dashboard-fallback"
            records={records}
            stats={stats}
            updatedAt={updatedAt}
            mode="dashboard"
            selectedRecord={selectedRecord}
            isAdmin={activeUser?.role === "ADMIN_UTAMA"}
            canAddPegawai={Boolean(activeUser)}
            dataVersion={dataVersion}
            onSelect={(record) => {
              setSelectedBendel(record.noBendel);
              setSelectedItem(record);
            }}
            onSearchRecords={searchRecords}
            onDataMutated={() => void refreshWithNotice()}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}
      </AppLayout>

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
          className={`fixed bottom-5 left-1/2 z-[70] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl ${
            toast.tone === "error" ? "bg-[#D61F26]" : "bg-[#0B2447]"
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 text-white/75 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
