import fs from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getBackupPath, getImportBatches } from "@/lib/backups";

type RouteContext = { params: Promise<{ fileName: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const user = await getRequestUser(request);
  if (user?.role !== "ADMIN_UTAMA") {
    return NextResponse.json({ error: "Akses khusus ADMIN_UTAMA." }, { status: user ? 403 : 401 });
  }
  const { fileName } = await context.params;
  const batch = (await getImportBatches()).find((item) => item.fileName === fileName);
  const backupPath = getBackupPath(fileName);
  if (!batch || !backupPath) {
    return NextResponse.json({ error: "File backup tidak ditemukan." }, { status: 404 });
  }
  try {
    const file = await fs.readFile(backupPath);
    return new NextResponse(file, {
      headers: {
        "Content-Type": fileName.toLowerCase().endsWith(".xls")
          ? "application/vnd.ms-excel"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(batch.originalName)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File backup tidak tersedia di penyimpanan." }, { status: 404 });
  }
}
