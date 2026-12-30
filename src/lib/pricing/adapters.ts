import { PRICE_SOURCES } from "@/lib/data/brands-and-reference";

export interface AdapterHealthResult {
  code: string;
  name: string;
  base_url: string;
  source_type: string;
  status: "healthy" | "standby" | "blocked_robots" | "degraded" | "error";
  robots_checked: boolean;
  robots_allows_crawl: boolean | null;
  policy_note: string;
  checked_at: string;
  latency_ms: number | null;
  error_message: string | null;
}

export interface PriceSourceAdapter {
  code: string;
  name: string;
  baseUrl: string;
  sourceType: string;
  policyNote: string;
  allowAutomatedFetch: boolean;
  checkHealth(): Promise<AdapterHealthResult>;
}

async function checkRobotsTxt(baseUrl: string, userAgent: string, timeoutMs: number): Promise<{
  reachable: boolean;
  allowsRoot: boolean | null;
  latencyMs: number;
  error: string | null;
}> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/robots.txt`, {
      method: "GET",
      headers: { "User-Agent": userAgent },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return { reachable: false, allowsRoot: null, latencyMs, error: `HTTP ${res.status}` };
    }
    const text = await res.text();
    // Conservative check for wildcard Disallow: /
    const lines = text.split(/\r?\n/).map((l) => l.trim());
    let inWildcard = false;
    let disallowsAll = false;
    for (const line of lines) {
      if (line.toLowerCase().startsWith("user-agent:")) {
        inWildcard = line.split(":")[1]?.trim() === "*";
      } else if (inWildcard && line.toLowerCase() === "disallow: /") {
        disallowsAll = true;
      }
    }
    return { reachable: true, allowsRoot: !disallowsAll, latencyMs, error: null };
  } catch (err) {
    return {
      reachable: false,
      allowsRoot: null,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Ağ hatası",
    };
  } finally {
    clearTimeout(timer);
  }
}

const DISALLOWED_TOS_CODES = new Set(["sahibinden", "letgo", "dolap"]);

export function getRegisteredPriceAdapters(): PriceSourceAdapter[] {
  const liveEnabled = process.env.PRICE_ADAPTER_LIVE_ENABLED === "true";
  const userAgent =
    process.env.PRICE_ADAPTER_USER_AGENT ||
    "PhoneWisePriceVerifier/1.0 (+https://phonewise.app/veri-politikasi)";
  const timeoutMs = Number(process.env.PRICE_ADAPTER_TIMEOUT_MS || 5000);

  return PRICE_SOURCES.map((src) => ({
    code: src.code,
    name: src.name,
    baseUrl: src.base_url,
    sourceType: src.source_type,
    policyNote: src.robots_policy_note,
    allowAutomatedFetch: !DISALLOWED_TOS_CODES.has(src.code) && src.source_type !== "manual",
    async checkHealth(): Promise<AdapterHealthResult> {
      const checkedAt = new Date().toISOString();
      if (src.source_type === "manual") {
        return {
          code: src.code,
          name: src.name,
          base_url: src.base_url,
          source_type: src.source_type,
          status: "healthy",
          robots_checked: false,
          robots_allows_crawl: true,
          policy_note: src.robots_policy_note,
          checked_at: checkedAt,
          latency_ms: 0,
          error_message: null,
        };
      }

      if (DISALLOWED_TOS_CODES.has(src.code)) {
        return {
          code: src.code,
          name: src.name,
          base_url: src.base_url,
          source_type: src.source_type,
          status: "blocked_robots",
          robots_checked: true,
          robots_allows_crawl: false,
          policy_note: src.robots_policy_note,
          checked_at: checkedAt,
          latency_ms: null,
          error_message: "Kullanım şartları ve robots.txt koruması nedeniyle otomatik scraping kapalı; yalnızca manuel doğrulama kabul edilir.",
        };
      }

      if (!liveEnabled) {
        return {
          code: src.code,
          name: src.name,
          base_url: src.base_url,
          source_type: src.source_type,
          status: "standby",
          robots_checked: false,
          robots_allows_crawl: null,
          policy_note: src.robots_policy_note,
          checked_at: checkedAt,
          latency_ms: null,
          error_message: "PRICE_ADAPTER_LIVE_ENABLED=false — canlı HTTP kontrolü beklemede (kayıtlı doğrulanmış veriler kullanılıyor).",
        };
      }

      const probe = await checkRobotsTxt(src.base_url, userAgent, timeoutMs);
      if (!probe.reachable) {
        return {
          code: src.code,
          name: src.name,
          base_url: src.base_url,
          source_type: src.source_type,
          status: "error",
          robots_checked: true,
          robots_allows_crawl: null,
          policy_note: src.robots_policy_note,
          checked_at: checkedAt,
          latency_ms: probe.latencyMs,
          error_message: probe.error,
        };
      }

      return {
        code: src.code,
        name: src.name,
        base_url: src.base_url,
        source_type: src.source_type,
        status: probe.allowsRoot === false ? "blocked_robots" : "healthy",
        robots_checked: true,
        robots_allows_crawl: probe.allowsRoot,
        policy_note: src.robots_policy_note,
        checked_at: checkedAt,
        latency_ms: probe.latencyMs,
        error_message: probe.allowsRoot === false ? "robots.txt kök taramaya kapalı" : null,
      };
    },
  }));
}

/**
 * Tüm kaynak adaptörlerini birbirinden izole çalıştırır (Promise.allSettled).
 * Bir kaynağın çökmesi veya zaman aşımına uğraması sistemi asla durdurmaz.
 */
export async function runIsolatedAdapterHealthChecks(): Promise<AdapterHealthResult[]> {
  const adapters = getRegisteredPriceAdapters();
  const settled = await Promise.allSettled(adapters.map((a) => a.checkHealth()));
  return settled.map((res, idx) => {
    if (res.status === "fulfilled") return res.value;
    const a = adapters[idx];
    return {
      code: a.code,
      name: a.name,
      base_url: a.baseUrl,
      source_type: a.sourceType,
      status: "error",
      robots_checked: false,
      robots_allows_crawl: null,
      policy_note: a.policyNote,
      checked_at: new Date().toISOString(),
      latency_ms: null,
      error_message: res.reason instanceof Error ? res.reason.message : "Bilinmeyen adaptör hatası",
    };
  });
}
