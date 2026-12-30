import React from "react";
import type { Metadata } from "next";
import { getCatalogBrands, getCatalogPhones } from "@/lib/data/server-catalog";
import { DecisionWizardClient } from "@/components/DecisionWizardClient";

export const metadata: Metadata = {
  title: "Akıllı Telefon Alım Karar Testi (5 Adım)",
  description:
    "Telefonunu değiştirmeli misin, batarya mı değiştirmelisin yoksa hangi bütçe dostu modele geçmelisin? 5 adımlı bağımsız telefon alım danışmanlığı testi.",
};

export default function DecisionWizardPage() {
  const phones = getCatalogPhones();
  const brands = getCatalogBrands();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071e3]">
          Bütçe Koruyucu Telefon Danışmanlığı
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Telefon Alım Karar Testi
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-2xl">
          5 kısa adımda mevcut cihazını, kullanımını ve bütçeni analiz edelim. Değiştirmeye gerek yoksa bunu dürüstçe söyleyelim.
        </p>
      </div>

      <DecisionWizardClient phones={phones} brands={brands} />
    </div>
  );
}
