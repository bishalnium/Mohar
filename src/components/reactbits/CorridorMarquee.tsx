"use client";

import React from "react";

const ITEMS = [
  { label: "wBRL · Brazil", detail: "2 bps FX", accent: "emerald" },
  { label: "wARS · Argentina", detail: "2 bps FX", accent: "emerald" },
  { label: "IDRX · Indonesia", detail: "2 bps FX", accent: "emerald" },
  { label: "cNGN · Nigeria", detail: "2 bps FX", accent: "emerald" },
  { label: "Self ZK Identity", detail: "1-Per-Human Guard", accent: "gold" },
  { label: "Agent Vault Enclave", detail: "Blackout Redaction", accent: "emerald" },
  { label: "Altana Smart Wallet", detail: "1-Tx Emergency Revoke", accent: "gold" },
  { label: "Gasless x402 USDC", detail: "$0.002 Verified Tier", accent: "emerald" },
] as const;

/**
 * Smooth continuous horizontal ticker ribbon showcasing live Celo corridors & protocol guarantees.
 */
export function CorridorMarquee() {
  const repeated = [...ITEMS, ...ITEMS];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0A1314]/75 py-3 backdrop-blur-md">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#07090B] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#07090B] to-transparent"
      />

      <div className="rb-marquee-track flex w-max items-center gap-4 hover:[animation-play-state:paused]">
        {repeated.map((item, idx) => (
          <div
            key={`${item.label}-${idx}`}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-1.5 font-mono text-xs"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                item.accent === "gold" ? "bg-[#D4A853]" : "bg-emerald-400"
              }`}
            />
            <span className="font-semibold text-white">{item.label}</span>
            <span className="text-[#7F8F8A]">·</span>
            <span className={item.accent === "gold" ? "text-[#E8C67D]" : "text-emerald-300"}>
              {item.detail}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
