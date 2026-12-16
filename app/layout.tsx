import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARSIP KEPEGAWAIAN DJPT - Dashboard Pencarian Arsip Pegawai",
  description:
    "Sistem Informasi Arsip Pegawai Sekretariat Direktorat Jenderal Perikanan Tangkap",
  icons: {
    icon: "/logo-djpt.png",
    shortcut: "/logo-djpt.png",
    apple: "/logo-djpt.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-slate-100 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
