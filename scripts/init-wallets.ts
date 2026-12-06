import fs from "node:fs";
import path from "node:path";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const ROOT = process.cwd();
const EXAMPLE_PATH = path.join(ROOT, ".env.example");
const ENV_LOCAL_PATH = path.join(ROOT, ".env.local");

const KEY_ROLES = [
  {
    envVar: "AGENT_VERIFIED_PRIVATE_KEY",
    label: "Primary Mohar Agent (ERC-8004 + Self Agent ID #1 + x402 PayTo)",
  },
  {
    envVar: "AGENT_SIBLING_PRIVATE_KEY",
    label: "Sibling Agent (Same Human in Self App -> proves 429 per_human_limit)",
  },
  {
    envVar: "AGENT_UNVERIFIED_PRIVATE_KEY",
    label: "Unverified Bot Wallet (proves 403 refusal & 25x anti-sybil pricing)",
  },
  {
    envVar: "ALTANA_OWNER_PRIVATE_KEY",
    label: "Altana Smart Wallet Owner (Fresh nonce===0 EOA — fund TO it, never send FROM it)",
  },
] as const;

function parseEnvLines(raw: string): { lines: string[]; values: Map<string, string> } {
  const lines = raw.split(/\r?\n/);
  const values = new Map<string, string>();
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    values.set(key, val);
  }
  return { lines, values };
}

function main() {
  const sourcePath = fs.existsSync(ENV_LOCAL_PATH) ? ENV_LOCAL_PATH : EXAMPLE_PATH;
  if (!fs.existsSync(sourcePath)) {
    throw new Error("Missing .env.example in workspace root.");
  }

  const raw = fs.readFileSync(sourcePath, "utf8");
  const { lines, values } = parseEnvLines(raw);

  const generatedNow: string[] = [];
  for (const role of KEY_ROLES) {
    const current = values.get(role.envVar) ?? "";
    if (!current || !/^0x[0-9a-fA-F]{64}$/.test(current)) {
      const freshKey = generatePrivateKey();
      values.set(role.envVar, freshKey);
      generatedNow.push(role.envVar);
    }
  }

  const altanaKey = values.get("ALTANA_OWNER_PRIVATE_KEY") as `0x${string}`;
  const altanaAddress = privateKeyToAccount(altanaKey).address;
  if (!values.get("X402_SELLER_PAY_TO")) {
    values.set("X402_SELLER_PAY_TO", altanaAddress);
  }

  const updatedLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return line;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) return line;
    const key = trimmed.slice(0, eqIdx).trim();
    if (values.has(key)) {
      return `${key}=${values.get(key)}`;
    }
    return line;
  });

  // Append any missing keys if .env.local pre-existed without all fields
  const existingKeys = new Set(
    lines
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => l.slice(0, l.indexOf("=")).trim())
  );
  for (const [k, v] of values.entries()) {
    if (!existingKeys.has(k)) {
      updatedLines.push(`${k}=${v}`);
    }
  }

  fs.writeFileSync(ENV_LOCAL_PATH, updatedLines.join("\n").replace(/\n?$/, "\n"), {
    encoding: "utf8",
    mode: 0o600,
  });

  console.log("Mohar local wallets initialized in .env.local (private keys NOT printed).");
  if (generatedNow.length > 0) {
    console.log(`Generated new keys for: ${generatedNow.join(", ")}`);
  } else {
    console.log("All 4 wallet keys already present in .env.local; preserved existing keys.");
  }
  console.log("\nPublic Wallet Addresses:");
  for (const role of KEY_ROLES) {
    const pk = values.get(role.envVar) as `0x${string}`;
    const addr = privateKeyToAccount(pk).address;
    console.log(`- ${role.envVar.replace("_PRIVATE_KEY", "")}: ${addr}`);
    console.log(`  Role: ${role.label}`);
  }
}

main();
