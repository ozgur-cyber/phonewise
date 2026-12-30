#!/usr/bin/env node
/**
 * PhoneWise — Automated Supabase Project Provisioner & Migration Runner
 *
 * Uses Supabase Management API (https://api.supabase.com/v1) with
 * SUPABASE_ACCESS_TOKEN (Personal Access Token: sbp_...) to:
 *   1. Find existing `phonewise` project or create a new one in `eu-central-1`
 *   2. Wait until project status reaches ACTIVE_HEALTHY
 *   3. Execute SQL migrations 001..004 via /database/query
 *   4. Retrieve public URL and anon/publishable key (NEVER prints secrets)
 *   5. Write public connection variables to .env.local (preserving other vars)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const API_BASE = "https://api.supabase.com/v1";
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;

if (!TOKEN) {
  console.error("[supabase:provision] Missing SUPABASE_ACCESS_TOKEN environment variable.");
  console.error("Create a Personal Access Token at https://supabase.com/dashboard/account/tokens");
  process.exit(1);
}

const PROJECT_NAME = process.env.SUPABASE_PROJECT_NAME || "phonewise";
const REGION = process.env.SUPABASE_REGION || "eu-central-1";
const TARGET_REF = process.env.SUPABASE_PROJECT_REF || "";

async function api(method, endpoint, body) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  if (!res.ok) {
    const detail = typeof parsed === "object" && parsed ? JSON.stringify(parsed) : String(parsed);
    throw new Error(`Supabase API ${method} ${endpoint} failed (${res.status}): ${detail}`);
  }
  return parsed;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function ensureProject() {
  const projects = await api("GET", "/projects");
  if (!Array.isArray(projects)) {
    throw new Error("Unexpected response from /v1/projects");
  }

  let project = null;
  if (TARGET_REF) {
    project = projects.find((p) => p.id === TARGET_REF || p.ref === TARGET_REF);
    if (!project) {
      throw new Error(`Specified SUPABASE_PROJECT_REF=${TARGET_REF} not found in account.`);
    }
  } else {
    project = projects.find(
      (p) =>
        String(p.name || "").toLowerCase() === PROJECT_NAME.toLowerCase() &&
        p.status !== "INACTIVE"
    );
  }

  if (project) {
    console.log(`[supabase:provision] Using existing project "${project.name}" (ref: ${project.id}, status: ${project.status})`);
    return project;
  }

  const orgs = await api("GET", "/organizations");
  if (!Array.isArray(orgs) || orgs.length === 0) {
    throw new Error("No Supabase organizations found on this account. Create an organization in Supabase Dashboard first.");
  }
  const org = orgs[0];
  const dbPass = crypto.randomBytes(24).toString("base64url") + "Aa1!";

  console.log(`[supabase:provision] Creating new Supabase project "${PROJECT_NAME}" in org "${org.name}" (${REGION})...`);
  const created = await api("POST", "/projects", {
    name: PROJECT_NAME,
    organization_id: org.id,
    region: REGION,
    db_pass: dbPass,
  });

  console.log(`[supabase:provision] Project created (ref: ${created.id}). Waiting for ACTIVE_HEALTHY...`);
  return created;
}

async function waitForHealthy(projectRef) {
  for (let attempt = 1; attempt <= 60; attempt++) {
    const info = await api("GET", `/projects/${projectRef}`);
    if (info.status === "ACTIVE_HEALTHY") {
      console.log(`[supabase:provision] Project ${projectRef} is ACTIVE_HEALTHY!`);
      return info;
    }
    console.log(`[supabase:provision] Status: ${info.status} (attempt ${attempt}/60)...`);
    await sleep(5000);
  }
  throw new Error(`Timed out waiting for project ${projectRef} to become ACTIVE_HEALTHY.`);
}

async function runMigrations(projectRef) {
  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    console.log(`[supabase:provision] Executing migration ${file} (${(Buffer.byteLength(sql) / 1024).toFixed(1)} KB)...`);
    await api("POST", `/projects/${projectRef}/database/query`, { query: sql });
    console.log(`[supabase:provision] Migration ${file} applied cleanly.`);
  }

  // Verify row counts
  const counts = await api("POST", `/projects/${projectRef}/database/query`, {
    query: `
      select
        (select count(*) from public.brands) as brands,
        (select count(*) from public.phone_models) as phone_models,
        (select count(*) from public.phone_specs) as phone_specs,
        (select count(*) from public.phone_prices) as phone_prices,
        (select count(*) from public.benchmark_results) as benchmarks,
        (select count(*) from public.gaming_results) as gaming_results,
        (select count(*) from public.guides) as guides;
    `,
  });
  console.log("[supabase:provision] Verified PostgreSQL counts:", JSON.stringify(counts));
}

async function configureAuthUrls(projectRef) {
  const phonewiseUrl = "https://ozgur-cyber.github.io/phonewise";
  try {
    const current = await api("GET", `/projects/${projectRef}/config/auth`);
    const existingList = String(current?.uri_allow_list || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const additions = [`${phonewiseUrl}/**`, "http://localhost:3000/**"];
    const merged = Array.from(new Set([...existingList, ...additions])).join(",");
    const payload = { uri_allow_list: merged };
    if (!current?.site_url || current.site_url.includes("localhost")) {
      payload.site_url = phonewiseUrl;
    }
    await api("PATCH", `/projects/${projectRef}/config/auth`, payload);
    console.log(`[supabase:provision] Updated Supabase Auth uri_allow_list: ${merged}`);
  } catch (err) {
    console.warn("[supabase:provision] Could not update auth config automatically:", err.message);
  }
}

async function fetchPublicKey(projectRef) {
  const keys = await api("GET", `/projects/${projectRef}/api-keys`);
  if (!Array.isArray(keys)) {
    throw new Error("Could not retrieve project API keys.");
  }
  const anon =
    keys.find((k) => k.name === "anon" && k.api_key) ||
    keys.find((k) => k.type === "publishable" && k.api_key);
  if (!anon?.api_key) {
    throw new Error("Could not locate anon / publishable API key for project.");
  }
  return anon.api_key;
}

function updateEnvLocal(supabaseUrl, anonKey) {
  const envPath = path.join(process.cwd(), ".env.local");
  const lines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, "utf8").split(/\r?\n/)
    : [];
  const filtered = lines.filter(
    (l) => !l.startsWith("NEXT_PUBLIC_SUPABASE_URL=") && !l.startsWith("NEXT_PUBLIC_SUPABASE_ANON_KEY=")
  );
  filtered.push(`NEXT_PUBLIC_SUPABASE_URL=${supabaseUrl}`);
  filtered.push(`NEXT_PUBLIC_SUPABASE_ANON_KEY=${anonKey}`);
  fs.writeFileSync(envPath, filtered.filter(Boolean).join("\n") + "\n", "utf8");
  console.log("[supabase:provision] Updated .env.local with public Supabase URL and anon key.");
}

async function main() {
  const project = await ensureProject();
  const projectRef = project.id;
  await waitForHealthy(projectRef);
  await runMigrations(projectRef);
  await configureAuthUrls(projectRef);

  const supabaseUrl = `https://${projectRef}.supabase.co`;
  const anonKey = await fetchPublicKey(projectRef);
  updateEnvLocal(supabaseUrl, anonKey);

  // Write machine-readable public config for CI/GitHub vars sync (public keys only — no secrets)
  const outPath = path.join(process.cwd(), ".supabase-public-config.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify({ projectRef, supabaseUrl, anonKey }, null, 2),
    "utf8"
  );

  console.log("[supabase:provision] Done!");
  console.log(`  Project Ref: ${projectRef}`);
  console.log(`  Supabase URL: ${supabaseUrl}`);
  console.log(`  Anon key stored in .env.local and .supabase-public-config.json (gitignored).`);
}

main().catch((err) => {
  console.error("[supabase:provision] ERROR:", err.message);
  process.exit(1);
});
