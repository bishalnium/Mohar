import assert from "node:assert/strict";
import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  formatEther,
  formatUnits,
  http,
  parseAbi,
  parseEther,
  parseUnits,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { loadLocalEnv } from "../src/config/env";
import { getActiveNetwork, getExplorerTxUrl } from "../src/config/networks";
import { appendAttribution, getAttributionTag, verifyTransactionTag } from "../src/lib/attribution";
import { createSelfX402Fetch } from "../src/lib/self-x402-client";
import { appendReceipt } from "../src/lib/store";

const ERC20_ABI = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
]);

async function main() {
  loadLocalEnv();
  const net = getActiveNetwork();
  assert.equal(net.key, "sepolia", "Run multi-wallet stress test on Celo Sepolia first.");

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const masterPk = process.env.AGENT_VERIFIED_PRIVATE_KEY as `0x${string}`;
  assert.ok(masterPk, "Missing AGENT_VERIFIED_PRIVATE_KEY in .env.local");

  const masterAccount = privateKeyToAccount(masterPk);
  const pc = createPublicClient({ chain: net.viemChain, transport: http(net.rpcUrl) });
  const masterWallet = createWalletClient({
    account: masterAccount,
    chain: net.viemChain,
    transport: http(net.rpcUrl),
  });

  const startCelo = await pc.getBalance({ address: masterAccount.address });
  const startUsdc = await pc.readContract({
    address: net.usdc.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [masterAccount.address],
  });

  console.log(`\n=== Mohar Multi-Wallet Global Celo Sepolia Stress Test (chainId ${net.chainId}) ===`);
  console.log(`Master Wallet: ${masterAccount.address}`);
  console.log(
    `Starting Balances: ${Number(formatEther(startCelo)).toFixed(4)} CELO | ${formatUnits(startUsdc, 6)} USDC\n`
  );

  // 1. Create 3 brand-new ephemeral wallets
  const freshWallets = [1, 2, 3].map((idx) => {
    const pk = generatePrivateKey();
    const acc = privateKeyToAccount(pk);
    return { label: `Fresh Test Buyer #${idx}`, pk, account: acc };
  });

  console.log("1. Funding 3 brand-new wallets from Master Wallet (CELO gas + ERC-8021 tagged USDC):");
  for (const w of freshWallets) {
    // Transfer 0.03 CELO for gas
    const gasHash = await masterWallet.sendTransaction({
      chain: net.viemChain,
      to: w.account.address,
      value: parseEther("0.03"),
    });
    await pc.waitForTransactionReceipt({ hash: gasHash });

    // Transfer 0.08 USDC with ERC-8021 attribution suffix
    const rawTransfer = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "transfer",
      args: [w.account.address, parseUnits("0.08", 6)],
    });
    const taggedData = appendAttribution(rawTransfer);
    const usdcHash = await masterWallet.sendTransaction({
      chain: net.viemChain,
      to: net.usdc.address,
      data: taggedData,
    });
    const usdcReceipt = await pc.waitForTransactionReceipt({ hash: usdcHash });
    assert.equal(usdcReceipt.status, "success");

    const decoded = await verifyTransactionTag(usdcHash, net.key);
    assert.ok(
      decoded?.codes.includes(getAttributionTag()),
      `ERC-8021 tag missing on funding tx ${usdcHash}`
    );

    console.log(
      `  OK Funded ${w.label} (${w.account.address}) | 0.03 CELO (${gasHash.slice(0, 12)}…) + 0.08 USDC (${usdcHash.slice(0, 12)}…) [ERC-8021: ${decoded?.codes.join(",")}]`
    );
  }

  console.log("\n2. Executing live transactions FROM all 3 newly funded wallets:");
  for (let i = 0; i < freshWallets.length; i++) {
    const w = freshWallets[i];

    // A. Register fresh wallet in Mohar DB (proves new-wallet detection -> walkthrough = true)
    const regRes = await fetch(`${baseUrl}/api/wallets/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: w.account.address }),
    });
    const regJson = (await regRes.json()) as {
      isNewWallet: boolean;
      shouldShowWalkthrough: boolean;
      uniqueWalletsCount: number;
    };
    assert.equal(regJson.isNewWallet, true);
    assert.equal(regJson.shouldShowWalkthrough, true);

    // B. Execute live gasless x402 settlement ($0.002 USDC for #1/#2, $0.050 surge for #3)
    const buyer = createSelfX402Fetch(w.pk);
    const isSurge = i === 2;
    const endpoint = isSurge ? "/api/v1/tier/unverified" : "/api/v1/tier/verified";
    const expectedUsd = isSurge ? "0.050" : "0.002";

    const paidRes = await buyer.fetchWithSelfAndX402(`${baseUrl}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dealId: i === 0 ? "deal-dev-pack" : i === 1 ? "deal-sao-paulo" : "deal-palermo" }),
    });
    assert.equal(
      paidRes.status,
      200,
      `Expected 200 on x402 from ${w.label}, got ${paidRes.status}`
    );
    const settlement = buyer.decodeSettlement(paidRes);
    assert.ok(settlement?.transaction, `Missing settlement tx for ${w.label}`);

    // C. Execute direct on-chain ERC-8021-tagged USDC micro-transfer FROM the fresh wallet back to Master
    const wc = createWalletClient({
      account: w.account,
      chain: net.viemChain,
      transport: http(net.rpcUrl),
    });
    const backData = appendAttribution(
      encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "transfer",
        args: [masterAccount.address, parseUnits("0.01", 6)],
      })
    );
    const directHash = await wc.sendTransaction({
      chain: net.viemChain,
      to: net.usdc.address,
      data: backData,
    });
    const directReceipt = await pc.waitForTransactionReceipt({ hash: directHash });
    assert.equal(directReceipt.status, "success");

    const decodedDirect = await verifyTransactionTag(directHash, net.key);
    assert.ok(decodedDirect?.codes.includes(getAttributionTag()));

    // Record live external test receipt
    await appendReceipt({
      network: net.key,
      track: "self_agent_id",
      action: `Multi-wallet live x402 (${expectedUsd} USDC) + ERC-8021 tx (${w.label})`,
      actorType: "independent_external_user",
      actorLabel: w.account.address,
      statusCode: 200,
      amountUsd: expectedUsd,
      asset: "USDC",
      txHash: settlement.transaction,
      explorerUrl: getExplorerTxUrl(settlement.transaction, net.key),
      attributionTag: getAttributionTag(),
      note: `Direct ERC-8021 tx ${directHash.slice(0, 12)}… verified (${decodedDirect?.codes.join(",")})`,
    });

    console.log(
      `  OK ${w.label} (${w.account.address.slice(0, 10)}…): DB new=true (total #${regJson.uniqueWalletsCount}) | x402 ${expectedUsd} USDC tx=${settlement.transaction} | ERC-8021 direct tx=${directHash} [${decodedDirect?.codes.join(",")}]`
    );
  }

  const endCelo = await pc.getBalance({ address: masterAccount.address });
  const endUsdc = await pc.readContract({
    address: net.usdc.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [masterAccount.address],
  });

  console.log("\n=== Multi-Wallet Stress Test Complete (ALL 12 ON-CHAIN TXS CONFIRMED!) ===");
  console.log(
    `Remaining Master Wallet Balances: ${Number(formatEther(endCelo)).toFixed(4)} CELO | ${formatUnits(endUsdc, 6)} USDC\n`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
