#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".tmp-api-backup");
const nextDir = path.join(root, ".next");
const outDir = path.join(root, "out");

function rmSafe(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

let movedApi = false;

try {
  // Recover if a previous run was interrupted mid-build
  if (!fs.existsSync(apiDir) && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }

  rmSafe(backupDir);
  rmSafe(nextDir);
  rmSafe(outDir);

  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, backupDir);
    movedApi = true;
    console.log("[build:gh-pages] Temporarily relocated src/app/api for static export.");
  }

  const res = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
    },
  });

  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }

  const nojekyll = path.join(outDir, ".nojekyll");
  if (!fs.existsSync(nojekyll)) {
    fs.writeFileSync(nojekyll, "");
  }

  const requiredFiles = [
    "index.html",
    ".nojekyll",
    "images/hero-studio.jpg",
    "karar-testi/index.html",
    "telefon/apple-iphone-17-pro-max/index.html",
    "rehberler/yurt-disi-telefon-almak-mantikli-mi/index.html",
  ];

  for (const rel of requiredFiles) {
    const full = path.join(outDir, rel);
    if (!fs.existsSync(full)) {
      throw new Error(`Expected static export artifact missing: out/${rel}`);
    }
  }

  console.log("[build:gh-pages] Static export succeeded and verified in ./out");
} finally {
  if (movedApi && fs.existsSync(backupDir)) {
    rmSafe(apiDir);
    fs.renameSync(backupDir, apiDir);
    console.log("[build:gh-pages] Restored src/app/api cleanly.");
  }
}
