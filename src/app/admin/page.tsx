"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Check,
  Database,
  History,
  MessageSquare,
  Plus,
  RefreshCw,
  Shield,
  Tag,
  X,
} from "lucide-react";
import type { Brand, GuideArticle, PhoneFullRecord, UserReview } from "@/types/phone";
import type { AdapterHealthResult } from "@/lib/pricing/adapters";
import { cn, formatDateTR, formatTRY } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

type AdminTab = "audit" | "catalog" | "pricing" | "benchmarks" | "reviews" | "guides" | "adapters" | "logs";

interface AdminData {
  stats: {
    total_brands: number;
    total_phones: number;
    priced_phones: number;
    pending_reviews: number;
    published_guides: number;
  };
  brands: Brand[];
  phones: PhoneFullRecord[];
  reviews: UserReview[];
  guides: GuideArticle[];
  adapters: AdapterHealthResult[];
  data_audit: Array<{
    slug: string;
    name: string;
    brand_name: string;
    release_year: number;
    missing_count: number;
    missing_fields: string[];
  }>;
  logs: Array<{
    id: string;
    admin_email: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    reason: string | null;
    created_at: string;
  }>;
}

export default function AdminPanelPage() {
  const { user } = useApp();
  const [tab, setTab] = useState<AdminTab>("audit");
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Forms state
  const [brandName, setBrandName] = useState("");
  const [brandCountry, setBrandCountry] = useState("Çin");

  const [phoneBrand, setPhoneBrand] = useState("apple");
  const [phoneName, setPhoneName] = useState("");
  const [phoneYear, setPhoneYear] = useState(2026);
  const [phoneChip, setPhoneChip] = useState("");
  const [phoneBat, setPhoneBat] = useState(5000);
  const [phoneHz, setPhoneHz] = useState(120);

  const [priceSlug, setPriceSlug] = useState("xiaomi-15");
  const [priceCat, setPriceCat] = useState("new_tr");
  const [priceTry, setPriceTry] = useState(54999);
  const [priceVariant, setPriceVariant] = useState("256 GB (12 GB RAM)");
  const [priceSource, setPriceSource] = useState("Akakçe (Admin Doğrulaması)");
  const [priceUrl, setPriceUrl] = useState("https://www.akakce.com/");

  const [benchSlug, setBenchSlug] = useState("samsung-galaxy-s26-ultra");
  const [benchSuite, setBenchSuite] = useState("Geekbench");
  const [benchVer, setBenchVer] = useState("v6");
  const [benchMetric, setBenchMetric] = useState("Single-Core");
  const [benchScore, setBenchScore] = useState(3950);

  const [guideTitle, setGuideTitle] = useState("");
  const [guideCat, setGuideCat] = useState("Karar Rehberi");
  const [guideBody, setGuideBody] = useState("");

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Yönetici yetkisi gerekli.");
        setData(null);
        return;
      }
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin, user]);

  const postAction = async (payload: Record<string, unknown>, successText: string) => {
    setMsg(null);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      setMsg(`Hata: ${d.error}`);
      return false;
    }
    setMsg(successText);
    await loadAdmin();
    return true;
  };

  if (!loading && error) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <Shield className="w-8 h-8 mx-auto text-amber-500" />
        <h1 className="text-2xl font-semibold">Yönetici Erişimi Kısıtlı</h1>
        <p className="text-sm text-[color:var(--text-secondary)]">{error}</p>
        <Link href="/giris" className="inline-block px-5 py-2.5 rounded-xl bg-[#0071e3] text-white text-sm font-semibold">
          Yönetici Hesabıyla Giriş Yap
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
            Veri Doğrulama & Denetim Merkezi
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">PhoneWise Admin Paneli</h1>
        </div>
        <button
          type="button"
          onClick={() => void loadAdmin()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-card text-xs font-medium cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Yenile
        </button>
      </div>

      {data && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Toplam Marka", val: data.stats.total_brands },
              { label: "Toplam Model", val: data.stats.total_phones },
              { label: "Doğrulanmış Fiyatlı", val: data.stats.priced_phones },
              { label: "Onay Bekleyen Yorum", val: data.stats.pending_reviews },
              { label: "Yayınlanan Rehber", val: data.stats.published_guides },
            ].map((s) => (
              <div key={s.label} className="surface-card rounded-2xl p-4">
                <div className="font-mono-num text-2xl font-semibold">{s.val}</div>
                <div className="text-[11px] text-[color:var(--text-secondary)]">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "audit" as AdminTab, label: "Eksik Veri Denetimi", icon: AlertTriangle },
              { id: "catalog" as AdminTab, label: "Marka & Model Ekle", icon: Database },
              { id: "pricing" as AdminTab, label: "Fiyat & Geçmiş Ekle", icon: Tag },
              { id: "benchmarks" as AdminTab, label: "Benchmark Ekle", icon: Activity },
              { id: "reviews" as AdminTab, label: `Yorum Moderasyonu (${data.stats.pending_reviews})`, icon: MessageSquare },
              { id: "guides" as AdminTab, label: "Rehber Yayınla", icon: BookOpen },
              { id: "adapters" as AdminTab, label: "Fiyat Adaptörleri", icon: RefreshCw },
              { id: "logs" as AdminTab, label: `Değişiklik Geçmişi (${data.logs.length})`, icon: History },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer",
                  tab === t.id
                    ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                    : "surface-subtle"
                )}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {msg && (
            <div className="text-xs px-4 py-3 rounded-xl bg-sky-500/10 border border-sky-500/25">
              {msg}
            </div>
          )}

          {/* TAB 1: EKSİK VERİ DENETİMİ */}
          {tab === "audit" && (
            <div className="surface-card rounded-2xl overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="hairline-b text-[11px] uppercase text-[color:var(--text-secondary)]">
                    <th className="p-4">Model</th>
                    <th className="p-4">Yıl</th>
                    <th className="p-4">Eksik Alan Sayısı</th>
                    <th className="p-4">Doğrulanmamış / Eksik Alanlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border-hairline)]">
                  {data.data_audit
                    .sort((a, b) => b.missing_count - a.missing_count)
                    .map((row) => (
                      <tr key={row.slug}>
                        <td className="p-4 font-semibold">
                          <Link href={`/telefon/${row.slug}`} className="hover:text-[#0071e3]">
                            {row.name}
                          </Link>
                        </td>
                        <td className="p-4 font-mono-num">{row.release_year}</td>
                        <td className="p-4 font-mono-num">{row.missing_count}</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1.5">
                            {row.missing_fields.length === 0 ? (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                                Tam Doğrulanmış
                              </span>
                            ) : (
                              row.missing_fields.map((f) => (
                                <span key={f} className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                  {f}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: MARKA & MODEL EKLE */}
          {tab === "catalog" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postAction(
                    { action: "create_brand", name: brandName, country: brandCountry, official_tr_service: true },
                    `${brandName} markası eklendi ve denetim günlüğüne kaydedildi.`
                  );
                  if (ok) setBrandName("");
                }}
                className="surface-card rounded-2xl p-6 space-y-3 text-xs"
              >
                <h2 className="text-base font-semibold">Yeni Marka Ekle</h2>
                <input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Marka adı (ör. Fairphone)" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
                <input value={brandCountry} onChange={(e) => setBrandCountry(e.target.value)} placeholder="Menşei Ülke" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0071e3] text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Marka Ekle
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postAction(
                    {
                      action: "create_phone",
                      brand_slug: phoneBrand,
                      name: phoneName,
                      release_year: phoneYear,
                      chipset: phoneChip || null,
                      battery_mah: phoneBat,
                      refresh_rate_hz: phoneHz,
                    },
                    `${phoneName} kataloğa eklendi.`
                  );
                  if (ok) setPhoneName("");
                }}
                className="surface-card rounded-2xl p-6 space-y-3 text-xs"
              >
                <h2 className="text-base font-semibold">Yeni Telefon Modeli Ekle</h2>
                <select value={phoneBrand} onChange={(e) => setPhoneBrand(e.target.value)} className="w-full px-3 py-2.5 rounded-xl surface-subtle">
                  {data.brands.map((b) => (
                    <option key={b.slug} value={b.slug}>{b.name}</option>
                  ))}
                </select>
                <input required value={phoneName} onChange={(e) => setPhoneName(e.target.value)} placeholder="Model adı (ör. iPhone 18 Pro)" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" value={phoneYear} onChange={(e) => setPhoneYear(Number(e.target.value))} placeholder="Yıl" className="px-3 py-2 rounded-xl surface-subtle font-mono-num" />
                  <input type="number" value={phoneBat} onChange={(e) => setPhoneBat(Number(e.target.value))} placeholder="mAh" className="px-3 py-2 rounded-xl surface-subtle font-mono-num" />
                  <input type="number" value={phoneHz} onChange={(e) => setPhoneHz(Number(e.target.value))} placeholder="Hz" className="px-3 py-2 rounded-xl surface-subtle font-mono-num" />
                </div>
                <input value={phoneChip} onChange={(e) => setPhoneChip(e.target.value)} placeholder="İşlemci (boş bırakılırsa Doğrulanamadı olur)" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0071e3] text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Modeli Kataloğa Ekle
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: DOĞRULANMIŞ FİYAT EKLE */}
          {tab === "pricing" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  {
                    action: "add_price",
                    phone_slug: priceSlug,
                    market_category: priceCat,
                    price_try: priceTry,
                    variant_label: priceVariant,
                    source_name: priceSource,
                    listing_url: priceUrl,
                    verification_status: "verified",
                    record_history: true,
                  },
                  `${priceSlug} için ${formatTRY(priceTry)} doğrulanmış fiyat ve geçmiş kaydı eklendi.`
                );
              }}
              className="surface-card rounded-2xl p-6 space-y-4 max-w-2xl text-xs"
            >
              <h2 className="text-base font-semibold">Doğrulanmış Fiyat & Geçmiş Noktası Ekle</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={priceSlug} onChange={(e) => setPriceSlug(e.target.value)} className="px-3 py-2.5 rounded-xl surface-subtle">
                  {data.phones.map((p) => (
                    <option key={p.slug} value={p.slug}>{p.name}</option>
                  ))}
                </select>
                <select value={priceCat} onChange={(e) => setPriceCat(e.target.value)} className="px-3 py-2.5 rounded-xl surface-subtle">
                  <option value="new_tr">Sıfır Türkiye Cihazı</option>
                  <option value="used_tr">İkinci El Türkiye</option>
                  <option value="refurbished">Yenilenmiş (12 Ay Garantili)</option>
                  <option value="abroad">Yurt Dışı Cihaz</option>
                </select>
                <input type="number" required value={priceTry} onChange={(e) => setPriceTry(Number(e.target.value))} placeholder="Fiyat (TL)" className="px-3 py-2.5 rounded-xl surface-subtle font-mono-num" />
                <input value={priceVariant} onChange={(e) => setPriceVariant(e.target.value)} placeholder="Varyant (ör. 256 GB)" className="px-3 py-2.5 rounded-xl surface-subtle" />
                <input value={priceSource} onChange={(e) => setPriceSource(e.target.value)} placeholder="Kaynak Adı (Akakçe, Cimri, Hepsiburada...)" className="px-3 py-2.5 rounded-xl surface-subtle" />
                <input value={priceUrl} onChange={(e) => setPriceUrl(e.target.value)} placeholder="Kaynak URL" className="px-3 py-2.5 rounded-xl surface-subtle" />
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0071e3] text-white font-semibold cursor-pointer">
                Doğrulanmış Fiyatı Kaydet
              </button>
            </form>
          )}

          {/* TAB 4: BENCHMARK EKLE */}
          {tab === "benchmarks" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  {
                    action: "add_benchmark",
                    phone_slug: benchSlug,
                    suite_name: benchSuite,
                    suite_version: benchVer,
                    metric_name: benchMetric,
                    score: benchScore,
                    source_name: "Admin Doğrulaması",
                  },
                  `${benchSuite} ${benchVer} benchmark sonucu kaydedildi.`
                );
              }}
              className="surface-card rounded-2xl p-6 space-y-4 max-w-2xl text-xs"
            >
              <h2 className="text-base font-semibold">Sürüm Etiketli Benchmark Ekle</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={benchSlug} onChange={(e) => setBenchSlug(e.target.value)} className="px-3 py-2.5 rounded-xl surface-subtle">
                  {data.phones.map((p) => (
                    <option key={p.slug} value={p.slug}>{p.name}</option>
                  ))}
                </select>
                <select value={benchSuite} onChange={(e) => setBenchSuite(e.target.value)} className="px-3 py-2.5 rounded-xl surface-subtle">
                  <option value="AnTuTu">AnTuTu</option>
                  <option value="Geekbench">Geekbench</option>
                  <option value="3DMark">3DMark</option>
                </select>
                <input value={benchVer} onChange={(e) => setBenchVer(e.target.value)} placeholder="Sürüm (v10 / v11 / v6)" className="px-3 py-2.5 rounded-xl surface-subtle font-mono-num" />
                <input value={benchMetric} onChange={(e) => setBenchMetric(e.target.value)} placeholder="Metrik (Toplam / Single-Core / Multi-Core)" className="px-3 py-2.5 rounded-xl surface-subtle" />
                <input type="number" value={benchScore} onChange={(e) => setBenchScore(Number(e.target.value))} placeholder="Skor" className="px-3 py-2.5 rounded-xl surface-subtle font-mono-num" />
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0071e3] text-white font-semibold cursor-pointer">
                Benchmark Kaydet
              </button>
            </form>
          )}

          {/* TAB 5: YORUM MODERASYONU */}
          {tab === "reviews" && (
            <div className="space-y-3">
              {data.reviews.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-[color:var(--text-secondary)]">
                  Moderasyon kuyruğunda henüz gerçek kullanıcı yorumu bulunmuyor.
                </div>
              ) : (
                data.reviews.map((r) => (
                  <div key={r.id} className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{r.title}</span>
                        <span className="px-2 py-0.5 rounded surface-subtle uppercase text-[10px]">
                          {r.moderation_status}
                        </span>
                      </div>
                      <p className="text-[color:var(--text-secondary)]">
                        {r.author_name} · {r.phone_slug} · {r.variant_label} · {r.rating_overall}/5
                      </p>
                      <p className="pt-1 text-sm">{r.body}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void postAction({ action: "moderate_review", review_id: r.id, status: "approved" }, "Yorum onaylandı.")}
                        className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Onayla
                      </button>
                      <button
                        type="button"
                        onClick={() => void postAction({ action: "moderate_review", review_id: r.id, status: "rejected" }, "Yorum reddedildi.")}
                        className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reddet
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 6: REHBER YAYINLA */}
          {tab === "guides" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await postAction(
                  {
                    action: "upsert_guide",
                    title: guideTitle,
                    category: guideCat,
                    excerpt: guideBody.slice(0, 140),
                    content_markdown: guideBody,
                    is_published: true,
                  },
                  "Rehber yayınlandı."
                );
                if (ok) {
                  setGuideTitle("");
                  setGuideBody("");
                }
              }}
              className="surface-card rounded-2xl p-6 space-y-3 max-w-2xl text-xs"
            >
              <h2 className="text-base font-semibold">Yeni Alım Rehberi Yayınla</h2>
              <input required value={guideTitle} onChange={(e) => setGuideTitle(e.target.value)} placeholder="Rehber Başlığı" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
              <input value={guideCat} onChange={(e) => setGuideCat(e.target.value)} placeholder="Kategori" className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
              <textarea required rows={6} value={guideBody} onChange={(e) => setGuideBody(e.target.value)} placeholder="Markdown içerik..." className="w-full px-3 py-2.5 rounded-xl surface-subtle" />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0071e3] text-white font-semibold cursor-pointer">
                Yayınla
              </button>
            </form>
          )}

          {/* TAB 7: FİYAT ADAPTÖRLERİ & ROBOTS.TXT */}
          {tab === "adapters" && (
            <div className="surface-card rounded-2xl overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="hairline-b text-[11px] uppercase text-[color:var(--text-secondary)]">
                    <th className="p-4">Kaynak</th>
                    <th className="p-4">Tür</th>
                    <th className="p-4">Durum</th>
                    <th className="p-4">robots.txt & Yasal Politika</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border-hairline)]">
                  {data.adapters.map((a) => (
                    <tr key={a.code}>
                      <td className="p-4 font-semibold">{a.name}</td>
                      <td className="p-4 font-mono-num">{a.source_type}</td>
                      <td className="p-4">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded font-medium",
                            a.status === "healthy"
                              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                              : a.status === "blocked_robots"
                              ? "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          )}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-4 text-[color:var(--text-secondary)]">
                        {a.policy_note} {a.error_message ? `(${a.error_message})` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 8: DEĞİŞİKLİK GEÇMİŞİ (ADMIN LOGS) */}
          {tab === "logs" && (
            <div className="surface-card rounded-2xl p-5 space-y-2.5">
              {data.logs.length === 0 ? (
                <p className="text-xs text-[color:var(--text-secondary)]">Henüz kaydedilmiş admin değişikliği yok.</p>
              ) : (
                data.logs.map((l) => (
                  <div key={l.id} className="surface-subtle rounded-xl p-3 text-xs flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono-num font-semibold text-[#0071e3]">{l.action}</span> ·{" "}
                      <span>{l.entity_type} ({l.entity_id})</span> — {l.reason}
                    </div>
                    <span className="text-[color:var(--text-secondary)] font-mono-num">
                      {l.admin_email} · {formatDateTR(l.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
