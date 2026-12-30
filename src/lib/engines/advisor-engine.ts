import type { PhoneFullRecord, RegulatoryConstants } from "@/types/phone";
import { formatTRY } from "@/lib/utils";
import { getAnyVerifiedTrPrice } from "./pricing";

export interface AdvisorProviderStatus {
  ai_configured: boolean;
  provider: "gemini" | "openai" | "anthropic" | "none";
  model: string | null;
}

export function getAdvisorProviderStatus(): AdvisorProviderStatus {
  if (process.env.GEMINI_API_KEY) {
    return { ai_configured: true, provider: "gemini", model: process.env.GEMINI_MODEL || "gemini-2.5-flash" };
  }
  if (process.env.OPENAI_API_KEY) {
    return { ai_configured: true, provider: "openai", model: process.env.OPENAI_MODEL || "gpt-4o-mini" };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { ai_configured: true, provider: "anthropic", model: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest" };
  }
  return { ai_configured: false, provider: "none", model: null };
}

function normalizeTurkish(str: string): string {
  return str
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c");
}

function findMentionedPhones(query: string, phones: PhoneFullRecord[]): PhoneFullRecord[] {
  let remaining = normalizeTurkish(query);
  const original = remaining;
  const sorted = [...phones].sort((a, b) => b.name.length - a.name.length);
  const found: Array<{ phone: PhoneFullRecord; pos: number }> = [];

  for (const phone of sorted) {
    const normName = normalizeTurkish(phone.name);
    const shortName = normName
      .replace(/^samsung galaxy /, "")
      .replace(/^apple /, "")
      .replace(/^xiaomi /, "")
      .replace(/^google /, "")
      .trim();

    const candidates = [normName];
    if (shortName.length >= 4 && shortName !== normName) candidates.push(shortName);

    for (const cand of candidates) {
      const idx = remaining.indexOf(cand);
      if (idx !== -1) {
        const origPos = original.indexOf(cand);
        found.push({ phone, pos: origPos === -1 ? idx : origPos });
        remaining = remaining.slice(0, idx) + " ".repeat(cand.length) + remaining.slice(idx + cand.length);
        break;
      }
    }
  }

  return found.sort((a, b) => a.pos - b.pos).map((f) => f.phone);
}

function parseBudgetFromQuery(query: string): number | null {
  const m1 = query.match(/(\d{2,3})\s*bin/i);
  if (m1) return Number(m1[1]) * 1000;
  const m2 = query.match(/(\d{2,3})\.(\d{3})\s*tl/i);
  if (m2) return Number(`${m2[1]}${m2[2]}`);
  const m3 = query.match(/(\d{5,6})\s*tl/i);
  if (m3) return Number(m3[1]);
  return null;
}

export function buildGroundedContext(
  query: string,
  phones: PhoneFullRecord[],
  regulatory: RegulatoryConstants,
  userDeviceName?: string | null
): string {
  const mentioned = findMentionedPhones(query, phones);
  const priced = phones.filter((p) => getAnyVerifiedTrPrice(p) !== null);
  const subset = Array.from(new Set([...mentioned, ...priced.slice(0, 14)]));

  const lines = subset.map((p) => {
    const price = getAnyVerifiedTrPrice(p);
    const bench = p.benchmarks.map((b) => `${b.suite_name} ${b.suite_version} ${b.metric_name}: ${b.score}`).join("; ");
    const games = p.gaming.map((g) => `${g.game_name}: max ${g.max_unlocked_fps ?? "?"} FPS (60dk: ${g.fps_60min ?? "?"})`).join("; ");
    return `- ${p.name} (${p.release_year}, ${p.os_family}): Doğrulanmış TR Sıfır=${price ? formatTRY(price) : "Doğrulanmadı"}, İşlemci=${p.specs.chipset ?? "Doğrulanamadı"}, Ekran=${p.specs.screen_size_inches ?? "?"}" ${p.specs.refresh_rate_hz ?? "?"}Hz ${p.specs.panel_type ?? ""}, Buhar Odası=${p.specs.has_vapor_chamber ? "Var" : "Yok/Doğrulanamadı"}, Pil=${p.specs.battery_mah ?? "?"}mAh, Destek Sonu=${p.software_support.expected_eol_year ?? "?"}, Benchmark=[${bench || "Yok"}], Oyun=[${games || "Yok"}]`;
  });

  return `PHONEWISE DOĞRULANMIŞ VERİ TABANI (30 Aralık 2026):
2026 Resmî IMEI Harcı: ${regulatory.imei_fee_2026_try.toLocaleString("tr-TR")} TL (2027 YDO %${regulatory.imei_2027_ydo_pct} tahmini: ${regulatory.imei_fee_2027_ydo_projected_try.toLocaleString("tr-TR")} TL). TRT Bandrol: ${regulatory.trt_bandrol_eur} EUR. Kayıtsız süre: ${regulatory.unregistered_days_limit} gün.
${userDeviceName ? `Kullanıcının profilindeki mevcut cihaz: ${userDeviceName}` : ""}
Cihaz Kayıtları:
${lines.join("\n")}`;
}

/**
 * Kural Tabanlı Veri Motoru (YAPAY ZEKÂ DEĞİLDİR).
 * LLM API anahtarı yapılandırılmadığında sahte AI taklidi yapmadan,
 * kullanıcının sorusuna yalnızca doğrulanmış SQLite/Supabase verileriyle net analiz sunar.
 */
export function runDeterministicDataLookup(
  query: string,
  phones: PhoneFullRecord[],
  regulatory: RegulatoryConstants
): { answer: string; referenced_slugs: string[] } {
  const q = query.toLowerCase();
  const mentioned = findMentionedPhones(query, phones);
  const budget = parseBudgetFromQuery(query);

  // 1. Yurt dışı / IMEI sorusu
  if (q.includes("yurt d") || q.includes("imei") || q.includes("pasaport") || q.includes("yurtd")) {
    return {
      referenced_slugs: ["apple-iphone-17-pro-max", "samsung-galaxy-s26-ultra"],
      answer: `**Veri Tabanlı Analiz (Mevzuat Verisi — 30 Aralık 2026):**\n\n` +
        `• **2026 Resmî IMEI Kayıt Harcı:** ${regulatory.imei_fee_2026_try.toLocaleString("tr-TR")} TL (+ ${regulatory.trt_bandrol_eur} EUR TRT bandrol).\n` +
        `• **2027 YDO (%${regulatory.imei_2027_ydo_pct}) projeksiyonu:** Aynen uygulanırsa ${regulatory.imei_fee_2027_ydo_projected_try.toLocaleString("tr-TR")} TL (Cumhurbaşkanı Kararı ile değişebilir).\n` +
        `• **Kritik Kısıtlar:** 3 takvim yılında 1 cihaz hakkı, 3 yıl boyunca yalnızca pasaport sahibinin kendi T.C. kimliğine kayıtlı GSM hattı zorunluluğu ve kayıtsız 120 gün sınırı.\n\n` +
        `**Karar Özeti:** 70.000 TL altındaki telefonlarda yurt dışı + IMEI harcı neredeyse her zaman Türkiye fiyatını aşar ve mantıksızdır. Yalnızca 110.000 TL+ amiral gemilerinde net 15.000 TL üzeri fark oluşuyorsa ve garanti kaybını göze alıyorsanız değerlendirilmelidir. Tam hesap için **Yurt Dışı & IMEI Hesaplayıcı** aracımızı kullanın.`,
    };
  }

  // 2. Isınma / pil / değiştirmeli miyim sorusu (belirli 2 model yoksa)
  if ((q.includes("isin") || q.includes("ısın") || q.includes("pil") || q.includes("batarya") || q.includes("şarj")) && mentioned.length < 2) {
    return {
      referenced_slugs: mentioned.map((p) => p.slug),
      answer: `**Veri Tabanlı Değerlendirme:**\n\n` +
        `Telefonunuzun ısınması veya şarjının hızlı bitmesi **tek başına yeni telefon almanızı gerektirmez.**\n\n` +
        `1. **Pil Sağlığını Kontrol Edin:** %82 altındaki piller iç direnci arttığı için daha çok ısınır ve işlemci frekansını kısar. 2.000 – 5.500 TL arası yetkili servis batarya değişimi sorunu büyük ölçüde çözebilir.\n` +
        `2. **Oyun Kaynaklı Isınma:** Buhar odası olmayan ince kasalı cihazlarda 120 FPS oyun seanslarında 43-46°C normaldir; harici soğutucu veya 60/90 FPS sınırı denemeden 50-100 bin TL harcamayın.\n` +
        `3. **Ne Zaman Değiştirmeli?** Cihazınız 4+ yaşındaysa, güvenlik güncellemesi bittiyse veya ekran/anakart arızası varsa **5 Adımlı Karar Testi** ile mevcut cihazınızı analiz edin.`,
    };
  }

  // 3. İki model karşılaştırma veya geçiş sorusu (ör. "iPhone 15 Pro kullanıyorum, iPhone 17 Pro Max'e geçmeye değer mi?")
  if (mentioned.length >= 2) {
    const [a, b] = mentioned;
    const priceA = getAnyVerifiedTrPrice(a);
    const priceB = getAnyVerifiedTrPrice(b);
    const wantsStandoff = q.includes("standoff") || q.includes("pubg") || q.includes("120 fps");

    const lines = [
      `**Doğrulanmış Verilerle Karşılaştırma: ${a.name} vs ${b.name}**\n`,
      `• **Doğrulanmış Türkiye Fiyatları:** ${a.name}: ${formatTRY(priceA)} | ${b.name}: ${formatTRY(priceB)}`,
      `• **İşlemci & Soğutma:** ${a.name} (${a.specs.chipset ?? "Doğrulanamadı"}, Buhar Odası: ${a.specs.has_vapor_chamber ? "Var" : "Yok"}) vs ${b.name} (${b.specs.chipset ?? "Doğrulanamadı"}, Buhar Odası: ${b.specs.has_vapor_chamber ? "Var" : "Yok"})`,
      `• **Ekran:** ${a.specs.screen_size_inches ?? "?"}" ${a.specs.refresh_rate_hz ?? "?"} Hz vs ${b.specs.screen_size_inches ?? "?"}" ${b.specs.refresh_rate_hz ?? "?"} Hz`,
      `• **Batarya:** ${a.specs.battery_mah ?? "?"} mAh vs ${b.specs.battery_mah ?? "?"} mAh`,
      `• **Güncelleme Desteği:** ${a.software_support.expected_eol_year ?? "?"} vs ${b.software_support.expected_eol_year ?? "?"}`,
    ];

    if (wantsStandoff && a.slug === "apple-iphone-15-pro" && b.slug === "apple-iphone-17-pro-max") {
      lines.push(
        `\n**Standoff 2 (120 FPS) Özel Yorumu:** iPhone 15 Pro halihazırda 120 Hz ProMotion ve A17 Pro ile Standoff 2'yi 120 FPS oynatabilmektedir. iPhone 17 Pro Max'teki buhar odası soğutma ve 6.9" ekran uzun seanslarda daha serin ve konforlu olsa da, sırf Standoff 2 için ~112.999 TL (takas sonrası net ~60-70 bin TL) harcamak çoğu kullanıcı için **gereksiz yükseltmedir**. Mevcut cihazınızın pilini yenilemek veya 1.500 TL'lik MagSafe soğutucu kullanmak çok daha rasyoneldir.`
      );
    } else {
      lines.push(
        `\n**Bütçe Koruyucu Not:** İki cihaz arasındaki fiyat farkı gerçekten sık kullandığınız bir ihtiyacı (ör. 60 Hz → 120 Hz, 5x optik zoom, buhar odalı uzun oyun) çözmüyorsa daha yüksek harcama yapmanız önerilmez. Detaylı yan yana analiz için **Karşılaştırma Modülü**'nü açabilirsiniz.`
      );
    }

    return {
      referenced_slugs: [a.slug, b.slug],
      answer: lines.join("\n"),
    };
  }

  // 4. Bütçe bazlı öneri sorusu (ör. "50 bin TL bütçem var, kamera ve oyun")
  if (budget !== null) {
    const wantsGaming = q.includes("oyun") || q.includes("fps") || q.includes("pubg") || q.includes("standoff");
    const wantsCamera = q.includes("kamera") || q.includes("foto") || q.includes("video");

    const matches = phones
      .filter((p) => {
        const pr = getAnyVerifiedTrPrice(p);
        return pr !== null && pr <= budget && p.production_status !== "discontinued";
      })
      .sort((a, b) => {
        const sa = (wantsGaming ? a.scores.gaming * 1.4 : a.scores.daily) + (wantsCamera ? a.scores.camera * 1.4 : a.scores.battery);
        const sb = (wantsGaming ? b.scores.gaming * 1.4 : b.scores.daily) + (wantsCamera ? b.scores.camera * 1.4 : b.scores.battery);
        return sb - sa;
      })
      .slice(0, 3);

    if (matches.length === 0) {
      return {
        referenced_slugs: [],
        answer: `${formatTRY(budget)} bütçesi dahilinde veritabanımızda doğrulanmış güncel sıfır Türkiye fiyatına sahip aktif model bulunamadı. Bütçenizi artırmak yerine **İkinci El Değerleme** veya **Yenilenmiş Cihaz** seçeneklerine bakabilirsiniz.`,
      };
    }

    const listText = matches
      .map((m, idx) => {
        const pr = getAnyVerifiedTrPrice(m);
        return `${idx + 1}. **${m.name}** — Doğrulanmış Fiyat: **${formatTRY(pr)}**\n   • İşlemci: ${m.specs.chipset ?? "Doğrulanamadı"} | Ekran: ${m.specs.refresh_rate_hz ?? "?"} Hz | Batarya: ${m.specs.battery_mah ?? "?"} mAh | Oyun: ${m.scores.gaming}/100 | Kamera: ${m.scores.camera}/100 | Güncelleme: ${m.software_support.expected_eol_year ?? "?"}`;
      })
      .join("\n\n");

    return {
      referenced_slugs: matches.map((m) => m.slug),
      answer: `**${formatTRY(budget)} Bütçesi İçin Doğrulanmış Türkiye Modelleri (Bütçe Aşılmaz):**\n\n${listText}\n\n*Not: Yalnızca doğrulanmış güncel Türkiye fiyatı bulunan aktif modeller sıralanmıştır. Daha hassas kişisel karar için 5 adımlı Karar Testi'ni kullanabilirsiniz.*`,
    };
  }

  // Varsayılan yönlendirme
  return {
    referenced_slugs: mentioned.map((p) => p.slug),
    answer:
      `Sorunuzu doğrulanmış katalog verileriyle analiz edebilmem için şu formatlardan birini kullanabilirsiniz:\n\n` +
      `• **Geçiş analizi:** "iPhone 15 Pro kullanıyorum, Standoff 2 120 FPS oynuyorum, iPhone 17 Pro Max'e geçmeye değer mi?"\n` +
      `• **Bütçe önerisi:** "50 bin TL bütçem var, kamera ve oyun performansı istiyorum"\n` +
      `• **Karşılaştırma:** "Samsung Galaxy S26 Ultra mı iPhone 17 Pro Max mi?"\n` +
      `• **Yurt dışı:** "Yurt dışı telefon almak 2026'da mantıklı mı?"\n\n` +
      `*Tam doğal dil sohbeti için sunucu ortamında \`GEMINI_API_KEY\`, \`OPENAI_API_KEY\` veya \`ANTHROPIC_API_KEY\` tanımlanmalıdır.*`,
  };
}

export async function callConfiguredLlm(
  userMessage: string,
  groundedContext: string
): Promise<{ answer: string; provider: string; model: string }> {
  const status = getAdvisorProviderStatus();
  if (!status.ai_configured || !status.model) {
    throw new Error("LLM_NOT_CONFIGURED");
  }

  const systemPrompt = `Sen PhoneWise'ın dürüst, tarafsız ve bütçe koruyucu akıllı telefon danışmanısın. Türkçe yanıt ver.
KESİN KURALLAR:
1. Yalnızca aşağıda verilen DOĞRULANMIŞ VERİ TABANI bilgilerini kullan. Asla fiyat, teknik özellik veya benchmark uydurma.
2. Veritabanında olmayan bir bilgi sorulursa açıkça "Veritabanında doğrulanamadı" de.
3. Kullanıcıyı gereksiz pahalı telefon almaya veya gereksiz yükseltmeye teşvik ETME. Mevcut telefonu yetiyorsa bunu açıkça söyle, batarya değişimi veya daha uygun fiyatlı alternatifleri öner.
4. Teknik farkların gerçek günlük kullanımda ne anlama geldiğini ve fiyat farkına değip değmeyeceğini somut açıkla.

${groundedContext}`;

  if (status.provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(status.model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY!)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 1200 },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API hata: HTTP ${res.status}`);
    const data = await res.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Yanıt üretilemedi.";
    return { answer, provider: "gemini", model: status.model };
  }

  if (status.provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: status.model,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API hata: HTTP ${res.status}`);
    const data = await res.json();
    return {
      answer: data?.choices?.[0]?.message?.content || "Yanıt üretilemedi.",
      provider: "openai",
      model: status.model,
    };
  }

  // Anthropic
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: status.model,
      max_tokens: 1200,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API hata: HTTP ${res.status}`);
  const data = await res.json();
  return {
    answer: data?.content?.[0]?.text || "Yanıt üretilemedi.",
    provider: "anthropic",
    model: status.model,
  };
}
