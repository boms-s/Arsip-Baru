import {
  Activity,
  Download,
  KeyRound,
  LayoutGrid,
  Printer,
  ShieldCheck,
  User,
} from "lucide-react";
import type { NavItem } from "@/components/layout/sidebar";

export const APP_NAVIGATION_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Beranda / Dashboard",
    icon: LayoutGrid,
    section: "main",
  },
  {
    id: "detail",
    label: "Detail Pegawai & Locator",
    icon: User,
    section: "main",
  },
  {
    id: "labels",
    label: "Cetak Label SIK",
    icon: Printer,
    section: "main",
  },
  {
    id: "export",
    label: "Ekspor Data (.xlsx)",
    icon: Download,
    section: "main",
  },
  {
    id: "adminData",
    label: "Perbaikan Data",
    icon: ShieldCheck,
    section: "admin",
  },
  {
    id: "accounts",
    label: "Kelola Akun",
    icon: KeyRound,
    section: "admin",
  },
  {
    id: "audit",
    label: "Audit & Backup Excel",
    icon: Activity,
    section: "admin",
  },
];

export function getVisibleNavigation(role?: "ADMIN_UTAMA" | "USER"): NavItem[] {
  return APP_NAVIGATION_ITEMS.filter(
    (item) => item.section !== "admin" || role === "ADMIN_UTAMA",
  );
}
