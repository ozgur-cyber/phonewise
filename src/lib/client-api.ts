"use client";

import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { BRANDS_SEED, GUIDES_SEED, PRICE_SOURCES, REGULATORY_CONSTANTS, VERIFIED_PHONES_SEED } from "@/lib/data";
import { generateDecisionReport } from "@/lib/engines/decision-engine";
import { runDeterministicDataLookup } from "@/lib/engines/advisor-engine";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";
import type { AdapterHealthResult } from "@/lib/pricing/adapters";
import type {
  Brand,
  DecisionReport,
  DecisionWizardInput,
  GuideArticle,
  PhoneFullRecord,
  UserProfile,
  UserReview,
} from "@/types/phone";

export function isStaticMode(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
}

export function getClientBackendMode(): "supabase" | "local_sqlite" | "static_unconfigured" {
  if (isSupabaseConfigured()) return "supabase";
  if (isStaticMode()) return "static_unconfigured";
  return "local_sqlite";
}

// -----------------------------------------------------------------------------
// AUTH
// -----------------------------------------------------------------------------
export async function clientGetSession(): Promise<{
  user: UserProfile | null;
  backendMode: "supabase" | "local_sqlite" | "static_unconfigured";
}> {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const { data } = await sb.auth.getUser();
    if (!data.user) return { user: null, backendMode: "supabase" };
    const { data: profile } = await sb
      .from("profiles")
      .select("id, email, full_name, role, locale, email_verified, created_at")
      .eq("id", data.user.id)
      .maybeSingle();

    return {
      backendMode: "supabase",
      user: {
        id: data.user.id,
        email: profile?.email || data.user.email || "",
        full_name:
          profile?.full_name ||
          (data.user.user_metadata?.full_name as string) ||
          data.user.email?.split("@")[0] ||
          "Kullanıcı",
        role: (profile?.role as UserProfile["role"]) || "user",
        locale: (profile?.locale === "en" ? "en" : "tr"),
        email_verified: Boolean(profile?.email_verified || data.user.email_confirmed_at),
        created_at: profile?.created_at || data.user.created_at,
      },
    };
  }

  if (mode === "static_unconfigured") {
    return { user: null, backendMode: "static_unconfigured" };
  }

  const res = await fetch("/api/auth/me", { cache: "no-store" });
  if (!res.ok) return { user: null, backendMode: "local_sqlite" };
  const d = await res.json();
  return { user: d.user ?? null, backendMode: d.backend_mode || "local_sqlite" };
}

export async function clientLogin(email: string, password: string): Promise<{ ok: boolean; user?: UserProfile; error?: string }> {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: "E-posta veya şifre hatalı." };
    const sess = await clientGetSession();
    return { ok: true, user: sess.user ?? undefined };
  }
  if (mode === "static_unconfigured") {
    return {
      ok: false,
      error: "GitHub Pages statik sürümünde hesap girişi için Supabase veritabanı bağlantısı henüz yapılandırılmamıştır.",
    };
  }
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const d = await res.json();
  if (!res.ok) return { ok: false, error: d.error || "Giriş başarısız." };
  return { ok: true, user: d.user };
}

export async function clientRegister(fullName: string, email: string, password: string): Promise<{
  ok: boolean;
  mode?: string;
  verificationNotice?: string;
  error?: string;
}> {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const { error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      mode: "supabase",
      verificationNotice: "Supabase hesabınız oluşturuldu! E-posta doğrulama bağlantısını kontrol edin (veya doğrulama kapalıysa hemen giriş yapın).",
    };
  }
  if (mode === "static_unconfigured") {
    return {
      ok: false,
      error: "GitHub Pages statik sürümünde kayıt olabilmek için Supabase projesi bağlanmalıdır.",
    };
  }
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name: fullName, email, password }),
  });
  const d = await res.json();
  if (!res.ok) return { ok: false, error: d.error || "Kayıt başarısız." };
  return { ok: true, mode: d.mode, verificationNotice: d.verificationNotice };
}

export async function clientLogout() {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    await sb.auth.signOut();
    return;
  }
  if (mode === "local_sqlite") {
    await fetch("/api/auth/logout", { method: "POST" });
  }
}

export async function clientResetPassword(email: string, newPassword?: string): Promise<{ message: string }> {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const { error } = await sb.auth.resetPasswordForEmail(email.trim());
    if (error) return { message: error.message };
    return { message: "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi." };
  }
  if (mode === "static_unconfigured") {
    return { message: "Supabase bağlantısı yapılandırılmadığı için şifre sıfırlanamıyor." };
  }
  const res = await fetch("/api/auth/verify-local", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "request_password_reset", email, new_password: newPassword }),
  });
  const d = await res.json();
  return { message: d.message || d.error || "Tamamlandı." };
}

// -----------------------------------------------------------------------------
// ACCOUNT DATA (FAVORITES, ALERTS, DEVICES, BUDGETS, COMPARISONS, REPORTS)
// -----------------------------------------------------------------------------
export async function clientGetAccountBundle(userId: string) {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const [favs, alerts, devices, budgets, comparisons, recs, reviews, models] = await Promise.all([
      sb.from("favorites").select("phone_model_id, created_at").eq("user_id", userId),
      sb.from("price_alerts").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("user_devices").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("user_budgets").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("saved_comparisons").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("saved_recommendations").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("reviews").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      sb.from("phone_models").select("id, slug"),
    ]);

    const idToSlug = new Map<string, string>();
    for (const m of models.data ?? []) idToSlug.set(m.id, m.slug);

    return {
      favorites: (favs.data ?? []).map((f) => ({
        phone_slug: idToSlug.get(f.phone_model_id) || f.phone_model_id,
        created_at: f.created_at,
      })),
      alerts: (alerts.data ?? []).map((a) => ({
        id: a.id,
        phone_slug: idToSlug.get(a.phone_model_id) || a.phone_model_id,
        market_category: a.market_category,
        target_price_try: Number(a.target_price_try),
        created_at: a.created_at,
      })),
      devices: (devices.data ?? []).map((d) => ({
        id: d.id,
        phone_slug: d.phone_model_id ? idToSlug.get(d.phone_model_id) || null : null,
        custom_device_name: d.custom_device_name,
        storage_gb: d.storage_gb,
        battery_health_pct: d.battery_health_pct,
        purchase_year: d.purchase_year,
        is_current: Boolean(d.is_current),
      })),
      budgets: (budgets.data ?? []).map((b) => ({
        id: b.id,
        title: b.title,
        ideal_budget_try: b.ideal_budget_try ? Number(b.ideal_budget_try) : null,
        max_budget_try: Number(b.max_budget_try),
        payment_method: b.payment_method,
      })),
      comparisons: (comparisons.data ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        phone_slugs: c.phone_slugs || [],
        created_at: c.created_at,
      })),
      recommendations: (recs.data ?? []).map((r) => ({
        id: r.id,
        verdict_title: r.verdict_title,
        current_phone_slug: r.current_phone_slug,
        recommended_phone_slug: r.recommended_phone_slug,
        created_at: r.created_at,
      })),
      reviews: reviews.data ?? [],
    };
  }

  if (mode === "static_unconfigured") return null;

  const res = await fetch("/api/account", { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

async function resolveSupabasePhoneId(slug: string): Promise<string | null> {
  const sb = createSupabaseBrowserClient();
  if (!sb) return null;
  const { data } = await sb.from("phone_models").select("id").eq("slug", slug).maybeSingle();
  return data?.id ?? null;
}

export async function clientAccountMutation(
  userId: string | null,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; favorited?: boolean; error?: string }> {
  const mode = getClientBackendMode();
  if (mode === "static_unconfigured") {
    return { ok: false, error: "Bu özellik için Supabase bağlantısı gereklidir." };
  }
  if (!userId) {
    return { ok: false, error: "Bu işlem için giriş yapmalısınız." };
  }

  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const action = String(payload.action);

    if (action === "toggle_favorite") {
      const pid = await resolveSupabasePhoneId(String(payload.phone_slug));
      if (!pid) return { ok: false, error: "Model Supabase veritabanında bulunamadı." };
      const { data: exists } = await sb
        .from("favorites")
        .select("id")
        .eq("user_id", userId)
        .eq("phone_model_id", pid)
        .maybeSingle();
      if (exists) {
        await sb.from("favorites").delete().eq("id", exists.id);
        return { ok: true, favorited: false };
      }
      const { error } = await sb.from("favorites").insert({ user_id: userId, phone_model_id: pid });
      if (error) return { ok: false, error: error.message };
      return { ok: true, favorited: true };
    }

    if (action === "add_alert") {
      const pid = await resolveSupabasePhoneId(String(payload.phone_slug));
      if (!pid) return { ok: false, error: "Model bulunamadı." };
      const { error } = await sb.from("price_alerts").insert({
        user_id: userId,
        phone_model_id: pid,
        market_category: String(payload.market_category || "new_tr"),
        target_price_try: Number(payload.target_price_try),
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    }

    if (action === "delete_alert") {
      const { error } = await sb.from("price_alerts").delete().eq("id", String(payload.alert_id)).eq("user_id", userId);
      return error ? { ok: false, error: error.message } : { ok: true };
    }

    if (action === "save_device") {
      const pid = payload.phone_slug ? await resolveSupabasePhoneId(String(payload.phone_slug)) : null;
      await sb.from("user_devices").update({ is_current: false }).eq("user_id", userId);
      const { error } = await sb.from("user_devices").insert({
        user_id: userId,
        phone_model_id: pid,
        custom_device_name: payload.custom_device_name ? String(payload.custom_device_name) : null,
        ram_gb: payload.ram_gb ? Number(payload.ram_gb) : null,
        storage_gb: payload.storage_gb ? Number(payload.storage_gb) : null,
        purchase_year: payload.purchase_year ? Number(payload.purchase_year) : null,
        battery_health_pct: payload.battery_health_pct ? Number(payload.battery_health_pct) : null,
        is_current: true,
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    }

    if (action === "save_budget") {
      const { error } = await sb.from("user_budgets").insert({
        user_id: userId,
        title: String(payload.title || "Bütçe Planım"),
        ideal_budget_try: payload.ideal_budget_try ? Number(payload.ideal_budget_try) : null,
        max_budget_try: Number(payload.max_budget_try),
        payment_method: String(payload.payment_method || "undecided"),
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    }

    if (action === "save_comparison") {
      const { error } = await sb.from("saved_comparisons").insert({
        user_id: userId,
        title: String(payload.title || "Karşılaştırma"),
        phone_slugs: payload.phone_slugs as string[],
        weights: payload.weights || {},
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    }

    return { ok: false, error: "Bilinmeyen işlem." };
  }

  const res = await fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, favorited: d.favorited } : { ok: false, error: d.error || "İşlem başarısız." };
}

// -----------------------------------------------------------------------------
// DECISION ENGINE (WORKS LOCALLY, ON GITHUB PAGES, AND WITH SUPABASE!)
// -----------------------------------------------------------------------------
export async function clientRunDecision(
  input: DecisionWizardInput,
  phones: PhoneFullRecord[],
  user: UserProfile | null,
  saveToAccount: boolean
): Promise<{ report: DecisionReport; saved: boolean; error?: string }> {
  const mode = getClientBackendMode();
  if (mode === "local_sqlite") {
    const res = await fetch("/api/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, save_to_account: saveToAccount }),
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Rapor oluşturulamadı.");
    return { report: d.report, saved: Boolean(d.saved_id) };
  }

  // Pure deterministic decision engine runs natively on static GitHub Pages!
  const report = generateDecisionReport(input, phones);
  let saved = false;
  if (mode === "supabase" && user && saveToAccount) {
    const sb = createSupabaseBrowserClient()!;
    const { error } = await sb.from("saved_recommendations").insert({
      user_id: user.id,
      verdict_code: report.verdict_code,
      verdict_title: report.verdict_title,
      current_phone_slug: input.current_phone_slug,
      recommended_phone_slug: report.top_recommendations[0]?.phone.slug ?? null,
      wizard_input: input,
      report_snapshot: report,
    });
    saved = !error;
  }
  return { report, saved };
}

// -----------------------------------------------------------------------------
// REVIEWS (REAL SUPABASE OR LOCAL SQLITE — ZERO FAKE REVIEWS)
// -----------------------------------------------------------------------------
export async function clientListReviews(phoneSlug: string): Promise<UserReview[]> {
  const mode = getClientBackendMode();
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const pid = await resolveSupabasePhoneId(phoneSlug);
    if (!pid) return [];
    const { data } = await sb
      .from("reviews")
      .select("*, profiles(full_name)")
      .eq("phone_model_id", pid)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      author_name: (r.profiles as { full_name?: string } | null)?.full_name || "Kullanıcı",
      phone_model_id: String(r.phone_model_id),
      phone_slug: phoneSlug,
      variant_label: String(r.variant_label),
      ownership_months: Number(r.ownership_months),
      usage_scenario: String(r.usage_scenario),
      title: String(r.title),
      body: String(r.body),
      rating_overall: Number(r.rating_overall),
      rating_battery: r.rating_battery !== null ? Number(r.rating_battery) : null,
      rating_thermals: r.rating_thermals !== null ? Number(r.rating_thermals) : null,
      rating_camera: r.rating_camera !== null ? Number(r.rating_camera) : null,
      rating_gaming: r.rating_gaming !== null ? Number(r.rating_gaming) : null,
      rating_software: r.rating_software !== null ? Number(r.rating_software) : null,
      rating_service: r.rating_service !== null ? Number(r.rating_service) : null,
      moderation_status: String(r.moderation_status) as UserReview["moderation_status"],
      moderation_note: r.moderation_note ? String(r.moderation_note) : null,
      created_at: String(r.created_at),
    }));
  }
  if (mode === "static_unconfigured") return [];
  const res = await fetch(`/api/phones/${phoneSlug}`, { cache: "no-store" });
  if (!res.ok) return [];
  const d = await res.json();
  return d.reviews ?? [];
}

export async function clientSubmitReview(
  user: UserProfile | null,
  input: {
    phone_slug: string;
    variant_label: string;
    ownership_months: number;
    usage_scenario: string;
    title: string;
    body: string;
    rating_overall: number;
    rating_battery: number;
    rating_thermals: number;
    rating_camera: number;
    rating_gaming: number;
  }
): Promise<{ ok: boolean; review?: UserReview; message?: string; error?: string }> {
  const mode = getClientBackendMode();
  if (!user) return { ok: false, error: "Yorum göndermek için giriş yapmalısınız." };
  if (mode === "static_unconfigured") {
    return { ok: false, error: "Gerçek kullanıcı yorumları için Supabase veritabanı bağlantısı gereklidir." };
  }
  if (mode === "supabase") {
    const sb = createSupabaseBrowserClient()!;
    const pid = await resolveSupabasePhoneId(input.phone_slug);
    if (!pid) return { ok: false, error: "Model Supabase veritabanında bulunamadı." };
    const { data, error } = await sb
      .from("reviews")
      .insert({
        user_id: user.id,
        phone_model_id: pid,
        variant_label: input.variant_label,
        ownership_months: input.ownership_months,
        usage_scenario: input.usage_scenario,
        title: input.title,
        body: input.body,
        rating_overall: input.rating_overall,
        rating_battery: input.rating_battery,
        rating_thermals: input.rating_thermals,
        rating_camera: input.rating_camera,
        rating_gaming: input.rating_gaming,
        moderation_status: "pending",
      })
      .select()
      .single();
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      message: "Yorumunuz Supabase veritabanına kaydedildi. Moderasyon onayından sonra yayınlanacaktır.",
      review: {
        ...data,
        author_name: user.full_name,
        phone_slug: input.phone_slug,
      },
    };
  }
  const res = await fetch("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const d = await res.json();
  return res.ok ? { ok: true, review: d.review, message: d.message } : { ok: false, error: d.error };
}

// -----------------------------------------------------------------------------
// ADVISOR (SERVER PROXY LOCALLY, HONEST RULE-BASED DATA ENGINE ON STATIC PAGES)
// -----------------------------------------------------------------------------
export async function clientGetAdvisorStatus(): Promise<{
  ai_configured: boolean;
  provider: string;
  model: string | null;
}> {
  if (isStaticMode()) {
    return { ai_configured: false, provider: "none", model: null };
  }
  try {
    const res = await fetch("/api/advisor/chat", { cache: "no-store" });
    if (res.ok) return res.json();
  } catch {
    // ignore
  }
  return { ai_configured: false, provider: "none", model: null };
}

export async function clientAskAdvisor(
  message: string,
  allowRuleBasedFallback: boolean
): Promise<{
  ok: boolean;
  mode?: "ai_llm" | "rule_based_not_ai";
  answer?: string;
  notice?: string;
  referenced_slugs?: string[];
  error?: string;
}> {
  if (!isStaticMode()) {
    const res = await fetch("/api/advisor/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, allow_rule_based_fallback: allowRuleBasedFallback }),
    });
    const d = await res.json();
    return res.ok ? { ok: true, ...d } : { ok: false, error: d.error };
  }

  if (!allowRuleBasedFallback) {
    return {
      ok: false,
      error:
        "GitHub Pages statik yayında gizli AI API anahtarı tarayıcıya yerleştirilmez; sahte yapay zekâ yanıtı üretilmiyor.",
    };
  }
  const det = runDeterministicDataLookup(message, VERIFIED_PHONES_SEED, REGULATORY_CONSTANTS);
  return {
    ok: true,
    mode: "rule_based_not_ai",
    answer: det.answer,
    referenced_slugs: det.referenced_slugs,
    notice:
      "Statik GitHub Pages ortamında gizli LLM API anahtarı kullanılmaz; bu yanıt YAPAY ZEKÂ DEĞİLDİR, doğrulanmış PhoneWise veritabanı üzerindeki kural motorundan üretilmiştir.",
  };
}

export function getClientSeedCatalog() {
  return {
    brands: BRANDS_SEED,
    phones: VERIFIED_PHONES_SEED,
    guides: GUIDES_SEED,
    regulatory: REGULATORY_CONSTANTS,
  };
}

// -----------------------------------------------------------------------------
// ADMIN PANEL (REAL SUPABASE RLS OR LOCAL SQLITE — HONEST NOTICE IF UNCONFIGURED)
// -----------------------------------------------------------------------------
export interface AdminDashboardData {
  stats: {
    total_brands: number;
    total_phones: number;
    priced_phones: number;
    pending_reviews: number;
    published_guides: number;
  };
  brands: Brand[];
  phones: PhoneFullRecord[];
  reviews: UserReview[];
  guides: GuideArticle[];
  adapters: AdapterHealthResult[];
  data_audit: Array<{
    slug: string;
    name: string;
    brand_name: string;
    release_year: number;
    missing_count: number;
    missing_fields: string[];
  }>;
  logs: Array<{
    id: string;
    admin_email: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    reason: string | null;
    created_at: string;
  }>;
}

const DISALLOWED_TOS_CODES = new Set(["sahibinden", "letgo", "dolap"]);

function buildBrowserSafeAdapterStatuses(): AdapterHealthResult[] {
  const checkedAt = new Date().toISOString();
  return PRICE_SOURCES.map((src) => ({
    code: src.code,
    name: src.name,
    base_url: src.base_url,
    source_type: src.source_type,
    status:
      src.source_type === "manual"
        ? "healthy"
        : DISALLOWED_TOS_CODES.has(src.code)
        ? "blocked_robots"
        : "standby",
    robots_checked: DISALLOWED_TOS_CODES.has(src.code),
    robots_allows_crawl:
      src.source_type === "manual" ? true : DISALLOWED_TOS_CODES.has(src.code) ? false : null,
    policy_note: src.robots_policy_note,
    checked_at: checkedAt,
    latency_ms: null,
    error_message: DISALLOWED_TOS_CODES.has(src.code)
      ? "Kullanım şartları ve robots.txt koruması nedeniyle otomatik scraping kapalı; yalnızca manuel doğrulama kabul edilir."
      : src.source_type === "manual"
      ? null
      : "Tarayıcı CORS politikası gereği canlı HTTP kontrolü yalnızca sunucu tarafında çalışır; doğrulanmış Supabase kayıtları kullanılır.",
  }));
}

function computeClientMissingAudit(phones: PhoneFullRecord[]) {
  return phones.map((p) => {
    const missing: string[] = [];
    if (getAnyVerifiedTrPrice(p) === null) missing.push("Doğrulanmış TR Fiyatı");
    if (!p.specs.chipset) missing.push("İşlemci");
    if (!p.specs.battery_mah) missing.push("Batarya (mAh)");
    if (!p.specs.peak_brightness_nits) missing.push("Tepe Parlaklık");
    if (!p.specs.main_camera_sensor) missing.push("Ana Kamera Sensörü");
    if (p.benchmarks.length === 0) missing.push("Benchmark Sonucu");
    if (p.gaming.length === 0) missing.push("Oyun Testi");
    return {
      slug: p.slug,
      name: p.name,
      brand_name: p.brand_name,
      release_year: p.release_year,
      missing_count: missing.length,
      missing_fields: missing,
    };
  });
}

export async function clientLoadAdminData(user: UserProfile | null): Promise<{
  ok: boolean;
  data?: AdminDashboardData;
  error?: string;
}> {
  const mode = getClientBackendMode();
  if (mode === "static_unconfigured") {
    return {
      ok: false,
      error:
        "GitHub Pages statik sürümünde Yönetici Paneli için Supabase bağlantısı (NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY) henüz yapılandırılmamıştır. Supabase bağlandığında tüm yönetim ve moderasyon işlemleri RLS politikalarıyla gerçek veritabanında çalışır.",
    };
  }

  if (mode === "supabase") {
    if (!user || (user.role !== "admin" && user.role !== "moderator")) {
      return {
        ok: false,
        error:
          "Bu alana yalnızca Supabase profiles tablosunda rolü 'admin' veya 'moderator' olan kullanıcılar erişebilir.",
      };
    }

    const sb = createSupabaseBrowserClient()!;
    const [brandsRes, modelsRes, pricesRes, benchRes, reviewsRes, guidesRes, logsRes] =
      await Promise.all([
        sb.from("brands").select("*").order("display_order", { ascending: true }),
        sb.from("phone_models").select("id, slug, name, release_year, brand_id"),
        sb.from("phone_prices").select("phone_model_id, market_category, price_try, verification_status"),
        sb.from("benchmark_results").select("phone_model_id, suite_name, suite_version, metric_name, score"),
        sb
          .from("reviews")
          .select("*, profiles(full_name), phone_models(slug)")
          .order("created_at", { ascending: false }),
        sb.from("guides").select("*").order("published_at", { ascending: false }),
        sb
          .from("admin_logs")
          .select("id, action, entity_type, entity_id, reason, created_at, profiles(email)")
          .order("created_at", { ascending: false })
          .limit(60),
      ]);

    const brands: Brand[] =
      brandsRes.data && brandsRes.data.length > 0
        ? brandsRes.data.map((b) => ({
            id: String(b.id),
            slug: String(b.slug),
            name: String(b.name),
            country: String(b.country || "Belirtilmedi"),
            website_url: String(b.website_url || "https://example.com"),
            official_tr_service: Boolean(b.official_tr_service),
            ecosystem_name: b.ecosystem_name ? String(b.ecosystem_name) : null,
            logo_monogram: String(b.logo_monogram || String(b.name).slice(0, 2).toUpperCase()),
            display_order: Number(b.display_order || 99),
          }))
        : BRANDS_SEED;

    const modelIdToSlug = new Map<string, string>();
    for (const m of modelsRes.data ?? []) modelIdToSlug.set(String(m.id), String(m.slug));

    const extraPriceSlugs = new Set<string>();
    for (const pr of pricesRes.data ?? []) {
      const sl = modelIdToSlug.get(String(pr.phone_model_id));
      if (sl && (pr.market_category === "new_tr" || pr.market_category === "used_tr")) {
        extraPriceSlugs.add(sl);
      }
    }

    const extraBenchSlugs = new Set<string>();
    for (const bm of benchRes.data ?? []) {
      const sl = modelIdToSlug.get(String(bm.phone_model_id));
      if (sl) extraBenchSlugs.add(sl);
    }

    const phones: PhoneFullRecord[] = VERIFIED_PHONES_SEED.map((p) => {
      const hasLivePrice = extraPriceSlugs.has(p.slug);
      const hasLiveBench = extraBenchSlugs.has(p.slug);
      if (!hasLivePrice && !hasLiveBench) return p;
      return {
        ...p,
        prices: hasLivePrice && p.prices.length === 0
          ? [
              {
                id: `sb-${p.slug}`,
                phone_model_id: p.id,
                variant_label: "Supabase Kaydı",
                market_category: "new_tr",
                sub_category: "tr_official_sealed",
                warranty_label: "Türkiye Garantili",
                condition_label: "Kapalı Kutu — Sıfır",
                price_try: Number(
                  (pricesRes.data ?? []).find(
                    (pr) => modelIdToSlug.get(String(pr.phone_model_id)) === p.slug
                  )?.price_try || 0
                ),
                original_currency: "TRY",
                original_amount: null,
                price_min_try: null,
                price_max_try: null,
                source_code: "supabase",
                source_name: "Supabase Veritabanı",
                seller_name: null,
                seller_type: "authorized_retailer",
                stock_status: "in_stock",
                shipping_info: null,
                listing_url: null,
                refurbish_certificate: null,
                refurbish_grade: null,
                refurbish_battery_note: null,
                refurbish_return_policy: null,
                abroad_region: null,
                abroad_imei_status: null,
                abroad_sim_type: null,
                verification_status: "verified",
                checked_at: new Date().toISOString(),
                notes_tr: null,
              },
            ]
          : p.prices,
      };
    });

    const reviews: UserReview[] = (reviewsRes.data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      author_name: (r.profiles as { full_name?: string } | null)?.full_name || "Kullanıcı",
      phone_model_id: String(r.phone_model_id),
      phone_slug: (r.phone_models as { slug?: string } | null)?.slug || String(r.phone_model_id),
      variant_label: String(r.variant_label),
      ownership_months: Number(r.ownership_months),
      usage_scenario: String(r.usage_scenario),
      title: String(r.title),
      body: String(r.body),
      rating_overall: Number(r.rating_overall),
      rating_battery: r.rating_battery !== null ? Number(r.rating_battery) : null,
      rating_thermals: r.rating_thermals !== null ? Number(r.rating_thermals) : null,
      rating_camera: r.rating_camera !== null ? Number(r.rating_camera) : null,
      rating_gaming: r.rating_gaming !== null ? Number(r.rating_gaming) : null,
      rating_software: r.rating_software !== null ? Number(r.rating_software) : null,
      rating_service: r.rating_service !== null ? Number(r.rating_service) : null,
      moderation_status: String(r.moderation_status) as UserReview["moderation_status"],
      moderation_note: r.moderation_note ? String(r.moderation_note) : null,
      created_at: String(r.created_at),
    }));

    const guides: GuideArticle[] =
      guidesRes.data && guidesRes.data.length > 0
        ? guidesRes.data.map((g) => ({
            id: String(g.id),
            slug: String(g.slug),
            title: String(g.title),
            excerpt: String(g.excerpt),
            category: String(g.category),
            reading_minutes: Number(g.reading_minutes || 6),
            content_markdown: String(g.content_markdown),
            related_phone_slugs: Array.isArray(g.related_phone_slugs) ? g.related_phone_slugs : [],
            is_published: Boolean(g.is_published),
            author_name: String(g.author_name || "PhoneWise Editör Ekibi"),
            published_at: String(g.published_at || new Date().toISOString()),
            updated_at: String(g.updated_at || g.published_at || new Date().toISOString()),
          }))
        : GUIDES_SEED;

    const logs = (logsRes.data ?? []).map((l: Record<string, unknown>) => ({
      id: String(l.id),
      admin_email: (l.profiles as { email?: string } | null)?.email || null,
      action: String(l.action),
      entity_type: String(l.entity_type),
      entity_id: l.entity_id ? String(l.entity_id) : null,
      reason: l.reason ? String(l.reason) : null,
      created_at: String(l.created_at),
    }));

    const totalPhones = Math.max(phones.length, modelsRes.data?.length ?? 0);

    return {
      ok: true,
      data: {
        stats: {
          total_brands: brands.length,
          total_phones: totalPhones,
          priced_phones: phones.filter((p) => getAnyVerifiedTrPrice(p) !== null).length,
          pending_reviews: reviews.filter((r) => r.moderation_status === "pending").length,
          published_guides: guides.filter((g) => g.is_published).length,
        },
        brands,
        phones,
        reviews,
        guides,
        adapters: buildBrowserSafeAdapterStatuses(),
        data_audit: computeClientMissingAudit(phones),
        logs,
      },
    };
  }

  const res = await fetch("/api/admin", { cache: "no-store" });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    return { ok: false, error: d.error || "Yönetici yetkisi gerekli." };
  }
  return { ok: true, data: await res.json() };
}

export async function clientAdminAction(
  user: UserProfile | null,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  const mode = getClientBackendMode();
  if (mode === "static_unconfigured") {
    return { ok: false, error: "Supabase bağlantısı olmadan yönetici işlemi yapılamaz." };
  }

  if (mode === "supabase") {
    if (!user || (user.role !== "admin" && user.role !== "moderator")) {
      return { ok: false, error: "Yönetici yetkisi gerekli." };
    }
    const sb = createSupabaseBrowserClient()!;
    const action = String(payload.action || "");

    const logAdmin = async (entityType: string, entityId: string, reason: string, afterData?: unknown) => {
      await sb.from("admin_logs").insert({
        admin_user_id: user.id,
        action,
        entity_type: entityType,
        entity_id: entityId,
        after_data: afterData ?? null,
        reason,
      });
    };

    if (action === "create_brand") {
      const name = String(payload.name || "").trim();
      const slug = String(payload.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).trim();
      if (!name || !slug) return { ok: false, error: "Marka adı gerekli." };
      const { error } = await sb.from("brands").insert({
        slug,
        name,
        country: String(payload.country || "Belirtilmedi"),
        website_url: String(payload.website_url || "https://example.com"),
        official_tr_service: Boolean(payload.official_tr_service),
        logo_monogram: name.slice(0, 2).toUpperCase(),
        display_order: 99,
      });
      if (error) return { ok: false, error: error.message };
      await logAdmin("brand", slug, "Supabase admin panelinden yeni marka eklendi", { name, slug });
      return { ok: true };
    }

    if (action === "create_phone") {
      const name = String(payload.name || "").trim();
      const brandSlug = String(payload.brand_slug || "").trim();
      const slug = `${brandSlug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.replace(/^-|-$/g, "");
      const { data: brandRow } = await sb.from("brands").select("id").eq("slug", brandSlug).maybeSingle();
      if (!brandRow) return { ok: false, error: "Seçilen marka Supabase'de bulunamadı." };
      const { data: inserted, error } = await sb
        .from("phone_models")
        .insert({
          brand_id: brandRow.id,
          slug,
          name,
          release_year: Number(payload.release_year || 2026),
          segment: "midrange",
          os_family: brandSlug === "apple" ? "iOS" : "Android",
          official_tr_sold: true,
          summary_tr: "Admin panelinden eklendi — teknik doğrulama sürüyor.",
          data_source: "PhoneWise Admin Doğrulaması",
        })
        .select("id")
        .single();
      if (error || !inserted) return { ok: false, error: error?.message || "Model eklenemedi." };
      await sb.from("phone_specs").insert({
        phone_model_id: inserted.id,
        chipset: payload.chipset ? String(payload.chipset) : null,
        battery_mah: payload.battery_mah ? Number(payload.battery_mah) : null,
        refresh_rate_hz: payload.refresh_rate_hz ? Number(payload.refresh_rate_hz) : null,
        spec_source: "PhoneWise Admin Doğrulaması",
      });
      await logAdmin("phone_model", slug, "Supabase admin panelinden yeni model eklendi", { name, slug });
      return { ok: true };
    }

    if (action === "add_price") {
      const slug = String(payload.phone_slug || "");
      const pid = await resolveSupabasePhoneId(slug);
      if (!pid) return { ok: false, error: "Model Supabase veritabanında bulunamadı." };
      const priceTry = Number(payload.price_try);
      const marketCategory = String(payload.market_category || "new_tr");
      const { error } = await sb.from("phone_prices").insert({
        phone_model_id: pid,
        market_category: marketCategory,
        sub_category: String(payload.sub_category || "tr_official_sealed"),
        price_try: priceTry,
        original_currency: "TRY",
        original_amount: priceTry,
        price_min_try: priceTry,
        price_max_try: priceTry,
        seller_name: String(payload.source_name || "Admin Doğrulaması"),
        seller_type: "authorized_retailer",
        stock_status: "in_stock",
        listing_url: payload.listing_url ? String(payload.listing_url) : null,
        verification_status: "verified",
        notes_tr: payload.variant_label ? `Varyant: ${String(payload.variant_label)}` : null,
      });
      if (error) return { ok: false, error: error.message };
      if (payload.record_history !== false) {
        await sb.from("price_history").insert({
          phone_model_id: pid,
          variant_label: String(payload.variant_label || "256 GB"),
          market_category: marketCategory,
          price_try: priceTry,
          source_name: String(payload.source_name || "Admin Doğrulaması"),
          source_url: payload.listing_url ? String(payload.listing_url) : null,
          recorded_at: new Date().toISOString().slice(0, 10),
          is_verified: true,
        });
      }
      await logAdmin("phone_price", slug, "Doğrulanmış fiyat eklendi", { priceTry, marketCategory });
      return { ok: true };
    }

    if (action === "add_benchmark") {
      const slug = String(payload.phone_slug || "");
      const pid = await resolveSupabasePhoneId(slug);
      if (!pid) return { ok: false, error: "Model Supabase veritabanında bulunamadı." };
      const { error } = await sb.from("benchmark_results").insert({
        phone_model_id: pid,
        suite_name: String(payload.suite_name || "Geekbench"),
        suite_version: String(payload.suite_version || "v6"),
        metric_name: String(payload.metric_name || "Single-Core"),
        score: Number(payload.score),
        source_name: String(payload.source_name || "Admin Doğrulaması"),
      });
      if (error) return { ok: false, error: error.message };
      await logAdmin("benchmark_result", slug, "Benchmark sonucu eklendi", payload);
      return { ok: true };
    }

    if (action === "moderate_review") {
      const reviewId = String(payload.review_id || "");
      const status = payload.status === "approved" ? "approved" : "rejected";
      const { error } = await sb
        .from("reviews")
        .update({ moderation_status: status })
        .eq("id", reviewId);
      if (error) return { ok: false, error: error.message };
      await logAdmin("review", reviewId, `Yorum durumu güncellendi: ${status}`, { status });
      return { ok: true };
    }

    if (action === "upsert_guide") {
      const title = String(payload.title || "").trim();
      const slug = title
        .toLowerCase()
        .replace(/ğ/g, "g")
        .replace(/ü/g, "u")
        .replace(/ş/g, "s")
        .replace(/ı/g, "i")
        .replace(/ö/g, "o")
        .replace(/ç/g, "c")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      if (!title || !slug) return { ok: false, error: "Başlık gerekli." };
      const { error } = await sb.from("guides").upsert(
        {
          slug,
          title,
          excerpt: String(payload.excerpt || title),
          category: String(payload.category || "Karar Rehberi"),
          content_markdown: String(payload.content_markdown || ""),
          is_published: payload.is_published !== false,
          author_name: user.full_name,
        },
        { onConflict: "slug" }
      );
      if (error) return { ok: false, error: error.message };
      await logAdmin("guide", slug, "Rehber yayınlandı/güncellendi", { title, slug });
      return { ok: true };
    }

    return { ok: false, error: "Tanımsız admin işlemi." };
  }

  const res = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? { ok: true } : { ok: false, error: d.error || "İşlem başarısız." };
}

