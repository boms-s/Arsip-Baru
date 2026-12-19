import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readJsonFile, updateJsonFile } from "@/lib/local-store";

export const SESSION_COOKIE = "siap_djpt_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const SECRET_PATH = path.join(process.cwd(), "data", "session.key");

interface SessionPayload {
  userId: string;
  username: string;
  displayName: string;
  role: "ADMIN_UTAMA" | "USER";
  jti: string;
  exp: number;
}

interface RevokedSession {
  id: string;
  exp: number;
}

function getSecret(): Buffer {
  fs.mkdirSync(path.dirname(SECRET_PATH), { recursive: true });
  if (!fs.existsSync(SECRET_PATH)) {
    try {
      fs.writeFileSync(SECRET_PATH, randomBytes(48), { flag: "wx" });
    } catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "EEXIST") {
        throw error;
      }
    }
  }
  return fs.readFileSync(SECRET_PATH);
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

export function createSessionToken(user: {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN_UTAMA" | "USER";
}): string {
  const payload = Buffer.from(
    JSON.stringify({
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      jti: randomUUID(),
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    } satisfies SessionPayload),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token || token.length > 2048) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  let session: SessionPayload;
  try {
    session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as SessionPayload;
  } catch {
    return null;
  }
  if (
    typeof session.userId !== "string" ||
    typeof session.username !== "string" ||
    typeof session.displayName !== "string" ||
    (session.role !== "ADMIN_UTAMA" && session.role !== "USER") ||
    typeof session.jti !== "string" ||
    typeof session.exp !== "number" ||
    session.exp <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }
  if (
    readJsonFile<RevokedSession[]>("revoked_sessions.json", []).some(
      (revoked) => revoked.id === session.jti && revoked.exp > Date.now() / 1000,
    )
  ) {
    return null;
  }
  return session;
}

export async function revokeSessionToken(token: string | undefined): Promise<void> {
  const session = readSessionToken(token);
  if (!session) return;
  await updateJsonFile<RevokedSession[], void>(
    "revoked_sessions.json",
    [],
    (revoked) => ({
      value: [
        ...revoked.filter((item) => item.exp > Date.now() / 1000),
        { id: session.jti, exp: session.exp },
      ],
      result: undefined,
    }),
  );
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
