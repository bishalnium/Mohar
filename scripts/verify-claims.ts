import { loadLocalEnv } from "../src/config/env";
import { getActiveNetwork } from "../src/config/networks";
import { verifyTransactionTag } from "../src/lib/attribution";
import { readLedger } from "../src/lib/store";
import { getCorridorLevels } from "../src/lib/textile";

async function main() {
  loadLocalEnv();
  const net = getActiveNetwork();
  console.log(`Mohar Claim Verifier (${net.label}, chainId ${net.chainId})`);

  const ledger = await readLedger();
  const levels = await getCorridorLevels();
  console.log(`Live Textile corridors checked: ${levels.length}`);

  const txReceipts = ledger.receipts.filter((r) => r.txHash);
  console.log(`Receipts with on-chain tx hashes: ${txReceipts.length}`);

  for (const r of txReceipts) {
    if (!r.txHash) continue;
    const decoded = await verifyTransactionTag(r.txHash as `0x${string}`, r.network).catch(
      () => null
    );
    console.log(
      `- [${r.track}] ${r.txHash} (${r.network}) | decoded ERC-8021=${decoded?.codes?.join(",") || "none/facilitator"}`
    );
  }

  console.log(
    `Vault redaction=${ledger.vaultProof.redactionMode} | Altana wallet=${ledger.altanaProof.smartWalletAddress || "not_yet_run"}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
