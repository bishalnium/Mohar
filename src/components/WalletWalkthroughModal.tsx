"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

interface WalletWalkthroughModalProps {
  open: boolean;
  walletAddress: string;
  walletNumber: number;
  onComplete: () => void;
}

const STEPS = [
  {
    badge: "01 · Verified Pass & Live FX",
    title: "Your Human-Verified Commerce Pass",
    description:
      "Every connected wallet displays its privacy-preserving ZK identity status, Agent Vault blackout state, scoped daily treasury limit ($5/day), and live 2 bps local-currency FX quote right on Overview.",
    image: "/walkthrough/zoom-pass.png",
    caption: "Zoomed Focus: Mohar Verified Pass · Blackout Enclave · $5/day Cap · Live wBRL Rate",
    highlights: [
      "1-per-human ZK sybil protection",
      "Real-time 2 bps institutional FX quotes",
      "Direct link to full on-chain audit trail",
    ],
  },
  {
    badge: "02 · Access Gate & Emergency Kill-Switch",
    title: "Live x402 Micro-Checkout & Security Guard",
    description:
      "Test all 4 access tiers on Overview (403 Bot refusal, Free daily human audit, 429 Sybil block, and real $0.002 USDC gasless x402 checkout) plus the 5-stage Anti-Phishing Policy Engine & HTTP 423 Emergency Kill-Switch.",
    image: "/walkthrough/zoom-hero.png",
    caption: "Zoomed Focus: Hero Controls · Live Deal Savings Metrics · 1-Click Flow Simulation",
    highlights: [
      "Up to 67% verified member deal savings",
      "Instant HTTP 423 owner circuit breaker",
      "HMAC-SHA256 signed policy verdicts",
    ],
  },
  {
    badge: "03 · Secretless Member Storefront",
    title: "Smart Country/City Autocomplete & Protected Checkout",
    description:
      "Open Storefront to test secretless member checkout. Type any country code (IN → India) and city prefix (Kol → Kolkata) for instant keyless suggestions—Complete Checkout lights up emerald green once ready.",
    image: "/walkthrough/zoom-store.png",
    caption: "Zoomed Focus: Checkout Form · IN → India · Kolkata · Emerald Ready ✓ Button",
    highlights: [
      "Zero-API-key Country & City autocomplete",
      "Agent Vault blackout hides raw credentials",
      "Instant local-currency rebate queued on order",
    ],
  },
  {
    badge: "04 · Persistent Translucent Navigation",
    title: "Seamless Switching & On-Chain Activity Ledger",
    description:
      "The fixed translucent top bar stays locked in place across Overview, Storefront, and Activity—with your connected Celo wallet balance, one-click network switching, and every on-chain receipt linked to Blockscout.",
    image: "/walkthrough/zoom-nav.png",
    caption: "Zoomed Focus: Fixed Translucent Navbar · Celo Wallet · Live Corridor Ticker",
    highlights: [
      "Zero-shift persistent top navigation",
      "Instant Celo Sepolia / Mainnet wallet support",
      "Replay this walkthrough anytime from your wallet menu",
    ],
  },
];

export function WalletWalkthroughModal({
  open,
  walletAddress,
  walletNumber,
  onComplete,
}: WalletWalkthroughModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onComplete();
      if (e.key === "ArrowRight") setStepIndex((i) => Math.min(STEPS.length - 1, i + 1));
      if (e.key === "ArrowLeft") setStepIndex((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onComplete]);

  const step = STEPS[stepIndex];
  const shortAddr = walletAddress
    ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
    : "";

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Mohar First-Time Wallet Walkthrough"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative flex max-h-[84vh] w-[94vw] max-w-5xl flex-col overflow-hidden rounded-3xl border border-emerald-400/35 bg-[#08110F]/96 shadow-[0_32px_100px_rgba(0,0,0,0.88)]"
          >
            {/* Top accent hairline */}
            <div className="h-1 w-full shrink-0 bg-gradient-to-r from-emerald-400 via-teal-300 to-[#D4A853]" />

            {/* Compact Header */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5 sm:px-7">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  New Wallet Detected · {shortAddr}
                </span>
                <span className="hidden rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-[#98A6A2] sm:inline-block">
                  Unique Wallet #{walletNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={onComplete}
                className="rounded-full border border-white/[0.08] px-3.5 py-1 font-mono text-xs text-[#A7B8B2] transition hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
              >
                Skip Tour ×
              </button>
            </div>

            {/* Wide 2-Column Landscape Body */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={stepIndex}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.22 }}
                  className="grid items-center gap-6 lg:grid-cols-12"
                >
                  {/* Left: Large Tightly-Zoomed Feature Screenshot */}
                  <div className="overflow-hidden rounded-2xl border border-emerald-400/35 bg-[#050908] shadow-[0_0_36px_rgba(16,185,129,0.16)] lg:col-span-7">
                    <div className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#060B09]">
                      <img
                        src={step.image}
                        alt={step.title}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="border-t border-white/[0.08] bg-black/65 px-4 py-2 font-mono text-[11px] text-emerald-200/90">
                      {step.caption}
                    </div>
                  </div>

                  {/* Right: Clear Feature Breakdown */}
                  <div className="flex flex-col justify-center space-y-4 lg:col-span-5">
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#D4A853]">
                        {step.badge}
                      </p>
                      <h2 className="mt-1.5 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                        {step.title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-[#A7B8B2]">
                        {step.description}
                      </p>
                    </div>

                    <ul className="space-y-2 border-t border-white/[0.08] pt-4">
                      {step.highlights.map((h) => (
                        <li
                          key={h}
                          className="flex items-center gap-2.5 text-xs font-medium text-emerald-200"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 font-mono text-[10px] text-emerald-300">
                            ✓
                          </span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/[0.08] bg-black/35 px-5 py-3.5 sm:px-7">
              <div className="flex items-center gap-2">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.badge}
                    type="button"
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => setStepIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === stepIndex
                        ? "w-8 bg-emerald-400"
                        : "w-2 bg-white/20 hover:bg-white/40"
                    }`}
                  />
                ))}
                <span className="ml-2 font-mono text-[11px] text-[#7F8F8A]">
                  {stepIndex + 1} / {STEPS.length}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                    className="rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30"
                  >
                    ← Back
                  </button>
                )}

                {stepIndex < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                    className="rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-2 text-xs font-bold text-[#05120D] shadow-[0_0_20px_rgba(16,185,129,0.35)] transition hover:brightness-110"
                  >
                    Next Feature →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onComplete}
                    className="rounded-full bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-300 px-5 py-2 text-xs font-bold text-[#05120D] shadow-[0_0_24px_rgba(16,185,129,0.45)] transition hover:brightness-110"
                  >
                    Start Exploring ✓
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
