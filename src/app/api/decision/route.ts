import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { listPhones, saveUserRecommendation } from "@/lib/db/local-sqlite";
import { generateDecisionReport } from "@/lib/engines/decision-engine";
import type { DecisionWizardInput } from "@/types/phone";

const WizardSchema = z.object({
  has_current_phone: z.boolean(),
  current_phone_slug: z.string().nullable(),
  current_phone_custom_name: z.string().optional(),
  current_ram_gb: z.number().min(1).max(32).default(8),
  current_storage_gb: z.number().min(16).max(2048).default(128),
  years_owned: z.number().min(0).max(15).default(2),
  battery_health_pct: z.number().min(20).max(100).default(85),
  daily_screen_hours: z.number().min(0.5).max(18).default(5),
  satisfaction: z.enum(["high", "medium", "low"]).default("medium"),
  issues: z.array(z.string()).default([]),
  physical_damage_severity: z.enum(["none", "minor_cosmetic", "cracked_screen", "major_fault"]).default("none"),
  usage_scenarios: z.array(z.string()).default([]),
  usage_intensity: z.enum(["occasional", "1_2h", "3_5h", "5_8h", "8h_plus"]).default("3_5h"),
  max_budget_try: z.number().min(5000).max(500000),
  ideal_budget_try: z.number().min(5000).max(500000),
  payment_method: z.enum(["cash", "installment", "undecided"]).default("undecided"),
  will_sell_current: z.boolean().default(false),
  will_trade_in: z.boolean().default(false),
  max_additional_cash_try: z.number().min(0).max(500000).default(0),
  budget_philosophy: z.enum(["protect_budget", "best_fp", "premium", "long_term"]).default("best_fp"),
  priorities: z.record(z.string(), z.number().min(1).max(5)).default({}),
  preferred_os: z.enum(["iOS", "Android", "any"]).default("any"),
  willing_to_leave_ecosystem: z.boolean().default(true),
  ecosystem_devices: z.array(z.string()).default([]),
  open_to_brand_switch: z.boolean().default(true),
  liked_brands: z.array(z.string()).default([]),
  disliked_brands: z.array(z.string()).default([]),
  consider_used: z.boolean().default(false),
  consider_refurbished: z.boolean().default(false),
  consider_abroad: z.boolean().default(false),
  save_to_account: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = WizardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz test verisi.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { save_to_account, ...wizardInput } = parsed.data;
    const phones = listPhones();
    const report = generateDecisionReport(wizardInput as DecisionWizardInput, phones);

    let savedId: string | null = null;
    if (save_to_account) {
      const user = await getCurrentUser();
      if (user) {
        const saved = saveUserRecommendation(user.id, {
          verdict_code: report.verdict_code,
          verdict_title: report.verdict_title,
          current_phone_slug: wizardInput.current_phone_slug,
          recommended_phone_slug: report.top_recommendations[0]?.phone.slug ?? null,
          wizard_input: wizardInput,
          report_snapshot: report,
        });
        savedId = saved.id;
      }
    }

    return NextResponse.json({ report, saved_id: savedId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Karar raporu oluşturulamadı." },
      { status: 500 }
    );
  }
}
