import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { writeAuditEntry } from "@/lib/audit";
import { sessionCookieOptions, createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { getPublicUser, getUsers } from "@/lib/users";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { username?: string; password?: string }
    | null;
  const username = body?.username?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const user = getUsers().find((item) => item.username === username);

  if (!user || !(await compare(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Username atau kata sandi tidak sesuai." },
      { status: 401 },
    );
  }

  await writeAuditEntry(user.username, "login", "Berhasil masuk");
  const response = NextResponse.json({ user: getPublicUser(user) });
  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
  return response;
}
