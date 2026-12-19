import type { NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";
import type { LocalUser, UserRole } from "@/lib/users";

export async function getRequestUser(
  request: NextRequest,
): Promise<LocalUser | null> {
  const session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return {
    id: session.userId,
    username: session.username,
    displayName: session.displayName,
    role: session.role,
    passwordHash: "",
    createdAt: "",
  };
}

export function hasRole(user: LocalUser | null, role: UserRole): boolean {
  return user?.role === role;
}
