import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { revokeSessionToken, SESSION_COOKIE } from "@/lib/session";

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  await revokeSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (user) await writeAuditEntry(user.username, "logout", "Keluar dari aplikasi");
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
