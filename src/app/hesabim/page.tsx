"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  Compass,
  Heart,
  LogOut,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateTR, formatTRY } from "@/lib/utils";
import type { PhoneFullRecord } from "@/types/phone";

interface AccountBundle {
  favorites: Array<{ phone_slug: string; created_at: string }>;
  alerts: Array<{ id: string; phone_slug: string; market_category: string; target_price_try: number; created_at: string }>;
  devices: Array<{ id: string; phone_slug: string | null; custom_device_name: string | null; storage_gb: number | null; battery_health_pct: number | null; purchase_year: number | null; is_current: boolean }>;
  budgets: Array<{ id: string; title: string; ideal_budget_try: number | null; max_budget_try: number; payment_method: string | null }>;
  comparisons: Array<{ id: string; title: string; phone_slugs: string[]; created_at: string }>;
  recommendations: Array<{ id: string; verdict_title: string; current_phone_slug: string | null; recommended_phone_slug: string | null; created_at: string }>;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, backendMode, refreshUser } = useApp();
  const [bundle, setBundle] = useState<AccountBundle | null>(null);
  const [phones, setPhones] = useState<PhoneFullRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Add Device Form
  const [devSlug, setDevSlug] = useState("apple-iphone-15-pro");
  const [devStorage, setDevStorage] = useState(256);
  const [devBat, setDevBat] = useState(87);
  const [devYear, setDevYear] = useState(2024);

  // Add Budget Form
  const [budTitle, setBudTitle] = useState("2026 Telefon Bütçem");
  const [budIdeal, setBudIdeal] = useState(40000);
  const [budMax, setBudMax] = useState(55000);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, phRes] = await Promise.all([
        fetch("/api/account", { cache: "no-store" }),
        fetch("/api/phones", { cache: "no-store" }),
      ]);
      if (accRes.ok) {
        setBundle(await accRes.json());
      } else {
        setBundle(null);
      }
      if (phRes.ok) {
        const pd = await phRes.json();
        setPhones(pd.phones || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, user]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    router.push("/");
  };

  const handleVerifyLocal = async () => {
    const res = await fetch("/api/auth/verify-local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_email" }),
    });
    const d = await res.json();
    setStatusMsg(d.message);
    await refreshUser();
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_device",
        phone_slug: devSlug,
        storage_gb: devStorage,
        battery_health_pct: devBat,
        purchase_year: devYear,
        is_current: true,
      }),
    });
    if (res.ok) {
      setStatusMsg("Cihaz profilinize ve değişim geçmişinize eklendi.");
      void loadData();
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_budget",
        title: budTitle,
        ideal_budget_try: budIdeal,
        max_budget_try: budMax,
      }),
    });
    if (res.ok) {
      setStatusMsg("Bütçe planınız kaydedildi.");
      void loadData();
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_alert", alert_id: alertId }),
    });
    void loadData();
  };

  const phoneName = (slug: string | null) =>
    phones.find((p) => p.slug === slug)?.name || slug || "Belirtilmedi";

  if (!loading && !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-semibold">Hesabınıza Giriş Yapın</h1>
        <p className="text-sm text-[color:var(--text-secondary)]">
          Karar testlerinizi, fiyat alarmlarınızı, bütçenizi ve favori cihazlarınızı saklamak için oturum açın.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/giris" className="px-5 py-2.5 rounded-xl bg-[#0071e3] text-white text-sm font-semibold">
            Giriş Yap
          </Link>
          <Link href="/kayit" className="px-5 py-2.5 rounded-xl surface-card text-sm font-semibold">
            Kayıt Ol
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{user?.full_name}</h1>
            <span className="text-[11px] px-2 py-0.5 rounded surface-subtle uppercase font-mono-num">
              {user?.role}
            </span>
            {user?.email_verified ? (
              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" /> E-posta Doğrulandı
              </span>
            ) : (
              <button
                type="button"
                onClick={handleVerifyLocal}
                className="text-[11px] px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium cursor-pointer"
              >
                E-postayı Doğrula ({backendMode === "local_sqlite" ? "Yerel Mod" : "E-posta"})
              </button>
            )}
          </div>
          <p className="text-xs text-[color:var(--text-secondary)]">{user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          {user?.role === "admin" && (
            <Link href="/admin" className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b]">
              Admin Paneli
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium surface-subtle hover:text-rose-500 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Çıkış Yap
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="text-xs px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {bundle && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mevcut Cihaz & Değişim Geçmişi */}
          <section className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#0071e3]" /> Cihazlarım ve Değişim Geçmişi
            </h2>
            {bundle.devices.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">Henüz kayıtlı cihazınız yok.</p>
            ) : (
              <div className="space-y-2">
                {bundle.devices.map((d) => (
                  <div key={d.id} className="surface-subtle rounded-xl p-3 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-semibold">
                        {d.phone_slug ? phoneName(d.phone_slug) : d.custom_device_name}
                      </span>
                      {d.is_current && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-[#0071e3]/15 text-[#0071e3] text-[10px]">
                          Mevcut
                        </span>
                      )}
                      <div className="text-[color:var(--text-secondary)] mt-0.5 font-mono-num">
                        {d.storage_gb ? `${d.storage_gb} GB · ` : ""}
                        {d.battery_health_pct ? `Pil %${d.battery_health_pct} · ` : ""}
                        {d.purchase_year ?? ""}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveDevice} className="pt-3 hairline-t space-y-2.5 text-xs">
              <div className="font-medium">Yeni / Mevcut Cihaz Kaydet</div>
              <select
                value={devSlug}
                onChange={(e) => setDevSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-lg surface-subtle"
              >
                {phones.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" value={devStorage} onChange={(e) => setDevStorage(Number(e.target.value))} placeholder="GB" className="px-2.5 py-1.5 rounded-lg surface-subtle font-mono-num" />
                <input type="number" value={devBat} onChange={(e) => setDevBat(Number(e.target.value))} placeholder="Pil %" className="px-2.5 py-1.5 rounded-lg surface-subtle font-mono-num" />
                <input type="number" value={devYear} onChange={(e) => setDevYear(Number(e.target.value))} placeholder="Yıl" className="px-2.5 py-1.5 rounded-lg surface-subtle font-mono-num" />
              </div>
              <button type="submit" className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#0071e3] text-white font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Cihazı Kaydet
              </button>
            </form>
          </section>

          {/* Bütçe Planları */}
          <section className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-600" /> Bütçe Planlarım
            </h2>
            {bundle.budgets.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">Henüz kayıtlı bütçe planınız yok.</p>
            ) : (
              <div className="space-y-2">
                {bundle.budgets.map((b) => (
                  <div key={b.id} className="surface-subtle rounded-xl p-3 flex justify-between text-xs">
                    <span className="font-semibold">{b.title}</span>
                    <span className="font-mono-num">
                      İdeal: {formatTRY(b.ideal_budget_try)} · Maks: <strong>{formatTRY(b.max_budget_try)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveBudget} className="pt-3 hairline-t space-y-2.5 text-xs">
              <div className="font-medium">Yeni Bütçe Oluştur</div>
              <input type="text" value={budTitle} onChange={(e) => setBudTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg surface-subtle" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={budIdeal} onChange={(e) => setBudIdeal(Number(e.target.value))} placeholder="İdeal TL" className="px-2.5 py-1.5 rounded-lg surface-subtle font-mono-num" />
                <input type="number" value={budMax} onChange={(e) => setBudMax(Number(e.target.value))} placeholder="Maks TL" className="px-2.5 py-1.5 rounded-lg surface-subtle font-mono-num" />
              </div>
              <button type="submit" className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#0071e3] text-white font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Bütçeyi Kaydet
              </button>
            </form>
          </section>

          {/* Kaydedilen Karar Raporları */}
          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#0071e3]" /> Kayıtlı Karar Testi Raporlarım ({bundle.recommendations.length})
            </h2>
            {bundle.recommendations.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">
                Henüz kaydedilmiş karar raporunuz yok. <Link href="/karar-testi" className="text-[#0071e3] underline">Karar Testini Başlatın</Link>.
              </p>
            ) : (
              <div className="space-y-2">
                {bundle.recommendations.map((r) => (
                  <div key={r.id} className="surface-subtle rounded-xl p-3 text-xs space-y-1">
                    <div className="font-semibold">{r.verdict_title}</div>
                    <div className="text-[color:var(--text-secondary)]">
                      {r.current_phone_slug ? `Mevcut: ${phoneName(r.current_phone_slug)} · ` : ""}
                      {r.recommended_phone_slug ? `Öneri: ${phoneName(r.recommended_phone_slug)} · ` : ""}
                      {formatDateTR(r.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Fiyat Alarmları */}
          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" /> Fiyat Alarmlarım ({bundle.alerts.length})
            </h2>
            {bundle.alerts.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">
                Aktif fiyat alarmı yok. Herhangi bir telefonun detay sayfasından hedef fiyat belirleyebilirsiniz.
              </p>
            ) : (
              <div className="space-y-2">
                {bundle.alerts.map((a) => (
                  <div key={a.id} className="surface-subtle rounded-xl p-3 flex items-center justify-between text-xs">
                    <div>
                      <Link href={`/telefon/${a.phone_slug}`} className="font-semibold hover:text-[#0071e3]">
                        {phoneName(a.phone_slug)}
                      </Link>
                      <div className="font-mono-num text-[color:var(--text-secondary)]">
                        Hedef: {formatTRY(a.target_price_try)}
                      </div>
                    </div>
                    <button type="button" onClick={() => void handleDeleteAlert(a.id)} className="text-rose-500 p-1 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Favoriler */}
          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" /> Favori Telefonlarım ({bundle.favorites.length})
            </h2>
            {bundle.favorites.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">Favori listeniz boş.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {bundle.favorites.map((f) => (
                  <Link key={f.phone_slug} href={`/telefon/${f.phone_slug}`} className="px-3 py-1.5 rounded-xl surface-subtle text-xs font-medium hover:text-[#0071e3]">
                    {phoneName(f.phone_slug)}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Kayıtlı Karşılaştırmalar */}
          <section className="surface-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#0071e3]" /> Kayıtlı Karşılaştırmalarım ({bundle.comparisons.length})
            </h2>
            {bundle.comparisons.length === 0 ? (
              <p className="text-xs text-[color:var(--text-secondary)]">Henüz kayıtlı karşılaştırma yok.</p>
            ) : (
              <div className="space-y-2">
                {bundle.comparisons.map((c) => (
                  <Link
                    key={c.id}
                    href={`/karsilastir?phones=${c.phone_slugs.join(",")}`}
                    className="block surface-subtle rounded-xl p-3 text-xs hover:border-[#0071e3]"
                  >
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-[color:var(--text-secondary)]">{formatDateTR(c.created_at)}</div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
