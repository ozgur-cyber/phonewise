import React from "react";
import type { Metadata } from "next";
import { getCatalogPhones } from "@/lib/data/server-catalog";
import { SecondHandClient } from "@/components/SecondHandClient";

export const metadata: Metadata = {
  title: "İkinci El Telefon Değerleme — Satmadan Önce Değerini Öğren",
  description:
    "Batarya sağlığı, 10 farklı kozmetik kondisyon, değişen parça, kalan garanti ve kutu/fatura durumuna göre telefonunuzun tahmini ikinci el piyasa aralığını hesaplayın.",
};

export default function SecondHandPage() {
  const phones = getCatalogPhones();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Şeffaf İkinci El & Yenilenmiş Analizi
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Telefonunu Satmadan Önce Değerini Öğren
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          Pil sağlığı, 10 kondisyon kademesi, garanti ve parça geçmişinin satış fiyatına etkisini açık çarpanlarla görün.
        </p>
      </div>
      <SecondHandClient phones={phones} />
    </div>
  );
}
