import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import {
  deleteUser,
  getPublicUser,
  getUserById,
  updateUser,
  type UserRole,
} from "@/lib/users";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const actor = await getRequestUser(request);
  if (actor?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: actor ? 403 : 401 });
  }
  const { id } = await context.params;
  const existing = await getUserById(id);
  if (!existing) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as
    | { displayName?: string; password?: string; role?: UserRole }
    | null;
  if (!body || (body.displayName !== undefined && !body.displayName.trim())) {
    return NextResponse.json({ error: "Perubahan akun tidak valid." }, { status: 400 });
  }
  if (body.password !== undefined && body.password.length < 8) {
    return NextResponse.json({ error: "Kata sandi minimal 8 karakter." }, { status: 400 });
  }
  if (body.role !== undefined && body.role !== "ADMIN_UTAMA" && body.role !== "USER") {
    return NextResponse.json({ error: "Role akun tidak valid." }, { status: 400 });
  }
  const passwordHash = body.password ? await hash(body.password, 12) : undefined;
  try {
    if (actor.id === id && body.role === "USER") {
      throw new Error("Akun yang sedang digunakan tidak dapat diturunkan rolenya.");
    }
    const user = await updateUser(id, {
      ...(body.displayName ? { displayName: body.displayName.trim() } : {}),
      ...(body.role ? { role: body.role } : {}),
      ...(passwordHash ? { passwordHash } : {}),
    });
    await writeAuditEntry(actor.username, "update_user", `Memperbarui akun ${id}`);
    return NextResponse.json({ user: getPublicUser(user) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memperbarui akun.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const actor = await getRequestUser(request);
  if (actor?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: actor ? 403 : 401 });
  }
  const { id } = await context.params;
  if (id === actor.id) {
    return NextResponse.json({ error: "Akun yang sedang digunakan tidak dapat dihapus." }, { status: 409 });
  }
  if (!(await getUserById(id))) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }
  try {
    await deleteUser(id);
    await writeAuditEntry(actor.username, "delete_user", `Menghapus akun ${id}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghapus akun.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
