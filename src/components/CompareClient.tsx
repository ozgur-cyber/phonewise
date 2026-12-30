"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Save, Sparkles, Trophy, X } from "lucide-react";
import type { PhoneFullRecord } from "@/types/phone";
import {
  analyzeComparison,
  DEFAULT_COMPARISON_WEIGHTS,
  type ComparisonWeights,
} from "@/lib/engines/comparison-engine";
import { displaySpec, formatTRY, formatUSD } from "@/lib/utils";
import { PhoneVisual } from "./PhoneCard";
import { useApp } from "./AppProvider";
import { clientAccountMutation } from "@/lib/client-api";

export function CompareClient({
  allPhones,
  initialSlugs,
}: {
  allPhones: PhoneFullRecord[];
  initialSlugs: string[];
}) {
  const { user } = useApp();
  const defaultSelection =
    initialSlugs.length >= 2
      ? initialSlugs.slice(0, 4)
      : ["apple-iphone-17-pro-max", "samsung-galaxy-s26-ultra", "samsung-galaxy-s25"];

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(defaultSelection);
  const [addSlug, setAddSlug] = useState("");
  const [weights, setWeights] = useState<ComparisonWeights>(DEFAULT_COMPARISON_WEIGHTS);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const raw = sp.get("phones");
    if (raw) {
      const parsed = raw.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);
      if (parsed.length >= 2) setSelectedSlugs(parsed);
    }
  }, []);

  const selectedPhones = useMemo(
    () =>
      selectedSlugs
        .map((s) => allPhones.find((p) => p.slug === s))
        .filter((p): p is PhoneFullRecord => Boolean(p)),
    [selectedSlugs, allPhones]
  );

  const analysis = useMemo(
    () => analyzeComparison(selectedPhones, weights),
    [selectedPhones, weights]
  );

  const handleAdd = () => {
    if (!addSlug || selectedSlugs.includes(addSlug) || selectedSlugs.length >= 4) return;
    setSelectedSlugs((prev) => [...prev, addSlug]);
    setAddSlug("");
  };

  const handleSaveComparison = async () => {
    if (!user) {
      setSaveMsg("Karşılaştırmayı kaydetmek için giriş yapmalısınız.");
      return;
    }
    const res = await clientAccountMutation(user.id, {
      action: "save_comparison",
      title: selectedPhones.map((p) => p.name).join(" vs "),
      phone_slugs: selectedSlugs,
      weights,
    });
    if (res.ok) setSaveMsg("Karşılaştırma profilinize kaydedildi.");
    else setSaveMsg(res.error || "Kaydetme başarısız oldu.");
  };

  const rows: Array<{ label: string; getVal: (p: PhoneFullRecord) => string }> = [
    { label: "Doğrulanmış TR Sıfır Fiyat", getVal: (p) => formatTRY(analysis.phones.find((x) => x.phone.slug === p.slug)?.verified_price_try) },
    { label: "Global Lansman MSRP", getVal: (p) => formatUSD(p.launch_msrp_usd) },
    { label: "Çıkış Yılı & İşletim Sistemi", getVal: (p) => `${p.release_year} · ${p.os_family} (${displaySpec(p.current_os_version)})` },
    { label: "Yazılım Güncelleme Sonu", getVal: (p) => `${displaySpec(p.software_support.expected_eol_year)} (${displaySpec(p.software_support.os_upgrade_years, "yıl OS")})` },
    { label: "İşlemci (SoC)", getVal: (p) => displaySpec(p.specs.chipset) },
    { label: "GPU & Ray Tracing", getVal: (p) => `${displaySpec(p.specs.gpu_model)} · RT: ${displaySpec(p.specs.gpu_ray_tracing)}` },
    { label: "Buhar Odası / Soğutma", getVal: (p) => `${displaySpec(p.specs.has_vapor_chamber)} (${displaySpec(p.specs.cooling_system)})` },
    { label: "RAM & Depolama", getVal: (p) => `${p.specs.ram_options_gb?.join("/") ?? "?"} GB ${displaySpec(p.specs.ram_type)} · ${displaySpec(p.specs.storage_type)}` },
    { label: "Ekran Boyutu & Panel", getVal: (p) => `${displaySpec(p.specs.screen_size_inches, '"')} ${displaySpec(p.specs.panel_type)}` },
    { label: "Ekran Yenileme & Parlaklık", getVal: (p) => `${displaySpec(p.specs.refresh_rate_hz, "Hz")} · Tepe ${displaySpec(p.specs.peak_brightness_nits, "nit")}` },
    { label: "Ana Kamera & OIS", getVal: (p) => `${displaySpec(p.specs.main_camera_mp, "MP")} · OIS: ${displaySpec(p.specs.main_camera_ois)}` },
    { label: "Optik Zoom / Periskop", getVal: (p) => p.specs.optical_zoom_x ? `${p.specs.optical_zoom_x}x (${displaySpec(p.specs.periscope_camera || p.specs.telephoto_camera)})` : "Optik telefoto yok" },
    { label: "Video Yetenekleri", getVal: (p) => displaySpec(p.specs.video_recording_modes) },
    { label: "Batarya & Kablolu / Kablosuz Şarj", getVal: (p) => `${displaySpec(p.specs.battery_mah, "mAh")} · ${displaySpec(p.specs.wired_charging_w, "W")} / ${displaySpec(p.specs.wireless_charging_w, "W")}` },
    { label: "Ağırlık & Dayanıklılık", getVal: (p) => `${displaySpec(p.specs.weight_grams, "g")} · ${displaySpec(p.specs.ip_rating)}` },
    { label: "Oyun / Kamera / Batarya Puanı", getVal: (p) => `Oyun ${p.scores.gaming} · Kamera ${p.scores.camera} · Pil ${p.scores.battery}` },
    { label: "Fiyat / Performans Skoru", getVal: (p) => p.scores.overall_fp !== null ? `${p.scores.overall_fp} / 100` : "Doğrulanmış TR fiyatı yok" },
    { label: "Türkiye Resmi Satış / Servis", getVal: (p) => p.official_tr_sold ? "Resmi Satış Var" : "TR Resmi Satış Yok" },
  ];

  return (
    <div className="space-y-8">
      {/* Selector + Weight Panel */}
      <div className="surface-card rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {selectedPhones.map((p) => (
              <span
                key={p.slug}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl surface-subtle text-xs font-medium"
              >
                {p.name}
                {selectedSlugs.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlugs((prev) => prev.filter((s) => s !== p.slug))}
                    className="hover:text-rose-500 cursor-pointer"
                    aria-label={`${p.name} kaldır`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {selectedSlugs.length < 4 && (
              <>
                <select
                  value={addSlug}
                  onChange={(e) => setAddSlug(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs surface-subtle max-w-[220px]"
                >
                  <option value="">+ Cihaz Ekle (Maks 4)</option>
                  {allPhones
                    .filter((p) => !selectedSlugs.includes(p.slug))
                    .map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name} ({p.release_year})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#0071e3] text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Ekle
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleSaveComparison}
              className="px-3 py-2 rounded-xl text-xs font-medium surface-subtle hover:border-[#0071e3]/50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Kaydet
            </button>
          </div>
        </div>

        {saveMsg && <p className="text-xs text-[#0071e3]">{saveMsg}</p>}

        {/* Importance Sliders */}
        <div className="pt-4 hairline-t space-y-2.5">
          <div className="text-xs font-semibold text-[color:var(--text-secondary)]">
            Öncelik Ağırlıklarını Değiştir (Sonuç Anında Yeniden Hesaplanır)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { k: "daily" as const, l: "Günlük Hız" },
              { k: "gaming" as const, l: "Oyun & FPS" },
              { k: "camera" as const, l: "Kamera" },
              { k: "battery" as const, l: "Batarya" },
              { k: "longevity" as const, l: "Uzun Ömür" },
              { k: "price_value" as const, l: "Fiyat/Değer" },
            ].map((item) => (
              <label key={item.k} className="surface-subtle rounded-xl p-2.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>{item.l}</span>
                  <strong className="font-mono-num">{weights[item.k]}/5</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={weights[item.k]}
                  onChange={(e) => setWeights((w) => ({ ...w, [item.k]: Number(e.target.value) }))}
                  className="w-full accent-[#0071e3]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Real-World Practical Meaning Insights */}
      {analysis.real_world_insights.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0071e3]" />
            Bu Farklar Gerçek Kullanımda Ne Anlama Geliyor?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysis.real_world_insights.map((ins) => (
              <div key={ins.topic} className="surface-card rounded-2xl p-5 space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0071e3]">
                  {ins.topic}
                </span>
                <h3 className="text-sm sm:text-base font-semibold">{ins.headline}</h3>
                <p className="text-xs sm:text-sm text-[color:var(--text-secondary)] leading-relaxed">
                  {ins.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Comparison Matrix Table */}
      <div className="surface-card rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[680px] text-left border-collapse">
          <thead>
            <tr className="hairline-b">
              <th className="p-4 w-48 text-xs font-semibold uppercase tracking-wider text-[color:var(--text-secondary)]">
                Özellik
              </th>
              {analysis.phones.map((item) => {
                const isWinner = item.phone.slug === analysis.overall_winner_slug;
                return (
                  <th key={item.phone.slug} className="p-4 align-top">
                    <div className="flex flex-col items-center text-center gap-2">
                      <PhoneVisual phone={item.phone} size="sm" />
                      <Link
                        href={`/telefon/${item.phone.slug}`}
                        className="text-sm font-semibold hover:text-[#0071e3]"
                      >
                        {item.phone.name}
                      </Link>
                      <span
                        className={`inline-flex items-center gap-1 font-mono-num text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          isWinner
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "surface-subtle"
                        }`}
                      >
                        {isWinner && <Trophy className="w-3 h-3" />}
                        Skor: {item.weighted_score}/100
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--border-hairline)] text-xs sm:text-sm">
            {rows.map((r) => (
              <tr key={r.label} className="hover:bg-[color:var(--bg-subtle)]/40">
                <td className="p-4 font-medium text-[color:var(--text-secondary)]">{r.label}</td>
                {analysis.phones.map((item) => {
                  const val = r.getVal(item.phone);
                  return (
                    <td key={item.phone.slug} className="p-4 text-center">
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
