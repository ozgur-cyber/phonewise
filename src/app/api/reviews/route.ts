import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createReview, getPhoneBySlug } from "@/lib/db/local-sqlite";

const ReviewSchema = z.object({
  phone_slug: z.string().min(2),
  variant_label: z.string().min(2).max(80),
  ownership_months: z.number().int().min(0).max(120),
  usage_scenario: z.string().min(3).max(120),
  title: z.string().min(5, "Başlık en az 5 karakter olmalıdır.").max(120),
  body: z.string().min(20, "Gerçek deneyiminizi en az 20 karakterle açıklayın.").max(2000),
  rating_overall: z.number().min(1).max(5),
  rating_battery: z.number().min(1).max(5).nullable().optional(),
  rating_thermals: z.number().min(1).max(5).nullable().optional(),
  rating_camera: z.number().min(1).max(5).nullable().optional(),
  rating_gaming: z.number().min(1).max(5).nullable().optional(),
  rating_software: z.number().min(1).max(5).nullable().optional(),
  rating_service: z.number().min(1).max(5).nullable().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Gerçek kullanıcı yorumu yazmak için giriş yapmalısınız." }, { status: 401 });
  }
  try {
    const body = await request.json();
    const parsed = ReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Geçersiz yorum verisi." }, { status: 400 });
    }
    const phone = getPhoneBySlug(parsed.data.phone_slug);
    if (!phone) {
      return NextResponse.json({ error: "Telefon bulunamadı." }, { status: 404 });
    }
    const review = createReview({
      ...parsed.data,
      user_id: user.id,
      author_name: user.full_name,
      phone_model_id: phone.id,
    });
    return NextResponse.json(
      {
        review,
        message: "Yorumunuz kaydedildi. Moderasyon onayından sonra tüm kullanıcılara görünür olacaktır.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Yorum kaydedilemedi." }, { status: 500 });
  }
}
