"use client";

import React from "react";

interface StarBorderProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  color?: string;
}

/**
 * React Bits StarBorder — subtle illuminated orbital light sweep tracing container edges.
 */
export function StarBorder({
  children,
  className = "",
  innerClassName = "",
  color = "#34D399",
}: StarBorderProps) {
  return (
    <div className={`relative inline-flex overflow-hidden rounded-full p-[1.5px] ${className}`}>
      <div
        aria-hidden="true"
        className="rb-star-bottom pointer-events-none absolute -bottom-3 -right-[250%] z-0 h-1/2 w-[300%] rounded-full opacity-80"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 14%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="rb-star-top pointer-events-none absolute -top-3 -left-[250%] z-0 h-1/2 w-[300%] rounded-full opacity-80"
        style={{
          background: `radial-gradient(circle, #D4A853, transparent 14%)`,
        }}
      />
      <div
        className={`relative z-10 inline-flex w-full items-center justify-center rounded-full bg-[#0C1414] ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
