import React from "react";
import { MoharWorkbench } from "@/components/MoharWorkbench";
import { getActiveNetwork } from "@/config/networks";
import { MERCHANT_DEALS } from "@/lib/deals";
import { readLedger } from "@/lib/store";
import { getCorridorLevels, getCorridorQuote } from "@/lib/textile";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const net = getActiveNetwork();

  const [ledger, levels, initialQuote] = await Promise.all([
    readLedger(),
    getCorridorLevels(),
    getCorridorQuote("wBRL", "5.00"),
  ]);

  const visibleReceipts =
    net.key === "mainnet"
      ? ledger.receipts.filter((r) => r.network === "mainnet")
      : ledger.receipts;

  return (
    <MoharWorkbench
      deals={MERCHANT_DEALS}
      networkKey={net.key}
      networkLabel={net.label}
      initialLevels={levels}
      initialQuote={initialQuote}
      initialVaultProof={ledger.vaultProof}
      initialAltanaProof={ledger.altanaProof}
      initialReceipts={visibleReceipts}
    />
  );
}
