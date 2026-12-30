"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { clientRegister } from "@/lib/client-api";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, backendMode } = useApp();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const data = await clientRegister(fullName, email, password);
      if (!data.ok) {
        setError(data.error || "Kayıt başarısız.");
        return;
      }
      await refreshUser();
      if (data.mode === "local_sqlite") {
        router.push("/hesabim");
      } else {
        setNotice(data.verificationNotice || "Hesabınız oluşturuldu.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Ücretsiz Hesap Oluştur</h1>
        <p className="text-sm text-[color:var(--text-secondary)]">
          Mevcut cihazını kaydet, fiyat alarmı kur, karar raporlarını sakla ve gerçek kullanıcı deneyimini paylaş.
        </p>
      </div>

      {backendMode === "static_unconfigured" && (
        <div className="rounded-2xl p-4 text-xs border bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200 leading-relaxed">
          <strong>Supabase Bağlantısı Bekleniyor:</strong> Supabase projesi bağlandığında kullanıcı kaydı doğrudan Supabase Auth & PostgreSQL üzerinde açılır.
        </div>
      )}

      <form onSubmit={handleRegister} className="surface-card rounded-2xl p-6 space-y-4">
        <label className="block space-y-1 text-xs">
          <span className="font-medium">Ad Soyad</span>
          <input
            id="register-name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ör: Ahmet Yılmaz"
            className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-medium">E-posta Adresi</span>
          <input
            id="register-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@eposta.com"
            className="w-full px-3.5 py-2.5 rounded-xl surface-subtle text-sm"
          />
        </label>

        <label className="block space-y-1 text-xs">
          <span className="font-medium">Şifre (En az 8 karakter)</span>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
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
        {notice && (
          <div className="text-xs px-3 py-2 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
            {notice}
          </div>
        )}

        <button
          type="submit"
          id="register-submit-btn"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> {loading ? "Hesap oluşturuluyor..." : "Kayıt Ol"}
        </button>

        <div className="text-center text-xs pt-2">
          Zaten hesabın var mı?{" "}
          <Link href="/giris" className="font-semibold text-[#0071e3] hover:underline">
            Giriş Yap
          </Link>
        </div>
      </form>
    </div>
  );
}
