import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getPhoneBySlug, getRegulatoryConstants, listReviewsForPhone } from "@/lib/db/local-sqlite";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const phone = getPhoneBySlug(slug);
  if (!phone) {
    return NextResponse.json({ error: "Telefon bulunamadı." }, { status: 404 });
  }
  const user = await getCurrentUser();
  const reviews = listReviewsForPhone(slug, user?.id, user?.role === "admin");
  const regulatory = getRegulatoryConstants();
  return NextResponse.json({ phone, reviews, regulatory });
}
