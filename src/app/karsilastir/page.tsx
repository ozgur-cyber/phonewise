import React from "react";
import type { Metadata } from "next";
import { listPhones } from "@/lib/db/local-sqlite";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Çoklu Telefon Karşılaştırma & Gerçek Kullanım Analizi",
  description:
    "2, 3 veya 4 telefonu teknik özellik, 120 FPS oyun, kamera, güncelleme ömrü ve Türkiye fiyat farkına göre ağırlıklı karşılaştırın.",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ phones?: string }>;
}) {
  const params = await searchParams;
  const allPhones = listPhones();
  const initialSlugs = (params.phones || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Akıllı Telefon Karşılaştırma
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          Yalnızca kuru teknik rakamları değil; farkların günlük kullanımda ne anlama geldiğini ve aradaki fiyat farkına değip değmeyeceğini görün.
        </p>
      </div>

      <CompareClient allPhones={allPhones} initialSlugs={initialSlugs} />
    </div>
  );
}
