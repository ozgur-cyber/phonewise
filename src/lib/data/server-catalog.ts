import {
  BRANDS_SEED,
  GUIDES_SEED,
  REGULATORY_CONSTANTS,
  VERIFIED_PHONES_SEED,
} from "@/lib/data";
import {
  getGuideBySlug as sqliteGetGuide,
  getPhoneBySlug as sqliteGetPhone,
  getRegulatoryConstants as sqliteGetReg,
  listBrands as sqliteListBrands,
  listGuides as sqliteListGuides,
  listPhones as sqliteListPhones,
} from "@/lib/db/local-sqlite";
import type { Brand, GuideArticle, PhoneFullRecord, RegulatoryConstants } from "@/types/phone";

const useEmbeddedVerifiedCatalog =
  process.env.GITHUB_PAGES === "true" ||
  process.env.NETLIFY === "true" ||
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

export function getCatalogPhones(): PhoneFullRecord[] {
  return useEmbeddedVerifiedCatalog ? VERIFIED_PHONES_SEED : sqliteListPhones();
}

export function getCatalogBrands(): Brand[] {
  return useEmbeddedVerifiedCatalog ? BRANDS_SEED : sqliteListBrands();
}

export function getCatalogPhoneBySlug(slug: string): PhoneFullRecord | null {
  return useEmbeddedVerifiedCatalog
    ? VERIFIED_PHONES_SEED.find((p) => p.slug === slug) ?? null
    : sqliteGetPhone(slug);
}

export function getCatalogGuides(): GuideArticle[] {
  return useEmbeddedVerifiedCatalog ? GUIDES_SEED : sqliteListGuides();
}

export function getCatalogGuideBySlug(slug: string): GuideArticle | null {
  return useEmbeddedVerifiedCatalog
    ? GUIDES_SEED.find((g) => g.slug === slug) ?? null
    : sqliteGetGuide(slug);
}

export function getCatalogRegulatory(): RegulatoryConstants {
  return useEmbeddedVerifiedCatalog ? REGULATORY_CONSTANTS : sqliteGetReg();
}
