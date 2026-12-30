import { DEVICE_CONDITIONS } from "@/lib/data/brands-and-reference";
import type {
  MarketCategory,
  PhoneFullRecord,
  PhonePriceEntry,
  RegulatoryConstants,
} from "@/types/phone";

export function getBestVerifiedPrice(
  phone: PhoneFullRecord,
  category: MarketCategory = "new_tr"
): PhonePriceEntry | null {
  const candidates = phone.prices.filter(
    (p) => p.market_category === category && p.verification_status === "verified"
  );
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => a.price_try - b.price_try)[0] ?? null;
}

export function getAnyVerifiedTrPrice(phone: PhoneFullRecord): number | null {
  return getBestVerifiedPrice(phone, "new_tr")?.price_try ?? null;
}

export interface SecondHandEstimateInput {
  phone: PhoneFullRecord;
  referenceNewPriceTry?: number | null;
  storageGb: number;
  batteryHealthPct: number;
  conditionCode: string;
  hasWarranty: boolean;
  warrantyMonthsLeft: number;
  hasBoxAndInvoice: boolean;
  sellerType: "individual" | "corporate";
  hasReplacedPart: boolean;
  replacedPartType?: "none" | "battery_original" | "battery_aftermarket" | "screen_original" | "screen_aftermarket" | "motherboard_repair";
}

export interface SecondHandEstimateResult {
  is_estimate: true;
  reference_basis_label: string;
  reference_price_try: number;
  estimated_min_try: number;
  estimated_max_try: number;
  estimated_mid_try: number;
  applied_factors: Array<{ label: string; impact_pct: number; note: string }>;
  disclaimer_tr: string;
}

export function estimateSecondHandValue(
  input: SecondHandEstimateInput
): SecondHandEstimateResult | null {
  const verifiedNew = getAnyVerifiedTrPrice(input.phone);
  let refPrice = input.referenceNewPriceTry && input.referenceNewPriceTry > 0 ? input.referenceNewPriceTry : verifiedNew;
  let refBasis = "Doğrulanmış Güncel Sıfır Türkiye Fiyatı";

  if (!refPrice && input.phone.launch_msrp_usd) {
    // Turkey tax-adjusted rough reference when no live new TR listing exists (discontinued models)
    refPrice = Math.round(input.phone.launch_msrp_usd * 43.2 * 1.95);
    refBasis = `Lansman MSRP ($${input.phone.launch_msrp_usd}) bazlı tahmini Türkiye referansı (üretimi durmuş/doğrulanmış sıfır fiyat yok)`;
  }
  if (!refPrice) return null;

  const cond =
    DEVICE_CONDITIONS.used_tr.find((c) => c.code === input.conditionCode) ??
    DEVICE_CONDITIONS.used_tr[2];

  const factors: Array<{ label: string; impact_pct: number; note: string }> = [];

  let multiplier = cond.multiplier;
  factors.push({
    label: `Kozmetik & Genel Durum (${cond.label_tr})`,
    impact_pct: Math.round((cond.multiplier - 1) * 100),
    note: "Temel kondisyon çarpanı",
  });

  // Age depreciation (Apple holds value slightly better in Turkey market)
  const ageYears = Math.max(0, 2026 - input.phone.release_year);
  const annualDecay = input.phone.brand_slug === "apple" ? 0.08 : input.phone.brand_slug === "samsung" ? 0.11 : 0.14;
  if (ageYears > 0 && !verifiedNew) {
    const ageFactor = Math.max(0.32, 1 - ageYears * annualDecay);
    multiplier *= ageFactor;
    factors.push({
      label: `Cihaz Yaşı (${ageYears} yıl)`,
      impact_pct: Math.round((ageFactor - 1) * 100),
      note: `${input.phone.brand_name} Türkiye ikinci el değer koruma eğrisi`,
    });
  } else if (ageYears >= 2 && verifiedNew) {
    // Even if discontinued stock price is inflated (e.g. iPhone 15 Pro 94.999 TL), cap realistic resale baseline
    const ageAdj = Math.max(0.65, 1 - (ageYears - 1) * (annualDecay * 0.85));
    multiplier *= ageAdj;
    factors.push({
      label: `Model Yaşı Düzeltmesi (${ageYears} yıl)`,
      impact_pct: Math.round((ageAdj - 1) * 100),
      note: "Kısıtlı stok sıfır fiyatı etkisini dengeleme",
    });
  }

  // Battery health
  if (input.batteryHealthPct < 80) {
    multiplier *= 0.89;
    factors.push({ label: `Batarya Sağlığı (%${input.batteryHealthPct})`, impact_pct: -11, note: "%80 altı pil değişim maliyeti düşülür" });
  } else if (input.batteryHealthPct < 86) {
    multiplier *= 0.94;
    factors.push({ label: `Batarya Sağlığı (%${input.batteryHealthPct})`, impact_pct: -6, note: "Yakın vadede pil değişimi gerekir" });
  } else if (input.batteryHealthPct >= 95) {
    multiplier *= 1.03;
    factors.push({ label: `Yüksek Batarya Sağlığı (%${input.batteryHealthPct})`, impact_pct: 3, note: "Az kullanılmış batarya artısı" });
  }

  // Storage capacity bonus relative to base variant
  const minStorage = Math.min(...(input.phone.specs.storage_options_gb ?? [128]));
  if (input.storageGb > minStorage) {
    const steps = Math.min(3, Math.log2(input.storageGb / minStorage));
    const bonus = Number((steps * 0.055).toFixed(3));
    multiplier *= 1 + bonus;
    factors.push({ label: `Depolama Kapasitesi (${input.storageGb} GB)`, impact_pct: Math.round(bonus * 100), note: `Baz ${minStorage} GB sürümüne göre ek değer` });
  }

  // Warranty
  if (input.hasWarranty && input.warrantyMonthsLeft >= 12) {
    multiplier *= 1.06;
    factors.push({ label: `Devam Eden TR Garantisi (${input.warrantyMonthsLeft} ay)`, impact_pct: 6, note: "Alıcı güveni primi" });
  } else if (input.hasWarranty && input.warrantyMonthsLeft > 0) {
    multiplier *= 1.03;
    factors.push({ label: `Kalan TR Garantisi (${input.warrantyMonthsLeft} ay)`, impact_pct: 3, note: "Kısmi garanti avantajı" });
  } else {
    multiplier *= 0.95;
    factors.push({ label: "Garanti Süresi Dolmuş / Yok", impact_pct: -5, note: "Garantisiz alım riski" });
  }

  // Box & invoice
  if (!input.hasBoxAndInvoice) {
    multiplier *= 0.94;
    factors.push({ label: "Kutu / Fatura Eksik", impact_pct: -6, note: "Faturasız cihazda likidite düşer" });
  }

  // Replaced parts
  const partMap: Record<string, { mult: number; label: string; note: string }> = {
    battery_original: { mult: 0.97, label: "Yetkili Servis Orijinal Pil Değişimi", note: "Sağlıklı pil ama açılmış kasa" },
    battery_aftermarket: { mult: 0.87, label: "Yan Sanayi Pil Değişimi", note: "Orijinal olmayan parça riski" },
    screen_original: { mult: 0.86, label: "Yetkili Servis Orijinal Ekran Değişimi", note: "Kayıtlı ekran değişimi" },
    screen_aftermarket: { mult: 0.72, label: "Yan Sanayi Ekran Değişimi", note: "Görüntü kalitesi ve dokunmatik kaybı" },
    motherboard_repair: { mult: 0.62, label: "Anakart / Sıvı Teması Onarımı", note: "Yüksek arıza tekrarlama riski" },
  };
  if (input.hasReplacedPart && input.replacedPartType && partMap[input.replacedPartType]) {
    const p = partMap[input.replacedPartType];
    multiplier *= p.mult;
    factors.push({ label: p.label, impact_pct: Math.round((p.mult - 1) * 100), note: p.note });
  }

  // Seller type
  if (input.sellerType === "corporate") {
    multiplier *= 1.07;
    factors.push({ label: "Kurumsal Satıcı / Mağaza Farkı", impact_pct: 7, note: "Fatura, taksit ve mağaza kâr marjı" });
  }

  const mid = Math.max(2500, Math.round((refPrice * multiplier) / 250) * 250);
  const min = Math.max(2000, Math.round((mid * 0.92) / 250) * 250);
  const max = Math.round((mid * 1.08) / 250) * 250;

  return {
    is_estimate: true,
    reference_basis_label: refBasis,
    reference_price_try: refPrice,
    estimated_min_try: min,
    estimated_max_try: max,
    estimated_mid_try: mid,
    applied_factors: factors,
    disclaimer_tr:
      "Bu aralık canlı ilan kazıması değil; modelin referans fiyatı, yaşı, pil sağlığı, garanti ve parça geçmişine dayanan TAHMİNİ ikinci el piyasa değerlemesidir.",
  };
}

export interface AbroadCostInput {
  foreignPriceAmount: number;
  currency: "USD" | "EUR" | "GBP" | "TRY";
  exchangeRateToTry: number;
  use2027ProjectedFee: boolean;
  includeTrtBandrol: boolean;
  extraCostsTry: number; // kargo/vergi/aksesuar/pasaport ulaşım
  trEquivalentPriceTry: number | null;
}

export interface AbroadCostResult {
  device_try: number;
  imei_fee_try: number;
  imei_fee_label: string;
  trt_bandrol_try: number;
  extra_costs_try: number;
  total_cost_try: number;
  tr_price_try: number | null;
  savings_try: number | null; // positive = abroad cheaper, negative = TR cheaper
  verdict_label: string;
  verdict_tone: "positive" | "warning" | "negative";
  warnings: string[];
}

export function calculateAbroadTotalCost(
  input: AbroadCostInput,
  reg: RegulatoryConstants
): AbroadCostResult {
  const deviceTry = Math.round(
    input.currency === "TRY"
      ? input.foreignPriceAmount
      : input.foreignPriceAmount * input.exchangeRateToTry
  );
  const imeiFee = input.use2027ProjectedFee
    ? reg.imei_fee_2027_ydo_projected_try
    : reg.imei_fee_2026_try;
  const imeiLabel = input.use2027ProjectedFee
    ? `2027 YDO (%${reg.imei_2027_ydo_pct}) Tahmini IMEI Harcı`
    : "2026 Resmî IMEI Kayıt Harcı";

  const bandrolTry = input.includeTrtBandrol
    ? Math.round(reg.trt_bandrol_eur * reg.eur_try_reference)
    : 0;

  const totalCost = deviceTry + imeiFee + bandrolTry + Math.round(input.extraCostsTry || 0);
  const trPrice = input.trEquivalentPriceTry && input.trEquivalentPriceTry > 0 ? input.trEquivalentPriceTry : null;
  const savings = trPrice !== null ? trPrice - totalCost : null;

  let verdictLabel = "Toplam Maliyet Hesaplandı (Türkiye Fiyatı Girilmedi)";
  let verdictTone: "positive" | "warning" | "negative" = "warning";

  if (savings !== null) {
    if (savings >= 15000) {
      verdictLabel = `Yurt dışı kayıtlı toplamda yaklaşık ${savings.toLocaleString("tr-TR")} TL daha avantajlı görünüyor — ancak 3 yıl hat kısıtı ve garanti kaybını değerlendirin.`;
      verdictTone = "positive";
    } else if (savings > 0) {
      verdictLabel = `Fark yalnızca ${savings.toLocaleString("tr-TR")} TL — Türkiye garantisi, ikinci el satılabilirlik ve 3 yıl hat kısıtı nedeniyle Türkiye cihazı daha mantıklı.`;
      verdictTone = "warning";
    } else {
      verdictLabel = `Yurt dışı cihaz Türkiye fiyatından ${Math.abs(savings).toLocaleString("tr-TR")} TL DAHA PAHALIYA geliyor. Kesinlikle Türkiye cihazı alın.`;
      verdictTone = "negative";
    }
  }

  const warnings = [
    `2026 resmî IMEI kayıt harcı ${reg.imei_fee_2026_try.toLocaleString("tr-TR")} TL'dir. 2027 YDO (%${reg.imei_2027_ydo_pct}) aynen uygulanırsa ${reg.imei_fee_2027_ydo_projected_try.toLocaleString("tr-TR")} TL olabilir (Cumhurbaşkanı Kararı ile değişebilir).`,
    `Kayıt yapılan cihaz ${reg.passport_cooldown_years} takvim yılı boyunca yalnızca kayıt yaptıran kişinin kendi T.C. kimlik numarasına kayıtlı GSM hatlarıyla çalışır.`,
    `Her kişi ${reg.passport_cooldown_years} takvim yılında yalnızca 1 telefon kaydedebilir; kargo veya internet siparişiyle gelen cihazlar yolcu beraberi kayıt edilemez.`,
    `Kayıtsız kullanımda IMEI başına yasal süre ${reg.unregistered_days_limit} gündür; farklı cihaz IMEI birleştirme veya çift SIM uzatma yöntemleri BTK tarafından kapatılmaktadır.`,
    "İkinci el 'IMEI kayıtlı' olduğu söylenen cihazı satın almadan önce e-Devlet > BTK IMEI Sorgulama ekranından kontrol edin ve kayıt sahibi kısıtını doğrulayın.",
  ];

  return {
    device_try: deviceTry,
    imei_fee_try: imeiFee,
    imei_fee_label: imeiLabel,
    trt_bandrol_try: bandrolTry,
    extra_costs_try: Math.round(input.extraCostsTry || 0),
    total_cost_try: totalCost,
    tr_price_try: trPrice,
    savings_try: savings,
    verdict_label: verdictLabel,
    verdict_tone: verdictTone,
    warnings,
  };
}
