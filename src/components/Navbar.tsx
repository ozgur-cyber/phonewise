"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Compass,
  Gamepad2,
  Globe,
  Menu,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  User,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/karar-testi", label: "Karar Testi", icon: Compass },
  { href: "/telefonlar", label: "Telefonlar", icon: Smartphone },
  { href: "/karsilastir", label: "Karşılaştır", icon: ArrowLeftRight },
  { href: "/oyun-performansi", label: "Oyun", icon: Gamepad2 },
  { href: "/yurt-disi-imei", label: "Yurt Dışı & IMEI", icon: Globe },
  { href: "/ikinci-el-degerleme", label: "Değerleme", icon: ShieldCheck },
  { href: "/danisman", label: "Danışman", icon: Sparkles },
  { href: "/rehberler", label: "Rehberler", icon: null },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, compareSlugs, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[color:var(--bg-canvas)]/88 hairline-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="w-8 h-8 rounded-lg bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] flex items-center justify-center font-semibold text-sm tracking-tight transition-transform group-hover:scale-105">
            PW
          </span>
          <div className="leading-tight">
            <span className="font-semibold text-[15px] tracking-tight block">PhoneWise</span>
            <span className="text-[11px] text-[color:var(--text-secondary)] hidden sm:block">
              Bilinçli Telefon Danışmanı
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Ana Menü">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap flex items-center gap-1.5",
                  active
                    ? "bg-[color:var(--bg-subtle)] text-[color:var(--text-primary)]"
                    : "text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-subtle)]/60"
                )}
              >
                {item.label}
                {item.href === "/karsilastir" && compareSlugs.length > 0 && (
                  <span className="font-mono-num text-[11px] px-1.5 py-0.2 rounded-full bg-[#0071e3] text-white">
                    {compareSlugs.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
            className="w-9 h-9 rounded-lg surface-subtle flex items-center justify-center text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium surface-subtle hover:border-[#0071e3]/50 transition-colors"
            >
              Yönetim
            </Link>
          )}

          {user ? (
            <Link
              href="/hesabim"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] hover:opacity-90 transition-opacity"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline max-w-[110px] truncate">{user.full_name}</span>
            </Link>
          ) : (
            <Link
              href="/giris"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium bg-[#0071e3] hover:bg-[#0062c4] text-white transition-colors"
            >
              Giriş Yap
            </Link>
          )}

          <button
            type="button"
            id="mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menüyü aç/kapat"
            className="lg:hidden w-9 h-9 rounded-lg surface-subtle flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="lg:hidden hairline-t bg-[color:var(--bg-surface)] px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium",
                  active ? "bg-[color:var(--bg-subtle)] text-[color:var(--text-primary)]" : "text-[color:var(--text-secondary)]"
                )}
              >
                <span>{item.label}</span>
                {item.href === "/karsilastir" && compareSlugs.length > 0 && (
                  <span className="font-mono-num text-xs px-2 py-0.5 rounded-full bg-[#0071e3] text-white">
                    {compareSlugs.length}
                  </span>
                )}
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#0071e3]"
            >
              Admin Yönetim Paneli
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
