import { NextResponse } from "next/server";
import { getBackendMode, getCurrentUser } from "@/lib/auth/session";
import { getDb, hashPassword } from "@/lib/db/local-sqlite";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const action = body.action as string;

  if (action === "verify_email") {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    if (getBackendMode() === "local_sqlite") {
      const db = getDb();
      db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(user.id);
      return NextResponse.json({ ok: true, message: "E-posta doğrulaması (yerel mod) tamamlandı." });
    }
    return NextResponse.json({ ok: true, message: "Supabase modunda e-postanıza gelen doğrulama bağlantısını kullanın." });
  }

  if (action === "request_password_reset") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email) return NextResponse.json({ error: "E-posta gerekli." }, { status: 400 });
    if (getBackendMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase!.auth.resetPasswordForEmail(email);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, message: "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi." });
    }
    const db = getDb();
    const row = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: string } | undefined;
    if (row && body.new_password && String(body.new_password).length >= 8) {
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(String(body.new_password)), row.id);
      return NextResponse.json({ ok: true, message: "Şifreniz yerel veritabanında güncellendi. Yeni şifrenizle giriş yapabilirsiniz." });
    }
    return NextResponse.json({
      ok: true,
      message: "Yerel SQLite modunda SMTP bağlı değildir; yeni şifre alanını doldurarak şifrenizi doğrudan güncelleyebilirsiniz (Supabase modunda e-posta bağlantısı gönderilir).",
    });
  }

  return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
}
