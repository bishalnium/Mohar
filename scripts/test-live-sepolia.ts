import assert from "node:assert/strict";
import { loadLocalEnv } from "../src/config/env";
import { getActiveNetwork, getExplorerTxUrl } from "../src/config/networks";
import { getAttributionTag } from "../src/lib/attribution";
import { createSelfX402Fetch } from "../src/lib/self-x402-client";
import { appendReceipt } from "../src/lib/store";

async function main() {
  loadLocalEnv();
  const net = getActiveNetwork();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  console.log(`Testing live server at ${baseUrl} (${net.label}, chainId ${net.chainId})`);

  // 1. Health + Discovery + Simulation
  for (const route of [
    "/api/health",
    "/api/stats",
    "/api/openapi.json",
    "/skill.md",
    "/llms.txt",
    "/.well-known/agent-card.json",
  ]) {
    const r = await fetch(`${baseUrl}${route}`);
    assert.equal(r.status, 200, `Expected 200 for ${route}, got ${r.status}`);
    console.log(`  OK ${route} -> 200`);
  }

  const simRes = await fetch(`${baseUrl}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ corridor: "wBRL", sellAmountUsdt: "5.00" }),
  });
  assert.equal(simRes.status, 200);
  const simJson = (await simRes.json()) as {
    textileCorridorPreview: { estimatedReceiveAmount: string; liveSource: string };
  };
  console.log(
    `  OK /api/simulate -> 5.00 USD₮ = ${simJson.textileCorridorPreview.estimatedReceiveAmount} wBRL (${simJson.textileCorridorPreview.liveSource})`
  );

  // 2. Unverified bot blocked with 403 on /api/v1/audit
  const botAudit = await fetch(`${baseUrl}/api/v1/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId: "deal-dev-pack" }),
  });
  assert.equal(botAudit.status, 403);
  console.log("  OK /api/v1/audit (unverified bot) -> 403");

  // 3. Live x402 settlement #1: Verified tier ($0.002 USDC)
  const verifiedPk = process.env.AGENT_VERIFIED_PRIVATE_KEY as `0x${string}`;
  const buyer1 = createSelfX402Fetch(verifiedPk);
  const paid1 = await buyer1.fetchWithSelfAndX402(`${baseUrl}/api/v1/tier/verified`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId: "deal-sao-paulo" }),
  });
  assert.equal(paid1.status, 200, `Expected 200 on verified x402, got ${paid1.status}`);
  const s1 = buyer1.decodeSettlement(paid1);
  console.log(`  OK x402 verified tier ($0.002) settled tx=${s1?.transaction || "unknown"}`);
  if (s1?.transaction) {
    await appendReceipt(
      {
        network: net.key,
        track: "self_agent_id",
        action: "Live x402 verified-tier deal audit ($0.002 USDC)",
        actorType: "builder_self_test",
        actorLabel: buyer1.address,
        statusCode: 200,
        amountUsd: "0.002",
        asset: "USDC",
        txHash: s1.transaction,
        explorerUrl: getExplorerTxUrl(s1.transaction, net.key),
        attributionTag: getAttributionTag(),
        note: `Settled via ${net.x402FacilitatorUrl}`,
      },
      true
    );
  }

  // 4. Live x402 settlement #2: Unverified bot surge tier ($0.050 USDC)
  const botPk = process.env.AGENT_UNVERIFIED_PRIVATE_KEY as `0x${string}`;
  const buyer2 = createSelfX402Fetch(botPk);
  const paid2 = await buyer2.fetchWithSelfAndX402(`${baseUrl}/api/v1/tier/unverified`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId: "deal-palermo" }),
  });
  assert.equal(paid2.status, 200, `Expected 200 on surge x402, got ${paid2.status}`);
  const s2 = buyer2.decodeSettlement(paid2);
  console.log(`  OK x402 surge tier ($0.050) settled tx=${s2?.transaction || "unknown"}`);
  if (s2?.transaction) {
    await appendReceipt(
      {
        network: net.key,
        track: "self_agent_id",
        action: "Live x402 unverified-bot surge tier ($0.050 USDC)",
        actorType: "builder_self_test",
        actorLabel: buyer2.address,
        statusCode: 200,
        amountUsd: "0.050",
        asset: "USDC",
        txHash: s2.transaction,
        explorerUrl: getExplorerTxUrl(s2.transaction, net.key),
        attributionTag: getAttributionTag(),
        note: `25x anti-sybil surcharge settled via ${net.x402FacilitatorUrl}`,
      },
      true
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
