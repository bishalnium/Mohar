"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface RotatingTextProps {
  texts: string[];
  intervalMs?: number;
  className?: string;
}

/**
 * React Bits RotatingText — smooth animated cycling text slot with vertical spring + subtle blur.
 */
export function RotatingText({
  texts,
  intervalMs = 2600,
  className = "",
}: RotatingTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (texts.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [texts.length, intervalMs]);

  return (
    <span className="relative inline-flex min-h-[1.15em] items-baseline overflow-hidden align-bottom">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={texts[index]}
          initial={{ y: "65%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-65%", opacity: 0, filter: "blur(6px)" }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className={`inline-block ${className}`}
        >
          {texts[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
