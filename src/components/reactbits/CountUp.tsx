"use client";

import React, { useEffect, useState } from "react";
import { animate } from "framer-motion";

interface CountUpProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * React Bits CountUp — smooth spring-eased numeric transitions for live quotes & metrics.
 */
export function CountUp({
  value,
  decimals = 2,
  prefix = "",
  suffix = "",
  className = "",
}: CountUpProps) {
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    const controls = animate(displayed, value, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayed(latest),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted = Number.isFinite(displayed)
    ? displayed.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : "0";

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
