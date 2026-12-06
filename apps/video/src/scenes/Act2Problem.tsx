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

const FAILURE_STEPS = [
  { label: "Sybil Bot Farm", sub: "1,000 fake wallets" },
  { label: "Promo & Card Leak", sub: "Raw secrets in LLM" },
  { label: "5% Card FX Skim", sub: "Legacy payment rails" },
  { label: "Commerce Stalls", sub: "Merchants ban AI buyers" },
];

export const Act2Problem: React.FC<{ cues: CaptionCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 145 },
  });
  const rightSpring = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 18, stiffness: 145 },
  });

  const pulseNorm = interpolate(frame, [70, 320], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pulseX = 180 + pulseNorm * 1368;

  return (
    <EditorialStage
      glowColor="rgba(244, 63, 94, 0.20)"
      glowPosition="50% 42%"
    >
      <div
        style={{
          position: "absolute",
          inset: "58px 96px 124px 96px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <SectionBanner
          title="THE PROBLEM"
          subtitle="BOTH SIDES OF GLOBAL AGENT COMMERCE BREAK TODAY"
          accentColor={COLORS.crimson}
          compact
        />

        {/* Merchant Side vs Buyer Side Breakdown */}
        <div
          style={{
            marginTop: 42,
            display: "flex",
            gap: 36,
            width: "100%",
          }}
        >
          {/* Merchant Side */}
          <div
            style={{
              flex: 1,
              padding: "30px 36px",
              borderRadius: 22,
              background: COLORS.panel,
              border: `1.5px solid ${COLORS.gold}66`,
              opacity: leftSpring,
              transform: `translateY(${interpolate(leftSpring, [0, 1], [22, 0])}px)`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: COLORS.goldBright,
                }}
              >
                MERCHANT SIDE · SYBIL &amp; FX DRAIN
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: COLORS.goldSoft,
                  color: COLORS.goldBright,
                }}
              >
                4.5%–6.2% FX LOSS
              </span>
            </div>
            <div
              style={{
                marginTop: 14,
                fontSize: 29,
                fontWeight: 700,
                color: COLORS.white,
              }}
            >
              Regional Discounts Get Farmed by Bots
            </div>
            <div
              style={{
                marginTop: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontFamily: FONTS.mono,
                fontSize: 18,
                color: COLORS.textSecondary,
              }}
            >
              <span>• No 1-per-human proof to gate local pricing</span>
              <span>• Bot wallets claim every promo in seconds</span>
              <span>• Legacy card rails skim ~5% cross-border FX</span>
            </div>
          </div>

          {/* Buyer Side */}
          <div
            style={{
              flex: 1,
              padding: "30px 36px",
              borderRadius: 22,
              background: "rgba(244, 63, 94, 0.10)",
              border: `2px solid ${COLORS.crimson}`,
              boxShadow: "0 0 42px rgba(244, 63, 94, 0.22)",
              opacity: rightSpring,
              transform: `translateY(${interpolate(rightSpring, [0, 1], [22, 0])}px)`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: COLORS.crimson,
                }}
              >
                BUYER SIDE · CREDENTIAL EXPOSURE
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  padding: "4px 12px",
                  borderRadius: 999,
                  background: COLORS.crimsonSoft,
                  color: "#FDA4AF",
                }}
              >
                NO GUARDRAILS
              </span>
            </div>
            <div
              style={{
                marginTop: 14,
                fontSize: 29,
                fontWeight: 700,
                color: COLORS.white,
              }}
            >
              AI Checkout Exposes Raw Cards &amp; Keys
            </div>
            <div
              style={{
                marginTop: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontFamily: FONTS.mono,
                fontSize: 18,
                color: "#FFD5DD",
              }}
            >
              <span>• Passwords &amp; card numbers enter LLM prompts</span>
              <span>• Uncapped keys &amp; spoofed phishing domains</span>
              <span>• No mobile biometric check when spend spikes</span>
            </div>
          </div>
        </div>

        {/* Animated SVG Failure Flowchart */}
        <div style={{ marginTop: 46, width: "100%" }}>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: COLORS.crimson,
              marginBottom: 14,
              textAlign: "center",
            }}
          >
            HOW UNPROTECTED AGENT CHECKOUT BREAKS TRUST
          </div>

          <svg width="1728" height="210" viewBox="0 0 1728 210" fill="none">
            <defs>
              <filter id="redGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <line
              x1="180"
              y1="102"
              x2="1548"
              y2="102"
              stroke="rgba(244,63,94,0.35)"
              strokeWidth="4"
            />
            <line
              x1="180"
              y1="102"
              x2={Math.min(1548, pulseX)}
              y2="102"
              stroke={COLORS.crimson}
              strokeWidth="5"
            />

            {frame >= 70 && (
              <circle
                cx={Math.min(1548, pulseX)}
                cy="102"
                r="10"
                fill="#FFFFFF"
                filter="url(#redGlow)"
              />
            )}

            {FAILURE_STEPS.map((step, i) => {
              const cx = 190 + i * 448;
              const reached = pulseX >= cx - 40;
              const isFinal = i === FAILURE_STEPS.length - 1;
              return (
                <g key={step.label}>
                  <rect
                    x={cx - 172}
                    y="32"
                    width="344"
                    height="140"
                    rx="18"
                    fill={
                      isFinal && reached
                        ? "#23101B"
                        : "#0D121C"
                    }
                    stroke={reached ? COLORS.crimson : "rgba(255,255,255,0.18)"}
                    strokeWidth={isFinal && reached ? "3" : "2"}
                  />
                  <text
                    x={cx}
                    y="72"
                    textAnchor="middle"
                    fill={reached ? COLORS.crimson : COLORS.textMuted}
                    fontFamily={FONTS.mono}
                    fontSize="14"
                    fontWeight="700"
                    letterSpacing="2"
                  >
                    {`BREAK 0${i + 1}`}
                  </text>
                  <text
                    x={cx}
                    y="110"
                    textAnchor="middle"
                    fill={COLORS.white}
                    fontFamily={FONTS.display}
                    fontSize="26"
                    fontWeight="700"
                  >
                    {step.label}
                  </text>
                  <text
                    x={cx}
                    y="144"
                    textAnchor="middle"
                    fill={reached ? "#FDA4AF" : COLORS.textSecondary}
                    fontFamily={FONTS.mono}
                    fontSize="16"
                  >
                    {step.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};
