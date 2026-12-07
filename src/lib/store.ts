import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { loadLocalEnv } from "../config/env";
import type { CeloNetworkKey } from "../config/networks";
import { MERCHANT_DEALS, type MerchantDeal } from "./deals";

export type ActorType = "builder_self_test" | "independent_external_user";

export interface ReceiptRecord {
  id: string;
  createdAt: string;
  network: CeloNetworkKey;
  track: "self_agent_id" | "agent_vault" | "altana" | "textile_fx" | "erc8004";
  action: string;
  actorType: ActorType;
  actorLabel: string;
  statusCode: number;
  amountUsd: string;
  asset: string;
  txHash?: string;
  explorerUrl?: string;
  attributionTag?: string;
  nullifierPrefix?: string;
  note: string;
}

export interface VaultProofSnapshot {
  lastCheckedAt: string;
  loginSite: string;
  loginTokenLabel: string;
  mockTokensCount: number;
  walletHandle: string | null;
  redactionMode: "blackout" | "fields" | "none" | "pending";
  snapshotBlockedReason: string | null;
  limitBreachDemo: {
    triggered: boolean;
    errorCode: string;
    capUsd: string;
    attemptedUsd: string;
    note: string;
  };
  usebuyReceipts: Array<{
    endpoint: string;
    costUsd: string;
    status: string;
    txHash?: string;
    timestamp: string;
  }>;
}

export interface AltanaProofSnapshot {
  lastCheckedAt: string;
  network: CeloNetworkKey;
  smartWalletAddress: string | null;
  explorerUrl: string | null;
  sessionKeyAddress: string | null;
  dailySpendCapUsd: string;
  allowlistedTargets: string[];
  grantTxHash: string | null;
  inPolicyTxHash: string | null;
  negativePolicyTest: {
    tested: boolean;
    errorCode: string;
    detail: string;
  } | null;
  revokeDemo: {
    disposableGrantTxHash: string | null;
    revokeTxHash: string | null;
    keyValidAfterRevoke: boolean | null;
  } | null;
}

export interface WalletProfile {
  address: string;
  firstSeenAt: string;
  lastSeenAt: string;
  visits: number;
  walkthroughCompleted: boolean;
  walkthroughCompletedAt: string | null;
}

export interface CustomMerchantListing extends MerchantDeal {
  sellerName: string;
  sellerWallet: string;
  deliverableUrl: string;
  deliverableNote: string;
  createdAt: string;
}

export interface CheckoutEntitlement {
  orderId: string;
  createdAt: string;
  dealId: string;
  dealTitle: string;
  merchant: string;
  buyerName: string;
  buyerWallet?: string;
  destination: string;
  totalUsd: string;
  rebateCurrency: string;
  rebateUsdt: string;
  licenseKey: string;
  deliverableUrl: string;
  deliverableNote: string;
  paymentRail: "agent_vault_card" | "x402_usdc" | "biometric_cosigned";
  txHash?: string;
}

export interface BiometricApprovalRequest {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "FROZEN";
  dealId: string;
  dealTitle: string;
  merchantHost: string;
  amountUsd: string;
  dailyCapUsd: string;
  reason: string;
  threatLevel: "ELEVATED" | "CRITICAL_THREAT";
  agentLabel: string;
  policyDigest: string;
  corridorCurrency: string;
  estimatedRebate: string;
  biometricAuthType?: string;
  deviceModel?: string;
  entitlementOrderId?: string;
}

export interface LedgerData {
  receipts: ReceiptRecord[];
  humanQuotas: Record<string, { date: string; used: number }>;
  rebateClaims: Record<string, string[]>;
  botRateLimits: Record<string, { windowStartMs: number; count: number }>;
  wallets?: Record<string, WalletProfile>;
  merchantListings?: CustomMerchantListing[];
  entitlements?: CheckoutEntitlement[];
  pendingApprovals?: BiometricApprovalRequest[];
  vaultProof: VaultProofSnapshot;
  altanaProof: AltanaProofSnapshot;
  erc8004: {
    agentId: string | null;
    registrationTxHash: string | null;
    selfAgentId: string | null;
    siblingSelfAgentId: string | null;
    externalRatingsCount: number;
  };
}

const DEFAULT_DATA: LedgerData = {
  receipts: [],
  humanQuotas: {},
  rebateClaims: {},
  botRateLimits: {},
  vaultProof: {
    lastCheckedAt: new Date().toISOString(),
    loginSite: "news.ycombinator.com",
    loginTokenLabel: "ycombinator",
    mockTokensCount: 0,
    walletHandle: null,
    redactionMode: "pending",
    snapshotBlockedReason: null,
    limitBreachDemo: {
      triggered: false,
      errorCode: "limit_reached",
      capUsd: "0.03",
      attemptedUsd: "0.05",
      note: "Awaiting live Agent Vault run",
    },
    usebuyReceipts: [],
  },
  altanaProof: {
    lastCheckedAt: new Date().toISOString(),
    network: "sepolia",
    smartWalletAddress: null,
    explorerUrl: null,
    sessionKeyAddress: null,
    dailySpendCapUsd: "5.00",
    allowlistedTargets: ["USDC.transfer", "LimitOrderReactor.execute"],
    grantTxHash: null,
    inPolicyTxHash: null,
    negativePolicyTest: null,
    revokeDemo: null,
  },
  erc8004: {
    agentId: null,
    registrationTxHash: null,
    selfAgentId: null,
    siblingSelfAgentId: null,
    externalRatingsCount: 0,
  },
};

const SEED_PATH = path.join(process.cwd(), "data", "proofs.json");
const LOCAL_PATH = path.join(process.cwd(), "data", "ledger.local.json");
let memoryCache: LedgerData | null = null;

function readInitialData(): LedgerData {
  if (fs.existsSync(LOCAL_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(LOCAL_PATH, "utf8")) as LedgerData;
    } catch {
      // fall through to seed
    }
  }
  if (fs.existsSync(SEED_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(SEED_PATH, "utf8")) as LedgerData;
    } catch {
      // fall through to default
    }
  }
  return structuredClone(DEFAULT_DATA);
}

async function getNeonSql() {
  loadLocalEnv();
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return null;
  const sql = neon(dbUrl);
  await sql`
    CREATE TABLE IF NOT EXISTS mohar_ledger (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  return sql;
}

function mergeSeedMainnetProofs(dbLedger: LedgerData): LedgerData {
  const seed = readInitialData();
  const existingIds = new Set((dbLedger.receipts || []).map((r) => r.id));
  const missingMainnetReceipts = (seed.receipts || []).filter(
    (r) => r.network === "mainnet" && !existingIds.has(r.id)
  );
  const mergedReceipts = [...missingMainnetReceipts, ...(dbLedger.receipts || [])]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, 100);

  const existingUsebuyHashes = new Set(
    (dbLedger.vaultProof?.usebuyReceipts || []).map((u) => u.txHash).filter(Boolean)
  );
  const seedPaidUsebuy = (seed.vaultProof?.usebuyReceipts || []).filter(
    (u) => u.status === "paid" && u.txHash && !existingUsebuyHashes.has(u.txHash)
  );
  const mergedVaultProof: VaultProofSnapshot = {
    ...(dbLedger.vaultProof || seed.vaultProof),
    limitBreachDemo: dbLedger.vaultProof?.limitBreachDemo?.triggered
      ? dbLedger.vaultProof.limitBreachDemo
      : seed.vaultProof?.limitBreachDemo || dbLedger.vaultProof?.limitBreachDemo,
    usebuyReceipts: [...seedPaidUsebuy, ...(dbLedger.vaultProof?.usebuyReceipts || [])].slice(0, 20),
  };

  return {
    ...dbLedger,
    receipts: mergedReceipts,
    vaultProof: mergedVaultProof,
    erc8004: {
      agentId: dbLedger.erc8004?.agentId || seed.erc8004?.agentId || null,
      registrationTxHash:
        dbLedger.erc8004?.registrationTxHash || seed.erc8004?.registrationTxHash || null,
      selfAgentId: dbLedger.erc8004?.selfAgentId || seed.erc8004?.selfAgentId || null,
      siblingSelfAgentId:
        dbLedger.erc8004?.siblingSelfAgentId || seed.erc8004?.siblingSelfAgentId || null,
      externalRatingsCount: Math.max(
        dbLedger.erc8004?.externalRatingsCount || 0,
        seed.erc8004?.externalRatingsCount || 0
      ),
    },
  };
}

export async function readLedger(): Promise<LedgerData> {
  const sql = await getNeonSql().catch(() => null);
  if (sql) {
    const rows = await sql`SELECT payload FROM mohar_ledger WHERE id = 'singleton' LIMIT 1`;
    if (rows.length > 0 && rows[0]?.payload) {
      return mergeSeedMainnetProofs(rows[0].payload as LedgerData);
    }
  }
  if (!memoryCache) {
    memoryCache = readInitialData();
  }
  return memoryCache;
}

export async function writeLedger(next: LedgerData, alsoUpdateSeed = false): Promise<void> {
  memoryCache = next;
  const sql = await getNeonSql().catch(() => null);
  if (sql) {
    await sql`
      INSERT INTO mohar_ledger (id, payload, updated_at)
      VALUES ('singleton', ${JSON.stringify(next)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
  }
  try {
    fs.mkdirSync(path.dirname(LOCAL_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_PATH, JSON.stringify(next, null, 2), "utf8");
    if (alsoUpdateSeed) {
      fs.writeFileSync(SEED_PATH, JSON.stringify(next, null, 2), "utf8");
    }
  } catch {
    // Vercel read-only filesystem: safe no-op when DATABASE_URL or memoryCache handles state
  }
}

export async function appendReceipt(
  receipt: Omit<ReceiptRecord, "id" | "createdAt">,
  alsoUpdateSeed = false
): Promise<ReceiptRecord> {
  const ledger = await readLedger();
  const record: ReceiptRecord = {
    id: `rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    ...receipt,
  };
  ledger.receipts.unshift(record);
  ledger.receipts = ledger.receipts.slice(0, 100);
  await writeLedger(ledger, alsoUpdateSeed);
  return record;
}

export function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Enforces 3 free seller/deal audits per UTC day per unique human nullifier.
 */
export async function consumeHumanFreeQuota(
  nullifier: string,
  dailyLimit = 3
): Promise<{ allowed: boolean; used: number; remaining: number }> {
  const ledger = await readLedger();
  const today = getTodayUtcKey();
  const entry = ledger.humanQuotas[nullifier];
  const currentUsed = entry && entry.date === today ? entry.used : 0;

  if (currentUsed >= dailyLimit) {
    return { allowed: false, used: currentUsed, remaining: 0 };
  }

  const nextUsed = currentUsed + 1;
  ledger.humanQuotas[nullifier] = { date: today, used: nextUsed };
  await writeLedger(ledger);
  return { allowed: true, used: nextUsed, remaining: dailyLimit - nextUsed };
}

/**
 * Enforces strict unverified-bot rate limit (default 2 req/min).
 */
export async function checkBotRateLimit(
  actorKey: string,
  maxPerMinute = 2
): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  const ledger = await readLedger();
  const now = Date.now();
  const entry = ledger.botRateLimits[actorKey];

  if (!entry || now - entry.windowStartMs >= 60_000) {
    ledger.botRateLimits[actorKey] = { windowStartMs: now, count: 1 };
    await writeLedger(ledger);
    return { allowed: true, remaining: maxPerMinute - 1, retryAfterSec: 0 };
  }

  if (entry.count >= maxPerMinute) {
    const retryAfterSec = Math.max(1, Math.ceil((60_000 - (now - entry.windowStartMs)) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  entry.count += 1;
  await writeLedger(ledger);
  return { allowed: true, remaining: maxPerMinute - entry.count, retryAfterSec: 0 };
}

export async function hasRebateClaim(dealId: string, nullifier: string): Promise<boolean> {
  const ledger = await readLedger();
  const claimed = ledger.rebateClaims[dealId] || [];
  return claimed.includes(nullifier);
}

export async function recordRebateClaim(dealId: string, nullifier: string): Promise<boolean> {
  const ledger = await readLedger();
  const claimed = ledger.rebateClaims[dealId] || [];
  if (claimed.includes(nullifier)) {
    return false;
  }
  ledger.rebateClaims[dealId] = [...claimed, nullifier];
  await writeLedger(ledger);
  return true;
}

export async function getAllMerchantDeals(): Promise<MerchantDeal[]> {
  const ledger = await readLedger();
  const custom = ledger.merchantListings || [];
  return [...custom, ...MERCHANT_DEALS];
}

export async function createCustomMerchantListing(input: {
  sellerName: string;
  sellerWallet: string;
  merchant: string;
  city: string;
  category: string;
  title: string;
  summary: string;
  listPriceUsd: string;
  verifiedPriceUsd: string;
  rebateUsdt: string;
  corridorCurrency: "wARS" | "wBRL" | "IDRX" | "cNGN";
  vendorDomain: string;
  deliverableUrl: string;
  deliverableNote: string;
}): Promise<CustomMerchantListing> {
  const ledger = await readLedger();
  if (!ledger.merchantListings) ledger.merchantListings = [];

  const slugBase = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28);
  const id = `deal-${slugBase || "seller"}-${Date.now().toString(36).slice(-4)}`;

  const listing: CustomMerchantListing = {
    id,
    slug: slugBase || id,
    merchant: input.merchant.trim(),
    city: input.city.trim() || "Bengaluru, India",
    category: input.category.trim() || "Indie Digital Product",
    title: input.title.trim(),
    summary: input.summary.trim(),
    image: "/merchants/dark-infra.png",
    listPriceUsd: Number(input.listPriceUsd).toFixed(2),
    verifiedPriceUsd: Number(input.verifiedPriceUsd).toFixed(2),
    rebateUsdt: Number(input.rebateUsdt || "0.50").toFixed(2),
    corridorCurrency: input.corridorCurrency,
    requiresHumanProof: true,
    maxClaimsPerHuman: 1,
    vendorDomain: input.vendorDomain.trim().toLowerCase() || "mohar.store",
    sellerName: input.sellerName.trim(),
    sellerWallet: input.sellerWallet.trim(),
    deliverableUrl: input.deliverableUrl.trim() || "https://mohar.store/entitlement",
    deliverableNote:
      input.deliverableNote.trim() || "Verified 1-per-human license key unlocked via Mohar checkout.",
    createdAt: new Date().toISOString(),
  };

  ledger.merchantListings.unshift(listing);
  ledger.merchantListings = ledger.merchantListings.slice(0, 25);
  await writeLedger(ledger);
  return listing;
}

export async function createCheckoutEntitlement(input: {
  deal: MerchantDeal;
  buyerName: string;
  buyerWallet?: string;
  destination: string;
  paymentRail: "agent_vault_card" | "x402_usdc" | "biometric_cosigned";
  txHash?: string;
}): Promise<CheckoutEntitlement> {
  const ledger = await readLedger();
  if (!ledger.entitlements) ledger.entitlements = [];

  const custom = (ledger.merchantListings || []).find((m) => m.id === input.deal.id);
  const tokenBytes = crypto.randomBytes(6).toString("hex").toUpperCase();
  const orderId = `MHR-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  const entitlement: CheckoutEntitlement = {
    orderId,
    createdAt: new Date().toISOString(),
    dealId: input.deal.id,
    dealTitle: input.deal.title,
    merchant: input.deal.merchant,
    buyerName: input.buyerName.trim() || "Verified Mohar Buyer",
    buyerWallet: input.buyerWallet,
    destination: input.destination,
    totalUsd: input.deal.verifiedPriceUsd,
    rebateCurrency: input.deal.corridorCurrency,
    rebateUsdt: input.deal.rebateUsdt,
    licenseKey: `MOHAR-${tokenBytes.slice(0, 4)}-${tokenBytes.slice(4, 8)}-${tokenBytes.slice(8, 12)}`,
    deliverableUrl:
      custom?.deliverableUrl || `https://mohar.store/redeem/${orderId.toLowerCase()}`,
    deliverableNote:
      custom?.deliverableNote ||
      `Verified entitlement for ${input.deal.title} — backed by Neon/ledger persistence.`,
    paymentRail: input.paymentRail,
    txHash: input.txHash,
  };

  ledger.entitlements.unshift(entitlement);
  ledger.entitlements = ledger.entitlements.slice(0, 100);
  await writeLedger(ledger);
  return entitlement;
}

export async function createBiometricApproval(input: {
  dealId: string;
  dealTitle: string;
  merchantHost: string;
  amountUsd: number;
  dailyCapUsd: number;
  reason: string;
  threatLevel: "ELEVATED" | "CRITICAL_THREAT";
  agentLabel: string;
  policyDigest: string;
  corridorCurrency: string;
  estimatedRebate: string;
}): Promise<BiometricApprovalRequest> {
  const ledger = await readLedger();
  if (!ledger.pendingApprovals) ledger.pendingApprovals = [];

  const now = new Date().toISOString();
  const req: BiometricApprovalRequest = {
    id: `apr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
    createdAt: now,
    updatedAt: now,
    status: "PENDING",
    dealId: input.dealId,
    dealTitle: input.dealTitle,
    merchantHost: input.merchantHost,
    amountUsd: input.amountUsd.toFixed(2),
    dailyCapUsd: input.dailyCapUsd.toFixed(2),
    reason: input.reason,
    threatLevel: input.threatLevel,
    agentLabel: input.agentLabel,
    policyDigest: input.policyDigest,
    corridorCurrency: input.corridorCurrency,
    estimatedRebate: input.estimatedRebate,
  };

  ledger.pendingApprovals.unshift(req);
  ledger.pendingApprovals = ledger.pendingApprovals.slice(0, 40);
  await writeLedger(ledger);
  return req;
}

export async function listPendingApprovals(includeResolved = false): Promise<BiometricApprovalRequest[]> {
  const ledger = await readLedger();
  const all = ledger.pendingApprovals || [];
  return includeResolved ? all.slice(0, 15) : all.filter((a) => a.status === "PENDING");
}

export async function getApprovalById(id: string): Promise<BiometricApprovalRequest | null> {
  const ledger = await readLedger();
  return (ledger.pendingApprovals || []).find((a) => a.id === id) || null;
}

export async function decideBiometricApproval(
  id: string,
  decision: {
    approved: boolean;
    freezeAgent?: boolean;
    biometricAuthType?: string;
    deviceModel?: string;
    entitlementOrderId?: string;
  }
): Promise<BiometricApprovalRequest | null> {
  const ledger = await readLedger();
  if (!ledger.pendingApprovals) return null;
  const target = ledger.pendingApprovals.find((a) => a.id === id);
  if (!target) return null;

  target.status = decision.approved
    ? "APPROVED"
    : decision.freezeAgent
      ? "FROZEN"
      : "REJECTED";
  target.updatedAt = new Date().toISOString();
  target.biometricAuthType = decision.biometricAuthType || "BIOMETRIC_STRONG";
  target.deviceModel = decision.deviceModel || "Android Hardware Guardian";
  if (decision.entitlementOrderId) {
    target.entitlementOrderId = decision.entitlementOrderId;
  }
  await writeLedger(ledger);
  return target;
}

/**
 * Tracks unique public Web3 wallet addresses (no private keys or PII) in Neon/local ledger
 * so first-time wallets receive the guided feature walkthrough once.
 */
export async function checkOrRegisterWallet(rawAddress: string): Promise<{
  isNewWallet: boolean;
  shouldShowWalkthrough: boolean;
  uniqueWalletsCount: number;
  profile: WalletProfile;
}> {
  const address = rawAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(address)) {
    throw new Error("Invalid EVM wallet address");
  }

  const ledger = await readLedger();
  if (!ledger.wallets) {
    ledger.wallets = {};
  }

  const now = new Date().toISOString();
  const existing = ledger.wallets[address];

  if (!existing) {
    const profile: WalletProfile = {
      address,
      firstSeenAt: now,
      lastSeenAt: now,
      visits: 1,
      walkthroughCompleted: false,
      walkthroughCompletedAt: null,
    };
    ledger.wallets[address] = profile;
    await writeLedger(ledger);
    return {
      isNewWallet: true,
      shouldShowWalkthrough: true,
      uniqueWalletsCount: Object.keys(ledger.wallets).length,
      profile,
    };
  }

  existing.lastSeenAt = now;
  existing.visits += 1;
  await writeLedger(ledger);
  return {
    isNewWallet: false,
    shouldShowWalkthrough: !existing.walkthroughCompleted,
    uniqueWalletsCount: Object.keys(ledger.wallets).length,
    profile: existing,
  };
}

export async function markWalletWalkthroughCompleted(
  rawAddress: string,
  completed = true
): Promise<WalletProfile | null> {
  const address = rawAddress.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(address)) return null;

  const ledger = await readLedger();
  if (!ledger.wallets) ledger.wallets = {};
  const now = new Date().toISOString();

  const existing = ledger.wallets[address] || {
    address,
    firstSeenAt: now,
    lastSeenAt: now,
    visits: 1,
    walkthroughCompleted: false,
    walkthroughCompletedAt: null,
  };

  existing.walkthroughCompleted = completed;
  existing.walkthroughCompletedAt = completed ? now : null;
  existing.lastSeenAt = now;
  ledger.wallets[address] = existing;
  await writeLedger(ledger);
  return existing;
}
