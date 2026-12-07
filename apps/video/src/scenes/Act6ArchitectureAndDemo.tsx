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

const STACK_LAYERS = [
  {
    id: "LAYER 01",
    title: "UNIFIED WEB + NATIVE ANDROID",
    accent: COLORS.mint,
    chips: [
      "Live Web Storefront & Proof Ledger",
      "Native 120 FPS Android Companion App",
      "Hardware Fingerprint Co-Signer & Kill-Switch",
    ],
  },
  {
    id: "LAYER 02",
    title: "ZERO-SECRET SECURITY & AI FIREWALL",
    accent: COLORS.teal,
    chips: [
      "Self Human Proof Gate (Bots & Clones Blocked)",
      "Agent Vault Blackout Proxy & Spend Limits",
      "Gemini AI Prompt-Injection Defense",
    ],
  },
  {
    id: "LAYER 03",
    title: "CELO MAINNET SETTLEMENT",
    accent: COLORS.goldBright,
    chips: [
      "Gasless x402 Stablecoin Payments",
      "2 bps Local-Currency FX Rebates",
      "Public On-Chain Receipts & Agent Identity",
    ],
  },
];

export const Act6Architecture: React.FC<{ cues: CaptionCue[] }> = ({
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <EditorialStage
      glowColor="rgba(16, 185, 129, 0.18)"
      glowPosition="50% 48%"
    >
      <div
        style={{
          position: "absolute",
          inset: "46px 88px 114px 88px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <SectionBanner
          title="ARCHITECTURE"
          subtitle="WEB PLATFORM + NATIVE ANDROID + CELO ON-CHAIN STACK"
          accentColor={COLORS.mint}
          compact
        />

        <div
          style={{
            marginTop: 28,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {STACK_LAYERS.map((layer, i) => {
            const s = spring({
              frame: Math.max(0, frame - (16 + i * 44)),
              fps,
              config: { damping: 17, stiffness: 145 },
            });
            return (
              <React.Fragment key={layer.id}>
                <div
                  style={{
                    width: "100%",
                    padding: "24px 34px",
                    borderRadius: 20,
                    background: COLORS.panelElevated,
                    border: `2px solid ${layer.accent}88`,
                    boxShadow: `0 12px 34px rgba(0, 0, 0, 0.45)`,
                    opacity: s,
                    transform: `translateY(${interpolate(s, [0, 1], [22, 0])}px)`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <span
                      style={{
                        padding: "5px 14px",
                        borderRadius: 8,
                        background: `${layer.accent}24`,
                        color: layer.accent,
                        fontFamily: FONTS.mono,
                        fontSize: 15,
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                      }}
                    >
                      {layer.id}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 25,
                        fontWeight: 700,
                        color: COLORS.white,
                        letterSpacing: "0.04em",
                      }}
                    >
                      {layer.title}
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: 14,
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    {layer.chips.map((chip) => (
                      <span
                        key={chip}
                        style={{
                          padding: "8px 16px",
                          borderRadius: 10,
                          background: "rgba(255, 255, 255, 0.05)",
                          border: "1px solid rgba(255, 255, 255, 0.13)",
                          fontFamily: FONTS.mono,
                          fontSize: 15,
                          fontWeight: 600,
                          color: COLORS.textSecondary,
                        }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                {i < STACK_LAYERS.length - 1 && (
                  <div
                    style={{
                      height: 36,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: s,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 28,
                        fontWeight: 700,
                        color: COLORS.mint,
                      }}
                    >
                      ↓
                    </span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};

export const Act6LiveDemoSlate: React.FC<{ cues: CaptionCue[] }> = ({
  cues,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

  return (
    <EditorialStage
      glowColor="rgba(16, 185, 129, 0.28)"
      glowPosition="50% 45%"
    >
      <div
        style={{
          position: "absolute",
          inset: "80px 120px 130px 120px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
        }}
      >
        <SectionBanner
          title="LIVE DEMO"
          subtitle="WEB WORKBENCH + SELF-SERVE STORE + NATIVE ANDROID APP"
          accentColor={COLORS.mint}
        />

        <div
          style={{
            display: "flex",
            gap: 24,
            opacity: cardSpring,
            transform: `translateY(${interpolate(cardSpring, [0, 1], [18, 0])}px)`,
          }}
        >
          {[
            { label: "LIVE WEB APP", value: "https://mohar-nine.vercel.app" },
            { label: "CELO MAINNET (42220)", value: "ERC-8004 #10307 · Self #289 & #291" },
            { label: "ZERO-KEY VERIFIER", value: "github.com/bishalnium/Mohar" },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: "20px 26px",
                borderRadius: 16,
                background: COLORS.panelElevated,
                border: `1.5px solid ${COLORS.mint}55`,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  color: COLORS.mint,
                }}
              >
                {item.label}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 700,
                  color: COLORS.white,
                }}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};
