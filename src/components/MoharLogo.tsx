import React from "react";

interface MoharLogoProps {
  size?: number;
  showWordmark?: boolean;
}

/**
 * Architectural geometric seal mark in obsidian, emerald mint & brushed gold.
 */
export function MoharLogo({ size = 34, showWordmark = true }: MoharLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="10"
          fill="#0D1417"
          stroke="url(#moharRing)"
          strokeWidth="1.5"
        />
        <path
          d="M18 7.5L26.5 18L18 28.5L9.5 18L18 7.5Z"
          stroke="#10B981"
          strokeWidth="1.75"
          fill="rgba(16,185,129,0.12)"
        />
        <circle cx="18" cy="18" r="3.4" fill="#D4A853" />
        <defs>
          <linearGradient id="moharRing" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34D399" stopOpacity="0.85" />
            <stop offset="0.55" stopColor="#D4A853" stopOpacity="0.55" />
            <stop offset="1" stopColor="#10B981" stopOpacity="0.25" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span className="inline-flex items-baseline gap-1.5">
          <span className="font-display text-lg font-extrabold tracking-tight text-[#F4F7F6]">
            Mohar
          </span>
          <span className="font-deva text-xs font-semibold text-[#D4A853]/90">मुहर</span>
        </span>
      )}
    </span>
  );
}
