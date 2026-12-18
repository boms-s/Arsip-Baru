import CFB from "cfb";

const BIFF = {
  BOUNDSHEET: 0x0085,
  FONT: 0x0031,
  LABEL: 0x0204,
  LABELSST: 0x00fd,
  PALETTE: 0x0092,
  XF: 0x00e0,
  EOF: 0x000a,
};

function uint16(buffer, offset) {
  return offset + 2 <= buffer.length ? buffer.readUInt16LE(offset) : null;
}

function uint32(buffer, offset) {
  return offset + 4 <= buffer.length ? buffer.readUInt32LE(offset) : null;
}

function normalizedSheetName(sheetName) {
  return sheetName.toLocaleLowerCase("id-ID").replace(/[^a-z0-9]/g, "");
}

function colorKey(sheetName, row, column) {
  return `${normalizedSheetName(sheetName)}|${row}|${column}`;
}

function parseRecords(buffer, start, end, callback) {
  let offset = start;
  while (offset + 4 <= end) {
    const id = uint16(buffer, offset);
    const length = uint16(buffer, offset + 2);
    if (id === null || length === null || offset + 4 + length > end) break;
    const payload = buffer.subarray(offset + 4, offset + 4 + length);
    callback(id, payload, offset);
    offset += 4 + length;
    if (id === BIFF.EOF) break;
  }
}

function readSheetName(payload) {
  if (payload.length < 8) return "";
  const length = payload[6];
  const flags = payload[7];
  const start = 8;
  const byteLength = length * ((flags & 1) === 1 ? 2 : 1);
  if (start + byteLength > payload.length) return "";
  return (flags & 1) === 1
    ? payload.subarray(start, start + byteLength).toString("utf16le")
    : payload.subarray(start, start + byteLength).toString("latin1");
}

function defaultColor(index) {
  if (index === 10) return "FF0000";
  if (index === 30) return "0066CC";
  const standard = {
    0: "000000",
    1: "FFFFFF",
    2: "FF0000",
    3: "00FF00",
    4: "0000FF",
    5: "FFFF00",
    6: "FF00FF",
    7: "00FFFF",
    8: "000000",
    9: "FFFFFF",
  };
  return standard[index] ?? "";
}

function rgbFromPalette(palette, index) {
  const rgb = palette.get(index);
  if (rgb) return rgb;
  return defaultColor(index);
}

/**
 * Read BIFF8 font colors for text cells, keyed by normalized sheet and zero-based cell coordinates.
 * @param {Uint8Array} input
 * @returns {Map<string, { colorIndex: number, rgb: string }>}
 */
export function parseXlsFontColors(input) {
  const container = CFB.read(input, { type: "buffer" });
  const stream =
    CFB.find(container, "Workbook") ?? CFB.find(container, "Book");
  if (!stream) throw new Error("Stream Workbook BIFF8 tidak ditemukan.");
  const buffer = Buffer.from(stream.content);
  const fontColors = [];
  const xfFonts = [];
  const palette = new Map();
  const sheets = [];
  let globalEnd = buffer.length;

  parseRecords(buffer, 0, buffer.length, (id, payload, offset) => {
    if (id === BIFF.FONT && payload.length >= 6) {
      if (fontColors.length === 4) fontColors.push(null);
      fontColors.push(uint16(payload, 4));
    } else if (id === BIFF.XF && payload.length >= 2) {
      xfFonts.push(uint16(payload, 0));
    } else if (id === BIFF.PALETTE && payload.length >= 2) {
      const count = uint16(payload, 0) ?? 0;
      for (let index = 0; index < count; index++) {
        const colorOffset = 2 + index * 4;
        if (colorOffset + 3 >= payload.length) break;
        const rgb = [payload[colorOffset], payload[colorOffset + 1], payload[colorOffset + 2]]
          .map((value) => value.toString(16).padStart(2, "0"))
          .join("")
          .toUpperCase();
        palette.set(index + 8, rgb);
      }
    } else if (id === BIFF.BOUNDSHEET && payload.length >= 8) {
      const sheetOffset = uint32(payload, 0);
      if (sheetOffset !== null) {
        sheets.push({
          offset: sheetOffset,
          type: payload[5],
          name: readSheetName(payload),
        });
      }
    } else if (id === BIFF.EOF) {
      globalEnd = offset + 4 + payload.length;
    }
  });

  const colors = new Map();
  const worksheetSheets = sheets
    .filter((sheet) => sheet.type === 0 && sheet.name)
    .sort((left, right) => left.offset - right.offset);

  for (let index = 0; index < worksheetSheets.length; index++) {
    const sheet = worksheetSheets[index];
    const nextOffset = worksheetSheets[index + 1]?.offset ?? buffer.length;
    const end = Math.max(sheet.offset, Math.min(nextOffset, buffer.length));
    if (sheet.offset < globalEnd || sheet.offset >= end) continue;

    parseRecords(buffer, sheet.offset, end, (id, payload) => {
      if (
        (id !== BIFF.LABELSST && id !== BIFF.LABEL) ||
        payload.length < 6
      ) {
        return;
      }
      const row = uint16(payload, 0);
      const column = uint16(payload, 2);
      const xfIndex = uint16(payload, 4);
      if (row === null || column === null || xfIndex === null) return;
      const fontIndex = xfFonts[xfIndex];
      if (fontIndex === undefined || fontIndex === null) return;
      const colorIndex = fontColors[fontIndex];
      if (colorIndex === undefined || colorIndex === null) return;
      colors.set(colorKey(sheet.name, row, column), {
        colorIndex,
        rgb: rgbFromPalette(palette, colorIndex),
      });
    });
  }

  return colors;
}

/**
 * @param {Map<string, { colorIndex: number, rgb: string }>} colors
 * @param {string} sheetName
 * @param {number} row
 * @param {number} column
 */
export function getXlsCellColor(colors, sheetName, row, column) {
  return colors.get(colorKey(sheetName, row, column));
}

/**
 * @param {{ colorIndex?: number, rgb?: string } | null | undefined} color
 * @returns {"PARUH_WAKTU" | "PENUH_WAKTU" | null}
 */
export function classifyPppkFontColor(color) {
  if (!color) return null;
  if (color.colorIndex === 10) return "PARUH_WAKTU";
  if (color.colorIndex === 30) return "PENUH_WAKTU";
  const rgb = String(color.rgb ?? "")
    .toUpperCase()
    .replace(/^#/, "")
    .slice(-6);
  if (!/^[0-9A-F]{6}$/.test(rgb)) return null;
  const red = Number.parseInt(rgb.slice(0, 2), 16);
  const green = Number.parseInt(rgb.slice(2, 4), 16);
  const blue = Number.parseInt(rgb.slice(4, 6), 16);
  if (red >= 180 && green <= 80 && blue <= 80) return "PARUH_WAKTU";
  if (blue >= 150 && red <= 80) return "PENUH_WAKTU";
  return null;
}
