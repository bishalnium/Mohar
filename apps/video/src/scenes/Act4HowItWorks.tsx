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

const POLICY_GUARDS = [
  { id: "01", title: "Self ZK Human Proof", detail: "self-gate.ts · 1-per-human nullifier" },
  { id: "02", title: "Merchant Host Allowlist", detail: "mohar.store · news.ycombinator.com" },
  { id: "03", title: "Altana Spend Cap", detail: "$5.00/tx · $5.00/day smart wallet" },
  { id: "04", title: "Textile FX v2 Live Quote", detail: "2 bps · wBRL / wARS / IDRX / cNGN" },
  { id: "05", title: "Emergency Circuit Breaker", detail: "Global HTTP 423 Kill-Switch" },
];

export const Act4HowItWorks: React.FC<{ cues: CaptionCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrySpring = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const branchSafeSpring = spring({
    frame: Math.max(0, frame - 210),
    fps,
    config: { damping: 16, stiffness: 145 },
  });
  const branchThreatSpring = spring({
    frame: Math.max(0, frame - 270),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

  const arrowToPolicy = interpolate(frame, [28, 52], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arrowToBranches = interpolate(frame, [190, 224], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <EditorialStage
      glowColor="rgba(45, 212, 191, 0.18)"
      glowPosition="50% 42%"
    >
      <div
        style={{
          position: "absolute",
          inset: "52px 72px 118px 72px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <SectionBanner
          title="HOW IT WORKS"
          subtitle="NEURALNEST STORE + MOBILE APP + GEMINI AI + 5 LIVE GUARDS"
          accentColor={COLORS.teal}
          compact
        />

        <svg
          width="1776"
          height="690"
          viewBox="0 0 1776 690"
          fill="none"
          style={{ marginTop: 26 }}
        >
          {/* LEFT COLUMN: Dual Web + Mobile Entry & Groq AI Triage */}
          <g opacity={entrySpring}>
            <rect
              x="24"
              y="92"
              width="400"
              height="215"
              rx="20"
              fill={COLORS.panelElevated}
              stroke={COLORS.teal}
              strokeWidth="2.5"
            />
            <text
              x="50"
              y="130"
              fill={COLORS.teal}
              fontFamily={FONTS.mono}
              fontSize="14"
              fontWeight="700"
              letterSpacing="1.8"
            >
              WEB APP + NATIVE ANDROID
            </text>
            <text
              x="50"
              y="170"
              fill={COLORS.white}
              fontFamily={FONTS.display}
              fontSize="24"
              fontWeight="700"
            >
              List &amp; Shop Across Platforms
            </text>
            <text
              x="50"
              y="206"
              fill={COLORS.mint}
              fontFamily={FONTS.mono}
              fontSize="16"
            >
              • POST /api/merchants/listings
            </text>
            <text
              x="50"
              y="236"
              fill={COLORS.mint}
              fontFamily={FONTS.mono}
              fontSize="16"
            >
              • POST /api/store/checkout
            </text>
            <text
              x="50"
              y="266"
              fill={COLORS.textSecondary}
              fontFamily={FONTS.mono}
              fontSize="16"
            >
              • POST /api/v1/checkout-intent
            </text>

            {/* Connector Down to Groq Box */}
            <line
              x1="224"
              y1="307"
              x2="224"
              y2="375"
              stroke={COLORS.goldBright}
              strokeWidth="3.5"
            />
            <polygon points="224,384 214,366 234,366" fill={COLORS.goldBright} />

            {/* Groq AI Triage Box */}
            <rect
              x="24"
              y="386"
              width="400"
              height="196"
              rx="20"
              fill="rgba(212, 168, 83, 0.11)"
              stroke={COLORS.gold}
              strokeWidth="2.5"
            />
            <text
              x="50"
              y="424"
              fill={COLORS.goldBright}
              fontFamily={FONTS.mono}
              fontSize="14"
              fontWeight="700"
              letterSpacing="1.8"
            >
              AI FIREWALL · GEMINI LIVE
            </text>
            <text
              x="50"
              y="464"
              fill={COLORS.white}
              fontFamily={FONTS.display}
              fontSize="26"
              fontWeight="700"
            >
              Gemini 3.5 Flash-Lite
            </text>
            <text
              x="50"
              y="500"
              fill={COLORS.goldBright}
              fontFamily={FONTS.mono}
              fontSize="16"
            >
              POST /api/agent/chat-buy
            </text>
            <text
              x="50"
              y="532"
              fill={COLORS.textSecondary}
              fontFamily={FONTS.mono}
              fontSize="15"
            >
              Risk score (0–100) + offline fallback
            </text>
          </g>

          {/* Arrow: Left -> Center Policy Engine */}
          <line
            x1="424"
            y1="340"
            x2={424 + 104 * arrowToPolicy}
            y2="340"
            stroke={COLORS.mint}
            strokeWidth="4"
          />
          {arrowToPolicy > 0.88 && (
            <polygon points="540,340 520,328 520,352" fill={COLORS.mint} />
          )}

          {/* CENTER COLUMN: 5-Stage Policy Engine */}
          <rect
            x="546"
            y="24"
            width="588"
            height="634"
            rx="24"
            fill="rgba(12, 18, 28, 0.94)"
            stroke="rgba(52, 211, 153, 0.45)"
            strokeWidth="2.5"
          />
          <text
            x="582"
            y="68"
            fill={COLORS.mint}
            fontFamily={FONTS.mono}
            fontSize="16"
            fontWeight="700"
            letterSpacing="2"
          >
            5 LIVE VERIFICATION GUARDS
          </text>
          <text
            x="1098"
            y="68"
            textAnchor="end"
            fill={COLORS.textMuted}
            fontFamily={FONTS.mono}
            fontSize="14"
          >
            security.ts · HMAC
          </text>

          {POLICY_GUARDS.map((guard, i) => {
            const checkStart = 60 + i * 24;
            const checked = frame >= checkStart;
            const rowOp = interpolate(
              frame,
              [checkStart - 10, checkStart + 6],
              [0.35, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );
            const y = 96 + i * 108;
            return (
              <g key={guard.id} opacity={rowOp}>
                <rect
                  x="576"
                  y={y}
                  width="528"
                  height="90"
                  rx="14"
                  fill={
                    checked
                      ? "rgba(16, 185, 129, 0.12)"
                      : "rgba(255,255,255,0.03)"
                  }
                  stroke={checked ? COLORS.mint : "rgba(255,255,255,0.14)"}
                  strokeWidth={checked ? "2" : "1.2"}
                />
                <circle
                  cx="616"
                  cy={y + 45}
                  r="18"
                  fill={checked ? COLORS.emerald : "rgba(255,255,255,0.08)"}
                />
                <text
                  x="616"
                  y={y + 51}
                  textAnchor="middle"
                  fill={checked ? "#05120D" : COLORS.textMuted}
                  fontFamily={FONTS.mono}
                  fontSize="16"
                  fontWeight="700"
                >
                  {checked ? "✓" : guard.id}
                </text>
                <text
                  x="652"
                  y={y + 39}
                  fill={COLORS.white}
                  fontFamily={FONTS.display}
                  fontSize="23"
                  fontWeight="700"
                >
                  {guard.title}
                </text>
                <text
                  x="652"
                  y={y + 68}
                  fill={COLORS.textSecondary}
                  fontFamily={FONTS.mono}
                  fontSize="16"
                >
                  {guard.detail}
                </text>
              </g>
            );
          })}

          {/* Branching SVG Paths */}
          <path
            d="M 1134 250 C 1210 250, 1200 175, 1280 175"
            stroke={COLORS.mint}
            strokeWidth="4"
            strokeDasharray="240"
            strokeDashoffset={240 * (1 - arrowToBranches)}
            fill="none"
          />
          {arrowToBranches > 0.9 && (
            <polygon points="1294,175 1274,163 1274,187" fill={COLORS.mint} />
          )}

          <path
            d="M 1134 430 C 1210 430, 1200 495, 1280 495"
            stroke={COLORS.crimson}
            strokeWidth="4"
            strokeDasharray="240"
            strokeDashoffset={240 * (1 - arrowToBranches)}
            fill="none"
          />
          {arrowToBranches > 0.9 && (
            <polygon points="1294,495 1274,483 1274,507" fill={COLORS.crimson} />
          )}

          {/* RIGHT TOP: SAFE IN-POLICY CHECKOUT (200) */}
          <g opacity={branchSafeSpring}>
            <rect
              x="1302"
              y="58"
              width="450"
              height="245"
              rx="22"
              fill="rgba(16, 185, 129, 0.14)"
              stroke={COLORS.mint}
              strokeWidth="2.5"
            />
            <rect
              x="1330"
              y="84"
              width="255"
              height="32"
              rx="16"
              fill="rgba(52, 211, 153, 0.22)"
            />
            <text
              x="1457"
              y="105"
              textAnchor="middle"
              fill={COLORS.mint}
              fontFamily={FONTS.mono}
              fontSize="14"
              fontWeight="700"
            >
              HTTP 200 · SAFE CHECKOUT
            </text>
            <text
              x="1330"
              y="156"
              fill={COLORS.white}
              fontFamily={FONTS.display}
              fontSize="28"
              fontWeight="700"
            >
              Agent Vault + License Key
            </text>
            <text
              x="1330"
              y="194"
              fill={COLORS.textSecondary}
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Fills inert av_* tokens (blackout)
            </text>
            <text
              x="1330"
              y="226"
              fill={COLORS.textSecondary}
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Issues real MOHAR-* license key
            </text>
            <text
              x="1330"
              y="258"
              fill={COLORS.mint}
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Queues 2 bps Textile FX rebate
            </text>
          </g>

          {/* RIGHT BOTTOM: OVER-CAP / THREAT -> ANDROID BIOMETRIC (202) */}
          <g opacity={branchThreatSpring}>
            <rect
              x="1302"
              y="366"
              width="450"
              height="268"
              rx="22"
              fill="rgba(244, 63, 94, 0.14)"
              stroke={COLORS.crimson}
              strokeWidth="2.5"
            />
            <rect
              x="1330"
              y="392"
              width="320"
              height="32"
              rx="16"
              fill="rgba(244, 63, 94, 0.28)"
            />
            <text
              x="1490"
              y="413"
              textAnchor="middle"
              fill="#FDA4AF"
              fontFamily={FONTS.mono}
              fontSize="14"
              fontWeight="700"
            >
              HTTP 202 · MOBILE CO-SIGN
            </text>
            <text
              x="1330"
              y="464"
              fill={COLORS.white}
              fontFamily={FONTS.display}
              fontSize="28"
              fontWeight="700"
            >
              Android Hardware 2FA
            </text>
            <text
              x="1330"
              y="502"
              fill="#FFD5DD"
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Over-cap (&gt;$5) or untrusted host
            </text>
            <text
              x="1330"
              y="534"
              fill="#FFD5DD"
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Beams Gemini AI Risk to phone app
            </text>
            <text
              x="1330"
              y="566"
              fill={COLORS.goldBright}
              fontFamily={FONTS.mono}
              fontSize="17"
            >
              • Fingerprint Approve OR Freeze 423
            </text>
            <text
              x="1330"
              y="600"
              fill={COLORS.textMuted}
              fontFamily={FONTS.mono}
              fontSize="14"
            >
              Syncs live back to Web Workbench
            </text>
          </g>
        </svg>
      </div>

      <CaptionPill cues={cues} />
    </EditorialStage>
  );
};
