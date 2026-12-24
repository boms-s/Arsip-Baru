import type { ArchiveItem } from "@/components/arsip-types";
import QRCode from "qrcode";

export type LabelCategory = "PNS" | "PPPK_PENUH_WAKTU" | "PPPK_PARUH_WAKTU";
export type QrContentMode = "bendel" | "url" | "offline";
export type LabelPresetId =
  | "sticker-2x5"
  | "sticker-2x6"
  | "sticker-3x6";

export interface LabelTheme {
  category: LabelCategory;
  badgeLabel: string;
  nipLabel: "NIP" | "NI PPPK";
  header: string;
  accent: string;
  badge: string;
  badgeStart: string;
  badgeEnd: string;
  badgeText: string;
  badgeBorder: string;
}

export interface LabelPreset {
  id: LabelPresetId;
  label: string;
  columns: number;
  rows: number;
  sheetWidth: string;
  sheetHeight: string;
  labelWidth: string;
  labelHeight: string;
  gapX: string;
  gapY: string;
  padTop: string;
  padLeft: string;
}

export const LABEL_PRESETS: Record<LabelPresetId, LabelPreset> = {
  "sticker-2x5": {
    id: "sticker-2x5",
    label: "2 × 5 (10 label)",
    columns: 2,
    rows: 5,
    sheetWidth: "210mm",
    sheetHeight: "297mm",
    labelWidth: "96mm",
    labelHeight: "48mm",
    gapX: "5mm",
    gapY: "6mm",
    padTop: "20.5mm",
    padLeft: "7mm",
  },
  "sticker-2x6": {
    id: "sticker-2x6",
    label: "2 × 6 (12 label)",
    columns: 2,
    rows: 6,
    sheetWidth: "210mm",
    sheetHeight: "297mm",
    labelWidth: "90mm",
    labelHeight: "45mm",
    gapX: "4mm",
    gapY: "3.5mm",
    padTop: "8.5mm",
    padLeft: "12mm",
  },
  "sticker-3x6": {
    id: "sticker-3x6",
    label: "3 × 6 (18 label)",
    columns: 3,
    rows: 6,
    sheetWidth: "210mm",
    sheetHeight: "297mm",
    labelWidth: "63mm",
    labelHeight: "42mm",
    gapX: "4mm",
    gapY: "7mm",
    padTop: "8.5mm",
    padLeft: "7mm",
  },
};

export function getLabelCategory(record: ArchiveItem): LabelCategory {
  if (record.kategori !== "PPPK") return "PNS";
  return record.pppkType === "PARUH_WAKTU"
    ? "PPPK_PARUH_WAKTU"
    : "PPPK_PENUH_WAKTU";
}

export function getLabelTheme(category: LabelCategory): LabelTheme {
  if (category === "PPPK_PENUH_WAKTU") {
    return {
      category,
      badgeLabel: "PPPK PENUH WAKTU",
      nipLabel: "NI PPPK",
      header: "#0B2545",
      accent: "#C8A24A",
      badge: "linear-gradient(90deg,#111827,#374151)",
      badgeStart: "#171717",
      badgeEnd: "#3A3A3A",
      badgeText: "#FFFFFF",
      badgeBorder: "#C8A24A",
    };
  }
  if (category === "PPPK_PARUH_WAKTU") {
    return {
      category,
      badgeLabel: "PPPK PARUH WAKTU",
      nipLabel: "NI PPPK",
      header: "#0B2545",
      accent: "#C8A24A",
      badge: "linear-gradient(90deg,#7F1D1D,#B91C1C)",
      badgeStart: "#7D0912",
      badgeEnd: "#CA1A26",
      badgeText: "#FFFFFF",
      badgeBorder: "#C8A24A",
    };
  }
  return {
    category,
    badgeLabel: "PNS",
    nipLabel: "NIP",
    header: "#0B2545",
    accent: "#C8A24A",
    badge: "linear-gradient(90deg,#1D4ED8,#2563EB)",
    badgeStart: "#0A4396",
    badgeEnd: "#1B74D4",
    badgeText: "#FFFFFF",
    badgeBorder: "#93C5FD",
  };
}

export function buildLabelQrPath(value: string): string {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const quietZone = 4;
  const scale = 132 / (size + quietZone * 2);
  let path = "";
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        const x = (col + quietZone) * scale;
        const y = (row + quietZone) * scale;
        path += `M${x} ${y}h${scale}v${scale}h-${scale}Z`;
      }

    }
  }
  return path;
}

export function buildLabelQrValue(
  mode: QrContentMode,
  record: ArchiveItem,
  origin: string,
): string {
  const bendel = `BENDEL-${String(record.noBendel).padStart(4, "0")}`;
  if (mode === "url") {
    const path = `/?view=detail&no_bendel=${record.noBendel}`;
    return origin ? `${origin}${path}` : path;
  }
  if (mode === "offline") {
    const theme = getLabelTheme(getLabelCategory(record));
    return `${record.nama || "-"} | ${record.nip || "-"} | ${theme.badgeLabel} | ${bendel}`;
  }
  return bendel;
}
