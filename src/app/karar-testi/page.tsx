import React from "react";
import type { Metadata } from "next";
import { listBrands, listPhones } from "@/lib/db/local-sqlite";
import { DecisionWizardClient } from "@/components/DecisionWizardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Akıllı Telefon Alım Karar Testi (5 Adım)",
  description:
    "Telefonunu değiştirmeli misin, batarya mı değiştirmelisin yoksa hangi bütçe dostu modele geçmelisin? 5 adımlı bağımsız telefon alım danışmanlığı testi.",
};

export default async function DecisionWizardPage({
  searchParams,
}: {
  searchParams: Promise<{ current?: string; battery?: string }>;
}) {
  const params = await searchParams;
  const phones = listPhones();
  const brands = listBrands();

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

      <DecisionWizardClient
        phones={phones}
        brands={brands}
        initialCurrentSlug={params.current || "apple-iphone-15-pro"}
        initialBattery={params.battery ? Number(params.battery) : 84}
      />
    </div>
  );
}
