import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  addBenchmarkToPhone,
  addGamingResultToPhone,
  addPriceToPhone,
  createBrand,
  getPhoneBySlug,
  listAdminLogs,
  listAllReviewsForAdmin,
  listBrands,
  listGuides,
  listPhones,
  moderateReview,
  savePhoneRecord,
  upsertGuide,
} from "@/lib/db/local-sqlite";
import { buildPhoneRecord } from "@/lib/data/phones-builder";
import { runIsolatedAdapterHealthChecks } from "@/lib/pricing/adapters";
import { getAnyVerifiedTrPrice } from "@/lib/engines/pricing";

function computeMissingFieldsAudit(phones: ReturnType<typeof listPhones>) {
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

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Bu alana yalnızca yönetici (admin) erişebilir." }, { status: 403 });
  }
  const phones = listPhones();
  const brands = listBrands();
  const reviews = listAllReviewsForAdmin();
  const guides = listGuides(true);
  const logs = listAdminLogs(60);
  const adapters = await runIsolatedAdapterHealthChecks();
  const data_audit = computeMissingFieldsAudit(phones);

  return NextResponse.json({
    stats: {
      total_brands: brands.length,
      total_phones: phones.length,
      priced_phones: phones.filter((p) => getAnyVerifiedTrPrice(p) !== null).length,
      pending_reviews: reviews.filter((r) => r.moderation_status === "pending").length,
      published_guides: guides.filter((g) => g.is_published).length,
    },
    brands,
    phones,
    reviews,
    guides,
    adapters,
    data_audit,
    logs,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yönetici yetkisi gerekli." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const action = String(body.action || "");

    if (action === "create_brand") {
      const name = String(body.name || "").trim();
      const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).trim();
      if (!name || !slug) return NextResponse.json({ error: "Marka adı gerekli." }, { status: 400 });
      const brand = createBrand(
        {
          slug,
          name,
          country: String(body.country || "Belirtilmedi"),
          website_url: String(body.website_url || "https://example.com"),
          official_tr_service: Boolean(body.official_tr_service),
          ecosystem_name: body.ecosystem_name ? String(body.ecosystem_name) : null,
          logo_monogram: String(body.logo_monogram || name.slice(0, 2).toUpperCase()),
          display_order: Number(body.display_order || 99),
        },
        user
      );
      return NextResponse.json({ brand }, { status: 201 });
    }

    if (action === "create_phone") {
      const name = String(body.name || "").trim();
      const brand_slug = String(body.brand_slug || "").trim();
      if (!name || !brand_slug) return NextResponse.json({ error: "Model adı ve marka zorunludur." }, { status: 400 });
      const slug = String(
        body.slug || `${brand_slug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
      ).replace(/^-|-$/g, "");
      const rec = buildPhoneRecord({
        slug,
        brand_slug,
        name,
        release_year: Number(body.release_year || 2026),
        segment: body.segment || "midrange",
        os_family: body.os_family || "Android",
        official_tr_sold: body.official_tr_sold !== false,
        launch_msrp_usd: body.launch_msrp_usd ? Number(body.launch_msrp_usd) : null,
        summary_tr: String(body.summary_tr || "Admin panelinden eklendi — teknik doğrulama sürüyor."),
        data_source: String(body.data_source || "PhoneWise Admin Doğrulaması"),
        specs: {
          chipset: body.chipset || null,
          screen_size_inches: body.screen_size_inches ? Number(body.screen_size_inches) : null,
          refresh_rate_hz: body.refresh_rate_hz ? Number(body.refresh_rate_hz) : null,
          battery_mah: body.battery_mah ? Number(body.battery_mah) : null,
          main_camera_mp: body.main_camera_mp ? Number(body.main_camera_mp) : null,
          ram_options_gb: body.ram_gb ? [Number(body.ram_gb)] : null,
          storage_options_gb: body.storage_gb ? [Number(body.storage_gb)] : null,
        },
        software_support: {
          os_upgrade_years: body.os_upgrade_years ? Number(body.os_upgrade_years) : null,
          security_update_years: body.security_update_years ? Number(body.security_update_years) : null,
          expected_eol_year: body.expected_eol_year ? Number(body.expected_eol_year) : null,
          still_supported: true,
        },
        variants: [
          {
            sku: `${slug.toUpperCase().slice(0, 8)}-TR`,
            ram_gb: body.ram_gb ? Number(body.ram_gb) : null,
            storage_gb: Number(body.storage_gb || 256),
            color_name: body.color_name || "Siyah",
            region_variant: "TR",
            sim_config: "Çift SIM",
            is_default: true,
          },
        ],
      });
      const saved = savePhoneRecord(rec, user, "create_phone", "Admin panelinden yeni model eklendi");
      return NextResponse.json({ phone: saved }, { status: 201 });
    }

    if (action === "add_price") {
      const slug = String(body.phone_slug || "");
      const priceTry = Number(body.price_try);
      if (!slug || !priceTry || priceTry < 1000) {
        return NextResponse.json({ error: "Model ve geçerli TL fiyat girilmelidir." }, { status: 400 });
      }
      const updated = addPriceToPhone(
        slug,
        {
          variant_label: String(body.variant_label || "256 GB"),
          market_category: body.market_category || "new_tr",
          sub_category: String(body.sub_category || "tr_official_sealed"),
          warranty_label: body.warranty_label ? String(body.warranty_label) : "Türkiye Distribütör Garantili",
          condition_label: body.condition_label ? String(body.condition_label) : "Kapalı Kutu — Sıfır",
          price_try: priceTry,
          original_currency: String(body.original_currency || "TRY"),
          original_amount: priceTry,
          price_min_try: body.price_min_try ? Number(body.price_min_try) : priceTry,
          price_max_try: body.price_max_try ? Number(body.price_max_try) : priceTry,
          source_code: String(body.source_code || "manual_admin"),
          source_name: String(body.source_name || "Admin Doğrulaması"),
          seller_name: body.seller_name ? String(body.seller_name) : null,
          seller_type: body.seller_type || "authorized_retailer",
          stock_status: body.stock_status || "in_stock",
          shipping_info: body.shipping_info ? String(body.shipping_info) : "Ücretsiz Kargo",
          listing_url: body.listing_url ? String(body.listing_url) : null,
          refurbish_certificate: body.refurbish_certificate ? String(body.refurbish_certificate) : null,
          refurbish_grade: body.refurbish_grade ? String(body.refurbish_grade) : null,
          refurbish_battery_note: body.refurbish_battery_note ? String(body.refurbish_battery_note) : null,
          refurbish_return_policy: body.refurbish_return_policy ? String(body.refurbish_return_policy) : null,
          abroad_region: body.abroad_region ? String(body.abroad_region) : null,
          abroad_imei_status: body.abroad_imei_status || null,
          abroad_sim_type: body.abroad_sim_type ? String(body.abroad_sim_type) : null,
          verification_status: body.verification_status || "verified",
          checked_at: new Date().toISOString(),
          notes_tr: body.notes_tr ? String(body.notes_tr) : null,
        },
        body.record_history !== false,
        user
      );
      if (!updated) return NextResponse.json({ error: "Model bulunamadı." }, { status: 404 });
      return NextResponse.json({ phone: updated });
    }

    if (action === "update_phone_spec") {
      const slug = String(body.phone_slug || "");
      const phone = getPhoneBySlug(slug);
      if (!phone) return NextResponse.json({ error: "Model bulunamadı." }, { status: 404 });
      if (body.chipset !== undefined) phone.specs.chipset = body.chipset || null;
      if (body.battery_mah !== undefined) phone.specs.battery_mah = body.battery_mah ? Number(body.battery_mah) : null;
      if (body.peak_brightness_nits !== undefined) phone.specs.peak_brightness_nits = body.peak_brightness_nits ? Number(body.peak_brightness_nits) : null;
      if (body.main_camera_sensor !== undefined) phone.specs.main_camera_sensor = body.main_camera_sensor || null;
      if (body.summary_tr !== undefined && body.summary_tr) phone.summary_tr = String(body.summary_tr);
      if (body.image_url !== undefined) phone.image_url = body.image_url ? String(body.image_url) : null;
      const saved = savePhoneRecord(phone, user, "update_phone_spec", String(body.reason || "Eksik teknik özellik güncellendi"));
      return NextResponse.json({ phone: saved });
    }

    if (action === "add_benchmark") {
      const updated = addBenchmarkToPhone(
        String(body.phone_slug || ""),
        {
          suite_name: body.suite_name || "AnTuTu",
          suite_version: String(body.suite_version || "v10"),
          metric_name: String(body.metric_name || "Toplam Skor"),
          score: Number(body.score),
          unit: "puan",
          is_estimated: Boolean(body.is_estimated),
          source_name: String(body.source_name || "Admin Doğrulaması"),
          source_url: body.source_url ? String(body.source_url) : null,
          verified_at: new Date().toISOString(),
        },
        user
      );
      if (!updated) return NextResponse.json({ error: "Model bulunamadı." }, { status: 404 });
      return NextResponse.json({ phone: updated });
    }

    if (action === "add_gaming_result") {
      const updated = addGamingResultToPhone(
        String(body.phone_slug || ""),
        {
          game_slug: String(body.game_slug || "pubg-mobile"),
          game_name: String(body.game_name || "PUBG Mobile"),
          supported_fps_options: Array.isArray(body.supported_fps_options)
            ? body.supported_fps_options.map(Number)
            : [60, 90, 120],
          max_unlocked_fps: Number(body.max_unlocked_fps || 120),
          graphics_preset: String(body.graphics_preset || "Akıcı + 120 FPS"),
          ray_tracing_supported: Boolean(body.ray_tracing_supported),
          avg_fps: body.avg_fps ? Number(body.avg_fps) : null,
          fps_30min: body.fps_30min ? Number(body.fps_30min) : null,
          fps_60min: body.fps_60min ? Number(body.fps_60min) : null,
          fps_90min: body.fps_90min ? Number(body.fps_90min) : null,
          fps_stability_note: body.fps_stability_note ? String(body.fps_stability_note) : null,
          peak_temp_c: body.peak_temp_c ? Number(body.peak_temp_c) : null,
          battery_drain_pct_per_hour: body.battery_drain_pct_per_hour ? Number(body.battery_drain_pct_per_hour) : null,
          fps_lock_note: body.fps_lock_note ? String(body.fps_lock_note) : null,
          is_verified_test: Boolean(body.is_verified_test),
          source_name: String(body.source_name || "Admin Oyun Testi"),
          source_url: body.source_url ? String(body.source_url) : null,
          verified_at: new Date().toISOString(),
        },
        user
      );
      if (!updated) return NextResponse.json({ error: "Model bulunamadı." }, { status: 404 });
      return NextResponse.json({ phone: updated });
    }

    if (action === "moderate_review") {
      const rev = moderateReview(
        String(body.review_id || ""),
        body.status === "approved" ? "approved" : "rejected",
        body.note ? String(body.note) : null,
        user
      );
      if (!rev) return NextResponse.json({ error: "Yorum bulunamadı." }, { status: 404 });
      return NextResponse.json({ review: rev });
    }

    if (action === "upsert_guide") {
      const title = String(body.title || "").trim();
      const slug = String(body.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-")).trim();
      if (!title || !slug) return NextResponse.json({ error: "Başlık gerekli." }, { status: 400 });
      const guide = upsertGuide(
        {
          slug,
          title,
          excerpt: String(body.excerpt || title),
          category: String(body.category || "Karar Rehberi"),
          reading_minutes: Number(body.reading_minutes || 5),
          content_markdown: String(body.content_markdown || ""),
          related_phone_slugs: Array.isArray(body.related_phone_slugs) ? body.related_phone_slugs : [],
          is_published: body.is_published !== false,
          author_name: user.full_name,
        },
        user
      );
      return NextResponse.json({ guide });
    }

    if (action === "check_adapters") {
      const adapters = await runIsolatedAdapterHealthChecks();
      return NextResponse.json({ adapters });
    }

    return NextResponse.json({ error: "Tanımsız admin işlemi." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Admin işlemi başarısız." }, { status: 500 });
  }
}
