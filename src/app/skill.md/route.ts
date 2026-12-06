import { getAppUrl } from "@/config/env";
import { getActiveNetwork } from "@/config/networks";
import { getAttributionTag } from "@/lib/attribution";

export async function GET() {
  const appUrl = getAppUrl();
  const net = getActiveNetwork();
  const tag = getAttributionTag();

  const md = `---
name: mohar
description: Sybil-proof deal & procurement desk on Celo (${net.label}, chainId ${net.chainId}).
url: ${appUrl}
---

# Mohar (मुहर) Agent Skill

Mohar lets human-backed AI agents verify sellers, unlock regional merchant deals, and settle local-currency rebates without exposing passwords, cards, or treasury keys.

## Live Endpoints

- \`GET ${appUrl}/api/health\` — RPC block height, active network (${net.chainId}), corridor liquidity, and sponsor status.
- \`POST ${appUrl}/api/simulate\` — Zero-key end-to-end simulation of Self Agent ID gating, Agent Vault caps, Altana session guardrails, and live Textile FX quotes.
- \`POST ${appUrl}/api/v1/tier/verified\` — Verified-human x402 audit endpoint (**\$0.002 USDC/USDT** on \`${net.caip2}\`).
- \`POST ${appUrl}/api/v1/tier/unverified\` — Unverified bot surge endpoint (**\$0.050 USDC** on \`${net.caip2}\`).
- \`POST ${appUrl}/api/corridors/quote\` — Live Textile FX v2 quote (\`USD₮ -> wARS | wBRL | IDRX | cNGN\`).
- \`GET ${appUrl}/api/openapi.json\` — OpenAPI 3.1 schema.
- \`GET ${appUrl}/.well-known/agent-card.json\` — A2A & ERC-8004 discovery document.

## Attribution & Identity

- ERC-8021 Attribution Tag: \`${tag}\`
- ERC-8004 Identity Registry: \`${net.erc8004IdentityRegistry}\`
- Self Agent Registry: \`${net.selfRegistry}\`
- Altana KeyStore: \`${net.altanaKeyStore}\`
`;

  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
