-- =============================================================================
-- PhoneWise — Referans ve Mevzuat Verileri Seed (003_seed_reference.sql)
-- Tüm 25 marka, garanti türleri, cihaz kondisyon sınıfları, fiyat kaynakları
-- ve 2026 Türkiye IMEI mevzuat sabitleri.
-- =============================================================================

insert into public.brands (slug, name, country, website_url, official_tr_service, ecosystem_name, logo_monogram, display_order) values
  ('apple', 'Apple', 'ABD', 'https://www.apple.com/tr/', true, 'Apple Ekosistemi', 'AP', 1),
  ('samsung', 'Samsung', 'Güney Kore', 'https://www.samsung.com/tr/', true, 'Samsung Galaxy Ekosistemi', 'SM', 2),
  ('xiaomi', 'Xiaomi', 'Çin', 'https://www.mi.com/tr/', true, 'Xiaomi HyperOS', 'MI', 3),
  ('redmi', 'Redmi', 'Çin', 'https://www.mi.com/tr/', true, 'Xiaomi HyperOS', 'RM', 4),
  ('poco', 'POCO', 'Çin', 'https://www.mi.com/tr/', true, 'Xiaomi HyperOS', 'PC', 5),
  ('honor', 'Honor', 'Çin', 'https://www.honor.com/tr/', true, 'Honor MagicOS', 'HN', 6),
  ('huawei', 'Huawei', 'Çin', 'https://consumer.huawei.com/tr/', true, 'Huawei HarmonyOS', 'HW', 7),
  ('google-pixel', 'Google Pixel', 'ABD', 'https://store.google.com/', false, 'Google Pixel', 'GP', 8),
  ('oneplus', 'OnePlus', 'Çin', 'https://www.oneplus.com/', false, 'OxygenOS', '1+', 9),
  ('oppo', 'Oppo', 'Çin', 'https://www.oppo.com/tr/', true, 'ColorOS', 'OP', 10),
  ('vivo', 'Vivo', 'Çin', 'https://www.vivo.com/tr', true, 'Funtouch OS', 'VV', 11),
  ('realme', 'Realme', 'Çin', 'https://www.realme.com/tr/', true, 'realme UI', 'RL', 12),
  ('nothing', 'Nothing', 'Birleşik Krallık', 'https://nothing.tech/', true, 'Nothing OS', 'NT', 13),
  ('motorola', 'Motorola', 'ABD', 'https://www.motorola.com/', false, 'Hello UI', 'MT', 14),
  ('asus', 'Asus', 'Tayvan', 'https://www.asus.com/tr/', true, 'ROG / ZenUI', 'AS', 15),
  ('sony', 'Sony', 'Japonya', 'https://www.sony.com.tr/', false, 'Sony Xperia', 'SN', 16),
  ('nubia', 'Nubia', 'Çin', 'https://www.nubia.com/', false, 'RedMagic OS', 'NB', 17),
  ('zte', 'ZTE', 'Çin', 'https://www.ztedevices.com/', false, 'MyOS', 'ZT', 18),
  ('tecno', 'Tecno', 'Çin', 'https://www.tecno-mobile.com/tr/', true, 'HiOS', 'TC', 19),
  ('infinix', 'Infinix', 'Çin', 'https://www.infinixmobility.com/tr/', true, 'XOS', 'IX', 20),
  ('meizu', 'Meizu', 'Çin', 'https://www.meizu.com/', false, 'Flyme OS', 'MZ', 21),
  ('lenovo', 'Lenovo', 'Çin', 'https://www.lenovo.com/tr/tr/', true, 'ZUI / Legion', 'LN', 22),
  ('nokia', 'Nokia', 'Finlandiya', 'https://www.hmd.com/', true, 'HMD Android', 'NK', 23),
  ('tcl', 'TCL', 'Çin', 'https://www.tcl.com/tr/tr', true, 'TCL UI / NXTPAPER', 'TL', 24),
  ('general-mobile', 'General Mobile', 'Türkiye', 'https://www.generalmobile.com/', true, 'Android', 'GM', 25)
on conflict (slug) do nothing;

insert into public.warranty_types (code, label_tr, label_en, duration_months, description_tr) values
  ('tr_distributor', 'Türkiye Resmi Distribütör Garantili', 'Turkey Official Distributor Warranty', 24, '24 ay yetkili Türkiye distribütör garantisi.'),
  ('tr_manufacturer', 'Türkiye Üretici Garantili', 'Turkey Manufacturer Warranty', 24, '24 ay doğrudan üretici servis garantisi.'),
  ('tr_importer', 'Türkiye İthalatçı Garantili', 'Turkey Importer Warranty', 24, '24 ay ithalatçı firma teknik servis garantisi.'),
  ('refurb_12m', 'Yenileme Merkezi Garantili (12 Ay)', 'Certified Refurbisher Warranty (12m)', 12, 'Ticaret Bakanlığı lisanslı yenileme merkezi garantisi.'),
  ('abroad_intl', 'Yurt Dışı / Uluslararası Garanti', 'International Warranty', 12, 'Türkiye''de geçerliliği model koduna göre sınırlı olabilir.'),
  ('no_warranty', 'Garantisiz', 'No Warranty', 0, 'Garantisi dolmuş veya belgesiz cihaz.')
on conflict (code) do nothing;

insert into public.regulatory_constants (key, value_text, value_numeric, effective_year, source_name, source_url, notes_tr) values
  ('imei_fee_2026_try', '54.258 TL', 54258, 2026, 'Gelir İdaresi Başkanlığı & Resmî Gazete', 'https://dijital.gib.gov.tr/', '2026 yılı yolcu beraberi cep telefonu IMEI kayıt harcı.'),
  ('imei_fee_2027_ydo_projected_try', '69.358 TL (YDO %27,83 tahmini)', 69358, 2027, 'Resmî Gazete VUK Genel Tebliği 599 (24 Kasım 2026)', 'https://www.resmigazete.gov.tr/', 'Yeniden değerleme oranı %27,83 aynen uygulanırsa geçerli olacak tutardır; Cumhurbaşkanı Kararı ile değişebilir.'),
  ('trt_bandrol_eur', '20 EUR', 20, 2027, 'Resmî Gazete (30 Aralık 2026)', 'https://www.resmigazete.gov.tr/', 'Yolcu beraberi getirilen cep telefonları için TRT bandrol ücreti.'),
  ('unregistered_days_limit', '120 gün', 120, 2026, 'BTK Merkezi Cihaz Kayıt Sistemi', 'https://tuketici.btk.gov.tr/merkezi-cihaz-kayit-sistemi', 'Kayıtsız yurt dışı IMEI kullanım süresi sınırı.')
on conflict (key) do update set
  value_text = excluded.value_text,
  value_numeric = excluded.value_numeric,
  verified_at = now();
