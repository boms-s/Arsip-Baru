import {
  getSupabaseAdminClient,
  SupabaseOperationError,
} from "@/lib/supabase";
import { runLegacyMigrationOnce } from "@/lib/legacy-migration";
import { readJsonFile } from "@/lib/local-store";

export interface AuditEntry {
  id: string;
  at: string;
  username: string;
  action: string;
  detail: string;
}

interface AuditRow {
  id: string;
  created_at: string;
  username: string;
  action: string;
  detail: unknown;
}

function auditDetailText(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object" && "message" in detail) {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return detail === null || detail === undefined ? "" : JSON.stringify(detail);
}

let legacyAuditSeeded: Promise<void> | undefined;

async function seedLegacyAuditIfEmpty(): Promise<void> {
  if (legacyAuditSeeded) return legacyAuditSeeded;
  legacyAuditSeeded = runLegacyMigrationOnce("audit_logs", async () => {
    const legacy = readJsonFile<AuditEntry[]>("audit-log.json", []);
    if (legacy.length === 0) return;
    const { error } = await getSupabaseAdminClient()
      .from("audit_logs")
      .upsert(
        legacy.map((entry) => ({
          id: entry.id,
          created_at: entry.at,
          username: entry.username,
          action: entry.action,
          target_table: "system",
          detail: { message: entry.detail },
        })),
        { onConflict: "id", ignoreDuplicates: true },
      );
    if (error) {
      throw new SupabaseOperationError("Gagal memigrasikan audit log lokal", error);
    }
  });
  try {
    await legacyAuditSeeded;
  } catch (error) {
    legacyAuditSeeded = undefined;
    throw error;
  }
}

export async function getAuditEntries(): Promise<AuditEntry[]> {
  await seedLegacyAuditIfEmpty();
  const { data, error } = await getSupabaseAdminClient()
    .from("audit_logs")
    .select("id,created_at,username,action,detail")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) {
    throw new SupabaseOperationError("Gagal membaca audit log Supabase", error);
  }
  return ((data ?? []) as AuditRow[]).map((row) => ({
    id: row.id,
    at: row.created_at,
    username: row.username,
    action: row.action,
    detail: auditDetailText(row.detail),
  }));
}

export async function writeAuditEntry(
  username: string,
  action: string,
  detail: string,
): Promise<void> {
  const { error } = await getSupabaseAdminClient()
    .from("audit_logs")
    .insert({
      username,
      action,
      target_table: "system",
      detail: { message: detail },
    });
  if (error) throw new SupabaseOperationError("Gagal mencatat audit log", error);
}
