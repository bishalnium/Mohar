import type { SelfAgent, SelfAgentVerifier, VerificationResult } from "@selfxyz/agent-sdk";
import {
  createPublicClient,
  http,
  keccak256,
  pad,
  parseAbi,
  recoverMessageAddress,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { loadLocalEnv } from "../config/env";
import { getActiveNetwork } from "../config/networks";
import { checkBotRateLimit, consumeHumanFreeQuota, hasRebateClaim } from "./store";

const SELF_REGISTRY_ABI = parseAbi([
  "function isVerifiedAgent(bytes32 agentPubKey) view returns (bool)",
  "function getAgentId(bytes32 agentPubKey) view returns (uint256)",
  "function hasHumanProof(uint256 agentId) view returns (bool)",
  "function getHumanNullifier(uint256 agentId) view returns (uint256)",
  "function getAgentCountForHuman(uint256 nullifier) view returns (uint256)",
  "function isProofFresh(uint256 agentId) view returns (bool)",
]);

async function loadSelfSdk() {
  return import("@selfxyz/agent-sdk");
}

function canonicalizeSelfUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      const parsed = new URL(url);
      return (parsed.pathname || "/") + parsed.search;
    } catch {
      return url;
    }
  }
  if (url.startsWith("?")) return `/${url}`;
  if (url.startsWith("/")) return url;
  return `/${url}`;
}

export function computeSelfSigningHash(
  timestamp: string,
  method: string,
  url: string,
  body?: string
): Hex {
  const canonicalUrl = canonicalizeSelfUrl(url);
  const bodyHash = keccak256(toBytes(body ?? ""));
  return keccak256(toBytes(timestamp + method.toUpperCase() + canonicalUrl + bodyHash));
}

async function verifySelfSignatureWithViem(params: {
  signature: string;
  timestamp: string;
  method: string;
  pathWithQuery: string;
  rawBody: string;
}): Promise<VerificationResult> {
  const net = getActiveNetwork();
  const tsMs = Number(params.timestamp);
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > 120_000) {
    return {
      valid: false,
      agentAddress: "",
      agentKey: "",
      agentId: 0n,
      agentCount: 0,
      nullifier: 0n,
      error: "Self request timestamp expired or invalid (>120s)",
    } as unknown as VerificationResult;
  }

  let agentAddress: Address;
  try {
    const msgHash = computeSelfSigningHash(
      params.timestamp,
      params.method,
      params.pathWithQuery,
      params.rawBody
    );
    agentAddress = await recoverMessageAddress({
      message: { raw: msgHash },
      signature: params.signature as Hex,
    });
  } catch {
    return {
      valid: false,
      agentAddress: "",
      agentKey: "",
      agentId: 0n,
      agentCount: 0,
      nullifier: 0n,
      error: "Invalid Self EIP-191 signature",
    } as unknown as VerificationResult;
  }

  const pc = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const agentKey = pad(agentAddress, { size: 32 });

  const [isVerified, agentId] = await Promise.all([
    pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "isVerifiedAgent",
      args: [agentKey],
    }),
    pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "getAgentId",
      args: [agentKey],
    }),
  ]);

  if (!isVerified || agentId === 0n) {
    return {
      valid: false,
      agentAddress,
      agentKey,
      agentId,
      agentCount: 0,
      nullifier: 0n,
      error: "Agent is not registered with a human proof on Celo SelfAgentRegistry",
    } as unknown as VerificationResult;
  }

  const [hasProof, isFresh, nullifier] = await Promise.all([
    pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "hasHumanProof",
      args: [agentId],
    }),
    pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "isProofFresh",
      args: [agentId],
    }),
    pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "getHumanNullifier",
      args: [agentId],
    }),
  ]);

  const agentCount = Number(
    await pc.readContract({
      address: net.selfRegistry,
      abi: SELF_REGISTRY_ABI,
      functionName: "getAgentCountForHuman",
      args: [nullifier],
    })
  );

  if (!hasProof || !isFresh) {
    return {
      valid: false,
      agentAddress,
      agentKey,
      agentId,
      agentCount,
      nullifier,
      error: "Self Agent ID proof is missing or expired on-chain",
    } as unknown as VerificationResult;
  }

  if (agentCount > 3) {
    return {
      valid: false,
      agentAddress,
      agentKey,
      agentId,
      agentCount,
      nullifier,
      error: `Sybil limit exceeded (${agentCount} agents > 3 max per human)`,
    } as unknown as VerificationResult;
  }

  return {
    valid: true,
    agentAddress,
    agentKey,
    agentId,
    agentCount,
    nullifier,
  } as unknown as VerificationResult;
}

export type GateVerdictCode =
  | "ALLOW_FREE_HUMAN"
  | "REQUIRE_X402_VERIFIED"
  | "REQUIRE_X402_BOT_SURGE"
  | "DENY_UNVERIFIED_403"
  | "DENY_NULLIFIER_QUOTA_429"
  | "DENY_BOT_RATE_LIMIT_429";

export interface GateDecision {
  verdict: GateVerdictCode;
  httpStatus: 200 | 402 | 403 | 429;
  verified: boolean;
  agentAddress: string | null;
  agentId: string | null;
  nullifier: string | null;
  nullifierPrefix: string | null;
  quotaUsed?: number;
  quotaRemaining?: number;
  priceUsd: string;
  reason: string;
  mode: "onchain_self" | "missing_headers" | "unverified_wallet";
}

let cachedVerifierKey = "";
let cachedVerifier: SelfAgentVerifier | null = null;

/**
 * Returns a configured SelfAgentVerifier for the active Celo network.
 * Note: .requireOFAC() is intentionally omitted so Indian e-Aadhaar proofs
 * (where ofac[0] === false) and NFC passports are both accepted cleanly.
 */
export async function getSelfVerifier(): Promise<SelfAgentVerifier> {
  const net = getActiveNetwork();
  const key = `${net.selfNetwork}:${net.selfRegistry}:${net.rpcUrl}`;
  if (!cachedVerifier || cachedVerifierKey !== key) {
    const { SelfAgentVerifier: VerifierCtor } = await loadSelfSdk();
    cachedVerifier = VerifierCtor.create()
      .network(net.selfNetwork)
      .registry(net.selfRegistry)
      .rpc(net.rpcUrl)
      .sybilLimit(3)
      // Disable strict nonce cache so @x402/fetch 402 -> paid retry with identical Self headers succeeds;
      // maxAge(120_000) bounds replay window cleanly.
      .replayProtection(false)
      .maxAge(120_000)
      .build();
    cachedVerifierKey = key;
  }
  return cachedVerifier;
}

export function extractSelfHeaders(headers: Headers | Record<string, string | undefined>): {
  signature?: string;
  timestamp?: string;
} {
  if (headers instanceof Headers) {
    return {
      signature: headers.get("x-self-agent-signature") ?? undefined,
      timestamp: headers.get("x-self-agent-timestamp") ?? undefined,
    };
  }
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
  );
  return {
    signature: lower["x-self-agent-signature"],
    timestamp: lower["x-self-agent-timestamp"],
  };
}

export async function verifySelfSignature(params: {
  headers: Headers | Record<string, string | undefined>;
  method: string;
  pathWithQuery: string;
  rawBody: string;
}): Promise<VerificationResult | null> {
  const { signature, timestamp } = extractSelfHeaders(params.headers);
  if (!signature || !timestamp) return null;

  try {
    const verifier = await getSelfVerifier();
    return await verifier.verify({
      signature,
      timestamp,
      method: params.method,
      url: params.pathWithQuery,
      body: params.rawBody,
    });
  } catch {
    return verifySelfSignatureWithViem({
      signature,
      timestamp,
      method: params.method,
      pathWithQuery: params.pathWithQuery,
      rawBody: params.rawBody,
    });
  }
}

/**
 * Evaluates a request against Self Agent ID proof-of-human, per-human nullifier
 * daily quota (3 free audits/day shared across all agents of the same human),
 * and anti-sybil x402 pricing tiers ($0.002 verified vs $0.05 unverified bot).
 */
export async function evaluateAccessGate(params: {
  headers: Headers;
  method: string;
  pathWithQuery: string;
  rawBody: string;
  allowUnverifiedWithSurge?: boolean;
}): Promise<GateDecision> {
  const { signature, timestamp } = extractSelfHeaders(params.headers);
  if (!signature || !timestamp) {
    if (!params.allowUnverifiedWithSurge) {
      return {
        verdict: "DENY_UNVERIFIED_403",
        httpStatus: 403,
        verified: false,
        agentAddress: null,
        agentId: null,
        nullifier: null,
        nullifierPrefix: null,
        priceUsd: "0.05",
        reason: "Missing x-self-agent-signature / x-self-agent-timestamp headers.",
        mode: "missing_headers",
      };
    }
    const rl = await checkBotRateLimit("anonymous_bot", 2);
    if (!rl.allowed) {
      return {
        verdict: "DENY_BOT_RATE_LIMIT_429",
        httpStatus: 429,
        verified: false,
        agentAddress: null,
        agentId: null,
        nullifier: null,
        nullifierPrefix: null,
        priceUsd: "0.05",
        reason: `Anonymous bot rate limit reached (2/min). Retry in ${rl.retryAfterSec}s or verify with Self Agent ID.`,
        mode: "missing_headers",
      };
    }
    return {
      verdict: "REQUIRE_X402_BOT_SURGE",
      httpStatus: 402,
      verified: false,
      agentAddress: null,
      agentId: null,
      nullifier: null,
      nullifierPrefix: null,
      priceUsd: "0.05",
      reason: "Unverified caller routed to 25x anti-sybil x402 tier ($0.05 USDC).",
      mode: "missing_headers",
    };
  }

  const verification = await verifySelfSignature({
    headers: params.headers,
    method: params.method,
    pathWithQuery: params.pathWithQuery,
    rawBody: params.rawBody,
  });

  if (!verification || !verification.valid) {
    if (!params.allowUnverifiedWithSurge) {
      return {
        verdict: "DENY_UNVERIFIED_403",
        httpStatus: 403,
        verified: false,
        agentAddress: verification?.agentAddress ?? null,
        agentId: verification ? verification.agentId.toString() : null,
        nullifier: null,
        nullifierPrefix: null,
        priceUsd: "0.05",
        reason: verification?.error || "Agent not verified with fresh Proof-of-Human on Self registry.",
        mode: "unverified_wallet",
      };
    }

    const botKey = verification?.agentAddress || "unverified_bot";
    const rl = await checkBotRateLimit(botKey, 2);
    if (!rl.allowed) {
      return {
        verdict: "DENY_BOT_RATE_LIMIT_429",
        httpStatus: 429,
        verified: false,
        agentAddress: verification?.agentAddress ?? null,
        agentId: null,
        nullifier: null,
        nullifierPrefix: null,
        priceUsd: "0.05",
        reason: `Unverified bot rate limit exceeded (2/min). Retry in ${rl.retryAfterSec}s.`,
        mode: "unverified_wallet",
      };
    }

    return {
      verdict: "REQUIRE_X402_BOT_SURGE",
      httpStatus: 402,
      verified: false,
      agentAddress: verification?.agentAddress ?? null,
      agentId: null,
      nullifier: null,
      nullifierPrefix: null,
      priceUsd: "0.05",
      reason:
        verification?.error ||
        "Agent lacks human proof on Celo SelfAgentRegistry; 25x bot surge ($0.05 USDC) applies.",
      mode: "unverified_wallet",
    };
  }

  const nullifierStr = verification.nullifier.toString();
  const nullifierPrefix = `${nullifierStr.slice(0, 8)}...${nullifierStr.slice(-4)}`;
  const quota = await consumeHumanFreeQuota(nullifierStr, 3);

  if (!quota.allowed) {
    return {
      verdict: "REQUIRE_X402_VERIFIED",
      httpStatus: 402,
      verified: true,
      agentAddress: verification.agentAddress,
      agentId: verification.agentId.toString(),
      nullifier: nullifierStr,
      nullifierPrefix,
      quotaUsed: quota.used,
      quotaRemaining: 0,
      priceUsd: "0.002",
      reason: `Human daily free quota (${quota.used}/3) exhausted across all sibling agents; verified x402 tier ($0.002 USDC) applies.`,
      mode: "onchain_self",
    };
  }

  return {
    verdict: "ALLOW_FREE_HUMAN",
    httpStatus: 200,
    verified: true,
    agentAddress: verification.agentAddress,
    agentId: verification.agentId.toString(),
    nullifier: nullifierStr,
    nullifierPrefix,
    quotaUsed: quota.used,
    quotaRemaining: quota.remaining,
    priceUsd: "0.00",
    reason: `Verified human-backed agent #${verification.agentId.toString()} (${quota.used}/3 daily free quota used).`,
    mode: "onchain_self",
  };
}

export async function createSelfAgentInstance(privateKey?: string): Promise<SelfAgent> {
  loadLocalEnv();
  const net = getActiveNetwork();
  const pk = (
    privateKey ||
    process.env.SELF_VERIFIED_AGENT_PRIVATE_KEY ||
    process.env.AGENT_VERIFIED_PRIVATE_KEY
  ) as Hex | undefined;
  if (!pk) throw new Error("Missing SELF_VERIFIED_AGENT_PRIVATE_KEY / AGENT_VERIFIED_PRIVATE_KEY in environment.");
  try {
    const { SelfAgent: SelfAgentCtor } = await loadSelfSdk();
    return new SelfAgentCtor({
      privateKey: pk,
      network: net.selfNetwork,
      registryAddress: net.selfRegistry,
      rpcUrl: net.rpcUrl,
    });
  } catch {
    const account = privateKeyToAccount(pk);
    return {
      address: account.address,
      signRequest: async (method: string, url: string, body?: string) => {
        const timestamp = Date.now().toString();
        const msgHash = computeSelfSigningHash(timestamp, method, url, body);
        const signature = await account.signMessage({ message: { raw: msgHash } });
        return {
          "x-self-agent-address": account.address,
          "x-self-agent-signature": signature,
          "x-self-agent-timestamp": timestamp,
        };
      },
    } as unknown as SelfAgent;
  }
}

/**
 * Enforces real on-chain Self Agent ID proof-of-human and 1-claim-per-human
 * nullifier limits BEFORE x402 payment settlement on `/api/v1/tier/verified`.
 */
export async function verifyVerifiedTierGate(params: {
  headers: Headers;
  method: string;
  pathWithQuery: string;
  rawBody: string;
  dealId?: string;
}): Promise<
  | {
      ok: true;
      agentAddress: string;
      agentId: string;
      nullifier: string;
      nullifierPrefix: string;
    }
  | {
      ok: false;
      httpStatus: 403 | 429;
      code: "agent_not_verified" | "per_human_limit";
      reason: string;
      agentAddress: string | null;
      nullifierPrefix: string | null;
    }
> {
  const { signature, timestamp } = extractSelfHeaders(params.headers);
  if (!signature || !timestamp) {
    return {
      ok: false,
      httpStatus: 403,
      code: "agent_not_verified",
      reason:
        "Missing x-self-agent-signature / x-self-agent-timestamp headers. Verified tier requires Self Agent ID proof before x402 settlement.",
      agentAddress: null,
      nullifierPrefix: null,
    };
  }

  const verification = await verifySelfSignature({
    headers: params.headers,
    method: params.method,
    pathWithQuery: params.pathWithQuery,
    rawBody: params.rawBody,
  });

  if (!verification || !verification.valid) {
    return {
      ok: false,
      httpStatus: 403,
      code: "agent_not_verified",
      reason:
        verification?.error ||
        "Agent does not hold a valid, fresh Proof-of-Human on SelfAgentRegistry.",
      agentAddress: verification?.agentAddress ?? null,
      nullifierPrefix: null,
    };
  }

  const nullifier = verification.nullifier.toString();
  const nullifierPrefix = `${nullifier.slice(0, 8)}...${nullifier.slice(-4)}`;

  if (params.dealId) {
    const alreadyClaimed = await hasRebateClaim(params.dealId, nullifier);
    if (alreadyClaimed) {
      return {
        ok: false,
        httpStatus: 429,
        code: "per_human_limit",
        reason: `Human nullifier ${nullifierPrefix} already claimed deal ${params.dealId} across sibling agents (1 claim per human enforced before x402 payment).`,
        agentAddress: verification.agentAddress,
        nullifierPrefix,
      };
    }
  }

  return {
    ok: true,
    agentAddress: verification.agentAddress,
    agentId: verification.agentId.toString(),
    nullifier,
    nullifierPrefix,
  };
}
