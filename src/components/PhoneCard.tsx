"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeftRight, Check, Heart, ShieldAlert } from "lucide-react";
import type { PhoneFullRecord } from "@/types/phone";
import { cn, formatTRY, segmentLabelTR } from "@/lib/utils";
import { getBestVerifiedPrice } from "@/lib/engines/pricing";
import { useApp } from "./AppProvider";

export function PhoneVisual({
  phone,
  size = "md",
}: {
  phone: Pick<PhoneFullRecord, "name" | "brand_name" | "brand_slug" | "accent_finish" | "specs" | "segment" | "image_url">;
  size?: "sm" | "md" | "lg";
}) {
  if (phone.image_url) {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={phone.image_url}
          alt={phone.name}
          className="max-h-full max-w-full object-contain rounded-xl"
        />
      </div>
    );
  }

  const dims =
    size === "sm"
      ? "w-14 h-28 rounded-[14px]"
      : size === "lg"
      ? "w-44 h-80 rounded-[32px]"
      : "w-24 h-44 rounded-[20px]";

  const isApple = phone.brand_slug === "apple";
  const isSamsungUltra = phone.name.includes("Ultra") && phone.brand_slug === "samsung";
  const isCircularIsland =
    phone.brand_slug === "xiaomi" ||
    phone.brand_slug === "vivo" ||
    phone.brand_slug === "oppo" ||
    phone.brand_slug === "honor" ||
    phone.brand_slug === "oneplus";

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-between p-2.5 select-none shadow-md border border-black/15 dark:border-white/15 transition-transform duration-300",
        dims
      )}
      style={{
        background: `linear-gradient(155deg, ${phone.accent_finish} 0%, #1c1c21 100%)`,
      }}
      aria-hidden="true"
    >
      {/* Camera Module Silhouette */}
      <div className="w-full flex items-start justify-start">
        {isCircularIsland ? (
          <div
            className={cn(
              "mx-auto rounded-full bg-black/55 border border-white/15 flex items-center justify-center gap-1 shadow-inner",
              size === "lg" ? "w-20 h-20 mt-2" : size === "sm" ? "w-7 h-7" : "w-11 h-11 mt-1"
            )}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-700 border border-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-800 border border-white/20" />
          </div>
        ) : isSamsungUltra ? (
          <div className="flex flex-col gap-1.5 pl-1 pt-1">
            <span className={cn("rounded-full bg-zinc-900 border border-white/25", size === "lg" ? "w-5 h-5" : "w-2.5 h-2.5")} />
            <span className={cn("rounded-full bg-zinc-900 border border-white/25", size === "lg" ? "w-5 h-5" : "w-2.5 h-2.5")} />
            <span className={cn("rounded-full bg-zinc-900 border border-white/25", size === "lg" ? "w-5 h-5" : "w-2.5 h-2.5")} />
          </div>
        ) : isApple ? (
          <div
            className={cn(
              "rounded-xl bg-black/35 border border-white/15 grid grid-cols-2 gap-1 p-1",
              size === "lg" ? "w-16 h-16 p-2 gap-2" : size === "sm" ? "w-6 h-6" : "w-9 h-9"
            )}
          >
            <span className="rounded-full bg-zinc-900 border border-white/25" />
            <span className="rounded-full bg-zinc-900 border border-white/25" />
            <span className="rounded-full bg-zinc-900 border border-white/25" />
            <span className="rounded-full bg-amber-100/60 scale-50" />
          </div>
        ) : (
          <div className="flex flex-col gap-1 p-1 rounded-lg bg-black/30 border border-white/10">
            <span className={cn("rounded-full bg-zinc-900 border border-white/20", size === "lg" ? "w-4 h-4" : "w-2 h-2")} />
            <span className={cn("rounded-full bg-zinc-900 border border-white/20", size === "lg" ? "w-4 h-4" : "w-2 h-2")} />
          </div>
        )}
      </div>

      {/* Subtle Hardware Finish Monogram */}
      <div className="text-center pb-1">
        <span
          className={cn(
            "font-mono-num uppercase tracking-widest text-white/55 font-medium block",
            size === "lg" ? "text-xs" : "text-[8px]"
          )}
        >
          {phone.brand_name}
        </span>
      </div>
    </div>
  );
}

export function PhoneCard({ phone }: { phone: PhoneFullRecord }) {
  const { compareSlugs, toggleCompare, favorites, toggleFavorite } = useApp();
  const inCompare = compareSlugs.includes(phone.slug);
  const isFav = favorites.includes(phone.slug);
  const bestPrice = getBestVerifiedPrice(phone, "new_tr");

  return (
    <article className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all hover:border-black/20 dark:hover:border-white/20">
      <div>
        {/* Top Row: Brand & Badges */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-secondary)]">
                {phone.brand_name}
              </span>
              <span className="text-[11px] font-mono-num text-[color:var(--text-secondary)]">
                {phone.release_year}
              </span>
            </div>
            <Link
              href={`/telefon/${phone.slug}`}
              className="text-base font-semibold tracking-tight hover:text-[#0071e3] transition-colors line-clamp-1 mt-0.5 block"
            >
              {phone.name}
            </Link>
          </div>
          <span className="text-[11px] px-2 py-0.5 rounded-md surface-subtle text-[color:var(--text-secondary)] shrink-0">
            {segmentLabelTR(phone.segment)}
          </span>
        </div>

        {/* Visual + Key Metrics */}
        <div className="flex items-center gap-4 py-2">
          <Link href={`/telefon/${phone.slug}`} className="shrink-0 group-hover:scale-105">
            <PhoneVisual phone={phone} size="md" />
          </Link>
          <div className="flex-1 min-w-0 space-y-2 text-xs">
            <div>
              <span className="text-[color:var(--text-secondary)] block text-[11px]">İşlemci</span>
              <span className="font-medium truncate block">
                {phone.specs.chipset ?? "Doğrulanamadı"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[color:var(--text-secondary)] block text-[11px]">Ekran</span>
                <span className="font-mono-num font-medium">
                  {phone.specs.screen_size_inches ? `${phone.specs.screen_size_inches}"` : "—"} ·{" "}
                  {phone.specs.refresh_rate_hz ? `${phone.specs.refresh_rate_hz}Hz` : "—"}
                </span>
              </div>
              <div>
                <span className="text-[color:var(--text-secondary)] block text-[11px]">Batarya</span>
                <span className="font-mono-num font-medium">
                  {phone.specs.battery_mah ? `${phone.specs.battery_mah} mAh` : "Doğrulanamadı"}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[color:var(--bg-subtle)]">
                Oyun {phone.scores.gaming}
              </span>
              <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[color:var(--bg-subtle)]">
                Kamera {phone.scores.camera}
              </span>
              {phone.scores.overall_fp !== null && (
                <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-medium">
                  F/P {phone.scores.overall_fp}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Price & Actions */}
      <div className="pt-3 hairline-t space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <span className="text-[11px] text-[color:var(--text-secondary)] block">
              {bestPrice ? `Doğrulanmış TR Sıfır (${bestPrice.variant_label})` : "Türkiye Güncel Fiyat"}
            </span>
            {bestPrice ? (
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold font-mono-num tracking-tight">
                  {formatTRY(bestPrice.price_try)}
                </span>
                {typeof bestPrice.change_30d_pct === "number" && (
                  <span
                    className={cn(
                      "text-[11px] font-mono-num font-medium",
                      bestPrice.change_30d_pct < 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {bestPrice.change_30d_pct > 0 ? "+" : ""}
                    {bestPrice.change_30d_pct}% (30g)
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs font-medium text-[color:var(--text-secondary)] inline-flex items-center gap-1 mt-0.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Güncel TR fiyatı girilmedi
                {phone.launch_msrp_usd ? ` (MSRP $${phone.launch_msrp_usd})` : ""}
              </span>
            )}
          </div>
          {!phone.official_tr_sold && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-amber-500/12 text-amber-700 dark:text-amber-300">
              TR Resmi Satış Yok
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/telefon/${phone.slug}`}
            className="flex-1 text-center py-2 px-3 rounded-lg text-xs font-semibold bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] hover:opacity-90 transition-opacity"
          >
            Detaylı İncele
          </Link>
          <button
            type="button"
            onClick={() => toggleCompare(phone.slug)}
            aria-label="Karşılaştırmaya ekle"
            className={cn(
              "px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1 cursor-pointer",
              inCompare
                ? "bg-[#0071e3] border-[#0071e3] text-white"
                : "surface-subtle text-[color:var(--text-primary)] hover:border-[#0071e3]/60"
            )}
          >
            {inCompare ? <Check className="w-3.5 h-3.5" /> : <ArrowLeftRight className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void toggleFavorite(phone.slug)}
            aria-label="Favorilere ekle"
            title={isFav ? "Favorilerden çıkar" : "Favorilere ekle (Giriş gerektirir)"}
            className={cn(
              "px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer",
              isFav
                ? "bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400"
                : "surface-subtle text-[color:var(--text-secondary)] hover:text-rose-500"
            )}
          >
            <Heart className={cn("w-3.5 h-3.5", isFav && "fill-current")} />
          </button>
        </div>
      </div>
    </article>
  );
}
