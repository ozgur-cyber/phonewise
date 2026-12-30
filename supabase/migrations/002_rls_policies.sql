-- =============================================================================
-- PhoneWise — Row Level Security (RLS) Politikaları (002_rls_policies.sql)
-- Kullanıcı verilerinin tam izolasyonu ve güvenli yönetici yetki denetimi.
-- =============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'moderator')
  );
$$;

-- RLS'i tüm tablolarda etkinleştir
alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.phone_models enable row level security;
alter table public.phone_variants enable row level security;
alter table public.phone_specs enable row level security;
alter table public.software_support enable row level security;
alter table public.warranty_types enable row level security;
alter table public.device_conditions enable row level security;
alter table public.price_sources enable row level security;
alter table public.phone_prices enable row level security;
alter table public.price_history enable row level security;
alter table public.benchmark_results enable row level security;
alter table public.gaming_results enable row level security;
alter table public.camera_results enable row level security;
alter table public.user_devices enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_budgets enable row level security;
alter table public.saved_comparisons enable row level security;
alter table public.saved_recommendations enable row level security;
alter table public.price_alerts enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.guides enable row level security;
alter table public.regulatory_constants enable row level security;
alter table public.admin_logs enable row level security;

-- -----------------------------------------------------------------------------
-- KATALOG VE KAMUYA AÇIK VERİLER: Herkes okuyabilir, yalnızca admin yazar
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'brands', 'phone_models', 'phone_variants', 'phone_specs',
    'software_support', 'warranty_types', 'device_conditions',
    'price_sources', 'phone_prices', 'price_history',
    'benchmark_results', 'gaming_results', 'camera_results',
    'regulatory_constants'
  ] loop
    execute format('drop policy if exists "public_read_%1$s" on public.%1$s', tbl);
    execute format('create policy "public_read_%1$s" on public.%1$s for select using (true)', tbl);
    execute format('drop policy if exists "admin_write_%1$s" on public.%1$s', tbl);
    execute format('create policy "admin_write_%1$s" on public.%1$s for all using (public.is_admin()) with check (public.is_admin())', tbl);
  end loop;
end $$;

-- Rehberler: yalnızca yayınlanmış rehberler kamuya açık
drop policy if exists "public_read_published_guides" on public.guides;
create policy "public_read_published_guides" on public.guides
  for select using (is_published = true or public.is_admin());
drop policy if exists "admin_write_guides" on public.guides;
create policy "admin_write_guides" on public.guides
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- PROFİLLER: Kullanıcı kendi profilini görür/günceller, rolünü değiştiremez
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- KULLANICIYA ÖZEL TABLOLAR: Katı sahip izolasyonu (auth.uid() = user_id)
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_devices', 'user_preferences', 'user_budgets',
    'saved_comparisons', 'saved_recommendations', 'price_alerts', 'favorites'
  ] loop
    execute format('drop policy if exists "owner_all_%1$s" on public.%1$s', tbl);
    execute format('create policy "owner_all_%1$s" on public.%1$s for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- YORUMLAR: Onaylı yorumlar kamuya açık, kullanıcı kendi yorumunu ekler/siler,
-- moderasyon durumunu yalnızca admin değiştirebilir
-- -----------------------------------------------------------------------------
drop policy if exists "reviews_public_approved" on public.reviews;
create policy "reviews_public_approved" on public.reviews
  for select using (moderation_status = 'approved' or auth.uid() = user_id or public.is_admin());

drop policy if exists "reviews_user_insert" on public.reviews;
create policy "reviews_user_insert" on public.reviews
  for insert with check (auth.uid() = user_id and moderation_status = 'pending');

drop policy if exists "reviews_user_delete_own" on public.reviews;
create policy "reviews_user_delete_own" on public.reviews
  for delete using (auth.uid() = user_id or public.is_admin());

drop policy if exists "reviews_admin_moderate" on public.reviews;
create policy "reviews_admin_moderate" on public.reviews
  for update using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- YÖNETİCİ GÜNLÜĞÜ: Yalnızca admin okuyabilir ve ekleyebilir (silme kapalı)
-- -----------------------------------------------------------------------------
drop policy if exists "admin_logs_select_admin" on public.admin_logs;
create policy "admin_logs_select_admin" on public.admin_logs
  for select using (public.is_admin());

drop policy if exists "admin_logs_insert_admin" on public.admin_logs;
create policy "admin_logs_insert_admin" on public.admin_logs
  for insert with check (public.is_admin());
