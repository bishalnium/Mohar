"use client";

import React from "react";
import { motion } from "framer-motion";

/**
 * Personalized Mohar project-specific floating watermarks moving gently in the background:
 * 1. ZK Human Verification Shield (Self Agent ID)
 * 2. Zero-Secret Vault Enclave Lock (Agent Vault)
 * 3. Global Stablecoin FX Exchange Orbit (Textile FX: ₹, R$, $, ₦)
 * 4. Scoped Smart Treasury Key (Altana)
 */
export function FloatingWatermarks() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Top-Right: ZK Human Identity Verification Shield */}
      <motion.svg
        width="440"
        height="440"
        viewBox="0 0 320 320"
        fill="none"
        className="absolute -right-12 top-14 text-emerald-300/[0.11]"
        animate={{ y: [0, 22, 0], x: [0, -14, 0], rotate: [-2, 3, -2] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          d="M160 26L266 70V152C266 220 220 272 160 296C100 272 54 220 54 152V70L160 26Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M160 54L240 88V150C240 203 205 245 160 266C115 245 80 203 80 150V88L160 54Z"
          stroke="rgba(212,168,83,0.14)"
          strokeWidth="1.2"
          strokeDasharray="5 7"
        />
        {/* Biometric fingerprint arcs inside shield */}
        <path
          d="M126 146C126 127 141 112 160 112C179 112 194 127 194 146C194 176 184 196 168 212"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M142 148C142 138 150 130 160 130C170 130 178 138 178 148C178 168 171 184 156 198"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M158 148C158 164 154 176 144 188"
          stroke="rgba(212,168,83,0.2)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M114 166C116 186 126 202 140 214"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* 2. Bottom-Left: Zero-Secret Credential Vault Lock & Enclave */}
      <motion.svg
        width="400"
        height="400"
        viewBox="0 0 320 320"
        fill="none"
        className="absolute -bottom-16 -left-10 text-emerald-400/[0.10]"
        animate={{ y: [0, -24, 0], x: [0, 18, 0], rotate: [2, -3, 2] }}
        transition={{ duration: 21, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Outer vault shackle */}
        <path
          d="M112 136V102C112 75.5 133.5 54 160 54C186.5 54 208 75.5 208 102V136"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Vault enclave body */}
        <rect
          x="74"
          y="136"
          width="172"
          height="130"
          rx="26"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        {/* Inner redacted card lines */}
        <rect
          x="98"
          y="162"
          width="124"
          height="78"
          rx="14"
          stroke="rgba(212,168,83,0.16)"
          strokeWidth="1.3"
          strokeDasharray="6 6"
        />
        <circle cx="160" cy="196" r="14" stroke="currentColor" strokeWidth="1.8" />
        <path d="M160 210V226" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </motion.svg>

      {/* 3. Mid-Right: Global Currency FX Exchange Orbit (USD₮ -> wBRL / wARS / IDRX / cNGN) */}
      <motion.svg
        width="360"
        height="360"
        viewBox="0 0 300 300"
        fill="none"
        className="absolute right-[6%] top-[54%] hidden text-teal-300/[0.11] lg:block"
        animate={{ y: [0, -20, 0], rotate: 360 }}
        transition={{
          y: { duration: 15, repeat: Infinity, ease: "easeInOut" },
          rotate: { duration: 95, repeat: Infinity, ease: "linear" },
        }}
      >
        <circle cx="150" cy="150" r="118" stroke="currentColor" strokeWidth="1.4" strokeDasharray="10 10" />
        <path
          d="M150 56C202 56 244 98 244 150"
          stroke="rgba(212,168,83,0.22)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M234 140L244 152L254 140"
          stroke="rgba(212,168,83,0.22)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M150 244C98 244 56 202 56 150"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M46 160L56 148L66 160"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="150"
          y="162"
          textAnchor="middle"
          fill="currentColor"
          fontSize="44"
          fontFamily="monospace"
          fontWeight="700"
        >
          $⇄₹
        </text>
      </motion.svg>

      {/* 4. Mid-Left: Scoped Smart Treasury Session Key */}
      <motion.svg
        width="300"
        height="300"
        viewBox="0 0 260 260"
        fill="none"
        className="absolute left-[4%] top-[36%] hidden text-[#D4A853]/[0.10] xl:block"
        animate={{ y: [0, 26, 0], rotate: [-4, 5, -4] }}
        transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle cx="94" cy="130" r="42" stroke="currentColor" strokeWidth="2" />
        <circle cx="94" cy="130" r="16" stroke="rgba(52,211,153,0.18)" strokeWidth="1.6" />
        <path
          d="M136 130H228M188 130V154M212 130V148"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </motion.svg>
    </div>
  );
}
