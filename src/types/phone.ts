export type Locale = "tr" | "en";

export type ProductionStatus = "active" | "discontinued" | "upcoming" | "limited_stock";
export type PhoneSegment =
  | "entry"
  | "budget"
  | "midrange"
  | "upper_midrange"
  | "flagship"
  | "ultra_flagship"
  | "gaming"
  | "foldable";

export type MarketCategory = "new_tr" | "used_tr" | "refurbished" | "abroad";

export type VerificationStatus = "verified" | "stale" | "unverified" | "estimated";

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  website_url: string;
  official_tr_service: boolean;
  ecosystem_name: string | null;
  logo_monogram: string;
  display_order: number;
}

export interface PhoneVariant {
  id: string;
  phone_model_id: string;
  sku: string | null;
  ram_gb: number | null;
  storage_gb: number;
  color_name: string | null;
  region_variant: "TR" | "Global" | "EU" | "US" | "CN" | "JP";
  sim_config: string | null;
  is_default: boolean;
}

export interface PhoneSpecs {
  // İşlemci ve Performans
  chipset: string | null;
  cpu_architecture: string | null;
  cpu_core_count: number | null;
  cpu_cores_detail: string | null;
  process_node_nm: string | null;
  max_clock_ghz: number | null;
  gpu_model: string | null;
  gpu_ray_tracing: boolean | null;
  npu_ai_features: string | null;
  ram_options_gb: number[] | null;
  ram_type: string | null;
  ram_bandwidth: string | null;
  storage_options_gb: number[] | null;
  storage_type: string | null;
  cooling_system: string | null;
  has_vapor_chamber: boolean | null;
  thermal_throttling_note: string | null;
  sustained_performance_note: string | null;

  // Ekran
  screen_size_inches: number | null;
  resolution_px: string | null;
  ppi: number | null;
  panel_type: string | null;
  refresh_rate_hz: number | null;
  variable_refresh_rate: string | null;
  hdr_support: string | null;
  peak_brightness_nits: number | null;
  typical_brightness_nits: number | null;
  color_accuracy_note: string | null;
  screen_protection: string | null;
  touch_sampling_hz: number | null;
  always_on_display: boolean | null;
  screen_to_body_ratio: number | null;

  // Kamera
  main_camera_mp: number | null;
  main_camera_sensor: string | null;
  main_camera_sensor_size: string | null;
  main_camera_aperture: string | null;
  main_camera_ois: boolean | null;
  main_camera_eis: boolean | null;
  ultrawide_camera: string | null;
  telephoto_camera: string | null;
  periscope_camera: string | null;
  optical_zoom_x: number | null;
  digital_zoom_x: number | null;
  front_camera: string | null;
  video_recording_modes: string | null;
  hdr_video_support: string | null;
  prores_or_log_video: string | null;
  night_mode_note: string | null;
  portrait_mode_note: string | null;
  ai_camera_features: string | null;
  real_world_camera_summary: string | null;

  // Batarya ve Şarj
  battery_mah: number | null;
  battery_type: string | null;
  avg_screen_on_hours: number | null;
  real_world_battery_note: string | null;
  wired_charging_w: number | null;
  wireless_charging_w: number | null;
  reverse_wireless_w: number | null;
  magsafe_or_qi2: string | null;
  charge_time_note: string | null;
  battery_cycle_lifespan: string | null;
  battery_health_menu: boolean | null;
  battery_replacement_cost_try: number | null;
  charging_heat_note: string | null;

  // Tasarım ve Dayanıklılık
  frame_material: string | null;
  back_material: string | null;
  glass_type: string | null;
  weight_grams: number | null;
  thickness_mm: number | null;
  dimensions_mm: string | null;
  ip_rating: string | null;
  water_dust_note: string | null;
  drop_durability_note: string | null;
  ergonomics_note: string | null;

  // Bağlantı ve Diğer Özellikler
  has_5g: boolean | null;
  wifi_version: string | null;
  bluetooth_version: string | null;
  has_nfc: boolean | null;
  has_uwb: boolean | null;
  gps_details: string | null;
  has_esim: boolean | null;
  physical_sim_slots: number | null;
  dual_sim: boolean | null;
  usb_port_type: string | null;
  usb_data_speed: string | null;
  fingerprint_type: string | null;
  face_unlock_type: string | null;
  stereo_speakers: boolean | null;
  microphone_note: string | null;
  haptics_motor: string | null;
  gaming_features: string | null;
  desktop_mode: string | null;
  ai_system_features: string | null;
  accessory_ecosystem: string | null;

  spec_source: string;
  verified_at: string;
}

export interface SoftwareSupport {
  os_upgrade_years: number | null;
  security_update_years: number | null;
  expected_eol_year: number | null;
  still_supported: boolean;
  official_policy_note: string | null;
  source_url: string | null;
  verified_at: string;
}

export interface PhonePriceEntry {
  id: string;
  phone_model_id: string;
  variant_label: string;
  market_category: MarketCategory;
  sub_category: string;
  warranty_label: string | null;
  condition_label: string | null;
  price_try: number;
  original_currency: string;
  original_amount: number | null;
  price_min_try: number | null;
  price_max_try: number | null;
  source_code: string;
  source_name: string;
  seller_name: string | null;
  seller_type: "official" | "authorized_retailer" | "marketplace_seller" | "refurbisher" | "individual";
  stock_status: "in_stock" | "limited" | "out_of_stock" | "preorder" | "unknown";
  shipping_info: string | null;
  listing_url: string | null;
  // Yenilenmiş
  refurbish_certificate: string | null;
  refurbish_grade: string | null;
  refurbish_battery_note: string | null;
  refurbish_return_policy: string | null;
  // Yurt dışı
  abroad_region: string | null;
  abroad_imei_status: "passport_registered" | "imei_registered" | "unregistered_active" | "registration_required" | null;
  abroad_sim_type: string | null;
  verification_status: VerificationStatus;
  checked_at: string;
  notes_tr: string | null;
  change_30d_pct?: number | null;
  change_6m_pct?: number | null;
}

export interface PriceHistoryPoint {
  id: string;
  phone_model_id: string;
  variant_label: string;
  market_category: MarketCategory;
  price_try: number;
  usd_try_rate: number | null;
  source_name: string;
  source_url: string | null;
  recorded_at: string;
  is_verified: boolean;
}

export interface BenchmarkResult {
  id: string;
  phone_model_id: string;
  suite_name: "AnTuTu" | "Geekbench" | "3DMark" | "GFXBench" | "PCMark";
  suite_version: string;
  metric_name: string;
  score: number;
  unit: string;
  is_estimated: boolean;
  source_name: string;
  source_url: string | null;
  verified_at: string;
}

export interface GamingResult {
  id: string;
  phone_model_id: string;
  game_slug: string;
  game_name: string;
  supported_fps_options: number[];
  max_unlocked_fps: number | null;
  graphics_preset: string;
  ray_tracing_supported: boolean;
  avg_fps: number | null;
  fps_30min: number | null;
  fps_60min: number | null;
  fps_90min: number | null;
  fps_stability_note: string | null;
  peak_temp_c: number | null;
  battery_drain_pct_per_hour: number | null;
  fps_lock_note: string | null;
  is_verified_test: boolean;
  source_name: string;
  source_url: string | null;
  verified_at: string;
}

export interface CameraResult {
  daylight_rating: number | null;
  low_light_rating: number | null;
  portrait_rating: number | null;
  zoom_rating: number | null;
  video_rating: number | null;
  selfie_rating: number | null;
  dxomark_score: number | null;
  dxomark_protocol_version: string | null;
  summary_tr: string | null;
  source_name: string;
  source_url: string | null;
  verified_at: string;
}

export interface ValueScores {
  daily: number;
  gaming: number;
  camera: number;
  premium: number;
  longevity: number;
  battery: number;
  overall_fp: number | null; // null if no verified TR price
}

export interface PhoneFullRecord {
  id: string;
  brand_id: string;
  brand_slug: string;
  brand_name: string;
  slug: string;
  name: string;
  series: string | null;
  model_code: string | null;
  release_date: string | null;
  release_year: number;
  production_status: ProductionStatus;
  segment: PhoneSegment;
  os_family: "iOS" | "Android" | "HarmonyOS";
  initial_os_version: string | null;
  current_os_version: string | null;
  launch_msrp_usd: number | null;
  launch_price_tr_try: number | null;
  tr_vs_global_differences: string | null;
  official_tr_sold: boolean;
  image_url: string | null;
  accent_finish: string;
  summary_tr: string;
  data_source: string;
  verified_at: string;
  specs: PhoneSpecs;
  software_support: SoftwareSupport;
  variants: PhoneVariant[];
  prices: PhonePriceEntry[];
  price_history: PriceHistoryPoint[];
  benchmarks: BenchmarkResult[];
  gaming: GamingResult[];
  camera_result: CameraResult | null;
  scores: ValueScores;
}

export interface GuideArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  reading_minutes: number;
  content_markdown: string;
  related_phone_slugs: string[];
  is_published: boolean;
  author_name: string;
  published_at: string;
  updated_at: string;
}

export interface UserReview {
  id: string;
  user_id: string;
  author_name: string;
  phone_model_id: string;
  phone_slug: string;
  phone_name?: string;
  variant_label: string;
  ownership_months: number;
  usage_scenario: string;
  title: string;
  body: string;
  rating_overall: number;
  rating_battery: number | null;
  rating_thermals: number | null;
  rating_camera: number | null;
  rating_gaming: number | null;
  rating_software: number | null;
  rating_service: number | null;
  moderation_status: "pending" | "approved" | "rejected";
  moderation_note: string | null;
  created_at: string;
}

export interface RegulatoryConstants {
  imei_fee_2026_try: number;
  imei_fee_2025_try: number;
  imei_fee_2027_ydo_projected_try: number;
  imei_2027_ydo_pct: number;
  trt_bandrol_eur: number;
  usd_try_reference: number;
  eur_try_reference: number;
  unregistered_days_limit: number;
  passport_cooldown_years: number;
  application_window_days: number;
  source_name: string;
  verified_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: "user" | "moderator" | "admin";
  locale: Locale;
  email_verified: boolean;
  created_at: string;
}

export interface DecisionWizardInput {
  // Adım 1: Mevcut Telefon
  has_current_phone: boolean;
  current_phone_slug: string | null;
  current_phone_custom_name?: string;
  current_ram_gb: number;
  current_storage_gb: number;
  years_owned: number;
  battery_health_pct: number;
  daily_screen_hours: number;
  satisfaction: "high" | "medium" | "low";
  issues: string[]; // slowing, heating, battery_drain, camera_weak, screen_bad, gaming_fps_drop, physical_damage, no_updates, storage_full
  physical_damage_severity: "none" | "minor_cosmetic" | "cracked_screen" | "major_fault";

  // Adım 2: Kullanım Senaryoları
  usage_scenarios: string[];
  usage_intensity: "occasional" | "1_2h" | "3_5h" | "5_8h" | "8h_plus";

  // Adım 3: Bütçe
  max_budget_try: number;
  ideal_budget_try: number;
  payment_method: "cash" | "installment" | "undecided";
  will_sell_current: boolean;
  will_trade_in: boolean;
  max_additional_cash_try: number;
  budget_philosophy: "protect_budget" | "best_fp" | "premium" | "long_term";

  // Adım 4: Öncelikler (1-5 ağırlık)
  priorities: Record<string, number>;

  // Adım 5: Marka & Ekosistem
  preferred_os: "iOS" | "Android" | "any";
  willing_to_leave_ecosystem: boolean;
  ecosystem_devices: string[];
  open_to_brand_switch: boolean;
  liked_brands: string[];
  disliked_brands: string[];
  consider_used: boolean;
  consider_refurbished: boolean;
  consider_abroad: boolean;
}

export type VerdictCode =
  | "keep_current"
  | "replace_battery"
  | "repair_current"
  | "switch_more_affordable"
  | "upgrade_upper_segment"
  | "buy_new"
  | "wait_for_price_drop"
  | "buy_used"
  | "buy_refurbished"
  | "consider_abroad";

export interface TransitionDimension {
  category: string;
  current_value: string;
  target_value: string;
  impact_level: "high_gain" | "moderate_gain" | "minimal_difference" | "downgrade" | "unverified";
  real_world_explanation: string;
}

export interface DecisionReport {
  generated_at: string;
  verdict_code: VerdictCode;
  verdict_title: string;
  verdict_summary: string;
  verdict_tone: "save_money" | "cautious" | "recommended";
  rationale_points: string[];
  anti_waste_note: string;
  current_phone_analysis: {
    phone_name: string;
    phone_slug: string | null;
    hardware_adequacy_score: number;
    software_support_status: string;
    battery_diagnosis: string;
    performance_diagnosis: string;
    meets_needs: boolean;
    estimated_remaining_years: number;
  } | null;
  top_recommendations: Array<{
    phone: PhoneFullRecord;
    match_score: number;
    verified_price_try: number | null;
    why_recommended: string[];
    tradeoffs: string[];
    within_budget: boolean;
    cheaper_alternative_note: string | null;
  }>;
  transition_analysis: {
    from_name: string;
    to_name: string;
    to_slug: string;
    headline_gain: string;
    is_worth_the_cost: string;
    dimensions: TransitionDimension[];
  } | null;
  financial_analysis: {
    current_resale_estimate_min_try: number | null;
    current_resale_estimate_max_try: number | null;
    target_price_try: number | null;
    net_out_of_pocket_try: number | null;
    battery_repair_alternative_try: number | null;
    price_trend_note: string;
    projected_value_1y_try: number | null;
    projected_value_2y_try: number | null;
    projected_value_3y_try: number | null;
    cost_per_month_over_3y_try: number | null;
    spending_assessment: string;
    estimation_disclaimer: string;
  };
}
