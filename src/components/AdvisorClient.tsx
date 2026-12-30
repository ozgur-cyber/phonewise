"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Cpu, Send, Sparkles } from "lucide-react";

const SAMPLE_PROMPTS = [
  "iPhone 15 Pro kullanıyorum, Standoff 2'yi 120 FPS oynuyorum. iPhone 17 Pro Max'e geçmeye değer mi?",
  "50 bin TL bütçem var, kamera ve oyun performansı istiyorum. Bana telefon öner.",
  "Telefonum çok ısınıyor ve şarjı çabuk bitiyor. Yeni telefon almak zorunda mıyım?",
  "Samsung Galaxy S26 Ultra mı iPhone 17 Pro Max mi?",
  "Yurt dışı telefon almak 2026'da mantıklı mı?",
];

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  mode?: "ai_llm" | "rule_based_not_ai";
  notice?: string;
  referencedSlugs?: string[];
}

export function AdvisorClient() {
  const [status, setStatus] = useState<{
    ai_configured: boolean;
    provider: string;
    model: string | null;
  } | null>(null);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useDeterministicFallback, setUseDeterministicFallback] = useState(true);

  useEffect(() => {
    fetch("/api/advisor/chat")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => null);
  }, []);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 3 || loading) return;
    setTurns((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/advisor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          allow_rule_based_fallback: useDeterministicFallback,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Yanıt alınamadı.");
        return;
      }
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          mode: data.mode,
          notice: data.notice,
          referencedSlugs: data.referenced_slugs,
        },
      ]);
    } catch {
      setError("Ağ hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest API Status Banner */}
      {status && !status.ai_configured ? (
        <div className="rounded-2xl p-5 border bg-amber-500/8 border-amber-500/30 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <h2 className="font-semibold">
                Yapay Zekâ (LLM) API Anahtarı Sunucuda Yapılandırılmadı
              </h2>
              <p className="text-[color:var(--text-secondary)] leading-relaxed">
                PhoneWise asla sahte yapay zekâ varmış gibi davranmaz. Gerçek yapay zekâ danışmanını etkinleştirmek için sunucu ortam dosyasına (<code className="font-mono-num">.env.local</code>) <code className="font-mono-num">GEMINI_API_KEY</code>, <code className="font-mono-num">OPENAI_API_KEY</code> veya <code className="font-mono-num">ANTHROPIC_API_KEY</code> ekleyin.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pl-7">
            <input
              type="checkbox"
              checked={useDeterministicFallback}
              onChange={(e) => setUseDeterministicFallback(e.target.checked)}
              className="accent-[#0071e3]"
            />
            LLM bağlı değilken açıkça etiketlenmiş <strong>Veri Tabanlı Kural Motoru (Yapay Zekâ Değil)</strong> ile veritabanından sorgu yap
          </label>
        </div>
      ) : status?.ai_configured ? (
        <div className="rounded-2xl p-4 border bg-emerald-500/8 border-emerald-500/30 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>
            Gerçek Yapay Zekâ Danışmanı aktif: <strong className="uppercase">{status.provider}</strong> ({status.model}) — yanıtlar yalnızca doğrulanmış PhoneWise veritabanıyla sınırlandırılmıştır.
          </span>
        </div>
      ) : null}

      {/* Sample Questions */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-[color:var(--text-secondary)]">Örnek Sorular (Tıklayarak Sor)</span>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendMessage(q)}
              className="text-left text-xs px-3.5 py-2 rounded-xl surface-card hover:border-[#0071e3]/50 transition-colors cursor-pointer"
            >
              “{q}”
            </button>
          ))}
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 min-h-[340px] flex flex-col justify-between gap-4">
        <div className="space-y-4">
          {turns.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Cpu className="w-7 h-7 mx-auto text-[color:var(--text-secondary)]" />
              <p className="text-sm font-medium">Mevcut telefonunuzu, bütçenizi veya aklınızdaki iki modeli yazın.</p>
              <p className="text-xs text-[color:var(--text-secondary)] max-w-md mx-auto">
                Danışman yalnızca veritabanındaki doğrulanmış teknik verileri, 30 Aralık 2026 fiyatlarını ve 54.258 TL 2026 IMEI harcını baz alır; özellik veya fiyat uydurmaz.
              </p>
            </div>
          ) : (
            turns.map((t, idx) => (
              <div
                key={idx}
                className={
                  t.role === "user"
                    ? "ml-auto max-w-2xl rounded-2xl px-4 py-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#09090b] text-sm"
                    : "mr-auto max-w-3xl rounded-2xl p-4 surface-subtle text-sm space-y-2.5"
                }
              >
                {t.role === "assistant" && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-[#0071e3]">
                      {t.mode === "ai_llm"
                        ? "PhoneWise Yapay Zekâ Danışmanı"
                        : "Veri Tabanlı Kural Motoru (Yapay Zekâ Değil)"}
                    </span>
                  </div>
                )}
                <div className="whitespace-pre-line leading-relaxed text-xs sm:text-sm space-y-1">
                  {t.content.split("\n").map((line, li) => (
                    <p key={li} className={line.trim() === "" ? "h-1.5" : undefined}>
                      {line.split(/(\*\*.*?\*\*)/g).map((seg, si) =>
                        seg.startsWith("**") && seg.endsWith("**") ? (
                          <strong key={si} className="font-semibold text-[color:var(--text-primary)]">
                            {seg.slice(2, -2)}
                          </strong>
                        ) : (
                          <React.Fragment key={si}>{seg}</React.Fragment>
                        )
                      )}
                    </p>
                  ))}
                </div>
                {t.notice && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 border-t border-[color:var(--border-hairline)] pt-2">
                    {t.notice}
                  </p>
                )}
                {t.referencedSlugs && t.referencedSlugs.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.referencedSlugs.map((slug) => (
                      <Link
                        key={slug}
                        href={`/telefon/${slug}`}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-[color:var(--bg-surface)] border border-[color:var(--border-hairline)] hover:border-[#0071e3] font-medium"
                      >
                        İncele: {slug} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {error && (
          <div className="text-xs px-3.5 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex gap-2 pt-2 hairline-t"
        >
          <input
            id="advisor-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Sorunuzu yazın (ör. 50 bin TL bütçem var, kamera ve oyun istiyorum)..."
            className="flex-1 px-4 py-3 rounded-xl surface-subtle text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
          />
          <button
            type="submit"
            id="advisor-send-btn"
            disabled={loading || input.trim().length < 3}
            className="px-5 py-3 rounded-xl bg-[#0071e3] hover:bg-[#0062c4] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {loading ? "..." : "Sor"}
          </button>
        </form>
      </div>
    </div>
  );
}
