import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { writeAuditEntry } from "@/lib/audit";
import { getArsipRecords } from "@/lib/arsip";
import { compareBendelAscending } from "@/lib/bendel";

export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  const category = request.nextUrl.searchParams.get("kategori") ?? "ALL";
  if (!["ALL", "PNS", "PENUH_WAKTU", "PARUH_WAKTU"].includes(category)) {
    return NextResponse.json({ error: "Kategori ekspor tidak valid." }, { status: 400 });
  }
  const records = (await getArsipRecords()).filter((record) => {
    if (category === "ALL") return true;
    if (category === "PNS") return record.kategori === "PNS";
    return record.kategori === "PPPK" && record.pppkType === category;
  }).sort(compareBendelAscending);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Arsip Pegawai");
  sheet.columns = [
    { header: "Nama Pegawai", key: "nama", width: 36 },
    { header: "NIP", key: "nip", width: 22 },
    { header: "No. Bendel", key: "noBendel", width: 14 },
    { header: "Kategori", key: "kategori", width: 24 },
    { header: "No. Rak", key: "rak", width: 14 },
    { header: "No. Kotak", key: "kotak", width: 14 },
    { header: "Status Data", key: "statusData", width: 18 },
    { header: "Catatan", key: "catatan", width: 44 },
  ];
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0B2545" },
  };
  for (const record of records) {
    sheet.addRow({
      nama: record.nama,
      nip: record.nip,
      noBendel: record.noBendel,
      kategori:
        record.kategori === "PPPK" && record.pppkType
          ? `PPPK ${record.pppkType === "PARUH_WAKTU" ? "Paruh Waktu" : "Penuh Waktu"}`
          : record.kategori,
      rak: record.rak ?? "",
      kotak: record.kotak ?? "",
      statusData: record.statusData,
      catatan: record.catatan,
    });
  }

  const output = Buffer.from(await workbook.xlsx.writeBuffer());
  await writeAuditEntry(user.username, "export_excel", `Ekspor ${records.length} data, kategori ${category}`);
  return new NextResponse(output, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="arsip-djpt-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
