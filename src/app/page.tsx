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

  return (
    <MoharWorkbench
      deals={MERCHANT_DEALS}
      networkKey={net.key}
      networkLabel={net.label}
      initialLevels={levels}
      initialQuote={initialQuote}
      initialVaultProof={ledger.vaultProof}
      initialAltanaProof={ledger.altanaProof}
      initialReceipts={ledger.receipts}
    />
  );
}
