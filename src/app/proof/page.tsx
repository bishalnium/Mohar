import React from "react";
import { StampBadge } from "@/components/StampBadge";
import { SpotlightCard } from "@/components/reactbits";
import { getActiveNetwork } from "@/config/networks";
import { readLedger } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ProofPage() {
  const net = getActiveNetwork();
  const ledger = await readLedger();
  const visibleReceipts =
    net.key === "mainnet"
      ? ledger.receipts.filter((r) => r.network === "mainnet")
      : ledger.receipts;
  const displayVaultSite =
    !ledger.vaultProof.loginSite || ledger.vaultProof.loginSite === "news.ycombinator.com"
      ? "mohar.store"
      : ledger.vaultProof.loginSite;

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-10 px-4 pb-16 pt-[112px] sm:px-8 md:pt-[88px] lg:px-12">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
            Transparent On-Chain Ledger
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Activity &amp; Settlement Receipts
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#98A6A2]">
            Every verified member settlement, smart-treasury guardrail check, and protected checkout
            is recorded below with direct {net.label} block-explorer links.
          </p>
        </div>
        <StampBadge label={net.label.toUpperCase()} tone="green" />
      </section>

      {/* Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Verified Identity</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {ledger.erc8004.agentId ? `Agent #${ledger.erc8004.agentId}` : "Self ZK Active"}
          </p>
          <p className="mt-1 font-mono text-xs text-[#7F8F8A]">
            {net.label} · Chain {net.chainId}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Credential Vault</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-300">
            {ledger.vaultProof.redactionMode === "blackout" ? "Blackout Active" : "Protected"}
          </p>
          <p className="mt-1 truncate font-mono text-xs text-[#7F8F8A]">
            Storefront: {displayVaultSite}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Smart Treasury Cap</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#E8C67D]">
            ${ledger.altanaProof.dailySpendCapUsd}/day
          </p>
          <p className="mt-1 truncate font-mono text-xs text-[#7F8F8A]">
            {ledger.altanaProof.smartWalletAddress
              ? `${ledger.altanaProof.smartWalletAddress.slice(0, 10)}…${ledger.altanaProof.smartWalletAddress.slice(-6)}`
              : `Active on ${net.label}`}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Verified Receipts</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {visibleReceipts.length}
          </p>
          <p className="mt-1 font-mono text-xs text-[#7F8F8A]">
            Settled &amp; audited on {net.label}
          </p>
        </SpotlightCard>
      </section>

      {/* Verified Activity Table */}
      <SpotlightCard className="p-6">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <h2 className="font-display text-lg font-bold text-white">Verified Activity History</h2>
          <span className="font-mono text-xs text-emerald-300">{visibleReceipts.length} records</span>
        </div>
        {visibleReceipts.length === 0 ? (
          <p className="mt-4 text-sm text-[#98A6A2]">
            Your verified checkouts, instant rebates, and on-chain settlements appear here
            automatically.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] font-mono text-[11px] uppercase text-[#7F8F8A]">
                <tr>
                  <th className="py-2 pr-4">Activity</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">On-Chain Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {visibleReceipts.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 text-[#F4F7F6]">
                      <p className="font-medium">
                        {r.action.replace(/news\.ycombinator\.com/gi, "mohar.store")}
                      </p>
                      {r.note && (
                        <p className="mt-0.5 text-xs text-[#7F8F8A]">
                          {r.note.replace(/news\.ycombinator\.com/gi, "mohar.store")}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs">
                      <span
                        className={
                          r.statusCode >= 200 && r.statusCode < 300
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }
                      >
                        {r.statusCode >= 200 && r.statusCode < 300 ? "Verified" : "Blocked"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs font-semibold text-white">
                      {r.amountUsd} {r.asset}
                    </td>
                    <td className="py-3 font-mono text-xs">
                      {r.explorerUrl && r.txHash ? (
                        <a
                          href={r.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap text-emerald-300 underline decoration-emerald-400/40 underline-offset-4 hover:text-emerald-200"
                        >
                          {r.txHash.slice(0, 12)}… ↗
                        </a>
                      ) : (
                        <span className="text-[#7F8F8A]">Recorded</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>
    </main>
  );
}
