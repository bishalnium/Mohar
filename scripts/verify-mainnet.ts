import fs from "node:fs/promises";
import path from "node:path";
import { createPublicClient, http, parseAbi, type Hex } from "viem";
import { celo } from "viem/chains";
import { decodeCalldataAttribution } from "../src/lib/attribution";
import { NETWORKS } from "../src/config/networks";

/**
 * Zero-Key Public Celo Mainnet Verifier (`npm run verify:mainnet`)
 *
 * Requires NO private keys, NO .env secrets, and NO local server.
 * Verifies Mohar's public Celo Mainnet receipts, ERC-8021 attribution tags,
 * ERC-8004 agent identity ownership, and Self Agent ID registration directly
 * against https://forno.celo.org and https://agent-api.self.xyz.
 */

interface ProofLedger {
  receipts?: Array<{
    id: string;
    network: string;
    track: string;
    action: string;
    txHash?: string;
    attributionTag?: string;
  }>;
  erc8004?: {
    agentId?: string;
    registryAddress?: string;
    txHash?: string;
    selfAgentId?: string | null;
    siblingSelfAgentId?: string | null;
  };
  selfAgentId?: {
    mainnetAgentId?: string;
    siblingAgentId?: string;
  };
}

const ERC721_OWNER_ABI = parseAbi([
  "function ownerOf(uint256 tokenId) view returns (address)",
]);

async function main() {
  console.log("=== Mohar Zero-Key Celo Mainnet Verifier ===");
  console.log(`RPC: ${NETWORKS.mainnet.rpcUrl} (Chain ID ${NETWORKS.mainnet.chainId})\n`);

  const client = createPublicClient({
    chain: celo,
    transport: http(NETWORKS.mainnet.rpcUrl),
  });

  const blockNumber = await client.getBlockNumber();
  console.log(`[PASS] Celo Mainnet reachable — latest block #${blockNumber.toString()}`);

  const ledgerPath = path.join(process.cwd(), "data", "proofs.json");
  let ledger: ProofLedger = {};
  try {
    const raw = await fs.readFile(ledgerPath, "utf8");
    ledger = JSON.parse(raw) as ProofLedger;
  } catch {
    console.log("[WARN] data/proofs.json not found locally.");
    return;
  }

  // 1. Verify Mainnet Receipts & ERC-8021 Calldata Attribution
  const mainnetReceipts = (ledger.receipts || []).filter(
    (r) => r.network === "mainnet" && r.txHash && r.txHash.startsWith("0x")
  );
  console.log(`\nChecking ${mainnetReceipts.length} Celo Mainnet receipt transaction(s)...`);

  let verifiedTxs = 0;
  let erc8021TaggedTxs = 0;

  for (const r of mainnetReceipts) {
    const hash = r.txHash as Hex;
    try {
      const [tx, receipt] = await Promise.all([
        client.getTransaction({ hash }),
        client.getTransactionReceipt({ hash }),
      ]);
      const ok = receipt.status === "success";
      const decoded = decodeCalldataAttribution(tx.input);
      if (ok) verifiedTxs++;
      if (decoded && decoded.codes.length > 0) erc8021TaggedTxs++;

      console.log(
        `  [${ok ? "PASS" : "FAIL"}] ${hash.slice(0, 14)}… (${r.track}) | block=${receipt.blockNumber} | ERC-8021=${
          decoded ? decoded.codes.join(",") : "none"
        }`
      );
    } catch (err) {
      console.log(
        `  [WARN] ${hash.slice(0, 14)}… not found on Celo Mainnet (${
          err instanceof Error ? err.message : String(err)
        })`
      );
    }
  }

  // 2. Verify ERC-8004 Agent Identity on Celo Mainnet
  const agentIdStr = ledger.erc8004?.agentId;
  if (agentIdStr && /^\d+$/.test(agentIdStr)) {
    try {
      const owner = await client.readContract({
        address: NETWORKS.mainnet.erc8004IdentityRegistry,
        abi: ERC721_OWNER_ABI,
        functionName: "ownerOf",
        args: [BigInt(agentIdStr)],
      });
      console.log(
        `\n[PASS] ERC-8004 Mainnet Identity #${agentIdStr} owned by ${owner} (registry ${NETWORKS.mainnet.erc8004IdentityRegistry})`
      );
    } catch (err) {
      console.log(
        `\n[WARN] ERC-8004 Mainnet Identity #${agentIdStr} check failed: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  } else {
    console.log("\n[INFO] No Mainnet ERC-8004 numeric agentId recorded yet in data/proofs.json.");
  }

  // 3. Verify Self Agent ID Registration on Celo Mainnet (Chain 42220)
  const selfIds = Array.from(
    new Set(
      [
        ledger.selfAgentId?.mainnetAgentId,
        ledger.selfAgentId?.siblingAgentId,
        ledger.erc8004?.selfAgentId,
        ledger.erc8004?.siblingSelfAgentId,
      ].filter((v): v is string => Boolean(v && /^\d+$/.test(v)))
    )
  );

  if (selfIds.length > 0) {
    console.log("\nChecking Self Agent ID Registry (chain 42220)...");
    for (const id of selfIds) {
      try {
        const res = await fetch(`https://agent-api.self.xyz/api/agent/info/42220/${id}`);
        if (res.ok) {
          const info = (await res.json()) as Record<string, unknown>;
          console.log(
            `  [PASS] Self Agent #${id} verified on Celo Mainnet: ${JSON.stringify(info).slice(0, 140)}…`
          );
        } else {
          console.log(`  [WARN] Self Agent #${id} returned HTTP ${res.status}`);
        }
      } catch (err) {
        console.log(
          `  [WARN] Self Agent #${id} lookup failed: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
    }
  } else {
    console.log("[INFO] No Mainnet Self Agent IDs recorded yet in data/proofs.json.");
  }

  console.log(
    `\nSummary: ${verifiedTxs}/${mainnetReceipts.length} Mainnet txs confirmed, ${erc8021TaggedTxs} with valid ERC-8021 attribution suffix.`
  );
}

main().catch((err) => {
  console.error("Verifier failed:", err);
  process.exit(1);
});
