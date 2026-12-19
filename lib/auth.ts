import type { NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";
import { getUserById, type LocalUser, type UserRole } from "@/lib/users";

export async function getRequestUser(
  request: NextRequest,
): Promise<LocalUser | null> {
  const session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return getUserById(session.userId);
}

export function hasRole(user: LocalUser | null, role: UserRole): boolean {
  return user?.role === role;
}
