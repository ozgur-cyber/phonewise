"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Locale, UserProfile } from "@/types/phone";
import {
  clientAccountMutation,
  clientGetAccountBundle,
  clientGetSession,
} from "@/lib/client-api";

export type BackendMode = "supabase" | "local_sqlite" | "static_unconfigured";

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  clearCompare: () => void;
  user: UserProfile | null;
  backendMode: BackendMode;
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
  const [backendMode, setBackendMode] = useState<BackendMode>("local_sqlite");
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("pw_theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : prefersDark
        ? "dark"
        : "light";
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
      const sess = await clientGetSession();
      setUser(sess.user);
      setBackendMode(sess.backendMode);
      if (sess.user) {
        const bundle = await clientGetAccountBundle(sess.user.id);
        setFavorites((bundle?.favorites ?? []).map((f: { phone_slug: string }) => f.phone_slug));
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
      const res = await clientAccountMutation(user.id, {
        action: "toggle_favorite",
        phone_slug: slug,
      });
      if (!res.ok) return { ok: false, error: res.error || "İşlem başarısız." };
      setFavorites((prev) =>
        res.favorited ? Array.from(new Set([...prev, slug])) : prev.filter((s) => s !== slug)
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
