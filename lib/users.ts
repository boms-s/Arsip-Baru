import { randomUUID } from "node:crypto";
import { readJsonFile, updateJsonFile } from "@/lib/local-store";

export type UserRole = "ADMIN_UTAMA" | "USER";

export interface LocalUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

const USERS_FILE = "users.json";

export function getUsers(): LocalUser[] {
  return readJsonFile<LocalUser[]>(USERS_FILE, []);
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
  return updateJsonFile<LocalUser[], LocalUser>(USERS_FILE, [], (users) => {
    if (users.some((user) => user.username === input.username)) {
      throw new Error("Username sudah digunakan.");
    }
    const user = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    return { value: [...users, user], result: user };
  });
}

export async function updateUser(
  id: string,
  update: (user: LocalUser, users: LocalUser[]) => LocalUser[],
): Promise<LocalUser[]> {
  return updateJsonFile<LocalUser[], LocalUser[]>(USERS_FILE, [], (users) => {
    const user = users.find((item) => item.id === id);
    if (!user) throw new Error("Akun tidak ditemukan.");
    const nextUsers = update(user, users);
    if (
      nextUsers.some(
        (item, index) =>
          nextUsers.findIndex((candidate) => candidate.username === item.username) !== index,
      )
    ) {
      throw new Error("Username sudah digunakan.");
    }
    return { value: nextUsers, result: nextUsers };
  });
}

export async function createInitialAdmin(
  input: Omit<LocalUser, "id" | "createdAt">,
): Promise<LocalUser> {
  return updateJsonFile<LocalUser[], LocalUser>(USERS_FILE, [], (users) => {
    if (users.length > 0) throw new Error("Penyiapan admin sudah dilakukan.");
    const user = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    return { value: [user], result: user };
  });
}
