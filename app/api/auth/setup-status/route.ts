import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getUsers } from "@/lib/users";

export async function GET(request: NextRequest) {
  const cacheControl = request.headers.get("cookie") ? "private, no-store" : "no-store";
  return NextResponse.json(
    { setupRequired: (await getUsers()).length === 0 },
    { headers: { "Cache-Control": cacheControl, Vary: "Cookie" } },
  );
}
