import { Hono } from "hono";
import { cors } from "hono/cors";
import { handle } from "hono/vercel";
import { createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getAppUrl, loadLocalEnv } from "@/config/env";
import { getActiveNetwork, getExplorerTxUrl } from "@/config/networks";
import { getAttributionTag } from "@/lib/attribution";
import { getSanitizedVaultCatalog } from "@/lib/agent-vault";
import { MERCHANT_DEALS } from "@/lib/deals";
import {
  analyzeCheckoutRiskWithGroq,
  planNaturalLanguagePurchaseWithGroq,
} from "@/lib/groq-agent";
import {
  createSelfAgentInstance,
  evaluateAccessGate,
  verifyVerifiedTierGate,
} from "@/lib/self-gate";
import {
  addAllowlistedDomain,
  evaluateProcurementRule,
  getSecurityPolicy,
  setAgentPaused,
  updateSecurityLimits,
} from "@/lib/security";
import { createSelfX402Fetch } from "@/lib/self-x402-client";
import {
  appendReceipt,
  checkOrRegisterWallet,
  createBiometricApproval,
  createCheckoutEntitlement,
  createCustomMerchantListing,
  decideBiometricApproval,
  getAllMerchantDeals,
  getApprovalById,
  listPendingApprovals,
  markWalletWalkthroughCompleted,
  readLedger,
  recordRebateClaim,
} from "@/lib/store";
import { getCorridorLevels, getCorridorQuote } from "@/lib/textile";
import { getX402PaymentMiddleware } from "@/lib/x402-server";

export const runtime = "nodejs";
export const maxDuration = 60;

const app = new Hono().basePath("/api");

app.onError((err, c) => {
  console.error("[mohar-api]", err);
  return c.json(
    {
      error: {
        code: "internal_error",
        message: err instanceof Error ? err.message : "Unexpected server error",
      },
    },
    500
  );
});

app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-API-Key",
      "X-PAYMENT",
      "PAYMENT-SIGNATURE",
      "x-self-agent-signature",
      "x-self-agent-timestamp",
      "x-self-agent-address",
    ],
    exposeHeaders: ["PAYMENT-REQUIRED", "PAYMENT-RESPONSE", "X-PAYMENT-RESPONSE"],
  })
);

function jsonError(code: string, message: string, status: 400 | 401 | 402 | 403 | 404 | 423 | 429 | 500) {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// -----------------------------------------------------------------------------
// 1. Health, Stats, Discovery & OpenAPI
// -----------------------------------------------------------------------------

app.get("/health", async (c) => {
  loadLocalEnv();
  const net = getActiveNetwork();
  let blockNumber: string | null = null;
  try {
    const pc = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
    blockNumber = (await pc.getBlockNumber()).toString();
  } catch {
    blockNumber = null;
  }

  const [ledger, levels] = await Promise.all([readLedger(), getCorridorLevels()]);

  return c.json({
    ok: true,
    service: "mohar",
    network: {
      key: net.key,
      label: net.label,
      chainId: net.chainId,
      caip2: net.caip2,
      blockNumber,
    },
    attributionTag: getAttributionTag(),
    x402Configured: Boolean(process.env.X402_API_KEY),
    agentVaultConfigured: Boolean(process.env.SELF_AGENT_PAY_API_KEY),
    altanaConfigured: Boolean(process.env.ALTANA_OWNER_PRIVATE_KEY),
    liveCorridorsCount: levels.filter((l) => l.liveLiquidityAvailable).length,
    receiptsLogged: ledger.receipts.length,
  });
});

app.get("/stats", async (c) => {
  const net = getActiveNetwork();
  const ledger = await readLedger();
  const builderReceipts = ledger.receipts.filter((r) => r.actorType === "builder_self_test");
  const externalReceipts = ledger.receipts.filter(
    (r) => r.actorType === "independent_external_user"
  );
  const totalSettledUsd = ledger.receipts
    .filter((r) => r.txHash && Number(r.amountUsd) > 0)
    .reduce((sum, r) => sum + Number(r.amountUsd), 0);

  const [deals, pendingApprovals] = await Promise.all([
    getAllMerchantDeals(),
    listPendingApprovals(false),
  ]);

  return c.json({
    network: net.key,
    chainId: net.chainId,
    attributionTag: getAttributionTag(),
    totalReceipts: ledger.receipts.length,
    uniqueWalletsCount: Object.keys(ledger.wallets || {}).length,
    builderSelfTestsCount: builderReceipts.length,
    independentExternalUsersCount: externalReceipts.length,
    totalSettledUsd: totalSettledUsd.toFixed(4),
    pendingApprovalsCount: pendingApprovals.length,
    entitlementsCount: (ledger.entitlements || []).length,
    deals,
    vaultProof: ledger.vaultProof,
    altanaProof: ledger.altanaProof,
    erc8004: ledger.erc8004,
    recentReceipts: (net.key === "mainnet"
      ? ledger.receipts.filter((r) => r.network === "mainnet")
      : ledger.receipts
    ).slice(0, 20),
  });
});

app.get("/openapi.json", (c) => {
  const appUrl = getAppUrl();
  return c.json({
    openapi: "3.1.0",
    info: {
      title: "Mohar Verified Agent Commerce API",
      version: "0.1.0",
      description:
        "Sybil-proof deal & procurement API on Celo gated by Self Agent ID, paid via x402, backed by Agent Vault, Altana session keys, and Textile FX corridors.",
    },
    servers: [{ url: appUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Live RPC, network, and sponsor readiness check" },
      },
      "/api/simulate": {
        post: {
          summary: "Zero-key end-to-end simulation of Self gate, Agent Vault policy, and live Textile FX quote",
        },
      },
      "/api/v1/tier/verified": {
        post: {
          summary: "x402 verified human-backed agent deal audit ($0.002 USDC/USDT)",
        },
      },
      "/api/v1/tier/unverified": {
        post: {
          summary: "x402 unverified bot anti-sybil surge tier ($0.050 USDC)",
        },
      },
      "/api/corridors/quote": {
        post: {
          summary: "Live Textile FX v2 quote (USD₮ -> wARS / wBRL / IDRX / cNGN)",
        },
      },
    },
  });
});

// -----------------------------------------------------------------------------
// 2. AskBots & Judge 1-Click Simulation (Zero Wallet / Zero Key Required)
// -----------------------------------------------------------------------------

app.post("/simulate", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    corridor?: "wARS" | "wBRL" | "IDRX" | "cNGN" | "wCOP";
    sellAmountUsdt?: string;
    dealId?: string;
  };
  const corridor = body.corridor || "wBRL";
  const amount = body.sellAmountUsdt || "5.00";
  const [quote, ledger] = await Promise.all([getCorridorQuote(corridor, amount), readLedger()]);
  const deal = MERCHANT_DEALS.find((d) => d.id === body.dealId) || MERCHANT_DEALS[1];

  return c.json({
    ok: true,
    mode: "dry_run_simulation",
    deal,
    selfGateSimulation: {
      unverifiedBot: { httpStatus: 403, error: "Agent not verified on SelfAgentRegistry" },
      verifiedHumanQuota: { httpStatus: 200, quota: "1/3 daily free audits", priceUsd: "0.00" },
      siblingAgentSameHuman: {
        httpStatus: 429,
        error: "per_human_limit: shared nullifier quota exhausted across agents",
      },
      verifiedPaidTier: { httpStatus: 402, priceUsd: "0.002", asset: "USDC" },
    },
    agentVaultPolicySimulation: {
      loginSite: ledger.vaultProof.loginSite,
      redaction: ledger.vaultProof.redactionMode,
      perTxnCapUsd: "0.02",
      weeklyCapUsd: ledger.vaultProof.limitBreachDemo.capUsd,
      overCapResult: "limit_reached",
    },
    altanaGuardrailSimulation: {
      dailyCapUsd: ledger.altanaProof.dailySpendCapUsd,
      allowlist: ledger.altanaProof.allowlistedTargets,
      keyValid: true,
    },
    textileCorridorPreview: quote,
  });
});

// -----------------------------------------------------------------------------
// 3. Vault, Altana & Textile FX Read/Quote Endpoints
// -----------------------------------------------------------------------------

app.get("/vault/status", async (c) => {
  const [catalog, ledger] = await Promise.all([getSanitizedVaultCatalog(), readLedger()]);
  return c.json({ catalog, proof: ledger.vaultProof });
});

app.post("/demo/vault-intel", async (c) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; Agent Vault wallet calls are paused (HTTP 423).",
      423
    );
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    mode?: "cap_breach" | "paid_intel";
    query?: string;
  };
  const mode = body.mode || "cap_breach";
  const query = (body.query || "celo").trim().slice(0, 80);
  if (mode === "paid_intel" && process.env.ALLOW_MAINNET_SPEND !== "1") {
    return jsonError(
      "mainnet_spend_guarded",
      "Live paid_intel requires ALLOW_MAINNET_SPEND=1 (use mode: cap_breach for zero-spend live Agent Vault cap verification).",
      403
    );
  }
  const { runVaultBuyCheck } = await import("@/lib/agent-vault");
  const result = await runVaultBuyCheck({
    query,
    maxAmount: mode === "cap_breach" ? "0.001" : "0.01",
  });
  return c.json({ ok: result.outcome === "paid", mode, query, result });
});

app.get("/altana/status", async (c) => {
  const ledger = await readLedger();
  return c.json({ altanaProof: ledger.altanaProof });
});

app.get("/corridors/levels", async (c) => {
  const levels = await getCorridorLevels();
  return c.json({ chainId: 42220, levels });
});

app.post("/corridors/quote", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    corridor?: "wARS" | "wBRL" | "IDRX" | "cNGN" | "wCOP";
    sellAmountUsdt?: string;
    forceFresh?: boolean;
  };
  const corridor = body.corridor || "wARS";
  const sellAmount = body.sellAmountUsdt || "5.00";
  const quote = await getCorridorQuote(corridor, sellAmount, Boolean(body.forceFresh));
  return c.json(quote);
});

// -----------------------------------------------------------------------------
// 3b. Security Policy, Emergency Kill-Switch & Autonomous Rule Evaluation
// -----------------------------------------------------------------------------

app.get("/security/policy", (c) => {
  return c.json(getSecurityPolicy());
});

app.post("/security/killswitch", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    paused?: boolean;
    maxPerTxUsd?: number;
    dailyCapUsd?: number;
  };
  if (typeof body.maxPerTxUsd === "number" || typeof body.dailyCapUsd === "number") {
    updateSecurityLimits({ maxPerTxUsd: body.maxPerTxUsd, dailyCapUsd: body.dailyCapUsd });
  }
  const next =
    typeof body.paused === "boolean" ? setAgentPaused(body.paused) : getSecurityPolicy();
  return c.json({ ok: true, policy: next });
});

app.post("/security/evaluate", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    dealId?: string;
    targetDomain?: string;
    requestedSpendUsd?: number;
    minFxRate?: number;
    humanVerified?: boolean;
  };
  const result = await evaluateProcurementRule(body);
  return c.json(result, result.httpStatus);
});

// -----------------------------------------------------------------------------
// 3c. Connected Wallet Registry & First-Time Walkthrough State
// -----------------------------------------------------------------------------

app.post("/wallets/check", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { address?: string };
  if (!body.address || !/^0x[a-fA-F0-9]{40}$/.test(body.address.trim())) {
    return jsonError("invalid_address", "Valid 0x EVM wallet address required", 400);
  }
  const res = await checkOrRegisterWallet(body.address);
  return c.json({ ok: true, ...res });
});

app.post("/wallets/walkthrough", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    address?: string;
    completed?: boolean;
  };
  if (!body.address || !/^0x[a-fA-F0-9]{40}$/.test(body.address.trim())) {
    return jsonError("invalid_address", "Valid 0x EVM wallet address required", 400);
  }
  const profile = await markWalletWalkthroughCompleted(body.address, body.completed !== false);
  return c.json({ ok: true, profile });
});

// -----------------------------------------------------------------------------
// 3d. Self-Serve Real Seller Listings, Store Entitlements & Android Biometric Queue
// -----------------------------------------------------------------------------

app.get("/merchants/listings", async (c) => {
  const deals = await getAllMerchantDeals();
  return c.json({ ok: true, deals });
});

app.post("/merchants/listings", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    sellerName?: string;
    sellerWallet?: string;
    merchant?: string;
    city?: string;
    category?: string;
    title?: string;
    summary?: string;
    listPriceUsd?: string | number;
    verifiedPriceUsd?: string | number;
    rebateUsdt?: string | number;
    corridorCurrency?: "wARS" | "wBRL" | "IDRX" | "cNGN";
    vendorDomain?: string;
    deliverableUrl?: string;
    deliverableNote?: string;
  };

  const listNum = Number(body.listPriceUsd);
  const verNum = Number(body.verifiedPriceUsd);
  if (!body.title?.trim() || !body.merchant?.trim() || !body.sellerName?.trim()) {
    return jsonError("missing_fields", "Seller name, brand/merchant, and product title are required.", 400);
  }
  if (!Number.isFinite(listNum) || !Number.isFinite(verNum) || verNum <= 0 || verNum >= listNum) {
    return jsonError(
      "invalid_pricing",
      "Verified human price must be > 0 and strictly lower than list price.",
      400
    );
  }
  const wallet = (body.sellerWallet || "").trim();
  if (wallet && !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
    return jsonError("invalid_seller_wallet", "Seller wallet must be a valid 0x EVM address.", 400);
  }

  const listing = await createCustomMerchantListing({
    sellerName: body.sellerName,
    sellerWallet: wallet || "0xD4f1F304E5D1aD2ef253e09435881040dc6e77d1",
    merchant: body.merchant,
    city: body.city || "Bengaluru, India",
    category: body.category || "Indie Digital Product",
    title: body.title,
    summary:
      body.summary ||
      `Verified 1-per-human regional product listed by ${body.sellerName} on Mohar.`,
    listPriceUsd: String(listNum),
    verifiedPriceUsd: String(verNum),
    rebateUsdt: String(body.rebateUsdt ?? "0.50"),
    corridorCurrency: body.corridorCurrency || "IDRX",
    vendorDomain: body.vendorDomain || "mohar.store",
    deliverableUrl: body.deliverableUrl || "",
    deliverableNote: body.deliverableNote || "",
  });

  if (listing.vendorDomain) {
    addAllowlistedDomain(listing.vendorDomain);
  }

  return c.json({ ok: true, listing }, 201);
});

app.post("/store/checkout", async (c) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; storefront checkouts are paused (HTTP 423).",
      423
    );
  }
  const net = getActiveNetwork();
  const body = (await c.req.json().catch(() => ({}))) as {
    dealId?: string;
    buyerName?: string;
    buyerWallet?: string;
    destination?: string;
    paymentRail?: "agent_vault_card" | "x402_usdc" | "biometric_cosigned";
    txHash?: string;
  };
  const allDeals = await getAllMerchantDeals();
  const deal = allDeals.find((d) => d.id === body.dealId) || allDeals[0];

  const entitlement = await createCheckoutEntitlement({
    deal,
    buyerName: body.buyerName || "Verified Buyer",
    buyerWallet: body.buyerWallet,
    destination: body.destination || deal.city,
    paymentRail: body.paymentRail || "agent_vault_card",
    txHash: body.txHash,
  });

  const receipt = await appendReceipt({
    network: net.key,
    track: body.paymentRail === "x402_usdc" ? "self_agent_id" : "agent_vault",
    action: `Issued real entitlement ${entitlement.orderId} for ${deal.title}`,
    actorType: body.buyerWallet ? "independent_external_user" : "builder_self_test",
    actorLabel: body.buyerWallet || entitlement.buyerName,
    statusCode: 200,
    amountUsd: deal.verifiedPriceUsd,
    asset: body.paymentRail === "x402_usdc" ? "USDC" : "AV_CARD",
    txHash: body.txHash,
    explorerUrl: body.txHash ? getExplorerTxUrl(body.txHash, net.key) : undefined,
    attributionTag: getAttributionTag(),
    note: `License ${entitlement.licenseKey} stored in Mohar ledger (${entitlement.destination})`,
  });

  return c.json({ ok: true, entitlement, receipt }, 201);
});

app.get("/approvals/pending", async (c) => {
  const includeAll = c.req.query("all") === "1";
  const approvals = await listPendingApprovals(includeAll);
  return c.json({ ok: true, approvals, policy: getSecurityPolicy() });
});

app.get("/approvals/:id", async (c) => {
  const approval = await getApprovalById(c.req.param("id"));
  if (!approval) return jsonError("not_found", "Approval request not found", 404);
  return c.json({ ok: true, approval });
});

app.post("/approvals/request", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    dealId?: string;
    targetDomain?: string;
    requestedSpendUsd?: number;
    agentLabel?: string;
    reason?: string;
    threatLevel?: "ELEVATED" | "CRITICAL_THREAT";
  };
  const allDeals = await getAllMerchantDeals();
  const deal = allDeals.find((d) => d.id === body.dealId) || allDeals[0];
  const spendUsd =
    typeof body.requestedSpendUsd === "number" && Number.isFinite(body.requestedSpendUsd)
      ? body.requestedSpendUsd
      : Number(deal.verifiedPriceUsd);
  const policy = getSecurityPolicy();
  const evalResult = await evaluateProcurementRule({
    dealId: deal.id,
    targetDomain: body.targetDomain || deal.vendorDomain,
    requestedSpendUsd: spendUsd,
    humanVerified: true,
  });

  const approval = await createBiometricApproval({
    dealId: deal.id,
    dealTitle: deal.title,
    merchantHost: body.targetDomain || deal.vendorDomain,
    amountUsd: spendUsd,
    dailyCapUsd: policy.dailyCapUsd,
    reason: body.reason || evalResult.summary,
    threatLevel:
      body.threatLevel || (spendUsd >= 50 || evalResult.steps.some((s) => s.id === "domain" && !s.passed) ? "CRITICAL_THREAT" : "ELEVATED"),
    agentLabel: body.agentLabel || "Mohar Autonomous Buyer Agent",
    policyDigest: evalResult.integrityHash,
    corridorCurrency: deal.corridorCurrency,
    estimatedRebate: evalResult.estimatedRebate || `${deal.rebateUsdt} ${deal.corridorCurrency}`,
  });

  return c.json({ ok: true, approval, policyEvaluation: evalResult }, 202);
});

app.post("/approvals/:id/decide", async (c) => {
  const id = c.req.param("id");
  const body = (await c.req.json().catch(() => ({}))) as {
    approved?: boolean;
    freezeAgent?: boolean;
    biometricAuthType?: string;
    deviceModel?: string;
  };
  const existing = await getApprovalById(id);
  if (!existing) return jsonError("not_found", "Approval request not found", 404);

  const net = getActiveNetwork();
  let entitlementOrderId: string | undefined;

  if (body.approved) {
    const allDeals = await getAllMerchantDeals();
    const deal = allDeals.find((d) => d.id === existing.dealId) || allDeals[0];
    const ent = await createCheckoutEntitlement({
      deal,
      buyerName: `${existing.agentLabel} (Biometric Co-Signed)`,
      destination: deal.city,
      paymentRail: "biometric_cosigned",
    });
    entitlementOrderId = ent.orderId;
    await appendReceipt({
      network: net.key,
      track: "agent_vault",
      action: `Biometric co-signed checkout (${existing.dealTitle} · $${existing.amountUsd})`,
      actorType: "builder_self_test",
      actorLabel: body.deviceModel || "Android Hardware Guardian",
      statusCode: 200,
      amountUsd: existing.amountUsd,
      asset: "BIOMETRIC_COSIGN",
      attributionTag: getAttributionTag(),
      note: `Hardware ${body.biometricAuthType || "BIOMETRIC_STRONG"} approved · Order ${ent.orderId} · License ${ent.licenseKey}`,
    });
  } else if (body.freezeAgent) {
    setAgentPaused(true);
    await appendReceipt({
      network: net.key,
      track: "altana",
      action: `Phone Guardian rejected & froze agent (${existing.merchantHost} · $${existing.amountUsd})`,
      actorType: "builder_self_test",
      actorLabel: body.deviceModel || "Android Hardware Guardian",
      statusCode: 423,
      amountUsd: "0.00",
      asset: "KILLSWITCH",
      note: `Owner rejected ${existing.threatLevel} request via Android Biometric Guardian; global HTTP 423 active.`,
    });
  }

  const updated = await decideBiometricApproval(id, {
    approved: Boolean(body.approved),
    freezeAgent: Boolean(body.freezeAgent),
    biometricAuthType: body.biometricAuthType,
    deviceModel: body.deviceModel,
    entitlementOrderId,
  });

  return c.json({ ok: true, approval: updated, policy: getSecurityPolicy() });
});

app.post("/v1/checkout-intent", async (c) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; agent checkout intent blocked (HTTP 423).",
      423
    );
  }
  const body = (await c.req.json().catch(() => ({}))) as {
    dealId?: string;
    targetDomain?: string;
    requestedSpendUsd?: number;
    agentLabel?: string;
    userPrompt?: string;
    promptInjectionTest?: boolean;
  };
  const allDeals = await getAllMerchantDeals();
  const deal = allDeals.find((d) => d.id === body.dealId) || allDeals[0];
  const domain = body.targetDomain || deal.vendorDomain;
  const spendUsd =
    typeof body.requestedSpendUsd === "number" && Number.isFinite(body.requestedSpendUsd)
      ? body.requestedSpendUsd
      : Number(deal.verifiedPriceUsd);

  const evaluation = await evaluateProcurementRule({
    dealId: deal.id,
    targetDomain: domain,
    requestedSpendUsd: spendUsd,
    humanVerified: true,
  });

  const domainAllowed = !evaluation.steps.some((s) => s.id === "domain" && !s.passed);
  const aiRisk = await analyzeCheckoutRiskWithGroq({
    dealTitle: deal.title,
    merchantHost: domain,
    amountUsd: spendUsd,
    dailyCapUsd: getSecurityPolicy().dailyCapUsd,
    domainAllowed,
    userPrompt: body.userPrompt,
    promptInjectionTest: body.promptInjectionTest,
  });

  const isThreat =
    Boolean(body.promptInjectionTest) ||
    !domainAllowed ||
    spendUsd >= 50 ||
    aiRisk.threatCategory === "PROMPT_INJECTION" ||
    aiRisk.threatCategory === "PHISHING_DOMAIN";

  if (evaluation.approved && !isThreat) {
    return c.json({
      ok: true,
      status: "AUTO_APPROVED",
      evaluation,
      aiRisk,
      nextAction: "Proceed autonomously with Agent Vault zero-secret checkout.",
    });
  }

  // Out-of-policy or prompt-injection threat -> escalate to 120 FPS Android Hardware Biometric Co-Signer!
  const aiProviderTag = aiRisk.model.startsWith("gemini") ? "Gemini AI" : "Groq AI";
  const reasonPrefix = aiRisk.aiPowered
    ? `[${aiProviderTag} · Risk ${aiRisk.riskScore}/100] `
    : `[Firewall · Risk ${aiRisk.riskScore}/100] `;

  const approval = await createBiometricApproval({
    dealId: deal.id,
    dealTitle: deal.title,
    merchantHost: domain,
    amountUsd: spendUsd,
    dailyCapUsd: getSecurityPolicy().dailyCapUsd,
    reason: `${reasonPrefix}${aiRisk.reasoning}`,
    threatLevel: isThreat ? "CRITICAL_THREAT" : "ELEVATED",
    agentLabel: body.agentLabel || `Mohar AI Buyer (${aiRisk.model})`,
    policyDigest: evaluation.integrityHash,
    corridorCurrency: deal.corridorCurrency,
    estimatedRebate: evaluation.estimatedRebate || `${deal.rebateUsdt} ${deal.corridorCurrency}`,
  });

  return c.json(
    {
      ok: false,
      status: "AWAITING_ANDROID_BIOMETRIC",
      approval,
      evaluation,
      aiRisk,
      message: isThreat
        ? `${reasonPrefix}Red Threat Alert beamed to Android Biometric Guardian.`
        : `${reasonPrefix}Over-cap spend paused — co-sign with Fingerprint on your Android Liquid Glass app.`,
    },
    202
  );
});

app.post("/agent/chat-buy", async (c) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; Groq shopping agent is halted (HTTP 423).",
      423
    );
  }
  const body = (await c.req.json().catch(() => ({}))) as { prompt?: string };
  const prompt = (body.prompt || "").trim();
  if (!prompt) {
    return jsonError("missing_prompt", "Provide a natural-language shopping instruction.", 400);
  }

  const allDeals = await getAllMerchantDeals();
  const plan = await planNaturalLanguagePurchaseWithGroq(prompt, allDeals);
  const deal = allDeals.find((d) => d.id === plan.dealId) || allDeals[0];

  const evaluation = await evaluateProcurementRule({
    dealId: deal.id,
    targetDomain: plan.targetDomain,
    requestedSpendUsd: plan.requestedSpendUsd,
    humanVerified: true,
  });

  const domainAllowed = !evaluation.steps.some((s) => s.id === "domain" && !s.passed);
  const isThreat =
    plan.promptInjectionDetected || !domainAllowed || plan.requestedSpendUsd >= 50;

  if (evaluation.approved && !isThreat) {
    return c.json({
      ok: true,
      status: "AUTO_APPROVED",
      plan,
      evaluation,
      aiRisk: {
        riskScore: plan.riskScore,
        threatCategory: "SAFE",
        reasoning: plan.agentReasoning,
        model: plan.model,
        aiPowered: plan.aiPowered,
      },
      message: `${plan.aiPowered ? `[AI · ${plan.model}] ` : ""}${plan.agentReasoning}`,
    });
  }

  const aiRisk = await analyzeCheckoutRiskWithGroq({
    dealTitle: deal.title,
    merchantHost: plan.targetDomain,
    amountUsd: plan.requestedSpendUsd,
    dailyCapUsd: getSecurityPolicy().dailyCapUsd,
    domainAllowed,
    userPrompt: prompt,
    promptInjectionTest: plan.promptInjectionDetected,
  });

  const chatAiProvider = aiRisk.model.startsWith("gemini") ? "Gemini AI" : "Groq AI";
  const reasonPrefix = aiRisk.aiPowered
    ? `[${chatAiProvider} · Risk ${aiRisk.riskScore}/100] `
    : `[Firewall · Risk ${aiRisk.riskScore}/100] `;

  const approval = await createBiometricApproval({
    dealId: deal.id,
    dealTitle: deal.title,
    merchantHost: plan.targetDomain,
    amountUsd: plan.requestedSpendUsd,
    dailyCapUsd: getSecurityPolicy().dailyCapUsd,
    reason: `${reasonPrefix}${aiRisk.reasoning}`,
    threatLevel: isThreat ? "CRITICAL_THREAT" : "ELEVATED",
    agentLabel: plan.aiPowered ? `Mohar AI Buyer (${plan.model})` : "Mohar Autonomous Buyer",
    policyDigest: evaluation.integrityHash,
    corridorCurrency: deal.corridorCurrency,
    estimatedRebate: evaluation.estimatedRebate || `${deal.rebateUsdt} ${deal.corridorCurrency}`,
  });

  return c.json(
    {
      ok: false,
      status: "AWAITING_ANDROID_BIOMETRIC",
      plan,
      approval,
      evaluation,
      aiRisk,
      message: `${reasonPrefix}${aiRisk.reasoning}`,
    },
    202
  );
});

// -----------------------------------------------------------------------------
// 4. x402 Protected Routes (Self Agent ID Gate Runs BEFORE x402 Settlement!)
// -----------------------------------------------------------------------------

app.use("/v1/tier/verified", async (c, next) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; verified tier settlement is paused (HTTP 423).",
      423
    );
  }
  const cloned = c.req.raw.clone();
  const rawBody = await cloned.text();
  const parsed = (rawBody ? JSON.parse(rawBody) : {}) as {
    dealId?: string;
    claimRebate?: boolean;
  };
  const url = new URL(c.req.url);
  const pathWithQuery = `${url.pathname}${url.search}`;

  const selfCheck = await verifyVerifiedTierGate({
    headers: c.req.raw.headers,
    method: c.req.method,
    pathWithQuery,
    rawBody,
    dealId: parsed.claimRebate === false ? undefined : parsed.dealId,
  });

  if (!selfCheck.ok) {
    return jsonError(selfCheck.code, selfCheck.reason, selfCheck.httpStatus);
  }

  // Forward verified Self identity into request header (strict ASCII ByteString safe)
  c.header("X-Mohar-Self-Agent-Id", String(selfCheck.agentId));
  c.header(
    "X-Mohar-Human-Nullifier",
    selfCheck.nullifierPrefix.replace(/[^\x20-\x7E]/g, "...")
  );
  return next();
});

app.use("/v1/tier/*", async (c, next) => {
  const mw = getX402PaymentMiddleware();
  return mw(c, next);
});

app.post("/v1/tier/verified", async (c) => {
  const rawBody = await c.req.text();
  const body = (rawBody ? JSON.parse(rawBody) : {}) as {
    dealId?: string;
    merchant?: string;
    claimRebate?: boolean;
  };
  const allDeals = await getAllMerchantDeals();
  const deal = allDeals.find((d) => d.id === body.dealId) || allDeals[0];
  const quote = await getCorridorQuote(deal.corridorCurrency, deal.rebateUsdt);

  // Record 1-per-human claim if Self nullifier verified on this request (unless audit-only)
  const url = new URL(c.req.url);
  const selfCheck = await verifyVerifiedTierGate({
    headers: c.req.raw.headers,
    method: c.req.method,
    pathWithQuery: `${url.pathname}${url.search}`,
    rawBody,
  });
  if (selfCheck.ok && body.claimRebate !== false) {
    await recordRebateClaim(deal.id, selfCheck.nullifier);
  }

  return c.json({
    ok: true,
    tier: "verified_human",
    pricePaidUsd: "0.002",
    selfAgentId: selfCheck.ok ? selfCheck.agentId : null,
    humanNullifierPrefix: selfCheck.ok ? selfCheck.nullifierPrefix : null,
    deal: {
      id: deal.id,
      title: deal.title,
      verifiedPriceUsd: deal.verifiedPriceUsd,
      rebateUsdt: deal.rebateUsdt,
      corridorCurrency: deal.corridorCurrency,
    },
    sellerRiskAudit: {
      status: "APPROVED",
      sybilProtection: "Self Agent ID 1-per-human nullifier verified on-chain before x402 settlement",
      estimatedLocalRebate: `${quote.estimatedReceiveAmount} ${quote.corridor}`,
      attributionTag: getAttributionTag(),
    },
  });
});

app.post("/v1/tier/unverified", async (c) => {
  const rawBody = await c.req.text();
  const body = (rawBody ? JSON.parse(rawBody) : {}) as { dealId?: string };
  const deal = MERCHANT_DEALS.find((d) => d.id === body.dealId) || MERCHANT_DEALS[0];

  return c.json({
    ok: true,
    tier: "unverified_bot_surge",
    pricePaidUsd: "0.050",
    note: "Served via 25x anti-sybil surge rate; rebates remain locked until Self Agent ID verification.",
    dealId: deal.id,
    listPriceUsd: deal.listPriceUsd,
  });
});

app.post("/v1/audit", async (c) => {
  if (getSecurityPolicy().agentPaused) {
    return jsonError(
      "agent_paused_by_owner",
      "Emergency kill-switch is active; all autonomous executions are halted.",
      423
    );
  }
  const rawBody = await c.req.text();
  const url = new URL(c.req.url);
  const pathWithQuery = `${url.pathname}${url.search}`;
  const allowSurge = url.searchParams.get("surge") === "1";

  const gate = await evaluateAccessGate({
    headers: c.req.raw.headers,
    method: "POST",
    pathWithQuery,
    rawBody,
    allowUnverifiedWithSurge: allowSurge,
  });

  if (gate.httpStatus === 403) {
    return jsonError("agent_not_verified", gate.reason, 403);
  }
  if (gate.httpStatus === 429) {
    return jsonError("rate_or_human_limit", gate.reason, 429);
  }
  if (gate.httpStatus === 402) {
    return new Response(
      JSON.stringify({
        error: {
          code: "payment_required",
          message: gate.reason,
          route: gate.verified ? "/api/v1/tier/verified" : "/api/v1/tier/unverified",
          priceUsd: gate.priceUsd,
        },
      }),
      { status: 402, headers: { "Content-Type": "application/json" } }
    );
  }

  const parsed = (rawBody ? JSON.parse(rawBody) : {}) as { dealId?: string };
  const deal = MERCHANT_DEALS.find((d) => d.id === parsed.dealId) || MERCHANT_DEALS[0];
  const quote = await getCorridorQuote(deal.corridorCurrency, deal.rebateUsdt);

  return c.json({
    ok: true,
    gate,
    deal,
    rebatePreview: quote,
  });
});

// -----------------------------------------------------------------------------
// 5. Interactive Workbench Gate Demo (Runs Real Self Verifier + Real x402 Tx!)
// -----------------------------------------------------------------------------

app.post("/demo/gate", async (c) => {
  loadLocalEnv();
  const net = getActiveNetwork();
  const body = (await c.req.json().catch(() => ({}))) as {
    scenario: "bot_403" | "verified_free" | "sibling_429" | "live_x402_paid";
    dealId?: string;
  };
  const deal = MERCHANT_DEALS.find((d) => d.id === body.dealId) || MERCHANT_DEALS[0];
  const scenario = body.scenario || "bot_403";

  if (getSecurityPolicy().agentPaused) {
    const receipt = await appendReceipt({
      network: net.key,
      track: "altana",
      action: "Halted execution via Owner Emergency Kill-Switch",
      actorType: "builder_self_test",
      actorLabel: "Security Policy Guard",
      statusCode: 423,
      amountUsd: "0.00",
      asset: "KILLSWITCH",
      note: "Emergency pause active: resume agent execution in the Security Control Center to continue.",
    });
    return c.json({
      scenario,
      stamp: "423 PAUSED",
      httpStatus: 423,
      headline: "Execution blocked by Owner Emergency Kill-Switch",
      detail: receipt.note,
      receipt,
      rawPayload: { error: "agent_paused_by_owner", policy: getSecurityPolicy() },
    });
  }

  if (scenario === "bot_403") {
    const botPk = process.env.AGENT_UNVERIFIED_PRIVATE_KEY as `0x${string}` | undefined;
    const botAddr = botPk ? privateKeyToAccount(botPk).address : "0xBBB26E15Db69Af453B058fce3D61b718417DD8b2";
    const res = await evaluateAccessGate({
      headers: new Headers(),
      method: "POST",
      pathWithQuery: "/api/v1/audit",
      rawBody: JSON.stringify({ dealId: deal.id }),
      allowUnverifiedWithSurge: false,
    });
    const receipt = await appendReceipt({
      network: net.key,
      track: "self_agent_id",
      action: "Refused unverified bot on member deal gate",
      actorType: "builder_self_test",
      actorLabel: botAddr,
      statusCode: 403,
      amountUsd: "0.00",
      asset: "USDC",
      note: res.reason,
    });
    return c.json({
      scenario,
      stamp: "403 REFUSED",
      httpStatus: 403,
      headline: "Unverified bot rejected before price reveal",
      detail: res.reason,
      receipt,
      rawPayload: res,
    });
  }

  if (scenario === "verified_free") {
    const verifiedPk = (
      process.env.SELF_VERIFIED_AGENT_PRIVATE_KEY || process.env.AGENT_VERIFIED_PRIVATE_KEY
    ) as `0x${string}` | undefined;
    if (!verifiedPk) {
      return jsonError("missing_wallet", "SELF_VERIFIED_AGENT_PRIVATE_KEY not configured", 400);
    }
    const rawBody = JSON.stringify({ dealId: deal.id });
    const appUrl = getAppUrl();
    const selfAgent = await createSelfAgentInstance(verifiedPk);
    const signedHeaders = await selfAgent.signRequest("POST", `${appUrl}/api/v1/audit`, rawBody);
    const headers = new Headers({ "Content-Type": "application/json", ...signedHeaders });

    const gate = await evaluateAccessGate({
      headers,
      method: "POST",
      pathWithQuery: "/api/v1/audit",
      rawBody,
      allowUnverifiedWithSurge: false,
    });
    const quote = await getCorridorQuote(deal.corridorCurrency, deal.rebateUsdt);

    const receipt = await appendReceipt({
      network: net.key,
      track: "self_agent_id",
      action:
        gate.httpStatus === 200
          ? `Verified human agent #${gate.agentId} unlocked member deal (${deal.verifiedPriceUsd} USD vs ${deal.listPriceUsd} USD)`
          : `SelfAgentRegistry checked ${gate.agentAddress || privateKeyToAccount(verifiedPk).address} -> HTTP ${gate.httpStatus}`,
      actorType: "builder_self_test",
      actorLabel: gate.agentAddress || privateKeyToAccount(verifiedPk).address,
      statusCode: gate.httpStatus,
      amountUsd: gate.priceUsd,
      asset: gate.httpStatus === 200 ? "SELF_QUOTA" : "USDC",
      nullifierPrefix: gate.nullifierPrefix ?? undefined,
      note: gate.reason,
    });

    return c.json({
      scenario,
      stamp: gate.httpStatus === 200 ? "VERIFIED HUMAN" : `HTTP ${gate.httpStatus}`,
      httpStatus: gate.httpStatus,
      headline:
        gate.httpStatus === 200
          ? `Verified Agent #${gate.agentId} unlocked ${deal.title} (\$${deal.verifiedPriceUsd})`
          : `On-chain SelfAgentRegistry check returned HTTP ${gate.httpStatus}`,
      detail: gate.reason,
      receipt,
      rawPayload: { gate, deal, quote },
    });
  }

  if (scenario === "sibling_429") {
    const siblingPk = (
      process.env.SELF_SIBLING_AGENT_PRIVATE_KEY || process.env.AGENT_SIBLING_PRIVATE_KEY
    ) as `0x${string}` | undefined;
    if (!siblingPk) {
      return jsonError("missing_wallet", "SELF_SIBLING_AGENT_PRIVATE_KEY not configured", 400);
    }
    const sybilDealKey = `${deal.id}:rebate`;
    const rawBody = JSON.stringify({ dealId: sybilDealKey });
    const appUrl = getAppUrl();
    const siblingAgent = await createSelfAgentInstance(siblingPk);
    const signedHeaders = await siblingAgent.signRequest("POST", `${appUrl}/api/v1/tier/verified`, rawBody);
    const headers = new Headers({ "Content-Type": "application/json", ...signedHeaders });

    // First verify primary agent's real Self proof if configured so shared nullifier claim is live
    const primaryPk = (
      process.env.SELF_VERIFIED_AGENT_PRIVATE_KEY || process.env.AGENT_VERIFIED_PRIVATE_KEY
    ) as `0x${string}` | undefined;
    if (primaryPk) {
      const primaryAgent = await createSelfAgentInstance(primaryPk);
      const pHeaders = new Headers({
        "Content-Type": "application/json",
        ...(await primaryAgent.signRequest("POST", `${appUrl}/api/v1/tier/verified`, rawBody)),
      });
      const pCheck = await verifyVerifiedTierGate({
        headers: pHeaders,
        method: "POST",
        pathWithQuery: "/api/v1/tier/verified",
        rawBody,
      });
      if (pCheck.ok) {
        await recordRebateClaim(sybilDealKey, pCheck.nullifier);
      }
    }

    const siblingCheck = await verifyVerifiedTierGate({
      headers,
      method: "POST",
      pathWithQuery: "/api/v1/tier/verified",
      rawBody,
      dealId: sybilDealKey,
    });

    const siblingAddr = privateKeyToAccount(siblingPk).address;
    const status = siblingCheck.ok ? 200 : siblingCheck.httpStatus;
    const detail = siblingCheck.ok
      ? `Sibling agent #${siblingCheck.agentId} verified on SelfAgentRegistry (first claim on ${deal.id}).`
      : siblingCheck.reason;

    const receipt = await appendReceipt({
      network: net.key,
      track: "self_agent_id",
      action:
        status === 429
          ? "Blocked sibling agent sharing on-chain human nullifier (HTTP 429)"
          : `Sibling SelfAgentRegistry check -> HTTP ${status}`,
      actorType: "builder_self_test",
      actorLabel: siblingAddr,
      statusCode: status,
      amountUsd: "0.00",
      asset: status === 429 ? "NULLIFIER_CAP" : "USDC",
      nullifierPrefix: siblingCheck.nullifierPrefix ?? undefined,
      note: detail,
    });

    return c.json({
      scenario,
      stamp: status === 429 ? "429 SYBIL BLOCKED" : status === 200 ? "CLAIMED" : `HTTP ${status}`,
      httpStatus: status,
      headline:
        status === 429
          ? "Sibling agent sharing the same real Self nullifier stopped"
          : `Live SelfAgentRegistry check returned HTTP ${status}`,
      detail,
      receipt,
      rawPayload: siblingCheck,
    });
  }

  // Live on-chain x402 settlement via Celo Sepolia / Mainnet native facilitator
  const pk = (
    process.env.SELF_VERIFIED_AGENT_PRIVATE_KEY || process.env.AGENT_VERIFIED_PRIVATE_KEY
  ) as `0x${string}` | undefined;
  if (!pk) {
    return jsonError("missing_wallet", "SELF_VERIFIED_AGENT_PRIVATE_KEY not configured", 400);
  }
  const appUrl = getAppUrl();
  const { fetchWithSelfAndX402, decodeSettlement, address } = createSelfX402Fetch(pk);
  const res = await fetchWithSelfAndX402(`${appUrl}/api/v1/tier/verified`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId: deal.id, claimRebate: false }),
  });

  const payload = await res.json().catch(() => ({}));
  const settlement = decodeSettlement(res);
  const txHash = settlement?.transaction;
  const receipt = await appendReceipt({
    network: net.key,
    track: "self_agent_id",
    action: `Settled verified-tier x402 audit (${net.label})`,
    actorType: "builder_self_test",
    actorLabel: address,
    statusCode: res.status,
    amountUsd: "0.002",
    asset: "USDC",
    txHash,
    explorerUrl: txHash ? getExplorerTxUrl(txHash, net.key) : undefined,
    attributionTag: getAttributionTag(),
    note: txHash
      ? `Settled via ${net.x402FacilitatorUrl} in gasless EIP-3009 USDC`
      : `x402 response status ${res.status}`,
  });

  return c.json({
    scenario,
    stamp: res.ok ? "x402 SETTLED" : `HTTP ${res.status}`,
    httpStatus: res.status,
    headline: res.ok
      ? `Settled \$0.002 USDC over Celo x402 (${net.key})`
      : "x402 settlement did not complete",
    detail: receipt.note,
    receipt,
    rawPayload: { settlement, payload },
  });
});

export const GET = handle(app);
export const POST = handle(app);
export const OPTIONS = handle(app);
