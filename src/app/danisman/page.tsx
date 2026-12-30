import React from "react";
import type { Metadata } from "next";
import { AdvisorClient } from "@/components/AdvisorClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yapay Zekâ ve Veri Tabanlı Telefon Danışmanı",
  description:
    "Doğal dilde telefon alım, yükseltme, oyun performansı ve yurt dışı IMEI sorularınızı PhoneWise doğrulanmış veritabanıyla yanıtlayın.",
};

export default function AdvisorPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
          Veri Tabanına Dayalı Tarafsız Danışman
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Akıllı Telefon Danışmanı
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-2xl">
          Doğal dilde soru sorun. Sistem asla fiyat veya teknik özellik uydurmaz; gereksiz yükseltmeleri önlemek için mevcut telefonunuzu ve bütçenizi gözetir.
        </p>
      </div>
      <AdvisorClient />
    </div>
  );
}
