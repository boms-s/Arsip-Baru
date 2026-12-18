import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SIAP DJPT 2027 - Arsip Kepegawaian",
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
    <html
      lang="id"
      className={`h-full antialiased ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="min-h-full bg-[#F4F7FB] text-[#0F172A] font-sans">
        {children}
      </body>
    </html>
  );
}
