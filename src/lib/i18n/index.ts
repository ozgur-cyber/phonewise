import type { Locale } from "@/types/phone";

export interface Dictionary {
  brandName: string;
  tagline: string;
  nav: {
    phones: string;
    wizard: string;
    compare: string;
    gaming: string;
    abroadImei: string;
    secondHand: string;
    advisor: string;
    guides: string;
    account: string;
    admin: string;
  };
  common: {
    unverified: string;
    verified: string;
    estimated: string;
    stale: string;
    noVerifiedPrice: string;
    startWizard: string;
    compareNow: string;
    exploreCatalog: string;
    source: string;
    lastChecked: string;
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  tr: {
    brandName: "PhoneWise",
    tagline: "Akıllı Telefon Karar ve Alım Danışmanı",
    nav: {
      phones: "Telefonlar",
      wizard: "Karar Testi",
      compare: "Karşılaştır",
      gaming: "Oyun Performansı",
      abroadImei: "Yurt Dışı & IMEI",
      secondHand: "İkinci El Değeri",
      advisor: "YZ Danışman",
      guides: "Rehberler",
      account: "Hesabım",
      admin: "Yönetim",
    },
    common: {
      unverified: "Doğrulanamadı",
      verified: "Doğrulandı",
      estimated: "Tahmini",
      stale: "Güncelliğini Yitirmiş",
      noVerifiedPrice: "Doğrulanmış güncel fiyat bulunamadı",
      startWizard: "Karar Testini Başlat",
      compareNow: "Telefon Karşılaştır",
      exploreCatalog: "Tüm Telefonları İncele",
      source: "Kaynak",
      lastChecked: "Son Kontrol",
    },
  },
  en: {
    brandName: "PhoneWise",
    tagline: "Smartphone Decision & Buying Advisor",
    nav: {
      phones: "Phones",
      wizard: "Decision Test",
      compare: "Compare",
      gaming: "Gaming",
      abroadImei: "Abroad & IMEI",
      secondHand: "Resale Value",
      advisor: "AI Advisor",
      guides: "Guides",
      account: "Account",
      admin: "Admin",
    },
    common: {
      unverified: "Unverified",
      verified: "Verified",
      estimated: "Estimated",
      stale: "Stale",
      noVerifiedPrice: "No verified current price",
      startWizard: "Start Decision Test",
      compareNow: "Compare Phones",
      exploreCatalog: "Browse All Phones",
      source: "Source",
      lastChecked: "Last Checked",
    },
  },
};

export function getDictionary(locale: Locale = "tr"): Dictionary {
  return dictionaries[locale] ?? dictionaries.tr;
}
