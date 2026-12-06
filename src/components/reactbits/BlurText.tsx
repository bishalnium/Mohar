"use client";

import React from "react";
import { motion } from "framer-motion";

interface BlurTextProps {
  text: string;
  className?: string;
  delay?: number;
  highlightWord?: string;
  highlightClassName?: string;
}

/**
 * React Bits BlurText — staggered word-by-word blur-to-sharp entrance animation.
 */
export function BlurText({
  text,
  className = "",
  delay = 0.055,
  highlightWord,
  highlightClassName = "bg-gradient-to-r from-emerald-300 via-teal-200 to-[#D4A853] bg-clip-text text-transparent",
}: BlurTextProps) {
  const words = text.split(" ");

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] gap-y-1 ${className}`}>
      {words.map((word, index) => {
        const clean = word.replace(/[.,!?]/g, "");
        const isHighlighted =
          highlightWord && clean.toLowerCase() === highlightWord.toLowerCase();

        return (
          <motion.span
            key={`${word}-${index}`}
            initial={{ filter: "blur(10px)", opacity: 0, y: 18 }}
            animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: index * delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={isHighlighted ? highlightClassName : undefined}
          >
            {word}
          </motion.span>
        );
      })}
    </span>
  );
}
