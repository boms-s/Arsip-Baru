import type { NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";
import { getUsers, type LocalUser, type UserRole } from "@/lib/users";

export function getRequestUser(request: NextRequest): LocalUser | null {
  const session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return getUsers().find((user) => user.id === session.userId) ?? null;
}

export function hasRole(user: LocalUser | null, role: UserRole): boolean {
  return user?.role === role;
}
