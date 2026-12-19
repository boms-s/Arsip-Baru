"use client";

import { useEffect, useState } from "react";
import { Activity, Clock3, Download, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

interface AuditEntry {
  id: string;
  at: string;
  username: string;
  action: string;
  detail: string;
}

interface ImportBatch {
  id: string;
  fileName: string;
  originalName: string;
  importedAt: string;
  importedBy: string;
  added: number;
  identical: number;
  conflicts: number;
  invalid: number;
  status: string;
  error?: string;
}

export default function AuditView({ onNotify }: { onNotify: (message: string) => void }) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/audit", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as {
          entries?: AuditEntry[];
          batches?: ImportBatch[];
          error?: string;
        };
        if (!response.ok) throw new Error(result.error || "Gagal memuat audit.");
        if (active) {
          setEntries(result.entries ?? []);
          setBatches(result.batches ?? []);
        }
      })
      .catch((error: unknown) => {
        if (active) onNotify(error instanceof Error ? error.message : "Gagal memuat audit.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onNotify]);

  return (
    <div className="animate-content-enter space-y-5">
      <PageHeader
        eyebrow="AKSES ADMIN UTAMA"
        title="Audit & Backup Excel"
        subtitle="Pantau aktivitas pengguna dan unduh ulang salinan file Excel yang pernah diimpor."
      />
      <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A24A]" />
        <p className="text-sm leading-6 text-[#475569]">
          Log aktivitas dan metadata impor disimpan pada penyimpanan lokal server.
          Backup dapat diunduh kembali oleh ADMIN_UTAMA.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#0B2545]">Riwayat backup impor</h2>
            <p className="mt-1 text-xs text-[#475569]">{batches.length} file tercatat</p>
          </div>
          <FileSpreadsheet className="h-5 w-5 text-[#C8A24A]" />
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Memuat riwayat...</p>
        ) : batches.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Belum ada file Excel yang diimpor.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {batches.map((batch) => (
              <div key={batch.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-[220px] flex-1">
                  <p className="truncate text-sm font-semibold text-[#0F172A]">{batch.originalName}</p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {formatDate(batch.importedAt)} · oleh {batch.importedBy}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {batch.status === "completed"
                      ? `${batch.added} baru · ${batch.identical} identik dilewati · ${batch.conflicts} konflik${batch.invalid ? ` · ${batch.invalid} baris tidak valid` : ""}`
                      : batch.error || "Impor gagal"}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${batch.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                  {batch.status === "completed" ? "Selesai" : "Gagal"}
                </span>
                <a
                  href={`/api/admin/backups/${encodeURIComponent(batch.fileName)}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB]"
                >
                  <Download className="h-3.5 w-3.5" /> Unduh backup
                </a>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#0B2545]">Audit log</h2>
            <p className="mt-1 text-xs text-[#475569]">{entries.length} aktivitas terbaru</p>
          </div>
          <Activity className="h-5 w-5 text-[#C8A24A]" />
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Memuat audit...</p>
        ) : entries.length === 0 ? (
          <div className="flex min-h-44 flex-col items-center justify-center px-5 py-8 text-center">
            <Clock3 className="h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">Belum ada aktivitas tercatat</p>
          </div>
        ) : (
          <div className="max-h-[34rem] divide-y divide-[#E2E8F0] overflow-auto">
            {entries.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-start gap-3 px-5 py-3.5">
                <div className="min-w-[180px] flex-1">
                  <p className="text-sm font-semibold text-[#0F172A]">{entry.action.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-xs text-[#475569]">{entry.detail}</p>
                </div>
                <p className="text-xs text-[#475569]">{entry.username} · {formatDate(entry.at)}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
