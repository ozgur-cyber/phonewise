import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createPriceAlert,
  deletePriceAlert,
  getUserAccountBundle,
  saveUserBudget,
  saveUserComparison,
  saveUserDevice,
  toggleFavorite,
} from "@/lib/db/local-sqlite";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  }
  const bundle = getUserAccountBundle(user.id);
  return NextResponse.json({ user, ...bundle });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Bu işlem için giriş yapmanız gerekiyor." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = body.action as string;

    if (action === "toggle_favorite") {
      const slug = String(body.phone_slug || "").trim();
      if (!slug) return NextResponse.json({ error: "Telefon seçilmedi." }, { status: 400 });
      return NextResponse.json(toggleFavorite(user.id, slug));
    }

    if (action === "add_alert") {
      const slug = String(body.phone_slug || "").trim();
      const targetPrice = Number(body.target_price_try);
      const marketCategory = String(body.market_category || "new_tr");
      if (!slug || !targetPrice || targetPrice < 1000) {
        return NextResponse.json({ error: "Geçerli bir model ve hedef fiyat girin." }, { status: 400 });
      }
      return NextResponse.json({ alert: createPriceAlert(user.id, slug, targetPrice, marketCategory) }, { status: 201 });
    }

    if (action === "delete_alert") {
      deletePriceAlert(user.id, String(body.alert_id || ""));
      return NextResponse.json({ ok: true });
    }

    if (action === "save_device") {
      const dev = saveUserDevice(user.id, {
        phone_slug: body.phone_slug || null,
        custom_device_name: body.custom_device_name || null,
        ram_gb: body.ram_gb ? Number(body.ram_gb) : null,
        storage_gb: body.storage_gb ? Number(body.storage_gb) : null,
        purchase_year: body.purchase_year ? Number(body.purchase_year) : null,
        battery_health_pct: body.battery_health_pct ? Number(body.battery_health_pct) : null,
        daily_screen_hours: body.daily_screen_hours ? Number(body.daily_screen_hours) : null,
        is_current: body.is_current !== false,
        notes: body.notes || null,
      });
      return NextResponse.json({ device: dev }, { status: 201 });
    }

    if (action === "save_budget") {
      const maxBudget = Number(body.max_budget_try);
      if (!maxBudget || maxBudget < 5000) {
        return NextResponse.json({ error: "Geçerli bir maksimum bütçe girin." }, { status: 400 });
      }
      const budget = saveUserBudget(user.id, {
        title: String(body.title || "Bütçe Planım"),
        ideal_budget_try: body.ideal_budget_try ? Number(body.ideal_budget_try) : null,
        max_budget_try: maxBudget,
        payment_method: body.payment_method || "undecided",
        will_sell_current: Boolean(body.will_sell_current),
        max_additional_cash_try: body.max_additional_cash_try ? Number(body.max_additional_cash_try) : null,
      });
      return NextResponse.json({ budget }, { status: 201 });
    }

    if (action === "save_comparison") {
      const slugs = Array.isArray(body.phone_slugs) ? body.phone_slugs.map(String) : [];
      if (slugs.length < 2) {
        return NextResponse.json({ error: "En az 2 telefon seçmelisiniz." }, { status: 400 });
      }
      const cmp = saveUserComparison(
        user.id,
        String(body.title || `${slugs.length} Telefon Karşılaştırması`),
        slugs,
        body.weights || {}
      );
      return NextResponse.json({ comparison: cmp }, { status: 201 });
    }

    return NextResponse.json({ error: "Tanımsız işlem." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "İşlem başarısız." }, { status: 500 });
  }
}
