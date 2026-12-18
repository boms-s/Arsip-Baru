"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Pencil, Search, Trash2, Wrench } from "lucide-react";
import { PageHeading, Panel } from "@/components/dashboard-ui";
import { formatBendel, type ArchiveItem } from "@/components/arsip-types";

export default function AdminDataView({
  records,
  onChanged,
  onNotify,
}: {
  records: ArchiveItem[];
  onChanged: () => void;
  onNotify: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const selected = records.find((item) => item.id === selectedId) ?? null;
  const needsReview = useMemo(
    () =>
      records.filter(
        (item) =>
          item.statusData !== "lengkap" ||
          !item.noBendel ||
          item.duplikatNip,
      ),
    [records],
  );
  const filtered = (showAll ? records : needsReview).filter((item) =>
    `${item.nama} ${item.nip} ${item.noBendel}`
      .toLocaleLowerCase("id-ID")
      .includes(query.trim().toLocaleLowerCase("id-ID")),
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/arsip/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: form.get("nama"),
          nip: form.get("nip"),
          bendel: form.get("bendel"),
          kategori: form.get("kategori"),
          rak: form.get("rak"),
          kotak: form.get("kotak"),
          catatan: form.get("catatan"),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Perbaikan data gagal.");
      onNotify("Perbaikan data berhasil disimpan.");
      setSelectedId(null);
      onChanged();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Perbaikan data gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: ArchiveItem) {
    if (!window.confirm(`Hapus arsip ${item.nama} (${formatBendel(item.noBendel)})?`)) return;
    try {
      const response = await fetch(`/api/arsip/${item.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Penghapusan gagal.");
      onNotify("Data arsip berhasil dihapus.");
      if (selectedId === item.id) setSelectedId(null);
      onChanged();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Penghapusan gagal.");
    }
  }

  return (
    <div className="animate-content-enter space-y-5">
      <PageHeading
        eyebrow="AKSES ADMIN UTAMA"
        title="Perbaikan Data Arsip"
        description="Tinjau data bermasalah, perbaiki nomor dokumen, atau hapus arsip yang tidak sesuai."
      />
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p className="text-sm">
          {needsReview.length} data memerlukan pemeriksaan, termasuk NIP yang
          belum tersedia atau perlu diverifikasi.
        </p>
      </div>
      <Panel className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-bold text-[#0B2545]">
              {showAll ? "Semua data arsip" : "Data yang perlu diperiksa"}
            </h2>
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="text-xs font-semibold text-[#806321] hover:underline"
            >
              {showAll ? "Tampilkan bermasalah" : `Tampilkan semua (${records.length})`}
            </button>
          </div>
          <label className="relative block sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, NIP, atau bendel"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 text-sm outline-none focus:border-[#C8A24A]"
            />
          </label>
        </div>
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Tidak ada data yang cocok.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                <div className="min-w-[220px] flex-1">
                  <p className="font-semibold text-[#0F172A]">{item.nama}</p>
                  <p className="mt-1 text-xs text-[#475569]">
                    NIP <span className="font-identity">{item.nip || "Belum tersedia"}</span>
                    {" · "}
                    <span className="font-identity">{formatBendel(item.noBendel)}</span>
                  </p>
                  <p className="mt-1 text-xs font-medium text-amber-700">{item.catatan || item.statusData}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Perbaiki
                </button>
                <button
                  type="button"
                  onClick={() => void remove(item)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {selected && (
        <Panel className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2 text-[#0B2545]">
            <Wrench className="h-5 w-5 text-[#C8A24A]" />
            <h2 className="font-bold">Perbaiki {selected.nama}</h2>
          </div>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama Pegawai" name="nama" defaultValue={selected.nama} required />
            <Field label="NIP" name="nip" defaultValue={selected.nip} />
            <Field label="No. Bendel" name="bendel" defaultValue={String(selected.noBendel)} required />
            <label className="text-sm font-semibold text-slate-700">
              Kategori
              <select name="kategori" defaultValue={selected.kategori === "PNS" ? "PNS" : selected.kategori === "PPPK" ? selected.pppkType === "PARUH_WAKTU" ? "PPPK_PARUH" : "PPPK_PENUH" : "LAINNYA"} className={fieldClass}>
                <option value="PNS">PNS</option>
                <option value="PPPK_PENUH">PPPK Penuh Waktu</option>
                <option value="PPPK_PARUH">PPPK Paruh Waktu</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </label>
            <Field label="No. Rak" name="rak" defaultValue={selected.rackLabel} />
            <Field label="No. Kotak" name="kotak" defaultValue={selected.boxLabel} />
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
              Catatan
              <textarea name="catatan" defaultValue={selected.catatan} rows={2} className={`${fieldClass} h-auto py-3`} />
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-slate-600">Batal</button>
              <button disabled={busy} className="rounded-lg bg-[#0B2545] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {busy ? "Menyimpan..." : "Simpan perbaikan"}
              </button>
            </div>
          </form>
        </Panel>
      )}
    </div>
  );
}

function Field({
  label,
  name,
  defaultValue,
  required = false,
}: {
  label: string;
  name: string;
  defaultValue: string;
  required?: boolean;
}) {
  return (
    <label className="text-sm font-semibold text-slate-700">
      {label}
      <input name={name} defaultValue={defaultValue} required={required} className={fieldClass} />
    </label>
  );
}

const fieldClass =
  "mt-1.5 h-11 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#0F172A] outline-none focus:border-[#C8A24A]";
