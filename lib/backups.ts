import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { readJsonFile, updateJsonFile } from "@/lib/local-store";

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

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");

export function getImportBatches(): ImportBatch[] {
  return readJsonFile<ImportBatch[]>("import_batches.json", []);
}

export async function saveImportBatch(
  batch: ImportBatch,
): Promise<void> {
  await updateJsonFile<ImportBatch[], void>(
    "import_batches.json",
    [],
    (batches) => ({
      value: [batch, ...batches.filter((item) => item.id !== batch.id)],
      result: undefined,
    }),
  );
}

export function saveBackupFile(
  originalName: string,
  content: Buffer,
  importedBy: string,
): ImportBatch {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const safeName =
    path
      .basename(originalName)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/\.xlsx$/i, "")
      .slice(0, 80) || "import";
  const importedAt = new Date().toISOString();
  const timestamp = importedAt.replace(/[:.]/g, "-");
  const id = randomUUID();
  const fileName = `${timestamp}-${safeName}-${id.slice(0, 8)}.xlsx`;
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
  if (!/^\d{4}-\d{2}-\d{2}T[\w.-]+-[a-zA-Z0-9_-]+\.xlsx$/.test(fileName)) {
    return null;
  }
  const resolvedPath = path.resolve(BACKUP_DIR, fileName);
  if (!resolvedPath.startsWith(`${path.resolve(BACKUP_DIR)}${path.sep}`)) {
    return null;
  }
  return resolvedPath;
}
