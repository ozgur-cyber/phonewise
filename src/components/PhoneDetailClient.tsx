"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Check,
  ExternalLink,
  Gamepad2,
  Globe,
  Heart,
  MessageSquarePlus,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PhoneFullRecord, RegulatoryConstants, UserReview } from "@/types/phone";
import {
  cn,
  displaySpec,
  formatDateTR,
  formatNumberTR,
  formatTRY,
  formatUSD,
  getPriceFreshness,
  productionStatusLabelTR,
  segmentLabelTR,
} from "@/lib/utils";
import {
  calculateAbroadTotalCost,
  estimateSecondHandValue,
  getAnyVerifiedTrPrice,
} from "@/lib/engines/pricing";
import { DEVICE_CONDITIONS } from "@/lib/data/brands-and-reference";
import { PhoneVisual } from "./PhoneCard";
import { useApp } from "./AppProvider";

type PriceTab = "new_tr" | "used_tr" | "refurbished" | "abroad";

export function PhoneDetailClient({
  phone,
  initialReviews,
  regulatory,
}: {
  phone: PhoneFullRecord;
  initialReviews: UserReview[];
  regulatory: RegulatoryConstants;
}) {
  const { user, compareSlugs, toggleCompare, favorites, toggleFavorite } = useApp();
  const inCompare = compareSlugs.includes(phone.slug);
  const isFav = favorites.includes(phone.slug);

  const [priceTab, setPriceTab] = useState<PriceTab>("new_tr");
  const [chartCurrency, setChartCurrency] = useState<"TRY" | "USD">("TRY");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Price Alert State
  const [showAlertBox, setShowAlertBox] = useState(false);
  const verifiedNewPrice = getAnyVerifiedTrPrice(phone);
  const [alertTarget, setAlertTarget] = useState(
    verifiedNewPrice ? Math.round(verifiedNewPrice * 0.9) : 35000
  );

  // Inline Second-Hand Estimator State
  const [usedCond, setUsedCond] = useState<string>("used_very_clean");
  const [usedBattery, setUsedBattery] = useState(88);
  const [usedStorage, setUsedStorage] = useState(phone.specs.storage_options_gb?.[0] ?? 256);
  const [usedWarranty, setUsedWarranty] = useState(true);
  const [usedBox, setUsedBox] = useState(true);
  const [usedReplaced, setUsedReplaced] = useState(false);

  // Inline Abroad Calculator State
  const [abroadUsd, setAbroadUsd] = useState(phone.launch_msrp_usd ?? 999);
  const [abroadRate, setAbroadRate] = useState(regulatory.usd_try_reference);
  const [use2027Fee, setUse2027Fee] = useState(false);

  // Real User Review Form State
  const [reviews, setReviews] = useState<UserReview[]>(initialReviews);
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revVariant, setRevVariant] = useState(
    phone.variants[0] ? `${phone.variants[0].storage_gb} GB / ${phone.variants[0].ram_gb ?? "?"} GB` : "256 GB"
  );
  const [revMonths, setRevMonths] = useState(6);
  const [revScenario, setRevScenario] = useState("Günlük kullanım + sosyal medya");
  const [revOverall, setRevOverall] = useState(4);
  const [revBattery, setRevBattery] = useState(4);
  const [revThermals, setRevThermals] = useState(4);
  const [revCamera, setRevCamera] = useState(4);
  const [revGaming, setRevGaming] = useState(4);
  const [revMsg, setRevMsg] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  const usedEstimate = useMemo(
    () =>
      estimateSecondHandValue({
        phone,
        storageGb: usedStorage,
        batteryHealthPct: usedBattery,
        conditionCode: usedCond,
        hasWarranty: usedWarranty,
        warrantyMonthsLeft: usedWarranty ? 12 : 0,
        hasBoxAndInvoice: usedBox,
        sellerType: "individual",
        hasReplacedPart: usedReplaced,
        replacedPartType: usedReplaced ? "screen_original" : "none",
      }),
    [phone, usedStorage, usedBattery, usedCond, usedWarranty, usedBox, usedReplaced]
  );

  const abroadCalc = useMemo(
    () =>
      calculateAbroadTotalCost(
        {
          foreignPriceAmount: abroadUsd,
          currency: "USD",
          exchangeRateToTry: abroadRate,
          use2027ProjectedFee: use2027Fee,
          includeTrtBandrol: true,
          extraCostsTry: 0,
          trEquivalentPriceTry: verifiedNewPrice,
        },
        regulatory
      ),
    [abroadUsd, abroadRate, use2027Fee, verifiedNewPrice, regulatory]
  );

  const chartData = useMemo(
    () =>
      phone.price_history.map((h) => ({
        date: formatDateTR(h.recorded_at),
        value:
          chartCurrency === "TRY"
            ? h.price_try
            : h.usd_try_rate
            ? Math.round(h.price_try / h.usd_try_rate)
            : Math.round(h.price_try / regulatory.usd_try_reference),
        source: h.source_name,
      })),
    [phone.price_history, chartCurrency, regulatory.usd_try_reference]
  );

  const handleSaveCurrentDevice = async () => {
    if (!user) {
      setActionMsg("Mevcut telefonunuzu kaydetmek için giriş yapmalısınız.");
      return;
    }
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_device",
        phone_slug: phone.slug,
        ram_gb: phone.specs.ram_options_gb?.[0] ?? null,
        storage_gb: phone.specs.storage_options_gb?.[0] ?? null,
        purchase_year: phone.release_year,
        battery_health_pct: 90,
        is_current: true,
      }),
    });
    if (res.ok) {
      setActionMsg(`${phone.name} mevcut telefonunuz olarak profilinize kaydedildi.`);
    } else {
      setActionMsg("Kaydetme sırasında hata oluştu.");
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setActionMsg("Fiyat alarmı kurmak için giriş yapmalısınız.");
      return;
    }
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_alert",
        phone_slug: phone.slug,
        target_price_try: alertTarget,
        market_category: "new_tr",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setActionMsg(`${formatTRY(alertTarget)} hedefi için fiyat alarmı oluşturuldu.`);
      setShowAlertBox(false);
    } else {
      setActionMsg(data.error || "Alarm oluşturulamadı.");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_slug: phone.slug,
          variant_label: revVariant,
          ownership_months: Number(revMonths),
          usage_scenario: revScenario,
          title: revTitle,
          body: revBody,
          rating_overall: revOverall,
          rating_battery: revBattery,
          rating_thermals: revThermals,
          rating_camera: revCamera,
          rating_gaming: revGaming,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevMsg(data.error || "Yorum gönderilemedi.");
      } else {
        setRevMsg(data.message);
        setReviews((prev) => [data.review, ...prev]);
        setRevTitle("");
        setRevBody("");
      }
    } finally {
      setRevSubmitting(false);
    }
  };

  const s = phone.specs;
  const sw = phone.software_support;

  const specGroups: Array<{ title: string; rows: Array<[string, string]> }> = [
    {
      title: "Genel Özellikler & Yazılım Desteği",
      rows: [
        ["Marka / Seri", `${phone.brand_name}${phone.series ? ` · ${phone.series}` : ""}`],
        ["Model Kodu", displaySpec(phone.model_code)],
        ["Çıkış Tarihi", phone.release_date ? formatDateTR(phone.release_date) : String(phone.release_year)],
        ["Üretim Durumu", productionStatusLabelTR(phone.production_status)],
        ["Lansman Fiyatı (Global MSRP)", formatUSD(phone.launch_msrp_usd)],
        ["İşletim Sistemi", `${phone.os_family} (Çıkış: ${displaySpec(phone.initial_os_version)} · Güncel: ${displaySpec(phone.current_os_version)})`],
        ["Büyük OS Güncelleme Desteği", displaySpec(sw.os_upgrade_years, "yıl")],
        ["Güvenlik Güncellemesi", `${displaySpec(sw.security_update_years, "yıl")}${sw.expected_eol_year ? ` (Tahmini son: ${sw.expected_eol_year})` : ""}`],
        ["Türkiye & Global Farklılıkları", displaySpec(phone.tr_vs_global_differences)],
      ],
    },
    {
      title: "İşlemci, Bellek ve Termal Performans",
      rows: [
        ["İşlemci (SoC)", displaySpec(s.chipset)],
        ["CPU Mimarisi / Çekirdek", `${displaySpec(s.cpu_architecture)} · ${displaySpec(s.cpu_core_count, "çekirdek")}`],
        ["Çekirdek Dağılımı", displaySpec(s.cpu_cores_detail)],
        ["Üretim Teknolojisi / Maks. Frekans", `${displaySpec(s.process_node_nm)} · ${displaySpec(s.max_clock_ghz, "GHz")}`],
        ["GPU / Donanımsal Ray Tracing", `${displaySpec(s.gpu_model)} · Ray Tracing: ${displaySpec(s.gpu_ray_tracing)}`],
        ["NPU ve Yapay Zekâ", displaySpec(s.npu_ai_features)],
        ["RAM Seçenekleri ve Türü", `${s.ram_options_gb ? s.ram_options_gb.map((r) => `${r} GB`).join(" / ") : "Doğrulanamadı"} · ${displaySpec(s.ram_type)}`],
        ["Depolama Seçenekleri ve Hızı", `${s.storage_options_gb ? s.storage_options_gb.map((d) => `${d} GB`).join(" / ") : "Doğrulanamadı"} · ${displaySpec(s.storage_type)}`],
        ["Soğutma / Buhar Odası", `${displaySpec(s.cooling_system)} (Buhar Odası: ${displaySpec(s.has_vapor_chamber)})`],
        ["Isınma ve Uzun Süreli Performans", displaySpec(s.thermal_throttling_note || s.sustained_performance_note)],
      ],
    },
    {
      title: "Ekran Özellikleri",
      rows: [
        ["Ekran Boyutu ve Panel", `${displaySpec(s.screen_size_inches, "inç")} · ${displaySpec(s.panel_type)}`],
        ["Çözünürlük / Piksel Yoğunluğu", `${displaySpec(s.resolution_px)} · ${displaySpec(s.ppi, "PPI")}`],
        ["Yenileme Hızı / Değişken Hz", `${displaySpec(s.refresh_rate_hz, "Hz")} · ${displaySpec(s.variable_refresh_rate)}`],
        ["HDR Desteği", displaySpec(s.hdr_support)],
        ["Maksimum / Gerçek Kullanım Parlaklığı", `${displaySpec(s.peak_brightness_nits, "nit")} / ${displaySpec(s.typical_brightness_nits, "nit")}`],
        ["Ekran Koruma / Renk Doğruluğu", `${displaySpec(s.screen_protection)} · ${displaySpec(s.color_accuracy_note)}`],
        ["Dokunmatik Örnekleme / AOD / Gövde Oranı", `${displaySpec(s.touch_sampling_hz, "Hz")} · AOD: ${displaySpec(s.always_on_display)} · %${s.screen_to_body_ratio ?? "Doğrulanamadı"}`],
      ],
    },
    {
      title: "Kamera ve Video Sistemleri",
      rows: [
        ["Ana Kamera", `${displaySpec(s.main_camera_mp, "MP")} · ${displaySpec(s.main_camera_aperture)} · Sensör: ${displaySpec(s.main_camera_sensor)} (${displaySpec(s.main_camera_sensor_size)})`],
        ["OIS / EIS Sabitleme", `OIS: ${displaySpec(s.main_camera_ois)} · EIS: ${displaySpec(s.main_camera_eis)}`],
        ["Ultra Geniş Kamera", displaySpec(s.ultrawide_camera)],
        ["Telefoto / Periskop Kamera", `${displaySpec(s.telephoto_camera)} · Periskop: ${displaySpec(s.periscope_camera)}`],
        ["Optik / Dijital Yakınlaştırma", `${displaySpec(s.optical_zoom_x, "x")} / ${displaySpec(s.digital_zoom_x, "x")}`],
        ["Ön Kamera", displaySpec(s.front_camera)],
        ["Video Kayıt & HDR / ProRes / Log", `${displaySpec(s.video_recording_modes)} · ${displaySpec(s.prores_or_log_video)}`],
        ["Gerçek Kamera Değerlendirmesi", displaySpec(s.real_world_camera_summary || phone.camera_result?.summary_tr)],
      ],
    },
    {
      title: "Batarya ve Şarj",
      rows: [
        ["Batarya Kapasitesi / Teknolojisi", `${displaySpec(s.battery_mah, "mAh")} · ${displaySpec(s.battery_type)}`],
        ["Ortalama Ekran Süresi / Gerçek Pil", `${displaySpec(s.avg_screen_on_hours, "saat")} · ${displaySpec(s.real_world_battery_note)}`],
        ["Kablolu / Kablosuz / Ters Şarj", `${displaySpec(s.wired_charging_w, "W")} / ${displaySpec(s.wireless_charging_w, "W")} / ${displaySpec(s.reverse_wireless_w, "W")}`],
        ["MagSafe / Qi2 / Şarj Süresi", `${displaySpec(s.magsafe_or_qi2)} · ${displaySpec(s.charge_time_note)}`],
        ["Pil Ömrü / Pil Sağlığı Menüsü", `${displaySpec(s.battery_cycle_lifespan)} · Menü: ${displaySpec(s.battery_health_menu)}`],
        ["Yetkili Servis Pil Değişim Maliyeti (Tahmini)", s.battery_replacement_cost_try ? formatTRY(s.battery_replacement_cost_try) : "Doğrulanamadı"],
      ],
    },
    {
      title: "Tasarım, Malzeme ve Dayanıklılık",
      rows: [
        ["Çerçeve ve Arka Kapak", `${displaySpec(s.frame_material)} · ${displaySpec(s.back_material)}`],
        ["Ağırlık / Kalınlık / Boyutlar", `${displaySpec(s.weight_grams, "g")} · ${displaySpec(s.thickness_mm, "mm")} · ${displaySpec(s.dimensions_mm)}`],
        ["IP Sertifikası & Dayanıklılık", `${displaySpec(s.ip_rating)} · ${displaySpec(s.water_dust_note || s.drop_durability_note)}`],
        ["Ergonomi / Elde Tutuş", displaySpec(s.ergonomics_note)],
      ],
    },
    {
      title: "Bağlantı, Biyometri ve Diğer Özellikler",
      rows: [
        ["5G / Wi-Fi / Bluetooth", `5G: ${displaySpec(s.has_5g)} · ${displaySpec(s.wifi_version)} · BT ${displaySpec(s.bluetooth_version)}`],
        ["NFC / UWB / GPS", `NFC: ${displaySpec(s.has_nfc)} · UWB: ${displaySpec(s.has_uwb)} · ${displaySpec(s.gps_details)}`],
        ["SIM & eSIM", `Fiziksel SIM: ${displaySpec(s.physical_sim_slots)} · eSIM: ${displaySpec(s.has_esim)} · Çift SIM: ${displaySpec(s.dual_sim)}`],
        ["USB Portu ve Veri Hızı", `${displaySpec(s.usb_port_type)} · ${displaySpec(s.usb_data_speed)}`],
        ["Parmak İzi / Yüz Tanıma", `${displaySpec(s.fingerprint_type)} · ${displaySpec(s.face_unlock_type)}`],
        ["Ses / Titreşim / Masaüstü Modu", `Stereo: ${displaySpec(s.stereo_speakers)} · ${displaySpec(s.haptics_motor)} · Masaüstü: ${displaySpec(s.desktop_mode)}`],
        ["Oyun & Yapay Zekâ Özellikleri", `${displaySpec(s.gaming_features)} · AI: ${displaySpec(s.ai_system_features)}`],
      ],
    },
  ];

  const newTrPrices = phone.prices.filter((p) => p.market_category === "new_tr");
  const usedTrPrices = phone.prices.filter((p) => p.market_category === "used_tr");
  const refurbPrices = phone.prices.filter((p) => p.market_category === "refurbished");
  const abroadPrices = phone.prices.filter((p) => p.market_category === "abroad");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-[color:var(--text-secondary)] flex items-center gap-2">
        <Link href="/" className="hover:text-[#0071e3]">Ana Sayfa</Link>
        <span>/</span>
        <Link href="/telefonlar" className="hover:text-[#0071e3]">Telefonlar</Link>
        <span>/</span>
        <Link href={`/telefonlar?brand=${phone.brand_slug}`} className="hover:text-[#0071e3]">{phone.brand_name}</Link>
        <span>/</span>
        <span className="text-[color:var(--text-primary)] font-medium">{phone.name}</span>
      </nav>

      {/* Hero Summary Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-4 flex flex-col items-center justify-center py-4">
          <PhoneVisual phone={phone} size="lg" />
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-md surface-subtle font-mono-num">{phone.release_year}</span>
            <span className="px-2.5 py-1 rounded-md surface-subtle">{segmentLabelTR(phone.segment)}</span>
            <span className="px-2.5 py-1 rounded-md surface-subtle">{productionStatusLabelTR(phone.production_status)}</span>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
                {phone.brand_name}
              </span>
              {phone.model_code && (
                <span className="text-xs font-mono-num text-[color:var(--text-secondary)]">
                  · {phone.model_code}
                </span>
              )}
              {!phone.official_tr_sold && (
                <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium">
                  Türkiye Resmi Distribütör Satışı Yok
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{phone.name}</h1>
            <p className="text-sm sm:text-base text-[color:var(--text-secondary)] leading-relaxed">
              {phone.summary_tr}
            </p>
          </div>

          {/* 6-Axis Price/Performance & Capability Scores */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {[
              { label: "Günlük", val: phone.scores.daily },
              { label: "Oyun", val: phone.scores.gaming },
              { label: "Kamera", val: phone.scores.camera },
              { label: "Batarya", val: phone.scores.battery },
              { label: "Uzun Ömür", val: phone.scores.longevity },
              { label: "Fiyat/Perf", val: phone.scores.overall_fp },
            ].map((item) => (
              <div key={item.label} className="surface-subtle rounded-xl p-3 text-center">
                <div className="font-mono-num text-xl font-semibold">
                  {item.val !== null ? item.val : "—"}
                </div>
                <div className="text-[11px] text-[color:var(--text-secondary)]">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href={`/karar-testi?current=${phone.slug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#0071e3] hover:bg-[#0062c4] text-white transition-colors"
            >
              Bu Telefonla Karar Testi Yap
            </Link>
            <button
              type="button"
              onClick={() => toggleCompare(phone.slug)}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer",
                inCompare
                  ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                  : "surface-subtle hover:border-[#0071e3]/50"
              )}
            >
              {inCompare ? <Check className="w-4 h-4" /> : <ArrowLeftRight className="w-4 h-4" />}
              {inCompare ? "Karşılaştırmada" : "Karşılaştır"}
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await toggleFavorite(phone.slug);
                if (!res.ok && res.error) setActionMsg(res.error);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium surface-subtle hover:text-rose-500 cursor-pointer"
            >
              <Heart className={cn("w-4 h-4", isFav && "fill-rose-500 text-rose-500")} />
              {isFav ? "Favoride" : "Favori"}
            </button>
            <button
              type="button"
              onClick={() => setShowAlertBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium surface-subtle hover:text-[#0071e3] cursor-pointer"
            >
              <Bell className="w-4 h-4" /> Fiyat Alarmı
            </button>
            <button
              type="button"
              onClick={handleSaveCurrentDevice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium surface-subtle hover:text-[#0071e3] cursor-pointer"
            >
              <Smartphone className="w-4 h-4" /> Mevcut Cihazım
            </button>
          </div>

          {actionMsg && (
            <div className="text-xs px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[color:var(--text-primary)]">
              {actionMsg}
            </div>
          )}

          {showAlertBox && (
            <form onSubmit={handleCreateAlert} className="surface-subtle rounded-xl p-4 flex flex-wrap items-end gap-3">
              <label className="flex-1 min-w-[180px] space-y-1">
                <span className="text-xs font-medium">Hedef Türkiye Sıfır Fiyatı (TL)</span>
                <input
                  type="number"
                  min={2000}
                  step={500}
                  value={alertTarget}
                  onChange={(e) => setAlertTarget(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] text-sm font-mono-num"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0071e3] text-white text-xs font-semibold cursor-pointer"
              >
                Alarmı Kaydet
              </button>
            </form>
          )}

          <p className="text-[11px] text-[color:var(--text-secondary)]">
            Veri Kaynağı: {phone.data_source} · Son Doğrulama: {formatDateTR(phone.verified_at)}
          </p>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4 KATMANLI PROFESYONEL FİYAT SİSTEMİ                              */}
      {/* ================================================================= */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              4 Katmanlı Türkiye Fiyat ve Maliyet Sistemi
            </h2>
            <p className="text-sm text-[color:var(--text-secondary)] mt-1">
              Sıfır Türkiye, İkinci El, Yenilenmiş (12 Ay Garantili) ve Yurt Dışı cihazlar asla birbirine karıştırılmaz.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "new_tr" as PriceTab, label: `A. Sıfır Türkiye (${newTrPrices.length})` },
            { id: "used_tr" as PriceTab, label: "B. İkinci El Türkiye & Değerleme" },
            { id: "refurbished" as PriceTab, label: `C. Yenilenmiş Cihaz (${refurbPrices.length})` },
            { id: "abroad" as PriceTab, label: "D. Yurt Dışı + 2026 IMEI Hesabı" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPriceTab(t.id)}
              className={cn(
                "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer",
                priceTab === t.id
                  ? "bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] border-transparent"
                  : "surface-subtle text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-6">
          {/* A. SIFIR TÜRKİYE */}
          {priceTab === "new_tr" && (
            <div className="space-y-4">
              {newTrPrices.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
                  <p className="text-sm font-medium">
                    Bu model için doğrulanmış güncel sıfır Türkiye fiyatı henüz girilmedi.
                  </p>
                  <p className="text-xs text-[color:var(--text-secondary)] max-w-lg mx-auto">
                    PhoneWise güncel olmayan veya kaynaksız fiyatları uydurmaz.
                    {phone.launch_msrp_usd
                      ? ` Resmi global lansman fiyatı: $${phone.launch_msrp_usd}.`
                      : ""}{" "}
                    Yönetici panelinden kaynak bağlantısıyla doğrulanmış fiyat eklenebilir.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {newTrPrices.map((p) => {
                    const fresh = getPriceFreshness(p.checked_at);
                    return (
                      <div
                        key={p.id}
                        className="surface-subtle rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm">{p.variant_label}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-medium">
                              {p.warranty_label || "Türkiye Garantili"}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)]">
                              {p.condition_label || "Kapalı Kutu"}
                            </span>
                          </div>
                          <div className="text-xs text-[color:var(--text-secondary)] flex flex-wrap gap-x-4 gap-y-1">
                            <span>Kaynak: <strong>{p.source_name}</strong></span>
                            <span>Satıcı: {p.seller_name ?? "Doğrulanamadı"}</span>
                            <span>Stok: {p.stock_status === "in_stock" ? "Stokta" : p.stock_status === "limited" ? "Kısıtlı Stok" : "Bilinmiyor"}</span>
                            <span>Kargo: {p.shipping_info ?? "Satıcıya bağlı"}</span>
                            <span>Kontrol: {formatDateTR(p.checked_at)} ({fresh.label})</span>
                          </div>
                          {p.notes_tr && (
                            <p className="text-xs text-[color:var(--text-secondary)] pt-1">{p.notes_tr}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-right">
                            <div className="text-xl font-semibold font-mono-num">
                              {formatTRY(p.price_try)}
                            </div>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" /> Doğrulandı
                            </span>
                          </div>
                          {p.listing_url && (
                            <a
                              href={p.listing_url}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-2 rounded-lg text-xs font-medium bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] hover:border-[#0071e3] inline-flex items-center gap-1"
                            >
                              Kaynağa Git <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Alt Kategori Bilgilendirmesi */}
              <div className="pt-2 text-xs text-[color:var(--text-secondary)]">
                <strong>Sıfır Alt Sınıfları:</strong> Resmi Distribütör / Üretici Garantili, İthalatçı Garantili, Kapalı Kutu, Açık Kutu, Teşhir ve Outlet cihazları garanti şartları ve risk farkları nedeniyle ayrı kayıt edilir.
              </div>
            </div>
          )}

          {/* B. İKİNCİ EL TÜRKİYE */}
          {priceTab === "used_tr" && (
            <div className="space-y-5">
              {usedTrPrices.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Doğrulanmış İkinci El Kayıtları</h3>
                  {usedTrPrices.map((p) => (
                    <div key={p.id} className="surface-subtle rounded-xl p-3 flex justify-between text-sm">
                      <span>{p.condition_label} · {p.source_name}</span>
                      <span className="font-mono-num font-semibold">{formatTRY(p.price_try)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Tahmini Piyasa Hesaplayıcı (Canlı İlan Değildir)
                    </span>
                    <h3 className="text-base font-semibold mt-0.5">
                      {phone.name} İkinci El Değer Hesapla
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-[color:var(--text-secondary)]">Kondisyon Sınıfı (10 Kademe)</span>
                      <select
                        value={usedCond}
                        onChange={(e) => setUsedCond(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg surface-subtle"
                      >
                        {DEVICE_CONDITIONS.used_tr.map((c) => (
                          <option key={c.code} value={c.code}>{c.label_tr}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[color:var(--text-secondary)]">Depolama</span>
                      <select
                        value={usedStorage}
                        onChange={(e) => setUsedStorage(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg surface-subtle"
                      >
                        {(phone.specs.storage_options_gb ?? [128, 256, 512]).map((gb) => (
                          <option key={gb} value={gb}>{gb} GB</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <div className="flex justify-between">
                        <span className="text-[color:var(--text-secondary)]">Batarya Sağlığı</span>
                        <span className="font-mono-num font-semibold">%{usedBattery}</span>
                      </div>
                      <input
                        type="range"
                        min={65}
                        max={100}
                        value={usedBattery}
                        onChange={(e) => setUsedBattery(Number(e.target.value))}
                        className="w-full accent-[#0071e3]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={usedWarranty} onChange={(e) => setUsedWarranty(e.target.checked)} className="accent-[#0071e3]" />
                      Devam Eden TR Garantisi
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={usedBox} onChange={(e) => setUsedBox(e.target.checked)} className="accent-[#0071e3]" />
                      Kutu & Fatura Mevcut
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={usedReplaced} onChange={(e) => setUsedReplaced(e.target.checked)} className="accent-[#0071e3]" />
                      Değişen Parça Var
                    </label>
                  </div>
                </div>

                <div className="lg:col-span-5 surface-subtle rounded-xl p-5 flex flex-col justify-between gap-3">
                  {usedEstimate ? (
                    <>
                      <div>
                        <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          TAHMİNİ İKİNCİ EL ARALIĞI
                        </span>
                        <div className="text-2xl font-semibold font-mono-num mt-1">
                          {formatTRY(usedEstimate.estimated_min_try)} – {formatTRY(usedEstimate.estimated_max_try)}
                        </div>
                        <p className="text-[11px] text-[color:var(--text-secondary)] mt-1">
                          Baz: {usedEstimate.reference_basis_label} ({formatTRY(usedEstimate.reference_price_try)})
                        </p>
                      </div>
                      <ul className="space-y-1 text-xs border-t border-[color:var(--border-hairline)] pt-2">
                        {usedEstimate.applied_factors.slice(0, 4).map((f) => (
                          <li key={f.label} className="flex justify-between gap-2">
                            <span className="text-[color:var(--text-secondary)] truncate">{f.label}</span>
                            <span className="font-mono-num font-medium shrink-0">
                              {f.impact_pct > 0 ? `+${f.impact_pct}%` : `${f.impact_pct}%`}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-[color:var(--text-secondary)] leading-relaxed">
                        {usedEstimate.disclaimer_tr}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-[color:var(--text-secondary)]">
                      Bu model için referans fiyat bilgisi bulunmadığından tahmini ikinci el aralığı hesaplanamadı.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* C. YENİLENMİŞ CİHAZ (AYRI KATEGORİ) */}
          {priceTab === "refurbished" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <RefreshCcw className="w-5 h-5 text-[#0071e3] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-base font-semibold">Yenilenmiş (Refurbished) Cihaz Kategorisi</h3>
                  <p className="text-xs sm:text-sm text-[color:var(--text-secondary)] leading-relaxed">
                    Yenilenmiş telefonlar normal ikinci el telefonlarla aynı kefeye konulmaz. Ticaret Bakanlığı lisanslı Yenileme Merkezleri tarafından verilen <strong>Yenileme Sertifikası</strong>, kozmetik sınıfı (A+/A/B), batarya durumu, <strong>12 ay yasal garanti</strong> ve 14 gün iade şartlarıyla değerlendirilir.
                  </p>
                </div>
              </div>

              {refurbPrices.length === 0 ? (
                <div className="surface-subtle rounded-xl p-5 text-xs text-[color:var(--text-secondary)]">
                  Bu model için henüz kurumsal yenileme merkezlerinden (EasyCep, Getmobil, HB Yenilenmiş vb.) doğrulanmış canlı fiyat girişi yapılmamıştır. Sahte fiyat gösterilmez.
                </div>
              ) : (
                <div className="space-y-3">
                  {refurbPrices.map((p) => (
                    <div key={p.id} className="surface-subtle rounded-xl p-4 flex flex-col sm:flex-row justify-between gap-3">
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold text-sm">{p.seller_name} · Sınıf: {p.refurbish_grade ?? "Belirtilmedi"}</div>
                        <p>Sertifika: {p.refurbish_certificate ?? "Doğrulanamadı"} · Batarya: {p.refurbish_battery_note ?? "Doğrulanamadı"}</p>
                        <p>Garanti: {p.warranty_label} · İade: {p.refurbish_return_policy ?? "14 gün yasal iade"}</p>
                      </div>
                      <div className="font-mono-num text-lg font-semibold">{formatTRY(p.price_try)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* D. YURT DIŞI + IMEI GERÇEK MALİYET */}
          {priceTab === "abroad" && (
            <div className="space-y-5">
              {abroadPrices.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Kayıtlı Yurt Dışı Fiyat Verileri</h3>
                  {abroadPrices.map((p) => (
                    <div key={p.id} className="surface-subtle rounded-xl p-3 flex justify-between text-xs">
                      <span>{p.abroad_region} · {p.abroad_sim_type} · {p.abroad_imei_status}</span>
                      <span className="font-mono-num font-semibold">{formatTRY(p.price_try)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0071e3]">
                    <Globe className="w-4 h-4" /> Gerçek Yurt Dışı Toplam Maliyet Hesabı
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-[color:var(--text-secondary)]">Yurt Dışı Fiyatı (USD)</span>
                      <input
                        type="number"
                        value={abroadUsd}
                        onChange={(e) => setAbroadUsd(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg surface-subtle font-mono-num"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[color:var(--text-secondary)]">USD / TL Kuru</span>
                      <input
                        type="number"
                        step="0.1"
                        value={abroadRate}
                        onChange={(e) => setAbroadRate(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg surface-subtle font-mono-num"
                      />
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={use2027Fee}
                      onChange={(e) => setUse2027Fee(e.target.checked)}
                      className="accent-[#0071e3]"
                    />
                    2027 YDO (%27,83) tahmini harçla hesapla ({formatTRY(regulatory.imei_fee_2027_ydo_projected_try)})
                  </label>
                  <p className="text-xs text-[color:var(--text-secondary)] leading-relaxed">
                    <strong>IMEI Doğrulama:</strong> Kayıtlı olduğu iddia edilen cihazda <code className="font-mono-num">*#06#</code> tuşlayıp IMEI numarasını{" "}
                    <a href="https://www.turkiye.gov.tr/imei-sorgulama" target="_blank" rel="noreferrer" className="text-[#0071e3] underline">
                      e-Devlet BTK IMEI Sorgulama
                    </a>{" "}
                    ekranından kontrol edin.
                  </p>
                </div>

                <div className="lg:col-span-6 surface-subtle rounded-xl p-5 space-y-3">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>Cihaz TL Karşılığı</span>
                      <span className="font-mono-num">{formatTRY(abroadCalc.device_try)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{abroadCalc.imei_fee_label}</span>
                      <span className="font-mono-num">{formatTRY(abroadCalc.imei_fee_try)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>TRT Bandrol (20 EUR)</span>
                      <span className="font-mono-num">{formatTRY(abroadCalc.trt_bandrol_try)}</span>
                    </div>
                    <div className="flex justify-between pt-2 hairline-t text-sm font-semibold">
                      <span>Gerçek Toplam Maliyet</span>
                      <span className="font-mono-num">{formatTRY(abroadCalc.total_cost_try)}</span>
                    </div>
                    {verifiedNewPrice && (
                      <div className="flex justify-between text-xs text-[color:var(--text-secondary)]">
                        <span>Doğrulanmış TR Sıfır Fiyatı</span>
                        <span className="font-mono-num">{formatTRY(verifiedNewPrice)}</span>
                      </div>
                    )}
                  </div>
                  <div
                    className={cn(
                      "rounded-lg p-3 text-xs font-medium",
                      abroadCalc.verdict_tone === "positive"
                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                        : abroadCalc.verdict_tone === "negative"
                        ? "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                        : "bg-amber-500/12 text-amber-800 dark:text-amber-300"
                    )}
                  >
                    {abroadCalc.verdict_label}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* FİYAT GEÇMİŞİ GRAFİĞİ (GERÇEK DOĞRULANMIŞ NOKTALAR)                */}
      {/* ================================================================= */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Fiyat Geçmişi (Doğrulanmış Kayıtlar)</h2>
            <p className="text-xs text-[color:var(--text-secondary)]">
              Yalnızca gerçek kaynaklardan doğrulanmış tarihli fiyat noktaları çizilir; sentetik veri üretilmez.
            </p>
          </div>
          {chartData.length > 0 && (
            <div className="flex items-center gap-1 surface-subtle p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setChartCurrency("TRY")}
                className={cn("px-2.5 py-1 rounded-md cursor-pointer", chartCurrency === "TRY" && "bg-[color:var(--bg-surface)] font-semibold")}
              >
                TL (₺)
              </button>
              <button
                type="button"
                onClick={() => setChartCurrency("USD")}
                className={cn("px-2.5 py-1 rounded-md cursor-pointer", chartCurrency === "USD" && "bg-[color:var(--bg-surface)] font-semibold")}
              >
                USD ($)
              </button>
            </div>
          )}
        </div>

        {chartData.length < 2 ? (
          <div className="surface-subtle rounded-xl p-6 text-center text-xs text-[color:var(--text-secondary)]">
            Bu cihaz için henüz yeterli sayıda doğrulanmış tarihsel fiyat noktası birikmemiştir. Sahte fiyat geçmişi grafiği üretilmemektedir.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) =>
                    chartCurrency === "TRY"
                      ? `${Math.round(Number(v) / 1000)}k ₺`
                      : `$${v}`
                  }
                />
                <Tooltip
                  formatter={(val) => [
                    chartCurrency === "TRY" ? formatTRY(Number(val)) : formatUSD(Number(val)),
                    "Doğrulanmış Fiyat",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#0071e3"
                  strokeWidth={2}
                  fill="#0071e3"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* BENCHMARK (SÜRÜM ETİKETLİ) VE OYUN PERFORMANSI                     */}
      {/* ================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Benchmarks */}
        <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Benchmark Sonuçları (Sürüm Ayrımlı)</h2>
            <p className="text-xs text-[color:var(--text-secondary)] mt-0.5">
              Farklı AnTuTu sürümlerinin (v10 / v11 / v12) puanları doğrudan eşdeğer kabul edilmemelidir.
            </p>
          </div>

          {phone.benchmarks.length === 0 ? (
            <p className="text-xs text-[color:var(--text-secondary)] surface-subtle rounded-xl p-4">
              Bu cihaz için doğrulanmış benchmark kaydı henüz eklenmedi (“Doğrulanamadı”).
            </p>
          ) : (
            <div className="space-y-2.5">
              {phone.benchmarks.map((b) => (
                <div key={b.id} className="surface-subtle rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">
                        {b.suite_name} {b.suite_version}
                      </span>
                      <span className="text-xs text-[color:var(--text-secondary)]">· {b.metric_name}</span>
                      {b.is_estimated && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          Tahmini
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[color:var(--text-secondary)]">
                      Kaynak: {b.source_name}
                    </span>
                  </div>
                  <div className="font-mono-num text-base font-semibold">
                    {formatNumberTR(b.score)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Gaming Performance */}
        <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-[#0071e3]" /> Oyun Performansı & Uzun Seans FPS
              </h2>
              <p className="text-xs text-[color:var(--text-secondary)] mt-0.5">
                FPS kilidi, ekran Hz sınırı ve 30/60/90 dakika termal kararlılık verileri.
              </p>
            </div>
          </div>

          {phone.gaming.length === 0 ? (
            <p className="text-xs text-[color:var(--text-secondary)] surface-subtle rounded-xl p-4">
              Bu model için doğrulanmış oyun testi henüz girilmedi. Ekran yenileme hızı ({displaySpec(s.refresh_rate_hz, "Hz")}) ve işlemci ({displaySpec(s.chipset)}) baz alınarak değerlendirilmelidir.
            </p>
          ) : (
            <div className="space-y-3">
              {phone.gaming.map((g) => (
                <div key={g.id} className="surface-subtle rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{g.game_name}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-xs px-2 py-0.5 rounded bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] font-semibold">
                        Maks {g.max_unlocked_fps ?? "?"} FPS
                      </span>
                      <span
                        className={cn(
                          "text-[10px] px-2 py-0.5 rounded font-medium",
                          g.is_verified_test
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        )}
                      >
                        {g.is_verified_test ? "Test Verisi" : "Tahmini Performans"}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono-num">
                    <div className="bg-[color:var(--bg-surface)] rounded-lg p-1.5">
                      <span className="text-[10px] text-[color:var(--text-secondary)] block">30 dk</span>
                      {g.fps_30min ?? "—"} FPS
                    </div>
                    <div className="bg-[color:var(--bg-surface)] rounded-lg p-1.5">
                      <span className="text-[10px] text-[color:var(--text-secondary)] block">60 dk</span>
                      {g.fps_60min ?? "—"} FPS
                    </div>
                    <div className="bg-[color:var(--bg-surface)] rounded-lg p-1.5">
                      <span className="text-[10px] text-[color:var(--text-secondary)] block">90 dk</span>
                      {g.fps_90min ?? "—"} FPS
                    </div>
                    <div className="bg-[color:var(--bg-surface)] rounded-lg p-1.5">
                      <span className="text-[10px] text-[color:var(--text-secondary)] block">Tepe Isı</span>
                      {g.peak_temp_c ? `${g.peak_temp_c}°C` : "—"}
                    </div>
                  </div>
                  <p className="text-xs text-[color:var(--text-secondary)]">
                    {g.fps_stability_note} {g.fps_lock_note ? `(${g.fps_lock_note})` : ""}
                  </p>
                  <p className="text-[10px] text-[color:var(--text-secondary)]">Kaynak: {g.source_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* EKSİKSİZ TEKNİK ÖZELLİKLER (7 KATEGORİ)                           */}
      {/* ================================================================= */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Tüm Teknik Özellikler</h2>
          <p className="text-xs text-[color:var(--text-secondary)] mt-1">
            Resmi kaynakta doğrulanamayan tüm alanlar açıkça “Doğrulanamadı” olarak işaretlenmiştir.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {specGroups.map((group) => (
            <div key={group.title} className="surface-card rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 surface-subtle font-semibold text-sm">
                {group.title}
              </div>
              <dl className="divide-y divide-[color:var(--border-hairline)]">
                {group.rows.map(([label, val]) => (
                  <div
                    key={label}
                    className="px-5 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-xs sm:text-sm"
                  >
                    <dt className="sm:col-span-4 text-[color:var(--text-secondary)] font-medium">
                      {label}
                    </dt>
                    <dd
                      className={cn(
                        "sm:col-span-8",
                        val === "Doğrulanamadı" && "text-[color:var(--text-secondary)] italic"
                      )}
                    >
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* GERÇEK KULLANICI YORUMLARI (MODERASYONLU — SAHTE YORUM YOK)       */}
      {/* ================================================================= */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Gerçek Kullanıcı Deneyimleri</h2>
          <p className="text-xs text-[color:var(--text-secondary)] mt-1">
            PhoneWise sahte kullanıcı yorumu veya yapay yıldız puanı üretmez. Yalnızca kayıtlı kullanıcıların moderasyondan geçen gerçek deneyimleri listelenir.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {reviews.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center space-y-2">
                <MessageSquarePlus className="w-6 h-6 mx-auto text-[color:var(--text-secondary)]" />
                <p className="text-sm font-medium">
                  {phone.name} için henüz onaylanmış gerçek kullanıcı yorumu bulunmuyor.
                </p>
                <p className="text-xs text-[color:var(--text-secondary)]">
                  Bu cihazı kullanıyorsanız batarya, ısınma, oyun ve servis deneyiminizi paylaşarak diğer kullanıcılara yol gösterebilirsiniz.
                </p>
              </div>
            ) : (
              reviews.map((r) => (
                <article key={r.id} className="surface-card rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{r.title}</h3>
                        {r.moderation_status === "pending" && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            Moderasyon Bekliyor
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[color:var(--text-secondary)]">
                        {r.author_name} · {r.variant_label} · {r.ownership_months} aydır kullanıyor · {r.usage_scenario}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono-num text-sm font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {r.rating_overall}/5
                    </span>
                  </div>
                  <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">{r.body}</p>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5 surface-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-semibold">Deneyimini Paylaş</h3>
            {!user ? (
              <div className="text-xs text-[color:var(--text-secondary)] space-y-3">
                <p>Gerçek kullanıcı deneyimi eklemek için ücretsiz hesabınızla giriş yapmalısınız.</p>
                <Link
                  href="/giris"
                  className="inline-block px-4 py-2 rounded-xl bg-[#0071e3] text-white font-semibold"
                >
                  Giriş Yap / Kayıt Ol
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[color:var(--text-secondary)]">Varyant</span>
                    <input
                      type="text"
                      required
                      value={revVariant}
                      onChange={(e) => setRevVariant(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg surface-subtle"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[color:var(--text-secondary)]">Kullanım Süresi (Ay)</span>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={revMonths}
                      onChange={(e) => setRevMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg surface-subtle font-mono-num"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-[color:var(--text-secondary)]">Kullanım Senaryonuz</span>
                  <input
                    type="text"
                    required
                    value={revScenario}
                    onChange={(e) => setRevScenario(e.target.value)}
                    placeholder="Ör: 120 FPS Standoff 2 + yoğun kamera"
                    className="w-full px-3 py-2 rounded-lg surface-subtle"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[color:var(--text-secondary)]">Başlık</span>
                  <input
                    type="text"
                    required
                    minLength={5}
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Ör: 6 aylık kullanımda pil ve ısınma deneyimim"
                    className="w-full px-3 py-2 rounded-lg surface-subtle"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[color:var(--text-secondary)]">Detaylı Deneyim</span>
                  <textarea
                    required
                    minLength={20}
                    rows={4}
                    value={revBody}
                    onChange={(e) => setRevBody(e.target.value)}
                    placeholder="Batarya, ısınma, oyun FPS kararlılığı, kamera veya servis deneyiminizi dürüstçe yazın..."
                    className="w-full px-3 py-2 rounded-lg surface-subtle"
                  />
                </label>
                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[
                    { l: "Genel", v: revOverall, s: setRevOverall },
                    { l: "Pil", v: revBattery, s: setRevBattery },
                    { l: "Isı", v: revThermals, s: setRevThermals },
                    { l: "Kamera", v: revCamera, s: setRevCamera },
                    { l: "Oyun", v: revGaming, s: setRevGaming },
                  ].map((item) => (
                    <label key={item.l} className="space-y-1">
                      <span className="block text-[10px] text-[color:var(--text-secondary)]">{item.l}</span>
                      <select
                        value={item.v}
                        onChange={(e) => item.s(Number(e.target.value))}
                        className="w-full px-1 py-1 rounded surface-subtle font-mono-num"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="w-full py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {revSubmitting ? "Gönderiliyor..." : "Moderasyona Gönder"}
                </button>
                {revMsg && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">{revMsg}</p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
