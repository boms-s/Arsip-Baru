import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import {
  getArsipRecords,
  insertArsipRecordsChunk,
} from "@/lib/arsip";
import {
  saveBackupFile,
  saveImportBatch,
  type ImportBatch,
} from "@/lib/backups";
import { applySmartDiff, parseExcelArchive } from "@/lib/arsip-import";
import { SupabaseOperationError } from "@/lib/supabase";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const INSERT_CHUNK_SIZE = 500;

export async function POST(request: NextRequest) {
  let user: Awaited<ReturnType<typeof getRequestUser>>;
  try {
    user = await getRequestUser(request);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memvalidasi sesi Supabase.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (error) {
    console.error("Gagal membaca FormData impor Excel.", error);
    return NextResponse.json(
      { error: "Upload file tidak dapat dibaca. Coba pilih file Excel kembali." },
      { status: 400 },
    );
  }
  const file = formData.get("file");
  if (!(file instanceof File) || !/\.(xlsx|xls)$/i.test(file.name)) {
    return NextResponse.json(
      { error: "Pilih file Excel dengan format .xlsx atau .xls." },
      { status: 400 },
    );
  }
  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Ukuran file harus lebih dari 0 dan maksimal 25 MB." },
      { status: 400 },
    );
  }

  let batch: ImportBatch;
  try {
    const content = Buffer.from(await file.arrayBuffer());
    batch = saveBackupFile(file.name, content, user.username);
    await saveImportBatch(batch);
  } catch (error) {
    console.error("Gagal menyimpan salinan impor Excel.", error);
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan salinan file impor.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  let added = 0;
  let identical = 0;
  let conflicts = 0;
  let invalid = 0;
  try {
    const content = Buffer.from(await file.arrayBuffer());
    const parsed = await parseExcelArchive(content, file.name);
    invalid = parsed.invalid;
    if (parsed.records.length === 0) {
      throw new Error("Tidak ada baris arsip valid pada file Excel.");
    }

    const existing = await getArsipRecords();
    const diff = applySmartDiff(existing, parsed.records);
    identical = diff.identical;
    conflicts = diff.conflicts;
    for (let offset = 0; offset < diff.inserted.length; offset += INSERT_CHUNK_SIZE) {
      const inserted = await insertArsipRecordsChunk(
        diff.inserted.slice(offset, offset + INSERT_CHUNK_SIZE),
      );
      added += inserted.length;
      conflicts +=
        diff.inserted.slice(offset, offset + INSERT_CHUNK_SIZE).length -
        inserted.length;
    }

    batch = {
      ...batch,
      added,
      identical,
      conflicts,
      invalid,
      status: "completed",
    };
    await saveImportBatch(batch);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses file Excel.";
    batch = {
      ...batch,
      added,
      identical,
      conflicts,
      invalid,
      status: "failed",
      error: message,
    };
    try {
      await saveImportBatch(batch);
    } catch (metadataError) {
      const metadataMessage =
        metadataError instanceof Error
          ? metadataError.message
          : "Metadata batch gagal disimpan.";
      return NextResponse.json(
        {
          error: `${message}; status batch gagal disimpan: ${metadataMessage}`,
          backupId: batch.id,
          batch,
        },
        { status: 500 },
      );
    }
    try {
      await writeAuditEntry(
        user.username,
        "import_failed",
        `${file.name}: ${message}`,
      );
    } catch (auditError) {
      const auditMessage =
        auditError instanceof Error
          ? auditError.message
          : "Audit log gagal disimpan.";
      return NextResponse.json(
        {
          error: `${message}; audit log gagal disimpan: ${auditMessage}`,
          backupId: batch.id,
          batch,
        },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { error: message, backupId: batch.id, batch },
      { status: error instanceof SupabaseOperationError ? 500 : 400 },
    );
  }

  try {
    await writeAuditEntry(
      user.username,
      "import_excel",
      `${file.name}: ${added} baru, ${identical} identik, ${conflicts} konflik`,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mencatat audit impor.";
    return NextResponse.json(
      {
        error: `Impor selesai, tetapi audit log gagal disimpan: ${message}`,
        batch,
        added,
        identical,
        conflicts,
        invalid,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ batch, added, identical, conflicts, invalid });
}
