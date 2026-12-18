export interface XlsCellColor {
  colorIndex: number;
  rgb: string;
}

export type XlsCellColorMap = Map<string, XlsCellColor>;

export function parseXlsFontColors(input: Uint8Array): XlsCellColorMap;
export function getXlsCellColor(
  colors: XlsCellColorMap,
  sheetName: string,
  row: number,
  column: number,
): XlsCellColor | undefined;
export function classifyPppkFontColor(
  color: { colorIndex?: number; rgb?: string } | null | undefined,
): "PARUH_WAKTU" | "PENUH_WAKTU" | null;
