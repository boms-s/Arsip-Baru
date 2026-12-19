"use client";

import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import RecordCombobox from "@/components/label/record-combobox";
import { LabelSIK } from "@/components/label/label-sik";
import type { ArchiveItem, RecordSearch } from "@/components/arsip-types";
import { compareBendelAscending } from "@/lib/bendel";

export default function LabelView({
  records,
  initialRecord,
  onSearchRecords,
  onNotify,
}: {
  records: ArchiveItem[];
  initialRecord: ArchiveItem | null;
  onSearchRecords: RecordSearch;
  onNotify: (message: string) => void;
}) {
  const [selected, setSelected] = useState<ArchiveItem | null>(
    initialRecord ?? records[0] ?? null,
  );
  const sortedRecords = useMemo(
    () => [...records].sort(compareBendelAscending),
    [records],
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
      <PageHeader
        eyebrow="DOKUMEN FISIK"
        title="Cetak Label SIK"
        subtitle="Pilih pegawai untuk meninjau label sebelum dicetak."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Card className="p-6 sm:p-7 lg:col-span-5">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B2447]">
            PILIH PEGAWAI
          </h2>

          <label
            htmlFor="label-employee-search"
            className="mt-4 block text-sm font-medium text-[#6B7A90]"
          >
            Pilih pegawai
          </label>
          <RecordCombobox
            inputId="label-employee-search"
            records={sortedRecords}
            selected={selected}
            onSelect={setSelected}
            onSearch={onSearchRecords}
          />
          <p className="mt-2.5 text-xs leading-relaxed text-[#6B7A90]">
            Nomor bendel otomatis disesuaikan dengan data arsip pegawai.
          </p>

          <Button
            variant="primary"
            size="lg"
            onClick={printLabel}
            disabled={!selected}
            className="mt-6 w-full"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Label SIK</span>
          </Button>
        </Card>

        <Card className="p-6 sm:p-7 lg:col-span-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6B7A90]">
              PRINT PREVIEW
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#0B2447]">Label SIK</h2>
          </div>

          <div className="mt-5 rounded-2xl border border-[#E5EAF2] bg-[#FAFBFD] px-4 py-8 sm:px-8 sm:py-10">
            {selected ? (
              <div className="flex flex-col items-center">
                <LabelSIK record={selected} />
                <p className="mt-5 text-center text-xs font-medium text-[#6B7A90]">
                  Ukuran Standar Label SIK (100mm x 70mm)
                </p>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-[#6B7A90]">
                  {records.length === 0
                    ? "Belum ada data arsip pegawai."
                    : "Pilih pegawai untuk melihat pratinjau label."}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
