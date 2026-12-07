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

  const explorerBase =
    networkKey === "mainnet" ? "https://celoscan.io" : "https://celo-sepolia.blockscout.com";
  const parsedReceive = Number.parseFloat(quote.estimatedReceiveAmount) || 0;
  const parsedSavings = Number.parseFloat(quote.userSavingsAmount) || 0;
  const liveCorridorsCount = initialLevels.filter((l) => l.liveLiquidityAvailable).length;
  const displayVaultSite =
    !initialVaultProof.loginSite || initialVaultProof.loginSite === "news.ycombinator.com"
      ? "mohar.store"
      : initialVaultProof.loginSite;
  const liveIdentityLabel =
    receipts.find((r) => r.nullifierPrefix)?.nullifierPrefix || "Self ZK Proof Active";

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
              Verified Human Commerce · AI Guard + Biometric 2FA · {networkLabel}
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
                  Launch AI Shopping Agent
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
          </motion.div>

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

        {/* Right: Interactive 3D Physical Luxury Metal Card ("Mohar Pass") */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 space-y-3.5 lg:col-span-5"
        >
          <TiltedCard maxTilt={9}>
            {/* Chamfered Metallic Rim (ISO/IEC 7810 ID-1 Credit Card Ratio 1.586:1) */}
            <div className="mx-auto w-full max-w-[468px] rounded-[23px] bg-gradient-to-br from-white/35 via-[#D4A853]/35 to-emerald-400/25 p-[1.5px] shadow-[0_32px_90px_rgba(0,0,0,0.78),0_0_55px_rgba(16,185,129,0.14)]">
              <div className="relative aspect-[1.586/1] w-full overflow-hidden rounded-[21.5px] bg-[linear-gradient(135deg,#182228_0%,#0B1015_46%,#0C1714_100%)] p-5 sm:p-6">
                {/* Brushed titanium horizontal micro-grain */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-75"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(0deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 3px)",
                  }}
                />
                {/* Diagonal studio specular reflection */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,transparent_18%,rgba(255,255,255,0.085)_44%,rgba(212,168,83,0.10)_51%,transparent_72%)]"
                />
                {/* Subtle ambient metallic edge glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#D4A853]/18 blur-3xl"
                />
                {/* Precision etched banknote guilloché arcs on right side */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 200"
                  fill="none"
                  className="pointer-events-none absolute -right-8 top-0 h-full w-[70%] opacity-30"
                >
                  {[48, 66, 84, 102, 120, 138, 156].map((r, i) => (
                    <circle
                      key={r}
                      cx="245"
                      cy="108"
                      r={r}
                      stroke={i % 2 === 0 ? "#34D399" : "#D4A853"}
                      strokeWidth="0.7"
                      strokeOpacity={0.55 - i * 0.05}
                    />
                  ))}
                </svg>

                {/* True Physical Card Internal Grid */}
                <div className="relative z-10 flex h-full flex-col justify-between">
                  {/* Top Row: Brand Mark + Contactless NFC & Status */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <MoharLogo size={24} />
                      <span className="hidden rounded border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#CBD5D2] sm:inline-block">
                        METAL
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {/* Contactless NFC Icon */}
                      <svg
                        aria-hidden="true"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="text-white/65"
                      >
                        <path
                          d="M8.5 8.5a5 5 0 0 1 0 7"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M11.8 6a8.5 8.5 0 0 1 0 12"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M15.2 3.5a12 12 0 0 1 0 17"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                        ACTIVE
                      </span>
                    </div>
                  </div>

                  {/* Upper-Mid Row: Authentic Brushed Champagne-Gold 6-Pad EMV Smart Chip */}
                  <div className="flex items-center justify-between">
                    <div className="relative h-[34px] w-[46px] overflow-hidden rounded-[7px] border border-[#F3D792]/75 bg-[linear-gradient(135deg,#F3D899_0%,#C9993E_48%,#8E6822_100%)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),0_2px_8px_rgba(0,0,0,0.45)]">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 46 34"
                        fill="none"
                        className="h-full w-full"
                      >
                        <rect
                          x="15"
                          y="8"
                          width="16"
                          height="18"
                          rx="3"
                          stroke="#5A3F11"
                          strokeWidth="1.1"
                          strokeOpacity="0.72"
                        />
                        <line x1="0" y1="12" x2="15" y2="12" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                        <line x1="0" y1="22" x2="15" y2="22" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                        <line x1="31" y1="12" x2="46" y2="12" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                        <line x1="31" y1="22" x2="46" y2="22" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                        <line x1="23" y1="0" x2="23" y2="8" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                        <line x1="23" y1="26" x2="23" y2="34" stroke="#5A3F11" strokeWidth="1" strokeOpacity="0.65" />
                      </svg>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300/85">
                      {initialVaultProof.redactionMode === "blackout"
                        ? "ZERO-SECRET VAULT"
                        : "VAULT PROTECTED"}
                    </span>
                  </div>

                  {/* Center Embossed 4-Group Card Number */}
                  <div>
                    <p
                      className="font-mono text-[17px] font-semibold tracking-[0.18em] text-[#EEF4F2] sm:text-[21px]"
                      style={{
                        textShadow:
                          "0 1.5px 2px rgba(0,0,0,0.88), 0 -0.5px 0 rgba(255,255,255,0.3)",
                      }}
                    >
                      <DecryptedText
                        text={
                          liveIdentityLabel.includes("1601")
                            ? "4222  0289  1601  9680"
                            : `4222  0289  ${liveIdentityLabel.slice(0, 4)}  ${liveIdentityLabel.slice(-4)}`
                        }
                        speed={28}
                      />
                    </p>
                  </div>

                  {/* Bottom Classic Cardholder Strip + Interlocking Network Rings */}
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-[#8A9994]">
                        CARDHOLDER · SELF ZK
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs font-semibold uppercase tracking-[0.1em] text-white sm:text-[13px]">
                        VERIFIED HUMAN #289
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-[#8A9994]">
                        DAILY CAP
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#F0CF89] sm:text-[13px]">
                        ${initialAltanaProof.dailySpendCapUsd}
                      </p>
                    </div>

                    {/* Iconic Interlocking Dual-Ring Network Emblem */}
                    <div className="flex flex-col items-end">
                      <div className="flex items-center">
                        <span className="h-6 w-6 rounded-full bg-emerald-400/85 mix-blend-screen shadow-[0_0_12px_rgba(52,211,153,0.45)]" />
                        <span className="-ml-2.5 h-6 w-6 rounded-full bg-[#D4A853]/85 mix-blend-screen shadow-[0_0_12px_rgba(212,168,83,0.45)]" />
                      </div>
                      <span className="mt-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.2em] text-[#98A6A2]">
                        CELO
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TiltedCard>

          {/* Sleek Floating Live Telemetry Strip Beneath the Physical Card */}
          <div className="mx-auto flex w-full max-w-[468px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.1] bg-[#0B1115]/85 px-4 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[#8A9994]">{sellAmount} USD₮ →</span>
              <span className="font-bold text-white">
                <CountUp value={parsedReceive} decimals={2} suffix={` ${quote.corridor}`} />
              </span>
            </div>
            <Link
              href="/proof"
              className="font-mono text-[11px] font-semibold text-emerald-300 transition hover:text-emerald-200"
            >
              {receipts.length} receipts · Audit trail →
            </Link>
          </div>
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
                  01 · Bot Protection
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "bot_403" ? "Checking…" : "Verify Bot Rejection"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">Blocks unsigned automated bots</span>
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
                  {gateLoading === "verified_free" ? "Verifying…" : "Unlock Member Access"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">3 free checks per unique human</span>
              </button>

              <button
                type="button"
                onClick={() => runGateScenario("sibling_429")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-[#D4A853]/30 bg-[#D4A853]/[0.08] p-4 text-left transition hover:border-[#D4A853]/60 hover:bg-[#D4A853]/[0.14] disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-[#E8C67D]">
                  03 · Anti-Sybil Cap
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "sibling_429" ? "Enforcing…" : "Verify 1-Per-Human Limit"}
                </span>
                <span className="mt-1 text-xs text-[#98A6A2]">Stops duplicate agent claims</span>
              </button>

              <button
                type="button"
                onClick={() => runGateScenario("live_x402_paid")}
                disabled={gateLoading !== null}
                className="group flex flex-col items-start rounded-xl border border-teal-300/35 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 p-4 text-left shadow-[0_0_24px_rgba(16,185,129,0.12)] transition hover:border-emerald-300/70 hover:from-emerald-500/30 disabled:opacity-50"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-emerald-200">
                  04 · Instant Settlement
                </span>
                <span className="mt-1 text-sm font-semibold text-white">
                  {gateLoading === "live_x402_paid" ? "Settling on Celo…" : "Settle $0.002 USDC"}
                </span>
                <span className="mt-1 text-xs text-emerald-100/75">
                  Gasless on-chain transfer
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
                  <span>Storefront: {displayVaultSite}</span>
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
                      <span className="text-[#7F8F8A]">Member Account</span>
                      <span>Tokenized handle</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                      <span className="text-[#7F8F8A]">Payment Credential</span>
                      <span>Vault-sealed field</span>
                    </div>
                    <p className="pt-1 text-[11px] text-[#E8C67D]">
                      ✓ Safe page layout verified before credentials are injected.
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
                      <span>Screen &amp; DOM Read Access</span>
                      <span className="text-rose-300">
                        Blocked Automatically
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
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Over-Cap Guard</p>
                    <p className="mt-0.5 text-rose-300">Auto-Blocked On-Chain</p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <p className="text-[10px] uppercase text-[#7F8F8A]">Emergency Revoke</p>
                    <p className="mt-0.5 text-emerald-300">1-Transaction Kill-Switch</p>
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
                    <p className="truncate font-medium text-[#F4F7F6]">
                      {r.action.replace(/news\.ycombinator\.com/gi, "mohar.store")}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#7F8F8A]">
                      {r.network === "mainnet" ? "Celo Mainnet" : "Celo"} ·{" "}
                      {r.statusCode >= 200 && r.statusCode < 300 ? "Verified" : "Blocked"} ·{" "}
                      {r.actorLabel.slice(0, 14)}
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
