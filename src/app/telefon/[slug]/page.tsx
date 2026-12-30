import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPhoneBySlug, getRegulatoryConstants, listReviewsForPhone } from "@/lib/db/local-sqlite";
import { PhoneDetailClient } from "@/components/PhoneDetailClient";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";
import { formatTRY } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const phone = getPhoneBySlug(slug);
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
  const phone = getPhoneBySlug(slug);
  if (!phone) notFound();

  const user = await getCurrentUser();
  const reviews = listReviewsForPhone(slug, user?.id, user?.role === "admin");
  const regulatory = getRegulatoryConstants();

  return (
    <PhoneDetailClient
      phone={phone}
      initialReviews={reviews}
      regulatory={regulatory}
    />
  );
}
