export type ArsipExportParams = {
  kategori?: "all" | "pns" | "pppk" | "pppk_penuh" | "pppk_paruh";
  status?: "all" | "tanpa_nip" | "perlu_cek" | "bermasalah";
  q?: string;
};

export interface ArsipExportPreset {
  key: string;
  label: string;
  params: ArsipExportParams;
}

export const ARSIP_EXPORT_PRESETS: ArsipExportPreset[] = [
  { key: "pns", label: "PNS", params: { kategori: "pns" } },
  {
    key: "pppk-penuh",
    label: "PPPK Penuh Waktu",
    params: { kategori: "pppk_penuh" },
  },
  {
    key: "pppk-paruh",
    label: "PPPK Paruh Waktu",
    params: { kategori: "pppk_paruh" },
  },
  {
    key: "full-pppk",
    label: "Full PPPK",
    params: { kategori: "pppk" },
  },
  {
    key: "tanpa-nip",
    label: "Tanpa NIP",
    params: { status: "tanpa_nip" },
  },
  {
    key: "perlu-cek",
    label: "Perlu Cek",
    params: { status: "perlu_cek" },
  },
  {
    key: "semua-bermasalah",
    label: "Semua Bermasalah",
    params: { status: "bermasalah" },
  },
];

export async function triggerArsipExport(
  params: ArsipExportParams,
): Promise<string> {
  const query = new URLSearchParams();
  if (params.kategori) query.set("kategori", params.kategori);
  if (params.status) query.set("status", params.status);
  if (params.q?.trim()) query.set("q", params.q.trim());

  const response = await fetch(`/api/arsip/export?${query.toString()}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    const result = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(result.error || "Ekspor Excel gagal.");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition");
  const filenameMatch = disposition?.match(/filename="([^"]+)"/i);
  const filename = filenameMatch?.[1] ?? "arsip-djpt.xlsx";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return filename;
}
