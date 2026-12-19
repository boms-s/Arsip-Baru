"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  CalendarDays,
  Download,
  FileSpreadsheet,
  FilePlus2,
  KeyRound,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Printer,
  ShieldCheck,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import DashboardView from "@/components/views/dashboard-view";
import AddDataView from "@/components/views/add-data-view";
import ExportView from "@/components/views/export-view";
import LabelView from "@/components/views/label-view";
import AuditView from "@/components/views/audit-view";
import AdminDataView from "@/components/views/admin-data-view";
import AccountsView from "@/components/views/accounts-view";
import {
  normalizeArsipRecord,
  type ArchiveItem,
  type ArsipApiResponse,
  type RecordSearch,
  type ViewId,
} from "@/components/arsip-types";
import type { ArsipRecord, ArsipStats } from "@/lib/arsip";

const API_PAGE_SIZE = 100;
const RECORDS_CACHE_TTL_MS = 15_000;

const navigation: Array<{
  id: ViewId;
  label: string;
  icon: LucideIcon;
}> = [
  { id: "dashboard", label: "Beranda / Dashboard", icon: LayoutDashboard },
  { id: "detail", label: "Detail Pegawai & Locator", icon: UserRound },
  { id: "manage", label: "Kelola Data", icon: FilePlus2 },
  { id: "labels", label: "Cetak Label SIK", icon: Printer },
  { id: "export", label: "Ekspor Data (.xlsx)", icon: Download },
  { id: "adminData", label: "Perbaikan Data", icon: ShieldCheck },
  { id: "accounts", label: "Kelola Akun", icon: KeyRound },
  { id: "audit", label: "Audit & Backup Excel", icon: Activity },
];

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
  const [manageInitialTab, setManageInitialTab] = useState<"excel" | "manual">(
    "manual",
  );
  const [records, setRecords] = useState<ArchiveItem[]>([]);
  const [stats, setStats] = useState<ArsipStats>(EMPTY_STATS);
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedBendel, setSelectedBendel] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<ArchiveItem | null>(null);
  const [toast, setToast] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<ActiveUser | null>(null);
  const contentColumn = useRef<HTMLDivElement>(null);
  const recordsCache = useRef(new Map<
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
  >());
  const visibleNavigation = navigation.filter(
    (item) =>
      !["adminData", "accounts", "audit"].includes(item.id) ||
      activeUser?.role === "ADMIN_UTAMA",
  );

  const selectedRecord =
    selectedItem ??
    records.find((record) => record.noBendel === selectedBendel) ??
    records[0] ??
    null;

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  const searchRecords = useCallback<RecordSearch>(
    async (query, category, page, limit, signal) => {
      const cacheKey = JSON.stringify([query.trim(), category, page, limit]);
      const cached = recordsCache.current.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) return cached.result;

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        q: query.trim(),
        kategori:
          category === "PENUH_WAKTU" || category === "PARUH_WAKTU"
            ? "PPPK"
            : category,
        status: "ALL",
      });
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
        result.records.some(
          (record) => record.noBendel === current.noBendel,
        )
          ? current
          : result.records[0] ?? null,
      );
      setUpdatedAt(new Date().toISOString());
    },
    [searchRecords],
  );
  const refreshWithNotice = useCallback(async () => {
    try {
      await refreshRecords(true);
    } catch (error) {
      console.error("Gagal memperbarui data arsip.", error);
      notify(error instanceof Error ? error.message : "Gagal memperbarui data arsip.");
    }
  }, [notify, refreshRecords]);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { user?: ActiveUser; error?: string };
        if (!response.ok) throw new Error(result.error || "Sesi pengguna tidak valid.");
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
        new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date()),
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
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
    setView(nextView);
    if (nextView === "manage") setManageInitialTab("manual");
    setMobileMenuOpen(false);
    contentColumn.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateToImport() {
    setManageInitialTab("excel");
    setView("manage");
    setMobileMenuOpen(false);
    contentColumn.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const userName = activeUser?.displayName || activeUser?.username || "Memuat akun";
  const userRoleLabel =
    activeUser?.role === "ADMIN_UTAMA" ? "ADMIN UTAMA" : "USER";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F4F7FB] text-[#0F172A]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col overflow-y-auto bg-[#0B2545] text-white transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/10 px-6">
          <Image
            src="/logo-djpt.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-lg bg-white object-contain p-0.5"
          />
          <div>
            <p className="text-sm font-bold">SIAP DJPT</p>
            <p className="text-[10px] font-semibold tracking-wider text-[#C8A24A]">
              2027
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileMenuOpen(false)}
            className="ml-auto rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-3 pt-6">
          <p className="px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-blue-100/45">
            Navigasi
          </p>
          <Navigation
            current={view}
            onNavigate={navigate}
            className="mt-3 flex flex-col gap-1"
            items={visibleNavigation}
          />
        </div>
        <div className="mt-auto border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#C8A24A]/30 bg-white/5 p-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C8A24A] text-[10px] font-extrabold text-[#0B2545]">
              {userName.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">{userName}</p>
              <p className="text-[10px] text-blue-100/75">{userRoleLabel}</p>
            </div>
            <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-[#C8A24A]" />
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-blue-100/75 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Tutup menu navigasi"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-[#06182F]/55 lg:hidden"
        />
      )}

      <div
        ref={contentColumn}
        className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto"
      >
        <header className="sticky top-0 z-20 isolate shrink-0 overflow-hidden bg-[#0B2545] text-white">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[58%] overflow-hidden">
            <div className="absolute inset-y-0 right-0 w-[220%]">
              <Image
                src="/header-djpt.jpg"
                alt=""
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-[100%_24%]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B2545] via-[#0B2545]/85 to-[#0B2545]/20" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B2545]/10 via-transparent to-[#0B2545]/45" />
          </div>
          <div className="relative mx-auto flex min-h-[168px] max-w-[1900px] flex-col justify-between gap-5 px-4 py-5 sm:px-7 lg:min-h-[176px] lg:flex-row lg:items-center lg:px-9">
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-white/15 bg-[#0B2545]/65 p-2 text-white backdrop-blur-md hover:bg-white/10 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Image
                src="/logo-djpt.png"
                alt="Logo Direktorat Jenderal Perikanan Tangkap"
                width={60}
                height={60}
                priority
                className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-1 shadow-lg sm:h-[60px] sm:w-[60px]"
              />
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-blue-100 sm:text-[10px]">
                  Kementerian Kelautan dan Perikanan
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  SIAP DJPT <span className="text-[#C8A24A]">2027</span>
                </h1>
                <p className="mt-1 max-w-2xl text-[9px] font-medium uppercase leading-relaxed tracking-wide text-blue-100/90 sm:text-[10px]">
                  Sistem Informasi Arsip Kepegawaian • Direktorat Jenderal
                  Perikanan Tangkap
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:justify-end">
              <div className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#0B2545]/65 px-3 py-2 text-xs text-white shadow-sm backdrop-blur-md">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#C8A24A]" />
                <span>{dateLabel || "Tanggal"}</span>
              </div>
              <button
                type="button"
                onClick={navigateToImport}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#C8A24A] px-4 py-2 text-sm font-bold text-[#0B2545] shadow-sm transition hover:bg-[#D5B15F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <FileSpreadsheet className="h-4 w-4" />
                + Impor Excel
              </button>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1">
          <div className="mx-auto max-w-[1800px] px-4 py-6 sm:px-7 sm:py-8">
            {loading && records.length === 0 ? (
              <div className="flex min-h-[45vh] items-center justify-center">
                <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
                  <LoaderCircle className="h-5 w-5 animate-spin text-[#C8A24A]" />
                  Memuat data arsip...
                </div>
              </div>
            ) : view === "dashboard" || view === "detail" ? (
              <DashboardView
                records={records}
                stats={stats}
                updatedAt={updatedAt}
                mode={view}
                selectedRecord={selectedRecord}
                isAdmin={activeUser?.role === "ADMIN_UTAMA"}
                onSelect={(record) => {
                  setSelectedBendel(record.noBendel);
                  setSelectedItem(record);
                }}
                onSearchRecords={searchRecords}
                onNavigate={navigate}
                onNotify={notify}
              />
            ) : view === "manage" ? (
              <AddDataView
                key={manageInitialTab}
                initialTab={manageInitialTab}
                onNotify={notify}
                onSaved={() => void refreshWithNotice()}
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
              <ExportView records={records} onNotify={notify} />
            ) : (
              <AuditView onNotify={notify} />
            )}
          </div>
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#0B2545] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast("")}
            className="rounded p-0.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function Navigation({
  current,
  onNavigate,
  className,
  items,
}: {
  current: ViewId;
  onNavigate: (view: ViewId) => void;
  className: string;
  items: typeof navigation;
}) {
  return (
    <div className={className}>
      {items.map(({ id, label, icon: Icon }) => {
        const active = current === id;
        return (
          <button
            type="button"
            key={id}
            onClick={() => onNavigate(id)}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
              active
                ? "bg-white text-[#0B2545]"
                : "text-blue-50/75 hover:bg-white/10 hover:text-white"
            } ${className.includes("flex-col") ? "w-full" : ""}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
