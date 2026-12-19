"use client";

import { FileSpreadsheet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/badge";

export interface ExportHistoryEntry {
  id: string;
  fileName: string;
  downloadedAt: string;
  sizeLabel: string;
  status: "Selesai";
}

export function ExportHistoryTable({
  entries,
}: {
  entries: ExportHistoryEntry[];
}) {
  return (
    <Card className="overflow-hidden">
      <div className="px-6 py-5 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0B2447]">
          Riwayat Unduhan Terakhir
        </h2>
      </div>

      {entries.length === 0 ? (
        <div className="border-t border-[#E5EAF2] px-6 py-11 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5F7FB] text-[#6B7A90]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#0B2447]">
            Belum ada riwayat unduhan
          </p>
          <p className="mt-1 text-xs text-[#6B7A90]">
            File Excel yang Anda unduh akan muncul di daftar ini.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-y border-[#E5EAF2] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-[0.06em] text-[#6B7A90]">
                <th className="py-3.5 pl-6 pr-4 sm:pl-8">NAMA FILE</th>
                <th className="px-4 py-3.5">TANGGAL</th>
                <th className="px-4 py-3.5">UKURAN</th>
                <th className="py-3.5 pl-4 pr-6 text-right sm:pr-8">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF2]">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className="h-[64px] transition duration-150 hover:bg-[#F8FAFC]"
                >
                  <td className="py-3.5 pl-6 pr-4 font-medium text-[#0B2447] sm:pl-8">
                    {entry.fileName}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7A90]">
                    {entry.downloadedAt}
                  </td>
                  <td className="px-4 py-3.5 text-sm font-medium text-[#6B7A90]">
                    {entry.sizeLabel}
                  </td>
                  <td className="py-3.5 pl-4 pr-6 text-right sm:pr-8">
                    <StatusPill label={entry.status} tone="success" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
