export type BundleSheetSize = "A4" | "F4";

export interface BundlePreset {
  id: "BUNDEL_PNS" | "BUNDEL_PPPK";
  label: string;
  frontWidthMm: number;
  frontHeightMm: number;
  spineWidthMm: number;
  spineHeightMm: number;
  gapMm: number;
  bleedMm: number;
  foldGutterMm: number;
  spineAccentWidthMm: number;
  sheetSize: BundleSheetSize;
  lineColor: string;
}

export const BUNDEL_PNS: BundlePreset = {
  id: "BUNDEL_PNS",
  label: "Bundel PNS",
  frontWidthMm: 100,
  frontHeightMm: 70,
  spineWidthMm: 50,
  spineHeightMm: 70,
  gapMm: 0,
  bleedMm: 0,
  foldGutterMm: 3,
  spineAccentWidthMm: 2,
  sheetSize: "A4",
  lineColor: "#DC2626",
};

export const BUNDEL_PPPK: BundlePreset = {
  id: "BUNDEL_PPPK",
  label: "Bundel PPPK",
  frontWidthMm: 105,
  frontHeightMm: 70,
  spineWidthMm: 45,
  spineHeightMm: 70,
  gapMm: 0,
  bleedMm: 0,
  foldGutterMm: 4,
  spineAccentWidthMm: 2,
  sheetSize: "F4",
  lineColor: "#E0A922",
};

export const BUNDLE_PRESETS: Record<
  BundlePreset["id"],
  BundlePreset
> = {
  BUNDEL_PNS,
  BUNDEL_PPPK,
};
