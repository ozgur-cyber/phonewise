import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Compass } from "lucide-react";
import {
  getCatalogGuideBySlug,
  getCatalogGuides,
  getCatalogPhoneBySlug,
} from "@/lib/data/server-catalog";
import { PhoneCard } from "@/components/PhoneCard";
import { formatDateTR } from "@/lib/utils";
import type { PhoneFullRecord } from "@/types/phone";

export function generateStaticParams() {
  return getCatalogGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getCatalogGuideBySlug(slug);
  if (!guide) return { title: "Rehber Bulunamadı" };
  return {
    title: guide.title,
    description: guide.excerpt,
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getCatalogGuideBySlug(slug);
  if (!guide) notFound();

  const relatedPhones = guide.related_phone_slugs
    .map((s) => getCatalogPhoneBySlug(s))
    .filter((p): p is PhoneFullRecord => Boolean(p));

  const paragraphs = guide.content_markdown.split(/\n\n+/);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      <div className="space-y-4">
        <Link
          href="/rehberler"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--text-secondary)] hover:text-[#0071e3]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Tüm Rehberlere Dön
        </Link>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[color:var(--text-secondary)]">
          <span className="font-semibold text-[#0071e3]">{guide.category}</span>
          <span>·</span>
          <span className="font-mono-num">{guide.reading_minutes} dakika okuma</span>
          <span>·</span>
          <span>Güncelleme: {formatDateTR(guide.updated_at)}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
          {guide.title}
        </h1>
        <p className="text-base sm:text-lg text-[color:var(--text-secondary)] leading-relaxed">
          {guide.excerpt}
        </p>
      </div>

      <div className="surface-card rounded-3xl p-6 sm:p-10 space-y-5 text-sm sm:text-base leading-relaxed">
        {paragraphs.map((block, idx) => {
          if (block.startsWith("## ")) {
            return (
              <h2 key={idx} className="text-xl sm:text-2xl font-semibold pt-2">
                {block.replace(/^## /, "")}
              </h2>
            );
          }
          if (block.startsWith("### ")) {
            return (
              <h3 key={idx} className="text-lg font-semibold pt-1">
                {block.replace(/^### /, "")}
              </h3>
            );
          }
          return (
            <div key={idx} className="whitespace-pre-line text-[color:var(--text-primary)]/90">
              {block.replace(/\*\*(.*?)\*\*/g, "$1")}
            </div>
          );
        })}
      </div>

      <div className="surface-subtle rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold">Kendi cihazın için kişisel karar raporu al</h3>
          <p className="text-xs sm:text-sm text-[color:var(--text-secondary)]">
            5 adımlı karar testimizle mevcut telefonunu, bütçeni ve kullanımını analiz edelim.
          </p>
        </div>
        <Link
          href="/karar-testi"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0071e3] text-white text-xs sm:text-sm font-semibold shrink-0"
        >
          <Compass className="w-4 h-4" /> Karar Testini Başlat
        </Link>
      </div>

      {relatedPhones.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Bu Rehberde Geçen Doğrulanmış Modeller</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedPhones.map((phone) => (
              <PhoneCard key={phone.slug} phone={phone} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
