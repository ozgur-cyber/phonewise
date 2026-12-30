import React from "react";
import type { Metadata } from "next";
import { listPhones } from "@/lib/db/local-sqlite";
import { GamingHubClient } from "@/components/GamingHubClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Oyun Performansı & 120 FPS Laboratuvarı",
  description:
    "PUBG Mobile, Standoff 2, Call of Duty Mobile ve Genshin Impact için 30/60/90 dakika FPS kararlılığı, ısınma ve FPS kilidi analizleri.",
};

export default function GamingHubPage() {
  const phones = listPhones();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          Oyun Performansı & FPS Laboratuvarı
        </h1>
        <p className="text-sm sm:text-base text-[color:var(--text-secondary)] max-w-3xl">
          60, 90, 120 ve 144 FPS oyun deneyimini yalnızca kağıt üzerindeki işlemciye göre değil; oyun içi FPS kilidi, buhar odası soğutma ve 60-90 dakika ısınma kararlılığıyla inceleyin.
        </p>
      </div>
      <GamingHubClient phones={phones} />
    </div>
  );
}
