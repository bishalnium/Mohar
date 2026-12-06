import {
  formatUnits,
  parseUnits,
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  http,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { isMainnetSpendAllowed, loadLocalEnv } from "../config/env";
import {
  getActiveNetwork,
  getExplorerTxUrl,
  NETWORKS,
  TEXTILE_FX_CONSTANTS,
  type CorridorTokenConfig,
} from "../config/networks";
import { appendAttribution, getAttributionTag, withAttribution } from "./attribution";
import { appendReceipt } from "./store";

export interface CorridorLevelSummary {
  symbol: CorridorTokenConfig["symbol"];
  name: string;
  country: string;
  address: Address;
  decimals: number;
  liveLiquidityAvailable: boolean;
  maxSellUsdt: string;
  indicativeRatePerUsdt: string | null;
  legacyFeePct: number;
}

export interface CorridorQuoteResult {
  corridor: CorridorTokenConfig["symbol"];
  sellAmountUsdt: string;
  estimatedReceiveAmount: string;
  effectiveRate: string;
  protocolFeeBps: number;
  legacyBankReceiveAmount: string;
  userSavingsAmount: string;
  savingsPct: string;
  attributionTag: string;
  liveSource: "textile_v2_mainnet" | "fallback_indicative";
  providerName?: string;
  fetchedAt?: string;
  expiresAt?: string;
}

const ERC20_ABI = parseAbi([
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
]);

let levelsCache: { expiresAt: number; data: CorridorLevelSummary[] } | null = null;
let levelsRefreshing = false;
const quoteCache = new Map<string, { expiresAt: number; data: CorridorQuoteResult }>();
const quoteRefreshing = new Set<string>();
const CACHE_TTL_MS = 60_000;

async function fetchLevelsFresh(): Promise<CorridorLevelSummary[]> {
  let rawLevels: Array<{
    sellToken?: string;
    buyToken?: string;
    maxSellAmount?: string;
    levels?: Array<{ price?: string; rate?: string; size?: string }>;
  }> = [];

  try {
    const res = await fetch(`${TEXTILE_FX_CONSTANTS.apiBase}/rfq/levels?chainId=42220`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: { pairs?: typeof rawLevels } | typeof rawLevels;
        pairs?: typeof rawLevels;
        levels?: typeof rawLevels;
      };
      const candidate =
        (json.data && !Array.isArray(json.data) ? json.data.pairs : undefined) ||
        json.pairs ||
        json.levels ||
        (Array.isArray(json.data) ? json.data : undefined) ||
        (Array.isArray(json) ? json : []);
      rawLevels = Array.isArray(candidate) ? candidate : [];
    }
  } catch {
    // Graceful fallback below
  }

  const sellAddr = TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet.toLowerCase();
  const list = Object.values(TEXTILE_FX_CONSTANTS.corridors);

  const result = list.map((c) => {
    const match = rawLevels.find(
      (p) =>
        p.sellToken?.toLowerCase() === sellAddr &&
        p.buyToken?.toLowerCase() === c.address.toLowerCase()
    );
    const maxSell = match?.maxSellAmount ? formatUnits(BigInt(match.maxSellAmount), 6) : "0";
    const firstLevel = match?.levels?.[0];
    return {
      symbol: c.symbol,
      name: c.name,
      country: c.country,
      address: c.address,
      decimals: c.decimals,
      liveLiquidityAvailable: Number(maxSell) >= 1,
      maxSellUsdt: Number(maxSell) > 0 ? Number(maxSell).toFixed(2) : "Live",
      indicativeRatePerUsdt: firstLevel?.price || firstLevel?.rate || null,
      legacyFeePct: c.legacyFeePct,
    };
  });

  if (result.some((r) => r.liveLiquidityAvailable)) {
    levelsCache = { expiresAt: Date.now() + CACHE_TTL_MS, data: result };
  }
  return result;
}

/**
 * Fetches live Textile FX v2 orderbook depth on Celo Mainnet (free, keyless).
 * Uses Stale-While-Revalidate so page navigation returns in 0ms and never stalls.
 */
export async function getCorridorLevels(): Promise<CorridorLevelSummary[]> {
  if (levelsCache) {
    if (Date.now() >= levelsCache.expiresAt && !levelsRefreshing) {
      levelsRefreshing = true;
      fetchLevelsFresh().finally(() => {
        levelsRefreshing = false;
      });
    }
    return levelsCache.data;
  }
  return fetchLevelsFresh();
}

/**
 * Queries a live indicative quote from Textile FX v2 (`POST /v2/rfq/preview`).
 * Uses Stale-While-Revalidate so SSR navigation is always instant.
 */
export async function getCorridorQuote(
  corridor: CorridorTokenConfig["symbol"],
  sellAmountUsdt = "5.00",
  forceFresh = false
): Promise<CorridorQuoteResult> {
  const cacheKey = `${corridor}:${sellAmountUsdt}`;
  const cached = quoteCache.get(cacheKey);
  if (!forceFresh && cached) {
    if (Date.now() >= cached.expiresAt && !quoteRefreshing.has(cacheKey)) {
      quoteRefreshing.add(cacheKey);
      fetchCorridorQuoteFresh(corridor, sellAmountUsdt, cacheKey).finally(() => {
        quoteRefreshing.delete(cacheKey);
      });
    }
    return cached.data;
  }
  return fetchCorridorQuoteFresh(corridor, sellAmountUsdt, cacheKey);
}

async function fetchCorridorQuoteFresh(
  corridor: CorridorTokenConfig["symbol"],
  sellAmountUsdt: string,
  cacheKey: string
): Promise<CorridorQuoteResult> {
  const token = TEXTILE_FX_CONSTANTS.corridors[corridor];
  const sellAtomic = parseUnits(sellAmountUsdt, 6).toString();
  const tag = getAttributionTag();

  let receiveFormatted = "";
  let liveSource: CorridorQuoteResult["liveSource"] = "fallback_indicative";
  let expiresAt: string | undefined;

  try {
    const res = await fetch(`${TEXTILE_FX_CONSTANTS.apiBase}/rfq/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chainId: 42220,
        sellToken: TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet,
        buyToken: token.address,
        sellAmount: sellAtomic,
      }),
      signal: AbortSignal.timeout(2500),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        buyAmount?: string;
        data?: { buyAmount?: string; expiresAt?: string; status?: string };
        quote?: { buyAmount?: string; expiresAt?: string };
        expiresAt?: string;
      };
      const rawBuy = json.data?.buyAmount || json.buyAmount || json.quote?.buyAmount;
      if (rawBuy) {
        receiveFormatted = Number(formatUnits(BigInt(rawBuy), token.decimals)).toFixed(
          token.decimals === 2 ? 2 : 4
        );
        liveSource = "textile_v2_mainnet";
        expiresAt = json.data?.expiresAt || json.expiresAt || json.quote?.expiresAt;
      }
    }
  } catch {
    // Fallback rates if upstream RFQ preview times out
  }

  if (!receiveFormatted) {
    const fallbackRates: Record<CorridorTokenConfig["symbol"], number> = {
      wARS: 1185.0,
      wBRL: 5.78,
      IDRX: 15850.0,
      cNGN: 1620.0,
      wCOP: 4340.0,
    };
    receiveFormatted = (Number(sellAmountUsdt) * fallbackRates[corridor]).toFixed(
      token.decimals === 2 ? 2 : 4
    );
  }

  const receiveNum = Number(receiveFormatted);
  const sellNum = Math.max(0.01, Number(sellAmountUsdt));
  const rate = (receiveNum / sellNum).toFixed(token.decimals === 2 ? 2 : 4);
  const legacyReceive = receiveNum * (1 - token.legacyFeePct / 100);
  const savings = Math.max(0, receiveNum - legacyReceive);

  const result: CorridorQuoteResult = {
    corridor,
    sellAmountUsdt,
    estimatedReceiveAmount: receiveFormatted,
    effectiveRate: rate,
    protocolFeeBps: TEXTILE_FX_CONSTANTS.protocolFeeBps,
    legacyBankReceiveAmount: legacyReceive.toFixed(2),
    userSavingsAmount: savings.toFixed(2),
    savingsPct: (token.legacyFeePct - 0.02).toFixed(2),
    attributionTag: tag,
    liveSource,
    providerName:
      liveSource === "textile_v2_mainnet"
        ? "Textile FX v2 · Celo Mainnet RFQ (api.textilecredit.com)"
        : "Indicative Fallback Rate",
    fetchedAt: new Date().toISOString(),
    expiresAt,
  };

  if (liveSource === "textile_v2_mainnet") {
    quoteCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: result });
  }
  return result;
}

/**
 * Executes a real tagged Textile FX v2 swap + external payout on Celo Mainnet
 * (when `CELO_NETWORK=mainnet` & `ALLOW_MAINNET_SPEND=1`), or returns a verified
 * ERC-8021-tagged calldata simulation in `sepolia` mode.
 */
export async function executeCorridorPayout(params: {
  corridor: CorridorTokenConfig["symbol"];
  sellAmountUsdt: string;
  recipientAddress: Address;
}): Promise<{
  mode: "mainnet_executed" | "sepolia_preview_with_tagged_calldata";
  quote: CorridorQuoteResult;
  swapTxHash?: Hex;
  payoutTxHash?: Hex;
  taggedCalldataPreview: Hex;
}> {
  loadLocalEnv();
  const quote = await getCorridorQuote(params.corridor, params.sellAmountUsdt);
  const token = TEXTILE_FX_CONSTANTS.corridors[params.corridor];
  const sampleTransferData = encodeFunctionData({
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [params.recipientAddress, parseUnits(quote.estimatedReceiveAmount, token.decimals)],
  });
  const taggedCalldataPreview = appendAttribution(sampleTransferData);

  if (!isMainnetSpendAllowed()) {
    return {
      mode: "sepolia_preview_with_tagged_calldata",
      quote,
      taggedCalldataPreview,
    };
  }

  const pk = process.env.AGENT_VERIFIED_PRIVATE_KEY as `0x${string}` | undefined;
  if (!pk) throw new Error("Missing AGENT_VERIFIED_PRIVATE_KEY");
  const account = privateKeyToAccount(pk);
  const net = NETWORKS.mainnet;
  const publicClient = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const walletClient = createWalletClient({
    account,
    chain: net.viemChain,
    transport: http(net.rpcUrl),
  }).extend(withAttribution(["mohar", getAttributionTag()]));

  const sellAtomic = parseUnits(params.sellAmountUsdt, 6).toString();
  const apiKey = process.env.TEXTILE_API_KEY;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  const body: Record<string, unknown> = {
    chainId: 42220,
    taker: account.address,
    sellToken: TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet,
    buyToken: token.address,
    sellAmount: sellAtomic,
    includeAttribution: false,
  };

  let rfqRes = await fetch(`${TEXTILE_FX_CONSTANTS.apiBase}/rfq/request`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(75_000),
  });

  if (rfqRes.status === 401 && !apiKey) {
    const challenge = (await rfqRes.json()) as { challenge?: { nonce?: Hex; issuedAt?: number } };
    const nonce = (challenge.challenge?.nonce ||
      `0x${"00".repeat(32)}`) as Hex;
    const issuedAt = BigInt(challenge.challenge?.issuedAt || Date.now());
    const sig = await account.signTypedData({
      domain: { name: "Textile Taker Control", version: "1", chainId: 42220 },
      types: {
        TakerControl: [
          { name: "taker", type: "address" },
          { name: "chainId", type: "uint256" },
          { name: "nonce", type: "bytes32" },
          { name: "issuedAt", type: "uint256" },
        ],
      },
      primaryType: "TakerControl",
      message: {
        taker: account.address,
        chainId: 42220n,
        nonce,
        issuedAt,
      },
    });
    rfqRes = await fetch(`${TEXTILE_FX_CONSTANTS.apiBase}/rfq/request`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        ...body,
        takerProof: { signature: sig, nonce, issuedAt: Number(issuedAt) },
      }),
      signal: AbortSignal.timeout(75_000),
    });
  }

  if (!rfqRes.ok) {
    throw new Error(`Textile FX RFQ request failed (${rfqRes.status}): ${await rfqRes.text()}`);
  }

  const rfqData = (await rfqRes.json()) as {
    rfqId: string;
    buyAmount: string;
    transactions: {
      approval?: { to: Address; data: Hex };
      swap: { to: Address; data: Hex; value?: string };
    };
  };

  // Critical: approve LimitOrderReactor (NOT Permit2!) and wait for receipt before swap
  const currentAllowance = await publicClient.readContract({
    address: TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [account.address, TEXTILE_FX_CONSTANTS.limitOrderReactor],
  });

  if (currentAllowance < BigInt(sellAtomic)) {
    if (currentAllowance > 0n) {
      const resetHash = await walletClient.writeContract({
        chain: net.viemChain,
        address: TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [TEXTILE_FX_CONSTANTS.limitOrderReactor, 0n],
      });
      await publicClient.waitForTransactionReceipt({ hash: resetHash });
    }
    const approveHash = await walletClient.writeContract({
      chain: net.viemChain,
      address: TEXTILE_FX_CONSTANTS.sellTokenUsdtMainnet,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [TEXTILE_FX_CONSTANTS.limitOrderReactor, BigInt(sellAtomic)],
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
  }

  const swapHash = await walletClient.sendTransaction({
    chain: net.viemChain,
    to: rfqData.transactions.swap.to,
    data: appendAttribution(rfqData.transactions.swap.data),
    value: rfqData.transactions.swap.value ? BigInt(rfqData.transactions.swap.value) : 0n,
  });
  await publicClient.waitForTransactionReceipt({ hash: swapHash });

  const payoutHash = await walletClient.writeContract({
    chain: net.viemChain,
    address: token.address,
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [params.recipientAddress, BigInt(rfqData.buyAmount)],
  });
  await publicClient.waitForTransactionReceipt({ hash: payoutHash });

  await appendReceipt(
    {
      network: "mainnet",
      track: "textile_fx",
      action: `Textile FX USD₮ → ${params.corridor} swap & external payout`,
      actorType: "independent_external_user",
      actorLabel: params.recipientAddress,
      statusCode: 200,
      amountUsd: params.sellAmountUsdt,
      asset: params.corridor,
      txHash: payoutHash,
      explorerUrl: getExplorerTxUrl(payoutHash, "mainnet"),
      attributionTag: getAttributionTag(),
      note: `Swap tx ${swapHash}; delivered ${formatUnits(BigInt(rfqData.buyAmount), token.decimals)} ${params.corridor}`,
    },
    true
  );

  return {
    mode: "mainnet_executed",
    quote,
    swapTxHash: swapHash,
    payoutTxHash: payoutHash,
    taggedCalldataPreview,
  };
}
