import type {
  DecisionReport,
  DecisionWizardInput,
  PhoneFullRecord,
  TransitionDimension,
  VerdictCode,
} from "@/types/phone";
import { displaySpec, formatTRY } from "@/lib/utils";
import { estimateSecondHandValue, getAnyVerifiedTrPrice, getBestVerifiedPrice } from "./pricing";

function scorePhoneForUser(phone: PhoneFullRecord, input: DecisionWizardInput): {
  score: number;
  reasons: string[];
  tradeoffs: string[];
} {
  const p = input.priorities;
  const s = phone.specs;
  const reasons: string[] = [];
  const tradeoffs: string[] = [];

  const gamingNeed =
    input.usage_scenarios.some((u) =>
      ["competitive_fps", "pubg", "standoff2", "codm", "fortnite", "genshin", "aaa_gaming", "emulation"].includes(u)
    ) || (p.gaming ?? 0) >= 4 || (p.fps_120 ?? 0) >= 4;

  const cameraNeed =
    input.usage_scenarios.some((u) =>
      ["photography", "portrait", "night_photo", "video_4k_8k", "content_creation"].includes(u)
    ) || (p.camera ?? 0) >= 4 || (p.video ?? 0) >= 4;

  const batteryNeed =
    input.usage_intensity === "5_8h" ||
    input.usage_intensity === "8h_plus" ||
    input.usage_scenarios.includes("long_usage") ||
    (p.battery ?? 0) >= 4;

  const longevityNeed = input.budget_philosophy === "long_term" || (p.longevity ?? 0) >= 4 || (p.updates ?? 0) >= 4;
  const compactNeed = (p.compact_size ?? 0) >= 4;

  // Weighted base score
  const wDaily = 0.22;
  const wGaming = gamingNeed ? 0.28 : 0.08;
  const wCamera = cameraNeed ? 0.28 : 0.10;
  const wBattery = batteryNeed ? 0.22 : 0.14;
  const wLongevity = longevityNeed ? 0.22 : 0.12;
  const wPremium = input.budget_philosophy === "premium" ? 0.20 : 0.06;

  const totalW = wDaily + wGaming + wCamera + wBattery + wLongevity + wPremium;
  let score =
    (phone.scores.daily * wDaily +
      phone.scores.gaming * wGaming +
      phone.scores.camera * wCamera +
      phone.scores.battery * wBattery +
      phone.scores.longevity * wLongevity +
      phone.scores.premium * wPremium) /
    totalW;

  // OS & ecosystem alignment
  if (input.preferred_os !== "any") {
    if (phone.os_family === input.preferred_os) {
      score += 6;
    } else if (!input.willing_to_leave_ecosystem) {
      score -= 18;
      tradeoffs.push(`Tercih ettiğiniz ${input.preferred_os} ekosisteminden farklı (${phone.os_family}).`);
    } else {
      score -= 5;
    }
  }

  // Brand likes/dislikes
  if (input.disliked_brands.includes(phone.brand_slug)) {
    score -= 22;
    tradeoffs.push(`İstemediğiniz markalar listesinde (${phone.brand_name}).`);
  }
  if (input.liked_brands.includes(phone.brand_slug)) {
    score += 4;
  }

  // Competitive 120 FPS strict screen check
  if (gamingNeed && (s.refresh_rate_hz ?? 60) < 120) {
    score -= 20;
    tradeoffs.push(`Ekran ${s.refresh_rate_hz ?? 60} Hz ile sınırlı; 120 FPS rekabetçi oyun veremez.`);
  } else if (gamingNeed && (s.refresh_rate_hz ?? 60) >= 120) {
    if (s.has_vapor_chamber) {
      score += 5;
      reasons.push("120+ Hz ekran ve buhar odası soğutma ile uzun oyun seanslarında daha kararlı.");
    } else {
      reasons.push(`${s.refresh_rate_hz} Hz ekran ile yüksek FPS oyun desteği.`);
    }
  }

  // Camera specifics
  if (cameraNeed) {
    if (s.periscope_camera || s.telephoto_camera) {
      score += 5;
      reasons.push(`Gerçek optik yakınlaştırma (${s.optical_zoom_x ?? 3}x) ve OIS destekli ana kamera.`);
    } else {
      tradeoffs.push("Özel optik telefoto/periskop lens bulunmuyor.");
    }
  }

  // Battery specifics
  if (batteryNeed && (s.battery_mah ?? 0) >= 5000) {
    score += 4;
    reasons.push(`${s.battery_mah} mAh batarya kapasitesi yoğun günlük kullanıma uygun.`);
  } else if (batteryNeed && (s.battery_mah ?? 5000) < 4000) {
    score -= 7;
    tradeoffs.push(`Kompakt batarya (${s.battery_mah ?? "?"} mAh) yoğun kullanımda gün içinde şarj gerektirebilir.`);
  }

  // Compact preference
  if (compactNeed && (s.screen_size_inches ?? 6.7) <= 6.36) {
    score += 6;
    reasons.push(`${s.screen_size_inches}" ekran boyutuyla tek elle rahat ergonomi.`);
  } else if (compactNeed && (s.screen_size_inches ?? 6.1) >= 6.75) {
    score -= 8;
    tradeoffs.push(`${s.screen_size_inches}" büyük kasa tek elle kullanıma uygun değil.`);
  }

  // Longevity
  const eol = phone.software_support.expected_eol_year;
  if (longevityNeed && eol && eol >= 2031) {
    score += 6;
    reasons.push(`${eol} yılına kadar uzun yazılım ve güvenlik güncellemesi desteği.`);
  } else if (eol && eol <= 2027) {
    score -= 10;
    tradeoffs.push(`Yazılım desteği yakında sona eriyor (${eol}).`);
  }

  // Official TR warranty/service
  if (!phone.official_tr_sold) {
    score -= 8;
    tradeoffs.push("Türkiye'de resmi distribütör/üretici servisi bulunmuyor.");
  }

  // Discontinued overpriced trap (e.g. iPhone 15 Pro or Galaxy A55 new stock)
  if (phone.production_status === "discontinued") {
    score -= 12;
    tradeoffs.push("Üretimi durmuş model; sıfır kalan stok fiyatları güncel nesilden pahalı olabiliyor.");
  }

  // Value/FP boost when budget protection is primary
  if ((input.budget_philosophy === "protect_budget" || input.budget_philosophy === "best_fp") && phone.scores.overall_fp) {
    score += (phone.scores.overall_fp - 70) * 0.25;
    if (phone.scores.overall_fp >= 82) {
      reasons.push(`Yüksek fiyat/performans skoru (${phone.scores.overall_fp}/100) ile bütçeyi korur.`);
    }
  }

  if (reasons.length === 0) {
    reasons.push(`${phone.scores.daily}/100 günlük akıcılık ve ${phone.scores.battery}/100 pil dengesi.`);
  }

  return {
    score: Math.min(99, Math.max(20, Math.round(score))),
    reasons: reasons.slice(0, 4),
    tradeoffs: tradeoffs.slice(0, 3),
  };
}

function buildTransitionDimensions(
  current: PhoneFullRecord,
  target: PhoneFullRecord
): TransitionDimension[] {
  const cs = current.specs;
  const ts = target.specs;

  const dims: TransitionDimension[] = [];

  // 1. İşlemci
  const cGb = current.benchmarks.find((b) => b.suite_name === "Geekbench" && b.metric_name.includes("Multi"))?.score;
  const tGb = target.benchmarks.find((b) => b.suite_name === "Geekbench" && b.metric_name.includes("Multi"))?.score;
  const cpuGainPct = cGb && tGb ? Math.round(((tGb - cGb) / cGb) * 100) : null;
  dims.push({
    category: "İşlemci (CPU)",
    current_value: displaySpec(cs.chipset),
    target_value: displaySpec(ts.chipset),
    impact_level: cpuGainPct === null ? "unverified" : cpuGainPct >= 35 ? "high_gain" : cpuGainPct >= 15 ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      cpuGainPct !== null
        ? cpuGainPct >= 35
          ? `Geekbench 6 çoklu çekirdekte yaklaşık +%${cpuGainPct} artış. Ağır oyun, video işleme ve 4-5 yıllık ömürde hissedilir.`
          : `Çoklu çekirdekte yaklaşık +%${cpuGainPct} fark var; WhatsApp, Instagram ve YouTube gibi günlük uygulamalarda belirgin hız farkı yaratmaz.`
        : "Her iki cihaz için eşdeğer Geekbench sürümü doğrulanamadı; gerçek fark işlemci nesline göre sınırlı veya orta düzeyde olabilir.",
  });

  // 2. GPU & Oyun + Uzun Süreli FPS
  const cHz = cs.refresh_rate_hz ?? 60;
  const tHz = ts.refresh_rate_hz ?? 60;
  const gamingDiff = target.scores.gaming - current.scores.gaming;
  dims.push({
    category: "GPU, Oyun ve Uzun Süreli FPS",
    current_value: `${displaySpec(cs.gpu_model)} · ${cHz} Hz · ${cs.has_vapor_chamber ? "Buhar odalı" : "Buhar odası yok"}`,
    target_value: `${displaySpec(ts.gpu_model)} · ${tHz} Hz · ${ts.has_vapor_chamber ? "Buhar odalı" : "Buhar odası yok"}`,
    impact_level: gamingDiff >= 18 || (cHz < 120 && tHz >= 120) ? "high_gain" : gamingDiff >= 7 ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      cHz < 120 && tHz >= 120
        ? `60 Hz'den ${tHz} Hz'e geçiş rekabetçi oyunlarda (PUBG/Standoff 2/CODM) 120 FPS kilidini açar; en net hissedilen kazanımlardan biridir.`
        : !cs.has_vapor_chamber && ts.has_vapor_chamber
        ? "Her iki cihaz da yüksek FPS açabilse de hedefteki buhar odası soğutma 45-60 dakikalık seanslarda FPS düşüşünü ve ekran kararmasını azaltır."
        : "Mevcut cihazınız da benzer FPS sınıfında; yalnızca oyun akıcılığı için geçiş yapmak yüksek maliyete değmeyebilir.",
  });

  // 3. Ekran
  dims.push({
    category: "Ekran Kalitesi ve Boyut",
    current_value: `${displaySpec(cs.screen_size_inches, '"')} · ${displaySpec(cs.panel_type)} · ${cHz} Hz`,
    target_value: `${displaySpec(ts.screen_size_inches, '"')} · ${displaySpec(ts.panel_type)} · ${tHz} Hz`,
    impact_level: cHz < tHz || (!(cs.panel_type ?? "").includes("OLED") && (ts.panel_type ?? "").includes("OLED")) ? "high_gain" : Math.abs((ts.screen_size_inches ?? 0) - (cs.screen_size_inches ?? 0)) >= 0.5 ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      cHz === tHz && (cs.panel_type ?? "").includes("OLED") && (ts.panel_type ?? "").includes("OLED")
        ? `Her iki telefonda da ${tHz} Hz OLED ekran bulunuyor. Yalnızca ekran akıcılığı için cihaz değiştirmek mantıklı değil.`
        : `Ekran teknolojisi veya yenileme hızında gözle görülür iyileşme sağlanır.`,
  });

  // 4. Kamera
  const camDiff = target.scores.camera - current.scores.camera;
  dims.push({
    category: "Kamera ve Video",
    current_value: `${displaySpec(cs.main_camera_mp, "MP")} · Zoom: ${cs.optical_zoom_x ? `${cs.optical_zoom_x}x optik` : "Optik telefoto yok"}`,
    target_value: `${displaySpec(ts.main_camera_mp, "MP")} · Zoom: ${ts.optical_zoom_x ? `${ts.optical_zoom_x}x optik` : "Optik telefoto yok"}`,
    impact_level: camDiff >= 15 ? "high_gain" : camDiff >= 6 ? "moderate_gain" : camDiff < -4 ? "downgrade" : "minimal_difference",
    real_world_explanation:
      camDiff >= 15
        ? "Gece çekimi, optik yakınlaştırma ve video detayında belirgin sınıf atlaması."
        : "Gündüz sosyal medya fotoğraflarında fark sınırlı kalabilir; ana kazanım düşük ışık ve zoom çekimindedir.",
  });

  // 5. Batarya ve Şarj
  const mahDiff = (ts.battery_mah ?? 0) - (cs.battery_mah ?? 0);
  dims.push({
    category: "Batarya ve Şarj Hızı",
    current_value: `${displaySpec(cs.battery_mah, "mAh")} · ${displaySpec(cs.wired_charging_w, "W")}`,
    target_value: `${displaySpec(ts.battery_mah, "mAh")} · ${displaySpec(ts.wired_charging_w, "W")}`,
    impact_level: mahDiff >= 1000 || (ts.wired_charging_w ?? 0) - (cs.wired_charging_w ?? 0) >= 35 ? "high_gain" : mahDiff >= 400 ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      mahDiff >= 1000
        ? `Yaklaşık +${mahDiff} mAh daha büyük pil; yoğun kullanımda hissedilir biçimde daha uzun ekran süresi sunar.`
        : "Pil kapasitesi artışı orta/sınırlı düzeyde; mevcut cihazınızda yalnızca pil yıprandıysa yeni telefon yerine pil değişimi çok daha ucuzdur.",
  });

  // 6. Isınma ve Termal Yönetim
  dims.push({
    category: "Isınma ve Termal Kararlılık",
    current_value: displaySpec(cs.cooling_system),
    target_value: displaySpec(ts.cooling_system),
    impact_level: !cs.has_vapor_chamber && ts.has_vapor_chamber ? "high_gain" : "minimal_difference",
    real_world_explanation:
      !cs.has_vapor_chamber && ts.has_vapor_chamber
        ? "Buhar odası soğutma sistemine geçiş, uzun oyun ve 4K video kayıtlarında kasa ısınmasını belirgin azaltır."
        : "Termal tasarımda devrimsel fark yok; kılıf seçimi ve ortam sıcaklığı hâlâ belirleyicidir.",
  });

  // 7. RAM ve Depolama
  const cRam = Math.max(...(cs.ram_options_gb ?? [0]));
  const tRam = Math.max(...(ts.ram_options_gb ?? [0]));
  dims.push({
    category: "RAM ve Depolama",
    current_value: `${cRam ? `${cRam} GB` : "Doğrulanamadı"} · ${displaySpec(cs.storage_type)}`,
    target_value: `${tRam ? `${tRam} GB` : "Doğrulanamadı"} · ${displaySpec(ts.storage_type)}`,
    impact_level: tRam - cRam >= 4 ? "high_gain" : tRam > cRam ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      tRam >= 12 && cRam <= 8
        ? "12 GB+ RAM, arka planda uygulama tutma ve önümüzdeki yılların cihaz içi yapay zekâ özellikleri için ciddi konfor sağlar."
        : "RAM ve depolama hızında günlük akıcılığı değiştirecek büyük bir sıçrama yok.",
  });

  // 8. Yazılım, Güncelleme & Kullanım Ömrü
  const cEol = current.software_support.expected_eol_year ?? 2027;
  const tEol = target.software_support.expected_eol_year ?? 2030;
  dims.push({
    category: "Yazılım, Ekosistem ve Kullanım Ömrü",
    current_value: `${current.os_family} · Tahmini destek sonu: ${cEol}`,
    target_value: `${target.os_family} · Tahmini destek sonu: ${tEol}`,
    impact_level: tEol - cEol >= 3 ? "high_gain" : tEol > cEol ? "moderate_gain" : "minimal_difference",
    real_world_explanation:
      current.os_family !== target.os_family
        ? `${current.os_family} → ${target.os_family} geçişi veri aktarımı ve mevcut saat/kulaklık aksesuar uyumluluğu gerektirir.`
        : `Aynı ${target.os_family} ekosisteminde kalırsınız; güncelleme ömrünüz yaklaşık +${Math.max(0, tEol - cEol)} yıl uzar.`,
  });

  return dims;
}

export function generateDecisionReport(
  input: DecisionWizardInput,
  allPhones: PhoneFullRecord[]
): DecisionReport {
  const currentPhone = input.has_current_phone && input.current_phone_slug
    ? allPhones.find((p) => p.slug === input.current_phone_slug) ?? null
    : null;

  // Estimate current resale value if selling
  const resaleEst = currentPhone
    ? estimateSecondHandValue({
        phone: currentPhone,
        storageGb: input.current_storage_gb || 128,
        batteryHealthPct: input.battery_health_pct,
        conditionCode:
          input.physical_damage_severity === "major_fault"
            ? "used_faulty"
            : input.physical_damage_severity === "cracked_screen"
            ? "used_cosmetic"
            : input.physical_damage_severity === "minor_cosmetic"
            ? "used_fair"
            : "used_very_clean",
        hasWarranty: input.years_owned < 2,
        warrantyMonthsLeft: Math.max(0, 24 - input.years_owned * 12),
        hasBoxAndInvoice: true,
        sellerType: "individual",
        hasReplacedPart: false,
      })
    : null;

  // Effective maximum budget (strictly enforced — NEVER recommend over-budget as primary!)
  const estimatedTradeMid = input.will_sell_current && resaleEst ? resaleEst.estimated_mid_try : 0;
  const strictMaxBudget =
    input.will_sell_current && input.max_additional_cash_try > 0
      ? Math.min(input.max_budget_try, estimatedTradeMid + input.max_additional_cash_try)
      : input.max_budget_try;

  // Score all candidate phones (excluding current phone)
  const candidates = allPhones
    .filter((p) => p.slug !== currentPhone?.slug)
    .map((phone) => {
      const verifiedPrice = getAnyVerifiedTrPrice(phone);
      const { score, reasons, tradeoffs } = scorePhoneForUser(phone, input);
      const withinBudget = verifiedPrice !== null ? verifiedPrice <= strictMaxBudget : false;
      return {
        phone,
        verified_price_try: verifiedPrice,
        match_score: score,
        why_recommended: reasons,
        tradeoffs,
        within_budget: withinBudget,
        cheaper_alternative_note: null as string | null,
      };
    });

  // Strict budget filter for primary recommendations (only verified prices within budget)
  const withinBudgetVerified = candidates
    .filter((c) => c.within_budget && c.verified_price_try !== null && c.phone.production_status !== "discontinued")
    .sort((a, b) => b.match_score - a.match_score);

  const fallbackUnpriced = candidates
    .filter((c) => c.verified_price_try === null && c.phone.official_tr_sold)
    .sort((a, b) => b.match_score - a.match_score);

  const topRecs = withinBudgetVerified.slice(0, 4);
  if (topRecs.length < 3) {
    // Add reference unpriced matches clearly marked as unverified price if budget pool is narrow
    for (const item of fallbackUnpriced.slice(0, 3 - topRecs.length)) {
      topRecs.push({
        ...item,
        tradeoffs: [...item.tradeoffs, "Doğrulanmış güncel Türkiye fiyatı henüz kayıtlı değil; bütçe kontrolü yapmadan karar vermeyin."],
      });
    }
  }

  // Add cheaper alternative notes where applicable
  const cheapestStrong = withinBudgetVerified.find(
    (c) => (c.verified_price_try ?? 999999) <= (topRecs[0]?.verified_price_try ?? 999999) * 0.65 && c.match_score >= 70
  );
  if (topRecs[0] && cheapestStrong && cheapestStrong.phone.slug !== topRecs[0].phone.slug) {
    const diff = (topRecs[0].verified_price_try ?? 0) - (cheapestStrong.verified_price_try ?? 0);
    topRecs[0].cheaper_alternative_note = `Bütçenizi korumak isterseniz ${cheapestStrong.phone.name} (${formatTRY(cheapestStrong.verified_price_try)}) yaklaşık ${formatTRY(diff)} daha ucuz bir alternatif olarak ihtiyaçlarınızın büyük bölümünü karşılayabilir.`;
  }

  const bestTarget = topRecs[0] ?? null;

  // Evaluate Current Phone Adequacy
  let currentAnalysis: DecisionReport["current_phone_analysis"] = null;
  if (input.has_current_phone) {
    const currentName = currentPhone?.name || input.current_phone_custom_name || "Mevcut Telefonunuz";
    const eol = currentPhone?.software_support.expected_eol_year ?? (2026 + Math.max(0, 4 - input.years_owned));
    const remainingYears = Math.max(0, eol - 2026);
    const hwScore = currentPhone ? currentPhone.scores.daily : Math.max(40, 82 - input.years_owned * 9);
    const severeIssues = input.issues.filter((i) =>
      ["slowing", "gaming_fps_drop", "camera_weak", "screen_bad", "no_updates"].includes(i)
    );
    const onlyBatteryOrMinor =
      input.issues.length > 0 &&
      input.issues.every((i) => ["battery_drain", "heating"].includes(i)) &&
      input.physical_damage_severity === "none";

    const meetsNeeds =
      hwScore >= 72 &&
      remainingYears >= 2 &&
      input.physical_damage_severity !== "major_fault" &&
      input.physical_damage_severity !== "cracked_screen" &&
      severeIssues.length <= 1;

    currentAnalysis = {
      phone_name: currentName,
      phone_slug: currentPhone?.slug ?? null,
      hardware_adequacy_score: hwScore,
      software_support_status:
        remainingYears >= 3
          ? `Güçlü destek devam ediyor (tahmini ${eol} yılına kadar)`
          : remainingYears >= 1
          ? `Kısıtlı süre kaldı (tahmini ${eol} sonu)`
          : "Güncelleme desteği sona erdi veya bitmek üzere",
      battery_diagnosis:
        input.battery_health_pct < 80
          ? `Pil sağlığı kritik seviyede (%${input.battery_health_pct}). Yalnızca batarya değişimi cihazı ciddi biçimde canlandırır.`
          : input.battery_health_pct < 87
          ? `Pil sağlığı orta düzeyde (%${input.battery_health_pct}); 6-12 ay içinde pil değişimi düşünülebilir.`
          : `Pil sağlığı gayet iyi (%${input.battery_health_pct}).`,
      performance_diagnosis: onlyBatteryOrMinor
        ? "Donanımınız günlük kullanım için yeterli; yaşadığınız ısınma/şarj şikayetlerinin ana kaynağı yıpranmış batarya olabilir."
        : severeIssues.length >= 2
        ? "Kullanım senaryolarınız mevcut donanımın sınırlarını zorluyor."
        : "Mevcut donanım günlük işlerinizin büyük kısmını sorunsuz karşılıyor.",
      meets_needs: meetsNeeds,
      estimated_remaining_years: remainingYears,
    };
  }

  // ===========================================================================
  // KARAR MOTORU (ANTI-OVERCONSUMPTION / BÜTÇE KORUYUCU)
  // ===========================================================================
  let verdictCode: VerdictCode = "buy_new";
  let verdictTitle = "İhtiyacınıza Uygun Yeni Telefon Alabilirsiniz";
  let verdictSummary = "";
  let verdictTone: DecisionReport["verdict_tone"] = "recommended";
  const rationale: string[] = [];

  const wantsCompetitive120 = input.usage_scenarios.some((u) => ["competitive_fps", "pubg", "standoff2", "codm"].includes(u));
  const currentLocked60 = currentPhone ? (currentPhone.specs.refresh_rate_hz ?? 60) < 120 : false;
  const batteryCost = currentPhone?.specs.battery_replacement_cost_try ?? 3500;
  const bestPriceObj = bestTarget ? getBestVerifiedPrice(bestTarget.phone, "new_tr") : null;

  if (input.has_current_phone && currentAnalysis) {
    const onlyBatteryIssue =
      input.battery_health_pct <= 82 &&
      input.physical_damage_severity === "none" &&
      currentAnalysis.hardware_adequacy_score >= 68 &&
      currentAnalysis.estimated_remaining_years >= 2 &&
      !(wantsCompetitive120 && currentLocked60) &&
      !input.issues.includes("camera_weak");

    if (onlyBatteryIssue) {
      verdictCode = "replace_battery";
      verdictTitle = "Yeni Telefon Alma — Sadece Batarya Değiştir";
      verdictTone = "save_money";
      verdictSummary = `${currentAnalysis.phone_name} donanım olarak 2026 sonunda hâlâ güçlü ve ${currentAnalysis.estimated_remaining_years} yıl daha yazılım desteği sunuyor. Sadece pil sağlığı (%${input.battery_health_pct}) yüzünden yeni cihaza geçmek gereksiz masraftır.`;
      rationale.push(`Yetkili serviste tahmini ${formatTRY(batteryCost)} batarya değişimiyle cihazınızı 1,5 - 2 yıl daha ilk günkü akıcılığına yakın kullanabilirsiniz.`);
      rationale.push("Yıpranmış piller işlemcinin voltajını düşürdüğü için kasma ve ısınma şikayetleri pil değişimiyle büyük ölçüde düzelir.");
    } else if (
      currentAnalysis.meets_needs &&
      input.satisfaction !== "low" &&
      !(wantsCompetitive120 && currentLocked60)
    ) {
      verdictCode = "keep_current";
      verdictTitle = "Mevcut Telefonunu Kullanmaya Devam Et";
      verdictTone = "save_money";
      verdictSummary = `${currentAnalysis.phone_name} mevcut kullanım senaryolarınızı karşılıyor. Bu aşamada yeni bir telefona geçmek vereceğiniz ek paranın karşılığını gerçek hayatta vermeyecektir.`;
      rationale.push(`Mevcut cihazınızın donanım yeterlilik skoru ${currentAnalysis.hardware_adequacy_score}/100 ve yazılım desteği devam ediyor.`);
      if (bestTarget?.verified_price_try) {
        const netDiff = bestTarget.verified_price_try - estimatedTradeMid;
        rationale.push(`En yakın önerilen model (${bestTarget.phone.name}) için cebinizden net ~${formatTRY(Math.max(0, netDiff))} çıkacak; günlük kullanımda kazanacağınız fark bu tutara değmiyor.`);
      }
    } else if (
      input.physical_damage_severity === "cracked_screen" &&
      currentAnalysis.hardware_adequacy_score >= 76 &&
      currentAnalysis.estimated_remaining_years >= 2
    ) {
      verdictCode = "repair_current";
      verdictTitle = "Önce Orijinal Tamir Maliyetini Kontrol Et";
      verdictTone = "cautious";
      verdictSummary = `${currentAnalysis.phone_name} donanım açısından hâlâ güncel. Ekran onarım maliyeti cihazın ikinci el değerinin %35'inin altındaysa tamir ettirmek yeni telefon almaktan çok daha ekonomiktir.`;
      rationale.push("Yetkili servis ekran değişim fiyatını alın; onarım maliyeti 12-15 bin TL üzerindeyse yeni/ikinci el alternatiflere yönelin.");
    } else if (
      bestPriceObj &&
      bestPriceObj.price_min_try &&
      bestPriceObj.price_try > bestPriceObj.price_min_try * 1.12 &&
      currentAnalysis.estimated_remaining_years >= 1 &&
      input.physical_damage_severity !== "major_fault"
    ) {
      verdictCode = "wait_for_price_drop";
      verdictTitle = "Bir Süre Daha Bekle ve Fiyat Alarmı Kur";
      verdictTone = "cautious";
      verdictSummary = `Hedef model (${bestTarget?.phone.name}) son dönemdeki en düşük fiyatının (${formatTRY(bestPriceObj.price_min_try)}) belirgin biçimde üzerinde (${formatTRY(bestPriceObj.price_try)}). Mevcut telefonunuz çalışır durumdayken acele etmeyin.`;
      rationale.push("Fiyat alarmı kurarak son 90 günlük dip banda yaklaşmasını beklemek size 10.000 TL'ye yakın tasarruf sağlayabilir.");
    } else if (
      withinBudgetVerified.length === 0 &&
      (input.consider_used || input.consider_refurbished)
    ) {
      verdictCode = input.consider_refurbished ? "buy_refurbished" : "buy_used";
      verdictTitle = input.consider_refurbished
        ? "12 Ay Garantili Yenilenmiş Cihaz Değerlendir"
        : "Temiz İkinci El Türkiye Cihazı Al";
      verdictTone = "cautious";
      verdictSummary = `${formatTRY(strictMaxBudget)} bütçe içinde sıfır cihaz yerine temiz ikinci el veya Ticaret Bakanlığı lisanslı 12 ay garantili yenilenmiş bir üst segment cihaz çok daha yüksek değer sunar.`;
      rationale.push("İkinci el alımda mutlaka e-Devlet IMEI sorgulaması, pil sağlığı (%85+) ve değişen parça kontrolü yapın.");
    } else if (
      input.budget_philosophy === "protect_budget" &&
      bestTarget?.verified_price_try &&
      bestTarget.verified_price_try <= input.max_budget_try * 0.72
    ) {
      verdictCode = "switch_more_affordable";
      verdictTitle = "Bütçeni Zorlamadan Daha Uygun Fiyatlı Modele Geç";
      verdictTone = "recommended";
      verdictSummary = `Maksimum bütçeniz ${formatTRY(input.max_budget_try)} olsa da, ${bestTarget.phone.name} (${formatTRY(bestTarget.verified_price_try)}) tüm temel ihtiyaçlarınızı karşılayarak cebinizde ciddi nakit bırakıyor.`;
      rationale.push("Pahalı telefon her zaman sizin için daha iyi telefon değildir; kullanmadığınız kamera/pro özelliklere ekstra ödeme yapmaktan kaçının.");
    } else if (
      input.consider_abroad &&
      bestTarget?.verified_price_try &&
      bestTarget.verified_price_try >= 110000
    ) {
      verdictCode = "consider_abroad";
      verdictTitle = "Yurt Dışı + 54.258 TL IMEI Harcı Hesabını Karşılaştır";
      verdictTone = "cautious";
      verdictSummary = `110.000 TL üzerindeki ultra amiral gemilerinde halihazırda yurt dışı seyahatiniz varsa toplam maliyet avantajı doğabilir; ancak 3 yıl hat kısıtı ve garanti kaybını Yurt Dışı Hesaplayıcı ile mutlaka kontrol edin.`;
      rationale.push("54.258 TL 2026 IMEI harcı + 20€ bandrol eklendikten sonra en az 15.000 TL net fark yoksa Türkiye cihazı her zaman daha güvenlidir.");
    } else if (
      currentPhone &&
      bestTarget &&
      (bestTarget.phone.segment === "flagship" || bestTarget.phone.segment === "ultra_flagship") &&
      (currentPhone.segment === "entry" || currentPhone.segment === "budget" || currentPhone.segment === "midrange")
    ) {
      verdictCode = "upgrade_upper_segment";
      verdictTitle = "Üst Segment Modele Geçiş Mantıklı";
      verdictTone = "recommended";
      verdictSummary = `${currentPhone.name} cihazından ${bestTarget.phone.name} modeline geçiş; ekran, kamera, hız ve 5-7 yıllık kullanım ömründe net bir sınıf atlaması sunuyor.`;
      rationale.push("Yeni cihazınız kullanım yoğunluğunuza ve önceliklerinize doğrudan cevap veriyor.");
    } else {
      verdictCode = "buy_new";
      verdictTitle = "Yeni Telefon Almak İhtiyacınız İçin Mantıklı";
      verdictTone = "recommended";
      verdictSummary = `Mevcut cihazınız kullanım ihtiyaçlarınızı karşılamakta zorlanıyor. Bütçeniz dahilinde ${bestTarget?.phone.name ?? "önerilen modeller"} belirgin bir iyileşme sağlar.`;
      rationale.push("Öneriler bütçenizi aşmayan doğrulanmış modeller arasından önceliklerinize göre ağırlıklandırılmıştır.");
    }
  } else {
    // No current phone entered
    verdictCode = "buy_new";
    verdictTitle = bestTarget
      ? `Bütçeniz İçin En Doğru Seçim: ${bestTarget.phone.name}`
      : "Bütçenize Uygun Seçenekler Listelendi";
    verdictTone = "recommended";
    verdictSummary = `Kullanım senaryolarınız ve ${formatTRY(strictMaxBudget)} bütçe sınırınız doğrultusunda gereksiz harcama yaptırmayan en dengeli modelleri sıraladık.`;
    rationale.push("Bütçenizi aşan modeller ana öneri olarak listelenmemiştir.");
  }

  // Transition Analysis
  const transitionAnalysis =
    currentPhone && bestTarget
      ? (() => {
          const dims = buildTransitionDimensions(currentPhone, bestTarget.phone);
          const highGains = dims.filter((d) => d.impact_level === "high_gain").length;
          const targetPrice = bestTarget.verified_price_try;
          const netCash = targetPrice !== null ? Math.max(0, targetPrice - estimatedTradeMid) : null;
          return {
            from_name: currentPhone.name,
            to_name: bestTarget.phone.name,
            to_slug: bestTarget.phone.slug,
            headline_gain:
              highGains >= 4
                ? `${highGains} ana kategoride belirgin sınıf atlaması elde edersiniz.`
                : highGains >= 2
                ? `${highGains} alanda net kazanım, diğer alanlarda ılımlı iyileşme görürsünüz.`
                : "Donanım kazanımı sınırlı; günlük deneyimde devrimsel fark beklenmez.",
            is_worth_the_cost:
              netCash !== null
                ? verdictTone === "save_money"
                  ? `Bu geçiş için cebinizden tahmini ${formatTRY(netCash)} çıkacak. Kazanacağınız pratik fark bu maliyete değmiyor.`
                  : `Tahmini net ${formatTRY(netCash)} ek maliyet karşılığında ${highGains} temel alanda somut iyileşme alacaksınız.`
                : "Hedef modelin doğrulanmış güncel Türkiye fiyatı henüz girilmediği için net maliyet hesabı yapılamadı.",
            dimensions: dims,
          };
        })()
      : null;

  // Financial Analysis (Explicitly marked estimates!)
  const targetPrice = bestTarget?.verified_price_try ?? null;
  const netOutOfPocket =
    targetPrice !== null ? Math.max(0, targetPrice - estimatedTradeMid) : null;
  const isApple = bestTarget?.phone.brand_slug === "apple";
  const r1 = isApple ? 0.80 : 0.72;
  const r2 = isApple ? 0.66 : 0.56;
  const r3 = isApple ? 0.54 : 0.43;

  const projected1y = targetPrice ? Math.round((targetPrice * r1) / 500) * 500 : null;
  const projected2y = targetPrice ? Math.round((targetPrice * r2) / 500) * 500 : null;
  const projected3y = targetPrice ? Math.round((targetPrice * r3) / 500) * 500 : null;
  const costPerMonth3y =
    targetPrice && projected3y !== null ? Math.round((targetPrice - projected3y) / 36) : null;

  const priceTrendNote = bestPriceObj?.change_30d_pct
    ? bestPriceObj.change_30d_pct < -2
      ? `Son 30 günde %${Math.abs(bestPriceObj.change_30d_pct)} düşüş eğiliminde.`
      : bestPriceObj.change_30d_pct > 5
      ? `Son 30 günde +%${bestPriceObj.change_30d_pct} yükselmiş; kampanya takibi önerilir.`
      : `Son 30 günde yatay/ılımlı seyir (%${bestPriceObj.change_30d_pct}).`
    : "Yeterli uzun vadeli fiyat geçmişi verisi birikmediği için kesin fiyat düşüş tahmini verilmiyor.";

  return {
    generated_at: new Date().toISOString(),
    verdict_code: verdictCode,
    verdict_title: verdictTitle,
    verdict_summary: verdictSummary,
    verdict_tone: verdictTone,
    rationale_points: rationale,
    anti_waste_note:
      "PhoneWise felsefesi: Pahalı cihaz satmak değil, ihtiyacınız olmayan donanıma fazla para ödemenizi önlemektir. Her zaman en az 3 yıl kullanabileceğiniz optimum fiyat/fayda noktasını hedefleriz.",
    current_phone_analysis: currentAnalysis,
    top_recommendations: topRecs,
    transition_analysis: transitionAnalysis,
    financial_analysis: {
      current_resale_estimate_min_try: resaleEst?.estimated_min_try ?? null,
      current_resale_estimate_max_try: resaleEst?.estimated_max_try ?? null,
      target_price_try: targetPrice,
      net_out_of_pocket_try: netOutOfPocket,
      battery_repair_alternative_try: input.has_current_phone ? batteryCost : null,
      price_trend_note: priceTrendNote,
      projected_value_1y_try: projected1y,
      projected_value_2y_try: projected2y,
      projected_value_3y_try: projected3y,
      cost_per_month_over_3y_try: costPerMonth3y,
      spending_assessment:
        verdictTone === "save_money"
          ? "Yüksek olasılıkla gereksiz harcama — mevcut cihazı koruyarak veya pil değiştirerek bütçenizi koruyabilirsiniz."
          : netOutOfPocket !== null && netOutOfPocket <= input.ideal_budget_try
          ? "İdeal bütçe sınırınız içinde, rasyonel bir yatırım."
          : "Maksimum bütçe sınırına yakın; taksit veya kampanya fırsatlarını değerlendirin.",
      estimation_disclaimer:
        "1, 2 ve 3 yıllık gelecek değerler ile ikinci el satış rakamları kesin piyasa garantisi değil, geçmiş marka değer kaybı oranlarına dayalı TAHMİNİ hesaplamalardır.",
    },
  };
}
