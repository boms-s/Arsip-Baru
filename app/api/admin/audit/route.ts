import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getAuditEntries } from "@/lib/audit";
import { getImportBatches } from "@/lib/backups";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: user ? 403 : 401 });
  }
  return NextResponse.json({
    entries: await getAuditEntries(),
    batches: await getImportBatches(),
  });
}
