import React from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Gamepad2,
  Globe,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  getCatalogBrands,
  getCatalogGuides,
  getCatalogPhones,
  getCatalogRegulatory,
} from "@/lib/data/server-catalog";
import { HomeQuickCheck, HomeShowcaseTabs } from "@/components/HomeInteractive";
import { assetPath, formatTRY } from "@/lib/utils";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";

export default function HomePage() {
  const phones = getCatalogPhones();
  const brands = getCatalogBrands();
  const guides = getCatalogGuides();
  const regulatory = getCatalogRegulatory();
  const pricedCount = phones.filter((p) => getAnyVerifiedTrPrice(p) !== null).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-20">
      {/* ================================================================= */}
      {/* 1. HERO: TELEFONUNU DEĞİŞTİRMELİ MİSİN?                           */}
      {/* ================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0071e3]">
              Bağımsız Akıllı Telefon Karar Platformu · Türkiye 2026
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
              Telefonunu gerçekten değiştirmeli misin?
            </h1>
            <p className="text-base sm:text-lg text-[color:var(--text-secondary)] leading-relaxed max-w-2xl">
              Pahalı telefon satmaya çalışan listeler yerine; mevcut cihazının yeterliliğini,
              40.000 TL ekstra ödemenin gerçek karşılığını, ikinci el / yenilenmiş farkını ve{" "}
              <span className="font-mono-num text-[color:var(--text-primary)] font-medium">
                {formatTRY(regulatory.imei_fee_2026_try)}
              </span>{" "}
              IMEI harcıyla yurt dışı gerçeğini şeffaf verilerle hesapla.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/karar-testi"
              id="hero-start-wizard"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#0071e3] hover:bg-[#0062c4] text-white transition-colors"
            >
              <Compass className="w-4 h-4" />
              Akıllı Karar Testini Başlat
            </Link>
            <Link
              href="/karsilastir"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold surface-card hover:border-black/25 dark:hover:border-white/25 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Telefon Karşılaştır
            </Link>
            <Link
              href="/danisman"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium surface-subtle hover:text-[#0071e3] transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Danışmana Sor
            </Link>
          </div>

          {/* Transparent Data Trust Strip */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2 max-w-xl">
            <div className="surface-subtle rounded-xl p-3">
              <div className="font-mono-num text-lg sm:text-xl font-semibold whitespace-nowrap">{brands.length}</div>
              <div className="text-[11px] text-[color:var(--text-secondary)]">Kapsanan Marka</div>
            </div>
            <div className="surface-subtle rounded-xl p-3">
              <div className="font-mono-num text-lg sm:text-xl font-semibold whitespace-nowrap">{pricedCount}/{phones.length}</div>
              <div className="text-[11px] text-[color:var(--text-secondary)]">Doğrulanmış Fiyat</div>
            </div>
            <div className="surface-subtle rounded-xl p-3">
              <div className="font-mono-num text-base sm:text-xl font-semibold whitespace-nowrap">
                {regulatory.imei_fee_2026_try.toLocaleString("tr-TR")} ₺
              </div>
              <div className="text-[11px] text-[color:var(--text-secondary)]">2026 IMEI Harcı</div>
            </div>
          </div>

          {/* Editorial Hero Studio Image */}
          <div className="relative rounded-2xl overflow-hidden border border-[color:var(--border-hairline)] aspect-[16/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetPath("/images/hero-studio.jpg")}
              alt="PhoneWise endüstriyel akıllı telefon karşılaştırma stüdyosu"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 sm:p-5 text-white">
              <p className="text-xs sm:text-sm font-medium">
                Ana Felsefe: İhtiyacını belirle, bütçeni koru, gereksiz yükseltmeden kaçın.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: 30-Second Quick Check + Quick Philosophy Card */}
        <div className="lg:col-span-5 space-y-4">
          <HomeQuickCheck phones={phones} />

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Veri Doğruluğu Taahhüdümüz
            </h3>
            <ul className="text-xs text-[color:var(--text-secondary)] space-y-2 leading-relaxed">
              <li>• Bilinmeyen teknik özellikler uydurulmaz, <strong>“Doğrulanamadı”</strong> gösterilir.</li>
              <li>• Güncel Türkiye fiyatı doğrulanmayan modellerde sahte fiyat üretilmez.</li>
              <li>• Farklı AnTuTu sürümleri (v10 / v11 / v12) asla birbirine eşdeğer tutulmaz.</li>
              <li>• Sahte kullanıcı yorumu ve yapay puan yoktur; yalnızca gerçek moderasyonlu yorumlar yayınlanır.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. KATEGORİLERE GÖRE SEÇKİLER (F/P, FİYATI DÜŞEN, OYUN, KAMERA...)*/}
      {/* ================================================================= */}
      <HomeShowcaseTabs phones={phones} />

      {/* ================================================================= */}
      {/* 3. TÜRKİYE PİYASASI KARAR ARAÇLARI (İKİNCİ EL, YENİLENMİŞ, IMEI)  */}
      {/* ================================================================= */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Sıfır, İkinci El, Yenilenmiş ve Yurt Dışı Gerçeği
          </h2>
          <p className="text-sm text-[color:var(--text-secondary)] mt-1">
            Tek bir etiket fiyatına değil; garanti türü, kondisyon, yenileme sertifikası ve IMEI harcına göre toplam maliyeti görün.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Yurt Dışı & IMEI */}
          <Link
            href="/yurt-disi-imei"
            className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-[#0071e3]/50 transition-colors group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3]">
                  <Globe className="w-4 h-4" /> Yurt Dışı & BTK Mevzuatı
                </span>
                <span className="font-mono-num text-xs px-2 py-0.5 rounded surface-subtle">
                  2026: {formatTRY(regulatory.imei_fee_2026_try)}
                </span>
              </div>
              <h3 className="text-xl font-semibold group-hover:text-[#0071e3] transition-colors">
                Yurt Dışı Telefon Gerçek Maliyet Hesaplayıcı
              </h3>
              <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">
                Cihaz fiyatı + 54.258 TL 2026 IMEI harcı (veya 2027 YDO tahmini 69.358 TL) + 20€ TRT bandrol ile Türkiye garantili fiyat farkını saniyeler içinde hesaplayın. e-Devlet IMEI sorgulama adımlarını inceleyin.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              Hesaplayıcıyı Aç <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          {/* İkinci El Değerleme */}
          <Link
            href="/ikinci-el-degerleme"
            className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-[#0071e3]/50 transition-colors group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Calculator className="w-4 h-4" /> İkinci El & Yenilenmiş
                </span>
                <span className="text-xs px-2 py-0.5 rounded surface-subtle">
                  10 Kondisyon Sınıfı
                </span>
              </div>
              <h3 className="text-xl font-semibold group-hover:text-[#0071e3] transition-colors">
                Telefonunu Satmadan Önce Değerini Öğren
              </h3>
              <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">
                Pil sağlığı, kozmetik durum, değişen parça, kalan garanti, kutu/fatura ve bireysel/kurumsal satıcı farkına göre şeffaf tahmini değer aralığı ve yenilenmiş (12 ay garantili) karşılaştırması.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              Değerleme Aracını Aç <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          {/* Oyun Laboratuvarı with generated silicon studio image */}
          <Link
            href="/oyun-performansi"
            className="surface-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#0071e3]/50 transition-colors group"
          >
            <div className="aspect-[16/9] overflow-hidden hairline-b">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetPath("/images/silicon-thermal.jpg")}
                alt="Buhar odası soğutma ve mobil işlemci mimarisi"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
            <div className="p-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3]">
                <Gamepad2 className="w-4 h-4" /> Oyun Performansı & FPS Laboratuvarı
              </span>
              <h3 className="text-xl font-semibold group-hover:text-[#0071e3] transition-colors">
                PUBG Mobile, Standoff 2, CODM ve Genshin 30/60/90 Dk Analizi
              </h3>
              <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">
                Sadece teorik işlemci gücüne değil; oyun içi FPS kilidine, ekran yenileme hızına ve buhar odası soğutma kararlılığına göre gerçek oyun cihazları.
              </p>
            </div>
          </Link>

          {/* Kamera & Yenilenmiş / Danışman with generated camera optics photo */}
          <Link
            href="/danisman"
            className="surface-card rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#0071e3]/50 transition-colors group"
          >
            <div className="aspect-[16/9] overflow-hidden hairline-b">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetPath("/images/camera-optics.jpg")}
                alt="Çoklu lensli optik akıllı telefon kamera modülü"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
            <div className="p-6 space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3]">
                <Sparkles className="w-4 h-4" /> Doğal Dil Telefon Danışmanı
              </span>
              <h3 className="text-xl font-semibold group-hover:text-[#0071e3] transition-colors">
                “iPhone 15 Pro’dan 17 Pro Max’e geçmeye değer mi?” diye sor
              </h3>
              <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">
                Kendi cümlelerinizle bütçenizi ve kullanımınızı yazın; veritabanındaki gerçek fiyat ve teknik verilere dayanan tarafsız yanıt alın.
              </p>
            </div>
          </Link>
        </div>

        {/* Yenilenmiş Cihaz Farkındalık Bandı */}
        <div className="surface-subtle rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <RefreshCcw className="w-5 h-5 text-[#0071e3] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">Yenilenmiş (Refurbished) Telefonlar Normal İkinci Elden Ayrıdır</h3>
              <p className="text-xs text-[color:var(--text-secondary)] max-w-2xl">
                PhoneWise’da yenilenmiş cihazlar; yenileme sertifikası, kozmetik sınıfı (A+/A/B), 12 ay yasal garanti ve iade şartlarıyla normal ikinci el ilanlarından ayrı listelenir.
              </p>
            </div>
          </div>
          <Link
            href="/rehberler/sifir-mi-yenilenmis-mi"
            className="text-xs font-semibold text-[#0071e3] hover:underline shrink-0"
          >
            Sıfır mı Yenilenmiş mi Rehberi →
          </Link>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. 25 MARKA DİZİNİ                                                */}
      {/* ================================================================= */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Tüm Markalar ({brands.length})</h2>
            <p className="text-sm text-[color:var(--text-secondary)] mt-0.5">
              Popüler ve niş tüm üreticilerin geçmiş, güncel ve yeni nesil modelleri.
            </p>
          </div>
          <Link href="/telefonlar" className="text-xs font-semibold text-[#0071e3] hover:underline">
            Filtreli Katalog →
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {brands.map((b) => (
            <Link
              key={b.slug}
              href={`/telefonlar?brand=${b.slug}`}
              className="px-3.5 py-2 rounded-xl surface-card text-xs sm:text-sm font-medium hover:border-[#0071e3]/50 hover:text-[#0071e3] transition-colors inline-flex items-center gap-2"
            >
              <span className="font-mono-num text-[10px] text-[color:var(--text-secondary)]">
                {b.logo_monogram}
              </span>
              {b.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. ALIM REHBERLERİ                                                */}
      {/* ================================================================= */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Telefon Alım Rehberleri
            </h2>
            <p className="text-sm text-[color:var(--text-secondary)] mt-1">
              Veritabanındaki cihazlarla doğrudan bağlantılı, bütçe koruyucu {guides.length} kapsamlı rehber.
            </p>
          </div>
          <Link href="/rehberler" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0071e3] hover:underline">
            Tüm Rehberler ({guides.length}) <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {guides.slice(0, 6).map((g) => (
            <Link
              key={g.slug}
              href={`/rehberler/${g.slug}`}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-[#0071e3]/45 transition-colors group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[color:var(--text-secondary)]">
                  <span className="font-medium text-[#0071e3]">{g.category}</span>
                  <span className="font-mono-num">{g.reading_minutes} dk okuma</span>
                </div>
                <h3 className="text-base font-semibold leading-snug group-hover:text-[#0071e3] transition-colors">
                  {g.title}
                </h3>
                <p className="text-xs text-[color:var(--text-secondary)] line-clamp-3 leading-relaxed">
                  {g.excerpt}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--text-primary)]">
                <BookOpen className="w-3.5 h-3.5" /> Rehberi Oku
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
