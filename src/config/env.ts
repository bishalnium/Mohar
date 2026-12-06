import fs from "node:fs";
import path from "node:path";

let envLoaded = false;

/**
 * Loads `.env.local` into `process.env` when running standalone scripts (`tsx`)
 * without overwriting already-present environment variables.
 */
export function loadLocalEnv(cwd: string = process.cwd()): void {
  if (envLoaded) return;
  envLoaded = true;

  const envFiles = [path.join(cwd, ".env.local"), path.join(cwd, ".env")];
  for (const filePath of envFiles) {
    if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) continue;
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env) || !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

export function getAppUrl(): string {
  loadLocalEnv();
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/$/, "");
  if (configured && !(process.env.VERCEL === "1" && configured.includes("localhost"))) {
    return configured;
  }
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "";
  if (vercelHost) {
    return `https://${vercelHost.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

export function isMainnetSpendAllowed(): boolean {
  loadLocalEnv();
  return process.env.CELO_NETWORK === "mainnet" && process.env.ALLOW_MAINNET_SPEND === "1";
}
