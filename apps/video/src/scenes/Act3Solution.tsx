import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CaptionPill,
  EditorialStage,
  SectionBanner,
  type CaptionCue,
} from "../components/MotionPrimitives";
import { COLORS, FONTS } from "../theme";

const OLD_NODES = [
  "Bot Farms & Promo Abuse",
  "Raw Cards Inside LLM",
  "5% Legacy FX Skim",
];
const NEW_NODES = [
  "Self 1-Per-Human ZK Seal",
  "Agent Vault + Biometric 2FA",
  "2 bps Textile FX Rebates",
];

export const Act3Solution: React.FC<{ cues: CaptionCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const brandSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 16, stiffness: 150 },
  });
  const platformSpring = spring({
    frame: Math.max(0, frame - 28),
    fps,
    config: { damping: 16, stiffness: 145 },
  });
  const oldRowSpring = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  const newRowSpring = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  return (
    <EditorialStage
      glowColor="rgba(16, 185, 129, 0.24)"
      glowPosition="50% 35%"
    >
      <div
        style={{
          position: "absolute",
          inset: "52px 96px 124px 96px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <SectionBanner
          title="THE SOLUTION"
          accentColor={COLORS.mint}
          compact
        />

        {/* Giant Kinetic Brand Reveal + Unified Web & Mobile Platform Pills */}
        <div
          style={{
            marginTop: 28,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: brandSpring,
            transform: `scale(${interpolate(brandSpring, [0, 1], [0.92, 1])})`,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: 92,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                background:
                  "linear-gradient(90deg, #FFFFFF 0%, #34D399 58%, #F0CF89 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                lineHeight: 1.0,
              }}
            >
              MOHAR
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 32,
                fontWeight: 700,
                color: COLORS.goldBright,
              }}
            >
              OFFICIAL CRYPTOGRAPHIC SEAL
            </span>
          </div>

          <p
            style={{
              margin: "14px 0 0 0",
              fontSize: 28,
              fontWeight: 600,
              color: COLORS.textSecondary,
              textAlign: "center",
              maxWidth: 1380,
            }}
          >
            Built for NeuralNest Developer Desk on Celo Mainnet (42220) — unified Web &amp; 120 FPS Android Guardian.
          </p>

          {/* Dual-Platform Pills (Web + Native Mobile Equally!) */}
          <div
            style={{
              marginTop: 22,
              display: "flex",
              gap: 18,
              opacity: platformSpring,
            }}
          >
            <span
              style={{
                padding: "9px 22px",
                borderRadius: 999,
                background: "rgba(52, 211, 153, 0.14)",
                border: `1.5px solid ${COLORS.mint}88`,
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 700,
                color: COLORS.mint,
              }}
            >
              WEB PLATFORM · Next.js 16 (/ · /store · /proof)
            </span>
            <span
              style={{
                padding: "9px 22px",
                borderRadius: 999,
                background: "rgba(212, 168, 83, 0.14)",
                border: `1.5px solid ${COLORS.gold}88`,
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 700,
                color: COLORS.goldBright,
              }}
            >
              MOBILE APP · Native 120 FPS Kotlin Compose Android
            </span>
          </div>
        </div>

        {/* Stacked OLD WAY vs MOHAR ──▶ Comparison Rows */}
        <div
          style={{
            marginTop: 40,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {/* BROKEN COMMERCE Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "22px 30px",
              borderRadius: 20,
              background: "rgba(244, 63, 94, 0.08)",
              border: "1.5px solid rgba(244, 63, 94, 0.35)",
              opacity: oldRowSpring * 0.88,
              transform: `translateX(${interpolate(oldRowSpring, [0, 1], [-30, 0])}px)`,
            }}
          >
            <div
              style={{
                width: 220,
                flexShrink: 0,
                fontFamily: FONTS.mono,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.crimson,
              }}
            >
              OLD COMMERCE
            </div>
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              {OLD_NODES.map((node, idx) => (
                <React.Fragment key={node}>
                  <div
                    style={{
                      flex: 1,
                      padding: "17px 16px",
                      borderRadius: 14,
                      background: "rgba(15, 18, 26, 0.9)",
                      border: "1px solid rgba(244, 63, 94, 0.35)",
                      textAlign: "center",
                      fontSize: 22,
                      fontWeight: 600,
                      color: "#FDA4AF",
                      textDecoration: "line-through",
                    }}
                  >
                    {node}
                  </div>
                  {idx < OLD_NODES.length - 1 && (
                    <span
                      style={{
                        padding: "0 16px",
                        fontFamily: FONTS.mono,
                        fontSize: 24,
                        fontWeight: 700,
                        color: "rgba(244, 63, 94, 0.65)",
                      }}
                    >
                      ──▶
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* MOHAR WEB + MOBILE Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "26px 30px",
              borderRadius: 22,
              background: "rgba(16, 185, 129, 0.12)",
              border: `2.5px solid ${COLORS.mint}`,
              boxShadow: "0 0 46px rgba(16, 185, 129, 0.24)",
              opacity: newRowSpring,
              transform: `translateX(${interpolate(newRowSpring, [0, 1], [30, 0])}px)`,
            }}
          >
            <div
              style={{
                width: 220,
                flexShrink: 0,
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.mint,
              }}
            >
              MOHAR ✓
            </div>
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              {NEW_NODES.map((node, idx) => (
                <React.Fragment key={node}>
                  <div
                    style={{
                      flex: 1,
                      padding: "19px 16px",
                      borderRadius: 14,
                      background: "rgba(7, 16, 14, 0.94)",
                      border: `1.5px solid ${COLORS.mint}88`,
                      textAlign: "center",
                      fontSize: 22,
                      fontWeight: 700,
                      color: COLORS.white,
                    }}
                  >
                    {node}
                  </div>
                  {idx < NEW_NODES.length - 1 && (
                    <span
                      style={{
                        padding: "0 16px",
                        fontFamily: FONTS.mono,
                        fontSize: 24,
                        fontWeight: 700,
                        color: COLORS.mint,
                      }}
                    >
                      ──▶
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};
