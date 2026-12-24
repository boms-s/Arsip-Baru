import type { CSSProperties } from "react";
import { LabelSIK } from "@/components/label/label-sik";
import type { ArchiveItem } from "@/components/arsip-types";
import type {
  LabelPreset,
  QrContentMode,
} from "@/lib/label-sik";

export interface LabelCalibration {
  gapX: number;
  gapY: number;
  padTop: number;
  padLeft: number;
}

type SheetStyle = CSSProperties & {
  "--sheet-w": string;
  "--sheet-h": string;
  "--label-w": string;
  "--label-h": string;
  "--gap-x": string;
  "--gap-y": string;
  "--pad-top": string;
  "--pad-left": string;
  "--columns": number;
  "--rows": number;
};

const MILLIMETERS_TO_PX = 96 / 25.4;

function millimetersToPixels(value: string): number {
  return Number.parseFloat(value) * MILLIMETERS_TO_PX;
}

export function LabelPrintSheet({
  preset,
  slots,
  qrMode,
  origin,
  calibration,
  showCutLines,
  activeSlot,
  onRemove,
  onSelectSlot,
  scale,
}: {
  preset: LabelPreset;
  slots: Array<ArchiveItem | null>;
  qrMode: QrContentMode;
  origin: string;
  calibration: LabelCalibration;
  showCutLines: boolean;
  activeSlot: number;
  onRemove: (slot: number) => void;
  onSelectSlot: (slot: number) => void;
  scale: number;
}) {
  const sheetWidthPx = millimetersToPixels(preset.sheetWidth);
  const sheetHeightPx = millimetersToPixels(preset.sheetHeight);
  const sheetWidthMm = Number.parseFloat(preset.sheetWidth);
  const sheetHeightMm = Number.parseFloat(preset.sheetHeight);
  const usableWidth = Math.max(
    0,
    sheetWidthMm -
      calibration.padLeft * 2 -
      calibration.gapX * (preset.columns - 1),
  );
  const labelWidth = usableWidth / preset.columns;
  const usableHeight = Math.max(
    0,
    sheetHeightMm -
      calibration.padTop * 2 -
      calibration.gapY * (preset.rows - 1),
  );
  const labelHeight = Math.min(
    usableHeight / preset.rows,
    labelWidth / 2,
  );
  const style: SheetStyle = {
    "--sheet-w": preset.sheetWidth,
    "--sheet-h": preset.sheetHeight,
    "--label-w": `${labelWidth}mm`,
    "--label-h": `${labelHeight}mm`,
    "--gap-x": `${calibration.gapX}mm`,
    "--gap-y": `${calibration.gapY}mm`,
    "--pad-top": `${calibration.padTop}mm`,
    "--pad-left": `${calibration.padLeft}mm`,
    "--columns": preset.columns,
    "--rows": preset.rows,
  };

  return (
    <div
      className="label-preview-stage relative mx-auto shrink-0"
      style={{
        ...style,
        width: `${sheetWidthPx * scale}px`,
        height: `${sheetHeightPx * scale}px`,
      }}
    >
      <div
        className="label-preview-scale absolute top-0 left-0 origin-top-left box-border"
        style={{
          width: `${sheetWidthMm}mm`,
          height: `${sheetHeightMm}mm`,
          transform: `scale(${scale})`,
        }}
      >
        <section
          aria-label={`Lembar ${preset.label}`}
          className={`label-print-sheet ${showCutLines ? "show-cut-lines" : ""}`}
          style={style}
        >
          {slots.map((record, index) => (
            <div
              key={
                record
                  ? `slot-${index}-${record.id}-${record.noBendel}`
                  : `empty-${index}`
              }
              className={`label-print-slot box-border h-full w-full overflow-hidden ${
                activeSlot === index ? "is-active-slot" : ""
              }`}
              onClick={() => onSelectSlot(index)}
            >
              {record ? (
                <>
                  <LabelSIK
                    record={record}
                    mode="print"
                    qrMode={qrMode}
                    origin={origin}
                    previewScale={labelWidth / 150}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus label dari slot ${index + 1}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRemove(index);
                    }}
                    className="label-slot-remove"
                  >
                    ×
                  </button>
                </>
              ) : (
                <span className="label-empty-text">
                  Slot {index + 1} (Kosong — klik untuk isi di sini)
                </span>
              )}
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
