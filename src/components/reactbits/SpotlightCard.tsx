"use client";

import React, { useRef, useState } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  allowOverflow?: boolean;
  onClick?: () => void;
}

/**
 * React Bits SpotlightCard — interactive cursor-following radial glow across card surface.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(16, 185, 129, 0.17)",
  allowOverflow = false,
  onClick,
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  return (
    <div
      ref={divRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={`relative ${allowOverflow ? "overflow-visible" : "overflow-hidden"} rounded-2xl border border-white/[0.085] bg-[#0D1216]/85 backdrop-blur-xl transition-colors duration-300 hover:border-emerald-400/30 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px overflow-hidden rounded-2xl transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
