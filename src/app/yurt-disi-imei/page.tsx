import React from "react";
import type { Metadata } from "next";
import { getRegulatoryConstants, listPhones } from "@/lib/db/local-sqlite";
import { AbroadImeiClient } from "@/components/AbroadImeiClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yurt Dışı Telefon & 2026 IMEI Kayıt Maliyeti Hesaplayıcı",
  description:
    "2026 yılı 54.258 TL IMEI kayıt harcı, 20€ TRT bandrol, 2027 YDO projeksiyonu ve BTK 120 gün / 3 yıl kurallarıyla gerçek yurt dışı telefon maliyeti.",
};

export default function AbroadImeiPage() {
  const phones = listPhones();
  const regulatory = getRegulatoryConstants();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
          Türkiye Mevzuatı & Gerçek Maliyet
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Yurt Dışı Telefon ve IMEI Kayıt Hesaplayıcı
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          Yurt dışı telefon fiyatları Türkiye cihazlarıyla karıştırılmaz. Güncel resmi IMEI harcı, TRT bandrolü ve 3 yıllık hat kısıtıyla gerçek kâr/zarar hesabını görün.
        </p>
      </div>
      <AbroadImeiClient phones={phones} regulatory={regulatory} />
    </div>
  );
}
