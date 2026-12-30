"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Database, ShieldCheck, X } from "lucide-react";
import { useApp } from "./AppProvider";

export function CompareFloatingBar() {
  const { compareSlugs, clearCompare } = useApp();
  if (compareSlugs.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl">
      <div className="surface-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div className="text-sm">
          <span className="font-semibold font-mono-num">{compareSlugs.length}</span>{" "}
          <span className="text-[color:var(--text-secondary)]">cihaz karşılaştırma listesinde</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="p-1.5 rounded-lg text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] cursor-pointer"
            aria-label="Karşılaştırma listesini temizle"
          >
            <X className="w-4 h-4" />
          </button>
          <Link
            href={`/karsilastir?phones=${compareSlugs.join(",")}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0071e3] hover:bg-[#0062c4] text-white transition-colors"
          >
            Karşılaştır <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const { backendMode } = useApp();

  return (
    <footer className="hairline-t mt-20 bg-[color:var(--bg-surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 hairline-b">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] flex items-center justify-center font-semibold text-xs">
                PW
              </span>
              <span className="font-semibold tracking-tight">PhoneWise</span>
            </div>
            <p className="text-sm text-[color:var(--text-secondary)] max-w-md leading-relaxed">
              Pahalı telefon satmayı değil, bütçenizi korumayı hedefleyen bağımsız akıllı telefon karar ve alım danışmanı.
              Eksik teknik veriler ve güncel olmayan fiyatlar asla uydurulmaz; açıkça kaynak ve doğrulama tarihiyle gösterilir.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[color:var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md surface-subtle">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Sıfır Sahte Yorum · Sürümlü Benchmark
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md surface-subtle font-mono-num">
                <Database className="w-3.5 h-3.5 text-[#0071e3]" />
                {backendMode === "supabase"
                  ? "Supabase PostgreSQL & Auth Aktif"
                  : backendMode === "static_unconfigured"
                  ? "GitHub Pages (Supabase Bağlantısı Bekleniyor)"
                  : "Yerel SQLite Modu (Supabase Hazır)"}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-secondary)]">
              Karar Araçları
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/karar-testi" className="hover:text-[#0071e3] transition-colors">5 Adımlı Alım Karar Testi</Link></li>
              <li><Link href="/karsilastir" className="hover:text-[#0071e3] transition-colors">Çoklu Telefon Karşılaştırma</Link></li>
              <li><Link href="/oyun-performansi" className="hover:text-[#0071e3] transition-colors">Oyun ve FPS Laboratuvarı</Link></li>
              <li><Link href="/yurt-disi-imei" className="hover:text-[#0071e3] transition-colors">Yurt Dışı & 2026 IMEI Hesaplayıcı</Link></li>
              <li><Link href="/ikinci-el-degerleme" className="hover:text-[#0071e3] transition-colors">İkinci El Değerleme Aracı</Link></li>
              <li><Link href="/danisman" className="hover:text-[#0071e3] transition-colors">Akıllı Telefon Danışmanı</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-secondary)]">
              Keşfet & Hesap
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/telefonlar" className="hover:text-[#0071e3] transition-colors">Tüm Telefon Kataloğu (25 Marka)</Link></li>
              <li><Link href="/rehberler" className="hover:text-[#0071e3] transition-colors">15 Detaylı Alım Rehberi</Link></li>
              <li><Link href="/hesabim" className="hover:text-[#0071e3] transition-colors">Profilim & Fiyat Alarmları</Link></li>
              <li><Link href="/giris" className="hover:text-[#0071e3] transition-colors">Giriş Yap / Kayıt Ol</Link></li>
              <li><Link href="/admin" className="hover:text-[#0071e3] transition-colors">Yönetici Paneli</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[color:var(--text-secondary)]">
          <p>© 2026 PhoneWise. Türkiye odaklı şeffaf akıllı telefon veri ve karar platformu.</p>
          <p>Tahmin olarak işaretlenen alanlar piyasa projeksiyonudur; kesin yatırım tavsiyesi değildir.</p>
        </div>
      </div>
    </footer>
  );
}
