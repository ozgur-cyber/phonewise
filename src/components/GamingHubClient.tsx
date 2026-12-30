"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Flame, Gamepad2, Thermometer, Zap } from "lucide-react";
import type { PhoneFullRecord } from "@/types/phone";
import { cn, formatTRY } from "@/lib/utils";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";

const GAME_FILTERS = [
  { slug: "all", name: "Tüm Oyunlar" },
  { slug: "pubg-mobile", name: "PUBG Mobile" },
  { slug: "standoff-2", name: "Standoff 2" },
  { slug: "cod-mobile", name: "Call of Duty Mobile" },
  { slug: "genshin-impact", name: "Genshin Impact" },
];

export function GamingHubClient({ phones }: { phones: PhoneFullRecord[] }) {
  const [gameSlug, setGameSlug] = useState("all");
  const [minFps, setMinFps] = useState(0);
  const [onlyVaporChamber, setOnlyVaporChamber] = useState(false);
  const [maxPrice, setMaxPrice] = useState(0);

  const rows = useMemo(() => {
    const items: Array<{
      phone: PhoneFullRecord;
      price: number | null;
      game: PhoneFullRecord["gaming"][number];
    }> = [];

    for (const phone of phones) {
      if (onlyVaporChamber && !phone.specs.has_vapor_chamber) continue;
      const price = getAnyVerifiedTrPrice(phone);
      if (maxPrice > 0 && (price === null || price > maxPrice)) continue;

      for (const g of phone.gaming) {
        if (gameSlug !== "all" && g.game_slug !== gameSlug) continue;
        if (minFps > 0 && (g.max_unlocked_fps ?? 0) < minFps) continue;
        items.push({ phone, price, game: g });
      }
    }

    return items.sort((a, b) => (b.game.fps_60min ?? b.game.avg_fps ?? 0) - (a.game.fps_60min ?? a.game.avg_fps ?? 0));
  }, [phones, gameSlug, minFps, onlyVaporChamber, maxPrice]);

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {GAME_FILTERS.map((g) => (
            <button
              key={g.slug}
              type="button"
              onClick={() => setGameSlug(g.slug)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer",
                gameSlug === g.slug
                  ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                  : "surface-subtle"
              )}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <select
            value={minFps}
            onChange={(e) => setMinFps(Number(e.target.value))}
            className="px-3 py-2 rounded-xl surface-subtle"
          >
            <option value={0}>Tüm FPS Değerleri</option>
            <option value={90}>90 FPS ve üzeri</option>
            <option value={120}>120 FPS ve üzeri</option>
            <option value={144}>144 FPS</option>
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="px-3 py-2 rounded-xl surface-subtle"
          >
            <option value={0}>Tüm Bütçeler</option>
            <option value={35000}>35.000 TL altı</option>
            <option value={60000}>60.000 TL altı</option>
            <option value={100000}>100.000 TL altı</option>
          </select>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyVaporChamber}
              onChange={(e) => setOnlyVaporChamber(e.target.checked)}
              className="accent-[#0071e3]"
            />
            Yalnızca Buhar Odası (Vapor Chamber) Soğutmalılar
          </label>
        </div>
      </div>

      <div className="surface-card rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="hairline-b text-[11px] uppercase tracking-wider text-[color:var(--text-secondary)]">
              <th className="p-4">Cihaz & Soğutma</th>
              <th className="p-4">Oyun</th>
              <th className="p-4">Maks / 30dk / 60dk / 90dk FPS</th>
              <th className="p-4">Tepe Isı & Pil</th>
              <th className="p-4">Durum & Kaynak</th>
              <th className="p-4 text-right">Doğrulanmış Fiyat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--border-hairline)] text-xs sm:text-sm">
            {rows.map(({ phone, price, game }) => (
              <tr key={`${phone.slug}-${game.id}`} className="hover:bg-[color:var(--bg-subtle)]/40">
                <td className="p-4">
                  <Link href={`/telefon/${phone.slug}`} className="font-semibold hover:text-[#0071e3] block">
                    {phone.name}
                  </Link>
                  <span className="text-[11px] text-[color:var(--text-secondary)]">
                    {phone.specs.chipset ?? "Doğrulanamadı"} · {phone.specs.refresh_rate_hz ?? "?"} Hz
                    {phone.specs.has_vapor_chamber ? " · Buhar Odalı" : ""}
                  </span>
                </td>
                <td className="p-4">
                  <div className="font-medium flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5 text-[#0071e3]" />
                    {game.game_name}
                  </div>
                  <span className="text-[11px] text-[color:var(--text-secondary)]">{game.graphics_preset}</span>
                </td>
                <td className="p-4 font-mono-num">
                  <div className="font-semibold">
                    {game.max_unlocked_fps ?? "?"} FPS ·{" "}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {game.fps_30min ?? "—"} / {game.fps_60min ?? "—"} / {game.fps_90min ?? "—"}
                    </span>
                  </div>
                  {game.fps_lock_note && (
                    <span className="text-[11px] font-sans text-[color:var(--text-secondary)] block">
                      {game.fps_lock_note}
                    </span>
                  )}
                </td>
                <td className="p-4 font-mono-num text-xs">
                  <div className="flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                    {game.peak_temp_c ? `${game.peak_temp_c}°C` : "Doğrulanamadı"}
                  </div>
                  <div className="flex items-center gap-1 text-[color:var(--text-secondary)]">
                    <Zap className="w-3 h-3" />
                    {game.battery_drain_pct_per_hour ? `%${game.battery_drain_pct_per_hour}/saat` : "—"}
                  </div>
                </td>
                <td className="p-4 text-xs">
                  <span
                    className={cn(
                      "inline-block px-2 py-0.5 rounded font-medium text-[10px]",
                      game.is_verified_test
                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {game.is_verified_test ? "Test Verisi" : "Tahmini Performans"}
                  </span>
                  <span className="block text-[11px] text-[color:var(--text-secondary)] mt-1">
                    {game.source_name}
                  </span>
                </td>
                <td className="p-4 text-right font-mono-num font-semibold">
                  {price ? formatTRY(price) : <span className="text-xs font-sans font-normal text-[color:var(--text-secondary)]">Girilmedi</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="surface-subtle rounded-2xl p-5 flex items-start gap-3 text-xs text-[color:var(--text-secondary)]">
        <Flame className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Önemli Metodoloji Notu:</strong> FPS desteği yalnızca işlemcinin teorik gücüne göre belirlenmez. Ekran yenileme hızı (ör. iPhone 16’da 60 Hz kilidi), oyunun cihaza açtığı resmi kare hızı kilidi ve 60 dakikalık ısınma sonrası frekans düşüşü (thermal throttling) ayrı değerlendirilir. Doğrulanmış laboratuvar ölçümü olmayan satırlar açıkça <strong>“Tahmini Performans”</strong> olarak etiketlenir.
        </p>
      </div>
    </div>
  );
}
