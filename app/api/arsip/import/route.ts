import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { saveBackupFile, saveImportBatch } from "@/lib/backups";
import { applySmartDiff, parseExcelArchive } from "@/lib/arsip-import";
import { updateArsipData } from "@/lib/arsip";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const user = getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (error) {
    console.error("Gagal membaca FormData impor Excel.", error);
    return NextResponse.json({ error: "Upload file tidak dapat dibaca. Coba pilih file Excel kembali." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File) || !/\.(xlsx|xls)$/i.test(file.name)) {
    return NextResponse.json({ error: "Pilih file Excel dengan format .xlsx atau .xls." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Ukuran file harus lebih dari 0 dan maksimal 25 MB." }, { status: 400 });
  }

  let batch;
  let content: Buffer;
  try {
    content = Buffer.from(await file.arrayBuffer());
    batch = saveBackupFile(file.name, content, user.username);
    await saveImportBatch(batch);
  } catch (error) {
    console.error("Gagal menyimpan salinan impor Excel.", error);
    return NextResponse.json({ error: "Gagal menyimpan salinan file impor." }, { status: 500 });
  }

  try {
    const parsed = await parseExcelArchive(content, file.name);
    if (parsed.records.length === 0) {
      throw new Error("Tidak ada baris arsip valid pada file Excel.");
    }

    const diff = await updateArsipData((existing) => {
      const result = applySmartDiff(existing, parsed.records);
      return { records: result.records, result };
    });
    batch = {
      ...batch,
      added: diff.added,
      identical: diff.identical,
      conflicts: diff.conflicts,
      invalid: parsed.invalid,
      status: "completed" as const,
    };
    await saveImportBatch(batch);
    await writeAuditEntry(
      user.username,
      "import_excel",
      `${file.name}: ${diff.added} baru, ${diff.identical} identik, ${diff.conflicts} konflik`,
    );
    return NextResponse.json({
      batch,
      added: diff.added,
      identical: diff.identical,
      conflicts: diff.conflicts,
      invalid: parsed.invalid,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memproses file Excel.";
    batch = { ...batch, status: "failed" as const, error: message };
    await saveImportBatch(batch);
    await writeAuditEntry(user.username, "import_failed", `${file.name}: ${message}`);
    return NextResponse.json({ error: message, backupId: batch.id }, { status: 400 });
  }
}
