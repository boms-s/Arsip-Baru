import {
  getSupabaseAdminClient,
  SupabaseOperationError,
} from "@/lib/supabase";

export async function runLegacyMigrationOnce(
  key: string,
  migrate: () => Promise<void>,
): Promise<void> {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("migration_markers")
    .select("key")
    .eq("key", key)
    .maybeSingle();
  if (error) {
    throw new SupabaseOperationError(
      `Gagal memeriksa status migrasi ${key}`,
      error,
    );
  }
  if (data) return;

  await migrate();
  const { error: markerError } = await client
    .from("migration_markers")
    .upsert({ key }, { onConflict: "key", ignoreDuplicates: true });
  if (markerError) {
    throw new SupabaseOperationError(
      `Gagal menyimpan status migrasi ${key}`,
      markerError,
    );
  }
}
