import {
  classifyPppkFontColor as classifyColor,
  getXlsCellColor as getCellColor,
  parseXlsFontColors as parseFontColors,
} from "./xlsColorParserCore.mjs";
import type { XlsCellColor, XlsCellColorMap } from "./xlsColorParserCore.mjs";

export type { XlsCellColor, XlsCellColorMap };
export const classifyPppkFontColor = classifyColor;
export const parseXlsFontColors = parseFontColors;
export const getXlsCellColor = getCellColor;
