"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Compass,
  RotateCcw,
  Save,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { Brand, DecisionReport, DecisionWizardInput, PhoneFullRecord } from "@/types/phone";
import { cn, formatTRY } from "@/lib/utils";
import { useApp } from "./AppProvider";
import { clientRunDecision } from "@/lib/client-api";

const STEP_LABELS = [
  "Mevcut Telefon",
  "Kullanım Senaryosu",
  "Bütçe & Finans",
  "Öncelik Sırası",
  "Marka & Ekosistem",
];

const ISSUE_OPTIONS = [
  { id: "battery_drain", label: "Şarjı gün sonuna yetmiyor" },
  { id: "slowing", label: "Telefon yavaşlıyor / donuyor" },
  { id: "heating", label: "Belirgin şekilde ısınıyor" },
  { id: "gaming_fps_drop", label: "Oyunlarda FPS düşüşü / kasma" },
  { id: "camera_weak", label: "Kamera / gece çekimi tatmin etmiyor" },
  { id: "screen_bad", label: "Ekran kalitesi / 60 Hz yetersiz" },
  { id: "storage_full", label: "Depolama sürekli doluyor" },
  { id: "no_updates", label: "Güncelleme desteği bitti" },
];

const SCENARIO_OPTIONS = [
  { id: "social_media", label: "Sosyal Medya (Instagram, TikTok, X)" },
  { id: "messaging", label: "WhatsApp, Telegram, FaceTime, Günlük İletişim" },
  { id: "video_streaming", label: "YouTube, Film & Dizi, Müzik" },
  { id: "competitive_fps", label: "Rekabetçi FPS Oyunları (120 FPS)" },
  { id: "pubg", label: "PUBG Mobile" },
  { id: "standoff2", label: "Standoff 2" },
  { id: "codm", label: "Call of Duty Mobile / Warzone" },
  { id: "genshin", label: "Genshin Impact / AAA Mobil Oyunlar" },
  { id: "emulation", label: "Emülasyon & Ağır 3D Oyun" },
  { id: "photography", label: "Fotoğrafçılık (Manzara, Portre)" },
  { id: "night_photo", label: "Gece & Düşük Işık Çekimi" },
  { id: "video_4k_8k", label: "4K / 8K Video & İçerik Üretimi" },
  { id: "finance", label: "İş, Finans, TradingView, MT5, Bankacılık" },
  { id: "multitasking", label: "Yoğun Çoklu Görev & Eğitim" },
  { id: "ai_apps", label: "Yapay Zekâ Uygulamaları" },
  { id: "long_usage", label: "Uzun Süre Şarjsız Kullanım & Navigasyon" },
];

const PRIORITY_ITEMS = [
  { key: "cpu_gpu", label: "İşlemci & GPU Performansı" },
  { key: "fps_120", label: "120 FPS Oyun & Soğutma / Buhar Odası" },
  { key: "battery", label: "Batarya Ömrü & Hızlı Şarj" },
  { key: "camera", label: "Fotoğraf, Gece & Portre Kamerası" },
  { key: "video", label: "4K/8K Video & İçerik Üretimi" },
  { key: "display", label: "120 Hz OLED Ekran & Parlaklık" },
  { key: "longevity", label: "Uzun Kullanım Ömrü & 6-7 Yıl Güncelleme" },
  { key: "compact_size", label: "Kompakt / Hafif Tek El Ergonomisi" },
  { key: "resale", label: "İkinci El Değer Koruma & Servis Ağı" },
];

export function DecisionWizardClient({
  phones,
  brands,
  initialCurrentSlug = "apple-iphone-15-pro",
  initialBattery = 84,
}: {
  phones: PhoneFullRecord[];
  brands: Brand[];
  initialCurrentSlug?: string;
  initialBattery?: number;
}) {
  const { user } = useApp();
  const [step, setStep] = useState(0);
  const [unknownModelMode, setUnknownModelMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<DecisionReport | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [form, setForm] = useState<DecisionWizardInput>({
    has_current_phone: true,
    current_phone_slug: initialCurrentSlug,
    current_phone_custom_name: "",
    current_ram_gb: 8,
    current_storage_gb: 128,
    years_owned: 2,
    battery_health_pct: initialBattery,
    daily_screen_hours: 5,
    satisfaction: "medium",
    issues: ["battery_drain"],
    physical_damage_severity: "none",
    usage_scenarios: ["social_media", "messaging", "video_streaming"],
    usage_intensity: "3_5h",
    max_budget_try: 60000,
    ideal_budget_try: 45000,
    payment_method: "undecided",
    will_sell_current: true,
    will_trade_in: false,
    max_additional_cash_try: 40000,
    budget_philosophy: "best_fp",
    priorities: {
      cpu_gpu: 3,
      fps_120: 3,
      battery: 4,
      camera: 3,
      video: 3,
      display: 4,
      longevity: 4,
      compact_size: 2,
      resale: 3,
    },
    preferred_os: "any",
    willing_to_leave_ecosystem: true,
    ecosystem_devices: [],
    open_to_brand_switch: true,
    liked_brands: [],
    disliked_brands: [],
    consider_used: true,
    consider_refurbished: true,
    consider_abroad: false,
  });

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cur = sp.get("current");
    const bat = sp.get("battery");
    if (cur || bat) {
      setForm((prev) => ({
        ...prev,
        current_phone_slug: cur && phones.some((p) => p.slug === cur) ? cur : prev.current_phone_slug,
        battery_health_pct: bat && !Number.isNaN(Number(bat)) ? Number(bat) : prev.battery_health_pct,
      }));
    }
  }, [phones]);

  const toggleArray = (field: "issues" | "usage_scenarios" | "ecosystem_devices" | "liked_brands" | "disliked_brands", val: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(val)
        ? prev[field].filter((x) => x !== val)
        : [...prev[field], val],
    }));
  };

  const submitWizard = async (saveToAccount = false) => {
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const data = await clientRunDecision(form, phones, user, saveToAccount);
      setReport(data.report);
      if (data.saved) {
        setSavedNotice("Karar raporunuz profilinize kaydedildi (Hesabım sayfasından istediğiniz zaman ulaşabilirsiniz).");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rapor oluşturulamadı.");
    } finally {
      setLoading(false);
    }
  };

  // ===========================================================================
  // RAPOR EKRANI (BÖLÜM 7: TELEFON ALINIR MI?)
  // ===========================================================================
  if (report) {
    const toneStyles =
      report.verdict_tone === "save_money"
        ? "bg-emerald-500/10 border-emerald-500/30"
        : report.verdict_tone === "cautious"
        ? "bg-amber-500/10 border-amber-500/30"
        : "bg-sky-500/10 border-sky-500/30";

    const compareQuery = report.top_recommendations
      .map((r) => r.phone.slug)
      .concat(report.current_phone_analysis?.phone_slug ? [report.current_phone_analysis.phone_slug] : [])
      .slice(0, 4)
      .join(",");

    return (
      <div className="space-y-8">
        {/* Verdict Hero */}
        <section className={cn("rounded-3xl p-6 sm:p-8 border space-y-4", toneStyles)}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              PhoneWise Kişiselleştirilmiş Karar Raporu
            </span>
            <div className="flex flex-wrap gap-2">
              {user && !savedNotice && (
                <button
                  type="button"
                  onClick={() => void submitWizard(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Raporu Profilime Kaydet
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setReport(null);
                  setStep(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Testi Yeniden Yap
              </button>
            </div>
          </div>

          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight">{report.verdict_title}</h2>
          <p className="text-sm sm:text-base leading-relaxed max-w-3xl">{report.verdict_summary}</p>

          <ul className="space-y-1.5 text-sm pt-1">
            {report.rationale_points.map((pt, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <p className="text-xs text-[color:var(--text-secondary)] pt-2 border-t border-black/10 dark:border-white/10">
            {report.anti_waste_note}
          </p>

          {savedNotice && (
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{savedNotice}</div>
          )}
        </section>

        {/* Mevcut Telefon Analizi & Maddi Analiz */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {report.current_phone_analysis && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-semibold">Mevcut Telefon Analizi</h3>
              <div className="flex items-center justify-between surface-subtle rounded-xl p-4">
                <div>
                  <div className="font-semibold">{report.current_phone_analysis.phone_name}</div>
                  <div className="text-xs text-[color:var(--text-secondary)]">
                    Tahmini kalan kullanım ömrü: ~{report.current_phone_analysis.estimated_remaining_years} yıl
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-2xl font-semibold">
                    {report.current_phone_analysis.hardware_adequacy_score}/100
                  </div>
                  <div className="text-[11px] text-[color:var(--text-secondary)]">Donanım Yeterliliği</div>
                </div>
              </div>
              <dl className="space-y-2.5 text-xs sm:text-sm">
                <div>
                  <dt className="text-[color:var(--text-secondary)] font-medium">Yazılım & Güvenlik Desteği</dt>
                  <dd className="mt-0.5">{report.current_phone_analysis.software_support_status}</dd>
                </div>
                <div>
                  <dt className="text-[color:var(--text-secondary)] font-medium">Batarya Teşhisi</dt>
                  <dd className="mt-0.5">{report.current_phone_analysis.battery_diagnosis}</dd>
                </div>
                <div>
                  <dt className="text-[color:var(--text-secondary)] font-medium">Performans & İhtiyaç Uyumu</dt>
                  <dd className="mt-0.5">{report.current_phone_analysis.performance_diagnosis}</dd>
                </div>
              </dl>
            </div>
          )}

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#0071e3]" /> Maddi Analiz & Değer Kaybı
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                GELECEK DEĞERLER TAHMİNİDİR
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="surface-subtle rounded-xl p-3">
                <span className="text-[color:var(--text-secondary)] block">Mevcut Cihaz Tahmini Satış</span>
                <span className="font-mono-num text-sm font-semibold">
                  {report.financial_analysis.current_resale_estimate_min_try
                    ? `${formatTRY(report.financial_analysis.current_resale_estimate_min_try)} – ${formatTRY(report.financial_analysis.current_resale_estimate_max_try)}`
                    : "Hesaplanmadı"}
                </span>
              </div>
              <div className="surface-subtle rounded-xl p-3">
                <span className="text-[color:var(--text-secondary)] block">Hedef Doğrulanmış Fiyat</span>
                <span className="font-mono-num text-sm font-semibold">
                  {formatTRY(report.financial_analysis.target_price_try)}
                </span>
              </div>
              <div className="surface-subtle rounded-xl p-3">
                <span className="text-[color:var(--text-secondary)] block">Cebinizden Çıkacak Net Fark</span>
                <span className="font-mono-num text-sm font-semibold text-[#0071e3]">
                  {report.financial_analysis.net_out_of_pocket_try !== null
                    ? formatTRY(report.financial_analysis.net_out_of_pocket_try)
                    : "—"}
                </span>
              </div>
              <div className="surface-subtle rounded-xl p-3">
                <span className="text-[color:var(--text-secondary)] block">3 Yıl Aylık Maliyet (Tahmin)</span>
                <span className="font-mono-num text-sm font-semibold">
                  {report.financial_analysis.cost_per_month_over_3y_try
                    ? `${formatTRY(report.financial_analysis.cost_per_month_over_3y_try)} / ay`
                    : "—"}
                </span>
              </div>
            </div>

            {report.financial_analysis.projected_value_1y_try && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono-num">
                <div className="surface-subtle rounded-lg p-2.5">
                  <span className="text-[10px] text-[color:var(--text-secondary)] block">1 Yıl Sonra (Tahmin)</span>
                  {formatTRY(report.financial_analysis.projected_value_1y_try)}
                </div>
                <div className="surface-subtle rounded-lg p-2.5">
                  <span className="text-[10px] text-[color:var(--text-secondary)] block">2 Yıl Sonra (Tahmin)</span>
                  {formatTRY(report.financial_analysis.projected_value_2y_try)}
                </div>
                <div className="surface-subtle rounded-lg p-2.5">
                  <span className="text-[10px] text-[color:var(--text-secondary)] block">3 Yıl Sonra (Tahmin)</span>
                  {formatTRY(report.financial_analysis.projected_value_3y_try)}
                </div>
              </div>
            )}

            <p className="text-xs font-medium">{report.financial_analysis.spending_assessment}</p>
            <p className="text-[11px] text-[color:var(--text-secondary)]">
              {report.financial_analysis.price_trend_note} {report.financial_analysis.estimation_disclaimer}
            </p>
          </div>
        </section>

        {/* Geçiş Analizi */}
        {report.transition_analysis && (
          <section className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xl font-semibold">
                  Geçiş Analizi: {report.transition_analysis.from_name} → {report.transition_analysis.to_name}
                </h3>
                <p className="text-sm text-[color:var(--text-secondary)] mt-0.5">
                  {report.transition_analysis.headline_gain}
                </p>
              </div>
              <Link
                href={`/karsilastir?phones=${compareQuery}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0071e3] text-white shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Yan Yana Karşılaştır
              </Link>
            </div>

            <div className="surface-subtle rounded-xl p-4 text-sm font-medium">
              {report.transition_analysis.is_worth_the_cost}
            </div>

            <div className="divide-y divide-[color:var(--border-hairline)]">
              {report.transition_analysis.dimensions.map((d) => (
                <div key={d.category} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs sm:text-sm">
                  <div className="md:col-span-3 font-semibold">{d.category}</div>
                  <div className="md:col-span-4 space-y-1">
                    <div className="text-[color:var(--text-secondary)]">Mevcut: {d.current_value}</div>
                    <div>Hedef: <strong>{d.target_value}</strong></div>
                  </div>
                  <div className="md:col-span-5 text-[color:var(--text-secondary)] leading-relaxed">
                    <span
                      className={cn(
                        "inline-block text-[10px] font-semibold px-2 py-0.5 rounded mb-1",
                        d.impact_level === "high_gain"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : d.impact_level === "moderate_gain"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "bg-zinc-500/15 text-[color:var(--text-secondary)]"
                      )}
                    >
                      {d.impact_level === "high_gain"
                        ? "Belirgin Kazanım"
                        : d.impact_level === "moderate_gain"
                        ? "Ilımlı İyileşme"
                        : d.impact_level === "downgrade"
                        ? "Geri Adım"
                        : d.impact_level === "unverified"
                        ? "Doğrulanamadı"
                        : "Minimal Günlük Fark"}
                    </span>
                    <p>{d.real_world_explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bütçe İçi En Uygun Modeller */}
        <section className="space-y-4">
          <h3 className="text-xl font-semibold">
            Bütçenize ({formatTRY(form.max_budget_try)}) Uygun En Doğru Seçenekler
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.top_recommendations.map((rec, idx) => (
              <div key={rec.phone.slug} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-[#0071e3]">
                        #{idx + 1} Uyumlu Öneri · Uyum Skoru %{rec.match_score}
                      </span>
                      <Link href={`/telefon/${rec.phone.slug}`} className="block text-lg font-semibold hover:text-[#0071e3]">
                        {rec.phone.name}
                      </Link>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-base font-semibold">{formatTRY(rec.verified_price_try)}</div>
                      <span className="text-[11px] text-[color:var(--text-secondary)]">
                        {rec.within_budget ? "Bütçe İçinde" : "Fiyat Doğrulanmalı"}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-1 text-xs">
                    {rec.why_recommended.map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>

                  {rec.tradeoffs.length > 0 && (
                    <ul className="space-y-1 text-xs text-[color:var(--text-secondary)]">
                      {rec.tradeoffs.map((t, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {rec.cheaper_alternative_note && (
                    <div className="text-xs p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <strong>Tasarruf Notu:</strong> {rec.cheaper_alternative_note}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Link
                    href={`/telefon/${rec.phone.slug}`}
                    className="flex-1 text-center py-2 rounded-xl text-xs font-semibold bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b]"
                  >
                    Cihaz Detayı & Fiyatlar
                  </Link>
                  <Link
                    href={`/karsilastir?phones=${[form.current_phone_slug, rec.phone.slug].filter(Boolean).join(",")}`}
                    className="px-3 py-2 rounded-xl text-xs font-medium surface-subtle"
                  >
                    Karşılaştır
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ===========================================================================
  // 5 ADIMLI MODERN WIZARD (BÖLÜM 6)
  // ===========================================================================
  return (
    <div className="space-y-6">
      {/* Progress Bar */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#0071e3]">
            Adım {step + 1} / {STEP_LABELS.length}: {STEP_LABELS[step]}
          </span>
          <span className="font-mono-num text-[color:var(--text-secondary)]">
            %{Math.round(((step + 1) / STEP_LABELS.length) * 100)}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {STEP_LABELS.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onClick={() => setStep(idx)}
              className="text-left space-y-1 cursor-pointer group"
            >
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  idx <= step ? "bg-[#0071e3]" : "bg-[color:var(--bg-subtle)]"
                )}
              />
              <span className="hidden sm:block text-[11px] truncate text-[color:var(--text-secondary)] group-hover:text-[color:var(--text-primary)]">
                {lbl}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Step Card */}
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        {/* STEP 1: MEVCUT TELEFON */}
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">1. Şu anda hangi telefonu kullanıyorsun?</h2>
              <p className="text-sm text-[color:var(--text-secondary)] mt-1">
                Önce mevcut telefonunun gerçekten yetersiz olup olmadığını analiz edeceğiz.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, has_current_phone: true }))}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border cursor-pointer",
                  form.has_current_phone ? "bg-[#0071e3] text-white border-transparent" : "surface-subtle"
                )}
              >
                Mevcut telefonum var, değerlendirmek istiyorum
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, has_current_phone: false, current_phone_slug: null }))}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border cursor-pointer",
                  !form.has_current_phone ? "bg-[#0071e3] text-white border-transparent" : "surface-subtle"
                )}
              >
                Sıfırdan yeni telefon bakıyorum
              </button>
            </div>

            {form.has_current_phone && (
              <div className="space-y-5 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">Mevcut Telefon Modeli</span>
                      <button
                        type="button"
                        onClick={() => setUnknownModelMode((v) => !v)}
                        className="text-[#0071e3] hover:underline cursor-pointer"
                      >
                        {unknownModelMode ? "Listeden seç" : "Modelimi listede bulamadım / bilmiyorum"}
                      </button>
                    </div>
                    {unknownModelMode ? (
                      <input
                        type="text"
                        value={form.current_phone_custom_name || ""}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            current_phone_slug: null,
                            current_phone_custom_name: e.target.value,
                          }))
                        }
                        placeholder="Ör: 4 yıllık orta segment Android telefonum"
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-subtle"
                      />
                    ) : (
                      <select
                        id="wizard-current-phone"
                        value={form.current_phone_slug || ""}
                        onChange={(e) => setForm((f) => ({ ...f, current_phone_slug: e.target.value || null }))}
                        className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-subtle"
                      >
                        {phones.map((p) => (
                          <option key={p.slug} value={p.slug}>
                            {p.brand_name} — {p.name} ({p.release_year})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="space-y-1 text-xs">
                      <span className="text-[color:var(--text-secondary)]">RAM (GB)</span>
                      <select
                        value={form.current_ram_gb}
                        onChange={(e) => setForm((f) => ({ ...f, current_ram_gb: Number(e.target.value) }))}
                        className="w-full px-2.5 py-2.5 rounded-xl surface-subtle font-mono-num"
                      >
                        {[4, 6, 8, 12, 16].map((n) => (
                          <option key={n} value={n}>{n} GB</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[color:var(--text-secondary)]">Depolama</span>
                      <select
                        value={form.current_storage_gb}
                        onChange={(e) => setForm((f) => ({ ...f, current_storage_gb: Number(e.target.value) }))}
                        className="w-full px-2.5 py-2.5 rounded-xl surface-subtle font-mono-num"
                      >
                        {[64, 128, 256, 512, 1024].map((n) => (
                          <option key={n} value={n}>{n} GB</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[color:var(--text-secondary)]">Kullanım (Yıl)</span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={form.years_owned}
                        onChange={(e) => setForm((f) => ({ ...f, years_owned: Number(e.target.value) }))}
                        className="w-full px-2.5 py-2.5 rounded-xl surface-subtle font-mono-num"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Batarya Sağlığı</span>
                      <strong className="font-mono-num">%{form.battery_health_pct}</strong>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      value={form.battery_health_pct}
                      onChange={(e) => setForm((f) => ({ ...f, battery_health_pct: Number(e.target.value) }))}
                      className="w-full accent-[#0071e3]"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-[color:var(--text-secondary)]">Genel Memnuniyet</span>
                    <select
                      value={form.satisfaction}
                      onChange={(e) => setForm((f) => ({ ...f, satisfaction: e.target.value as DecisionWizardInput["satisfaction"] }))}
                      className="w-full px-3 py-2 rounded-xl surface-subtle"
                    >
                      <option value="high">Memnunum (Sadece merak ediyorum)</option>
                      <option value="medium">Kısmen memnunum</option>
                      <option value="low">Memnun değilim, işimi aksatıyor</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-[color:var(--text-secondary)]">Fiziksel Durum</span>
                    <select
                      value={form.physical_damage_severity}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          physical_damage_severity: e.target.value as DecisionWizardInput["physical_damage_severity"],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl surface-subtle"
                    >
                      <option value="none">Fiziksel hasar yok</option>
                      <option value="minor_cosmetic">Küçük çizik / kozmetik kusur</option>
                      <option value="cracked_screen">Ekran / arka cam kırık</option>
                      <option value="major_fault">Anakart / sıvı teması / ciddi arıza</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-[color:var(--text-secondary)] block">
                    Mevcut cihazında yaşadığın sorunları işaretle:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {ISSUE_OPTIONS.map((opt) => {
                      const active = form.issues.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleArray("issues", opt.id)}
                          className={cn(
                            "text-left px-3 py-2.5 rounded-xl text-xs border transition-colors cursor-pointer",
                            active
                              ? "bg-[#0071e3]/12 border-[#0071e3] text-[color:var(--text-primary)] font-medium"
                              : "surface-subtle text-[color:var(--text-secondary)]"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: KULLANIM SENARYOLARI */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">2. Telefonunla gerçekte neler yapıyorsun?</h2>
              <p className="text-sm text-[color:var(--text-secondary)] mt-1">
                Birden fazla senaryo seçebilirsin; kullanmadığın özellikler için fazla para ödemeni engelleyeceğiz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SCENARIO_OPTIONS.map((opt) => {
                const active = form.usage_scenarios.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleArray("usage_scenarios", opt.id)}
                    className={cn(
                      "text-left px-3.5 py-3 rounded-xl text-xs border transition-colors cursor-pointer",
                      active
                        ? "bg-[#0071e3]/12 border-[#0071e3] text-[color:var(--text-primary)] font-semibold"
                        : "surface-subtle text-[color:var(--text-secondary)]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-2">
              <span className="text-xs font-medium text-[color:var(--text-secondary)] block">
                Günlük Telefon Kullanım Yoğunluğun
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: "occasional", label: "Ara sıra" },
                  { id: "1_2h", label: "Günlük 1-2 saat" },
                  { id: "3_5h", label: "Günlük 3-5 saat" },
                  { id: "5_8h", label: "Günlük 5-8 saat" },
                  { id: "8h_plus", label: "8 saatten fazla" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, usage_intensity: opt.id as DecisionWizardInput["usage_intensity"] }))
                    }
                    className={cn(
                      "py-2.5 px-3 rounded-xl text-xs font-medium border cursor-pointer",
                      form.usage_intensity === opt.id
                        ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                        : "surface-subtle"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: BÜTÇE */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">3. Bütçe ve Ödeme Tercihin</h2>
              <p className="text-sm text-[color:var(--text-secondary)] mt-1">
                Maksimum bütçeni aşan telefonları ana öneri olarak göstermiyoruz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs">
                <span className="font-medium">Maksimum Bütçe (TL) — Kesin Sınır</span>
                <input
                  id="wizard-max-budget"
                  type="number"
                  min={10000}
                  max={250000}
                  step={1000}
                  value={form.max_budget_try}
                  onChange={(e) => setForm((f) => ({ ...f, max_budget_try: Number(e.target.value) }))}
                  className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm font-mono-num"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-medium">İdeal / Rahat Harcayabileceğin Bütçe (TL)</span>
                <input
                  type="number"
                  min={10000}
                  max={250000}
                  step={1000}
                  value={form.ideal_budget_try}
                  onChange={(e) => setForm((f) => ({ ...f, ideal_budget_try: Number(e.target.value) }))}
                  className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm font-mono-num"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-medium">Ödeme Şekli</span>
                <select
                  value={form.payment_method}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, payment_method: e.target.value as DecisionWizardInput["payment_method"] }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
                >
                  <option value="cash">Peşin alacağım</option>
                  <option value="installment">Taksit / alışveriş kredisi düşünüyorum</option>
                  <option value="undecided">Henüz karar vermedim</option>
                </select>
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="font-medium">Satın Alma Yaklaşımın</span>
                <select
                  value={form.budget_philosophy}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, budget_philosophy: e.target.value as DecisionWizardInput["budget_philosophy"] }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
                >
                  <option value="protect_budget">Bütçemi zorlamadan en ekonomik doğru çözüm</option>
                  <option value="best_fp">En iyi fiyat / performans dengesi</option>
                  <option value="long_term">4-6 yıl sorunsuz uzun kullanım ömrü</option>
                  <option value="premium">Premium deneyim ve üst düzey donanım</option>
                </select>
              </label>
            </div>

            {form.has_current_phone && (
              <div className="surface-subtle rounded-xl p-4 space-y-3 text-xs">
                <div className="flex flex-wrap gap-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.will_sell_current}
                      onChange={(e) => setForm((f) => ({ ...f, will_sell_current: e.target.checked }))}
                      className="accent-[#0071e3]"
                    />
                    Mevcut telefonumu satacağım / takas yapacağım
                  </label>
                </div>
                {form.will_sell_current && (
                  <label className="block space-y-1 max-w-xs">
                    <span className="text-[color:var(--text-secondary)]">
                      Mevcut telefonun üstüne en fazla kaç TL ek para verebilirsin?
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={form.max_additional_cash_try}
                      onChange={(e) => setForm((f) => ({ ...f, max_additional_cash_try: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-lg bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] font-mono-num"
                    />
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 4: ÖNCELİKLER */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">4. Senin İçin En Önemli Özellikler Neler?</h2>
              <p className="text-sm text-[color:var(--text-secondary)] mt-1">
                1 (Önemsiz) ile 5 (Kritik) arasında ağırlık ver.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PRIORITY_ITEMS.map((item) => {
                const val = form.priorities[item.key] ?? 3;
                return (
                  <div key={item.key} className="surface-subtle rounded-xl p-3.5 space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{item.label}</span>
                      <span className="font-mono-num text-[#0071e3]">{val} / 5</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={val}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          priorities: { ...f.priorities, [item.key]: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#0071e3]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 5: MARKA & EKOSİSTEM */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold">5. İşletim Sistemi, Ekosistem ve Alım Kanalı</h2>
              <p className="text-sm text-[color:var(--text-secondary)] mt-1">
                Tercihlerine saygı duyuyoruz ama bütçen için daha mantıklı bir alternatif varsa gerekçesiyle gösteririz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "any", label: "Fark Etmez (En Mantıklısı)" },
                { id: "iOS", label: "iOS (Apple iPhone)" },
                { id: "Android", label: "Android" },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, preferred_os: o.id as DecisionWizardInput["preferred_os"] }))}
                  className={cn(
                    "py-3 px-4 rounded-xl text-xs sm:text-sm font-medium border cursor-pointer",
                    form.preferred_os === o.id
                      ? "bg-[#0071e3] text-white border-transparent"
                      : "surface-subtle"
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.willing_to_leave_ecosystem}
                  onChange={(e) => setForm((f) => ({ ...f, willing_to_leave_ecosystem: e.target.checked }))}
                  className="accent-[#0071e3]"
                />
                Daha iyi fırsat varsa ekosistem değiştirmeye açığım
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consider_used}
                  onChange={(e) => setForm((f) => ({ ...f, consider_used: e.target.checked }))}
                  className="accent-[#0071e3]"
                />
                Temiz ikinci el cihaz değerlendirebilirim
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consider_refurbished}
                  onChange={(e) => setForm((f) => ({ ...f, consider_refurbished: e.target.checked }))}
                  className="accent-[#0071e3]"
                />
                12 ay garantili yenilenmiş cihaz değerlendirebilirim
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consider_abroad}
                  onChange={(e) => setForm((f) => ({ ...f, consider_abroad: e.target.checked }))}
                  className="accent-[#0071e3]"
                />
                Yurt dışı pasaport kayıt seçeneğini de incele
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[color:var(--text-secondary)] block">
                Kesinlikle istemediğin markalar varsa işaretle (opsiyonel):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {brands.slice(0, 14).map((b) => {
                  const excluded = form.disliked_brands.includes(b.slug);
                  return (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => toggleArray("disliked_brands", b.slug)}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs border cursor-pointer",
                        excluded
                          ? "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300 font-medium"
                          : "surface-subtle text-[color:var(--text-secondary)]"
                      )}
                    >
                      {b.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl p-3.5 text-xs bg-rose-500/12 border border-rose-500/30 text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-4 hairline-t">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium surface-subtle disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Geri
          </button>

          {step < STEP_LABELS.length - 1 ? (
            <button
              type="button"
              id="wizard-next-btn"
              onClick={() => setStep((s) => Math.min(STEP_LABELS.length - 1, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] cursor-pointer"
            >
              Sonraki Adım <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              id="wizard-submit-btn"
              disabled={loading}
              onClick={() => void submitWizard(Boolean(user))}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#0071e3] hover:bg-[#0062c4] text-white disabled:opacity-50 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              {loading ? "Karar Raporu Hazırlanıyor..." : "Karar Raporumu Oluştur"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
