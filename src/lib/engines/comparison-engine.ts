import type { PhoneFullRecord } from "@/types/phone";
import { formatTRY } from "@/lib/utils";
import { getAnyVerifiedTrPrice } from "./pricing";

export interface ComparisonWeights {
  daily: number;
  gaming: number;
  camera: number;
  battery: number;
  longevity: number;
  price_value: number;
}

export const DEFAULT_COMPARISON_WEIGHTS: ComparisonWeights = {
  daily: 3,
  gaming: 3,
  camera: 3,
  battery: 4,
  longevity: 4,
  price_value: 4,
};

export interface ComparisonInsight {
  topic: string;
  headline: string;
  explanation: string;
  winner_slug: string | null;
}

export interface ComparisonResult {
  phones: Array<{
    phone: PhoneFullRecord;
    weighted_score: number;
    verified_price_try: number | null;
  }>;
  overall_winner_slug: string | null;
  real_world_insights: ComparisonInsight[];
}

export function analyzeComparison(
  phones: PhoneFullRecord[],
  weights: ComparisonWeights = DEFAULT_COMPARISON_WEIGHTS
): ComparisonResult {
  const totalW =
    weights.daily +
    weights.gaming +
    weights.camera +
    weights.battery +
    weights.longevity +
    weights.price_value || 1;

  const scored = phones.map((phone) => {
    const price = getAnyVerifiedTrPrice(phone);
    const fp = phone.scores.overall_fp ?? 65;
    const weighted =
      (phone.scores.daily * weights.daily +
        phone.scores.gaming * weights.gaming +
        phone.scores.camera * weights.camera +
        phone.scores.battery * weights.battery +
        phone.scores.longevity * weights.longevity +
        fp * weights.price_value) /
      totalW;
    return {
      phone,
      weighted_score: Math.round(weighted),
      verified_price_try: price,
    };
  });

  const sortedByWeighted = [...scored].sort((a, b) => b.weighted_score - a.weighted_score);
  const insights: ComparisonInsight[] = [];

  if (phones.length >= 2) {
    // 1. Ekran yenileme hızı gerçek yaşam analizi
    const hzValues = phones.map((p) => p.specs.refresh_rate_hz ?? 60);
    const all120Plus = hzValues.every((hz) => hz >= 120);
    if (all120Plus) {
      insights.push({
        topic: "Ekran Akıcılığı",
        headline: "Tüm cihazlarda 120 Hz veya üzeri akıcı ekran bulunuyor",
        explanation:
          "Seçtiğiniz telefonların tamamında yüksek yenileme hızı mevcut. Bu nedenle yalnızca ekran akıcılığı için daha pahalı modele geçmek mantıklı değildir; parlaklık ve yansıma önleyici kaplama daha belirleyici olur.",
        winner_slug: null,
      });
    } else {
      const topHzPhone = [...phones].sort((a, b) => (b.specs.refresh_rate_hz ?? 0) - (a.specs.refresh_rate_hz ?? 0))[0];
      const lowHzPhone = [...phones].sort((a, b) => (a.specs.refresh_rate_hz ?? 0) - (b.specs.refresh_rate_hz ?? 0))[0];
      insights.push({
        topic: "Ekran Yenileme Farkı",
        headline: `${topHzPhone.name} (${topHzPhone.specs.refresh_rate_hz} Hz) belirgin şekilde daha akıcı`,
        explanation: `${lowHzPhone.name} ${lowHzPhone.specs.refresh_rate_hz ?? 60} Hz ile sınırlı kalırken ${topHzPhone.name} kaydırma akıcılığı ve 90/120 FPS oyun desteğinde açık fark yaratır.`,
        winner_slug: topHzPhone.slug,
      });
    }

    // 2. İşlemci / Benchmark vs Günlük Kullanım
    const sortedGaming = [...phones].sort((a, b) => b.scores.gaming - a.scores.gaming);
    const topPerf = sortedGaming[0];
    const secondPerf = sortedGaming[1];
    insights.push({
      topic: "İşlemci ve Günlük Hız",
      headline: `${topPerf.name} ham güçte önde — ancak günlük kullanımda farkı tartın`,
      explanation:
        topPerf.scores.daily - secondPerf.scores.daily < 10
          ? `${topPerf.name} sentetik benchmark ve ağır oyunlarda öne çıksa da WhatsApp, Instagram, YouTube ve bankacılık gibi günlük işlerde ${secondPerf.name} ile fark belirgin olmayabilir.`
          : `${topPerf.name} hem ağır oyunlarda hem uzun vadeli çoklu görevde ${secondPerf.name} modeline göre belirgin bir donanım üstünlüğü sunar.`,
      winner_slug: topPerf.slug,
    });

    // 3. Kamera
    const sortedCam = [...phones].sort((a, b) => b.scores.camera - a.scores.camera);
    const topCam = sortedCam[0];
    const lowCam = sortedCam[sortedCam.length - 1];
    insights.push({
      topic: "Kamera ve Optik Zoom",
      headline: `Kamera lideri: ${topCam.name}`,
      explanation:
        topCam.scores.camera - lowCam.scores.camera < 10
          ? `${topCam.name} kamera donanımında daha gelişmiş olsa da iyi ışıklı gündüz fotoğraflarında fark sınırlı kalabilir; ana avantaj gece çekimi ve optik zoomdadır.`
          : `${topCam.name}, sensör/optik zoom ve video stabilizasyonunda (${topCam.specs.optical_zoom_x ? `${topCam.specs.optical_zoom_x}x optik` : "gelişmiş ana kamera"}) belirgin şekilde üstündür.`,
      winner_slug: topCam.slug,
    });

    // 4. Fiyat farkı ve bütçe analizi
    const priced = scored.filter((s) => s.verified_price_try !== null).sort((a, b) => (a.verified_price_try ?? 0) - (b.verified_price_try ?? 0));
    if (priced.length >= 2) {
      const cheapest = priced[0];
      const priciest = priced[priced.length - 1];
      const diff = (priciest.verified_price_try ?? 0) - (cheapest.verified_price_try ?? 0);
      insights.push({
        topic: "Fiyat Farkı Gerçeği",
        headline: `En ucuz ile en pahalı arasında ${formatTRY(diff)} fark var`,
        explanation: `${cheapest.phone.name} (${formatTRY(cheapest.verified_price_try)}) ile ${priciest.phone.name} (${formatTRY(priciest.verified_price_try)}) arasındaki ${formatTRY(diff)} fark; yalnızca ağır oyun, profesyonel video veya uzun menzil kamera ihtiyacınız varsa karşılığını verir.`,
        winner_slug: cheapest.weighted_score >= priciest.weighted_score - 5 ? cheapest.phone.slug : priciest.phone.slug,
      });
    }

    // 5. Batarya & Güncelleme
    const sortedLongevity = [...phones].sort(
      (a, b) => (b.software_support.expected_eol_year ?? 0) - (a.software_support.expected_eol_year ?? 0)
    );
    insights.push({
      topic: "Uzun Kullanım ve Güncelleme",
      headline: `En uzun destek ufku: ${sortedLongevity[0].name} (${sortedLongevity[0].software_support.expected_eol_year ?? "Doğrulanamadı"})`,
      explanation: `Telefonunuzu 4+ yıl kullanmayı planlıyorsanız güvenlik güncelleme süresi ve servis erişilebilirliği kritik önem taşır.`,
      winner_slug: sortedLongevity[0].slug,
    });
  }

  return {
    phones: scored,
    overall_winner_slug: sortedByWeighted[0]?.phone.slug ?? null,
    real_world_insights: insights,
  };
}
