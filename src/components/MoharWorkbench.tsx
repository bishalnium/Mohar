"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { MerchantDeal } from "@/lib/deals";
import type { AltanaProofSnapshot, ReceiptRecord, VaultProofSnapshot } from "@/lib/store";
import type { CorridorLevelSummary, CorridorQuoteResult } from "@/lib/textile";
import { AutonomousPolicyGuard } from "./AutonomousPolicyGuard";
import { MoharLogo } from "./MoharLogo";
import { ReceiptSlip } from "./ReceiptSlip";
import { StampBadge } from "./StampBadge";
import {
  AnimatedContent,
  BlurText,
  CorridorMarquee,
  CountUp,
  DecryptedText,
  Magnet,
  RotatingText,
  SpotlightCard,
  StarBorder,
  TiltedCard,
} from "./reactbits";

interface MoharWorkbenchProps {
  deals: MerchantDeal[];
  networkKey: "sepolia" | "mainnet";
  networkLabel: string;
  initialLevels: CorridorLevelSummary[];
  initialQuote: CorridorQuoteResult;
  initialVaultProof: VaultProofSnapshot;
  initialAltanaProof: AltanaProofSnapshot;
  initialReceipts: ReceiptRecord[];
}

interface GateDemoResult {
  scenario: string;
  stamp: string;
  httpStatus: number;
  headline: string;
  detail: string;
  receipt: ReceiptRecord;
  rawPayload: unknown;
}

const CORRIDORS: {
  id: "wBRL" | "wARS" | "IDRX" | "cNGN";
  country: string;
  flag: string;
  label: string;
}[] = [
  { id: "wBRL", country: "Brazil", flag: "BR", label: "Ripio Real" },
  { id: "wARS", country: "Argentina", flag: "AR", label: "Ripio Peso" },
  { id: "IDRX", country: "Indonesia", flag: "ID", label: "Rupiah Digital" },
  { id: "cNGN", country: "Nigeria", flag: "NG", label: "Compliant Naira" },
];

export function MoharWorkbench({
  deals,
  networkKey,
  networkLabel,
  initialLevels,
  initialQuote,
  initialVaultProof,
  initialAltanaProof,
  initialReceipts,
}: MoharWorkbenchProps) {
  const [selectedDeal, setSelectedDeal] = useState<MerchantDeal>(deals[0]);
  const [gateLoading, setGateLoading] = useState<string | null>(null);
  const [gateResult, setGateResult] = useState<GateDemoResult | null>(null);

  const [corridor, setCorridor] = useState<"wARS" | "wBRL" | "IDRX" | "cNGN">(
    initialQuote.corridor === "wCOP" ? "wBRL" : initialQuote.corridor
  );
  const [sellAmount, setSellAmount] = useState("5.00");
  const [quote, setQuote] = useState<CorridorQuoteResult>(initialQuote);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const [vaultView, setVaultView] = useState<"pre_fill" | "post_fill">("post_fill");
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    deal?: { title: string; verifiedPriceUsd: string };
    textileCorridorPreview?: { estimatedReceiveAmount: string; corridor: string; protocolFeeBps: number };
    agentVaultPolicySimulation?: { redaction: string; loginSite: string };
    altanaGuardrailSimulation?: { dailyCapUsd: string };
  } | null>(null);

  const [receipts, setReceipts] = useState<ReceiptRecord[]>(initialReceipts);

  async function runGateScenario(
    scenario: "bot_403" | "verified_free" | "sibling_429" | "live_x402_paid"
  ) {
    setGateLoading(scenario);
    try {
      const res = await fetch("/api/demo/gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, dealId: selectedDeal.id }),
      });
      const data = (await res.json()) as GateDemoResult;
      setGateResult(data);
      if (data.receipt) {
        setReceipts((prev) => [data.receipt, ...prev.filter((r) => r.id !== data.receipt.id)]);
      }
    } finally {
      setGateLoading(null);
    }
  }

  async function fetchLiveCorridorQuote(
    nextCorridor: "wARS" | "wBRL" | "IDRX" | "cNGN",
    nextAmount: string,
    forceFresh = false
  ) {
    setQuoteLoading(true);
    try {
      const res = await fetch("/api/corridors/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          corridor: nextCorridor,
          sellAmountUsdt: nextAmount,
          forceFresh,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as CorridorQuoteResult;
        setQuote(data);
      }
    } finally {
      setQuoteLoading(false);
    }
  }

  async function runLivePreview() {
    setSimLoading(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          corridor,
          sellAmountUsdt: sellAmount,
          dealId: selectedDeal.id,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setSimResult(json);
      }
    } finally {
      setSimLoading(false);
    }
  }

  const explorerBase =
    networkKey === "mainnet" ? "https://celoscan.io" : "https://celo-sepolia.blockscout.com";
  const parsedReceive = Number.parseFloat(quote.estimatedReceiveAmount) || 0;
  const parsedSavings = Number.parseFloat(quote.userSavingsAmount) || 0;
  const liveCorridorsCount = initialLevels.filter((l) => l.liveLiquidityAvailable).length;

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-20 px-4 pb-24 pt-[112px] sm:px-8 md:pt-[92px] lg:px-12">
      {/* ================================================================= */}
      {/* HERO: Kinetic Obsidian Commerce + Interactive 3D Verified Pass    */}
      {/* ================================================================= */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2.5 rounded-full border border-emerald-400/25 bg-emerald-500/[0.08] px-4 py-1.5"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span className="rb-shiny-text font-mono text-xs font-semibold tracking-wide">
              Apple-Pay Agent Firewall · Groq AI + Android Biometric 2FA · {networkLabel}
            </span>
          </motion.div>

          <h1
            className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#F4F7F6] sm:text-5xl lg:text-[48px]"
            style={{ letterSpacing: "-0.025em" }}
          >
            <BlurText text="Verified human commerce for" />{" "}
            <span className="block pt-1">
              <RotatingText
                texts={[
                  "autonomous agents.",
                  "verified humans.",
                  "instant rebates.",
                  "secretless checkout.",
                ]}
                className="bg-gradient-to-r from-emerald-300 via-teal-200 to-[#D4A853] bg-clip-text text-transparent"
              />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="max-w-xl text-base leading-relaxed text-[#98A6A2] sm:text-lg"
          >
            Merchants unlock regional member pricing and instant local-currency rebates without
            bot-farm abuse. Buyers let their AI agents authenticate, check out, and settle on Celo
            without ever exposing passwords, cards, or treasury keys.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="flex flex-wrap items-center gap-3.5"
          >
            <Magnet strength={0.22}>
              <StarBorder color="#34D399">
                <a
                  href="#agent-firewall"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white transition hover:text-emerald-200"
                >
                  Try Groq AI Firewall &amp; Phone Fingerprint
                  <span aria-hidden="true">↓</span>
                </a>
              </StarBorder>
            </Magnet>

            <Magnet strength={0.18}>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#F4F7F6] backdrop-blur-md transition hover:border-emerald-400/40 hover:bg-white/[0.08]"
              >
                Open Store &amp; List Product
              </Link>
            </Magnet>

            <button
              type="button"
              onClick={runLivePreview}
              disabled={simLoading}
              className="inline-flex items-center gap-2 rounded-full px-4 py-3 font-mono text-xs font-medium text-[#D4A853] transition hover:bg-[#D4A853]/10 hover:text-[#F0CF89] disabled:opacity-50"
            >
              {simLoading ? "Running preview…" : "Simulate Full Flow ↗"}
            </button>
          </motion.div>

          {/* Compact Live Simulation Result Drawer */}
          <AnimatePresence>
            {simResult && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-emerald-400/25 bg-[#0C1414]/90 p-4 backdrop-blur-xl">
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                      Live End-to-End Dry Run · All Checks Passed
                    </span>
                    <button
                      type="button"
                      onClick={() => setSimResult(null)}
                      className="font-mono text-xs text-[#7F8F8A] transition hover:text-white"
                    >
                      Dismiss ×
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Identity Gate</p>
                      <p className="mt-1 text-xs font-semibold text-emerald-300">
                        403 Bot · 200 Human · 429 Sybil
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Vault &amp; Treasury</p>
                      <p className="mt-1 text-xs font-semibold text-[#E8C67D]">
                        {simResult.agentVaultPolicySimulation?.redaction || "blackout"} · $
                        {simResult.altanaGuardrailSimulation?.dailyCapUsd || "5.00"}/day
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                      <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Live FX Quote</p>
                      <p className="mt-1 font-mono text-xs font-semibold text-white">
                        {simResult.textileCorridorPreview?.estimatedReceiveAmount}{" "}
                        {simResult.textileCorridorPreview?.corridor}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle metric strip */}
          <div className="grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
            <div>
              <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
                <CountUp value={67} decimals={0} suffix="%" />
              </p>
              <p className="mt-0.5 text-xs text-[#7F8F8A]">Member deal savings</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-emerald-300 sm:text-3xl">
                <CountUp value={liveCorridorsCount || 5} decimals={0} />
              </p>
              <p className="mt-0.5 text-xs text-[#7F8F8A]">Live FX corridors</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#E8C67D] sm:text-3xl">
                <CountUp value={2} decimals={0} suffix=" bps" />
              </p>
              <p className="mt-0.5 text-xs text-[#7F8F8A]">FX settlement fee</p>
            </div>
          </div>
        </div>

        {/* Right: Interactive 3D TiltedCard "Mohar Verified Settlement Pass" */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 lg:col-span-5"
        >
          <TiltedCard maxTilt={7}>
            <div className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-gradient-to-br from-[#10191E] via-[#0B1115] to-[#0A1412] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
              {/* Subtle metallic light beams inside card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-emerald-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-[#D4A853]/15 blur-3xl"
              />

              <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] pb-4">
                <MoharLogo size={30} />
                <StampBadge label="PASS ACTIVE" tone="green" />
              </div>

              <div className="relative z-10 mt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#7F8F8A]">
                      Verified Identity Proof
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold text-white">
                      <DecryptedText text="zk_human_1f8a…92c4" speed={34} />
                    </p>
                  </div>
                  <div className="h-9 w-12 rounded-lg border border-[#D4A853]/45 bg-gradient-to-br from-[#D4A853]/30 to-[#D4A853]/5 p-1.5">
                    <div className="h-full w-full rounded-sm border border-[#D4A853]/40" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-white/[0.07] bg-black/30 p-3">
                    <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Credential Vault</p>
                    <p className="mt-1 text-xs font-semibold text-emerald-300">
                      {initialVaultProof.redactionMode === "blackout"
                        ? "Blackout Enclave"
                        : "Protected"}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-[#7F8F8A]">
                      {initialVaultProof.loginSite}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-black/30 p-3">
                    <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Treasury Cap</p>
                    <p className="mt-1 font-mono text-xs font-semibold text-[#E8C67D]">
                      ${initialAltanaProof.dailySpendCapUsd} / day
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-[#7F8F8A]">
                      1-tx revoke ready
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#98A6A2]">Instant Rebate Quote</span>
                    <span className="font-mono text-[10px] uppercase text-emerald-300">
                      Live · {quote.corridor}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="font-mono text-xs text-[#7F8F8A]">{sellAmount} USD₮ →</span>
                    <span className="font-mono text-lg font-bold text-white">
                      <CountUp value={parsedReceive} decimals={4} suffix={` ${quote.corridor}`} />
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-5 flex items-center justify-between border-t border-white/[0.07] pt-3.5 font-mono text-[11px] text-[#7F8F8A]">
                <span>Settled receipts: {receipts.length}</span>
                <Link
                  href="/proof"
                  className="text-emerald-300 transition hover:text-emerald-200"
                >
                  View audit trail →
                </Link>
              </div>
            </div>
          </TiltedCard>
        </motion.div>
      </section>

      {/* ================================================================= */}
      {/* CONTINUOUS MOVING LIVE CORRIDOR & PROTOCOL TICKER                 */}
      {/* ================================================================= */}
      <CorridorMarquee />

      {/* ================================================================= */}
      {/* SECTION 1: CURATED REGIONAL MEMBER MARKETPLACE                    */}
      {/* ================================================================= */}
      <AnimatedContent className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
              Verified Member Catalog
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Regional deals protected from bot farms
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#98A6A2]">
            Select any merchant listing below to test human-verified pricing, instant local-currency
            rebates, and real on-chain settlement.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {deals.map((deal) => {
            const active = selectedDeal.id === deal.id;
            const listNum = Number.parseFloat(deal.listPriceUsd);
            const verNum = Number.parseFloat(deal.verifiedPriceUsd);
            const savePct = Math.round(((listNum - verNum) / listNum) * 100);

            return (
              <TiltedCard key={deal.id} maxTilt={6}>
                <SpotlightCard
                  onClick={() => {
                    setSelectedDeal(deal);
                    setCorridor(deal.corridorCurrency);
                    fetchLiveCorridorQuote(deal.corridorCurrency, sellAmount);
                  }}
                  spotlightColor={
                    active ? "rgba(16, 185, 129, 0.24)" : "rgba(212, 168, 83, 0.14)"
                  }
                  className={`flex h-full cursor-pointer flex-col transition-all ${
                    active
                      ? "border-emerald-400/60 ring-1 ring-emerald-400/40"
                      : "border-white/[0.08]"
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.07] bg-[#090D11]">
                    <img
                      src={deal.image}
                      alt={deal.title}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1216] via-transparent to-transparent" />
                    <div className="absolute left-3 top-3 flex items-center gap-2">
                      <span className="rounded-full border border-white/15 bg-[#07090B]/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#E8EEEC] backdrop-blur-md">
                        {deal.category}
                      </span>
                    </div>
                    <div className="absolute right-3 top-3">
                      <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 backdrop-blur-md">
                        Save {savePct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="font-mono text-[11px] text-[#7F8F8A]">
                        {deal.merchant} · {deal.city}
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-white">
                        {deal.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#98A6A2]">{deal.summary}</p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-4">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="font-mono text-2xl font-bold text-white">
                            ${deal.verifiedPriceUsd}
                          </span>
                          <span className="ml-2 font-mono text-xs text-[#667571] line-through">
                            ${deal.listPriceUsd}
                          </span>
                        </div>
                        <span className="rounded-full border border-[#D4A853]/35 bg-[#D4A853]/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#E8C67D]">
                          +{deal.rebateUsdt} {deal.corridorCurrency}
                        </span>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#7F8F8A]">1 claim per human</span>
                        <span
                          className={
                            active ? "font-semibold text-emerald-300" : "text-[#98A6A2]"
                          }
                        >
                          {active ? "Selected ●" : "Select deal →"}
                        </span>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </TiltedCard>
            );
          })}
        </div>
      </AnimatedContent>

      {/* ================================================================= */}
      {/* SECTION 2: LIVE SYBIL-PROOF ACCESS & X402 CHECKOUT SANDBOX        */}
      {/* ================================================================= */}
      <AnimatedContent>
        <section id="access-sandbox" className="grid items-start gap-8 lg:grid-cols-12">
          <SpotlightCard className="min-w-0 p-6 sm:p-7 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                Identity &amp; Settlement Gate
              </p>
              <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-[#CBD5D2]">
                {selectedDeal.title}
              </span>
            </div>

            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Test human-backed access live
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#98A6A2]">
              Every request is checked against a privacy-preserving human nullifier. Bots are turned
              away, duplicate agents sharing the same human hit a shared cap, and verified agents
              settle gasless USDC micro-checkouts in seconds.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => runGateScenario("bot_403")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-4 text-left transition hover:border-rose-400/50 hover:bg-rose-500/[0.12] disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-rose-300">
                  01 · Unverified Bot
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "bot_403" ? "Checking…" : "Simulate Bot Request"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">Returns HTTP 403 Refused</span>
              </button>

              <button
                type="button"
                onClick={() => runGateScenario("verified_free")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] p-4 text-left transition hover:border-emerald-400/55 hover:bg-emerald-500/[0.14] disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-emerald-300">
                  02 · Verified Member
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "verified_free" ? "Verifying…" : "Unlock Free Member Audit"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">3/day free per unique human</span>
              </button>

              <button
                type="button"
                onClick={() => runGateScenario("sibling_429")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-[#D4A853]/30 bg-[#D4A853]/[0.08] p-4 text-left transition hover:border-[#D4A853]/60 hover:bg-[#D4A853]/[0.14] disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-[#E8C67D]">
                  03 · Duplicate Agent
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "sibling_429" ? "Enforcing…" : "Test Same-Human Limit"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">Returns HTTP 429 Sybil Blocked</span>
              </button>

              <button
                type="button"
                onClick={() => runGateScenario("live_x402_paid")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-teal-300/35 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 p-4 text-left shadow-[0_0_24px_rgba(16,185,129,0.12)] transition hover:border-emerald-300/70 hover:from-emerald-500/30 disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-emerald-200">
                  04 · Live On-Chain x402
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "live_x402_paid" ? "Settling on Celo…" : "Settle $0.002 USDC"}
                </span>
                <span className="mt-1 text-xs text-emerald-100/75">
                  Real gasless EIP-3009 transfer
                </span>
              </button>
            </div>
          </SpotlightCard>

          {/* Right: Animated Live Receipt */}
          <div className="min-w-0 lg:col-span-6">
            <AnimatePresence mode="wait">
              {gateResult ? (
                <ReceiptSlip
                  key={gateResult.receipt.id}
                  title={gateResult.headline}
                  stampLabel={gateResult.stamp}
                  stampTone={
                    gateResult.httpStatus === 200
                      ? "green"
                      : gateResult.httpStatus === 429
                        ? "ochre"
                        : "red"
                  }
                  rows={[
                    { label: "HTTP Status", value: `${gateResult.httpStatus}`, mono: true },
                    { label: "Selected Listing", value: selectedDeal.title },
                    { label: "Agent Wallet", value: gateResult.receipt.actorLabel, mono: true },
                    {
                      label: "Settlement Amount",
                      value: `${gateResult.receipt.amountUsd} ${gateResult.receipt.asset}`,
                      mono: true,
                    },
                    ...(gateResult.receipt.nullifierPrefix
                      ? [
                          {
                            label: "Human Nullifier",
                            value: gateResult.receipt.nullifierPrefix,
                            mono: true,
                          },
                        ]
                      : []),
                    ...(gateResult.receipt.txHash
                      ? [
                          {
                            label: "On-Chain Transaction",
                            value: `${gateResult.receipt.txHash.slice(0, 14)}…${gateResult.receipt.txHash.slice(-8)}`,
                            mono: true,
                            href:
                              gateResult.receipt.explorerUrl ||
                              `${explorerBase}/tx/${gateResult.receipt.txHash}`,
                          },
                        ]
                      : []),
                  ]}
                  footerNote={gateResult.detail}
                />
              ) : (
                <SpotlightCard className="p-7">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                    <h3 className="font-display text-lg font-bold text-white">
                      Live Settlement Receipt
                    </h3>
                    <StampBadge label="READY" tone="ink" />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#98A6A2]">
                    Choose any of the 4 scenarios on the left to watch Mohar evaluate agent
                    identity, enforce per-human quotas, or execute a real{" "}
                    <span className="font-mono text-emerald-300">$0.002 USDC</span> x402
                    settlement on Celo.
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Verified Tier</p>
                      <p className="mt-1 font-mono text-base font-bold text-emerald-300">
                        $0.002 USDC
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <p className="font-mono text-[10px] uppercase text-[#7F8F8A]">Unverified Surge</p>
                      <p className="mt-1 font-mono text-base font-bold text-rose-300">$0.050 USDC</p>
                    </div>
                  </div>
                </SpotlightCard>
              )}
            </AnimatePresence>
          </div>
        </section>
      </AnimatedContent>

      {/* ================================================================= */}
      {/* SECTION 2B: AUTONOMOUS POLICY GUARD & EMERGENCY KILL-SWITCH       */}
      {/* ================================================================= */}
      <AnimatedContent>
        <AutonomousPolicyGuard selectedDeal={selectedDeal} />
      </AnimatedContent>

      {/* ================================================================= */}
      {/* SECTION 3: PRIVACY ENCLAVE & SCOPED SMART TREASURY BENTO          */}
      {/* ================================================================= */}
      <AnimatedContent className="space-y-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A853]">
            Zero-Trust Execution Architecture
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Agents transact without seeing secrets or holding keys
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Zero-Secret Enclave (Agent Vault) */}
          <SpotlightCard
            spotlightColor="rgba(16, 185, 129, 0.18)"
            className="flex min-w-0 flex-col justify-between p-6 sm:p-7 lg:col-span-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Credential Isolation
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    Zero-Secret Proxy Checkout
                  </h3>
                </div>
                <div className="inline-flex rounded-full border border-white/[0.1] bg-black/40 p-1">
                  <button
                    type="button"
                    onClick={() => setVaultView("pre_fill")}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition ${
                      vaultView === "pre_fill"
                        ? "bg-white text-[#07090B]"
                        : "text-[#98A6A2] hover:text-white"
                    }`}
                  >
                    Orient
                  </button>
                  <button
                    type="button"
                    onClick={() => setVaultView("post_fill")}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition ${
                      vaultView === "post_fill"
                        ? "bg-emerald-400 text-[#07090B]"
                        : "text-[#98A6A2] hover:text-white"
                    }`}
                  >
                    Blackout
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#98A6A2]">
                Real passwords and card numbers are injected inside the proxy enclave using scoped
                mock tokens. The moment sensitive fields are filled, the agent&apos;s visual and DOM
                read surfaces lock down automatically.
              </p>

              {/* Animated Enclave Viewport */}
              <div className="relative mt-5 overflow-hidden rounded-xl border border-white/[0.1] bg-[#06080A] p-4 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5 text-[11px] text-[#7F8F8A]">
                  <span>Target: {initialVaultProof.loginSite}</span>
                  <span
                    className={
                      vaultView === "post_fill" ? "text-emerald-300" : "text-[#E8C67D]"
                    }
                  >
                    mode: {vaultView === "post_fill" ? "blackout" : "orient"}
                  </span>
                </div>

                {vaultView === "pre_fill" ? (
                  <div className="mt-3 space-y-2.5 text-[#CBD5D2]">
                    <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                      <span className="text-[#7F8F8A]">username</span>
                      <span>&lt;input name=&quot;acct&quot; /&gt;</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                      <span className="text-[#7F8F8A]">password</span>
                      <span>&lt;input type=&quot;password&quot; /&gt;</span>
                    </div>
                    <p className="pt-1 text-[11px] text-[#E8C67D]">
                      ✓ Pre-fill layout inspection active before any credentials touch the DOM.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/[0.07] px-3.5 py-3 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
                        Enclave Blackout Active
                      </p>
                      <p className="mt-1.5 text-xs text-white/80">
                        <DecryptedText
                          text="av_tok_REDACTED_SECRET_FIELD"
                          scrambled
                          className="tracking-wider text-emerald-200/80"
                        />
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#98A6A2]">
                      <span>page.snapshot()</span>
                      <span className="text-rose-300">
                        {initialVaultProof.snapshotBlockedReason}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4 font-mono text-[11px] text-[#7F8F8A]">
              <span>Wallet: {initialVaultProof.walletHandle}</span>
              <Link href="/store" className="text-emerald-300 hover:text-emerald-200">
                Inspect target checkout →
              </Link>
            </div>
          </SpotlightCard>

          {/* Right: Scoped Smart Treasury (Altana) */}
          <SpotlightCard
            spotlightColor="rgba(212, 168, 83, 0.18)"
            className="flex min-w-0 flex-col justify-between p-6 sm:p-7 lg:col-span-6"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4A853]">
                    Smart Treasury Guardrails
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    Scoped Session Keys &amp; 1-Tx Revoke
                  </h3>
                </div>
                <StampBadge label="NON-CUSTODIAL" tone="ochre" />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#98A6A2]">
                Treasury funds stay inside an owner-controlled smart wallet. Agents only receive
                contract-allowlisted session keys with hard daily USDC ceilings—revoked on-chain in
                a single transaction if anything looks off.
              </p>

              {/* Animated Spend Limit Meter */}
              <div className="mt-5 space-y-3 rounded-xl border border-white/[0.08] bg-[#06080A] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#98A6A2]">Daily Session Allowance</span>
                  <span className="font-mono font-semibold text-white">
                    $0.05 / ${initialAltanaProof.dailySpendCapUsd} USDC
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: "14%" }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#D4A853]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 font-mono text-[11px]">
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Over-Cap Test</p>
                    <p className="mt-0.5 text-rose-300">
                      {initialAltanaProof.negativePolicyTest?.errorCode || "spend_limit_exceeded"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Revoked Key Valid</p>
                    <p className="mt-0.5 text-emerald-300">
                      {String(initialAltanaProof.revokeDemo?.keyValidAfterRevoke ?? false)} (on-chain)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4 font-mono text-[11px] text-[#7F8F8A]">
              <span className="truncate">
                Wallet:{" "}
                {initialAltanaProof.smartWalletAddress
                  ? `${initialAltanaProof.smartWalletAddress.slice(0, 10)}…${initialAltanaProof.smartWalletAddress.slice(-6)}`
                  : "Active"}
              </span>
              {initialAltanaProof.inPolicyTxHash && (
                <a
                  href={`${explorerBase}/tx/${initialAltanaProof.inPolicyTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="whitespace-nowrap text-[#E8C67D] hover:text-white"
                >
                  Inspect session tx ↗
                </a>
              )}
            </div>
          </SpotlightCard>
        </div>
      </AnimatedContent>

      {/* ================================================================= */}
      {/* SECTION 4: INSTANT LOCAL-CURRENCY REBATE ENGINE (TEXTILE FX)      */}
      {/* ================================================================= */}
      <AnimatedContent>
        <SpotlightCard
          spotlightColor="rgba(16, 185, 129, 0.2)"
          className="p-6 sm:p-8"
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                  Cross-Border Settlement
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Instant local-currency rebates at 2 bps
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#98A6A2]">
                  Convert USD₮ rebates directly into regional Celo stablecoins with real-time
                  institutional FX liquidity instead of losing 4.5%–6.2% on legacy card wires.
                </p>
              </div>

              {/* Corridor Pill Tabs */}
              <div className="flex flex-wrap gap-2">
                {CORRIDORS.map((item) => {
                  const isSelected = corridor === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCorridor(item.id);
                        fetchLiveCorridorQuote(item.id, sellAmount);
                      }}
                      className={`relative rounded-full px-3.5 py-2 font-mono text-xs font-semibold transition ${
                        isSelected
                          ? "text-[#07090B]"
                          : "border border-white/[0.1] bg-white/[0.03] text-[#CBD5D2] hover:border-emerald-400/35 hover:text-white"
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="corridor-active-pill"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute inset-0 z-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                        />
                      )}
                      <span className="relative z-10">
                        {item.id} · {item.country}
                      </span>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchLiveCorridorQuote(corridor, sellAmount, true);
                }}
                className="flex flex-wrap items-center gap-3"
              >
                <div className="relative flex-1 min-w-[160px]">
                  <input
                    type="number"
                    min="0.50"
                    step="0.50"
                    value={sellAmount}
                    onChange={(e) => setSellAmount(e.target.value)}
                    aria-label="Sell amount in USDT"
                    className="w-full rounded-xl border border-white/[0.14] bg-[#06080A] py-3 pl-4 pr-16 font-mono text-sm font-semibold text-white outline-none transition focus:border-emerald-400/60"
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#7F8F8A]">
                    USD₮
                  </span>
                </div>
                <Magnet strength={0.18}>
                  <button
                    type="submit"
                    disabled={quoteLoading}
                    className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#07090B] transition hover:bg-emerald-300 disabled:opacity-50"
                  >
                    {quoteLoading ? "Quoting…" : "Refresh Quote"}
                  </button>
                </Magnet>
              </form>
            </div>

            {/* Right: Live Animated Quote Display */}
            <div className="min-w-0 lg:col-span-6">
              <div className="rounded-2xl border border-emerald-400/25 bg-[#060A0D]/90 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono uppercase tracking-wider text-[#7F8F8A]">
                    Estimated Settlement
                  </span>
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {quote.liveSource === "textile_v2_mainnet"
                      ? "Live · Textile FX v2"
                      : "Indicative Rate"}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                  <CountUp
                    value={parsedReceive}
                    decimals={quote.corridor === "IDRX" ? 2 : 4}
                    className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
                  />
                  <span className="font-display text-xl font-bold text-emerald-300">
                    {quote.corridor}
                  </span>
                </div>

                <p className="mt-2 font-mono text-[11px] text-[#98A6A2]">
                  1 USD₮ = <span className="text-white">{quote.effectiveRate} {quote.corridor}</span>{" "}
                  · Source:{" "}
                  <span className="text-emerald-300">
                    {quote.liveSource === "textile_v2_mainnet"
                      ? "api.textilecredit.com/v2 (Celo Mainnet)"
                      : "Fallback"}
                  </span>
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4 font-mono text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Protocol Fee</p>
                    <p className="mt-1 font-semibold text-white">
                      {quote.protocolFeeBps} bps (0.02%)
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Saved vs Legacy FX</p>
                    <p className="mt-1 font-semibold text-[#E8C67D]">
                      +<CountUp value={parsedSavings} decimals={2} suffix={` ${quote.corridor}`} />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </AnimatedContent>

      {/* ================================================================= */}
      {/* SECTION 5: RECENT VERIFIED ACTIVITY                               */}
      {/* ================================================================= */}
      <AnimatedContent>
        <SpotlightCard className="p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Recent Activity</h2>
              <p className="mt-0.5 text-xs text-[#7F8F8A]">
                Real-time stream of verified settlements and guardrail checks on Celo.
              </p>
            </div>
            <Link
              href="/proof"
              className="rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-1.5 font-mono text-xs font-medium text-emerald-300 transition hover:border-emerald-400/45 hover:bg-emerald-500/10"
            >
              View Full Ledger →
            </Link>
          </div>

          {receipts.length === 0 ? (
            <p className="mt-4 text-sm text-[#98A6A2]">
              Trigger any action above to record your first live settlement receipt.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {receipts.slice(0, 5).map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#F4F7F6]">{r.action}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#7F8F8A]">
                      {r.network} · HTTP {r.statusCode} · {r.actorLabel.slice(0, 14)}
                      {r.actorLabel.length > 14 ? "…" : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 font-mono text-xs">
                    <span className="font-semibold text-white">
                      {r.amountUsd} {r.asset}
                    </span>
                    {r.explorerUrl ? (
                      <a
                        href={r.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="whitespace-nowrap rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300 transition hover:border-emerald-400/50"
                      >
                        Explorer ↗
                      </a>
                    ) : (
                      <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#7F8F8A]">
                        Verified
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SpotlightCard>
      </AnimatedContent>

      {/* Clean minimal product footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs text-[#667571]">
        <MoharLogo size={26} />
        <div className="flex items-center gap-6">
          <Link href="/" className="transition hover:text-white">
            Overview
          </Link>
          <Link href="/store" className="transition hover:text-white">
            Storefront
          </Link>
          <Link href="/proof" className="transition hover:text-white">
            Activity Ledger
          </Link>
        </div>
      </footer>
    </main>
  );
}
