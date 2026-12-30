import { NextResponse } from "next/server";
import { listBrands, listPhones } from "@/lib/db/local-sqlite";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const brand = searchParams.get("brand") || "";
  const os = searchParams.get("os") || "";
  const segment = searchParams.get("segment") || "";
  const minYear = Number(searchParams.get("minYear") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 0);
  const minHz = Number(searchParams.get("minHz") || 0);
  const minRam = Number(searchParams.get("minRam") || 0);
  const minBattery = Number(searchParams.get("minBattery") || 0);
  const onlyPriced = searchParams.get("onlyPriced") === "true";
  const sort = searchParams.get("sort") || "recommended";

  let phones = listPhones();

  if (q) {
    phones = phones.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand_name.toLowerCase().includes(q) ||
        (p.specs.chipset ?? "").toLowerCase().includes(q) ||
        (p.series ?? "").toLowerCase().includes(q)
    );
  }
  if (brand) phones = phones.filter((p) => p.brand_slug === brand);
  if (os) phones = phones.filter((p) => p.os_family.toLowerCase() === os.toLowerCase());
  if (segment) phones = phones.filter((p) => p.segment === segment);
  if (minYear > 0) phones = phones.filter((p) => p.release_year >= minYear);
  if (minHz > 0) phones = phones.filter((p) => (p.specs.refresh_rate_hz ?? 0) >= minHz);
  if (minRam > 0) phones = phones.filter((p) => Math.max(...(p.specs.ram_options_gb ?? [0])) >= minRam);
  if (minBattery > 0) phones = phones.filter((p) => (p.specs.battery_mah ?? 0) >= minBattery);
  if (onlyPriced) phones = phones.filter((p) => getAnyVerifiedTrPrice(p) !== null);
  if (maxPrice > 0) {
    phones = phones.filter((p) => {
      const pr = getAnyVerifiedTrPrice(p);
      return pr !== null && pr <= maxPrice;
    });
  }

  phones.sort((a, b) => {
    const pa = getAnyVerifiedTrPrice(a);
    const pb = getAnyVerifiedTrPrice(b);
    if (sort === "price_asc") return (pa ?? 9999999) - (pb ?? 9999999);
    if (sort === "price_desc") return (pb ?? 0) - (pa ?? 0);
    if (sort === "fp_desc") return (b.scores.overall_fp ?? 0) - (a.scores.overall_fp ?? 0);
    if (sort === "gaming_desc") return b.scores.gaming - a.scores.gaming;
    if (sort === "camera_desc") return b.scores.camera - a.scores.camera;
    if (sort === "battery_desc") return b.scores.battery - a.scores.battery;
    if (sort === "newest") return b.release_year - a.release_year;
    // recommended: verified priced active models first, then score
    const aRank = (pa !== null ? 20 : 0) + a.scores.daily;
    const bRank = (pb !== null ? 20 : 0) + b.scores.daily;
    return bRank - aRank;
  });

  return NextResponse.json({
    total: phones.length,
    brands: listBrands(),
    phones,
  });
}
