import { getAppUrl } from "@/config/env";
import { getActiveNetwork } from "@/config/networks";
import { getAttributionTag } from "@/lib/attribution";
import { getSellerPayTo } from "@/lib/x402-server";

export async function GET() {
  const appUrl = getAppUrl();
  const net = getActiveNetwork();

  return new Response(
    JSON.stringify(
      {
        name: "Mohar (मुहर)",
        description:
          "Sybil-proof deal & procurement desk on Celo combining Agent Vault secret isolation, Self Agent ID proof-of-human gating, Altana session-key treasuries, and Textile FX local-currency settlement.",
        url: appUrl,
        version: "0.1.0",
        protocolVersion: "0.3.0",
        capabilities: {
          streaming: false,
          x402: true,
          selfAgentId: true,
          agentVault: true,
          altanaSmartWallet: true,
          textileFx: true,
        },
        celo: {
          network: net.key,
          chainId: net.chainId,
          caip2: net.caip2,
          attributionTag: getAttributionTag(),
          payTo: getSellerPayTo(),
          erc8004Registry: net.erc8004IdentityRegistry,
          selfRegistry: net.selfRegistry,
          altanaKeyStore: net.altanaKeyStore,
        },
        skills: [
          {
            id: "verified_deal_audit",
            name: "Verified Human Deal & Rebate Audit",
            description:
              "Checks seller legitimacy and unlocks regional pricing over x402 (\$0.002 verified human vs \$0.050 unverified bot).",
          },
          {
            id: "corridor_fx_quote",
            name: "Textile FX Local Corridor Quote",
            description: "Quotes USD₮ -> wARS, wBRL, IDRX, or cNGN via Textile FX v2.",
          },
        ],
      },
      null,
      2
    ),
    {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
