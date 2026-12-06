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

export interface QuestionBeatConfig {
  bannerTitle: string;
  questionRibbon: string;
  causeLabel: string;
  causeDetail: string;
  effectLabel: string;
  effectDetail: string;
  symbol: "?" | "!";
  accentColor: string;
  glowColor: string;
  cues: CaptionCue[];
}

export const Act1QuestionBeat: React.FC<{ config: QuestionBeatConfig }> = ({
  config,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const ribbonSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 150 },
  });
  const causeSpring = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  const arrowProgress = interpolate(frame, [32, 54], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const effectSpring = spring({
    frame: Math.max(0, frame - 46),
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  const connectorProgress = interpolate(frame, [58, 76], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgeSpring = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const pulseX = interpolate((frame % 48) / 48, [0, 1], [0, 210]);

  return (
    <EditorialStage glowColor={config.glowColor} glowPosition="50% 44%">
      <div
        style={{
          position: "absolute",
          inset: "68px 110px 128px 110px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
        }}
      >
        {/* 1. Big Centered Section Banner */}
        <SectionBanner title={config.bannerTitle} accentColor={config.accentColor} />

        {/* 2. Question Ribbon */}
        <div
          style={{
            marginTop: 42,
            padding: "16px 40px",
            borderRadius: 14,
            background: "rgba(255, 255, 255, 0.05)",
            border: `1.5px solid ${config.accentColor}66`,
            opacity: ribbonSpring,
            transform: `translateY(${interpolate(ribbonSpring, [0, 1], [16, 0])}px)`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 33,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: "-0.01em",
            }}
          >
            {config.questionRibbon}
          </span>
        </div>

        {/* 3. Cause ────▶ Effect Arrow Bar */}
        <div
          style={{
            marginTop: 52,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 0,
            width: "100%",
          }}
        >
          {/* Cause Box */}
          <div
            style={{
              width: 540,
              padding: "28px 34px",
              borderRadius: 20,
              background: COLORS.panel,
              border: `1.5px solid ${COLORS.borderStrong}`,
              opacity: causeSpring,
              transform: `translateX(${interpolate(causeSpring, [0, 1], [-26, 0])}px)`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.16em",
                color: COLORS.textMuted,
                textTransform: "uppercase",
              }}
            >
              CAUSE
            </div>
            <div
              style={{
                marginTop: 8,
                fontSize: 29,
                fontWeight: 700,
                color: COLORS.white,
                lineHeight: 1.22,
              }}
            >
              {config.causeLabel}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONTS.mono,
                fontSize: 17,
                color: COLORS.textSecondary,
              }}
            >
              {config.causeDetail}
            </div>
          </div>

          {/* Animated SVG Arrow ────▶ */}
          <svg width="240" height="72" viewBox="0 0 240 72" fill="none">
            <line
              x1="12"
              y1="36"
              x2={12 + 194 * arrowProgress}
              y2="36"
              stroke={config.accentColor}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {arrowProgress > 0.85 && (
              <polygon
                points="226,36 200,22 200,50"
                fill={config.accentColor}
              />
            )}
            {arrowProgress > 0.95 && (
              <circle
                cx={16 + pulseX}
                cy="36"
                r="6.5"
                fill="#FFFFFF"
                opacity="0.92"
              />
            )}
          </svg>

          {/* Effect Box */}
          <div
            style={{
              width: 540,
              padding: "28px 34px",
              borderRadius: 20,
              background: COLORS.crimsonSoft,
              border: `2px solid ${config.accentColor}`,
              boxShadow: `0 0 38px ${config.accentColor}30`,
              opacity: effectSpring,
              transform: `translateX(${interpolate(effectSpring, [0, 1], [26, 0])}px)`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.16em",
                color: config.accentColor,
                textTransform: "uppercase",
              }}
            >
              EFFECT
            </div>
            <div
              style={{
                marginTop: 8,
                fontSize: 29,
                fontWeight: 700,
                color: COLORS.white,
                lineHeight: 1.22,
              }}
            >
              {config.effectLabel}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONTS.mono,
                fontSize: 17,
                color: "#FFD5DD",
              }}
            >
              {config.effectDetail}
            </div>
          </div>
        </div>

        {/* 4. Connector Line Down into Big Centered ? / ! Circle */}
        <svg width="80" height="72" viewBox="0 0 80 72" fill="none">
          <line
            x1="40"
            y1="0"
            x2="40"
            y2={64 * connectorProgress}
            stroke={config.accentColor}
            strokeWidth="4"
            strokeDasharray="8 6"
          />
        </svg>

        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `radial-gradient(circle, ${config.accentColor}36, rgba(7,8,13,0.94) 76%)`,
            border: `4px solid ${config.accentColor}`,
            boxShadow: `0 0 54px ${config.accentColor}55`,
            opacity: badgeSpring,
            transform: `scale(${interpolate(badgeSpring, [0, 1], [0.55, 1])})`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 74,
              fontWeight: 700,
              color: COLORS.white,
              lineHeight: 1,
            }}
          >
            {config.symbol}
          </span>
        </div>
      </div>

      <CaptionPill cues={config.cues} />
    </EditorialStage>
  );
};
