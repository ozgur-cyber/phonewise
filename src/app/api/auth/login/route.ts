import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, loginUser } from "@/lib/auth/session";

const LoginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi girin."),
  password: z.string().min(1, "Şifre gerekli."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Geçersiz giriş bilgisi." }, { status: 400 });
    }
    await loginUser(parsed.data.email, parsed.data.password);
    const user = await getCurrentUser();
    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Giriş başarısız." }, { status: 401 });
  }
}
