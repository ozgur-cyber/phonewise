import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  BRANDS_SEED,
  GUIDES_SEED,
  REGULATORY_CONSTANTS,
  VERIFIED_AT,
  VERIFIED_PHONES_SEED,
} from "@/lib/data";
import { computeScores } from "@/lib/data/phones-builder";
import type {
  BenchmarkResult,
  Brand,
  GamingResult,
  GuideArticle,
  PhoneFullRecord,
  PhonePriceEntry,
  PriceHistoryPoint,
  RegulatoryConstants,
  UserProfile,
  UserReview,
} from "@/types/phone";

function resolveWritableDbPath(): string {
  const preferredDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(preferredDir)) {
      fs.mkdirSync(preferredDir, { recursive: true });
    }
    fs.accessSync(preferredDir, fs.constants.W_OK);
    return path.join(preferredDir, "phonewise.db");
  } catch {
    const tmpDir = path.join(os.tmpdir(), "phonewise-data");
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    return path.join(tmpDir, "phonewise.db");
  }
}

let dbInstance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derived, "hex"));
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = resolveWritableDbPath();
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  initSchema(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      locale TEXT NOT NULL DEFAULT 'tr',
      email_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT,
      reset_token TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL UNIQUE,
      country TEXT,
      website_url TEXT,
      official_tr_service INTEGER NOT NULL DEFAULT 0,
      ecosystem_name TEXT,
      logo_monogram TEXT,
      display_order INTEGER NOT NULL DEFAULT 100
    );

    CREATE TABLE IF NOT EXISTS phone_models (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      brand_slug TEXT NOT NULL,
      name TEXT NOT NULL,
      release_year INTEGER NOT NULL,
      segment TEXT NOT NULL,
      os_family TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS guides (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      category TEXT NOT NULL,
      reading_minutes INTEGER NOT NULL,
      content_markdown TEXT NOT NULL,
      related_phone_slugs_json TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      author_name TEXT NOT NULL,
      published_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      phone_model_id TEXT NOT NULL,
      phone_slug TEXT NOT NULL,
      variant_label TEXT NOT NULL,
      ownership_months INTEGER NOT NULL,
      usage_scenario TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      rating_overall REAL NOT NULL,
      rating_battery REAL,
      rating_thermals REAL,
      rating_camera REAL,
      rating_gaming REAL,
      rating_software REAL,
      rating_service REAL,
      moderation_status TEXT NOT NULL DEFAULT 'pending',
      moderation_note TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_slug TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, phone_slug)
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_slug TEXT NOT NULL,
      market_category TEXT NOT NULL DEFAULT 'new_tr',
      target_price_try REAL NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_devices (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_slug TEXT,
      custom_device_name TEXT,
      ram_gb INTEGER,
      storage_gb INTEGER,
      purchase_year INTEGER,
      battery_health_pct INTEGER,
      daily_screen_hours REAL,
      is_current INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      ideal_budget_try REAL,
      max_budget_try REAL NOT NULL,
      payment_method TEXT,
      will_sell_current INTEGER NOT NULL DEFAULT 0,
      max_additional_cash_try REAL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_comparisons (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      phone_slugs_json TEXT NOT NULL,
      weights_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      verdict_code TEXT NOT NULL,
      verdict_title TEXT NOT NULL,
      current_phone_slug TEXT,
      recommended_phone_slug TEXT,
      wizard_input_json TEXT NOT NULL,
      report_snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS regulatory_kv (
      key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT,
      admin_email TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      before_json TEXT,
      after_json TEXT,
      reason TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const brandCount = (db.prepare("SELECT COUNT(*) as c FROM brands").get() as { c: number }).c;
  if (brandCount === 0) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO brands (id, slug, name, country, website_url, official_tr_service, ecosystem_name, logo_monogram, display_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const b of BRANDS_SEED) {
      stmt.run(b.id, b.slug, b.name, b.country, b.website_url, b.official_tr_service ? 1 : 0, b.ecosystem_name, b.logo_monogram, b.display_order);
    }
  }

  const phoneCount = (db.prepare("SELECT COUNT(*) as c FROM phone_models").get() as { c: number }).c;
  if (phoneCount === 0) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO phone_models (id, slug, brand_slug, name, release_year, segment, os_family, payload_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of VERIFIED_PHONES_SEED) {
      stmt.run(p.id, p.slug, p.brand_slug, p.name, p.release_year, p.segment, p.os_family, JSON.stringify(p), p.verified_at);
    }
  }

  const guideCount = (db.prepare("SELECT COUNT(*) as c FROM guides").get() as { c: number }).c;
  if (guideCount === 0) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO guides (id, slug, title, excerpt, category, reading_minutes, content_markdown, related_phone_slugs_json, is_published, author_name, published_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const g of GUIDES_SEED) {
      stmt.run(
        g.id,
        g.slug,
        g.title,
        g.excerpt,
        g.category,
        g.reading_minutes,
        g.content_markdown,
        JSON.stringify(g.related_phone_slugs),
        g.is_published ? 1 : 0,
        g.author_name,
        g.published_at,
        g.updated_at
      );
    }
  }

  const regExists = db.prepare("SELECT key FROM regulatory_kv WHERE key = 'tr_imei'").get();
  if (!regExists) {
    db.prepare("INSERT INTO regulatory_kv (key, payload_json, updated_at) VALUES (?, ?, ?)").run(
      "tr_imei",
      JSON.stringify(REGULATORY_CONSTANTS),
      VERIFIED_AT
    );
  }

  // Yerel geliştirme/test admin hesabı (yalnızca yerel SQLite modunda aktif)
  const adminExists = db.prepare("SELECT id FROM users WHERE email = ?").get("admin@phonewise.local");
  if (!adminExists) {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, full_name, role, locale, email_verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "user-local-admin",
      "admin@phonewise.local",
      hashPassword("PhoneWiseAdmin2026!"),
      "PhoneWise Yönetici",
      "admin",
      "tr",
      1,
      VERIFIED_AT
    );
  }
}

// -----------------------------------------------------------------------------
// KATALOG SORGULARI
// -----------------------------------------------------------------------------
export function listBrands(): Brand[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM brands ORDER BY display_order ASC, name ASC").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    country: String(r.country ?? ""),
    website_url: String(r.website_url ?? ""),
    official_tr_service: Boolean(r.official_tr_service),
    ecosystem_name: r.ecosystem_name ? String(r.ecosystem_name) : null,
    logo_monogram: String(r.logo_monogram ?? ""),
    display_order: Number(r.display_order ?? 100),
  }));
}

export function createBrand(input: Omit<Brand, "id">, adminUser: UserProfile): Brand {
  const db = getDb();
  const id = `brand-${input.slug}`;
  db.prepare(`
    INSERT INTO brands (id, slug, name, country, website_url, official_tr_service, ecosystem_name, logo_monogram, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.slug, input.name, input.country, input.website_url, input.official_tr_service ? 1 : 0, input.ecosystem_name, input.logo_monogram, input.display_order);
  const created = { id, ...input };
  logAdminAction(adminUser, "create_brand", "brand", id, null, created, "Admin panelinden yeni marka eklendi");
  return created;
}

export function listPhones(): PhoneFullRecord[] {
  const db = getDb();
  const rows = db.prepare("SELECT payload_json FROM phone_models ORDER BY release_year DESC, name ASC").all() as Array<{ payload_json: string }>;
  return rows.map((r) => JSON.parse(r.payload_json) as PhoneFullRecord);
}

export function getPhoneBySlug(slug: string): PhoneFullRecord | null {
  const db = getDb();
  const row = db.prepare("SELECT payload_json FROM phone_models WHERE slug = ?").get(slug) as { payload_json: string } | undefined;
  return row ? (JSON.parse(row.payload_json) as PhoneFullRecord) : null;
}

export function savePhoneRecord(phone: PhoneFullRecord, adminUser: UserProfile, action = "update_phone", reason = "Admin güncellemesi"): PhoneFullRecord {
  const db = getDb();
  const existing = getPhoneBySlug(phone.slug);
  const recomputed: PhoneFullRecord = {
    ...phone,
    verified_at: new Date().toISOString(),
    scores: computeScores(phone),
  };
  db.prepare(`
    INSERT INTO phone_models (id, slug, brand_slug, name, release_year, segment, os_family, payload_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      brand_slug = excluded.brand_slug,
      name = excluded.name,
      release_year = excluded.release_year,
      segment = excluded.segment,
      os_family = excluded.os_family,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at
  `).run(
    recomputed.id,
    recomputed.slug,
    recomputed.brand_slug,
    recomputed.name,
    recomputed.release_year,
    recomputed.segment,
    recomputed.os_family,
    JSON.stringify(recomputed),
    recomputed.verified_at
  );
  logAdminAction(adminUser, action, "phone_model", recomputed.slug, existing ? { name: existing.name, prices: existing.prices.length } : null, { name: recomputed.name, prices: recomputed.prices.length }, reason);
  return recomputed;
}

export function addPriceToPhone(
  slug: string,
  price: Omit<PhonePriceEntry, "id" | "phone_model_id">,
  recordHistory: boolean,
  adminUser: UserProfile
): PhoneFullRecord | null {
  const phone = getPhoneBySlug(slug);
  if (!phone) return null;
  const newEntry: PhonePriceEntry = {
    ...price,
    id: `${phone.id}-price-${Date.now()}`,
    phone_model_id: phone.id,
  };
  phone.prices = [newEntry, ...phone.prices];
  if (recordHistory) {
    const histPoint: PriceHistoryPoint = {
      id: `${phone.id}-hist-${Date.now()}`,
      phone_model_id: phone.id,
      variant_label: price.variant_label,
      market_category: price.market_category,
      price_try: price.price_try,
      usd_try_rate: REGULATORY_CONSTANTS.usd_try_reference,
      source_name: price.source_name,
      source_url: price.listing_url,
      recorded_at: new Date().toISOString().slice(0, 10),
      is_verified: price.verification_status === "verified",
    };
    phone.price_history = [...phone.price_history, histPoint];
  }
  return savePhoneRecord(phone, adminUser, "add_price", `${price.source_name} üzerinden ${price.price_try} TL fiyat eklendi`);
}

export function addBenchmarkToPhone(
  slug: string,
  bench: Omit<BenchmarkResult, "id" | "phone_model_id">,
  adminUser: UserProfile
): PhoneFullRecord | null {
  const phone = getPhoneBySlug(slug);
  if (!phone) return null;
  phone.benchmarks = [
    ...phone.benchmarks,
    { ...bench, id: `${phone.id}-bench-${Date.now()}`, phone_model_id: phone.id },
  ];
  return savePhoneRecord(phone, adminUser, "add_benchmark", `${bench.suite_name} ${bench.suite_version} eklendi`);
}

export function addGamingResultToPhone(
  slug: string,
  game: Omit<GamingResult, "id" | "phone_model_id">,
  adminUser: UserProfile
): PhoneFullRecord | null {
  const phone = getPhoneBySlug(slug);
  if (!phone) return null;
  phone.gaming = [
    ...phone.gaming.filter((g) => g.game_slug !== game.game_slug),
    { ...game, id: `${phone.id}-game-${Date.now()}`, phone_model_id: phone.id },
  ];
  return savePhoneRecord(phone, adminUser, "add_gaming_result", `${game.game_name} oyun testi eklendi`);
}

// -----------------------------------------------------------------------------
// REHBERLER & MEVZUAT
// -----------------------------------------------------------------------------
export function listGuides(includeUnpublished = false): GuideArticle[] {
  const db = getDb();
  const sql = includeUnpublished
    ? "SELECT * FROM guides ORDER BY updated_at DESC"
    : "SELECT * FROM guides WHERE is_published = 1 ORDER BY published_at DESC";
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    excerpt: String(r.excerpt),
    category: String(r.category),
    reading_minutes: Number(r.reading_minutes),
    content_markdown: String(r.content_markdown),
    related_phone_slugs: JSON.parse(String(r.related_phone_slugs_json || "[]")),
    is_published: Boolean(r.is_published),
    author_name: String(r.author_name),
    published_at: String(r.published_at),
    updated_at: String(r.updated_at),
  }));
}

export function getGuideBySlug(slug: string): GuideArticle | null {
  const db = getDb();
  const r = db.prepare("SELECT * FROM guides WHERE slug = ?").get(slug) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    excerpt: String(r.excerpt),
    category: String(r.category),
    reading_minutes: Number(r.reading_minutes),
    content_markdown: String(r.content_markdown),
    related_phone_slugs: JSON.parse(String(r.related_phone_slugs_json || "[]")),
    is_published: Boolean(r.is_published),
    author_name: String(r.author_name),
    published_at: String(r.published_at),
    updated_at: String(r.updated_at),
  };
}

export function upsertGuide(guide: Omit<GuideArticle, "id" | "published_at" | "updated_at">, adminUser: UserProfile): GuideArticle {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = getGuideBySlug(guide.slug);
  const id = existing?.id ?? `guide-${Date.now()}`;
  const published_at = existing?.published_at ?? now;
  db.prepare(`
    INSERT INTO guides (id, slug, title, excerpt, category, reading_minutes, content_markdown, related_phone_slugs_json, is_published, author_name, published_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      excerpt = excluded.excerpt,
      category = excluded.category,
      reading_minutes = excluded.reading_minutes,
      content_markdown = excluded.content_markdown,
      related_phone_slugs_json = excluded.related_phone_slugs_json,
      is_published = excluded.is_published,
      author_name = excluded.author_name,
      updated_at = excluded.updated_at
  `).run(
    id,
    guide.slug,
    guide.title,
    guide.excerpt,
    guide.category,
    guide.reading_minutes,
    guide.content_markdown,
    JSON.stringify(guide.related_phone_slugs),
    guide.is_published ? 1 : 0,
    guide.author_name,
    published_at,
    now
  );
  logAdminAction(adminUser, existing ? "update_guide" : "create_guide", "guide", guide.slug, existing ? { title: existing.title } : null, { title: guide.title }, "Rehber kaydedildi");
  return { ...guide, id, published_at, updated_at: now };
}

export function getRegulatoryConstants(): RegulatoryConstants {
  const db = getDb();
  const row = db.prepare("SELECT payload_json FROM regulatory_kv WHERE key = 'tr_imei'").get() as { payload_json: string } | undefined;
  return row ? (JSON.parse(row.payload_json) as RegulatoryConstants) : REGULATORY_CONSTANTS;
}

// -----------------------------------------------------------------------------
// YORUMLAR (SAHTE YORUM YOK — SADECE GERÇEK MODERASYONLU KULLANICI YORUMLARI)
// -----------------------------------------------------------------------------
export function listReviewsForPhone(phoneSlug: string, includePendingForUserId?: string | null, isAdmin = false): UserReview[] {
  const db = getDb();
  let rows: Array<Record<string, unknown>>;
  if (isAdmin) {
    rows = db.prepare("SELECT * FROM reviews WHERE phone_slug = ? ORDER BY created_at DESC").all(phoneSlug) as Array<Record<string, unknown>>;
  } else if (includePendingForUserId) {
    rows = db.prepare("SELECT * FROM reviews WHERE phone_slug = ? AND (moderation_status = 'approved' OR user_id = ?) ORDER BY created_at DESC").all(phoneSlug, includePendingForUserId) as Array<Record<string, unknown>>;
  } else {
    rows = db.prepare("SELECT * FROM reviews WHERE phone_slug = ? AND moderation_status = 'approved' ORDER BY created_at DESC").all(phoneSlug) as Array<Record<string, unknown>>;
  }
  return rows.map(mapReviewRow);
}

export function listAllReviewsForAdmin(): UserReview[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM reviews ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
  return rows.map(mapReviewRow);
}

function mapReviewRow(r: Record<string, unknown>): UserReview {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    author_name: String(r.author_name),
    phone_model_id: String(r.phone_model_id),
    phone_slug: String(r.phone_slug),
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
  };
}

export function createReview(input: {
  user_id: string;
  author_name: string;
  phone_model_id: string;
  phone_slug: string;
  variant_label: string;
  ownership_months: number;
  usage_scenario: string;
  title: string;
  body: string;
  rating_overall: number;
  rating_battery?: number | null;
  rating_thermals?: number | null;
  rating_camera?: number | null;
  rating_gaming?: number | null;
  rating_software?: number | null;
  rating_service?: number | null;
}): UserReview {
  const db = getDb();
  const id = `rev-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO reviews (id, user_id, author_name, phone_model_id, phone_slug, variant_label, ownership_months, usage_scenario, title, body, rating_overall, rating_battery, rating_thermals, rating_camera, rating_gaming, rating_software, rating_service, moderation_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(
    id,
    input.user_id,
    input.author_name,
    input.phone_model_id,
    input.phone_slug,
    input.variant_label,
    input.ownership_months,
    input.usage_scenario,
    input.title,
    input.body,
    input.rating_overall,
    input.rating_battery ?? null,
    input.rating_thermals ?? null,
    input.rating_camera ?? null,
    input.rating_gaming ?? null,
    input.rating_software ?? null,
    input.rating_service ?? null,
    now
  );
  const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as Record<string, unknown>;
  return mapReviewRow(row);
}

export function moderateReview(
  reviewId: string,
  status: "approved" | "rejected",
  note: string | null,
  adminUser: UserProfile
): UserReview | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM reviews WHERE id = ?").get(reviewId) as Record<string, unknown> | undefined;
  if (!existing) return null;
  db.prepare("UPDATE reviews SET moderation_status = ?, moderation_note = ? WHERE id = ?").run(status, note, reviewId);
  logAdminAction(adminUser, "moderate_review", "review", reviewId, { status: existing.moderation_status }, { status, note }, note ?? "Moderasyon kararı");
  const updated = db.prepare("SELECT * FROM reviews WHERE id = ?").get(reviewId) as Record<string, unknown>;
  return mapReviewRow(updated);
}

// -----------------------------------------------------------------------------
// KULLANICI HESABI VERİLERİ (FAVORİLER, ALARMLAR, CİHAZLAR, KARAR RAPORLARI)
// -----------------------------------------------------------------------------
export function getUserAccountBundle(userId: string) {
  const db = getDb();
  const favorites = db.prepare("SELECT phone_slug, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<{ phone_slug: string; created_at: string }>;
  const alerts = db.prepare("SELECT * FROM price_alerts WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<Record<string, unknown>>;
  const devices = db.prepare("SELECT * FROM user_devices WHERE user_id = ? ORDER BY is_current DESC, created_at DESC").all(userId) as Array<Record<string, unknown>>;
  const budgets = db.prepare("SELECT * FROM user_budgets WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<Record<string, unknown>>;
  const comparisons = db.prepare("SELECT * FROM saved_comparisons WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<Record<string, unknown>>;
  const recommendations = db.prepare("SELECT * FROM saved_recommendations WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<Record<string, unknown>>;
  const reviews = db.prepare("SELECT * FROM reviews WHERE user_id = ? ORDER BY created_at DESC").all(userId) as Array<Record<string, unknown>>;

  return {
    favorites,
    alerts: alerts.map((a) => ({
      id: String(a.id),
      phone_slug: String(a.phone_slug),
      market_category: String(a.market_category),
      target_price_try: Number(a.target_price_try),
      is_active: Boolean(a.is_active),
      created_at: String(a.created_at),
    })),
    devices: devices.map((d) => ({
      id: String(d.id),
      phone_slug: d.phone_slug ? String(d.phone_slug) : null,
      custom_device_name: d.custom_device_name ? String(d.custom_device_name) : null,
      ram_gb: d.ram_gb ? Number(d.ram_gb) : null,
      storage_gb: d.storage_gb ? Number(d.storage_gb) : null,
      purchase_year: d.purchase_year ? Number(d.purchase_year) : null,
      battery_health_pct: d.battery_health_pct ? Number(d.battery_health_pct) : null,
      daily_screen_hours: d.daily_screen_hours ? Number(d.daily_screen_hours) : null,
      is_current: Boolean(d.is_current),
      notes: d.notes ? String(d.notes) : null,
      created_at: String(d.created_at),
    })),
    budgets: budgets.map((b) => ({
      id: String(b.id),
      title: String(b.title),
      ideal_budget_try: b.ideal_budget_try ? Number(b.ideal_budget_try) : null,
      max_budget_try: Number(b.max_budget_try),
      payment_method: b.payment_method ? String(b.payment_method) : null,
      will_sell_current: Boolean(b.will_sell_current),
      max_additional_cash_try: b.max_additional_cash_try ? Number(b.max_additional_cash_try) : null,
      created_at: String(b.created_at),
    })),
    comparisons: comparisons.map((c) => ({
      id: String(c.id),
      title: String(c.title),
      phone_slugs: JSON.parse(String(c.phone_slugs_json || "[]")) as string[],
      weights: JSON.parse(String(c.weights_json || "{}")),
      created_at: String(c.created_at),
    })),
    recommendations: recommendations.map((r) => ({
      id: String(r.id),
      verdict_code: String(r.verdict_code),
      verdict_title: String(r.verdict_title),
      current_phone_slug: r.current_phone_slug ? String(r.current_phone_slug) : null,
      recommended_phone_slug: r.recommended_phone_slug ? String(r.recommended_phone_slug) : null,
      wizard_input: JSON.parse(String(r.wizard_input_json)),
      report_snapshot: JSON.parse(String(r.report_snapshot_json)),
      created_at: String(r.created_at),
    })),
    reviews: reviews.map(mapReviewRow),
  };
}

export function toggleFavorite(userId: string, phoneSlug: string): { favorited: boolean } {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM favorites WHERE user_id = ? AND phone_slug = ?").get(userId, phoneSlug);
  if (existing) {
    db.prepare("DELETE FROM favorites WHERE user_id = ? AND phone_slug = ?").run(userId, phoneSlug);
    return { favorited: false };
  }
  db.prepare("INSERT INTO favorites (id, user_id, phone_slug, created_at) VALUES (?, ?, ?, ?)").run(
    `fav-${crypto.randomUUID()}`,
    userId,
    phoneSlug,
    new Date().toISOString()
  );
  return { favorited: true };
}

export function createPriceAlert(userId: string, phoneSlug: string, targetPriceTry: number, marketCategory = "new_tr") {
  const db = getDb();
  const id = `alert-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare("INSERT INTO price_alerts (id, user_id, phone_slug, market_category, target_price_try, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)").run(
    id,
    userId,
    phoneSlug,
    marketCategory,
    targetPriceTry,
    now
  );
  return { id, phone_slug: phoneSlug, market_category: marketCategory, target_price_try: targetPriceTry, is_active: true, created_at: now };
}

export function deletePriceAlert(userId: string, alertId: string) {
  const db = getDb();
  db.prepare("DELETE FROM price_alerts WHERE id = ? AND user_id = ?").run(alertId, userId);
}

export function saveUserDevice(userId: string, input: {
  phone_slug?: string | null;
  custom_device_name?: string | null;
  ram_gb?: number | null;
  storage_gb?: number | null;
  purchase_year?: number | null;
  battery_health_pct?: number | null;
  daily_screen_hours?: number | null;
  is_current?: boolean;
  notes?: string | null;
}) {
  const db = getDb();
  if (input.is_current !== false) {
    db.prepare("UPDATE user_devices SET is_current = 0 WHERE user_id = ?").run(userId);
  }
  const id = `dev-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO user_devices (id, user_id, phone_slug, custom_device_name, ram_gb, storage_gb, purchase_year, battery_health_pct, daily_screen_hours, is_current, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    input.phone_slug ?? null,
    input.custom_device_name ?? null,
    input.ram_gb ?? null,
    input.storage_gb ?? null,
    input.purchase_year ?? null,
    input.battery_health_pct ?? null,
    input.daily_screen_hours ?? null,
    input.is_current === false ? 0 : 1,
    input.notes ?? null,
    now
  );
  return { id, ...input, created_at: now };
}

export function saveUserBudget(userId: string, input: {
  title: string;
  ideal_budget_try?: number | null;
  max_budget_try: number;
  payment_method?: string | null;
  will_sell_current?: boolean;
  max_additional_cash_try?: number | null;
}) {
  const db = getDb();
  const id = `bud-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO user_budgets (id, user_id, title, ideal_budget_try, max_budget_try, payment_method, will_sell_current, max_additional_cash_try, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    input.title,
    input.ideal_budget_try ?? null,
    input.max_budget_try,
    input.payment_method ?? "undecided",
    input.will_sell_current ? 1 : 0,
    input.max_additional_cash_try ?? null,
    now
  );
  return { id, ...input, created_at: now };
}

export function saveUserComparison(userId: string, title: string, phoneSlugs: string[], weights: Record<string, number>) {
  const db = getDb();
  const id = `cmp-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare("INSERT INTO saved_comparisons (id, user_id, title, phone_slugs_json, weights_json, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id,
    userId,
    title,
    JSON.stringify(phoneSlugs),
    JSON.stringify(weights),
    now
  );
  return { id, title, phone_slugs: phoneSlugs, weights, created_at: now };
}

export function saveUserRecommendation(userId: string, payload: {
  verdict_code: string;
  verdict_title: string;
  current_phone_slug: string | null;
  recommended_phone_slug: string | null;
  wizard_input: unknown;
  report_snapshot: unknown;
}) {
  const db = getDb();
  const id = `rec-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO saved_recommendations (id, user_id, verdict_code, verdict_title, current_phone_slug, recommended_phone_slug, wizard_input_json, report_snapshot_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    payload.verdict_code,
    payload.verdict_title,
    payload.current_phone_slug,
    payload.recommended_phone_slug,
    JSON.stringify(payload.wizard_input),
    JSON.stringify(payload.report_snapshot),
    now
  );
  return { id, ...payload, created_at: now };
}

// -----------------------------------------------------------------------------
// YÖNETİCİ DENETİM GÜNLÜĞÜ (ADMIN LOGS)
// -----------------------------------------------------------------------------
export function logAdminAction(
  adminUser: Pick<UserProfile, "id" | "email">,
  action: string,
  entityType: string,
  entityId: string | null,
  beforeData: unknown,
  afterData: unknown,
  reason: string
) {
  const db = getDb();
  db.prepare(`
    INSERT INTO admin_logs (id, admin_user_id, admin_email, action, entity_type, entity_id, before_json, after_json, reason, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log-${crypto.randomUUID()}`,
    adminUser.id,
    adminUser.email,
    action,
    entityType,
    entityId,
    beforeData ? JSON.stringify(beforeData) : null,
    afterData ? JSON.stringify(afterData) : null,
    reason,
    new Date().toISOString()
  );
}

export function listAdminLogs(limit = 50) {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT ?").all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    admin_user_id: r.admin_user_id ? String(r.admin_user_id) : null,
    admin_email: r.admin_email ? String(r.admin_email) : null,
    action: String(r.action),
    entity_type: String(r.entity_type),
    entity_id: r.entity_id ? String(r.entity_id) : null,
    before_data: r.before_json ? JSON.parse(String(r.before_json)) : null,
    after_data: r.after_json ? JSON.parse(String(r.after_json)) : null,
    reason: r.reason ? String(r.reason) : null,
    created_at: String(r.created_at),
  }));
}
