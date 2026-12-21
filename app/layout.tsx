import type { Metadata, Viewport } from "next";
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
  title: "DJPT - Arsip Kepegawaian",
  description:
    "Sistem Informasi Arsip Pegawai Sekretariat Direktorat Jenderal Perikanan Tangkap",
  icons: {
    icon: "/logo-djpt.png",
    shortcut: "/logo-djpt.png",
    apple: "/logo-djpt.png",
  },
};

export const viewport: Viewport = {
  width: 1366,
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`h-full antialiased ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="min-h-full bg-[#F5F7FB] text-[#0B2447] font-sans">
        {children}
      </body>
    </html>
  );
}
