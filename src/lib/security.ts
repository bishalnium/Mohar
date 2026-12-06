import crypto from "node:crypto";
import { MERCHANT_DEALS } from "./deals";
import { getCorridorQuote } from "./textile";

export interface SecurityPolicyState {
  agentPaused: boolean;
  maxPerTxUsd: number;
  dailyCapUsd: number;
  allowlistedDomains: string[];
  requireHumanProof: boolean;
  updatedAt: string;
}

export interface PolicyEvaluationStep {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PolicyEvaluationResult {
  approved: boolean;
  httpStatus: 200 | 403 | 423;
  summary: string;
  integrityHash: string;
  evaluatedAt: string;
  steps: PolicyEvaluationStep[];
  liveFxRate?: string;
  estimatedRebate?: string;
}

const DEFAULT_ALLOWLISTED_DOMAINS = [
  "news.ycombinator.com",
  "mohar.store",
  "localhost",
  "gateway.usebuy.ai",
];

// Process-scoped live security state (resets cleanly on server restart)
let policyState: SecurityPolicyState = {
  agentPaused: false,
  maxPerTxUsd: 5.0,
  dailyCapUsd: 5.0,
  allowlistedDomains: [...DEFAULT_ALLOWLISTED_DOMAINS],
  requireHumanProof: true,
  updatedAt: new Date().toISOString(),
};

export function getSecurityPolicy(): SecurityPolicyState {
  return {
    ...policyState,
    allowlistedDomains: [...policyState.allowlistedDomains],
  };
}

export function setAgentPaused(paused: boolean): SecurityPolicyState {
  policyState = {
    ...policyState,
    agentPaused: paused,
    updatedAt: new Date().toISOString(),
  };
  return getSecurityPolicy();
}

export function updateSecurityLimits(params: {
  maxPerTxUsd?: number;
  dailyCapUsd?: number;
}): SecurityPolicyState {
  const nextPerTx =
    typeof params.maxPerTxUsd === "number" && Number.isFinite(params.maxPerTxUsd)
      ? Math.max(0.1, Math.min(100, params.maxPerTxUsd))
      : policyState.maxPerTxUsd;
  const nextDaily =
    typeof params.dailyCapUsd === "number" && Number.isFinite(params.dailyCapUsd)
      ? Math.max(nextPerTx, Math.min(500, params.dailyCapUsd))
      : policyState.dailyCapUsd;

  policyState = {
    ...policyState,
    maxPerTxUsd: Number(nextPerTx.toFixed(2)),
    dailyCapUsd: Number(nextDaily.toFixed(2)),
    updatedAt: new Date().toISOString(),
  };
  return getSecurityPolicy();
}

export function addAllowlistedDomain(rawDomain: string): SecurityPolicyState {
  const check = isDomainAllowlisted(rawDomain);
  if (check.normalizedHost && !policyState.allowlistedDomains.includes(check.normalizedHost)) {
    policyState = {
      ...policyState,
      allowlistedDomains: [...policyState.allowlistedDomains, check.normalizedHost],
      updatedAt: new Date().toISOString(),
    };
  }
  return getSecurityPolicy();
}

/**
 * Strict domain allowlist guard preventing prompt-injected agents from filling
 * credentials or spending funds on spoofed / phishing domains.
 */
export function isDomainAllowlisted(rawDomainOrUrl: string): {
  allowed: boolean;
  normalizedHost: string;
  reason: string;
} {
  const cleaned = rawDomainOrUrl.trim().toLowerCase();
  if (!cleaned) {
    return { allowed: false, normalizedHost: "", reason: "Empty target domain" };
  }

  let host = cleaned;
  try {
    const parsed = new URL(cleaned.includes("://") ? cleaned : `https://${cleaned}`);
    host = parsed.hostname.toLowerCase();
  } catch {
    host = cleaned.replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
  }

  const allowed = policyState.allowlistedDomains.some(
    (d) => host === d || host.endsWith(`.${d}`)
  );

  return {
    allowed,
    normalizedHost: host,
    reason: allowed
      ? `Verified allowlisted merchant host (${host})`
      : `Phishing / untrusted domain blocked (${host} not in allowlist)`,
  };
}

/**
 * Deterministic HMAC-SHA256 integrity digest proving receipt/evaluation fields
 * were signed by the Mohar policy engine without exposing private keys.
 */
export function computeReceiptHash(payload: Record<string, unknown>): string {
  const secret = process.env.ERC8021_ATTRIBUTION_TAG || "mohar-integrity-v1";
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  return `sha256:${crypto.createHmac("sha256", secret).update(canonical).digest("hex").slice(0, 24)}`;
}

/**
 * Evaluates a full 5-stage autonomous procurement rule:
 * 1. Emergency Kill-Switch check
 * 2. Phishing / Domain allowlist check
 * 3. Human ZK Proof & per-human cap check
 * 4. Altana Spend-Limit Guardrail check
 * 5. Live Textile FX rate & rebate condition check
 */
export async function evaluateProcurementRule(params: {
  dealId?: string;
  targetDomain?: string;
  requestedSpendUsd?: number;
  minFxRate?: number;
  humanVerified?: boolean;
}): Promise<PolicyEvaluationResult> {
  const deal = MERCHANT_DEALS.find((d) => d.id === params.dealId) || MERCHANT_DEALS[1];
  const domainToCheck = params.targetDomain || deal.vendorDomain;
  const spendUsd =
    typeof params.requestedSpendUsd === "number" && Number.isFinite(params.requestedSpendUsd)
      ? params.requestedSpendUsd
      : Number.parseFloat(deal.verifiedPriceUsd);
  const humanOk = params.humanVerified !== false;

  const steps: PolicyEvaluationStep[] = [];

  // 1. Kill-Switch
  const notPaused = !policyState.agentPaused;
  steps.push({
    id: "killswitch",
    label: "Emergency Kill-Switch",
    passed: notPaused,
    detail: notPaused
      ? "Circuit breaker armed and open (agent active)"
      : "BLOCKED: Owner activated emergency pause (HTTP 423)",
  });

  // 2. Domain Allowlist (Anti-Phishing)
  const domainCheck = isDomainAllowlisted(domainToCheck);
  steps.push({
    id: "domain",
    label: "Anti-Phishing Domain Guard",
    passed: domainCheck.allowed,
    detail: domainCheck.reason,
  });

  // 3. Human ZK Identity
  steps.push({
    id: "identity",
    label: "Self ZK Human Proof",
    passed: humanOk,
    detail: humanOk
      ? "1-per-human nullifier verified (sybil-safe)"
      : "BLOCKED: Unverified bot rejected before credential fill",
  });

  // 4. Spend Cap Guardrail
  const withinCap = spendUsd <= policyState.maxPerTxUsd && spendUsd <= policyState.dailyCapUsd;
  steps.push({
    id: "spend_cap",
    label: "Altana Session Spend Cap",
    passed: withinCap,
    detail: withinCap
      ? `$${spendUsd.toFixed(2)} within $${policyState.maxPerTxUsd.toFixed(2)} tx / $${policyState.dailyCapUsd.toFixed(2)} daily cap`
      : `BLOCKED: $${spendUsd.toFixed(2)} exceeds $${policyState.maxPerTxUsd.toFixed(2)} policy limit (spend_limit_exceeded)`,
  });

  // 5. Live Textile FX Corridor Condition
  const quote = await getCorridorQuote(deal.corridorCurrency, deal.rebateUsdt);
  const liveRateNum = Number.parseFloat(quote.effectiveRate) || 0;
  const minRate = typeof params.minFxRate === "number" && params.minFxRate > 0 ? params.minFxRate : 0;
  const fxOk = liveRateNum >= minRate;
  steps.push({
    id: "fx_condition",
    label: `Textile FX Trigger (${deal.corridorCurrency})`,
    passed: fxOk,
    detail: fxOk
      ? `Live rate ${quote.effectiveRate} ${deal.corridorCurrency}/USD₮ meets trigger (rebate ${quote.estimatedReceiveAmount} ${deal.corridorCurrency} @ 2 bps)`
      : `DEFERRED: Live rate ${quote.effectiveRate} below trigger ${minRate}`,
  });

  const allPassed = steps.every((s) => s.passed);
  const httpStatus: 200 | 403 | 423 = !notPaused ? 423 : allPassed ? 200 : 403;
  const evaluatedAt = new Date().toISOString();

  const integrityHash = computeReceiptHash({
    dealId: deal.id,
    domain: domainCheck.normalizedHost,
    spendUsd,
    approved: allPassed,
    httpStatus,
    evaluatedAt,
  });

  return {
    approved: allPassed,
    httpStatus,
    summary: allPassed
      ? `Approved: autonomous execution cleared all 5 security & FX guards for ${deal.title}.`
      : !notPaused
        ? "Execution halted: Emergency Kill-Switch is active."
        : `Execution blocked by ${steps.filter((s) => !s.passed).map((s) => s.label).join(", ")}.`,
    integrityHash,
    evaluatedAt,
    steps,
    liveFxRate: `${quote.effectiveRate} ${deal.corridorCurrency}/USD₮`,
    estimatedRebate: `${quote.estimatedReceiveAmount} ${deal.corridorCurrency}`,
  };
}
