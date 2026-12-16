"use client";

import Image from "next/image";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  BarChart3,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileCheck2,
  FileText,
  FileWarning,
  Home,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { ArsipRecord, ArsipStats } from "@/lib/arsip";

interface ArsipApiResponse {
  updatedAt: string;
  stats: ArsipStats;
  pagination: {
    page: number;
    limit: number;
    totalFiltered: number;
    totalPages: number;
  };
  items: ArsipRecord[];
  error?: string;
}

interface RecentArsipItem {
  id: number;
  noBendel: number;
  nama: string;
  nip: string;
  kategori: ArsipRecord["kategori"];
  openedAt: string;
}

type KategoriFilter = "ALL" | "PNS" | "PPPK";
type StatusFilter = "ALL" | "lengkap" | "tanpa_nip" | "perlu_cek";

const PAGE_LIMIT = 6;
const RECENT_STORAGE_KEY = "siap_djpt_recent_arsip_v1";
const RECENT_MAX_ITEMS = 6;
const RECENT_EVENT_NAME = "siap-djpt-recent-updated";
const NIP_PHOTO_REGEX = /^\d{9,20}$/;

const EMPTY_STATS: ArsipStats = {
  total: 0,
  pns: 0,
  pppk: 0,
  lengkap: 0,
  tanpaNip: 0,
  perluCek: 0,
};

const emptySubscribe = () => () => {};

function subscribeRecentStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(RECENT_EVENT_NAME, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(RECENT_EVENT_NAME, handler);
  };
}

function getRecentStorageSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(RECENT_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getRecentServerSnapshot(): string {
  return "[]";
}

function formatNumberId(value: number): string {
  return value.toLocaleString("id-ID");
}

function formatPercentId(part: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function formatBendelCode(noBendel: number): string {
  return `BENDEL-${String(noBendel).padStart(4, "0")}`;
}

function formatTodayIndonesia(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function formatUpdatedAtIndonesia(isoString: string): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getInitials(nama: string): string {
  const words = nama
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w));
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

const AVATAR_PALETTES = [
  "bg-indigo-100/90 text-indigo-700 border-indigo-200/80",
  "bg-emerald-100/90 text-emerald-700 border-emerald-200/80",
  "bg-purple-100/90 text-purple-700 border-purple-200/80",
  "bg-amber-100/90 text-amber-700 border-amber-200/80",
  "bg-rose-100/90 text-rose-700 border-rose-200/80",
  "bg-sky-100/90 text-sky-700 border-sky-200/80",
];

function getAvatarPalette(seed: number): string {
  return AVATAR_PALETTES[Math.abs(seed) % AVATAR_PALETTES.length];
}

function PegawaiAvatar({
  nama,
  nip,
  seed,
  size = "sm",
}: {
  nama: string;
  nip: string;
  seed: number;
  size?: "sm" | "lg";
}) {
  const [failedNip, setFailedNip] = useState<string | null>(null);
  const canLoadPhoto = Boolean(nip && NIP_PHOTO_REGEX.test(nip));
  const showPhoto = canLoadPhoto && failedNip !== nip;

  const sizeClass =
    size === "lg" ? "h-16 w-16 text-lg" : "h-8 w-8 text-[11px]";

  if (showPhoto) {
    return (
      <div
        className={`${sizeClass} relative shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 shadow-2xs`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/foto/${nip}`}
          alt={`Foto ${nama}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailedNip(nip)}
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${getAvatarPalette(
        seed
      )} flex shrink-0 items-center justify-center rounded-full border font-bold tracking-tight select-none`}
      aria-hidden="true"
    >
      {getInitials(nama)}
    </div>
  );
}

function KategoriBadge({ kategori }: { kategori: ArsipRecord["kategori"] }) {
  if (kategori === "PNS") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-sky-200/90 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1D5BB8]">
        PNS
      </span>
    );
  }
  if (kategori === "PPPK") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
        PPPK
      </span>
    );
  }
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
      LAINNYA
    </span>
  );
}

function StatusDataBadge({
  statusData,
}: {
  statusData: ArsipRecord["statusData"];
}) {
  if (statusData === "lengkap") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
        NIP Lengkap
      </span>
    );
  }
  if (statusData === "tanpa_nip") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-slate-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
        Tanpa NIP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300/90 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
      Perlu Cek
    </span>
  );
}

function DistribusiDonutChart({
  total,
  pns,
  pppk,
}: {
  total: number;
  pns: number;
  pppk: number;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const pnsRatio = total > 0 ? pns / total : 0;
  const pppkRatio = total > 0 ? pppk / total : 0;

  const pnsLength = circumference * pnsRatio;
  const pppkLength = circumference * pppkRatio;

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 112 112"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`Distribusi Arsip: PNS ${formatPercentId(
          pns,
          total
        )}, PPPK ${formatPercentId(pppk, total)}`}
      >
        <defs>
          <linearGradient id="donut-pns" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="donut-pppk" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="14"
        />
        {/* PNS Arc */}
        {pnsLength > 0 && (
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="url(#donut-pns)"
            strokeWidth="14"
            strokeDasharray={`${pnsLength} ${circumference}`}
            strokeDashoffset={0}
            className="transition-all duration-500"
          />
        )}
        {/* PPPK Arc */}
        {pppkLength > 0 && (
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="url(#donut-pppk)"
            strokeWidth="14"
            strokeDasharray={`${pppkLength} ${circumference}`}
            strokeDashoffset={-pnsLength}
            className="transition-all duration-500"
          />
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-base font-extrabold tracking-tight text-[#062147] leading-none">
          {formatNumberId(total)}
        </span>
        <span className="mt-1 text-[10px] font-semibold text-slate-500 leading-none">
          Bendel
        </span>
      </div>
    </div>
  );
}

function ArchiveFolderIcon() {
  return (
    <svg
      viewBox="0 0 56 52"
      fill="none"
      aria-hidden="true"
      className="h-11 w-12 sm:h-12 sm:w-13 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
    >
      <defs>
        <linearGradient id="folder-back" x1="6" y1="4" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="folder-front" x1="4" y1="16" x2="42" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {/* Back Folder Shell */}
      <path
        d="M12 8.5C12 6.567 13.567 5 15.5 5H24.2C25.25 5 26.24 5.47 26.9 6.29L29.1 9H46.5C48.433 9 50 10.567 50 12.5V39.5C50 41.433 48.433 43 46.5 43H15.5C13.567 43 12 41.433 12 39.5V8.5Z"
        fill="url(#folder-back)"
      />
      {/* White Document Sheets */}
      <rect x="15" y="11.5" width="31" height="26" rx="2.5" fill="#F8FAFC" />
      <rect x="17" y="14" width="27" height="23" rx="2" fill="#E2E8F0" opacity="0.55" />
      {/* Front Blue Flap */}
      <path
        d="M6 17.5C6 15.567 7.567 14 9.5 14H19.4C20.5 14 21.53 14.52 22.18 15.41L24.1 18H40.5C42.433 18 44 19.567 44 21.5V43.5C44 45.433 42.433 47 40.5 47H9.5C7.567 47 6 45.433 6 43.5V17.5Z"
        fill="url(#folder-front)"
      />
      {/* Subtle Top Highlight on Flap */}
      <path
        d="M9.5 15.2H19.1C19.8 15.2 20.45 15.53 20.86 16.1L22.9 18.9H40.5C41.7 18.9 42.7 19.75 42.9 20.9"
        stroke="#BAE6FD"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function ShellMaritimeBackdrop() {
  return (
    <div
      className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Aura Cahaya Laut Kiri Sidebar */}
      <div
        className="absolute -left-20 top-[16%] h-72 w-72 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(14, 165, 233, 0.2) 0%, rgba(14, 165, 233, 0) 70%)",
        }}
      />

      {/* Aura Cahaya Laut Kanan (Atas & Bawah agar Sisi Kanan Tidak Flat) */}
      <div
        className="absolute -right-12 top-[8%] h-80 w-44 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(14, 165, 233, 0.08) 45%, transparent 72%)",
        }}
      />
      <div
        className="absolute -right-10 bottom-[6%] h-72 w-52 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(14, 165, 233, 0.28) 0%, rgba(250, 204, 21, 0.06) 50%, transparent 75%)",
        }}
      />

      {/* Aksen Garis Kontur Nautical Halus di Kiri Sidebar & Sisi Kanan */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="nautical-side-left" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="75%" stopColor="#0EA5E9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="nautical-side-right" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.06" />
            <stop offset="40%" stopColor="#38BDF8" stopOpacity="0.32" />
            <stop offset="80%" stopColor="#0EA5E9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="bottom-wave-fill-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.22" />
            <stop offset="35%" stopColor="#0284C7" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#0EA5E9" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="bottom-wave-fill-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#0369A1" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="bottom-wave-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.28" />
            <stop offset="78%" stopColor="#FACC15" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Busur Kompas / Kontur Maritim Halus di Area Sidebar Kiri */}
        <circle
          cx="26"
          cy="430"
          r="150"
          fill="none"
          stroke="url(#nautical-side-left)"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle
          cx="26"
          cy="430"
          r="105"
          fill="none"
          stroke="url(#nautical-side-left)"
          strokeWidth="1"
        />
        <path
          d="M-10 260 C 60 320, 120 390, 95 510 C 78 595, 25 650, -10 700"
          fill="none"
          stroke="url(#nautical-side-left)"
          strokeWidth="1.4"
        />

        {/* Kontur Ombak Vertikal Halus di Sisi Kanan */}
        <path
          d="M1592 70 C 1568 230, 1608 390, 1580 560 C 1564 660, 1588 760, 1605 860"
          fill="none"
          stroke="url(#nautical-side-right)"
          strokeWidth="2"
        />
        <path
          d="M1604 120 C 1582 280, 1612 450, 1588 640 C 1578 720, 1592 800, 1608 890"
          fill="none"
          stroke="url(#nautical-side-right)"
          strokeWidth="1.2"
          strokeDasharray="3 7"
        />

        {/* Gelombang Laut Mengalir Penuh di Bagian Bawah (Menyambung dari Kapal Kiri ke Kanan) */}
        <path
          d="M0 845 C 240 818, 460 874, 760 846 C 1060 818, 1320 868, 1600 832 L 1600 900 L 0 900 Z"
          fill="url(#bottom-wave-fill-1)"
        />
        <path
          d="M0 866 C 280 890, 560 842, 880 868 C 1180 892, 1390 850, 1600 866 L 1600 900 L 0 900 Z"
          fill="url(#bottom-wave-fill-2)"
        />
        <path
          d="M0 845 C 240 818, 460 874, 760 846 C 1060 818, 1320 868, 1600 832"
          fill="none"
          stroke="url(#bottom-wave-stroke)"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
}

function SidebarMaritimeDecoration() {
  return (
    <div
      className="pointer-events-none select-none hidden lg:block absolute bottom-0 left-0 z-0 w-[244px] xl:w-[264px] aspect-square overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="relative h-full w-full"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.6) 38%, black 58%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.14) 18%, rgba(0, 0, 0, 0.6) 38%, black 58%)",
        }}
      >
        <div
          className="relative h-full w-full"
          style={{
            maskImage:
              "linear-gradient(to right, black 0%, black 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, black 0%, black 88%, transparent 100%)",
          }}
        >
          <Image
            src="/sidebar-kapal.jpg"
            alt=""
            fill
            sizes="264px"
            className="object-cover object-bottom"
          />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const todayLabel = useMemo(
    () => (isClient ? formatTodayIndonesia() : ""),
    [isClient]
  );

  const recentRaw = useSyncExternalStore(
    subscribeRecentStorage,
    getRecentStorageSnapshot,
    getRecentServerSnapshot
  );

  const recentItems = useMemo<RecentArsipItem[]>(() => {
    try {
      const parsed = JSON.parse(recentRaw);
      if (!Array.isArray(parsed)) return [];
      return parsed.slice(0, RECENT_MAX_ITEMS);
    } catch {
      return [];
    }
  }, [recentRaw]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const tableSectionRef = useRef<HTMLDivElement>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [kategori, setKategori] = useState<KategoriFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<ArsipRecord[]>([]);
  const [stats, setStats] = useState<ArsipStats>(EMPTY_STATS);
  const [updatedAt, setUpdatedAt] = useState("");
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<ArsipRecord | null>(
    null
  );
  const [copiedNip, setCopiedNip] = useState(false);

  // Debounce pencarian 200ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery((prev) => {
        const next = searchInput.trim();
        if (prev !== next) {
          setPage(1);
        }
        return next;
      });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch data dari /api/arsip
  useEffect(() => {
    const controller = new AbortController();

    async function fetchArsip() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_LIMIT),
          kategori,
          status,
        });
        if (debouncedQuery) {
          params.set("q", debouncedQuery);
        }

        const res = await fetch(`/api/arsip?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const data = (await res.json()) as ArsipApiResponse;
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat data arsip.");
        }

        setItems(data.items);
        setStats(data.stats);
        setUpdatedAt(data.updatedAt);
        setTotalFiltered(data.pagination.totalFiltered);
        setTotalPages(data.pagination.totalPages);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memuat data arsip."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchArsip();
    return () => controller.abort();
  }, [debouncedQuery, kategori, status, page]);

  // Tutup modal dengan Escape & fokus pencarian dengan "/"
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && selectedRecord) {
        setSelectedRecord(null);
        return;
      }
      if (
        e.key === "/" &&
        !selectedRecord &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord]);

  const saveRecentItem = (record: ArsipRecord) => {
    try {
      const currentRaw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      const parsed: RecentArsipItem[] = currentRaw ? JSON.parse(currentRaw) : [];
      const filtered = Array.isArray(parsed)
        ? parsed.filter((item) => item.noBendel !== record.noBendel)
        : [];
      const next: RecentArsipItem[] = [
        {
          id: record.id,
          noBendel: record.noBendel,
          nama: record.nama,
          nip: record.nip,
          kategori: record.kategori,
          openedAt: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, RECENT_MAX_ITEMS);

      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(RECENT_EVENT_NAME));
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  };

  const clearRecentItems = () => {
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
      window.dispatchEvent(new Event(RECENT_EVENT_NAME));
    } catch {
      // Abaikan
    }
  };

  const handleOpenDetail = (record: ArsipRecord) => {
    setCopiedNip(false);
    setSelectedRecord(record);
    saveRecentItem(record);
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDebouncedQuery(searchInput.trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setPage(1);
    searchInputRef.current?.focus();
  };

  const handleResetAll = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setKategori("ALL");
    setStatus("ALL");
    setPage(1);
    searchInputRef.current?.focus();
  };

  const handleSelectRecent = (item: RecentArsipItem) => {
    const queryBendel = String(item.noBendel);
    setKategori("ALL");
    setStatus("ALL");
    setSearchInput(queryBendel);
    setDebouncedQuery(queryBendel);
    setPage(1);
    tableSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const handleCopyNip = async (nip: string) => {
    if (!nip) return;
    try {
      await navigator.clipboard.writeText(nip);
      setCopiedNip(true);
      window.setTimeout(() => setCopiedNip(false), 1800);
    } catch {
      // Fallback tidak diperlukan di konteks lokal
    }
  };

  const startRow = totalFiltered === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endRow = Math.min(page * PAGE_LIMIT, totalFiltered);

  const isAllChipActive = kategori === "ALL" && status === "ALL";
  const hasActiveFilter =
    Boolean(debouncedQuery) || kategori !== "ALL" || status !== "ALL";

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-gradient-to-b from-[#062147] via-[#072654] to-[#082E63] text-slate-900">
      {/* Banner Header Maritim DJPT */}
      <header className="relative w-full overflow-hidden bg-[#062147] text-white">
        {/* Background Foto Gedung & Kapal DJPT di Sisi Kanan */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[78%] lg:w-[72%]"
          aria-hidden="true"
        >
          <Image
            src="/header-djpt.jpg"
            alt=""
            fill
            preload
            sizes="(max-width: 768px) 100vw, 74vw"
            className="object-cover object-[center_42%]"
          />
          {/* Gradient Overlay Biru Tua #062147 dari Kiri ke Transparan di Kanan agar Foto Gedung & Gelombang Kuning-Biru Tetap Cerah */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, #062147 0%, #062147 12%, rgba(6, 33, 71, 0.86) 28%, rgba(6, 33, 71, 0.32) 48%, rgba(6, 33, 71, 0) 68%)",
            }}
          />
          {/* Fade Halus Bagian Bawah agar Menyatu dengan Shell & Pill Tanggal Terbaca Jelas */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, #062147 0%, rgba(6, 33, 71, 0.72) 20%, rgba(6, 33, 71, 0.12) 44%, transparent 66%)",
            }}
          />
        </div>

        {/* Kurva Aksen Biru Maritim di Sisi Kiri Atas (Menyatu dengan Transisi Banner) */}
        <svg
          viewBox="0 0 1440 170"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="header-wave-glow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 0H545C485 52 430 82 320 96C200 111 95 102 0 112V0Z"
            fill="#062147"
            fillOpacity="0.72"
          />
          <path
            d="M0 108C125 98 255 108 370 86C458 69 510 38 560 0"
            stroke="url(#header-wave-glow)"
            strokeWidth="2.5"
            fill="none"
          />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 pt-2.5 pb-3.5 sm:px-5 lg:px-6">
          {/* Baris Identitas Instansi KKP | DJPT */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-white/95 p-1 shadow-[0_2px_10px_rgba(0,0,0,0.35)] ring-1 ring-white/40">
              <Image
                src="/logo kkp.png"
                alt="Logo Kementerian Kelautan dan Perikanan"
                width={48}
                height={48}
                preload
                className="h-full w-full object-contain"
              />
            </div>
            <div className="text-[10px] sm:text-[11px] font-extrabold uppercase leading-[1.15] tracking-wide text-white drop-shadow-xs">
              <div>Kementerian</div>
              <div>Kelautan dan</div>
              <div>Perikanan</div>
            </div>
            <span
              className="h-9 w-px shrink-0 bg-white/35"
              aria-hidden="true"
            />
            <div className="leading-[1.15] drop-shadow-xs">
              <div className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                DJPT
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-blue-100/90 leading-[1.15]">
                <div>Direktorat Jenderal</div>
                <div>Perikanan Tangkap</div>
              </div>
            </div>
          </div>

          {/* Baris Utama Judul + Ikon Folder Arsip & Pill Tanggal */}
          <div className="mt-2.5 flex flex-col gap-2.5 md:flex-row md:items-end md:justify-between">
            <div className="flex items-center gap-3 sm:gap-3.5">
              <ArchiveFolderIcon />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]">
                    ARSIP{" "}
                    <span className="text-[#FACC15]">KEPEGAWAIAN</span>{" "}
                    DJPT
                  </h1>
                  <span className="inline-flex items-center rounded-full border border-sky-200/45 bg-[#0C3B75]/70 px-3 py-0.5 text-xs font-medium text-blue-50 backdrop-blur-xs">
                    Dashboard Pencarian Arsip
                  </span>
                </div>
                <p className="mt-0.5 text-xs sm:text-[13px] text-blue-100/90 drop-shadow-xs">
                  Sistem Informasi Arsip Pegawai &bull; Sekretariat Direktorat
                  Jenderal Perikanan Tangkap
                </p>
              </div>
            </div>

            {/* Kanan Header: Pill Tanggal Hari Ini Otomatis */}
            <div className="flex items-center md:justify-end">
              <div
                className="inline-flex items-center gap-2 rounded-lg border border-sky-200/30 bg-[#062147]/70 px-3 py-1.5 text-xs font-medium text-white/95 shadow-xs backdrop-blur-md min-h-[32px]"
                suppressHydrationWarning
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>{todayLabel || "Memuat tanggal..."}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Shell Bawah: Sidebar Kiri Maritim (Desktop) + Wadah Konten Utama #F4F8FD */}
      <div className="relative mx-auto flex w-full max-w-[1600px] flex-1 gap-3.5 px-3 pb-4 sm:px-4 sm:pb-4 lg:gap-4 lg:px-5 lg:pb-5">
        {/* Efek Latar Maritim (Glow Kiri/Kanan, Kontur Nautical, & Ombak Bawah Menyeluruh) */}
        <ShellMaritimeBackdrop />

        {/* Dekorasi Maritim Pojok Kiri Bawah (Menyatu di Bawah Sudut Kartu Utama) */}
        <SidebarMaritimeDecoration />

        {/* Sidebar Kiri (Desktop) */}
        <aside className="relative z-10 hidden lg:flex lg:w-44 xl:w-48 shrink-0 flex-col pt-2.5">
          <nav aria-label="Navigasi Utama">
            <button
              type="button"
              onClick={handleResetAll}
              className="flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_20px_-4px_rgba(14,165,233,0.65)] ring-1 ring-sky-300/50 transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              <Home className="h-4 w-4 shrink-0 text-white" />
              <span>Beranda</span>
            </button>
          </nav>
        </aside>

        {/* Wadah Konten Utama (Putih / Biru Sangat Muda #F4F8FD) */}
        <main className="relative z-10 min-w-0 flex-1 rounded-[24px] bg-[#F4F8FD] p-3.5 sm:p-4 lg:p-5 shadow-[0_20px_50px_-14px_rgba(3,15,38,0.55)] ring-1 ring-white/60 space-y-3.5">
          {/* Kotak Pencarian Full-Width + Baris Filter Cepat Pastel */}
          <section className="space-y-3">
            <form onSubmit={handleSearchSubmit} className="w-full">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  autoFocus
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Ketik Nama Pegawai, NIP, atau Nomor Bendel..."
                  aria-label="Cari nama pegawai, NIP, atau nomor bendel"
                  className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-10 text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 shadow-[0_2px_8px_rgba(15,41,74,0.04)] transition focus:border-[#0EA5E9] focus:outline-none focus:ring-4 focus:ring-[#0EA5E9]/15"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    title="Hapus kata kunci"
                    aria-label="Hapus kata kunci"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>

            {/* Baris Chip Filter Cepat Pastel + Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold text-slate-700">
                Filter Cepat :
              </span>

              {/* Semua Data */}
              <button
                type="button"
                onClick={() => {
                  setKategori("ALL");
                  setStatus("ALL");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  isAllChipActive
                    ? "border-[#0B4F8A] bg-gradient-to-r from-[#0A4A82] to-[#1D63B8] text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span>Semua Data</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    isAllChipActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {formatNumberId(stats.total)}
                </span>
              </button>

              {/* PNS */}
              <button
                type="button"
                onClick={() => {
                  setKategori((prev) => (prev === "PNS" ? "ALL" : "PNS"));
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  kategori === "PNS"
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-sky-200/90 bg-sky-100/75 text-[#0F4C81] hover:bg-sky-100"
                }`}
              >
                <span>PNS</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    kategori === "PNS"
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-[#0F4C81]"
                  }`}
                >
                  {formatNumberId(stats.pns)}
                </span>
              </button>

              {/* PPPK */}
              <button
                type="button"
                onClick={() => {
                  setKategori((prev) => (prev === "PPPK" ? "ALL" : "PPPK"));
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  kategori === "PPPK"
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                    : "border-emerald-200/90 bg-emerald-100/65 text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                <span>PPPK</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    kategori === "PPPK"
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-emerald-900"
                  }`}
                >
                  {formatNumberId(stats.pppk)}
                </span>
              </button>

              {/* NIP Lengkap */}
              <button
                type="button"
                onClick={() => {
                  setStatus((prev) => (prev === "lengkap" ? "ALL" : "lengkap"));
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  status === "lengkap"
                    ? "border-green-600 bg-green-600 text-white shadow-xs"
                    : "border-green-200/90 bg-green-100/65 text-green-900 hover:bg-green-100"
                }`}
              >
                <span>NIP Lengkap</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    status === "lengkap"
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-green-900"
                  }`}
                >
                  {formatNumberId(stats.lengkap)}
                </span>
              </button>

              {/* Tanpa NIP */}
              <button
                type="button"
                onClick={() => {
                  setStatus((prev) =>
                    prev === "tanpa_nip" ? "ALL" : "tanpa_nip"
                  );
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  status === "tanpa_nip"
                    ? "border-slate-700 bg-slate-700 text-white shadow-xs"
                    : "border-indigo-200/80 bg-indigo-50/90 text-slate-700 hover:bg-indigo-100/70"
                }`}
              >
                <span>Tanpa NIP</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    status === "tanpa_nip"
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-slate-800"
                  }`}
                >
                  {formatNumberId(stats.tanpaNip)}
                </span>
              </button>

              {/* Perlu Cek NIP */}
              <button
                type="button"
                onClick={() => {
                  setStatus((prev) =>
                    prev === "perlu_cek" ? "ALL" : "perlu_cek"
                  );
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  status === "perlu_cek"
                    ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                    : "border-amber-200/90 bg-amber-100/75 text-amber-950 hover:bg-amber-100"
                }`}
              >
                <span>Perlu Cek NIP</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                    status === "perlu_cek"
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-amber-950"
                  }`}
                >
                  {formatNumberId(stats.perluCek)}
                </span>
              </button>

              {/* Tombol Reset di Kanan */}
              <button
                type="button"
                onClick={handleResetAll}
                className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  hasActiveFilter
                    ? "border border-sky-200 bg-white text-[#0B4F8A] shadow-2xs hover:bg-sky-50"
                    : "text-slate-500 hover:bg-white/80 hover:text-slate-800"
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </section>

          {/* 4 Kartu Statistik Pastel Gradient */}
          <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            {/* Kartu 1: Total Arsip Pegawai (Bendel) - Biru Muda Pastel */}
            <div className="rounded-2xl border border-[#CFE1FB] bg-gradient-to-br from-white via-[#F1F7FF] to-[#E2EEFD] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,41,74,0.04)]">
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Total Arsip Pegawai (Bendel)
                  </p>
                  <p className="mt-1.5 text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-[#062147]">
                    {formatNumberId(stats.total)}
                  </p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-100/80 text-[#1D5BB8]">
                  <Archive className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Terindeks dari master Excel bendel fisik
              </p>
            </div>

            {/* Kartu 2: Arsip PNS / PPPK - Ungu Muda Pastel */}
            <div className="rounded-2xl border border-[#DDD2FA] bg-gradient-to-br from-white via-[#F7F4FF] to-[#ECE6FE] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,41,74,0.04)]">
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Arsip PNS / PPPK
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-1.5 leading-none">
                    <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#1D4ED8]">
                      {formatNumberId(stats.pns)}
                    </span>
                    <span className="text-base font-bold text-slate-400">/</span>
                    <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-700">
                      {formatNumberId(stats.pppk)}
                    </span>
                  </div>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-200/80 bg-violet-100/80 text-violet-700">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2.5 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  PNS {formatPercentId(stats.pns, stats.total)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  PPPK {formatPercentId(stats.pppk, stats.total)}
                </span>
              </div>
            </div>

            {/* Kartu 3: NIP Valid & Lengkap - Hijau Mint Pastel */}
            <div className="rounded-2xl border border-[#BEEAD1] bg-gradient-to-br from-white via-[#F0FCF5] to-[#DCF7E8] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,41,74,0.04)]">
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    NIP Valid &amp; Lengkap
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 leading-none">
                    <p className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-emerald-700">
                      {formatNumberId(stats.lengkap)}
                    </p>
                    <span className="inline-flex items-center rounded-full border border-emerald-200/90 bg-white/80 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      {formatPercentId(stats.lengkap, stats.total)}
                    </span>
                  </div>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-100/80 text-emerald-700">
                  <FileCheck2 className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-600">
                18 digit angka valid tanpa duplikasi bendel
              </p>
            </div>

            {/* Kartu 4: Perlu Cek / Tanpa NIP - Kuning/Oranye Lembut */}
            <div className="rounded-2xl border border-[#F9DFAD] bg-gradient-to-br from-white via-[#FFF9EE] to-[#FEF0D5] p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,41,74,0.04)]">
              <div className="flex items-start justify-between gap-2.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Perlu Cek / Tanpa NIP
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-1.5 leading-none">
                    <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-amber-600">
                      {formatNumberId(stats.perluCek)}
                    </span>
                    <span className="text-base font-bold text-slate-400">/</span>
                    <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-700">
                      {formatNumberId(stats.tanpaNip)}
                    </span>
                  </div>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-200/90 bg-amber-100/90 text-amber-700">
                  <FileWarning className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-amber-700">
                  {formatNumberId(stats.perluCek)} perlu cek
                </span>
                <span className="text-slate-400">&bull;</span>
                <span className="font-medium text-slate-600">
                  {formatNumberId(stats.tanpaNip)} belum ada NIP
                </span>
              </div>
            </div>
          </section>

          {/* Layout 2 Kolom: 9 Kolom Kiri (Tabel) + 3 Kolom Kanan (Panel Samping) */}
          <section
            ref={tableSectionRef}
            className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12"
          >
            {/* Kiri: Tabel Daftar Arsip Pegawai */}
            <div className="xl:col-span-9 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,41,74,0.04)]">
              {/* Bar Info Tabel */}
              <div className="flex flex-col gap-1.5 border-b border-slate-100 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-[15px] font-bold text-[#062147]">
                    Daftar Arsip Pegawai
                  </h2>
                  {isLoading && (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0EA5E9]" />
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {totalFiltered > 0 ? (
                    <>
                      Menampilkan{" "}
                      <span className="font-bold text-slate-900">
                        {formatNumberId(startRow)}&ndash;{formatNumberId(endRow)}
                      </span>{" "}
                      dari{" "}
                      <span className="font-bold text-slate-900">
                        {formatNumberId(totalFiltered)}
                      </span>{" "}
                      hasil
                      {debouncedQuery ? (
                        <>
                          {" "}
                          untuk{" "}
                          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0B4F8A]">
                            &ldquo;{debouncedQuery}&rdquo;
                          </span>
                        </>
                      ) : null}
                    </>
                  ) : isLoading ? (
                    "Memuat data arsip..."
                  ) : (
                    "Tidak ada data yang cocok"
                  )}
                </p>
              </div>

              {/* Pesan Error */}
              {errorMessage && (
                <div className="m-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Tabel Responsif */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left">
                  <thead>
                    <tr className="border-y border-slate-100 bg-[#F8FAFD] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="w-10 py-2.5 pl-4 pr-2">No</th>
                      <th className="px-2.5 py-2.5">Pegawai &amp; NIP</th>
                      <th className="whitespace-nowrap px-2.5 py-2.5">No. Bendel</th>
                      <th className="whitespace-nowrap px-2.5 py-2.5">Kategori</th>
                      <th className="whitespace-nowrap px-2.5 py-2.5">Status Data</th>
                      <th className="whitespace-nowrap py-2.5 pl-2.5 pr-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {isLoading && items.length === 0 ? (
                      Array.from({ length: PAGE_LIMIT }).map((_, idx) => (
                        <tr key={idx} className="animate-pulse">
                          <td className="py-2.5 pl-4 pr-2">
                            <div className="h-4 w-5 rounded bg-slate-200" />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-full bg-slate-200" />
                              <div className="space-y-1.5">
                                <div className="h-3.5 w-40 rounded bg-slate-200" />
                                <div className="h-3 w-28 rounded bg-slate-100" />
                              </div>
                            </div>
                          </td>
                          <td className="px-2.5 py-2.5">
                            <div className="h-6 w-24 rounded-md bg-slate-200" />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <div className="h-5 w-12 rounded-full bg-slate-200" />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <div className="h-5 w-22 rounded-full bg-slate-200" />
                          </td>
                          <td className="py-2.5 pl-2.5 pr-4 text-right">
                            <div className="ml-auto h-7 w-24 rounded-lg bg-slate-200" />
                          </td>
                        </tr>
                      ))
                    ) : items.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Search className="h-6 w-6" />
                          </div>
                          <p className="mt-3 text-sm font-semibold text-slate-800">
                            Arsip pegawai tidak ditemukan
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Coba periksa ejaan nama, ketik sebagian NIP, atau
                            masukkan nomor bendel (misal: 2880).
                          </p>
                          {hasActiveFilter && (
                            <button
                              type="button"
                              onClick={handleResetAll}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Tampilkan Semua Arsip
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      items.map((record, idx) => {
                        const rowNumber = (page - 1) * PAGE_LIMIT + idx + 1;
                        return (
                          <tr
                            key={record.id}
                            className="group transition hover:bg-sky-50/50"
                          >
                            <td className="py-2 pl-4 pr-2 font-mono text-xs text-slate-500">
                              {rowNumber}
                            </td>
                            <td className="px-2.5 py-2">
                              <div className="flex items-center gap-2.5">
                                <PegawaiAvatar
                                  nama={record.nama}
                                  nip={record.nip}
                                  seed={record.noBendel}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-bold leading-snug text-slate-900">
                                    {record.nama || "(Tanpa Nama)"}
                                  </p>
                                  <div className="flex items-center gap-1.5">
                                    {record.nip ? (
                                      <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                        NIP. {record.nip}
                                      </span>
                                    ) : (
                                      <span className="text-[11px] italic text-slate-400">
                                        Belum ada NIP
                                      </span>
                                    )}
                                    {record.duplikatNip && (
                                      <span
                                        title={record.catatan}
                                        className="inline-flex items-center whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800"
                                      >
                                        Duplikat
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-2">
                              <span className="inline-flex items-center whitespace-nowrap rounded-lg border border-sky-200/90 bg-sky-50/90 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-tight text-[#0B4F8A]">
                                {formatBendelCode(record.noBendel)}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-2">
                              <KategoriBadge kategori={record.kategori} />
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-2">
                              <StatusDataBadge statusData={record.statusData} />
                            </td>
                            <td className="whitespace-nowrap py-2 pl-2.5 pr-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleOpenDetail(record)}
                                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#0D4C8A] hover:bg-[#0D4C8A] hover:text-white cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0" />
                                Lihat Detail
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-2 border-t border-slate-100 bg-[#F8FAFD] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-slate-600">
                  Halaman{" "}
                  <span className="font-bold text-slate-900">
                    {totalPages === 0 ? 0 : page}
                  </span>{" "}
                  dari{" "}
                  <span className="font-bold text-slate-900">
                    {formatNumberId(totalPages)}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={
                      page >= totalPages || totalPages === 0 || isLoading
                    }
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    Selanjutnya
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Kanan: Panel Samping (Terakhir Dibuka + Distribusi Arsip Donut) */}
            <aside className="xl:col-span-3 space-y-4">
              {/* Kartu Terakhir Dibuka */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_12px_rgba(15,41,74,0.04)]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#0B4F8A]" />
                    <h3 className="text-sm font-bold text-[#062147]">
                      Terakhir Dibuka
                    </h3>
                  </div>
                  {recentItems.length > 0 && (
                    <button
                      type="button"
                      onClick={clearRecentItems}
                      title="Bersihkan riwayat"
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Hapus
                    </button>
                  )}
                </div>

                {recentItems.length === 0 ? (
                  <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-100 bg-[#F8FAFD] p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#1D5BB8] ring-1 ring-blue-100">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-700">
                        Belum ada arsip dibuka
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        Klik &ldquo;Lihat Detail&rdquo; pada tabel untuk
                        menyimpan riwayat akses cepat.
                      </p>
                    </div>
                  </div>
                ) : (
                  <ul className="mt-2.5 space-y-1.5">
                    {recentItems.map((item) => (
                      <li key={item.noBendel}>
                        <button
                          type="button"
                          onClick={() => handleSelectRecent(item)}
                          className="w-full rounded-xl border border-slate-100 bg-[#F8FAFD] px-3 py-1.5 text-left transition hover:border-sky-200 hover:bg-sky-50/70 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#0B4F8A]">
                              {formatBendelCode(item.noBendel)}
                            </span>
                            <span
                              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                                item.kategori === "PNS"
                                  ? "bg-sky-100 text-[#0B4F8A]"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {item.kategori}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                            {item.nama}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Kartu Distribusi Arsip (Inline SVG Donut Chart) */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_12px_rgba(15,41,74,0.04)]">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <BarChart3 className="h-4 w-4 text-[#0B4F8A]" />
                  <h3 className="text-sm font-bold text-[#062147]">
                    Distribusi Arsip
                  </h3>
                </div>

                <div className="mt-3 flex flex-row items-center justify-between gap-2.5 sm:justify-around xl:justify-between">
                  <DistribusiDonutChart
                    total={stats.total}
                    pns={stats.pns}
                    pppk={stats.pppk}
                  />

                  <div className="flex-1 space-y-2.5 min-w-0">
                    {/* Legenda PNS */}
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />
                        <span>PNS</span>
                      </div>
                      <p className="pl-4 font-mono text-xs font-bold whitespace-nowrap text-slate-900">
                        {formatNumberId(stats.pns)}{" "}
                        <span className="font-sans text-[11px] font-medium text-slate-500">
                          ({formatPercentId(stats.pns, stats.total)})
                        </span>
                      </p>
                    </div>

                    {/* Legenda PPPK */}
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>PPPK</span>
                      </div>
                      <p className="pl-4 font-mono text-xs font-bold whitespace-nowrap text-slate-900">
                        {formatNumberId(stats.pppk)}{" "}
                        <span className="font-sans text-[11px] font-medium text-slate-500">
                          ({formatPercentId(stats.pppk, stats.total)})
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Info Sinkronisasi Terakhir */}
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-100 bg-[#F8FAFD] px-2.5 py-2 text-[11px] text-slate-500">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#0B4F8A]/70" />
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-600">
                      Sinkronisasi:{" "}
                    </span>
                    <span>
                      {isClient && updatedAt
                        ? formatUpdatedAtIndonesia(updatedAt)
                        : "-"}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </section>
        </main>
      </div>

      {/* Modal Detail Arsip */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062147]/65 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-sky-200/30 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal Maritim */}
            <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#062147] via-[#0A326B] to-[#0D3B7A] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-5 w-5 text-[#FACC15]" />
                <h2 id="modal-detail-title" className="text-base font-bold">
                  Detail Arsip Pegawai
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-blue-200 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Isi Modal */}
            <div className="space-y-5 p-5">
              {/* Profil Pegawai */}
              <div className="flex items-center gap-4">
                <PegawaiAvatar
                  nama={selectedRecord.nama}
                  nip={selectedRecord.nip}
                  seed={selectedRecord.noBendel}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold leading-snug text-[#062147]">
                    {selectedRecord.nama || "(Tanpa Nama)"}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {selectedRecord.nip ? (
                      <>
                        <span className="font-mono text-sm font-medium text-slate-600">
                          NIP: {selectedRecord.nip}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyNip(selectedRecord.nip)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                        >
                          {copiedNip ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Salin
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="text-sm italic text-slate-400">
                        Belum memiliki NIP
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Kotak Besar Nomor Bendel Fisik */}
              <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-[#F0F7FF] via-white to-[#E2EEFD] p-5 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F8A]">
                  Nomor Bendel Arsip Fisik
                </p>
                <p className="mt-1.5 font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-[#062147]">
                  #{selectedRecord.noBendel}
                </p>
                <p className="mt-2 inline-flex items-center rounded-full bg-gradient-to-r from-[#0A4A82] to-[#1D63B8] px-3.5 py-0.5 font-mono text-xs font-bold tracking-wider text-white shadow-xs">
                  {formatBendelCode(selectedRecord.noBendel)}
                </p>
              </div>

              {/* Kategori & Status Data */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFD] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Kategori Pegawai
                  </p>
                  <div className="mt-1.5">
                    <KategoriBadge kategori={selectedRecord.kategori} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFD] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Status Data NIP
                  </p>
                  <div className="mt-1.5">
                    <StatusDataBadge statusData={selectedRecord.statusData} />
                  </div>
                </div>
              </div>

              {/* Kotak Peringatan Kuning jika ada catatan verifikasi */}
              {selectedRecord.catatan && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-900">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-amber-950">
                      Catatan Verifikasi Data
                    </p>
                    <p className="mt-0.5">{selectedRecord.catatan}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-[#F8FAFD] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-xl bg-gradient-to-r from-[#062147] to-[#0D3B7A] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
