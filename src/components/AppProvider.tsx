"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Locale, UserProfile } from "@/types/phone";

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  clearCompare: () => void;
  user: UserProfile | null;
  backendMode: "supabase" | "local_sqlite";
  refreshUser: () => Promise<void>;
  favorites: string[];
  toggleFavorite: (slug: string) => Promise<{ ok: boolean; error?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [locale, setLocale] = useState<Locale>("tr");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [backendMode, setBackendMode] = useState<"supabase" | "local_sqlite">("local_sqlite");
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("pw_theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = savedTheme === "dark" || savedTheme === "light" ? savedTheme : prefersDark ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const savedCompare = localStorage.getItem("pw_compare");
    if (savedCompare) {
      try {
        const parsed = JSON.parse(savedCompare);
        if (Array.isArray(parsed)) setCompareSlugs(parsed.slice(0, 4));
      } catch {
        // ignore
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user ?? null);
      if (data.backend_mode) setBackendMode(data.backend_mode);
      if (data.user) {
        const accRes = await fetch("/api/account", { cache: "no-store" });
        if (accRes.ok) {
          const accData = await accRes.json();
          setFavorites((accData.favorites ?? []).map((f: { phone_slug: string }) => f.phone_slug));
        }
      } else {
        setFavorites([]);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      localStorage.setItem("pw_theme", next);
      return next;
    });
  }, []);

  const toggleCompare = useCallback((slug: string) => {
    setCompareSlugs((prev) => {
      const exists = prev.includes(slug);
      const next = exists ? prev.filter((s) => s !== slug) : [...prev.slice(-3), slug];
      localStorage.setItem("pw_compare", JSON.stringify(next));
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareSlugs([]);
    localStorage.removeItem("pw_compare");
  }, []);

  const toggleFavorite = useCallback(
    async (slug: string): Promise<{ ok: boolean; error?: string }> => {
      if (!user) {
        return { ok: false, error: "Favorilere eklemek için giriş yapmalısınız." };
      }
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_favorite", phone_slug: slug }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { ok: false, error: err.error || "İşlem başarısız." };
      }
      const data = await res.json();
      setFavorites((prev) =>
        data.favorited ? Array.from(new Set([...prev, slug])) : prev.filter((s) => s !== slug)
      );
      return { ok: true };
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        locale,
        setLocale,
        compareSlugs,
        toggleCompare,
        clearCompare,
        user,
        backendMode,
        refreshUser,
        favorites,
        toggleFavorite,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
