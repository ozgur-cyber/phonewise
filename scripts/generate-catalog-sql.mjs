#!/usr/bin/env node
/**
 * Generates an idempotent PostgreSQL / Supabase seed migration:
 *   supabase/migrations/004_seed_catalog.sql
 * directly from the verified TypeScript seed modules in src/lib/data/.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import ts from "typescript";

const root = process.cwd();
const dataDir = path.join(root, "src", "lib", "data");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "phonewise-sql-gen-"));

function transpileDataFiles() {
  const files = [
    "brands-and-reference.ts",
    "phones-builder.ts",
    "phones-flagship.ts",
    "phones-global-brands.ts",
    "guides.ts",
    "index.ts",
  ];
  for (const file of files) {
    const src = fs.readFileSync(path.join(dataDir, file), "utf8");
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
      fileName: file,
    });
    fs.writeFileSync(path.join(tmpDir, file.replace(/\.ts$/, ".cjs")), out.outputText, "utf8");
  }
  // Rewrite relative require paths to .cjs if needed
  for (const file of files) {
    const cjsPath = path.join(tmpDir, file.replace(/\.ts$/, ".cjs"));
    let code = fs.readFileSync(cjsPath, "utf8");
    code = code.replace(/require\("\.\/([^"]+)"\)/g, 'require("./$1.cjs")');
    fs.writeFileSync(cjsPath, code, "utf8");
  }
}

function sqlStr(val) {
  if (val === null || val === undefined) return "NULL";
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlNum(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "NULL";
  return String(Number(val));
}

function sqlBool(val) {
  if (val === null || val === undefined) return "NULL";
  return val ? "TRUE" : "FALSE";
}

function sqlIntArray(arr) {
  if (!Array.isArray(arr)) return "NULL";
  if (arr.length === 0) return "ARRAY[]::integer[]";
  return `ARRAY[${arr.map((n) => Number(n)).join(", ")}]::integer[]`;
}

function sqlTextArray(arr) {
  if (!Array.isArray(arr)) return "ARRAY[]::text[]";
  if (arr.length === 0) return "ARRAY[]::text[]";
  return `ARRAY[${arr.map((s) => sqlStr(s)).join(", ")}]::text[]`;
}

function sqlDate(val) {
  if (!val) return "NULL";
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return sqlStr(s);
  if (/^\d{4}-\d{2}$/.test(s)) return sqlStr(`${s}-01`);
  if (/^\d{4}$/.test(s)) return sqlStr(`${s}-01-01`);
  return sqlStr(s.slice(0, 10));
}

try {
  transpileDataFiles();
  const require = createRequire(import.meta.url);
  const data = require(path.join(tmpDir, "index.cjs"));
  const { VERIFIED_PHONES_SEED, GUIDES_SEED, PRICE_SOURCES, DEVICE_CONDITIONS } = data;

  const lines = [];
  lines.push("-- =============================================================================");
  lines.push("-- PhoneWise — Doğrulanmış Katalog, Fiyatlar, Benchmark, Oyun & Rehber Seed");
  lines.push("-- (004_seed_catalog.sql — otomatik üretildi, idempotent / tekrar çalıştırılabilir)");
  lines.push(`-- Toplam model: ${VERIFIED_PHONES_SEED.length} | Toplam rehber: ${GUIDES_SEED.length}`);
  lines.push("-- =============================================================================");
  lines.push("");

  // 1. Price Sources
  lines.push("-- 1. FİYAT KAYNAKLARI");
  for (const src of PRICE_SOURCES) {
    lines.push(
      `insert into public.price_sources (code, name, base_url, source_type, adapter_enabled, robots_policy_note) values (${sqlStr(src.code)}, ${sqlStr(src.name)}, ${sqlStr(src.base_url)}, ${sqlStr(src.source_type)}, false, ${sqlStr(src.robots_policy_note)}) on conflict (code) do nothing;`
    );
  }
  lines.push("");

  // 2. Device Conditions
  lines.push("-- 2. CİHAZ KONDİSYON SINIFLARI");
  for (const [cat, items] of Object.entries(DEVICE_CONDITIONS)) {
    for (const item of items) {
      lines.push(
        `insert into public.device_conditions (category, code, label_tr, label_en, value_multiplier) values (${sqlStr(cat)}, ${sqlStr(item.code)}, ${sqlStr(item.label_tr)}, ${sqlStr(item.code)}, ${sqlNum(item.multiplier)}) on conflict (code) do nothing;`
      );
    }
  }
  lines.push("");

  // 3. Phone Models + Specs + Software Support + Variants + Prices + History + Benchmarks + Gaming + Camera
  lines.push("-- 3. DOĞRULANMIŞ TELEFON MODELLERİ VE İLİŞKİLİ VERİLER");
  const specCols = [
    ["chipset", sqlStr],
    ["cpu_architecture", sqlStr],
    ["cpu_core_count", sqlNum],
    ["cpu_cores_detail", sqlStr],
    ["process_node_nm", sqlStr],
    ["max_clock_ghz", sqlNum],
    ["gpu_model", sqlStr],
    ["gpu_ray_tracing", sqlBool],
    ["npu_ai_features", sqlStr],
    ["ram_options_gb", sqlIntArray],
    ["ram_type", sqlStr],
    ["ram_bandwidth", sqlStr],
    ["storage_options_gb", sqlIntArray],
    ["storage_type", sqlStr],
    ["cooling_system", sqlStr],
    ["has_vapor_chamber", sqlBool],
    ["thermal_throttling_note", sqlStr],
    ["sustained_performance_note", sqlStr],
    ["screen_size_inches", sqlNum],
    ["resolution_px", sqlStr],
    ["ppi", sqlNum],
    ["panel_type", sqlStr],
    ["refresh_rate_hz", sqlNum],
    ["variable_refresh_rate", sqlStr],
    ["hdr_support", sqlStr],
    ["peak_brightness_nits", sqlNum],
    ["typical_brightness_nits", sqlNum],
    ["color_accuracy_note", sqlStr],
    ["screen_protection", sqlStr],
    ["touch_sampling_hz", sqlNum],
    ["always_on_display", sqlBool],
    ["screen_to_body_ratio", sqlNum],
    ["main_camera_mp", sqlNum],
    ["main_camera_sensor", sqlStr],
    ["main_camera_sensor_size", sqlStr],
    ["main_camera_aperture", sqlStr],
    ["main_camera_ois", sqlBool],
    ["main_camera_eis", sqlBool],
    ["ultrawide_camera", sqlStr],
    ["telephoto_camera", sqlStr],
    ["periscope_camera", sqlStr],
    ["optical_zoom_x", sqlNum],
    ["digital_zoom_x", sqlNum],
    ["front_camera", sqlStr],
    ["video_recording_modes", sqlStr],
    ["hdr_video_support", sqlStr],
    ["prores_or_log_video", sqlStr],
    ["night_mode_note", sqlStr],
    ["portrait_mode_note", sqlStr],
    ["ai_camera_features", sqlStr],
    ["real_world_camera_summary", sqlStr],
    ["battery_mah", sqlNum],
    ["battery_type", sqlStr],
    ["avg_screen_on_hours", sqlNum],
    ["real_world_battery_note", sqlStr],
    ["wired_charging_w", sqlNum],
    ["wireless_charging_w", sqlNum],
    ["reverse_wireless_w", sqlNum],
    ["magsafe_or_qi2", sqlStr],
    ["charge_time_note", sqlStr],
    ["battery_cycle_lifespan", sqlStr],
    ["battery_health_menu", sqlBool],
    ["battery_replacement_cost_try", sqlNum],
    ["charging_heat_note", sqlStr],
    ["frame_material", sqlStr],
    ["back_material", sqlStr],
    ["glass_type", sqlStr],
    ["weight_grams", sqlNum],
    ["thickness_mm", sqlNum],
    ["dimensions_mm", sqlStr],
    ["ip_rating", sqlStr],
    ["water_dust_note", sqlStr],
    ["drop_durability_note", sqlStr],
    ["ergonomics_note", sqlStr],
    ["has_5g", sqlBool],
    ["wifi_version", sqlStr],
    ["bluetooth_version", sqlStr],
    ["has_nfc", sqlBool],
    ["has_uwb", sqlBool],
    ["gps_details", sqlStr],
    ["has_esim", sqlBool],
    ["physical_sim_slots", sqlNum],
    ["dual_sim", sqlBool],
    ["usb_port_type", sqlStr],
    ["usb_data_speed", sqlStr],
    ["fingerprint_type", sqlStr],
    ["face_unlock_type", sqlStr],
    ["stereo_speakers", sqlBool],
    ["microphone_note", sqlStr],
    ["haptics_motor", sqlStr],
    ["gaming_features", sqlStr],
    ["desktop_mode", sqlStr],
    ["ai_system_features", sqlStr],
    ["accessory_ecosystem", sqlStr],
    ["spec_source", sqlStr],
    ["verified_at", sqlStr],
  ];

  for (const p of VERIFIED_PHONES_SEED) {
    const modelSub = `(select id from public.phone_models where slug = ${sqlStr(p.slug)})`;
    lines.push(`-- Model: ${p.name} (${p.slug})`);
    lines.push(
      `insert into public.phone_models (brand_id, slug, name, series, model_code, release_date, release_year, production_status, segment, os_family, initial_os_version, current_os_version, launch_msrp_usd, launch_price_tr_try, tr_vs_global_differences, official_tr_sold, image_url, accent_finish, summary_tr, data_source, verified_at) values ((select id from public.brands where slug = ${sqlStr(p.brand_slug)}), ${sqlStr(p.slug)}, ${sqlStr(p.name)}, ${sqlStr(p.series)}, ${sqlStr(p.model_code)}, ${sqlDate(p.release_date)}, ${sqlNum(p.release_year)}, ${sqlStr(p.production_status)}, ${sqlStr(p.segment)}, ${sqlStr(p.os_family)}, ${sqlStr(p.initial_os_version)}, ${sqlStr(p.current_os_version)}, ${sqlNum(p.launch_msrp_usd)}, ${sqlNum(p.launch_price_tr_try)}, ${sqlStr(p.tr_vs_global_differences)}, ${sqlBool(p.official_tr_sold)}, ${sqlStr(p.image_url)}, ${sqlStr(p.accent_finish)}, ${sqlStr(p.summary_tr)}, ${sqlStr(p.data_source)}, ${sqlStr(p.verified_at)}) on conflict (slug) do nothing;`
    );

    const colNames = ["phone_model_id", ...specCols.map(([c]) => c)].join(", ");
    const colVals = [modelSub, ...specCols.map(([c, fn]) => fn(p.specs[c]))].join(", ");
    lines.push(`insert into public.phone_specs (${colNames}) values (${colVals}) on conflict (phone_model_id) do nothing;`);

    const sw = p.software_support;
    lines.push(
      `insert into public.software_support (phone_model_id, os_upgrade_years, security_update_years, expected_eol_year, still_supported, official_policy_note, source_url, verified_at) values (${modelSub}, ${sqlNum(sw.os_upgrade_years)}, ${sqlNum(sw.security_update_years)}, ${sqlNum(sw.expected_eol_year)}, ${sqlBool(sw.still_supported)}, ${sqlStr(sw.official_policy_note)}, ${sqlStr(sw.source_url)}, ${sqlStr(sw.verified_at)}) on conflict (phone_model_id) do nothing;`
    );

    for (const v of p.variants ?? []) {
      const sku = v.sku || `${p.slug}-${v.storage_gb}-${v.region_variant}`;
      lines.push(
        `insert into public.phone_variants (phone_model_id, sku, ram_gb, storage_gb, color_name, region_variant, sim_config, is_default) values (${modelSub}, ${sqlStr(sku)}, ${sqlNum(v.ram_gb)}, ${sqlNum(v.storage_gb)}, ${sqlStr(v.color_name)}, ${sqlStr(v.region_variant)}, ${sqlStr(v.sim_config)}, ${sqlBool(v.is_default)}) on conflict (sku) do nothing;`
      );
    }

    for (const pr of p.prices ?? []) {
      const srcSub = pr.source_code
        ? `(select id from public.price_sources where code = ${sqlStr(pr.source_code)} limit 1)`
        : "NULL";
      lines.push(
        `insert into public.phone_prices (phone_model_id, source_id, market_category, sub_category, price_try, original_currency, original_amount, price_min_try, price_max_try, seller_name, seller_type, stock_status, shipping_info, listing_url, refurbish_certificate, refurbish_grade, refurbish_battery_note, refurbish_return_policy, abroad_region, abroad_imei_status, abroad_sim_type, verification_status, checked_at, notes_tr) select ${modelSub}, ${srcSub}, ${sqlStr(pr.market_category)}, ${sqlStr(pr.sub_category)}, ${sqlNum(pr.price_try)}, ${sqlStr(pr.original_currency || "TRY")}, ${sqlNum(pr.original_amount)}, ${sqlNum(pr.price_min_try)}, ${sqlNum(pr.price_max_try)}, ${sqlStr(pr.seller_name)}, ${sqlStr(pr.seller_type)}, ${sqlStr(pr.stock_status)}, ${sqlStr(pr.shipping_info)}, ${sqlStr(pr.listing_url)}, ${sqlStr(pr.refurbish_certificate)}, ${sqlStr(pr.refurbish_grade)}, ${sqlStr(pr.refurbish_battery_note)}, ${sqlStr(pr.refurbish_return_policy)}, ${sqlStr(pr.abroad_region)}, ${sqlStr(pr.abroad_imei_status)}, ${sqlStr(pr.abroad_sim_type)}, ${sqlStr(pr.verification_status)}, ${sqlStr(pr.checked_at)}, ${sqlStr(pr.notes_tr)} where not exists (select 1 from public.phone_prices where phone_model_id = ${modelSub} and market_category = ${sqlStr(pr.market_category)} and sub_category = ${sqlStr(pr.sub_category)} and price_try = ${sqlNum(pr.price_try)});`
      );
    }

    for (const h of p.price_history ?? []) {
      lines.push(
        `insert into public.price_history (phone_model_id, variant_label, market_category, price_try, usd_try_rate, source_name, source_url, recorded_at, is_verified) select ${modelSub}, ${sqlStr(h.variant_label)}, ${sqlStr(h.market_category)}, ${sqlNum(h.price_try)}, ${sqlNum(h.usd_try_rate)}, ${sqlStr(h.source_name)}, ${sqlStr(h.source_url)}, ${sqlDate(h.recorded_at)}, ${sqlBool(h.is_verified)} where not exists (select 1 from public.price_history where phone_model_id = ${modelSub} and market_category = ${sqlStr(h.market_category)} and recorded_at = ${sqlDate(h.recorded_at)});`
      );
    }

    for (const b of p.benchmarks ?? []) {
      lines.push(
        `insert into public.benchmark_results (phone_model_id, suite_name, suite_version, metric_name, score, unit, is_estimated, source_name, source_url, verified_at) select ${modelSub}, ${sqlStr(b.suite_name)}, ${sqlStr(b.suite_version)}, ${sqlStr(b.metric_name)}, ${sqlNum(b.score)}, ${sqlStr(b.unit || "puan")}, ${sqlBool(b.is_estimated)}, ${sqlStr(b.source_name)}, ${sqlStr(b.source_url)}, ${sqlStr(b.verified_at)} where not exists (select 1 from public.benchmark_results where phone_model_id = ${modelSub} and suite_name = ${sqlStr(b.suite_name)} and suite_version = ${sqlStr(b.suite_version)} and metric_name = ${sqlStr(b.metric_name)});`
      );
    }

    for (const g of p.gaming ?? []) {
      lines.push(
        `insert into public.gaming_results (phone_model_id, game_slug, game_name, supported_fps_options, max_unlocked_fps, graphics_preset, ray_tracing_supported, avg_fps, fps_30min, fps_60min, fps_90min, fps_stability_note, peak_temp_c, battery_drain_pct_per_hour, fps_lock_note, is_verified_test, source_name, source_url, verified_at) select ${modelSub}, ${sqlStr(g.game_slug)}, ${sqlStr(g.game_name)}, ${sqlIntArray(g.supported_fps_options)}, ${sqlNum(g.max_unlocked_fps)}, ${sqlStr(g.graphics_preset)}, ${sqlBool(g.ray_tracing_supported)}, ${sqlNum(g.avg_fps)}, ${sqlNum(g.fps_30min)}, ${sqlNum(g.fps_60min)}, ${sqlNum(g.fps_90min)}, ${sqlStr(g.fps_stability_note)}, ${sqlNum(g.peak_temp_c)}, ${sqlNum(g.battery_drain_pct_per_hour)}, ${sqlStr(g.fps_lock_note)}, ${sqlBool(g.is_verified_test)}, ${sqlStr(g.source_name)}, ${sqlStr(g.source_url)}, ${sqlStr(g.verified_at)} where not exists (select 1 from public.gaming_results where phone_model_id = ${modelSub} and game_slug = ${sqlStr(g.game_slug)});`
      );
    }

    if (p.camera_result) {
      const c = p.camera_result;
      lines.push(
        `insert into public.camera_results (phone_model_id, daylight_rating, low_light_rating, portrait_rating, zoom_rating, video_rating, selfie_rating, dxomark_score, dxomark_protocol_version, summary_tr, source_name, source_url, verified_at) values (${modelSub}, ${sqlNum(c.daylight_rating)}, ${sqlNum(c.low_light_rating)}, ${sqlNum(c.portrait_rating)}, ${sqlNum(c.zoom_rating)}, ${sqlNum(c.video_rating)}, ${sqlNum(c.selfie_rating)}, ${sqlNum(c.dxomark_score)}, ${sqlStr(c.dxomark_protocol_version)}, ${sqlStr(c.summary_tr)}, ${sqlStr(c.source_name)}, ${sqlStr(c.source_url)}, ${sqlStr(c.verified_at)}) on conflict (phone_model_id) do nothing;`
      );
    }
    lines.push("");
  }

  // 4. SEO Guides
  lines.push("-- 4. TÜRKÇE ALIM REHBERLERİ");
  for (const g of GUIDES_SEED) {
    lines.push(
      `insert into public.guides (slug, title, excerpt, category, reading_minutes, content_markdown, related_phone_slugs, is_published, author_name, published_at, updated_at) values (${sqlStr(g.slug)}, ${sqlStr(g.title)}, ${sqlStr(g.excerpt)}, ${sqlStr(g.category)}, ${sqlNum(g.reading_minutes)}, ${sqlStr(g.content_markdown)}, ${sqlTextArray(g.related_phone_slugs)}, ${sqlBool(g.is_published)}, ${sqlStr(g.author_name)}, ${sqlStr(g.published_at)}, ${sqlStr(g.updated_at)}) on conflict (slug) do nothing;`
    );
  }
  lines.push("");

  const targetFile = path.join(root, "supabase", "migrations", "004_seed_catalog.sql");
  fs.writeFileSync(targetFile, lines.join("\n"), "utf8");
  console.log(
    `[generate-catalog-sql] Generated ${targetFile} (${VERIFIED_PHONES_SEED.length} phones, ${GUIDES_SEED.length} guides, ${(Buffer.byteLength(lines.join("\n")) / 1024).toFixed(1)} KB)`
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
