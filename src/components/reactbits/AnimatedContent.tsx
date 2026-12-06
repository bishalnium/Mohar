"use client";

import React from "react";
import { motion } from "framer-motion";

interface AnimatedContentProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * React Bits AnimatedContent — viewport-triggered smooth upward entrance.
 * Uses `amount: "some"` so tall cards never get stuck invisible on mobile viewports.
 */
export function AnimatedContent({
  children,
  className = "",
  delay = 0,
  y = 22,
}: AnimatedContentProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
