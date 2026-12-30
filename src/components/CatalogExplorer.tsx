"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Filter, RotateCcw, Search } from "lucide-react";
import type { Brand, PhoneFullRecord } from "@/types/phone";
import { PhoneCard } from "./PhoneCard";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";

export function CatalogExplorer({
  initialPhones,
  brands,
  initialBrand = "",
  initialQuery = "",
}: {
  initialPhones: PhoneFullRecord[];
  brands: Brand[];
  initialBrand?: string;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [brand, setBrand] = useState(initialBrand);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const b = sp.get("brand");
    const q = sp.get("q");
    if (b) setBrand(b);
    if (q) setQuery(q);
  }, []);
  const [os, setOs] = useState("");
  const [segment, setSegment] = useState("");
  const [minYear, setMinYear] = useState(0);
  const [maxPrice, setMaxPrice] = useState(0);
  const [minHz, setMinHz] = useState(0);
  const [minRam, setMinRam] = useState(0);
  const [minBattery, setMinBattery] = useState(0);
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [onlyOfficialTr, setOnlyOfficialTr] = useState(false);
  const [onlyTelephoto, setOnlyTelephoto] = useState(false);
  const [sort, setSort] = useState("recommended");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = initialPhones.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.brand_name} ${p.series ?? ""} ${p.specs.chipset ?? ""} ${p.model_code ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (brand && p.brand_slug !== brand) return false;
      if (os && p.os_family !== os) return false;
      if (segment && p.segment !== segment) return false;
      if (minYear > 0 && p.release_year < minYear) return false;
      if (minHz > 0 && (p.specs.refresh_rate_hz ?? 0) < minHz) return false;
      if (minRam > 0 && Math.max(...(p.specs.ram_options_gb ?? [0])) < minRam) return false;
      if (minBattery > 0 && (p.specs.battery_mah ?? 0) < minBattery) return false;
      if (onlyOfficialTr && !p.official_tr_sold) return false;
      if (onlyTelephoto && !p.specs.telephoto_camera && !p.specs.periscope_camera) return false;
      const price = getAnyVerifiedTrPrice(p);
      if (onlyPriced && price === null) return false;
      if (maxPrice > 0 && (price === null || price > maxPrice)) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      const pa = getAnyVerifiedTrPrice(a);
      const pb = getAnyVerifiedTrPrice(b);
      if (sort === "price_asc") return (pa ?? 9999999) - (pb ?? 9999999);
      if (sort === "price_desc") return (pb ?? 0) - (pa ?? 0);
      if (sort === "fp_desc") return (b.scores.overall_fp ?? 0) - (a.scores.overall_fp ?? 0);
      if (sort === "gaming_desc") return b.scores.gaming - a.scores.gaming;
      if (sort === "camera_desc") return b.scores.camera - a.scores.camera;
      if (sort === "battery_desc") return b.scores.battery - a.scores.battery;
      if (sort === "longevity_desc") return (b.software_support.expected_eol_year ?? 0) - (a.software_support.expected_eol_year ?? 0);
      if (sort === "newest") return b.release_year - a.release_year;
      return ((pb !== null ? 20 : 0) + b.scores.daily) - ((pa !== null ? 20 : 0) + a.scores.daily);
    });

    return list;
  }, [
    initialPhones,
    query,
    brand,
    os,
    segment,
    minYear,
    maxPrice,
    minHz,
    minRam,
    minBattery,
    onlyPriced,
    onlyOfficialTr,
    onlyTelephoto,
    sort,
  ]);

  const resetFilters = () => {
    setQuery("");
    setBrand("");
    setOs("");
    setSegment("");
    setMinYear(0);
    setMaxPrice(0);
    setMinHz(0);
    setMinRam(0);
    setMinBattery(0);
    setOnlyPriced(false);
    setOnlyOfficialTr(false);
    setOnlyTelephoto(false);
    setSort("recommended");
  };

  return (
    <div className="space-y-6">
      {/* Search + Sort Bar */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[color:var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="catalog-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Model, marka, işlemci veya seri ara (ör. iPhone 17, Snapdragon 8 Elite, POCO)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm surface-subtle focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>

          <select
            id="catalog-sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-sm surface-subtle focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          >
            <option value="recommended">Önerilen Sıralama</option>
            <option value="fp_desc">En Yüksek Fiyat/Performans</option>
            <option value="price_asc">Fiyat: Artan (Doğrulanmış)</option>
            <option value="price_desc">Fiyat: Azalan (Doğrulanmış)</option>
            <option value="gaming_desc">Oyun Performansı</option>
            <option value="camera_desc">Kamera Performansı</option>
            <option value="battery_desc">Batarya Ömrü</option>
            <option value="longevity_desc">En Uzun Güncelleme Ömrü</option>
            <option value="newest">En Yeni Çıkış Yılı</option>
          </select>
        </div>

        {/* Multi-Facet Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            aria-label="Marka filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value="">Tüm Markalar ({brands.length})</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={os}
            onChange={(e) => setOs(e.target.value)}
            aria-label="İşletim sistemi filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value="">Tüm Sistemler</option>
            <option value="iOS">iOS</option>
            <option value="Android">Android</option>
            <option value="HarmonyOS">HarmonyOS / EMUI</option>
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label="Maksimum bütçe filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value={0}>Maksimum Fiyat</option>
            <option value={25000}>25.000 TL altı</option>
            <option value={40000}>40.000 TL altı</option>
            <option value={60000}>60.000 TL altı</option>
            <option value={95000}>95.000 TL altı</option>
            <option value={130000}>130.000 TL altı</option>
          </select>

          <select
            value={minYear}
            onChange={(e) => setMinYear(Number(e.target.value))}
            aria-label="Çıkış yılı filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value={0}>Tüm Çıkış Yılları</option>
            <option value={2026}>2026 Modelleri</option>
            <option value={2025}>2025 ve sonrası</option>
            <option value={2024}>2024 ve sonrası</option>
            <option value={2023}>2023 ve sonrası</option>
          </select>

          <select
            value={minHz}
            onChange={(e) => setMinHz(Number(e.target.value))}
            aria-label="Ekran yenileme hızı filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value={0}>Tüm Ekran Hz</option>
            <option value={120}>120 Hz ve üzeri</option>
            <option value={144}>144 Hz ve üzeri</option>
          </select>

          <select
            value={minRam}
            onChange={(e) => setMinRam(Number(e.target.value))}
            aria-label="Minimum RAM filtresi"
            className="px-3 py-2 rounded-xl text-xs surface-subtle"
          >
            <option value={0}>Tüm RAM</option>
            <option value={8}>8 GB ve üzeri</option>
            <option value={12}>12 GB ve üzeri</option>
            <option value={16}>16 GB ve üzeri</option>
          </select>
        </div>

        {/* Toggle Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPriced}
                onChange={(e) => setOnlyPriced(e.target.checked)}
                className="accent-[#0071e3]"
              />
              Yalnızca Doğrulanmış TR Fiyatlılar
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyOfficialTr}
                onChange={(e) => setOnlyOfficialTr(e.target.checked)}
                className="accent-[#0071e3]"
              />
              Türkiye Resmi Satış
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyTelephoto}
                onChange={(e) => setOnlyTelephoto(e.target.checked)}
                className="accent-[#0071e3]"
              />
              Optik Telefoto / Periskop
            </label>
            <select
              value={minBattery}
              onChange={(e) => setMinBattery(Number(e.target.value))}
              className="px-2 py-1 rounded-lg surface-subtle text-xs"
            >
              <option value={0}>Tüm Pil</option>
              <option value={5000}>5000 mAh+</option>
              <option value={6000}>6000 mAh+</option>
            </select>
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="px-2 py-1 rounded-lg surface-subtle text-xs"
            >
              <option value="">Tüm Segmentler</option>
              <option value="entry">Giriş</option>
              <option value="budget">Uygun Fiyatlı</option>
              <option value="midrange">Orta Segment</option>
              <option value="upper_midrange">Üst-Orta</option>
              <option value="flagship">Amiral Gemisi</option>
              <option value="ultra_flagship">Ultra Amiral</option>
              <option value="gaming">Oyun Odaklı</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--text-secondary)] hover:text-[#0071e3] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Filtreleri Sıfırla
          </button>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-[color:var(--text-secondary)] flex items-center gap-1.5">
          <Filter className="w-4 h-4" />
          <strong className="text-[color:var(--text-primary)] font-mono-num">{filtered.length}</strong> model listeleniyor
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <p className="text-base font-medium">Seçtiğiniz filtrelere uyan telefon bulunamadı.</p>
          <p className="text-sm text-[color:var(--text-secondary)]">
            Fiyat veya donanım filtrelerini gevşeterek tüm 25 markayı tekrar arayabilirsiniz.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0071e3] text-white cursor-pointer"
          >
            Tüm Filtreleri Temizle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((phone) => (
            <PhoneCard key={phone.slug} phone={phone} />
          ))}
        </div>
      )}
    </div>
  );
}
