import React from "react";
import type { Metadata } from "next";
import { listBrands, listPhones } from "@/lib/db/local-sqlite";
import { CatalogExplorer } from "@/components/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tüm Akıllı Telefonlar (25 Marka Veritabanı)",
  description:
    "Apple, Samsung, Xiaomi, Redmi, POCO, Honor, Huawei, Pixel, OnePlus, Nothing, Asus ve 25 markanın doğrulanmış teknik özellikleri ve 4 katmanlı Türkiye fiyatları.",
};

export default async function PhonesCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; q?: string }>;
}) {
  const params = await searchParams;
  const phones = listPhones();
  const brands = listBrands();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Akıllı Telefon Veritabanı
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          Geçmiş, güncel ve yeni nesil tüm üreticileri tek çatı altında inceleyin. Eksik teknik özellikler ve doğrulanmamış fiyatlar asla uydurulmaz; açıkça belirtilir.
        </p>
      </div>

      <CatalogExplorer
        initialPhones={phones}
        brands={brands}
        initialBrand={params.brand || ""}
        initialQuery={params.q || ""}
      />
    </div>
  );
}
