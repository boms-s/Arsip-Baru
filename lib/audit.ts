import { randomUUID } from "node:crypto";
import { readJsonFile, updateJsonFile } from "@/lib/local-store";

export interface AuditEntry {
  id: string;
  at: string;
  username: string;
  action: string;
  detail: string;
}

export function getAuditEntries(): AuditEntry[] {
  return readJsonFile<AuditEntry[]>("audit-log.json", []);
}

export async function writeAuditEntry(
  username: string,
  action: string,
  detail: string,
): Promise<void> {
  await updateJsonFile<AuditEntry[], void>(
    "audit-log.json",
    [],
    (entries) => ({
      value: [
        {
          id: randomUUID(),
          at: new Date().toISOString(),
          username,
          action,
          detail,
        },
        ...entries,
      ].slice(0, 1000),
      result: undefined,
    }),
  );
}
