"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { clientLogin, clientResetPassword } from "@/lib/client-api";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, backendMode } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await clientLogin(email, password);
      if (!data.ok) {
        setError(data.error || "Giriş başarısız.");
        return;
      }
      await refreshUser();
      router.push(data.user?.role === "admin" ? "/admin" : "/hesabim");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    const d = await clientResetPassword(resetEmail, resetNewPw || undefined);
    setResetMsg(d.message);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Hesabına Giriş Yap</h1>
        <p className="text-sm text-[color:var(--text-secondary)]">
          Karar raporlarını, favorilerini ve fiyat alarmlarını her cihazdan yönet.
        </p>
      </div>

      {backendMode === "static_unconfigured" && (
        <div className="rounded-2xl p-4 text-xs border bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200 leading-relaxed">
          <strong>Supabase Bağlantısı Bekleniyor:</strong> GitHub Pages üzerinde gerçek kullanıcı girişi ve veritabanı kaydı için <code className="font-mono-num">NEXT_PUBLIC_SUPABASE_URL</code> ve <code className="font-mono-num">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> değişkenleri bağlandığında bu form doğrudan Supabase Auth ile çalışır.
        </div>
      )}

      <form onSubmit={handleLogin} className="surface-card rounded-2xl p-6 space-y-4">
        <label className="block space-y-1 text-xs">
          <span className="font-medium">E-posta Adresi</span>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@eposta.com"
            className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-medium">Şifre</span>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
          />
        </label>

        {error && (
          <div className="text-xs px-3 py-2 rounded-lg bg-rose-500/12 text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          id="login-submit-btn"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <LogIn className="w-4 h-4" /> {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
        </button>

        <div className="flex items-center justify-between text-xs pt-2">
          <button
            type="button"
            onClick={() => setResetOpen((v) => !v)}
            className="text-[color:var(--text-secondary)] hover:text-[#0071e3] cursor-pointer"
          >
            Şifremi unuttum
          </button>
          <Link href="/kayit" className="font-semibold text-[#0071e3] hover:underline">
            Yeni Hesap Oluştur →
          </Link>
        </div>
      </form>

      {resetOpen && (
        <form onSubmit={handleReset} className="surface-card rounded-2xl p-5 space-y-3 text-xs">
          <div className="font-semibold flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-[#0071e3]" /> Şifre Sıfırlama
          </div>
          <input
            type="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="Kayıtlı e-posta adresiniz"
            className="w-full px-3 py-2 rounded-lg surface-subtle"
          />
          {backendMode === "local_sqlite" && (
            <input
              type="password"
              minLength={8}
              value={resetNewPw}
              onChange={(e) => setResetNewPw(e.target.value)}
              placeholder="Yeni şifreniz (Yerel SQLite modu — en az 8 karakter)"
              className="w-full px-3 py-2 rounded-lg surface-subtle"
            />
          )}
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] font-semibold cursor-pointer">
            Şifreyi Sıfırla
          </button>
          {resetMsg && <p className="text-[#0071e3]">{resetMsg}</p>}
        </form>
      )}

      {backendMode === "local_sqlite" && (
        <div className="surface-subtle rounded-2xl p-4 text-xs text-[color:var(--text-secondary)] space-y-1.5">
          <div className="font-semibold text-[color:var(--text-primary)]">
            Yerel SQLite Geliştirme Modu Aktif
          </div>
          <p>
            Yönetici panelini (<code className="font-mono-num">/admin</code>) yerel test etmek için:
          </p>
          <p className="font-mono-num text-[11px] text-[color:var(--text-primary)]">
            admin@phonewise.local / PhoneWiseAdmin2026!
          </p>
        </div>
      )}
    </div>
  );
}
