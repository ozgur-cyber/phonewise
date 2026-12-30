import type { MetadataRoute } from "next";
import { getCatalogGuides, getCatalogPhones } from "@/lib/data/server-catalog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ozgur-cyber.github.io/phonewise";
  const staticPages = [
    "",
    "/telefonlar",
    "/karar-testi",
    "/karsilastir",
    "/oyun-performansi",
    "/yurt-disi-imei",
    "/ikinci-el-degerleme",
    "/danisman",
    "/rehberler",
  ].map((p) => ({
    url: `${baseUrl}${p}`,
    lastModified: new Date(),
  }));

  const phonePages = getCatalogPhones().map((p) => ({
    url: `${baseUrl}/telefon/${p.slug}`,
    lastModified: new Date(p.verified_at),
  }));

  const guidePages = getCatalogGuides().map((g) => ({
    url: `${baseUrl}/rehberler/${g.slug}`,
    lastModified: new Date(g.updated_at),
  }));

  return [...staticPages, ...phonePages, ...guidePages];
}
