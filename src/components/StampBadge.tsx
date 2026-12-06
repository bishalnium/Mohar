"use client";

import React from "react";
import { motion } from "framer-motion";

interface StampBadgeProps {
  label: string;
  tone?: "red" | "green" | "ochre" | "ink";
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StampBadgeProps["tone"]>, string> = {
  red: "border-rose-500/40 bg-rose-500/12 text-rose-300 shadow-[0_0_18px_rgba(244,63,94,0.18)]",
  green: "border-emerald-400/40 bg-emerald-500/12 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.2)]",
  ochre: "border-[#D4A853]/45 bg-[#D4A853]/12 text-[#E8C67D] shadow-[0_0_18px_rgba(212,168,83,0.18)]",
  ink: "border-white/15 bg-white/[0.05] text-[#CBD5D2]",
};

const DOT_CLASSES: Record<NonNullable<StampBadgeProps["tone"]>, string> = {
  red: "bg-rose-400",
  green: "bg-emerald-400",
  ochre: "bg-[#D4A853]",
  ink: "bg-white/60",
};

/**
 * Sleek luminous status pill with smooth Framer Motion spring reveal.
 */
export function StampBadge({ label, tone = "green", className = "" }: StampBadgeProps) {
  return (
    <motion.span
      key={label}
      initial={{ scale: 0.92, opacity: 0.75 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 460, damping: 28 }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold tracking-wider uppercase select-none ${TONE_CLASSES[tone]} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`} />
      {label}
    </motion.span>
  );
}
