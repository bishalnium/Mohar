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

const PIPELINE_STEPS = [
  {
    num: "01",
    tag: "SELF AGENT ID",
    title: "1-Per-Human ZK Gate",
    accent: COLORS.mint,
    lines: [
      "Mainnet #289 & Sibling #291",
      "Verified BEFORE x402 settles",
      "403 bots · 429 same-human",
      "$0.002 USDC live (0x56bd...)",
    ],
  },
  {
    num: "02",
    tag: "AGENT VAULT",
    title: "Zero-Secret Checkout",
    accent: COLORS.teal,
    lines: [
      "news.ycombinator.com blackout",
      "price_over_max cap refusal",
      "usebuy.ai Reddit Intel x402",
      "$0.005 USDC live (0x3215...)",
    ],
  },
  {
    num: "03",
    tag: "ANDROID 2FA + CAPS",
    title: "Hardware Fingerprint",
    accent: COLORS.goldBright,
    lines: [
      "120 FPS Kotlin Compose APK",
      "Gemini AI Threat Firewall",
      "BiometricPrompt Strong 2FA",
      "1-Tap Reject & Freeze (423)",
    ],
  },
  {
    num: "04",
    tag: "ERC-8004 + TEXTILE",
    title: "Identity & 2 bps FX",
    accent: COLORS.blue,
    lines: [
      "ERC-8004 Mainnet #10307",
      "100/100 On-Chain Reputation",
      "wBRL · wARS · IDRX · cNGN",
      "ERC-8021 celo_a6158fa5",
    ],
  },
];

export const Act5CoreMechanism: React.FC<{ cues: CaptionCue[] }> = ({
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pulseProgress = interpolate(frame, [30, 440], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pulseX = 160 + pulseProgress * 1456;

  const invariantSpring = spring({
    frame: Math.max(0, frame - 240),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  return (
    <EditorialStage
      glowColor="rgba(212, 168, 83, 0.16)"
      glowPosition="50% 45%"
    >
      <div
        style={{
          position: "absolute",
          inset: "54px 72px 118px 72px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <SectionBanner
          title="4-TRACK CELO ENGINE"
          subtitle="SELF AGENT ID · AGENT VAULT · ALTANA · TEXTILE FX v2"
          accentColor={COLORS.goldBright}
          compact
        />

        {/* Animated Horizontal Signal Track SVG */}
        <svg
          width="1776"
          height="78"
          viewBox="0 0 1776 78"
          fill="none"
          style={{ marginTop: 26 }}
        >
          <defs>
            <filter id="goldGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <line
            x1="160"
            y1="39"
            x2="1616"
            y2="39"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="4"
          />
          <line
            x1="160"
            y1="39"
            x2={pulseX}
            y2="39"
            stroke={COLORS.mint}
            strokeWidth="5"
          />
          {[0, 1, 2, 3].map((idx) => {
            const cx = 212 + idx * 450;
            const active = pulseX >= cx - 20;
            return (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy="39"
                  r="18"
                  fill={active ? COLORS.mint : "#101622"}
                  stroke={active ? COLORS.white : "rgba(255,255,255,0.28)"}
                  strokeWidth="2.5"
                />
                <text
                  x={cx}
                  y="45"
                  textAnchor="middle"
                  fill={active ? "#05120D" : COLORS.textMuted}
                  fontFamily={FONTS.mono}
                  fontSize="14"
                  fontWeight="700"
                >
                  {`0${idx + 1}`}
                </text>
              </g>
            );
          })}
          <circle
            cx={pulseX}
            cy="39"
            r="9"
            fill="#FFFFFF"
            filter="url(#goldGlow)"
          />
        </svg>

        {/* 4-Step Horizontal Cards */}
        <div
          style={{
            marginTop: 14,
            display: "flex",
            gap: 24,
            width: "100%",
          }}
        >
          {PIPELINE_STEPS.map((step, i) => {
            const cardStart = 28 + i * 86;
            const s = spring({
              frame: Math.max(0, frame - cardStart),
              fps,
              config: { damping: 16, stiffness: 145 },
            });
            const active = frame >= cardStart;
            return (
              <div
                key={step.num}
                style={{
                  flex: 1,
                  padding: "28px 26px",
                  borderRadius: 22,
                  background: COLORS.panelElevated,
                  border: `2px solid ${active ? step.accent : COLORS.border}`,
                  boxShadow: active ? `0 0 32px ${step.accent}22` : "none",
                  opacity: interpolate(s, [0, 1], [0.25, 1]),
                  transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 14,
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    color: step.accent,
                  }}
                >
                  {`TRACK ${step.num} · ${step.tag}`}
                </div>
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 27,
                    fontWeight: 700,
                    color: COLORS.white,
                    lineHeight: 1.18,
                  }}
                >
                  {step.title}
                </div>
                <div
                  style={{
                    marginTop: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    fontFamily: FONTS.mono,
                    fontSize: 16,
                    color: COLORS.textSecondary,
                  }}
                >
                  {step.lines.map((line) => (
                    <span key={line}>• {line}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Verified Celo Proofs Bar */}
        <div
          style={{
            marginTop: 34,
            width: "100%",
            padding: "22px 34px",
            borderRadius: 18,
            background: "rgba(16, 185, 129, 0.10)",
            border: `2px solid ${COLORS.mint}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: invariantSpring,
            transform: `translateY(${interpolate(invariantSpring, [0, 1], [18, 0])}px)`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: COLORS.mint,
              whiteSpace: "nowrap",
            }}
          >
            VERIFIED LIVE ON CELO MAINNET (42220)
          </span>
          <div
            style={{
              display: "flex",
              gap: 26,
              fontFamily: FONTS.mono,
              fontSize: 16,
              fontWeight: 700,
              color: COLORS.white,
            }}
          >
            <span>✓ Agent Vault $0.005 TX</span>
            <span>✓ Self #289 $0.002 TX</span>
            <span>✓ Sibling #291 429 Block</span>
            <span>✓ ERC-8004 #10307</span>
          </div>
        </div>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};
