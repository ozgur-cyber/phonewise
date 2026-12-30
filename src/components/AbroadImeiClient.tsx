"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Globe, ShieldAlert } from "lucide-react";
import type { PhoneFullRecord, RegulatoryConstants } from "@/types/phone";
import { calculateAbroadTotalCost, getAnyVerifiedTrPrice } from "@/lib/engines/pricing";
import { cn, formatTRY } from "@/lib/utils";

export function AbroadImeiClient({
  phones,
  regulatory,
}: {
  phones: PhoneFullRecord[];
  regulatory: RegulatoryConstants;
}) {
  const [selectedSlug, setSelectedSlug] = useState("apple-iphone-17-pro-max");
  const selectedPhone = phones.find((p) => p.slug === selectedSlug) ?? phones[0];
  const verifiedTr = selectedPhone ? getAnyVerifiedTrPrice(selectedPhone) : null;

  const [foreignAmount, setForeignAmount] = useState(selectedPhone?.launch_msrp_usd ?? 1199);
  const [currency, setCurrency] = useState<"USD" | "EUR" | "GBP" | "TRY">("USD");
  const [fxRate, setFxRate] = useState(regulatory.usd_try_reference);
  const [use2027, setUse2027] = useState(false);
  const [includeBandrol, setIncludeBandrol] = useState(true);
  const [extraCosts, setExtraCosts] = useState(0);
  const [customTrPrice, setCustomTrPrice] = useState<number>(verifiedTr ?? 112999);

  const handleModelChange = (slug: string) => {
    setSelectedSlug(slug);
    const p = phones.find((x) => x.slug === slug);
    if (p) {
      if (p.launch_msrp_usd) {
        setForeignAmount(p.launch_msrp_usd);
        setCurrency("USD");
        setFxRate(regulatory.usd_try_reference);
      }
      const tr = getAnyVerifiedTrPrice(p);
      setCustomTrPrice(tr ?? 0);
    }
  };

  const handleCurrencyChange = (cur: "USD" | "EUR" | "GBP" | "TRY") => {
    setCurrency(cur);
    if (cur === "USD") setFxRate(regulatory.usd_try_reference);
    if (cur === "EUR") setFxRate(regulatory.eur_try_reference);
    if (cur === "GBP") setFxRate(54.5);
    if (cur === "TRY") setFxRate(1);
  };

  const result = useMemo(
    () =>
      calculateAbroadTotalCost(
        {
          foreignPriceAmount: foreignAmount,
          currency,
          exchangeRateToTry: fxRate,
          use2027ProjectedFee: use2027,
          includeTrtBandrol: includeBandrol,
          extraCostsTry: extraCosts,
          trEquivalentPriceTry: customTrPrice > 0 ? customTrPrice : null,
        },
        regulatory
      ),
    [foreignAmount, currency, fxRate, use2027, includeBandrol, extraCosts, customTrPrice, regulatory]
  );

  return (
    <div className="space-y-8">
      {/* Regulatory Reference Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] text-[color:var(--text-secondary)]">2026 Resmî IMEI Harcı</div>
          <div className="font-mono-num text-xl font-semibold mt-0.5">
            {formatTRY(regulatory.imei_fee_2026_try)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400">Yürürlükte (2026)</div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] text-[color:var(--text-secondary)]">2027 YDO (%27,83) Projeksiyonu</div>
          <div className="font-mono-num text-xl font-semibold mt-0.5">
            {formatTRY(regulatory.imei_fee_2027_ydo_projected_try)}
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400">Resmî kesinleşme bekleniyor</div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] text-[color:var(--text-secondary)]">TRT Bandrol (Yolcu Beraberi)</div>
          <div className="font-mono-num text-xl font-semibold mt-0.5">{regulatory.trt_bandrol_eur} EUR</div>
          <div className="text-[11px] text-[color:var(--text-secondary)]">Resmî Gazete 30.12.2026</div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] text-[color:var(--text-secondary)]">Kayıtsız Süre & Hak</div>
          <div className="font-mono-num text-xl font-semibold mt-0.5">
            {regulatory.unregistered_days_limit} Gün / {regulatory.passport_cooldown_years} Yıl
          </div>
          <div className="text-[11px] text-[color:var(--text-secondary)]">BTK & Ticaret Bakanlığı</div>
        </div>
      </div>

      {/* Main Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#0071e3]" /> Gerçek Maliyet Hesaplayıcı
          </h2>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[color:var(--text-secondary)]">Model Şablonu Seç (Opsiyonel)</span>
            <select
              value={selectedSlug}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl surface-subtle text-sm"
            >
              {phones.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name} {p.launch_msrp_usd ? `(MSRP $${p.launch_msrp_usd})` : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Yurt Dışı Satış Fiyatı</span>
              <input
                type="number"
                min={0}
                value={foreignAmount}
                onChange={(e) => setForeignAmount(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Para Birimi</span>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value as "USD" | "EUR" | "GBP" | "TRY")}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle text-sm"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="TRY">TRY (₺)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Güncel Kur (TL)</span>
              <input
                type="number"
                step="0.1"
                disabled={currency === "TRY"}
                value={fxRate}
                onChange={(e) => setFxRate(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num text-sm disabled:opacity-50"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Türkiye Garantili Eşdeğer Fiyat (TL)</span>
              <input
                type="number"
                min={0}
                step={500}
                value={customTrPrice}
                onChange={(e) => setCustomTrPrice(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Ek Masraflar (Tax-Free sonrası / ulaşım vb. TL)</span>
              <input
                type="number"
                min={0}
                step={250}
                value={extraCosts}
                onChange={(e) => setExtraCosts(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={use2027}
                onChange={(e) => setUse2027(e.target.checked)}
                className="accent-[#0071e3]"
              />
              2027 YDO tahmini IMEI harcı ({formatTRY(regulatory.imei_fee_2027_ydo_projected_try)})
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBandrol}
                onChange={(e) => setIncludeBandrol(e.target.checked)}
                className="accent-[#0071e3]"
              />
              20 EUR TRT Bandrol dahil et
            </label>
          </div>
        </div>

        {/* Result Breakdown */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-base font-semibold">Toplam Maliyet Dökümü</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[color:var(--text-secondary)]">Yurt Dışı Cihaz TL Karşılığı</dt>
                <dd className="font-mono-num font-medium">{formatTRY(result.device_try)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[color:var(--text-secondary)]">{result.imei_fee_label}</dt>
                <dd className="font-mono-num font-medium">{formatTRY(result.imei_fee_try)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[color:var(--text-secondary)]">TRT Bandrol (20 EUR)</dt>
                <dd className="font-mono-num font-medium">{formatTRY(result.trt_bandrol_try)}</dd>
              </div>
              {result.extra_costs_try > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[color:var(--text-secondary)]">Diğer Masraflar</dt>
                  <dd className="font-mono-num font-medium">{formatTRY(result.extra_costs_try)}</dd>
                </div>
              )}
              <div className="flex justify-between pt-3 hairline-t text-base font-semibold">
                <dt>Gerçek Toplam Maliyet</dt>
                <dd className="font-mono-num text-[#0071e3]">{formatTRY(result.total_cost_try)}</dd>
              </div>
              {result.tr_price_try && (
                <div className="flex justify-between text-xs text-[color:var(--text-secondary)]">
                  <dt>Türkiye Garantili Karşılık</dt>
                  <dd className="font-mono-num">{formatTRY(result.tr_price_try)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div
            className={cn(
              "rounded-xl p-4 text-xs sm:text-sm font-medium border",
              result.verdict_tone === "positive"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : result.verdict_tone === "negative"
                ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
            )}
          >
            {result.verdict_label}
          </div>
        </div>
      </div>

      {/* IMEI Verification Steps & BTK Legal Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            IMEI Kaydı Gerçek mi? Nasıl Kontrol Edilir?
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-[color:var(--text-secondary)] leading-relaxed">
            <li>Telefonun arama ekranında <code className="font-mono-num font-semibold text-[color:var(--text-primary)]">*#06#</code> tuşlayın ve hem <strong>IMEI 1</strong> hem <strong>IMEI 2</strong> (eSIM dahil) numaralarını görün.</li>
            <li>e-Devlet üzerinden <strong>BTK IMEI Sorgulama</strong> hizmetini açıp her iki IMEI numarasını ayrı ayrı sorgulayın.</li>
            <li>Durumun <em>“Yolcu beraberi kaydedilen cihaz”</em> veya <em>“İthalat yoluyla kaydedilen IMEI”</em> yazdığını ve <strong>Marka/Model</strong> alanının elinizdeki cihazla birebir örtüştüğünü doğrulayın.</li>
            <li>Pasaport kayıtlı ikinci el bir cihaz alıyorsanız, kayıt tarihinden itibaren <strong>3 takvim yılı</strong> dolmadan başkasının T.C. kimliğine kayıtlı SIM kartla çalışmayacağını unutmayın!</li>
          </ol>
          <a
            href="https://www.turkiye.gov.tr/imei-sorgulama"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3] hover:underline pt-1"
          >
            e-Devlet BTK IMEI Sorgulama Sayfasına Git <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            Güncel BTK Kısıtlamaları ve Mevzuat (2026)
          </h3>
          <ul className="space-y-2 text-xs sm:text-sm text-[color:var(--text-secondary)] leading-relaxed">
            {result.warnings.map((w, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-1" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[color:var(--text-secondary)] pt-1">
            Kaynak: {regulatory.source_name}
          </p>
        </div>
      </div>
    </div>
  );
}
