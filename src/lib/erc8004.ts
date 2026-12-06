import {
  createPublicClient,
  createWalletClient,
  http,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getAppUrl, isMainnetSpendAllowed, loadLocalEnv } from "../config/env";
import { getActiveNetwork, getExplorerTxUrl } from "../config/networks";
import { getAttributionTag, withAttribution } from "./attribution";
import { appendReceipt, readLedger, writeLedger } from "./store";

const IDENTITY_ABI = parseAbi([
  "function register(string agentURI) returns (uint256 agentId)",
  "function balanceOf(address owner) view returns (uint256)",
]);

const REPUTATION_ABI = parseAbi([
  "function giveFeedback(uint256 agentId, int128 value, uint8 valueDecimals, string tag1, string tag2, string endpoint, string feedbackURI, bytes32 feedbackHash)",
]);

export function buildRegistrationPayload() {
  const appUrl = getAppUrl();
  return {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Mohar (मुहर)",
    description:
      "Sybil-proof deal & procurement desk on Celo: Self Agent ID gates access, Agent Vault isolates credentials and caps, Altana enforces session keys, and Textile FX settles local stablecoin rebates.",
    image: `${appUrl}/favicon.svg`,
    services: [
      { name: "web", endpoint: appUrl },
      { name: "x402", endpoint: `${appUrl}/api/v1/tier/verified` },
      { name: "A2A", endpoint: `${appUrl}/.well-known/agent-card.json` },
      { name: "MCP", endpoint: `${appUrl}/skill.md` },
    ],
    x402Support: true,
    active: true,
  };
}

export async function registerErc8004Identity(): Promise<{
  agentId: string | null;
  txHash: Hex;
}> {
  loadLocalEnv();
  const net = getActiveNetwork();
  if (net.key === "mainnet" && !isMainnetSpendAllowed()) {
    throw new Error("Mainnet spend blocked: set ALLOW_MAINNET_SPEND=1");
  }
  const pk = process.env.AGENT_VERIFIED_PRIVATE_KEY as `0x${string}` | undefined;
  if (!pk) throw new Error("Missing AGENT_VERIFIED_PRIVATE_KEY");
  const account = privateKeyToAccount(pk);
  const publicClient = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const walletClient = createWalletClient({
    account,
    chain: net.viemChain,
    transport: http(net.rpcUrl),
  }).extend(withAttribution(["mohar", getAttributionTag()]));

  const payload = buildRegistrationPayload();
  const uri = `data:application/json;base64,${Buffer.from(JSON.stringify(payload)).toString("base64")}`;

  const hash = await walletClient.writeContract({
    chain: net.viemChain,
    address: net.erc8004IdentityRegistry,
    abi: IDENTITY_ABI,
    functionName: "register",
    args: [uri],
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });

  // Transfer event topic[3] on ERC-721 mint holds the newly minted agentId
  let agentId: string | null = null;
  for (const log of receipt.logs) {
    if (
      log.address.toLowerCase() === net.erc8004IdentityRegistry.toLowerCase() &&
      log.topics.length >= 4 &&
      log.topics[3]
    ) {
      agentId = BigInt(log.topics[3]).toString();
      break;
    }
  }

  const ledger = await readLedger();
  ledger.erc8004.agentId = agentId;
  ledger.erc8004.registrationTxHash = hash;
  await writeLedger(ledger, true);

  await appendReceipt(
    {
      network: net.key,
      track: "erc8004",
      action: `Mint ERC-8004 Identity${agentId ? ` #${agentId}` : ""}`,
      actorType: "builder_self_test",
      actorLabel: account.address,
      statusCode: 200,
      amountUsd: "0.00",
      asset: "ERC-8004",
      txHash: hash,
      explorerUrl: getExplorerTxUrl(hash, net.key),
      attributionTag: getAttributionTag(),
      note: "Tagged ERC-8004 IdentityRegistry registration",
    },
    true
  );

  return { agentId, txHash: hash };
}

export async function submitExternalReputationRating(params: {
  raterPrivateKey: `0x${string}`;
  agentId: bigint;
  score?: bigint;
}): Promise<Hex> {
  loadLocalEnv();
  const net = getActiveNetwork();
  if (net.key === "mainnet" && !isMainnetSpendAllowed()) {
    throw new Error("Mainnet spend blocked: set ALLOW_MAINNET_SPEND=1");
  }
  const account = privateKeyToAccount(params.raterPrivateKey);
  const publicClient = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const walletClient = createWalletClient({
    account,
    chain: net.viemChain,
    transport: http(net.rpcUrl),
  }).extend(withAttribution(["mohar", getAttributionTag()]));

  const hash = await walletClient.writeContract({
    chain: net.viemChain,
    address: net.erc8004ReputationRegistry,
    abi: REPUTATION_ABI,
    functionName: "giveFeedback",
    args: [
      params.agentId,
      params.score ?? 100n,
      0,
      "deal_settlement",
      "verified_human",
      getAppUrl(),
      `${getAppUrl()}/proof`,
      `0x${"00".repeat(32)}` as Hex,
    ],
  });
  await publicClient.waitForTransactionReceipt({ hash });

  const ledger = await readLedger();
  ledger.erc8004.externalRatingsCount += 1;
  await writeLedger(ledger, true);

  return hash;
}
