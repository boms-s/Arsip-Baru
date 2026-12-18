import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { writeAuditEntry } from "@/lib/audit";
import { sessionCookieOptions, createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { createInitialAdmin, getPublicUser } from "@/lib/users";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { username?: string; displayName?: string; password?: string }
    | null;
  const username = body?.username?.trim().toLowerCase() ?? "";
  const displayName = body?.displayName?.trim() || username;
  const password = body?.password ?? "";

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return NextResponse.json(
      { error: "Username harus 3–32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung)." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Kata sandi admin minimal 8 karakter." },
      { status: 400 },
    );
  }

  try {
    const user = await createInitialAdmin({
      username,
      displayName,
      role: "ADMIN_UTAMA",
      passwordHash: await hash(password, 12),
    });
    await writeAuditEntry(user.username, "setup", "Membuat akun ADMIN_UTAMA pertama");
    const response = NextResponse.json({ user: getPublicUser(user) });
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), sessionCookieOptions());
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyiapkan akun admin.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
