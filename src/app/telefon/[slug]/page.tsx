import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCatalogPhoneBySlug,
  getCatalogPhones,
  getCatalogRegulatory,
} from "@/lib/data/server-catalog";
import { PhoneDetailClient } from "@/components/PhoneDetailClient";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";
import { formatTRY } from "@/lib/utils";

export function generateStaticParams() {
  return getCatalogPhones().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const phone = getCatalogPhoneBySlug(slug);
  if (!phone) return { title: "Telefon Bulunamadı" };
  const price = getAnyVerifiedTrPrice(phone);
  return {
    title: `${phone.name} Özellikleri, Fiyatları ve Alınır mı Analizi`,
    description: `${phone.name} (${phone.release_year}) doğrulanmış teknik özellikleri${price ? `, güncel Türkiye fiyatı (${formatTRY(price)})` : ""}, ikinci el değeri, 2026 IMEI hesabı ve oyun performansı.`,
  };
}

export default async function PhoneDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const phone = getCatalogPhoneBySlug(slug);
  if (!phone) notFound();

  const regulatory = getCatalogRegulatory();

  return (
    <PhoneDetailClient
      phone={phone}
      initialReviews={[]}
      regulatory={regulatory}
    />
  );
}
