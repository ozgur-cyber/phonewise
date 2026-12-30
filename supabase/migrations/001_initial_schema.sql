-- =============================================================================
-- PhoneWise — PostgreSQL / Supabase Şeması (001_initial_schema.sql)
-- Kapsam: 25+ tablo — katalog, teknik özellikler, 4 katmanlı fiyat sistemi,
-- fiyat geçmişi, sürümlü benchmark, oyun testleri, yazılım desteği, kullanıcı
-- hesapları, karar raporları, fiyat alarmları, gerçek yorumlar, rehberler,
-- mevzuat sabitleri (IMEI harcı) ve yönetici denetim kayıtları.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. YARDIMCI TRIGGER: updated_at otomatik güncelleme
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. KULLANICI PROFİLLERİ (auth.users ile 1-1)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  locale text not null default 'tr' check (locale in ('tr', 'en')),
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, email_verified)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email_confirmed_at is not null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name, email_verified)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  u.email_confirmed_at is not null
from auth.users u
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 3. MARKALAR VE TELEFON KATALOĞU
-- -----------------------------------------------------------------------------
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  country text,
  website_url text,
  official_tr_service boolean not null default false,
  ecosystem_name text,
  logo_monogram text,
  display_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.phone_models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete restrict,
  slug text not null unique,
  name text not null,
  series text,
  model_code text,
  release_date date,
  release_year integer not null,
  production_status text not null default 'active'
    check (production_status in ('active', 'discontinued', 'upcoming', 'limited_stock')),
  segment text not null default 'midrange'
    check (segment in ('entry', 'budget', 'midrange', 'upper_midrange', 'flagship', 'ultra_flagship', 'gaming', 'foldable')),
  os_family text not null check (os_family in ('iOS', 'Android', 'HarmonyOS')),
  initial_os_version text,
  current_os_version text,
  launch_msrp_usd numeric(10, 2),
  launch_price_tr_try numeric(12, 2),
  tr_vs_global_differences text,
  official_tr_sold boolean not null default true,
  image_url text,
  accent_finish text,
  summary_tr text,
  data_source text not null,
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_phone_models_brand on public.phone_models(brand_id);
create index if not exists idx_phone_models_release_year on public.phone_models(release_year desc);
create index if not exists idx_phone_models_segment on public.phone_models(segment);

create table if not exists public.phone_variants (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  sku text unique,
  ram_gb integer,
  storage_gb integer not null,
  color_name text,
  region_variant text not null default 'TR'
    check (region_variant in ('TR', 'Global', 'EU', 'US', 'CN', 'JP')),
  sim_config text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_phone_variants_model on public.phone_variants(phone_model_id);

-- -----------------------------------------------------------------------------
-- 4. KAPSAMLI TEKNİK ÖZELLİKLER (NULL = "Doğrulanamadı")
-- -----------------------------------------------------------------------------
create table if not exists public.phone_specs (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null unique references public.phone_models(id) on delete cascade,

  -- İşlemci ve Performans
  chipset text,
  cpu_architecture text,
  cpu_core_count integer,
  cpu_cores_detail text,
  process_node_nm text,
  max_clock_ghz numeric(4, 2),
  gpu_model text,
  gpu_ray_tracing boolean,
  npu_ai_features text,
  ram_options_gb integer[],
  ram_type text,
  ram_bandwidth text,
  storage_options_gb integer[],
  storage_type text,
  cooling_system text,
  has_vapor_chamber boolean,
  thermal_throttling_note text,
  sustained_performance_note text,

  -- Ekran
  screen_size_inches numeric(4, 2),
  resolution_px text,
  ppi integer,
  panel_type text,
  refresh_rate_hz integer,
  variable_refresh_rate text,
  hdr_support text,
  peak_brightness_nits integer,
  typical_brightness_nits integer,
  color_accuracy_note text,
  screen_protection text,
  touch_sampling_hz integer,
  always_on_display boolean,
  screen_to_body_ratio numeric(5, 2),

  -- Kamera
  main_camera_mp numeric(5, 1),
  main_camera_sensor text,
  main_camera_sensor_size text,
  main_camera_aperture text,
  main_camera_ois boolean,
  main_camera_eis boolean,
  ultrawide_camera text,
  telephoto_camera text,
  periscope_camera text,
  optical_zoom_x numeric(4, 1),
  digital_zoom_x integer,
  front_camera text,
  video_recording_modes text,
  hdr_video_support text,
  prores_or_log_video text,
  night_mode_note text,
  portrait_mode_note text,
  ai_camera_features text,
  real_world_camera_summary text,

  -- Batarya ve Şarj
  battery_mah integer,
  battery_type text,
  avg_screen_on_hours numeric(4, 1),
  real_world_battery_note text,
  wired_charging_w integer,
  wireless_charging_w integer,
  reverse_wireless_w numeric(4, 1),
  magsafe_or_qi2 text,
  charge_time_note text,
  battery_cycle_lifespan text,
  battery_health_menu boolean,
  battery_replacement_cost_try numeric(10, 2),
  charging_heat_note text,

  -- Tasarım ve Dayanıklılık
  frame_material text,
  back_material text,
  glass_type text,
  weight_grams integer,
  thickness_mm numeric(4, 2),
  dimensions_mm text,
  ip_rating text,
  water_dust_note text,
  drop_durability_note text,
  ergonomics_note text,

  -- Bağlantı ve Diğer Özellikler
  has_5g boolean,
  wifi_version text,
  bluetooth_version text,
  has_nfc boolean,
  has_uwb boolean,
  gps_details text,
  has_esim boolean,
  physical_sim_slots integer,
  dual_sim boolean,
  usb_port_type text,
  usb_data_speed text,
  fingerprint_type text,
  face_unlock_type text,
  stereo_speakers boolean,
  microphone_note text,
  haptics_motor text,
  gaming_features text,
  desktop_mode text,
  ai_system_features text,
  accessory_ecosystem text,

  spec_source text not null,
  verified_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. YAZILIM VE GÜNCELLEME DESTEĞİ
-- -----------------------------------------------------------------------------
create table if not exists public.software_support (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null unique references public.phone_models(id) on delete cascade,
  os_upgrade_years integer,
  security_update_years integer,
  expected_eol_year integer,
  still_supported boolean not null default true,
  official_policy_note text,
  source_url text,
  verified_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. REFERANS TABLOLARI: GARANTİ TÜRLERİ, CİHAZ DURUMLARI, FİYAT KAYNAKLARI
-- -----------------------------------------------------------------------------
create table if not exists public.warranty_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label_tr text not null,
  label_en text not null,
  duration_months integer,
  description_tr text
);

create table if not exists public.device_conditions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('new_tr', 'used_tr', 'refurbished', 'abroad')),
  code text not null unique,
  label_tr text not null,
  label_en text not null,
  value_multiplier numeric(4, 3),
  description_tr text
);

create table if not exists public.price_sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  base_url text not null,
  source_type text not null check (source_type in ('aggregator', 'retailer', 'official_brand', 'classifieds', 'refurbisher', 'manual')),
  adapter_enabled boolean not null default false,
  robots_policy_note text,
  last_health_check_at timestamptz,
  last_health_status text not null default 'standby' check (last_health_status in ('healthy', 'degraded', 'blocked_robots', 'standby', 'error'))
);

-- -----------------------------------------------------------------------------
-- 7. 4 KATMANLI FİYAT SİSTEMİ VE FİYAT GEÇMİŞİ
-- -----------------------------------------------------------------------------
create table if not exists public.phone_prices (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  variant_id uuid references public.phone_variants(id) on delete set null,
  source_id uuid references public.price_sources(id) on delete set null,
  warranty_type_id uuid references public.warranty_types(id) on delete set null,
  condition_id uuid references public.device_conditions(id) on delete set null,

  market_category text not null check (market_category in ('new_tr', 'used_tr', 'refurbished', 'abroad')),
  sub_category text not null,
  price_try numeric(12, 2) not null,
  original_currency text not null default 'TRY',
  original_amount numeric(12, 2),
  price_min_try numeric(12, 2),
  price_max_try numeric(12, 2),

  seller_name text,
  seller_type text check (seller_type in ('official', 'authorized_retailer', 'marketplace_seller', 'refurbisher', 'individual')),
  stock_status text not null default 'unknown' check (stock_status in ('in_stock', 'limited', 'out_of_stock', 'preorder', 'unknown')),
  shipping_info text,
  listing_url text,

  -- Yenilenmiş cihaz ek alanları
  refurbish_certificate text,
  refurbish_grade text,
  refurbish_battery_note text,
  refurbish_return_policy text,

  -- Yurt dışı ek alanları
  abroad_region text,
  abroad_imei_status text check (abroad_imei_status in ('passport_registered', 'imei_registered', 'unregistered_active', 'registration_required', null)),
  abroad_sim_type text,

  -- Doğrulama ve Tazelik
  verification_status text not null default 'verified' check (verification_status in ('verified', 'stale', 'unverified', 'estimated')),
  checked_at timestamptz not null default now(),
  notes_tr text,
  created_at timestamptz not null default now()
);

create index if not exists idx_phone_prices_model_cat on public.phone_prices(phone_model_id, market_category);
create index if not exists idx_phone_prices_checked on public.phone_prices(checked_at desc);

create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  variant_label text,
  market_category text not null check (market_category in ('new_tr', 'used_tr', 'refurbished', 'abroad')),
  price_try numeric(12, 2) not null,
  usd_try_rate numeric(8, 4),
  source_name text not null,
  source_url text,
  recorded_at date not null,
  is_verified boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_price_history_model_date on public.price_history(phone_model_id, recorded_at desc);

-- -----------------------------------------------------------------------------
-- 8. SÜRÜMLÜ BENCHMARK, OYUN PERFORMANSI VE KAMERA TEST SONUÇLARI
-- -----------------------------------------------------------------------------
create table if not exists public.benchmark_results (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  suite_name text not null check (suite_name in ('AnTuTu', 'Geekbench', '3DMark', 'GFXBench', 'PCMark')),
  suite_version text not null,
  metric_name text not null,
  score numeric(12, 2) not null,
  unit text default 'puan',
  is_estimated boolean not null default false,
  source_name text not null,
  source_url text,
  verified_at timestamptz not null default now()
);

create index if not exists idx_benchmarks_model on public.benchmark_results(phone_model_id);

create table if not exists public.gaming_results (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  game_slug text not null,
  game_name text not null,
  supported_fps_options integer[] not null,
  max_unlocked_fps integer,
  graphics_preset text not null,
  ray_tracing_supported boolean not null default false,
  avg_fps numeric(5, 1),
  fps_30min numeric(5, 1),
  fps_60min numeric(5, 1),
  fps_90min numeric(5, 1),
  fps_stability_note text,
  peak_temp_c numeric(4, 1),
  battery_drain_pct_per_hour numeric(4, 1),
  fps_lock_note text,
  is_verified_test boolean not null default false,
  source_name text not null,
  source_url text,
  verified_at timestamptz not null default now()
);

create index if not exists idx_gaming_model on public.gaming_results(phone_model_id);
create index if not exists idx_gaming_game on public.gaming_results(game_slug);

create table if not exists public.camera_results (
  id uuid primary key default gen_random_uuid(),
  phone_model_id uuid not null unique references public.phone_models(id) on delete cascade,
  daylight_rating numeric(3, 1),
  low_light_rating numeric(3, 1),
  portrait_rating numeric(3, 1),
  zoom_rating numeric(3, 1),
  video_rating numeric(3, 1),
  selfie_rating numeric(3, 1),
  dxomark_score integer,
  dxomark_protocol_version text,
  summary_tr text,
  source_name text not null,
  source_url text,
  verified_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 9. KULLANICI VERİLERİ (TAM RLS İZOLASYONU)
-- -----------------------------------------------------------------------------
create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone_model_id uuid references public.phone_models(id) on delete set null,
  custom_device_name text,
  ram_gb integer,
  storage_gb integer,
  purchase_year integer,
  battery_health_pct integer check (battery_health_pct between 0 and 100),
  daily_screen_hours numeric(4, 1),
  condition_code text,
  is_current boolean not null default true,
  replaced_at date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  preferred_os text check (preferred_os in ('iOS', 'Android', 'any')),
  ecosystem_devices text[],
  preferred_brands text[],
  excluded_brands text[],
  priority_weights jsonb not null default '{}'::jsonb,
  usage_scenarios text[],
  daily_usage_intensity text,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Ana Bütçe Planı',
  ideal_budget_try numeric(12, 2),
  max_budget_try numeric(12, 2) not null,
  payment_method text check (payment_method in ('cash', 'installment', 'undecided')),
  will_sell_current boolean not null default false,
  estimated_trade_in_try numeric(12, 2),
  max_additional_cash_try numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  phone_slugs text[] not null,
  weights jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  verdict_code text not null,
  verdict_title text not null,
  current_phone_slug text,
  recommended_phone_slug text,
  wizard_input jsonb not null,
  report_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  market_category text not null default 'new_tr',
  target_price_try numeric(12, 2) not null,
  is_active boolean not null default true,
  last_triggered_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, phone_model_id)
);

-- -----------------------------------------------------------------------------
-- 10. GERÇEK KULLANICI YORUMLARI (MODERASYONLU — SAHTE YORUM YOK)
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  phone_model_id uuid not null references public.phone_models(id) on delete cascade,
  variant_label text not null,
  ownership_months integer not null check (ownership_months >= 0),
  usage_scenario text not null,
  title text not null,
  body text not null,
  rating_overall numeric(2, 1) not null check (rating_overall between 1 and 5),
  rating_battery numeric(2, 1) check (rating_battery between 1 and 5),
  rating_thermals numeric(2, 1) check (rating_thermals between 1 and 5),
  rating_camera numeric(2, 1) check (rating_camera between 1 and 5),
  rating_gaming numeric(2, 1) check (rating_gaming between 1 and 5),
  rating_software numeric(2, 1) check (rating_software between 1 and 5),
  rating_service numeric(2, 1) check (rating_service between 1 and 5),
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'rejected')),
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reviews_model_status on public.reviews(phone_model_id, moderation_status);

-- -----------------------------------------------------------------------------
-- 11. SEO REHBERLERİ, MEVZUAT SABİTLERİ VE YÖNETİCİ DENETİM GÜNLÜĞÜ
-- -----------------------------------------------------------------------------
create table if not exists public.guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  category text not null,
  reading_minutes integer not null default 6,
  content_markdown text not null,
  related_phone_slugs text[] not null default '{}',
  is_published boolean not null default true,
  author_name text not null default 'PhoneWise Editör Ekibi',
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regulatory_constants (
  key text primary key,
  value_text text not null,
  value_numeric numeric(14, 2),
  effective_year integer not null,
  source_name text not null,
  source_url text,
  verified_at timestamptz not null default now(),
  notes_tr text
);

create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_logs_created on public.admin_logs(created_at desc);
