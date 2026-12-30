# PhoneWise — Akıllı Telefon Karar ve Alım Danışmanı

**PhoneWise**, kullanıcıları pahalı telefon almaya veya gereksiz cihaz değişimine teşvik etmek yerine; **ihtiyacı belirleyen, bütçeyi koruyan ve şeffaf doğrulanmış verilerle karar verdiren** tam yığın (full-stack) bir akıllı telefon danışmanlık platformudur.

---

## Temel Felsefe ve Veri Doğruluğu Kuralları

1. **Bütçe Koruma & Gereksiz Yükseltmeyi Önleme:** Karar motoru, mevcut telefonunuz hâlâ işinizi görüyorsa *"Telefonunu kullanmaya devam et"* veya pil yıprandıysa *"Batarya değiştir — 50.000+ TL harcamana gerek yok"* kararını verir. Bütçeyi aşan telefonları ana öneri olarak göstermez.
2. **Sıfır Uydurma Veri:** Resmi kaynaklarda doğrulanamayan teknik özellikler **`Doğrulanamadı`** gösterilir. Güncel Türkiye fiyatı doğrulanmayan modellerde sahte fiyat veya sahte fiyat geçmişi grafiği üretilmez.
3. **Sürüm Ayrımlı Benchmarklar:** `AnTuTu v10`, `v11`, `v12` ve `Geekbench 6` skorları sürümleriyle etiketlenir; farklı sürümler birbirine eşdeğer tutulmaz.
4. **4 Katmanlı Fiyat Sistemi:**
   - **A. Sıfır Türkiye Cihazı** (Resmi Distribütör, Üretici, İthalatçı, Kapalı/Açık Kutu, Teşhir, Outlet — kaynak, satıcı, stok, kargo ve kontrol tarihiyle).
   - **B. İkinci El Türkiye** (10 kondisyon kademesi + pil sağlığı, garanti, kutu/fatura, değişen parça ve satıcı türüne göre şeffaf *Tahmini Değerleme Hesaplayıcı*).
   - **C. Yenilenmiş (Refurbished) Cihaz** (Normal ikinci elden kesinlikle ayrı; yenileme sertifikası, A+/A/B sınıfı, 12 ay yasal garanti ve iade şartlarıyla).
   - **D. Yurt Dışı Cihaz & 2026 IMEI Hesaplayıcı** (2026 Resmî IMEI Harcı **54.258 TL**, 2027 YDO %27,83 projeksiyonu **69.358 TL**, **20 EUR TRT Bandrol**, BTK 120 gün / 3 takvim yılı / aynı T.C. hat kısıtları ve e-Devlet IMEI sorgulama rehberi).
5. **Sahte Yapay Zekâ ve Sahte Yorum Yoktur:**
   - Sunucuda `GEMINI_API_KEY`, `OPENAI_API_KEY` veya `ANTHROPIC_API_KEY` tanımlı değilse danışman ekranı bunu açıkça bildirir; sahte yapay zekâ varmış gibi davranmaz (isteğe bağlı ve açıkça etiketli *Veri Tabanlı Kural Motoru* sunar).
   - Kullanıcı yorumları tamamen gerçek ve admin moderasyonuna tabidir; sahte yorum veya yapay yıldız üretilmez.

---

## Teknoloji Yığını ve Mimari

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React, Zod
- **Veritabanı & Kimlik Doğrulama (Çift Adaptörlü Gerçek Altyapı):**
  - **Üretim / Bulut Modu (Supabase):** PostgreSQL + Supabase Auth + Storage + Row Level Security (`supabase/migrations/001_initial_schema.sql`, `002_rls_policies.sql`, `003_seed_reference.sql`). `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` tanımlandığında otomatik devreye girer.
  - **Yerel Kalıcı Mod (Node SQLite):** Supabase anahtarları girilmediğinde bile uygulamanın tüm özellikleri (gerçek kullanıcı kaydı/girişi, `scrypt` şifre hash'leme, HMAC imzalı HttpOnly oturum çerezleri, favoriler, fiyat alarmları, cihaz geçmişi, karar raporları, gerçek yorumlar, admin düzenlemeleri ve denetim günlükleri) gerçek yerel SQLite (`data/phonewise.db`) üzerinde kalıcı çalışır.
- **Fiyat Adaptör Mimarisi (`src/lib/pricing/adapters.ts`):** Akakçe, Epey, Cimri, Hepsiburada, Trendyol, Amazon TR, Teknosa, MediaMarkt, Vatan, Apple/Samsung/Xiaomi TR, Sahibinden/Letgo/Dolap (ToS/robots korumalı — otomatik scraping kapalı) ve Yenilenmiş Merkezler için hata-izole (`Promise.allSettled`) ve `robots.txt` uyumlu adaptör yapısı.
- **i18n Hazırlığı:** Türkçe varsayılan, İngilizce eklenmeye hazır sözlük mimarisi (`src/lib/i18n/index.ts`).

---

## Hızlı Kurulum (Yerel Çalıştırma)

```bash
git clone <repo-url>
cd phonewise
cp .env.example .env.local
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın. İlk açılışta `data/phonewise.db` otomatik oluşturulur ve 25 marka, doğrulanmış teknik veriler, 30 Aralık 2026 doğrulanmış Türkiye fiyatları, 2026 IMEI sabitleri ve 15 Türkçe alım rehberi yüklenir.

> **Yerel SQLite Modunda Admin Test Hesabı (Yalnızca Yerel Geliştirme İçin):**
> - E-posta: `admin@phonewise.local`
> - Şifre: `PhoneWiseAdmin2026!`
> *(Supabase üretim moduna geçildiğinde bu hesap kullanılmaz; Supabase `profiles` tablosunda kendi kullanıcınızın `role` değerini `'admin'` yapmalısınız.)*

---

## Supabase Kurulumu (Üretim Veritabanı + Auth + RLS)

1. [Supabase](https://supabase.com/) üzerinde yeni proje oluşturun.
2. SQL Editor veya Supabase CLI üzerinden sırasıyla migration dosyalarını çalıştırın:
   - `supabase/migrations/001_initial_schema.sql` (25+ tablo ve tetikleyiciler)
   - `supabase/migrations/002_rls_policies.sql` (Kullanıcı izolasyonu & admin yetki politikaları)
   - `supabase/migrations/003_seed_reference.sql` (25 marka, garanti türleri, 2026 IMEI mevzuat sabitleri)
3. `.env.local` dosyanıza `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` değerlerini girin.
4. Yapay Zekâ Danışmanı için sunucu ortamına (asla `NEXT_PUBLIC_` olmadan!) `GEMINI_API_KEY`, `OPENAI_API_KEY` veya `ANTHROPIC_API_KEY` ekleyin.

---

## Hosting Notu: GitHub Pages vs Vercel / Netlify / Railway

PhoneWise gerçek sunucu tarafı API rotaları (`/api/auth/*`, `/api/decision`, `/api/advisor/chat`, `/api/account`, `/api/reviews`, `/api/admin`), HttpOnly oturum çerezleri, güvenli AI API proxy'si ve veritabanı bağlantısı içerir.

- **GitHub Pages yalnızca statik HTML/JS barındırır;** sunucu rotaları ve gizli AI API anahtarları GitHub Pages üzerinde çalışmaz (sahte/güvensiz frontend API çağrısı yapılmaz).
- **Önerilen Ücretsiz Hosting:** **Vercel** (Next.js yerel desteği), **Netlify** veya **Railway** + **Supabase Free Tier** ile tüm sunucu rotaları, Auth ve AI danışmanı eksiksiz ve ücretsiz olarak yayına alınabilir.

---

## Bilinen Eksikler ve Sonraki Aşamalar (TODO)

- `TODO(live-feeds)`: Perakende sitelerinin resmi affiliate/partner XML veya API anlaşmaları sağlandığında `src/lib/pricing/adapters.ts` içine zamanlanmış fiyat güncelleme cron işi (Edge Function / GitHub Actions) bağlanabilir.
- `TODO(supabase-sync)`: Yerel SQLite'taki 29+ doğrulanmış cihaz kaydını doğrudan Supabase PostgreSQL tablolarına aktaran tek komutluk `scripts/seed-supabase.ts` betiği eklenebilir.
- `TODO(i18n-en)`: `src/lib/i18n/index.ts` içindeki İngilizce sözlük kapsamı tüm alt sayfalara genişletilebilir.
- `TODO(email-alerts)`: Fiyat alarmı hedef fiyata indiğinde kullanıcıya otomatik e-posta göndermek için Resend / Postmark webhook entegrasyonu eklenebilir.
