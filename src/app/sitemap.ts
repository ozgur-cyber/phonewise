import type { MetadataRoute } from "next";
import { listGuides, listPhones } from "@/lib/db/local-sqlite";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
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

  const phonePages = listPhones().map((p) => ({
    url: `${baseUrl}/telefon/${p.slug}`,
    lastModified: new Date(p.verified_at),
  }));

  const guidePages = listGuides().map((g) => ({
    url: `${baseUrl}/rehberler/${g.slug}`,
    lastModified: new Date(g.updated_at),
  }));

  return [...staticPages, ...phonePages, ...guidePages];
}
