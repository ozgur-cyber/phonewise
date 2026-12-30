import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { listGuides } from "@/lib/db/local-sqlite";
import { formatDateTR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Akıllı Telefon Alım Rehberleri (15 Kapsamlı Rehber)",
  description:
    "Telefon ne zaman değiştirilir, ikinci el kontrol listesi, 2026 yurt dışı IMEI hesabı, batarya değişimi ve 120 FPS oyun telefonu seçimi rehberleri.",
};

export default function GuidesIndexPage() {
  const guides = listGuides();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
          Bilinçli Tüketici Kütüphanesi
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Telefon Alım Rehberleri ({guides.length})
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          Her rehber veritabanımızdaki güncel modeller, doğrulanmış fiyatlar ve 2026 Türkiye mevzuatıyla doğrudan bağlantılıdır.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {guides.map((g) => (
          <Link
            key={g.slug}
            href={`/rehberler/${g.slug}`}
            className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-[#0071e3]/50 transition-colors group"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[color:var(--text-secondary)]">
                <span className="font-semibold text-[#0071e3]">{g.category}</span>
                <span className="font-mono-num">{g.reading_minutes} dk</span>
              </div>
              <h2 className="text-lg font-semibold leading-snug group-hover:text-[#0071e3] transition-colors">
                {g.title}
              </h2>
              <p className="text-xs sm:text-sm text-[color:var(--text-secondary)] leading-relaxed">
                {g.excerpt}
              </p>
            </div>
            <div className="flex items-center justify-between text-xs pt-3 hairline-t text-[color:var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 font-medium text-[color:var(--text-primary)]">
                <BookOpen className="w-3.5 h-3.5" /> Rehberi Oku
              </span>
              <span>{formatDateTR(g.updated_at)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
