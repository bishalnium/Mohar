import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../theme";

export interface CaptionCue {
  text: string;
  startFrame: number;
  endFrame: number;
}

export const EditorialStage: React.FC<{
  glowColor?: string;
  glowPosition?: string;
  children: React.ReactNode;
}> = ({
  glowColor = "rgba(16, 185, 129, 0.18)",
  glowPosition = "50% 38%",
  children,
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONTS.display,
        color: COLORS.white,
        overflow: "hidden",
      }}
    >
      {/* Subtle Act-Matched Radial Color Glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 68% 58% at ${glowPosition}, ${glowColor}, transparent 72%)`,
        }}
      />
      {/* Ultra-Subtle Editorial Blueprint Dot Grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
          opacity: 0.42,
        }}
      />

      {/* Minimalist Top-Right Brand Watermark ONLY (Zero Website Chrome) */}
      <div
        style={{
          position: "absolute",
          top: 32,
          right: 44,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: 0.74,
          zIndex: 30,
        }}
      >
        <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
          <rect
            x="2"
            y="2"
            width="28"
            height="28"
            rx="8"
            fill="rgba(16,185,129,0.14)"
            stroke="#34D399"
            strokeWidth="2"
          />
          <path
            d="M16 7L24 16L16 25L8 16L16 7Z"
            stroke="#34D399"
            strokeWidth="2.2"
          />
          <circle cx="16" cy="16" r="3.2" fill="#D4A853" />
        </svg>
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: COLORS.white,
          }}
        >
          MOHAR
        </span>
      </div>

      {children}
    </AbsoluteFill>
  );
};

/**
 * Giant centered rectangular title banner framed by thick crisp white left/right vertical bars:
 *   |  THE PROBLEM  |
 * With an optional crisp subtitle bar directly underneath.
 */
export const SectionBanner: React.FC<{
  title: string;
  subtitle?: string;
  accentColor?: string;
  compact?: boolean;
  delay?: number;
}> = ({
  title,
  subtitle,
  accentColor = COLORS.mint,
  compact = false,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 18, stiffness: 160, mass: 0.8 },
  });

  const opacity = interpolate(frame - delay, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const translateY = interpolate(enter, [0, 1], [18, 0]);
  const scaleX = interpolate(enter, [0, 1], [0.94, 1]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        transform: `translateY(${translateY}px) scale(${scaleX})`,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: compact ? "14px 42px" : "20px 58px",
          background: "rgba(255, 255, 255, 0.04)",
          borderLeft: "6px solid #FFFFFF",
          borderRight: "6px solid #FFFFFF",
          borderTop: "1px solid rgba(255, 255, 255, 0.14)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.14)",
          boxShadow: "0 18px 50px rgba(0, 0, 0, 0.45)",
        }}
      >
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: compact ? 44 : 62,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: COLORS.white,
            lineHeight: 1.05,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
      </div>

      {subtitle && (
        <div
          style={{
            marginTop: compact ? 12 : 16,
            padding: "7px 24px",
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.05)",
            border: `1px solid ${accentColor}55`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: compact ? 16 : 18,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: accentColor,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            {subtitle}
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Centered bottom caption pill (zIndex: 40, zero text wrapping/overlap).
 */
export const CaptionPill: React.FC<{ cues: CaptionCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const active = cues.find((c) => frame >= c.startFrame && frame <= c.endFrame + 4);
  if (!active) return null;

  const fadeIn = interpolate(frame, [active.startFrame, active.startFrame + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [active.endFrame - 4, active.endFrame + 4], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 32,
        display: "flex",
        justifyContent: "center",
        zIndex: 40,
        pointerEvents: "none",
        opacity: Math.min(fadeIn, fadeOut),
      }}
    >
      <div
        style={{
          maxWidth: 1460,
          padding: "13px 32px",
          borderRadius: 999,
          backgroundColor: "rgba(7, 10, 16, 0.90)",
          border: "1px solid rgba(255, 255, 255, 0.16)",
          boxShadow: "0 14px 40px rgba(0, 0, 0, 0.65)",
        }}
      >
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 25,
            fontWeight: 600,
            color: COLORS.white,
            letterSpacing: "0.01em",
            whiteSpace: "nowrap",
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};
