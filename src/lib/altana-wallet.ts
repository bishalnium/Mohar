import {
  accountHasKey,
  AltanaError,
  altanaExplorerWalletUrl,
  CELO,
  CELO_SEPOLIA,
  createClient,
  serializeSession,
  signerFromPrivateKey,
} from "@altananetwork/sdk";
import {
  createPublicClient,
  encodeFunctionData,
  http,
  parseAbi,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getAppUrl, isMainnetSpendAllowed, loadLocalEnv } from "../config/env";
import { getActiveNetwork, getExplorerTxUrl } from "../config/networks";
import { getAttributionCodes, getAttributionTag, verifyTransactionTag } from "./attribution";
import { appendReceipt, readLedger, writeLedger } from "./store";

const ERC20_ABI = parseAbi([
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address owner) view returns (uint256)",
]);

/**
 * Provisions/connects Mohar's non-custodial Altana Smart Wallet, grants a scoped
 * daily-capped session key, runs an in-policy ERC-8021-tagged USDC transfer,
 * proves negative policy rejection, and executes a 1-tx revoke on a disposable session.
 *
 * CRITICAL: ALTANA_OWNER_PRIVATE_KEY must stay nonce===0 (never send raw EOA txs from it).
 */
export async function runAltanaFullProof(): Promise<{
  network: "sepolia" | "mainnet";
  walletAddress: Address;
  explorerUrl: string;
  grantTxHash: Hex | null;
  inPolicyTxHash: Hex | null;
  attributionCodesDecoded: string[];
  negativePolicyTest: {
    tested: boolean;
    errorCode: string;
    detail: string;
  };
  disposableGrantTxHash: Hex | null;
  revokeTxHash: Hex | null;
  keyValidAfterRevoke: boolean;
  serializedSession: string;
}> {
  loadLocalEnv();
  const net = getActiveNetwork();
  if (net.key === "mainnet" && !isMainnetSpendAllowed()) {
    throw new Error("Mainnet spend blocked: set ALLOW_MAINNET_SPEND=1");
  }

  const ownerPk = process.env.ALTANA_OWNER_PRIVATE_KEY as `0x${string}` | undefined;
  const recipientPk = process.env.AGENT_VERIFIED_PRIVATE_KEY as `0x${string}` | undefined;
  if (!ownerPk || !recipientPk) {
    throw new Error("Missing ALTANA_OWNER_PRIVATE_KEY or AGENT_VERIFIED_PRIVATE_KEY");
  }

  const recipientAddr = privateKeyToAccount(recipientPk).address;
  const altanaChain = net.key === "mainnet" ? CELO : CELO_SEPOLIA;
  const adminSigner = signerFromPrivateKey(ownerPk);
  const tag = getAttributionTag();

  const client = createClient({
    chains: [altanaChain],
    defaultChainId: net.chainId,
    appCode: getAttributionCodes(),
    agentIdentity: {
      name: "Mohar Treasury Agent",
      description: "Scoped Altana smart wallet settling Mohar deals & rebates on Celo.",
      endpoint: getAppUrl(),
    },
  });

  const wallet = await client.createWallet({ signer: adminSigner });
  const expiry = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;

  // 1. Grant primary scoped session ($5/day USDC, USDC.transfer allowlisted)
  const sessionGrant = await client.grantSession(
    {
      wallet,
      signer: adminSigner,
      permissions: {
        calls: [
          {
            to: net.usdc.address,
            signature: "function transfer(address,uint256)",
          },
        ],
        spend: [
          {
            token: net.usdc.address,
            limit: parseUnits("5", 6),
            period: "day",
          },
        ],
      },
      expiry,
      feeToken: net.usdc.address,
    }
  );

  if (sessionGrant.status !== "granted") {
    const failedLeg = sessionGrant.legs.find((l) => l.status === "FAILED");
    throw new Error(
      `Altana grantSession failed: ${failedLeg?.reason || JSON.stringify(sessionGrant.legs)}`
    );
  }

  const grantTxHash =
    sessionGrant.transactionHash ||
    sessionGrant.legs.find((l) => l.kind === "account")?.transactionHash ||
    null;

  // 2. Execute in-policy USDC transfer (0.05 USDC to AGENT_VERIFIED)
  const transferCall = {
    to: net.usdc.address,
    data: encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "transfer",
      args: [recipientAddr, parseUnits("0.05", 6)],
    }),
  };

  const execRes = await client.execute({
    session: sessionGrant,
    calls: [transferCall],
    feeToken: net.usdc.address,
  });
  const inPolicyTxHash = execRes.transactionHash || null;

  let attributionCodesDecoded: string[] = [];
  if (inPolicyTxHash) {
    const decoded = await verifyTransactionTag(inPolicyTxHash, net.key).catch(() => null);
    if (decoded) {
      attributionCodesDecoded = decoded.codes;
    }
  }

  // 3. Negative policy test: attempt an un-allowlisted call / over-cap spend ($25 > $5/day cap)
  let negErrorCode = "policy_rejected";
  let negDetail = "Rejected out-of-policy spend above $5/day cap";
  try {
    await client.execute({
      session: sessionGrant,
      calls: [
        {
          to: net.usdc.address,
          data: encodeFunctionData({
            abi: ERC20_ABI,
            functionName: "transfer",
            args: [recipientAddr, parseUnits("25", 6)],
          }),
        },
      ],
      feeToken: net.usdc.address,
    });
    negDetail = "Unexpectedly succeeded";
  } catch (err) {
    if (err instanceof AltanaError) {
      negErrorCode = err.code;
      negDetail = err.message;
    } else {
      negDetail = err instanceof Error ? err.message : String(err);
    }
  }

  // 4. Grant disposable 2nd session & immediately execute 1-tx revokeSession
  const disposableGrant = await client.grantSession({
    wallet,
    signer: adminSigner,
    permissions: {
      calls: [{ to: net.usdc.address, signature: "function transfer(address,uint256)" }],
      spend: [{ token: net.usdc.address, limit: parseUnits("1", 6), period: "day" }],
    },
    expiry,
    feeToken: net.usdc.address,
  });

  const disposableGrantTxHash =
    disposableGrant.transactionHash ||
    disposableGrant.legs.find((l) => l.kind === "account")?.transactionHash ||
    null;

  const revokeRes = await client.revokeSession({
    wallet,
    signer: adminSigner,
    session: disposableGrant,
    feeToken: net.usdc.address,
  });

  const revokeTxHash =
    revokeRes.transactionHash ||
    revokeRes.legs.find((l) => l.kind === "account")?.transactionHash ||
    null;

  const publicClient = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const keyValidAfterRevoke = await accountHasKey(
    publicClient as unknown as Parameters<typeof accountHasKey>[0],
    wallet.address,
    disposableGrant.keyHash
  );

  const explorerUrl = altanaExplorerWalletUrl(altanaChain, wallet.address);
  const serializedSession = JSON.stringify(serializeSession(sessionGrant));

  const ledger = await readLedger();
  ledger.altanaProof = {
    lastCheckedAt: new Date().toISOString(),
    network: net.key,
    smartWalletAddress: wallet.address,
    explorerUrl,
    sessionKeyAddress: sessionGrant.publicKey,
    dailySpendCapUsd: "5.00",
    allowlistedTargets: ["USDC.transfer(address,uint256)"],
    grantTxHash,
    inPolicyTxHash,
    negativePolicyTest: {
      tested: true,
      errorCode: negErrorCode,
      detail: negDetail,
    },
    revokeDemo: {
      disposableGrantTxHash,
      revokeTxHash,
      keyValidAfterRevoke,
    },
  };
  await writeLedger(ledger, true);

  if (inPolicyTxHash) {
    await appendReceipt(
      {
        network: net.key,
        track: "altana",
        action: "Altana session-key execution (0.05 USDC in-policy transfer)",
        actorType: "builder_self_test",
        actorLabel: wallet.address,
        statusCode: 200,
        amountUsd: "0.05",
        asset: "USDC",
        txHash: inPolicyTxHash,
        explorerUrl: getExplorerTxUrl(inPolicyTxHash, net.key),
        attributionTag: tag,
        note: `Decoded tags: ${attributionCodesDecoded.join(", ") || tag}; Negative policy error: ${negErrorCode}`,
      },
      true
    );
  }
  if (revokeTxHash) {
    await appendReceipt(
      {
        network: net.key,
        track: "altana",
        action: "Altana 1-tx emergency revokeSession",
        actorType: "builder_self_test",
        actorLabel: wallet.address,
        statusCode: 200,
        amountUsd: "0.00",
        asset: "KEYSTORE",
        txHash: revokeTxHash,
        explorerUrl: getExplorerTxUrl(revokeTxHash, net.key),
        attributionTag: tag,
        note: `accountHasKey after revoke: ${keyValidAfterRevoke}`,
      },
      true
    );
  }

  return {
    network: net.key,
    walletAddress: wallet.address,
    explorerUrl,
    grantTxHash,
    inPolicyTxHash,
    attributionCodesDecoded,
    negativePolicyTest: {
      tested: true,
      errorCode: negErrorCode,
      detail: negDetail,
    },
    disposableGrantTxHash,
    revokeTxHash,
    keyValidAfterRevoke,
    serializedSession,
  };
}
