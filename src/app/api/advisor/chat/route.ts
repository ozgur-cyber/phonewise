import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getRegulatoryConstants, getUserAccountBundle, listPhones } from "@/lib/db/local-sqlite";
import {
  buildGroundedContext,
  callConfiguredLlm,
  getAdvisorProviderStatus,
  runDeterministicDataLookup,
} from "@/lib/engines/advisor-engine";

const ChatSchema = z.object({
  message: z.string().min(3, "Lütfen en az 3 karakterlik bir soru yazın.").max(1500),
  allow_rule_based_fallback: z.boolean().default(true),
});

export async function GET() {
  return NextResponse.json(getAdvisorProviderStatus());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ChatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Geçersiz istek." }, { status: 400 });
    }

    const phones = listPhones();
    const regulatory = getRegulatoryConstants();
    const user = await getCurrentUser();
    let userDeviceName: string | null = null;
    if (user) {
      const bundle = getUserAccountBundle(user.id);
      const current = bundle.devices.find((d) => d.is_current);
      if (current) {
        const found = current.phone_slug ? phones.find((p) => p.slug === current.phone_slug) : null;
        userDeviceName = found?.name || current.custom_device_name || null;
      }
    }

    const status = getAdvisorProviderStatus();

    if (status.ai_configured) {
      const grounded = buildGroundedContext(parsed.data.message, phones, regulatory, userDeviceName);
      const llmRes = await callConfiguredLlm(parsed.data.message, grounded);
      return NextResponse.json({
        mode: "ai_llm",
        ai_configured: true,
        provider: llmRes.provider,
        model: llmRes.model,
        answer: llmRes.answer,
        referenced_slugs: [],
      });
    }

    // Dürüstlük Kuralı (Bölüm 14): API yapılandırılmamışsa sahte yapay zekâ varmış gibi davranma!
    if (!parsed.data.allow_rule_based_fallback) {
      return NextResponse.json(
        {
          mode: "unconfigured",
          ai_configured: false,
          error:
            "Yapay Zekâ API anahtarı (GEMINI_API_KEY, OPENAI_API_KEY veya ANTHROPIC_API_KEY) sunucuda yapılandırılmamış. Sahte yapay zekâ yanıtı üretilmiyor.",
        },
        { status: 503 }
      );
    }

    const deterministic = runDeterministicDataLookup(parsed.data.message, phones, regulatory);
    return NextResponse.json({
      mode: "rule_based_not_ai",
      ai_configured: false,
      provider: "none",
      model: null,
      notice:
        "Sunucuda LLM API anahtarı yapılandırılmadığı için bu yanıt YAPAY ZEKÂ DEĞİLDİR; yalnızca PhoneWise doğrulama veritabanındaki kural tabanlı sorgu motoru tarafından üretilmiştir.",
      answer: deterministic.answer,
      referenced_slugs: deterministic.referenced_slugs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Danışman yanıtı alınamadı." },
      { status: 500 }
    );
  }
}
