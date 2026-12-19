import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { writeAuditEntry } from "@/lib/audit";
import { sessionCookieOptions, createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { SupabaseOperationError } from "@/lib/supabase";
import { getPublicUser, getUserByUsername } from "@/lib/users";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { username?: string; password?: string }
    | null;
  const username =
    typeof body?.username === "string"
      ? body.username.trim().toLowerCase()
      : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) {
    return NextResponse.json(
      { error: "Username dan kata sandi wajib diisi." },
      { status: 400 },
    );
  }

  try {
    const user = await getUserByUsername(username);
    if (!user || !(await compare(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Username atau kata sandi tidak sesuai." },
        { status: 401 },
      );
    }

    await writeAuditEntry(user.username, "login", "Berhasil masuk");
    const response = NextResponse.json({ user: getPublicUser(user) });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user),
      sessionCookieOptions(),
    );
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Autentikasi gagal karena kesalahan server.";
    const status = error instanceof SupabaseOperationError ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
