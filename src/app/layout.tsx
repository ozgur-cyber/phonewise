import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { CompareFloatingBar, Footer } from "@/components/Footer";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PhoneWise — Akıllı Telefon Karar ve Alım Danışmanı",
    template: "%s | PhoneWise",
  },
  description:
    "Telefonunu değiştirmeli misin? Gerçek doğrulanmış teknik veriler, 4 katmanlı Türkiye fiyat sistemi, 2026 IMEI harcı hesaplayıcı, oyun FPS analizleri ve bütçe koruyucu 5 adımlı karar testi.",
  keywords: [
    "telefon alım danışmanı",
    "telefon değiştirme testi",
    "telefon karşılaştırma",
    "IMEI kayıt ücreti 2026",
    "ikinci el telefon değeri",
    "oyun telefonu 120 FPS",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <CompareFloatingBar />
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
