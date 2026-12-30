import { NextResponse } from "next/server";
import { z } from "zod";
import { registerUser } from "@/lib/auth/session";

const RegisterSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi girin."),
  password: z.string().min(8, "Şifre en az 8 karakter olmalıdır."),
  full_name: z.string().min(2, "Ad soyad en az 2 karakter olmalıdır.").max(80),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Geçersiz kayıt verisi." }, { status: 400 });
    }
    const result = await registerUser(parsed.data.email, parsed.data.password, parsed.data.full_name);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Kayıt tamamlanamadı." }, { status: 400 });
  }
}
