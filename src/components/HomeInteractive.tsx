"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BatteryWarning,
  CheckCircle2,
  Compass,
  TrendingDown,
} from "lucide-react";
import type { PhoneFullRecord } from "@/types/phone";
import { PhoneCard } from "./PhoneCard";
import { cn, formatTRY } from "@/lib/utils";
import { getBestVerifiedPrice } from "@/lib/engines/pricing";

export function HomeQuickCheck({ phones }: { phones: PhoneFullRecord[] }) {
  const [selectedSlug, setSelectedSlug] = useState("apple-iphone-15-pro");
  const [batteryPct, setBatteryPct] = useState(81);

  const phone = useMemo(
    () => phones.find((p) => p.slug === selectedSlug) ?? phones[0],
    [phones, selectedSlug]
  );

  const quickVerdict = useMemo(() => {
    if (!phone) return null;
    const eol = phone.software_support.expected_eol_year ?? 2027;
    const remaining = Math.max(0, eol - 2026);
    const batCost = phone.specs.battery_replacement_cost_try ?? 3500;

    if (batteryPct <= 82 && phone.scores.daily >= 72 && remaining >= 2) {
      return {
        tone: "emerald" as const,
        title: "Yeni telefona gerek yok — batarya değişimi yeterli",
        text: `${phone.name} donanım gücü (${phone.scores.daily}/100) ve ${eol}'e kadar yazılım desteğiyle hâlâ çok yeterli. ~${formatTRY(batCost)} pil değişimiyle 50.000+ TL tasarruf edebilirsiniz.`,
      };
    }
    if (phone.scores.daily >= 74 && remaining >= 2) {
      return {
        tone: "emerald" as const,
        title: "Telefonunuz size hâlâ fazlasıyla yetiyor",
        text: `${phone.name} ${phone.specs.refresh_rate_hz ?? 60} Hz ekranı ve ${eol} destek ufkuyla güncel ihtiyaçların büyük çoğunluğunu karşılıyor. Gereksiz yükseltme yapmayın.`,
      };
    }
    if (remaining <= 1 || phone.scores.daily < 62) {
      return {
        tone: "amber" as const,
        title: "Kontrollü geçiş planlamak mantıklı görünüyor",
        text: `${phone.name} güncelleme ömrünün sonuna yaklaşıyor veya güncel RAM/ekran standartlarının gerisinde. Bütçe koruyucu 5 adımlı karar testinde size uygun alternatifleri görebilirsiniz.`,
      };
    }
    return {
      tone: "blue" as const,
      title: "İhtiyacınıza göre karar vermelisiniz",
      text: `${phone.name} günlük kullanım için yeterli; ancak 120 FPS oyun veya telefoto kamera gibi yeni beklentileriniz varsa 5 adımlı testle net farkı ölçün.`,
    };
  }, [phone, batteryPct]);

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0071e3]">
            30 Saniyelik Ön Değerlendirme
          </span>
          <h2 className="text-base sm:text-lg font-semibold mt-0.5">
            Şu anki telefonun sana yetiyor mu?
          </h2>
        </div>
        <Compass className="w-5 h-5 text-[color:var(--text-secondary)] shrink-0" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[color:var(--text-secondary)]">
            Mevcut Telefonun
          </span>
          <select
            id="quick-check-phone"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full rounded-xl px-3 py-2.5 text-sm surface-subtle focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          >
            {phones.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name} ({p.release_year})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-[color:var(--text-secondary)]">Pil Sağlığı</span>
            <span className="font-mono-num font-semibold">%{batteryPct}</span>
          </div>
          <input
            id="quick-check-battery"
            type="range"
            min={55}
            max={100}
            value={batteryPct}
            onChange={(e) => setBatteryPct(Number(e.target.value))}
            className="w-full accent-[#0071e3] mt-2"
          />
        </label>
      </div>

      {quickVerdict && (
        <div
          className={cn(
            "rounded-xl p-4 text-sm space-y-1.5 border",
            quickVerdict.tone === "emerald"
              ? "bg-emerald-500/8 border-emerald-500/25"
              : quickVerdict.tone === "amber"
              ? "bg-amber-500/8 border-amber-500/25"
              : "bg-sky-500/8 border-sky-500/25"
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {quickVerdict.tone === "emerald" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <BatteryWarning className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span>{quickVerdict.title}</span>
          </div>
          <p className="text-xs sm:text-[13px] text-[color:var(--text-secondary)] leading-relaxed">
            {quickVerdict.text}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Link
          href={`/karar-testi?current=${selectedSlug}&battery=${batteryPct}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3] hover:underline"
        >
          Detaylı 5 Adımlı Karar Testine Devam Et <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href={`/ikinci-el-degerleme?phone=${selectedSlug}`}
          className="text-xs text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]"
        >
          Tahmini satış değerini gör →
        </Link>
      </div>
    </div>
  );
}

type HomeTab =
  | "fp"
  | "drops"
  | "gaming"
  | "camera"
  | "premium"
  | "budget"
  | "longevity"
  | "priced";

const TABS: Array<{ id: HomeTab; label: string }> = [
  { id: "fp", label: "Fiyat / Performans" },
  { id: "priced", label: "Güncel Doğrulanmış Fiyatlar" },
  { id: "drops", label: "Fiyatı Düşenler" },
  { id: "gaming", label: "Oyun Telefonları" },
  { id: "camera", label: "Kamera Telefonları" },
  { id: "premium", label: "Premium" },
  { id: "budget", label: "Uygun Fiyatlı" },
  { id: "longevity", label: "En Uzun Ömürlü" },
];

export function HomeShowcaseTabs({ phones }: { phones: PhoneFullRecord[] }) {
  const [tab, setTab] = useState<HomeTab>("fp");

  const filtered = useMemo(() => {
    const withPrice = (p: PhoneFullRecord) => getBestVerifiedPrice(p, "new_tr");
    switch (tab) {
      case "fp":
        return [...phones]
          .filter((p) => p.scores.overall_fp !== null && p.production_status !== "discontinued")
          .sort((a, b) => (b.scores.overall_fp ?? 0) - (a.scores.overall_fp ?? 0))
          .slice(0, 6);
      case "priced":
        return [...phones]
          .filter((p) => withPrice(p) !== null)
          .sort((a, b) => (withPrice(a)?.price_try ?? 0) - (withPrice(b)?.price_try ?? 0))
          .slice(0, 6);
      case "drops":
        return [...phones]
          .filter((p) => {
            const bp = withPrice(p);
            return bp && ((bp.change_30d_pct ?? 0) < 0 || (bp.change_6m_pct ?? 0) < 0);
          })
          .sort((a, b) => (withPrice(a)?.change_30d_pct ?? 0) - (withPrice(b)?.change_30d_pct ?? 0))
          .slice(0, 6);
      case "gaming":
        return [...phones].sort((a, b) => b.scores.gaming - a.scores.gaming).slice(0, 6);
      case "camera":
        return [...phones].sort((a, b) => b.scores.camera - a.scores.camera).slice(0, 6);
      case "premium":
        return [...phones]
          .filter((p) => p.segment === "ultra_flagship" || p.segment === "flagship")
          .sort((a, b) => b.scores.premium - a.scores.premium)
          .slice(0, 6);
      case "budget":
        return [...phones]
          .filter((p) => {
            const pr = withPrice(p)?.price_try;
            return (pr !== undefined && pr <= 38000) || p.segment === "budget" || p.segment === "entry";
          })
          .sort((a, b) => (withPrice(a)?.price_try ?? 999999) - (withPrice(b)?.price_try ?? 999999))
          .slice(0, 6);
      case "longevity":
        return [...phones]
          .filter((p) => p.software_support.still_supported)
          .sort(
            (a, b) =>
              (b.software_support.expected_eol_year ?? 0) -
              (a.software_support.expected_eol_year ?? 0)
          )
          .slice(0, 6);
    }
  }, [phones, tab]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            İhtiyaca Göre Doğrulanmış Seçkiler
          </h2>
          <p className="text-sm text-[color:var(--text-secondary)] mt-1">
            Yalnızca kaynaklı teknik özellikler ve 30 Aralık 2026 doğrulanmış Türkiye fiyatları.
          </p>
        </div>
        <Link
          href="/telefonlar"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0071e3] hover:underline shrink-0"
        >
          Tüm Telefonları Gör ({phones.length}) <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer border",
              tab === t.id
                ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                : "surface-subtle text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]"
            )}
          >
            {t.id === "drops" && <TrendingDown className="w-3.5 h-3.5 inline mr-1.5" />}
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[color:var(--text-secondary)]">
          Bu kategoride doğrulanmış kayıt bulunamadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((phone) => (
            <PhoneCard key={phone.slug} phone={phone} />
          ))}
        </div>
      )}
    </section>
  );
}
