import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";

const FOTO_DIR = path.resolve(process.cwd(), "data", "foto");
const NIP_REGEX = /^\d{9,20}$/;

const SUPPORTED_EXTENSIONS: Array<{ ext: string; contentType: string }> = [
  { ext: ".jpg", contentType: "image/jpeg" },
  { ext: ".jpeg", contentType: "image/jpeg" },
  { ext: ".png", contentType: "image/png" },
  { ext: ".webp", contentType: "image/webp" },
];

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ nip: string }> }
) {
  if (!(await getRequestUser(_request))) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }
  const { nip } = await context.params;

  if (!nip || !NIP_REGEX.test(nip)) {
    return NextResponse.json(
      { error: "Parameter NIP tidak valid (harus 9–20 digit angka)" },
      { status: 400 }
    );
  }

  for (const { ext, contentType } of SUPPORTED_EXTENSIONS) {
    const candidatePath = path.resolve(FOTO_DIR, `${nip}${ext}`);

    // Pencegahan tambahan terhadap path traversal
    if (!candidatePath.startsWith(FOTO_DIR + path.sep)) {
      return NextResponse.json({ error: "Akses tidak diizinkan" }, { status: 400 });
    }

    if (fs.existsSync(candidatePath)) {
      try {
        const buffer = await fs.promises.readFile(candidatePath);
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "private, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return NextResponse.json(
          { error: "Gagal membaca file foto" },
          { status: 500 }
        );
      }
    }
  }

  return NextResponse.json({ error: "Foto tidak ditemukan" }, { status: 404 });
}
