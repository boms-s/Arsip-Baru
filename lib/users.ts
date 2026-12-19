import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { runLegacyMigrationOnce } from "@/lib/legacy-migration";
import { readJsonFile } from "@/lib/local-store";
import {
  getSupabaseAdminClient,
  SupabaseOperationError,
} from "@/lib/supabase";

export type UserRole = "ADMIN_UTAMA" | "USER";

export interface LocalUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

interface UserRow {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  password_hash: string;
  is_active: boolean;
  created_at: string;
}

const USER_SELECT = "id,username,full_name,role,password_hash,is_active,created_at";
let bootstrapPromise: Promise<void> | undefined;

function mapUser(row: UserRow): LocalUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.full_name,
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

function toUserRow(user: LocalUser) {
  return {
    id: user.id,
    username: user.username,
    full_name: user.displayName,
    role: user.role,
    password_hash: user.passwordHash,
    is_active: true,
    created_at: user.createdAt,
  };
}

function throwUserError(
  operation: string,
  error: { code?: string; message: string },
): never {
  throw new SupabaseOperationError(operation, error);
}

async function seedInitialUserIfNeeded(): Promise<void> {
  if (bootstrapPromise) return bootstrapPromise;
  bootstrapPromise = runLegacyMigrationOnce("users", async () => {
    const client = getSupabaseAdminClient();
    const { data, error } = await client
      .from("users")
      .select("id")
      .limit(1);
    if (error) throwUserError("Gagal memeriksa akun Supabase", error);
    if (data?.length) return;

    const legacyUsers = readJsonFile<LocalUser[]>("users.json", []);
    let rows = legacyUsers.map(toUserRow);
    if (rows.length === 0) {
      const username = process.env.INITIAL_ADMIN_USERNAME?.trim().toLowerCase();
      const password = process.env.INITIAL_ADMIN_PASSWORD;
      if (!username || !password) return;
      if (!/^[a-z0-9._-]{3,32}$/.test(username) || password.length < 8) {
        throw new Error(
          "Kredensial bootstrap admin tidak valid; gunakan username 3–32 karakter dan kata sandi minimal 8 karakter.",
        );
      }
      rows = [
        {
          id: randomUUID(),
          username,
          full_name: username,
          role: "ADMIN_UTAMA",
          password_hash: await hash(password, 12),
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ];
    }

    const { error: insertError } = await client
      .from("users")
      .upsert(rows, { onConflict: "username", ignoreDuplicates: true });
    if (insertError) {
      const { data: afterRace, error: checkError } = await client
        .from("users")
        .select("id")
        .limit(1);
      if (checkError || !afterRace?.length) {
        throwUserError("Gagal menyiapkan akun Supabase", insertError);
      }
    }
  });

  try {
    await bootstrapPromise;
  } catch (error) {
    bootstrapPromise = undefined;
    throw error;
  }
}

export async function getUsers(): Promise<LocalUser[]> {
  await seedInitialUserIfNeeded();
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .select(USER_SELECT)
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (error) throwUserError("Gagal membaca akun Supabase", error);
  return ((data ?? []) as UserRow[]).map(mapUser);
}

export async function getUserById(id: string): Promise<LocalUser | null> {
  await seedInitialUserIfNeeded();
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .select(USER_SELECT)
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throwUserError("Gagal mencari akun Supabase", error);
  return data ? mapUser(data as UserRow) : null;
}

export async function getUserByUsername(
  username: string,
): Promise<LocalUser | null> {
  await seedInitialUserIfNeeded();
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .select(USER_SELECT)
    .eq("username", username)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throwUserError("Gagal mencari akun Supabase", error);
  return data ? mapUser(data as UserRow) : null;
}

export function getPublicUser(user: LocalUser) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function addUser(
  input: Omit<LocalUser, "id" | "createdAt">,
): Promise<LocalUser> {
  await seedInitialUserIfNeeded();
  const row = {
    id: randomUUID(),
    username: input.username,
    full_name: input.displayName,
    role: input.role,
    password_hash: input.passwordHash,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .insert(row)
    .select(USER_SELECT)
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("Username sudah digunakan.");
    throwUserError("Gagal membuat akun", error);
  }
  return mapUser(data as UserRow);
}

export async function updateUser(
  id: string,
  changes: Partial<Pick<LocalUser, "displayName" | "role" | "passwordHash">>,
): Promise<LocalUser> {
  await seedInitialUserIfNeeded();
  const users = await getUsers();
  const current = users.find((user) => user.id === id);
  if (!current) throw new Error("Akun tidak ditemukan.");
  const nextRole = changes.role ?? current.role;
  if (
    current.role === "ADMIN_UTAMA" &&
    nextRole !== "ADMIN_UTAMA" &&
    users.filter((user) => user.role === "ADMIN_UTAMA").length <= 1
  ) {
    throw new Error("Minimal harus ada satu akun ADMIN_UTAMA.");
  }
  const update: Record<string, string> = {};
  if (changes.displayName !== undefined) update.full_name = changes.displayName;
  if (changes.role !== undefined) update.role = changes.role;
  if (changes.passwordHash !== undefined) {
    update.password_hash = changes.passwordHash;
  }
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .update(update)
    .eq("id", id)
    .select(USER_SELECT)
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("Username sudah digunakan.");
    throwUserError("Gagal memperbarui akun", error);
  }
  return mapUser(data as UserRow);
}

export async function deleteUser(id: string): Promise<void> {
  await seedInitialUserIfNeeded();
  const users = await getUsers();
  const current = users.find((user) => user.id === id);
  if (!current) throw new Error("Akun tidak ditemukan.");
  if (
    current.role === "ADMIN_UTAMA" &&
    users.filter((user) => user.role === "ADMIN_UTAMA").length <= 1
  ) {
    throw new Error("Minimal harus ada satu akun ADMIN_UTAMA.");
  }
  const { error } = await getSupabaseAdminClient()
    .from("users")
    .delete()
    .eq("id", id);
  if (error) throwUserError("Gagal menghapus akun", error);
}

export async function createInitialAdmin(
  input: Omit<LocalUser, "id" | "createdAt">,
): Promise<LocalUser> {
  const { data, error } = await getSupabaseAdminClient()
    .from("users")
    .select("id")
    .limit(1);
  if (error) throwUserError("Gagal memeriksa akun Supabase", error);
  if (data?.length) throw new Error("Penyiapan admin sudah dilakukan.");
  return addUser(input);
}
