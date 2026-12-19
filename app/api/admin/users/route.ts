import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { addUser, getPublicUser, getUsers, type UserRole } from "@/lib/users";

export async function GET(request: NextRequest) {
  const actor = await getRequestUser(request);
  if (actor?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: actor ? 403 : 401 });
  }
  return NextResponse.json({ users: (await getUsers()).map(getPublicUser) });
}

export async function POST(request: NextRequest) {
  const actor = await getRequestUser(request);
  if (actor?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: actor ? 403 : 401 });
  }
  const body = (await request.json().catch(() => null)) as
    | { username?: string; displayName?: string; password?: string; role?: UserRole }
    | null;
  const username = body?.username?.trim().toLowerCase() ?? "";
  const displayName = body?.displayName?.trim() ?? "";
  const password = body?.password ?? "";
  const role = body?.role;
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || !displayName) {
    return NextResponse.json({ error: "Nama akun atau username tidak valid." }, { status: 400 });
  }
  if (password.length < 8 || (role !== "ADMIN_UTAMA" && role !== "USER")) {
    return NextResponse.json({ error: "Kata sandi minimal 8 karakter dan role harus valid." }, { status: 400 });
  }
  try {
    const user = await addUser({
      username,
      displayName,
      role,
      passwordHash: await hash(password, 12),
    });
    await writeAuditEntry(actor.username, "create_user", `Membuat akun ${username} (${role})`);
    return NextResponse.json({ user: getPublicUser(user) }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal membuat akun.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
