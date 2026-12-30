import type {
  BenchmarkResult,
  CameraResult,
  GamingResult,
  PhoneFullRecord,
  PhonePriceEntry,
  PhoneSegment,
  PhoneSpecs,
  PhoneVariant,
  PriceHistoryPoint,
  ProductionStatus,
  SoftwareSupport,
  ValueScores,
} from "@/types/phone";
import { BRANDS_SEED, VERIFIED_AT } from "./brands-and-reference";

export interface RawPhoneInput {
  slug: string;
  brand_slug: string;
  name: string;
  series?: string;
  model_code?: string | null;
  release_date?: string | null;
  release_year: number;
  production_status?: ProductionStatus;
  segment: PhoneSegment;
  os_family: "iOS" | "Android" | "HarmonyOS";
  initial_os_version?: string | null;
  current_os_version?: string | null;
  launch_msrp_usd?: number | null;
  launch_price_tr_try?: number | null;
  tr_vs_global_differences?: string | null;
  official_tr_sold?: boolean;
  image_url?: string | null;
  accent_finish?: string;
  summary_tr: string;
  data_source: string;
  specs: Partial<PhoneSpecs>;
  software_support: Partial<SoftwareSupport>;
  variants: Array<Omit<PhoneVariant, "id" | "phone_model_id">>;
  prices?: Array<Omit<PhonePriceEntry, "id" | "phone_model_id">>;
  price_history?: Array<Omit<PriceHistoryPoint, "id" | "phone_model_id">>;
  benchmarks?: Array<Omit<BenchmarkResult, "id" | "phone_model_id">>;
  gaming?: Array<Omit<GamingResult, "id" | "phone_model_id">>;
  camera_result?: CameraResult | null;
}

const EMPTY_SPECS: PhoneSpecs = {
  chipset: null,
  cpu_architecture: null,
  cpu_core_count: null,
  cpu_cores_detail: null,
  process_node_nm: null,
  max_clock_ghz: null,
  gpu_model: null,
  gpu_ray_tracing: null,
  npu_ai_features: null,
  ram_options_gb: null,
  ram_type: null,
  ram_bandwidth: null,
  storage_options_gb: null,
  storage_type: null,
  cooling_system: null,
  has_vapor_chamber: null,
  thermal_throttling_note: null,
  sustained_performance_note: null,

  screen_size_inches: null,
  resolution_px: null,
  ppi: null,
  panel_type: null,
  refresh_rate_hz: null,
  variable_refresh_rate: null,
  hdr_support: null,
  peak_brightness_nits: null,
  typical_brightness_nits: null,
  color_accuracy_note: null,
  screen_protection: null,
  touch_sampling_hz: null,
  always_on_display: null,
  screen_to_body_ratio: null,

  main_camera_mp: null,
  main_camera_sensor: null,
  main_camera_sensor_size: null,
  main_camera_aperture: null,
  main_camera_ois: null,
  main_camera_eis: null,
  ultrawide_camera: null,
  telephoto_camera: null,
  periscope_camera: null,
  optical_zoom_x: null,
  digital_zoom_x: null,
  front_camera: null,
  video_recording_modes: null,
  hdr_video_support: null,
  prores_or_log_video: null,
  night_mode_note: null,
  portrait_mode_note: null,
  ai_camera_features: null,
  real_world_camera_summary: null,

  battery_mah: null,
  battery_type: null,
  avg_screen_on_hours: null,
  real_world_battery_note: null,
  wired_charging_w: null,
  wireless_charging_w: null,
  reverse_wireless_w: null,
  magsafe_or_qi2: null,
  charge_time_note: null,
  battery_cycle_lifespan: null,
  battery_health_menu: null,
  battery_replacement_cost_try: null,
  charging_heat_note: null,

  frame_material: null,
  back_material: null,
  glass_type: null,
  weight_grams: null,
  thickness_mm: null,
  dimensions_mm: null,
  ip_rating: null,
  water_dust_note: null,
  drop_durability_note: null,
  ergonomics_note: null,

  has_5g: null,
  wifi_version: null,
  bluetooth_version: null,
  has_nfc: null,
  has_uwb: null,
  gps_details: null,
  has_esim: null,
  physical_sim_slots: null,
  dual_sim: null,
  usb_port_type: null,
  usb_data_speed: null,
  fingerprint_type: null,
  face_unlock_type: null,
  stereo_speakers: null,
  microphone_note: null,
  haptics_motor: null,
  gaming_features: null,
  desktop_mode: null,
  ai_system_features: null,
  accessory_ecosystem: null,

  spec_source: "Üretici Teknik Dokümanı",
  verified_at: VERIFIED_AT,
};

export function computeScores(
  phone: Omit<PhoneFullRecord, "scores">
): ValueScores {
  const s = phone.specs;
  const sw = phone.software_support;

  // Performance index derived from verified Geekbench 6 / AnTuTu or segment baseline
  const gbMulti = phone.benchmarks.find(
    (b) => b.suite_name === "Geekbench" && b.metric_name.toLowerCase().includes("multi")
  )?.score;
  const antutu = phone.benchmarks.find((b) => b.suite_name === "AnTuTu");

  let perfScore = 60;
  if (gbMulti) {
    perfScore = Math.min(99, Math.max(35, Math.round((gbMulti / 11500) * 98)));
  } else if (antutu) {
    const normMax = antutu.suite_version.includes("11") || antutu.suite_version.includes("12") ? 3800000 : 2800000;
    perfScore = Math.min(98, Math.max(35, Math.round((antutu.score / normMax) * 96)));
  } else {
    const segBase: Record<PhoneSegment, number> = {
      entry: 38,
      budget: 50,
      midrange: 64,
      upper_midrange: 76,
      flagship: 88,
      ultra_flagship: 95,
      gaming: 93,
      foldable: 88,
    };
    perfScore = segBase[phone.segment] ?? 65;
  }

  // Screen bonus
  const hz = s.refresh_rate_hz ?? 60;
  const isOled = (s.panel_type ?? "").toLowerCase().includes("oled") || (s.panel_type ?? "").toLowerCase().includes("amoled");
  const screenScore = Math.min(
    99,
    45 + (isOled ? 25 : 8) + (hz >= 144 ? 18 : hz >= 120 ? 15 : hz >= 90 ? 8 : 0) + ((s.peak_brightness_nits ?? 0) >= 2000 ? 10 : 4)
  );

  // Gaming score: considers FPS ceiling, vapor chamber, Hz, GPU/SoC
  const has120Game = phone.gaming.some((g) => g.supported_fps_options.includes(120) || g.supported_fps_options.includes(144));
  const gaming = Math.min(
    99,
    Math.max(
      32,
      Math.round(
        perfScore * 0.55 +
          (hz >= 120 ? 18 : hz >= 90 ? 10 : 4) +
          (s.has_vapor_chamber ? 10 : 3) +
          (s.gpu_ray_tracing ? 7 : 0) +
          (has120Game ? 8 : 2)
      )
    )
  );

  // Camera score
  let camera = 62;
  if (phone.camera_result) {
    const cr = phone.camera_result;
    const vals = [cr.daylight_rating, cr.low_light_rating, cr.portrait_rating, cr.zoom_rating, cr.video_rating].filter(
      (v): v is number => typeof v === "number"
    );
    if (vals.length > 0) {
      camera = Math.min(99, Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10));
    }
  } else {
    camera = Math.min(
      95,
      46 +
        (s.main_camera_ois ? 14 : 0) +
        (s.periscope_camera ? 16 : s.telephoto_camera ? 10 : 0) +
        (s.ultrawide_camera ? 6 : 0) +
        (s.prores_or_log_video ? 8 : 0) +
        ((s.main_camera_mp ?? 0) >= 48 ? 6 : 2)
    );
  }

  // Battery score
  const mah = s.battery_mah ?? 4200;
  const sot = s.avg_screen_on_hours ?? (mah >= 5500 ? 9.5 : mah >= 4800 ? 8.2 : mah >= 4000 ? 7.0 : 5.8);
  const chargeW = s.wired_charging_w ?? 20;
  const battery = Math.min(
    99,
    Math.max(
      40,
      Math.round(
        Math.min(48, (mah / 6000) * 44) +
          Math.min(34, (sot / 11) * 34) +
          Math.min(18, (chargeW / 120) * 18)
      )
    )
  );

  // Longevity score
  const eol = sw.expected_eol_year ?? phone.release_year + (sw.security_update_years ?? 3);
  const remainingYears = Math.max(0, eol - 2026);
  const longevity = Math.min(
    99,
    Math.max(
      30,
      Math.round(
        32 +
          Math.min(38, remainingYears * 7.5) +
          (s.ip_rating?.includes("68") || s.ip_rating?.includes("69") ? 12 : s.ip_rating ? 6 : 0) +
          (perfScore >= 80 ? 15 : perfScore >= 60 ? 9 : 4)
      )
    )
  );

  // Daily smoothness score
  const daily = Math.min(99, Math.round(perfScore * 0.4 + screenScore * 0.3 + battery * 0.18 + longevity * 0.12));

  // Premium build & ecosystem score
  const mat = `${s.frame_material ?? ""} ${s.back_material ?? ""}`.toLowerCase();
  const premium = Math.min(
    99,
    Math.round(
      screenScore * 0.28 +
        camera * 0.25 +
        perfScore * 0.2 +
        (mat.includes("titanyum") || mat.includes("çelik") ? 16 : mat.includes("alüminyum") ? 12 : 5) +
        (s.wireless_charging_w ? 6 : 0) +
        (s.ip_rating?.includes("68") ? 5 : 2)
    )
  );

  // Price/Performance ONLY when a verified TR new price exists
  const verifiedNewPrice = phone.prices
    .filter((p) => p.market_category === "new_tr" && p.verification_status === "verified")
    .sort((a, b) => a.price_try - b.price_try)[0]?.price_try;

  let overall_fp: number | null = null;
  if (verifiedNewPrice && verifiedNewPrice > 0) {
    const utility = daily * 0.32 + battery * 0.22 + camera * 0.22 + gaming * 0.14 + longevity * 0.1;
    // Price penalty normalized across Turkish 2026 market (12k TL to 130k TL)
    const priceFactor = Math.log10(verifiedNewPrice / 8000); // ~0.18 at 12k, ~0.6 at 32k, ~1.15 at 113k
    const rawFp = (utility / Math.max(0.48, priceFactor * 0.92)) * 0.85;
    overall_fp = Math.min(98, Math.max(38, Math.round(rawFp)));
  }

  return { daily, gaming, camera, premium, longevity, battery, overall_fp };
}

export function buildPhoneRecord(input: RawPhoneInput): PhoneFullRecord {
  const brand = BRANDS_SEED.find((b) => b.slug === input.brand_slug);
  if (!brand) {
    throw new Error(`Unknown brand slug: ${input.brand_slug}`);
  }
  const id = `phone-${input.slug}`;
  const fullSpecs: PhoneSpecs = {
    ...EMPTY_SPECS,
    ...input.specs,
    spec_source: input.specs.spec_source ?? input.data_source,
    verified_at: input.specs.verified_at ?? VERIFIED_AT,
  };

  const sw: SoftwareSupport = {
    os_upgrade_years: input.software_support.os_upgrade_years ?? null,
    security_update_years: input.software_support.security_update_years ?? null,
    expected_eol_year: input.software_support.expected_eol_year ?? null,
    still_supported: input.software_support.still_supported ?? true,
    official_policy_note: input.software_support.official_policy_note ?? null,
    source_url: input.software_support.source_url ?? null,
    verified_at: input.software_support.verified_at ?? VERIFIED_AT,
  };

  const base: Omit<PhoneFullRecord, "scores"> = {
    id,
    brand_id: brand.id,
    brand_slug: brand.slug,
    brand_name: brand.name,
    slug: input.slug,
    name: input.name,
    series: input.series ?? null,
    model_code: input.model_code ?? null,
    release_date: input.release_date ?? null,
    release_year: input.release_year,
    production_status: input.production_status ?? "active",
    segment: input.segment,
    os_family: input.os_family,
    initial_os_version: input.initial_os_version ?? null,
    current_os_version: input.current_os_version ?? null,
    launch_msrp_usd: input.launch_msrp_usd ?? null,
    launch_price_tr_try: input.launch_price_tr_try ?? null,
    tr_vs_global_differences: input.tr_vs_global_differences ?? null,
    official_tr_sold: input.official_tr_sold ?? true,
    image_url: input.image_url ?? null,
    accent_finish: input.accent_finish ?? "#3f3f46",
    summary_tr: input.summary_tr,
    data_source: input.data_source,
    verified_at: VERIFIED_AT,
    specs: fullSpecs,
    software_support: sw,
    variants: input.variants.map((v, idx) => ({
      ...v,
      id: `${id}-var-${idx + 1}`,
      phone_model_id: id,
    })),
    prices: (input.prices ?? []).map((p, idx) => ({
      ...p,
      id: `${id}-price-${idx + 1}`,
      phone_model_id: id,
    })),
    price_history: (input.price_history ?? []).map((h, idx) => ({
      ...h,
      id: `${id}-hist-${idx + 1}`,
      phone_model_id: id,
    })),
    benchmarks: (input.benchmarks ?? []).map((b, idx) => ({
      ...b,
      id: `${id}-bench-${idx + 1}`,
      phone_model_id: id,
    })),
    gaming: (input.gaming ?? []).map((g, idx) => ({
      ...g,
      id: `${id}-game-${idx + 1}`,
      phone_model_id: id,
    })),
    camera_result: input.camera_result ?? null,
  };

  return {
    ...base,
    scores: computeScores(base),
  };
}
