"use client";

import React from "react";
import { motion } from "framer-motion";
import { StampBadge } from "./StampBadge";
import { DecryptedText } from "./reactbits";

interface ReceiptRow {
  label: string;
  value: string;
  mono?: boolean;
  href?: string;
}

interface ReceiptSlipProps {
  title: string;
  stampLabel: string;
  stampTone?: "red" | "green" | "ochre" | "ink";
  rows: ReceiptRow[];
  footerNote?: string;
}

/**
 * Animated dark-glass fintech settlement card with cryptographic reveal on hashes.
 */
export function ReceiptSlip({
  title,
  stampLabel,
  stampTone = "green",
  rows,
  footerNote,
}: ReceiptSlipProps) {
  return (
    <motion.div
      key={`${title}-${stampLabel}`}
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B1014]/95 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <h3 className="font-display text-base font-bold text-[#F4F7F6]">{title}</h3>
        <StampBadge label={stampLabel} tone={stampTone} />
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4">
            <dt className="shrink-0 text-xs font-medium text-[#7F8F8A]">{row.label}</dt>
            <dd
              className={`min-w-0 break-all text-right text-xs font-medium text-[#E8EEEC] ${
                row.mono ? "font-mono" : ""
              }`}
            >
              {row.href ? (
                <a
                  href={row.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-emerald-300 underline decoration-emerald-400/40 underline-offset-4 transition hover:text-emerald-200"
                >
                  <DecryptedText text={row.value} speed={22} />
                  <span>↗</span>
                </a>
              ) : row.mono && row.value.startsWith("0x") ? (
                <DecryptedText text={row.value} speed={20} />
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      {footerNote && (
        <p className="mt-4 border-t border-white/[0.07] pt-3 text-xs leading-relaxed text-[#7F8F8A]">
          {footerNote}
        </p>
      )}
    </motion.div>
  );
}
