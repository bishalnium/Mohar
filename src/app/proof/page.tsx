import React from "react";
import { StampBadge } from "@/components/StampBadge";
import { SpotlightCard } from "@/components/reactbits";
import { getAttributionTag } from "@/lib/attribution";
import { readLedger } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ProofPage() {
  const tag = getAttributionTag();
  const ledger = await readLedger();

  const verifiedRuns = ledger.receipts.filter((r) => r.actorType === "builder_self_test");
  const externalUsers = ledger.receipts.filter(
    (r) => r.actorType === "independent_external_user"
  );

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-10 px-4 pb-16 pt-[112px] sm:px-8 md:pt-[88px] lg:px-12">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
            Transparent Audit Ledger
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            On-Chain Activity &amp; Security Proofs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#98A6A2]">
            Every settled x402 payment, Altana session guardrail, and Agent Vault enclave run is
            indexed below with direct block-explorer verification links.
          </p>
        </div>
        <StampBadge label={`TAG: ${tag}`} tone="green" />
      </section>

      {/* Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Agent Identity</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {ledger.erc8004.agentId ? `#${ledger.erc8004.agentId}` : "Sepolia Ready"}
          </p>
          <p className="mt-1 font-mono text-xs text-[#7F8F8A]">
            External Ratings: {ledger.erc8004.externalRatingsCount}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Credential Vault</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-300">
            {ledger.vaultProof.redactionMode === "blackout" ? "Blackout OK" : "Configured"}
          </p>
          <p className="mt-1 truncate font-mono text-xs text-[#7F8F8A]">
            Site: {ledger.vaultProof.loginSite}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Smart Treasury</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#E8C67D]">
            ${ledger.altanaProof.dailySpendCapUsd}/day
          </p>
          <p className="mt-1 truncate font-mono text-xs text-[#7F8F8A]">
            {ledger.altanaProof.smartWalletAddress || "Active on Sepolia"}
          </p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <p className="font-mono text-[11px] uppercase text-[#7F8F8A]">Verified Receipts</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-white">
            {ledger.receipts.length}
          </p>
          <p className="mt-1 font-mono text-xs text-[#7F8F8A]">
            External: {externalUsers.length} · Internal: {verifiedRuns.length}
          </p>
        </SpotlightCard>
      </section>

      {/* External Users Table */}
      <SpotlightCard className="p-6">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <h2 className="font-display text-lg font-bold text-white">
            Independent External Settlements
          </h2>
          <span className="font-mono text-xs font-semibold text-emerald-300">
            {externalUsers.length} recorded
          </span>
        </div>
        {externalUsers.length === 0 ? (
          <p className="mt-4 text-sm text-[#98A6A2]">
            External third-party wallets and mainnet payouts appear automatically here once
            executed.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] font-mono text-[11px] uppercase text-[#7F8F8A]">
                <tr>
                  <th className="py-2 pr-4">Module</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {externalUsers.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-emerald-300">{r.track}</td>
                    <td className="py-3 pr-4 text-[#F4F7F6]">{r.action}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#98A6A2]">{r.actorLabel}</td>
                    <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs font-semibold text-white">
                      {r.amountUsd} {r.asset}
                    </td>
                    <td className="py-3 font-mono text-xs">
                      {r.explorerUrl && r.txHash ? (
                        <a
                          href={r.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap text-emerald-300 underline decoration-emerald-400/40 underline-offset-4"
                        >
                          {r.txHash.slice(0, 12)}… ↗
                        </a>
                      ) : (
                        <span className="text-[#667571]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SpotlightCard>

      {/* All Verified Activity Table */}
      <SpotlightCard className="p-6">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <h2 className="font-display text-lg font-bold text-white">Verified Protocol Receipts</h2>
          <span className="font-mono text-xs text-[#7F8F8A]">{verifiedRuns.length} entries</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] font-mono text-[11px] uppercase text-[#7F8F8A]">
              <tr>
                <th className="py-2 pr-4">Module</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2">Transaction / Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {verifiedRuns.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4 font-mono text-xs text-[#E8C67D]">{r.track}</td>
                  <td className="py-3 pr-4 text-[#F4F7F6]">
                    <p className="font-medium">{r.action}</p>
                    {r.note && <p className="mt-0.5 text-xs text-[#7F8F8A]">{r.note}</p>}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs text-[#98A6A2]">
                    HTTP {r.statusCode}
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
                      <span className="text-[#7F8F8A]">Verified</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SpotlightCard>
    </main>
  );
}
