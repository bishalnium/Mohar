"use client";

import React, { useEffect, useState } from "react";

interface DecryptedTextProps {
  text: string;
  className?: string;
  speed?: number;
  triggerKey?: string | number;
  scrambled?: boolean;
}

const GLYPHS = "ABCDEF0123456789#$%&*+=-_~";

/**
 * React Bits DecryptedText — cryptographic scramble-to-resolve animation.
 * Can also stay continuously scrambled when `scrambled` is true (ideal for redacted vault views).
 */
export function DecryptedText({
  text,
  className = "",
  speed = 28,
  triggerKey,
  scrambled = false,
}: DecryptedTextProps) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (scrambled) {
      const iv = window.setInterval(() => {
        setDisplay(
          text
            .split("")
            .map((ch) =>
              ch === " " || ch === "•"
                ? ch
                : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
            )
            .join("")
        );
      }, 90);
      return () => window.clearInterval(iv);
    }

    let iteration = 0;
    const iv = window.setInterval(() => {
      iteration += 0.65;
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " ") return " ";
          if (idx < iteration) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");

      setDisplay(next);
      if (iteration >= text.length) {
        setDisplay(text);
        window.clearInterval(iv);
      }
    }, speed);

    return () => window.clearInterval(iv);
  }, [text, speed, triggerKey, scrambled]);

  return <span className={className}>{display}</span>;
}
