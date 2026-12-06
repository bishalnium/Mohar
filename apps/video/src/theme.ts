import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

const spaceGrotesk = loadSpaceGrotesk("normal", {
  weights: ["500", "600", "700"],
  subsets: ["latin"],
});

const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

export const FONTS = {
  display: `${spaceGrotesk.fontFamily}, "Segoe UI", system-ui, sans-serif`,
  mono: `${jetBrainsMono.fontFamily}, Consolas, monospace`,
};

export const COLORS = {
  bg: "#07080d",
  panel: "rgba(14, 19, 28, 0.88)",
  panelElevated: "rgba(18, 25, 36, 0.94)",
  border: "rgba(255, 255, 255, 0.13)",
  borderStrong: "rgba(255, 255, 255, 0.24)",
  white: "#F5F7FA",
  textSecondary: "#A8B3C2",
  textMuted: "#6F7C8F",
  emerald: "#10B981",
  mint: "#34D399",
  teal: "#2DD4BF",
  crimson: "#F43F5E",
  crimsonSoft: "rgba(244, 63, 94, 0.14)",
  emeraldSoft: "rgba(16, 185, 129, 0.14)",
  gold: "#D4A853",
  goldBright: "#F0CF89",
  goldSoft: "rgba(212, 168, 83, 0.15)",
  blue: "#38BDF8",
};
