import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb, hashPassword, verifyPassword } from "@/lib/db/local-sqlite";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/phone";

const SESSION_COOKIE = "pw_session";

function getSessionSecret(): string {
  return process.env.LOCAL_SESSION_SECRET || "phonewise-local-dev-session-secret-replace-in-prod-2026";
}

function signToken(payload: string): string {
  const hmac = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${hmac}`;
}

function verifySignedToken(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx === -1) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  try {
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return payload;
    }
  } catch {
    return null;
  }
  return null;
}

export function getBackendMode(): "supabase" | "local_sqlite" {
  return isSupabaseServerConfigured() ? "supabase" : "local_sqlite";
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, locale, email_verified, created_at")
      .eq("id", data.user.id)
      .single();
    if (profile) {
      return {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name || data.user.email?.split("@")[0] || "Kullanıcı",
        role: profile.role || "user",
        locale: profile.locale || "tr",
        email_verified: Boolean(profile.email_verified || data.user.email_confirmed_at),
        created_at: profile.created_at,
      };
    }
    return {
      id: data.user.id,
      email: data.user.email ?? "",
      full_name: (data.user.user_metadata?.full_name as string) || data.user.email?.split("@")[0] || "Kullanıcı",
      role: "user",
      locale: "tr",
      email_verified: Boolean(data.user.email_confirmed_at),
      created_at: data.user.created_at,
    };
  }

  // Yerel SQLite imzalı çerez oturumu
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const payload = verifySignedToken(raw);
  if (!payload) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid: string;
      exp: number;
    };
    if (Date.now() > decoded.exp) return null;
    const db = getDb();
    const row = db
      .prepare("SELECT id, email, full_name, role, locale, email_verified, created_at FROM users WHERE id = ?")
      .get(decoded.uid) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      full_name: String(row.full_name),
      role: String(row.role) as UserProfile["role"],
      locale: (String(row.locale) === "en" ? "en" : "tr"),
      email_verified: Boolean(row.email_verified),
      created_at: String(row.created_at),
    };
  } catch {
    return null;
  }
}

export async function createLocalSessionCookie(userId: string) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 })
  ).toString("base64url");
  const signed = signToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase?.auth.signOut();
  }
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function registerUser(email: string, password: string, fullName: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) throw new Error("Supabase istemcisi başlatılamadı.");
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    if (error) throw new Error(error.message);
    return {
      mode: "supabase" as const,
      user: data.user ? { id: data.user.id, email: normalizedEmail, full_name: fullName.trim() } : null,
      verificationNotice: "E-posta doğrulama bağlantısı adresinize gönderildi. Lütfen gelen kutunuzu kontrol edin.",
    };
  }

  const db = getDb();
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
  if (exists) {
    throw new Error("Bu e-posta adresiyle kayıtlı bir hesap zaten mevcut.");
  }
  const id = `usr-${crypto.randomUUID()}`;
  const verificationToken = crypto.randomBytes(20).toString("hex");
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, locale, email_verified, verification_token, created_at)
    VALUES (?, ?, ?, ?, 'user', 'tr', 0, ?, ?)
  `).run(id, normalizedEmail, hashPassword(password), fullName.trim(), verificationToken, now);

  await createLocalSessionCookie(id);

  return {
    mode: "local_sqlite" as const,
    user: { id, email: normalizedEmail, full_name: fullName.trim() },
    verificationToken,
    verificationNotice:
      "Yerel SQLite modunda gerçek SMTP e-posta sunucusu bağlı değildir; doğrulamayı Hesabım sayfasından tek tıkla tamamlayabilirsiniz.",
  };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) throw new Error("Supabase istemcisi başlatılamadı.");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw new Error("E-posta veya şifre hatalı.");
    return { mode: "supabase" as const, userId: data.user.id };
  }

  const db = getDb();
  const row = db
    .prepare("SELECT id, password_hash FROM users WHERE email = ?")
    .get(normalizedEmail) as { id: string; password_hash: string } | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new Error("E-posta veya şifre hatalı.");
  }

  await createLocalSessionCookie(row.id);
  return { mode: "local_sqlite" as const, userId: row.id };
}
