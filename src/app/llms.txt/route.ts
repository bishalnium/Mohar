import { getAppUrl } from "@/config/env";
import { getActiveNetwork } from "@/config/networks";
import { getAttributionTag } from "@/lib/attribution";

export async function GET() {
  const appUrl = getAppUrl();
  const net = getActiveNetwork();

  const txt = `# Mohar (मुहर)
> Deals stamped by a real person, settled on Celo.

Network: ${net.label} (Chain ID ${net.chainId}, ${net.caip2})
Attribution Tag (ERC-8021): ${getAttributionTag()}

## Endpoints
- Landing & Interactive Workbench: ${appUrl}/
- Merchant Member Storefront (Agent Vault target): ${appUrl}/store
- Onchain Proof Ledger: ${appUrl}/proof
- Agent Skill Markdown: ${appUrl}/skill.md
- OpenAPI 3.1 Schema: ${appUrl}/api/openapi.json
- A2A Agent Card: ${appUrl}/.well-known/agent-card.json
- Health Check: ${appUrl}/api/health
- Zero-Key Simulation: POST ${appUrl}/api/simulate
- Verified x402 Audit (\$0.002): POST ${appUrl}/api/v1/tier/verified
- Bot Surge x402 Audit (\$0.050): POST ${appUrl}/api/v1/tier/unverified
`;

  return new Response(txt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
