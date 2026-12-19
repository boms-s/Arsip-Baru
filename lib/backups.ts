import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { runLegacyMigrationOnce } from "@/lib/legacy-migration";
import { readJsonFile } from "@/lib/local-store";
import {
  getSupabaseAdminClient,
  SupabaseOperationError,
} from "@/lib/supabase";

export interface ImportBatch {
  id: string;
  fileName: string;
  originalName: string;
  importedAt: string;
  importedBy: string;
  added: number;
  identical: number;
  conflicts: number;
  invalid: number;
  status: "processing" | "completed" | "failed";
  error?: string;
}

interface ImportBatchRow {
  id: string;
  file_name: string;
  backup_path: string;
  total_rows: number;
  inserted_rows: number;
  skipped_rows: number;
  uploaded_by: string | null;
  created_at: string;
  original_name: string;
  imported_at: string;
  imported_by: string;
  added: number;
  identical: number;
  conflicts: number;
  invalid: number;
  status: ImportBatch["status"];
  error: string | null;
}

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");
let legacyBatchesSeeded: Promise<void> | undefined;

function mapImportBatch(row: ImportBatchRow): ImportBatch {
  return {
    id: row.id,
    fileName: row.file_name,
    originalName: row.original_name,
    importedAt: row.imported_at || row.created_at,
    importedBy: row.imported_by || "",
    added: row.added ?? row.inserted_rows,
    identical: row.identical ?? row.skipped_rows,
    conflicts: row.conflicts ?? 0,
    invalid: row.invalid ?? 0,
    status: row.status,
    ...(row.error ? { error: row.error } : {}),
  };
}

function toImportBatchRow(batch: ImportBatch): ImportBatchRow {
  return {
    id: batch.id,
    file_name: batch.fileName,
    backup_path: `data/backups/${batch.fileName}`,
    total_rows: batch.added + batch.identical + batch.conflicts + batch.invalid,
    inserted_rows: batch.added,
    skipped_rows: batch.identical + batch.conflicts + batch.invalid,
    uploaded_by: null,
    created_at: batch.importedAt,
    original_name: batch.originalName,
    imported_at: batch.importedAt,
    imported_by: batch.importedBy,
    added: batch.added,
    identical: batch.identical,
    conflicts: batch.conflicts,
    invalid: batch.invalid,
    status: batch.status,
    error: batch.error ?? null,
  };
}

async function seedLegacyBatchesIfEmpty(): Promise<void> {
  if (legacyBatchesSeeded) return legacyBatchesSeeded;
  legacyBatchesSeeded = runLegacyMigrationOnce(
    "import_batches",
    async () => {
      const legacy = readJsonFile<ImportBatch[]>("import_batches.json", []);
      if (legacy.length === 0) return;
      const { error } = await getSupabaseAdminClient()
        .from("import_batches")
        .upsert(legacy.map(toImportBatchRow), {
          onConflict: "id",
          ignoreDuplicates: true,
        });
      if (error) {
          throw new SupabaseOperationError(
            "Gagal memigrasikan batch impor lokal",
            error,
          );
      }
    },
  );
  try {
    await legacyBatchesSeeded;
  } catch (error) {
    legacyBatchesSeeded = undefined;
    throw error;
  }
}

export async function getImportBatches(): Promise<ImportBatch[]> {
  await seedLegacyBatchesIfEmpty();
  const { data, error } = await getSupabaseAdminClient()
    .from("import_batches")
    .select(
      "id,file_name,backup_path,total_rows,inserted_rows,skipped_rows,uploaded_by,created_at,original_name,imported_at,imported_by,added,identical,conflicts,invalid,status,error",
    )
    .order("imported_at", { ascending: false });
  if (error) {
    throw new SupabaseOperationError("Gagal membaca batch impor", error);
  }
  return ((data ?? []) as ImportBatchRow[]).map(mapImportBatch);
}

export async function saveImportBatch(batch: ImportBatch): Promise<void> {
  await seedLegacyBatchesIfEmpty();
  const { error } = await getSupabaseAdminClient()
    .from("import_batches")
    .upsert(toImportBatchRow(batch), { onConflict: "id" });
  if (error) {
    throw new SupabaseOperationError("Gagal menyimpan batch impor", error);
  }
}

export function saveBackupFile(
  originalName: string,
  content: Buffer,
  importedBy: string,
): ImportBatch {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const extension = path.extname(originalName).toLowerCase();
  const safeName =
    path
      .basename(originalName)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/\.(xlsx|xls)$/i, "")
      .slice(0, 80) || "import";
  const importedAt = new Date().toISOString();
  const timestamp = importedAt.replace(/[:.]/g, "-");
  const id = randomUUID();
  const fileName = `${timestamp}-${safeName}-${id.slice(0, 8)}${extension}`;
  fs.writeFileSync(path.join(BACKUP_DIR, fileName), content, { flag: "wx" });
  return {
    id,
    fileName,
    originalName: path.basename(originalName),
    importedAt,
    importedBy,
    added: 0,
    identical: 0,
    conflicts: 0,
    invalid: 0,
    status: "processing",
  };
}

export function getBackupPath(fileName: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T[\w.-]+-[a-zA-Z0-9_-]+\.(xlsx|xls)$/i.test(fileName)) {
    return null;
  }
  const resolvedPath = path.resolve(BACKUP_DIR, fileName);
  if (!resolvedPath.startsWith(`${path.resolve(BACKUP_DIR)}${path.sep}`)) {
    return null;
  }
  return resolvedPath;
}
