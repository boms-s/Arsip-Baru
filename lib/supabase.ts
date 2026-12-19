import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class SupabaseOperationError extends Error {
  readonly code: string | undefined;

  constructor(operation: string, error: { code?: string; message: string }) {
    super(
      `${operation}${error.code ? ` [${error.code}]` : ""}: ${error.message}`,
    );
    this.name = "SupabaseOperationError";
    this.code = error.code;
  }
}

let publicClient: SupabaseClient | undefined;
let adminClient: SupabaseClient | undefined;

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Konfigurasi Supabase belum lengkap: variabel ${name} belum tersedia.`,
    );
  }
  return value;
}

export function getSupabaseClient(): SupabaseClient {
  if (publicClient) return publicClient;
  const url = requiredEnvironmentValue("NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = requiredEnvironmentValue(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  );
  publicClient = createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  return publicClient;
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = requiredEnvironmentValue("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requiredEnvironmentValue("SUPABASE_SERVICE_ROLE_KEY");
  if (/paste_secret|placeholder|your_.*key/i.test(serviceRoleKey)) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY masih berupa placeholder. Gunakan key server-side Supabase yang valid.",
    );
  }
  adminClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  return adminClient;
}
