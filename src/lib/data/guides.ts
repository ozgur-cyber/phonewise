import type { GuideArticle } from "@/types/phone";
import { VERIFIED_AT } from "./brands-and-reference";

export const GUIDES_SEED: GuideArticle[] = [
  {
    id: "guide-1",
    slug: "telefon-ne-zaman-degistirilir",
    title: "Telefon Ne Zaman Değiştirilir? Gereksiz Harcamayı Önleyen 6 Net Kriter",
    excerpt: "Yeni model çıktığı için değil, mevcut telefonunuz gerçekten işinizi aksattığında değiştirmelisiniz. Pil, güvenlik güncellemesi ve tamir maliyetine göre net karar tablosu.",
    category: "Karar Rehberi",
    reading_minutes: 6,
    related_phone_slugs: ["apple-iphone-15-pro", "samsung-galaxy-s24-ultra", "samsung-galaxy-a56"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Pahalı Telefon Almak Yerine Önce Mevcut Cihazınızı Sorgulayın

Akıllı telefon üreticileri her yıl yeni nesil modeller tanıtsa da, son 3-4 yılda çıkan orta-üst ve amiral gemisi telefonların büyük çoğunluğu günlük kullanımda hâlâ fazlasıyla yeterlidir.

### Telefon Değiştirmenin Gerçekten Mantıklı Olduğu 6 Durum
1. **Güvenlik güncellemelerinin sona ermesi:** Bankacılık, e-Devlet ve kurumsal e-posta kullanan bir cihaz 1 yıldan uzun süredir güvenlik yaması almıyorsa risk başlar.
2. **Tamir maliyetinin cihaz değerinin %40'ını aşması:** Kırık OLED ekran + anakart onarımı cihazın ikinci el değerine yaklaşıyorsa yeni veya temiz ikinci el cihaza geçmek daha rasyoneldir.
3. **Günlük akışınızı bozan donma ve RAM yetersizliği:** 4 GB RAM'li eski cihazlarda uygulamalar arası geçişte sürekli yeniden yüklenme yaşanır.
4. **Kullanım senaryonuzun değişmesi:** Örneğin 60 Hz ekranda rekabetçi 120 FPS oyun oynamak veya profesyonel video/zoom çekimi yapmak istiyorsanız donanım sınırı oluşur.
5. **Şebeke ve bağlantı eksikliği:** 5G, VoLTE veya güncel banka uygulamalarının gerektirdiği OS sürümünü desteklememek.
6. **Depolama doluluğunun kronikleşmesi:** 64 GB cihazlarda sistem dosyaları tek başına büyük yer kaplar.

### Değiştirmemeniz Gereken Durum
Tek sorununuz **pilin hızlı bitmesi** ise, yeni bir cihaza 40.000 - 110.000 TL vermek yerine 2.000 - 5.500 TL arasında yetkili serviste **orijinal batarya değişimi** yaptırmak telefonunuza 2 yıl daha sağlıklı ömür kazandırır.`,
  },
  {
    id: "guide-2",
    slug: "yeni-telefon-almak-mantikli-mi",
    title: "Yeni Telefon Almak Mantıklı mı? 20.000 TL ile 110.000 TL Arasındaki Gerçek Fark",
    excerpt: "Kağıt üzerindeki benchmark skorları günlük kullanımda ne kadar hissedilir? Bütçenizi koruyarak gerçek kazancı ölçme yöntemi.",
    category: "Karar Rehberi",
    reading_minutes: 5,
    related_phone_slugs: ["samsung-galaxy-a56", "samsung-galaxy-s25", "apple-iphone-17-pro-max"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Fiyat 3 Katına Çıktığında Deneyim 3 Katına Çıkmaz

Türkiye'de 30.000 TL bandındaki **Samsung Galaxy A56** veya **POCO X7 Pro** ile 113.000 TL bandındaki **iPhone 17 Pro Max** arasında 3,5 katın üzerinde fiyat farkı vardır.

- **WhatsApp, Instagram, YouTube, bankacılık ve e-posta:** Her iki sınıfta da 120 Hz AMOLED ekranla neredeyse aynı akıcılık elde edilir.
- **Gerçek farkın ortaya çıktığı alanlar:** Gece ve 5x optik zoom fotoğrafçılığı, 4K 120 fps Dolby Vision / Log video prodüksiyonu, uzun süreli 120 FPS ağır oyunlar ve 6-7 yıllık ekosistem ömrü.

Eğer bu özel alanları haftada en az birkaç kez aktif kullanmıyorsanız, ekstra 60.000 - 80.000 TL ödemek bütçeniz açısından verimsiz olabilir.`,
  },
  {
    id: "guide-3",
    slug: "ikinci-el-telefon-alirken-nelere-bakilir",
    title: "İkinci El Telefon Alırken Nelere Bakılır? 12 Adımlık Kontrol Listesi",
    excerpt: "IMEI doğrulama, pil döngüsü, ekran/parça değişim kontrolü, True Tone, Face ID ve sözleşmeli alım adımları.",
    category: "İkinci El",
    reading_minutes: 7,
    related_phone_slugs: ["apple-iphone-15-pro", "apple-iphone-13", "samsung-galaxy-s24-ultra"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## İkinci El Telefon Almadan Önce Mutlaka Kontrol Edin

1. **e-Devlet IMEI Sorgulama:** \`*#06#\` ile ekrandaki IMEI 1 ve IMEI 2 numaralarını \`turkiye.gov.tr/imei-sorgulama\` ekranında kontrol edin. Cihaz marka/modeliyle birebir eşleşmeli.
2. **Parça ve Servis Geçmişi:** iPhone'da *Ayarlar > Genel > Hakkında > Parça ve Servis Geçmişi*; Samsung'da *Samsung Members > Tanılama* testlerini çalıştırın.
3. **Pil Sağlığı ve Döngü Sayısı:** %85 altı pillerde batarya değişim maliyetini (2.000 - 5.500 TL) satış fiyatından düşerek pazarlık yapın.
4. **Ekran Yanığı (OLED Burn-in) ve Ölü Piksel:** Beyaz ve gri tam ekran görsel açarak parlaklığı %100'de inceleyin.
5. **Kayıt ve Kilitleme Kontrolü:** iCloud (*Bul*) veya Google FRP kilidi tamamen kapatılıp cihaz yanınızda sıfırlanmadan ödeme yapmayın.
6. **Fatura ve Kutu Seri No Eşleşmesi:** Faturadaki IMEI ile cihazın IMEI'si aynı olmalıdır.`,
  },
  {
    id: "guide-4",
    slug: "yurt-disi-telefon-almak-mantikli-mi",
    title: "Yurt Dışı Telefon Almak Mantıklı mı? 2026 IMEI Harcı (54.258 TL) ile Gerçek Hesap",
    excerpt: "54.258 TL IMEI kayıt harcı, 20€ TRT bandrol, 3 yılda 1 pasaport kuralı ve 120 gün kayıtsız kullanım sınırlarıyla Türkiye cihazı vs yurt dışı karşılaştırması.",
    category: "Yurt Dışı & Mevzuat",
    reading_minutes: 8,
    related_phone_slugs: ["apple-iphone-17-pro-max", "samsung-galaxy-s26-ultra", "google-pixel-10-pro"],
    is_published: true,
    author_name: "PhoneWise Mevzuat Masası",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## 2026 Yılında Yurt Dışı Telefonun Gerçek Maliyeti

2026 yılı itibarıyla yolcu beraberinde getirilen telefonların **IMEI kayıt harcı 54.258 TL** olarak uygulanmaktadır (2025'te 45.614 TL idi). Ayrıca 2027 için Resmî Gazete'de yayımlanan %27,83 yeniden değerleme oranı harca aynen yansırsa tutar **69.358 TL** seviyesine çıkabilir (Cumhurbaşkanı Kararı ile değişiklik mümkündür). Buna ek olarak yolcu beraberi cep telefonlarında **20 Euro TRT bandrol ücreti** bulunur.

### Gerçek Formül
**Toplam Maliyet = Yurt Dışı Cihaz Fiyatı + 54.258 TL IMEI Harcı + 20€ Bandrol + Seyahat/Vergi Farkı**

### Kritik BTK Kısıtlamaları (2026)
- **Aynı T.C. Kimlik Kuralı:** Kayıt edilen telefon yalnızca pasaport sahibinin kendi adına kayıtlı GSM hatlarıyla 3 takvim yılı boyunca çalışır.
- **3 Takvim Yılında 1 Hak:** 2026'da kayıt yapan kişi bir sonraki hakkını 1 Ocak 2029'da kazanır.
- **120 Gün Sınırı:** Kayıtsız IMEI Türkiye şebekelerinde en fazla 120 gün kullanılır; çift SIM / farklı cihaz IMEI birleştirme uygulamaları BTK tarafından sıkı takibe alınmıştır.
- **Garanti Riski:** Yurt dışı cihazlarda Türkiye üretici garantisi çoğu zaman geçerli değildir.

**Sonuç:** Orta segment ve 60.000 TL altı telefonlarda yurt dışı almak **kesinlikle zararlıdır**. Yalnızca en üst amiral gemilerinde (ör. 1 TB/2 TB Pro Max) ve halihazırda yurt dışı seyahatiniz varsa, hesaplayıcımızla toplam farkı doğruladıktan sonra değerlendirilmelidir.`,
  },
  {
    id: "guide-5",
    slug: "iphone-kac-yil-kullanilir",
    title: "iPhone Kaç Yıl Kullanılır? Model Bazlı Gerçek Kullanım Ömrü",
    excerpt: "iOS güncelleme döngüsü, RAM darboğazları ve batarya yenilemesiyle bir iPhone'u 5-7 yıl güvenle kullanmanın yolu.",
    category: "Kullanım Ömrü",
    reading_minutes: 5,
    related_phone_slugs: ["apple-iphone-15-pro", "apple-iphone-13", "apple-iphone-17"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Bir iPhone'un Gerçek Ömrü Ortalama 5 ila 7 Yıldır

Apple cihazları donanım performansını uzun yıllar korur. Kullanım ömrünü belirleyen iki temel unsur **RAM kapasitesi** ve **batarya sağlığıdır**:
- **8 GB / 12 GB RAM (iPhone 15 Pro, 16, 17 serisi):** Apple Intelligence uyumlu ve 2030-2032'ye kadar rahatlıkla kullanılabilir.
- **4 GB RAM (iPhone 11, 12, 13):** Günlük kullanımda hâlâ çalışır ancak ağır çoklu görev ve yeni yapay zekâ özelliklerinde sınıra ulaşmıştır.
- 3. yılda tek bir yetkili batarya değişimi cihazı ilk günkü akıcılığına yaklaştırır.`,
  },
  {
    id: "guide-6",
    slug: "android-telefon-kac-yil-kullanilir",
    title: "Android Telefon Kaç Yıl Kullanılır? 7 Yıl Güncelleme Döneminde Markalar",
    excerpt: "Samsung, Google ve Honor'un 6-7 yıl güncelleme politikaları ile orta segment cihazların gerçek ömür analizi.",
    category: "Kullanım Ömrü",
    reading_minutes: 5,
    related_phone_slugs: ["samsung-galaxy-s26-ultra", "samsung-galaxy-s25", "samsung-galaxy-a56"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Android'de Uzun Ömür Artık Sadece Amiral Gemilerine Özel Değil

Eskiden Android telefonlar 2-3 yıl içinde güncelleme desteğini kaybederdi. 2025-2026 itibarıyla tablo tamamen değişti:
- **Samsung Galaxy S24/S25/S26 & S25 FE:** 7 yıl Android + güvenlik güncellemesi.
- **Samsung Galaxy A56:** Orta segmentte 6 yıl güncelleme desteği.
- **Google Pixel 10 Pro & Honor Magic 7 Pro:** 7 yıl destek.
- **Xiaomi / POCO F7 serisi:** 4 yıl Android + 6 yıl güvenlik.

Minimum 8 GB RAM ve UFS 3.1/4.0 depolama seçerek bir Android telefonu 4-6 yıl akıcı biçimde kullanabilirsiniz.`,
  },
  {
    id: "guide-7",
    slug: "batarya-degisimi-mi-telefon-degisimi-mi",
    title: "Batarya Değişimi mi Telefon Değişimi mi? 5.000 TL ile 80.000 TL Kurtarma Rehberi",
    excerpt: "Telefonunuz sadece şarjı çabuk bittiği ve ısındığı için yavaşlıyor olabilir. Pil değişiminin ne zaman tek başına yeterli olduğunu öğrenin.",
    category: "Bütçe Koruma",
    reading_minutes: 4,
    related_phone_slugs: ["apple-iphone-15-pro", "apple-iphone-13", "samsung-galaxy-s24-ultra"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Yıpranmış Batarya İşlemciyi de Yavaşlatır

Lityum-iyon piller 500-1000 döngü sonunda kimyasal olarak yaşlanır ve maksimum voltajı sağlayamaz. İşletim sistemleri ani kapanmayı önlemek için işlemci frekansını kısar — kullanıcı bunu "telefonum eskidi, donuyor" şeklinde algılar.

**Karar Kuralı:** Cihazınız 4 yaşından küçükse, ekranı/anakartı sağlamsa ve hâlâ güvenlik güncellemesi alıyorsa, **orijinal batarya değişimi** (2.000 - 5.500 TL) yeni telefon almaktan 15-20 kat daha ekonomiktir.`,
  },
  {
    id: "guide-8",
    slug: "islemci-yukseltmesi-gerekli-mi",
    title: "İşlemci Yükseltmesi Gerekli mi? Benchmark Puanları Günlük Hayatta Ne Anlama Gelir?",
    excerpt: "AnTuTu'da 1 milyon puan farkı WhatsApp ve Instagram'da hisseder misiniz? Sürüm farkları ve gerçek kullanım gerçeği.",
    category: "Teknik Analiz",
    reading_minutes: 5,
    related_phone_slugs: ["samsung-galaxy-s26-ultra", "samsung-galaxy-s25", "poco-x7-pro"],
    is_published: true,
    author_name: "PhoneWise Teknik Analiz",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Ham İşlemci Gücü Her Kullanıcı İçin Gerekli Değildir

AnTuTu v10 ve v11 skorları doğrudan karşılaştırılamaz; ayrıca 1.5 milyon puanlı bir işlemci ile 3.5 milyon puanlı bir işlemci arasındaki farkı:
- **Hissetmeyeceğiniz yerler:** Mesajlaşma, sosyal medya, YouTube, e-posta, navigasyon, bankacılık.
- **Hissedeceğiniz yerler:** 120 FPS rekabetçi oyunlarda 60 dakika stabilite, 4K 120 fps video işleme, emülasyon ve cihaz içi yapay zekâ modelleri.

Sadece daha yüksek benchmark puanı için bütçenizi zorlamayın.`,
  },
  {
    id: "guide-9",
    slug: "120-hz-ekran-gerekli-mi",
    title: "120 Hz Ekran Gerekli mi? 60 Hz vs 120 Hz LTPO Gerçek Farkı",
    excerpt: "60 Hz iPhone 16 ile 120 Hz iPhone 17 veya orta segment AMOLED'ler arasındaki akıcılık ve pil tüketimi farkı.",
    category: "Ekran & Donanım",
    reading_minutes: 4,
    related_phone_slugs: ["apple-iphone-17", "apple-iphone-16", "samsung-galaxy-a56"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## 120 Hz Neden 2026'da Temel Standart Haline Geldi?

2026 yılında 20.000 TL'lik cihazlarda dahi 120 Hz AMOLED ekran bulunurken, 70.000 TL ödeyip 60 Hz ekran almak (ör. iPhone 16) özellikle kaydırma akıcılığı ve 90/120 FPS mobil oyunlar açısından ciddi bir kısıtlama yaratır. Ancak halihazırda 120 Hz bir telefonunuz varsa (ör. iPhone 15 Pro, S24 Ultra, A55), yalnızca ekran akıcılığı için yeni cihaza geçmek hiçbir fark yaratmaz.`,
  },
  {
    id: "guide-10",
    slug: "oyun-icin-telefon-nasil-secilir",
    title: "Oyun İçin Telefon Nasıl Seçilir? FPS Kilidi, Buhar Odası ve Bypass Şarj Rehberi",
    excerpt: "Sadece işlemciye bakarak oyun telefonu alınmaz! Oyun içi FPS kilidi, 60 dakikalık termal kararlılık ve bütçeye göre en iyi 120 FPS cihazlar.",
    category: "Oyun Performansı",
    reading_minutes: 6,
    related_phone_slugs: ["poco-x7-pro", "poco-f7-ultra", "asus-rog-phone-9-pro", "nubia-redmagic-10-pro"],
    is_published: true,
    author_name: "PhoneWise Oyun Laboratuvarı",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Oyun Telefonu Seçerken 4 Altın Kural

1. **Oyunun FPS Kilidini Kontrol Edin:** Güçlü işlemci + 60 Hz ekran (ör. iPhone 16) size 120 FPS vermez. Ayrıca bazı oyunlar belirli işlemcilere 120 FPS kilidini açmaz.
2. **Sürdürülebilir Performans (Termal Throttling):** İlk 10 dakikada 120 FPS verip 30. dakikada 70 FPS'ye düşen ince kasalar yerine **buhar odası (vapor chamber)** veya aktif soğutmalı cihazlar seçin.
3. **Bypass Şarj Özelliği:** Oyun oynarken gücü batarya yerine doğrudan anakarta veren cihazlar (Samsung S25/S26 Ultra, ROG Phone, RedMagic, Infinix GT) pil ömrünü korur ve ısınmayı azaltır.
4. **Fiyat/FPS Dengesi:** Yalnızca Standoff 2 / PUBG Mobile 120 FPS için 113.000 TL harcamanız gerekmez; 30.000 TL bandındaki **POCO X7 Pro** çoğu rekabetçi oyuncuyu fazlasıyla tatmin eder.`,
  },
  {
    id: "guide-11",
    slug: "kamera-icin-telefon-nasil-secilir",
    title: "Kamera İçin Telefon Nasıl Seçilir? Megapiksel Tuzağına Düşmeden Doğru Seçim",
    excerpt: "200 MP her zaman 48 MP'den iyi midir? Sensör boyutu, OIS, optik periskop zoom ve video kararlılığı rehberi.",
    category: "Kamera",
    reading_minutes: 6,
    related_phone_slugs: ["xiaomi-15-ultra", "apple-iphone-17-pro-max", "samsung-galaxy-s26-ultra", "vivo-x200-pro"],
    is_published: true,
    author_name: "PhoneWise Kamera Masası",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Megapiksel Değil Sensör Boyutu ve Optik Kalite Önemlidir

- **Gece ve İç Mekan Fotoğrafı:** 1 inç veya 1/1.3 inç büyük sensör + OIS (optik sabitleme) kritik fark yaratır.
- **Portre ve Uzak Çekim:** Dijital zoom yerine 3x - 5x gerçek optik telefoto/periskop lens arayın (**Galaxy S25 FE** 37 bin TL bandında 3x optik telefoto sunar).
- **Video ve İçerik Üretimi:** Lensler arası sarsıntısız geçiş, Dolby Vision ve mikrofon netliğinde iPhone Pro serisi hâlâ çok güçlüdür.`,
  },
  {
    id: "guide-12",
    slug: "telefon-fiyatlari-nasil-takip-edilir",
    title: "Telefon Fiyatları Nasıl Takip Edilir? Sahte İndirimlerden Korunma Yolları",
    excerpt: "6 aylık fiyat geçmişi, satıcı garanti türü (distribütör vs ithalatçı) ve stok eritme dönemlerini okuma rehberi.",
    category: "Fiyat & Piyasa",
    reading_minutes: 5,
    related_phone_slugs: ["apple-iphone-16-pro", "samsung-galaxy-s25-ultra", "samsung-galaxy-a56"],
    is_published: true,
    author_name: "PhoneWise Piyasa Analizi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Etiket İndirimine Değil 3-6 Aylık Gerçek Geçmişe Bakın

Örneğin üretimi duran **iPhone 15 Pro**'nun kısıtlı stok sıfır fiyatı 94.999 TL'ye çıkmışken, daha yeni **iPhone 16 Pro** 90.266 TL ve **iPhone 17** 83.986 TL'dir. Benzer şekilde **Galaxy A55** (32.737 TL) yeni nesil **Galaxy A56**'dan (31.449 TL) pahalı satılabilmektedir. PhoneWise fiyat geçmişi ve garanti kırılımı sayesinde bu tuzakları anında görebilirsiniz.`,
  },
  {
    id: "guide-13",
    slug: "telefonun-ikinci-el-degeri-nasil-hesaplanir",
    title: "Telefonun İkinci El Değeri Nasıl Hesaplanır? Değer Kaybını Azaltma Stratejileri",
    excerpt: "Pil sağlığı, kozmetik sınıf, kutu/fatura ve parça değişiminin satış fiyatına yüzdesel etkisi.",
    category: "İkinci El",
    reading_minutes: 5,
    related_phone_slugs: ["apple-iphone-15-pro", "samsung-galaxy-s25", "apple-iphone-16"],
    is_published: true,
    author_name: "PhoneWise Piyasa Analizi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## İkinci El Değerini Belirleyen 6 Ana Çarpan

1. **Kozmetik kondisyon:** Kusursuz cihazlar ile derin çizikli cihazlar arasında %20-30 fiyat farkı oluşur.
2. **Parça değişimi:** Orijinal yetkili servis dışı ekran değişimi cihaz değerini %25-35 düşürür.
3. **Batarya sağlığı:** %80 altı piller alıcı tarafından doğrudan pil değişim masrafı olarak düşülür.
4. **Kalan Türkiye garantisi ve fatura:** Bireysel satışta güveni ve fiyatı %5-10 artırır.
5. **Marka değer koruma eğrisi:** Türkiye pazarında Apple modelleri genellikle ilk 2 yılda değerini Android rakiplerinden daha yüksek oranda korur.

Mevcut telefonunuzun tahmini satış aralığını **İkinci El Değerleme Hesaplayıcı** aracımızla anında görebilirsiniz.`,
  },
  {
    id: "guide-14",
    slug: "sifir-mi-yenilenmis-mi",
    title: "Sıfır Telefon mu, Yenilenmiş (Refurbished) Telefon mu? Gerçek Riskler ve Avantajlar",
    excerpt: "Ticaret Bakanlığı lisanslı yenileme merkezleri, A/B/C yenileme sınıfları, 12 ay yasal garanti ve dikkat edilmesi gereken yan sanayi parça riski.",
    category: "Yenilenmiş Cihaz",
    reading_minutes: 6,
    related_phone_slugs: ["apple-iphone-15", "apple-iphone-13", "samsung-galaxy-s24-ultra"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Yenilenmiş Telefon Normal İkinci Elden Neden Farklıdır?

Ticaret Bakanlığı onaylı Yenileme Merkezleri tarafından yenilenen cihazlar **en az 12 ay yasal garanti**, sertifika, taksit imkanı ve 14 gün iade hakkıyla satılır.

### Dikkat Edilmesi Gerekenler
- **Yenileme Sertifikasını okuyun:** Hangi parçaların (ekran, batarya, kasa) değiştiği ve orijinal/muadil olup olmadığı sertifikada yazmalıdır.
- **Fiyat makasını kontrol edin:** Yenilenmiş bir cihazın fiyatı sıfır kapalı kutu fiyatının %85-90'ına yakınsa sıfır almak çok daha mantıklıdır. En az %20-30 fiyat avantajı arayın.`,
  },
  {
    id: "guide-15",
    slug: "telefon-alirken-yapilan-hatalar",
    title: "Telefon Alırken Yapılan En Yaygın 10 Hata (ve Nasıl Önlenir?)",
    excerpt: "Sırf kamera MP sayısına kanmak, stok fazlası eski modele yeni nesilden fazla ödemek, taksit tuzağı ve gereksiz Pro seçimi.",
    category: "Karar Rehberi",
    reading_minutes: 6,
    related_phone_slugs: ["apple-iphone-17", "samsung-galaxy-a56", "poco-x7-pro"],
    is_published: true,
    author_name: "PhoneWise Editör Ekibi",
    published_at: VERIFIED_AT,
    updated_at: VERIFIED_AT,
    content_markdown: `## Bütçenizi Korumak İçin Bu 10 Hatadan Kaçının

1. **İhtiyaç yokken yeni model çıktığı için değiştirmek.**
2. **Üretimi bitmiş eski modele yeni nesilden fazla para vermek** (ör. A55 vs A56, iPhone 15 Pro vs 17).
3. **Sadece Megapiksel sayısına bakarak kamera seçmek.**
4. **60 Hz ekranlı pahalı bir telefonu oyun için almak.**
5. **Yurt dışı cihazda 54.258 TL IMEI harcı + 3 yıl hat kısıtını hesaplamamak.**
6. **128 GB'ın 3 yıllık fotoğraf/uygulama kullanımında yetersiz kalacağını göz ardı etmek.**
7. **İthalatçı garantili cihazı üretici garantili sanmak.**
8. **Pil değişimiyle çözülecek sorunu yeni telefon alarak çözmeye çalışmak.**
9. **Güvenlik güncellemesi bitmiş ikinci el cihaz almak.**
10. **Farklı AnTuTu sürümlerinin (v10 vs v11 vs v12) puanlarını eşdeğer kabul etmek.**`,
  },
];
