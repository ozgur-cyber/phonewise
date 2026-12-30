"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, RefreshCcw, ShieldAlert } from "lucide-react";
import type { PhoneFullRecord } from "@/types/phone";
import { DEVICE_CONDITIONS } from "@/lib/data/brands-and-reference";
import { estimateSecondHandValue } from "@/lib/engines/pricing";
import { formatTRY } from "@/lib/utils";

export function SecondHandClient({
  phones,
  initialSlug = "apple-iphone-15-pro",
}: {
  phones: PhoneFullRecord[];
  initialSlug?: string;
}) {
  const [slug, setSlug] = useState(
    phones.some((p) => p.slug === initialSlug) ? initialSlug : phones[0]?.slug || ""
  );

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const ph = sp.get("phone");
    if (ph && phones.some((p) => p.slug === ph)) setSlug(ph);
  }, [phones]);
  const phone = phones.find((p) => p.slug === slug) ?? phones[0];

  const [conditionCode, setConditionCode] = useState<string>("used_very_clean");
  const [storageGb, setStorageGb] = useState(256);
  const [batteryPct, setBatteryPct] = useState(86);
  const [hasWarranty, setHasWarranty] = useState(true);
  const [warrantyMonths, setWarrantyMonths] = useState(10);
  const [hasBox, setHasBox] = useState(true);
  const [sellerType, setSellerType] = useState<"individual" | "corporate">("individual");
  const [replacedPart, setReplacedPart] = useState<
    "none" | "battery_original" | "battery_aftermarket" | "screen_original" | "screen_aftermarket" | "motherboard_repair"
  >("none");
  const [customRefTry, setCustomRefTry] = useState<number>(0);

  const result = useMemo(() => {
    if (!phone) return null;
    return estimateSecondHandValue({
      phone,
      referenceNewPriceTry: customRefTry > 0 ? customRefTry : null,
      storageGb,
      batteryHealthPct: batteryPct,
      conditionCode,
      hasWarranty,
      warrantyMonthsLeft: hasWarranty ? warrantyMonths : 0,
      hasBoxAndInvoice: hasBox,
      sellerType,
      hasReplacedPart: replacedPart !== "none",
      replacedPartType: replacedPart,
    });
  }, [
    phone,
    customRefTry,
    storageGb,
    batteryPct,
    conditionCode,
    hasWarranty,
    warrantyMonths,
    hasBox,
    sellerType,
    replacedPart,
  ]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#0071e3]" /> Cihaz Bilgileri ve Kondisyon
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[color:var(--text-secondary)] font-medium">Telefon Modeli</span>
              <select
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setCustomRefTry(0);
                }}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle text-sm"
              >
                {phones.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.brand_name} — {p.name} ({p.release_year})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-[color:var(--text-secondary)] font-medium">Kondisyon Sınıfı (10 Kademe)</span>
              <select
                value={conditionCode}
                onChange={(e) => setConditionCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle text-sm"
              >
                {DEVICE_CONDITIONS.used_tr.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label_tr}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Depolama Kapasitesi</span>
              <select
                value={storageGb}
                onChange={(e) => setStorageGb(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num"
              >
                {[64, 128, 256, 512, 1024].map((gb) => (
                  <option key={gb} value={gb}>{gb} GB</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Değişen Parça / Onarım Geçmişi</span>
              <select
                value={replacedPart}
                onChange={(e) => setReplacedPart(e.target.value as typeof replacedPart)}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle"
              >
                <option value="none">Değişen parça / onarım yok</option>
                <option value="battery_original">Yetkili servis orijinal batarya değişmiş</option>
                <option value="battery_aftermarket">Yan sanayi batarya değişmiş</option>
                <option value="screen_original">Yetkili servis orijinal ekran değişmiş</option>
                <option value="screen_aftermarket">Yan sanayi ekran değişmiş</option>
                <option value="motherboard_repair">Anakart / sıvı teması onarılmış</option>
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2">
              <div className="flex justify-between">
                <span className="text-[color:var(--text-secondary)]">Batarya Sağlığı</span>
                <strong className="font-mono-num">%{batteryPct}</strong>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                value={batteryPct}
                onChange={(e) => setBatteryPct(Number(e.target.value))}
                className="w-full accent-[#0071e3]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Satıcı Türü</span>
              <select
                value={sellerType}
                onChange={(e) => setSellerType(e.target.value as "individual" | "corporate")}
                className="w-full px-3 py-2.5 rounded-xl surface-subtle"
              >
                <option value="individual">Bireysel Satış (Sahibinden / Elden)</option>
                <option value="corporate">Kurumsal Mağaza / İkinci El Firması</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[color:var(--text-secondary)]">Özel Sıfır Referans Fiyatı (Opsiyonel TL)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={customRefTry}
                onChange={(e) => setCustomRefTry(Number(e.target.value))}
                placeholder="Boş bırakırsanız otomatik baz alınır"
                className="w-full px-3 py-2.5 rounded-xl surface-subtle font-mono-num"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasWarranty}
                onChange={(e) => setHasWarranty(e.target.checked)}
                className="accent-[#0071e3]"
              />
              Türkiye Garantisi Devam Ediyor
            </label>
            {hasWarranty && (
              <label className="inline-flex items-center gap-2">
                <span>Kalan Ay:</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg surface-subtle font-mono-num"
                />
              </label>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasBox}
                onChange={(e) => setHasBox(e.target.checked)}
                className="accent-[#0071e3]"
              />
              Kutu ve Fatura Mevcut
            </label>
          </div>
        </div>

        {/* Result Card */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          {result ? (
            <>
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="w-3.5 h-3.5" /> TAHMİNİ PİYASA DEĞERLEMESİ
                </span>
                <div>
                  <span className="text-xs text-[color:var(--text-secondary)] block">
                    {phone?.name} ({storageGb} GB) Tahmini Değer Aralığı
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold font-mono-num mt-1">
                    {formatTRY(result.estimated_min_try)} – {formatTRY(result.estimated_max_try)}
                  </div>
                  <p className="text-xs text-[color:var(--text-secondary)] mt-1">
                    Baz: {result.reference_basis_label} ({formatTRY(result.reference_price_try)})
                  </p>
                </div>

                <div className="pt-3 hairline-t space-y-1.5 text-xs">
                  <div className="font-semibold">Değeri Etkileyen Faktörler</div>
                  {result.applied_factors.map((f) => (
                    <div key={f.label} className="flex items-start justify-between gap-2">
                      <span className="text-[color:var(--text-secondary)]">{f.label}</span>
                      <span
                        className={`font-mono-num font-semibold shrink-0 ${
                          f.impact_pct >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {f.impact_pct > 0 ? `+${f.impact_pct}%` : `${f.impact_pct}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-3 hairline-t">
                <p className="text-[11px] text-[color:var(--text-secondary)] leading-relaxed">
                  {result.disclaimer_tr}
                </p>
                <Link
                  href={`/karar-testi?current=${phone?.slug}&battery=${batteryPct}`}
                  className="block text-center py-2.5 rounded-xl bg-[#0071e3] text-white text-xs font-semibold"
                >
                  Satıp Değiştirmeye Değer mi? Karar Testine Geç
                </Link>
              </div>
            </>
          ) : (
            <p className="text-sm text-[color:var(--text-secondary)]">
              Bu model için referans fiyat bulunamadığından özel referans fiyat girerek değerleme yapabilirsiniz.
            </p>
          )}
        </div>
      </div>

      {/* Refurbished Separation Card */}
      <div className="surface-subtle rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <RefreshCcw className="w-5 h-5 text-[#0071e3] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <h3 className="font-semibold">Yenilenmiş Cihaz vs Normal İkinci El</h3>
            <p className="text-[color:var(--text-secondary)]">
              Yenilenmiş cihazlar Ticaret Bakanlığı onaylı yenileme merkezlerinden 12 ay yasal garanti, sertifika ve iade hakkıyla gelir; ancak değişen parçaların orijinal/muadil durumunu sertifikadan mutlaka inceleyin.
            </p>
          </div>
        </div>
        <Link href="/rehberler/ikinci-el-telefon-alirken-nelere-bakilir" className="text-xs font-semibold text-[#0071e3] hover:underline shrink-0">
          12 Adımlık İkinci El Kontrol Listesi →
        </Link>
      </div>
    </div>
  );
}
