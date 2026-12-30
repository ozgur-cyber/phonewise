import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function assetPath(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  if (!path.startsWith("/")) return `${base}/${path}`;
  return `${base}${path}`;
}

export const UNVERIFIED_LABEL = "Doğrulanamadı";

export function displaySpec(
  value: string | number | boolean | null | undefined,
  suffix = "",
  boolLabels: [string, string] = ["Var", "Yok"]
): string {
  if (value === null || value === undefined || value === "") {
    return UNVERIFIED_LABEL;
  }
  if (typeof value === "boolean") {
    return value ? boolLabels[0] : boolLabels[1];
  }
  return suffix ? `${value} ${suffix}` : String(value);
}

export function formatTRY(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Doğrulanmış fiyat yok";
  }
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUSD(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return UNVERIFIED_LABEL;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberTR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return UNVERIFIED_LABEL;
  }
  return new Intl.NumberFormat("tr-TR").format(value);
}

export function formatDateTR(iso: string | null | undefined): string {
  if (!iso) return UNVERIFIED_LABEL;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function getPriceFreshness(checkedAt: string): {
  label: string;
  isStale: boolean;
  daysOld: number;
} {
  const checked = new Date(checkedAt).getTime();
  // Reference date is system date (or checked date)
  const now = Date.now();
  const diffDays = Math.max(0, Math.floor((now - checked) / (1000 * 60 * 60 * 24)));
  if (diffDays <= 3) {
    return { label: "Güncel doğrulama", isStale: false, daysOld: diffDays };
  }
  if (diffDays <= 14) {
    return { label: `${diffDays} gün önce kontrol edildi`, isStale: false, daysOld: diffDays };
  }
  return { label: `Eski veri (${diffDays} gün önce)`, isStale: true, daysOld: diffDays };
}

export function segmentLabelTR(segment: string): string {
  const map: Record<string, string> = {
    entry: "Giriş Seviyesi",
    budget: "Uygun Fiyatlı",
    midrange: "Orta Segment",
    upper_midrange: "Üst-Orta Segment",
    flagship: "Amiral Gemisi",
    ultra_flagship: "Ultra Amiral Gemisi",
    gaming: "Oyun Odaklı",
    foldable: "Katlanabilir",
  };
  return map[segment] ?? segment;
}

export function productionStatusLabelTR(status: string): string {
  const map: Record<string, string> = {
    active: "Satışta",
    discontinued: "Üretimi Durduruldu",
    upcoming: "Yakında",
    limited_stock: "Kısıtlı Stok",
  };
  return map[status] ?? status;
}

export function marketCategoryLabelTR(cat: string): string {
  const map: Record<string, string> = {
    new_tr: "Sıfır Türkiye Cihazı",
    used_tr: "İkinci El Türkiye",
    refurbished: "Yenilenmiş Cihaz",
    abroad: "Yurt Dışı Cihaz",
  };
  return map[cat] ?? cat;
}
