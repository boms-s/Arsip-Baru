"use client";

import { useMemo, useState } from "react";
import { PageHeading, Panel } from "@/components/dashboard-ui";
import RecordCombobox from "@/components/record-combobox";
import {
  categoryLabel,
  formatBendel,
  type ArchiveItem,
} from "@/components/arsip-types";
import { compareBendelAscending } from "@/lib/bendel";

export default function LabelView({
  records,
  initialRecord,
  onNotify,
}: {
  records: ArchiveItem[];
  initialRecord: ArchiveItem | null;
  onNotify: (message: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(
    initialRecord ? String(initialRecord.noBendel) : "",
  );
  const sortedRecords = useMemo(
    () => [...records].sort(compareBendelAscending),
    [records],
  );
  const selected = useMemo(
    () =>
      selectedId
        ? sortedRecords.find(
            (record) => String(record.noBendel) === selectedId,
          ) ?? null
        : null,
    [selectedId, sortedRecords],
  );

  function printLabel() {
    if (!selected) {
      onNotify("Belum ada data pegawai untuk dicetak.");
      return;
    }
    window.print();
  }

  return (
    <div className="animate-content-enter">
      <PageHeading
        eyebrow="DOKUMEN FISIK"
        title="Cetak Label SIK"
        description="Pilih pegawai untuk meninjau label sebelum dicetak."
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
        <Panel className="p-5">
          <label
            htmlFor="label-employee-search"
            className="block text-sm font-semibold text-slate-700"
          >
            Pilih pegawai
          </label>
          <RecordCombobox
            inputId="label-employee-search"
            records={sortedRecords}
            selected={selected}
            onSelect={(record) => setSelectedId(String(record.noBendel))}
          />
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Nomor bendel otomatis disesuaikan dengan data arsip pegawai.
          </p>
          <button
            type="button"
            onClick={printLabel}
            disabled={!selected}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8A24A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B48D36] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cetak Label SIK
          </button>
        </Panel>

        <Panel className="p-5 sm:p-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#A78332]">
                Print Preview
              </p>
              <h2 className="mt-1 font-bold text-[#0B2545]">
                Label SIK
              </h2>
            </div>
          </div>
          {selected ? (
            <article className="printable-label mx-auto max-w-xl rounded-2xl border-2 border-[#0B2545] bg-white p-5 sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b-2 border-[#C8A24A] pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#806321]">
                    Kementerian Kelautan dan Perikanan
                  </p>
                  <h3 className="mt-1 text-sm font-bold text-[#0B2545]">
                    Arsip Kepegawaian DJPT
                  </h3>
                </div>
                <span className="rounded-lg bg-[#0B2545] px-3 py-2 text-sm font-bold text-white">
                  ARSIP SIK
                </span>
              </div>
              <div className="py-5 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Arsip SIK Pegawai
                </p>
                <p className="mt-2 text-xl font-bold text-[#0B2545]">
                  {selected.nama || "Nama belum tersedia"}
                </p>
                <p className="mt-1 font-identity text-xs text-slate-600">
                  NIP {selected.nip || "-"}
                </p>
                <span className="mt-3 inline-flex rounded-full border border-[#E8D9B3] bg-[#FCF9F1] px-3 py-1 text-xs font-semibold text-[#806321]">
                  {categoryLabel(selected)}
                </span>
              </div>
              <div className="w-full rounded-xl border border-[#E8D9B3] bg-[#FCF9F1] p-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#806321]">
                  No. Bendel
                </p>
                <p className="mt-1 break-words font-mono text-xl font-bold text-[#0B2545] sm:text-2xl">
                  {formatBendel(selected.noBendel)}
                </p>
              </div>
            </article>
          ) : (
            <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
              {records.length === 0
                ? "Belum ada data arsip pegawai."
                : "Pilih pegawai untuk melihat pratinjau label."}
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
