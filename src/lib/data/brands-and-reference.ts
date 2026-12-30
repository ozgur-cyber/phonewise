import type { Brand, RegulatoryConstants } from "@/types/phone";

export const VERIFIED_AT = "2026-12-30T17:00:00Z";

export const REGULATORY_CONSTANTS: RegulatoryConstants = {
  imei_fee_2026_try: 54258,
  imei_fee_2025_try: 45614,
  imei_fee_2027_ydo_projected_try: 69358,
  imei_2027_ydo_pct: 27.83,
  trt_bandrol_eur: 20,
  usd_try_reference: 43.2, // Referans bilgi — kullanıcı hesaplayıcıda kendi kurunu girebilir
  eur_try_reference: 45.8,
  unregistered_days_limit: 120,
  passport_cooldown_years: 3,
  application_window_days: 365,
  source_name: "Resmî Gazete (VUK Genel Tebliği 599), Gelir İdaresi Başkanlığı & BTK (30 Aralık 2026)",
  verified_at: VERIFIED_AT,
};

export const BRANDS_SEED: Brand[] = [
  { id: "brand-apple", slug: "apple", name: "Apple", country: "ABD", website_url: "https://www.apple.com/tr/", official_tr_service: true, ecosystem_name: "Apple Ekosistemi (Mac, iPad, Watch, AirPods)", logo_monogram: "AP", display_order: 1 },
  { id: "brand-samsung", slug: "samsung", name: "Samsung", country: "Güney Kore", website_url: "https://www.samsung.com/tr/", official_tr_service: true, ecosystem_name: "Samsung Galaxy Ekosistemi (Watch, Buds, Tab, DeX)", logo_monogram: "SM", display_order: 2 },
  { id: "brand-xiaomi", slug: "xiaomi", name: "Xiaomi", country: "Çin", website_url: "https://www.mi.com/tr/", official_tr_service: true, ecosystem_name: "Xiaomi HyperOS Ekosistemi", logo_monogram: "MI", display_order: 3 },
  { id: "brand-redmi", slug: "redmi", name: "Redmi", country: "Çin", website_url: "https://www.mi.com/tr/", official_tr_service: true, ecosystem_name: "Xiaomi HyperOS Ekosistemi", logo_monogram: "RM", display_order: 4 },
  { id: "brand-poco", slug: "poco", name: "POCO", country: "Çin", website_url: "https://www.mi.com/tr/", official_tr_service: true, ecosystem_name: "Xiaomi HyperOS Ekosistemi", logo_monogram: "PC", display_order: 5 },
  { id: "brand-honor", slug: "honor", name: "Honor", country: "Çin", website_url: "https://www.honor.com/tr/", official_tr_service: true, ecosystem_name: "Honor MagicOS", logo_monogram: "HN", display_order: 6 },
  { id: "brand-huawei", slug: "huawei", name: "Huawei", country: "Çin", website_url: "https://consumer.huawei.com/tr/", official_tr_service: true, ecosystem_name: "Huawei HarmonyOS / Super Device", logo_monogram: "HW", display_order: 7 },
  { id: "brand-google", slug: "google-pixel", name: "Google Pixel", country: "ABD", website_url: "https://store.google.com/", official_tr_service: false, ecosystem_name: "Google Pixel & Android Saf Ekosistem", logo_monogram: "GP", display_order: 8 },
  { id: "brand-oneplus", slug: "oneplus", name: "OnePlus", country: "Çin", website_url: "https://www.oneplus.com/", official_tr_service: false, ecosystem_name: "OxygenOS", logo_monogram: "1+", display_order: 9 },
  { id: "brand-oppo", slug: "oppo", name: "Oppo", country: "Çin", website_url: "https://www.oppo.com/tr/", official_tr_service: true, ecosystem_name: "ColorOS", logo_monogram: "OP", display_order: 10 },
  { id: "brand-vivo", slug: "vivo", name: "Vivo", country: "Çin", website_url: "https://www.vivo.com/tr", official_tr_service: true, ecosystem_name: "Funtouch OS / OriginOS", logo_monogram: "VV", display_order: 11 },
  { id: "brand-realme", slug: "realme", name: "Realme", country: "Çin", website_url: "https://www.realme.com/tr/", official_tr_service: true, ecosystem_name: "realme UI", logo_monogram: "RL", display_order: 12 },
  { id: "brand-nothing", slug: "nothing", name: "Nothing", country: "Birleşik Krallık", website_url: "https://nothing.tech/", official_tr_service: true, ecosystem_name: "Nothing OS", logo_monogram: "NT", display_order: 13 },
  { id: "brand-motorola", slug: "motorola", name: "Motorola", country: "ABD", website_url: "https://www.motorola.com/", official_tr_service: false, ecosystem_name: "Hello UI / Smart Connect", logo_monogram: "MT", display_order: 14 },
  { id: "brand-asus", slug: "asus", name: "Asus", country: "Tayvan", website_url: "https://www.asus.com/tr/", official_tr_service: true, ecosystem_name: "ROG / ZenUI", logo_monogram: "AS", display_order: 15 },
  { id: "brand-sony", slug: "sony", name: "Sony", country: "Japonya", website_url: "https://www.sony.com.tr/", official_tr_service: false, ecosystem_name: "Sony Alpha / Xperia", logo_monogram: "SN", display_order: 16 },
  { id: "brand-nubia", slug: "nubia", name: "Nubia", country: "Çin", website_url: "https://www.nubia.com/", official_tr_service: false, ecosystem_name: "RedMagic OS / MyOS", logo_monogram: "NB", display_order: 17 },
  { id: "brand-zte", slug: "zte", name: "ZTE", country: "Çin", website_url: "https://www.ztedevices.com/", official_tr_service: false, ecosystem_name: "MyOS", logo_monogram: "ZT", display_order: 18 },
  { id: "brand-tecno", slug: "tecno", name: "Tecno", country: "Çin", website_url: "https://www.tecno-mobile.com/tr/", official_tr_service: true, ecosystem_name: "HiOS", logo_monogram: "TC", display_order: 19 },
  { id: "brand-infinix", slug: "infinix", name: "Infinix", country: "Çin", website_url: "https://www.infinixmobility.com/tr/", official_tr_service: true, ecosystem_name: "XOS", logo_monogram: "IX", display_order: 20 },
  { id: "brand-meizu", slug: "meizu", name: "Meizu", country: "Çin", website_url: "https://www.meizu.com/", official_tr_service: false, ecosystem_name: "Flyme OS", logo_monogram: "MZ", display_order: 21 },
  { id: "brand-lenovo", slug: "lenovo", name: "Lenovo", country: "Çin", website_url: "https://www.lenovo.com/tr/tr/", official_tr_service: true, ecosystem_name: "ZUI / Legion", logo_monogram: "LN", display_order: 22 },
  { id: "brand-nokia", slug: "nokia", name: "Nokia", country: "Finlandiya", website_url: "https://www.hmd.com/", official_tr_service: true, ecosystem_name: "Android One / HMD", logo_monogram: "NK", display_order: 23 },
  { id: "brand-tcl", slug: "tcl", name: "TCL", country: "Çin", website_url: "https://www.tcl.com/tr/tr", official_tr_service: true, ecosystem_name: "TCL UI / NXTPAPER", logo_monogram: "TL", display_order: 24 },
  { id: "brand-general-mobile", slug: "general-mobile", name: "General Mobile", country: "Türkiye", website_url: "https://www.generalmobile.com/", official_tr_service: true, ecosystem_name: "Android", logo_monogram: "GM", display_order: 25 },
];

export const WARRANTY_TYPES = [
  { code: "tr_distributor", label_tr: "Türkiye Resmi Distribütör Garantili", duration_months: 24, description_tr: "Markanın Türkiye'deki yetkili resmi distribütörü tarafından 24 ay garanti kapsamındadır." },
  { code: "tr_manufacturer", label_tr: "Türkiye Üretici Garantili", duration_months: 24, description_tr: "Apple Türkiye, Samsung Türkiye gibi doğrudan üretici servis ağı garantisi (24 ay)." },
  { code: "tr_importer", label_tr: "Türkiye İthalatçı Garantili", duration_months: 24, description_tr: "İthalatçı firmanın anlaşmalı teknik servisi üzerinden 24 ay garanti; üretici resmi servisini kapsamayabilir." },
  { code: "refurb_12m", label_tr: "Yenileme Merkezi Garantili (12 Ay)", duration_months: 12, description_tr: "Ticaret Bakanlığı onaylı Yenileme Merkezi tarafından verilen 12 ay yasal yenilenmiş ürün garantisi." },
  { code: "abroad_intl", label_tr: "Yurt Dışı / Uluslararası Garanti", duration_months: 12, description_tr: "Türkiye'de yalnızca belirli model kodlarında sınırlı veya hiç geçerli olmayabilir; satın almadan önce seri no ile doğrulanmalıdır." },
  { code: "no_warranty", label_tr: "Garantisiz", duration_months: 0, description_tr: "Garanti süresi dolmuş veya garanti belgesi bulunmayan cihaz." },
];

export const DEVICE_CONDITIONS = {
  new_tr: [
    { code: "tr_official_sealed", label_tr: "Resmi Distribütör / Üretici Garantili (Kapalı Kutu)", multiplier: 1.0 },
    { code: "tr_importer_sealed", label_tr: "İthalatçı Garantili (Kapalı Kutu)", multiplier: 0.92 },
    { code: "tr_open_box", label_tr: "Açık Kutu (Kontrol / İade Amaçlı Açılmış)", multiplier: 0.91 },
    { code: "tr_display_unit", label_tr: "Teşhir Cihazı (Mağaza Sergileme)", multiplier: 0.80 },
    { code: "tr_outlet", label_tr: "Outlet / Kutu Hasarlı Cihaz", multiplier: 0.85 },
  ],
  used_tr: [
    { code: "used_mint", label_tr: "Sıfır Ayarında (Kusursuz, %95+ Pil)", multiplier: 0.82 },
    { code: "used_very_clean", label_tr: "Çok Temiz (Kılcal İz Yok/Çok Az)", multiplier: 0.76 },
    { code: "used_clean", label_tr: "Temiz (Normal Kullanım İzleri)", multiplier: 0.70 },
    { code: "used_fair", label_tr: "Orta Kondisyon (Belirgin Çizikler)", multiplier: 0.61 },
    { code: "used_cosmetic", label_tr: "Kozmetik Kusurlu (Ezik / Derin Çizik)", multiplier: 0.53 },
    { code: "used_battery_changed", label_tr: "Batarya Değişmiş", multiplier: 0.64 },
    { code: "used_screen_changed", label_tr: "Ekran Değişmiş", multiplier: 0.55 },
    { code: "used_part_changed", label_tr: "Parça Değişmiş (Kamera / Kasa vb.)", multiplier: 0.54 },
    { code: "used_repaired", label_tr: "Anakart / Sıvı Teması Onarılmış", multiplier: 0.44 },
    { code: "used_faulty", label_tr: "Arızalı / Parça Niyetine", multiplier: 0.25 },
  ],
  refurbished: [
    { code: "refurb_a_plus", label_tr: "Yenilenmiş Mükemmel / A+ Sınıfı (12 Ay Garantili)", multiplier: 0.84 },
    { code: "refurb_a", label_tr: "Yenilenmiş Çok İyi / A Sınıfı (12 Ay Garantili)", multiplier: 0.78 },
    { code: "refurb_b", label_tr: "Yenilenmiş İyi / B Sınıfı (12 Ay Garantili)", multiplier: 0.71 },
  ],
  abroad: [
    { code: "abroad_new_unregistered", label_tr: "Sıfır Yurt Dışı (IMEI Kayıtsız)", multiplier: 0.56 },
    { code: "abroad_new_passport", label_tr: "Sıfır Yurt Dışı (Pasaport Kayıtlı)", multiplier: 0.90 },
    { code: "abroad_used_unregistered", label_tr: "İkinci El Yurt Dışı (IMEI Kayıtsız)", multiplier: 0.44 },
    { code: "abroad_used_registered", label_tr: "İkinci El Yurt Dışı (IMEI Kayıtlı)", multiplier: 0.72 },
  ],
} as const;

export const PRICE_SOURCES = [
  { code: "akakce", name: "Akakçe", base_url: "https://www.akakce.com", source_type: "aggregator", robots_policy_note: "robots.txt ve kullanım şartlarına uyulur; otomatik yüksek hızlı tarama yapılmaz, yalnızca kontrollü adaptör veya manuel doğrulama." },
  { code: "epey", name: "Epey", base_url: "https://www.epey.com", source_type: "aggregator", robots_policy_note: "robots.txt uyumlu; referans teknik ve fiyat doğrulama kaynağı." },
  { code: "cimri", name: "Cimri", base_url: "https://www.cimri.com", source_type: "aggregator", robots_policy_note: "robots.txt uyumlu fiyat karşılaştırma kaynağı." },
  { code: "hepsiburada", name: "Hepsiburada", base_url: "https://www.hepsiburada.com", source_type: "retailer", robots_policy_note: "Resmi affiliate/feed veya manuel doğrulama önerilir." },
  { code: "trendyol", name: "Trendyol", base_url: "https://www.trendyol.com", source_type: "retailer", robots_policy_note: "Resmi satıcı API / manuel doğrulama." },
  { code: "amazon_tr", name: "Amazon Türkiye", base_url: "https://www.amazon.com.tr", source_type: "retailer", robots_policy_note: "PA-API veya manuel doğrulama gerektirir." },
  { code: "teknosa", name: "Teknosa", base_url: "https://www.teknosa.com", source_type: "retailer", robots_policy_note: "Yetkili perakendeci fiyat doğrulama." },
  { code: "mediamarkt", name: "MediaMarkt", base_url: "https://www.mediamarkt.com.tr", source_type: "retailer", robots_policy_note: "Yetkili perakendeci fiyat doğrulama." },
  { code: "vatan", name: "Vatan Bilgisayar", base_url: "https://www.vatanbilgisayar.com", source_type: "retailer", robots_policy_note: "Yetkili perakendeci fiyat doğrulama." },
  { code: "apple_tr", name: "Apple Türkiye", base_url: "https://www.apple.com/tr", source_type: "official_brand", robots_policy_note: "Resmi liste fiyatı kaynağı." },
  { code: "samsung_tr", name: "Samsung Türkiye", base_url: "https://www.samsung.com/tr", source_type: "official_brand", robots_policy_note: "Resmi liste fiyatı kaynağı." },
  { code: "xiaomi_tr", name: "Xiaomi Türkiye", base_url: "https://www.mi.com/tr", source_type: "official_brand", robots_policy_note: "Resmi liste fiyatı kaynağı." },
  { code: "sahibinden", name: "Sahibinden", base_url: "https://www.sahibinden.com", source_type: "classifieds", robots_policy_note: "Otomatik scraping yapılmaz (ToS/robots korumalı); yalnızca kullanıcı/admin tarafından doğrulanmış piyasa aralığı girilir." },
  { code: "letgo", name: "Letgo", base_url: "https://www.letgo.com", source_type: "classifieds", robots_policy_note: "Otomatik scraping yapılmaz; manuel doğrulama." },
  { code: "dolap", name: "Dolap", base_url: "https://dolap.com", source_type: "classifieds", robots_policy_note: "Otomatik scraping yapılmaz; manuel doğrulama." },
  { code: "yenilenmis_kurumsal", name: "Yenilenmiş Cihaz Kurumsal Firmalar (EasyCep / Getmobil / HB Yenilenmiş)", base_url: "https://www.easycep.com", source_type: "refurbisher", robots_policy_note: "Ticaret Bakanlığı lisanslı yenileme merkezleri — manuel veya resmi feed ile doğrulama." },
  { code: "manual_admin", name: "PhoneWise Editör Doğrulaması", base_url: "https://phonewise.app", source_type: "manual", robots_policy_note: "Admin paneli üzerinden kaynak bağlantısı ve kontrol tarihiyle eklenen doğrulanmış kayıtlar." },
] as const;
