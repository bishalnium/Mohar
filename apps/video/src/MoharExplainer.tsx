import React from "react";
import { AbsoluteFill, Audio, Sequence, Series, staticFile } from "remotion";
import manifest from "./audio-manifest.json";
import {
  Act1QuestionBeat,
  type QuestionBeatConfig,
} from "./scenes/Act1OpeningQuestions";
import { Act2Problem } from "./scenes/Act2Problem";
import { Act3Solution } from "./scenes/Act3Solution";
import { Act4HowItWorks } from "./scenes/Act4HowItWorks";
import { Act5CoreMechanism } from "./scenes/Act5CoreMechanism";
import {
  Act6Architecture,
  Act6LiveDemoSlate,
} from "./scenes/Act6ArchitectureAndDemo";
import { COLORS } from "./theme";

type SegmentEntry = (typeof manifest.segments)[number];

function segById(id: string): SegmentEntry {
  const found = manifest.segments.find((s) => s.id === id);
  if (!found) throw new Error(`Missing segment in audio-manifest.json: ${id}`);
  return found;
}

const Q1_META = {
  bannerTitle: "REGIONAL PRICING",
  questionRibbon: "Why can't an indie seller offer a 70% regional discount?",
  causeLabel: "Launch a regional member promo online",
  causeDetail: "Open coupon link or unverified API discount tier",
  effectLabel: "Bot farms spin up 1,000 wallets & drain it",
  effectDetail: "Zero 1-per-human proof · Real buyers miss out",
  symbol: "!" as const,
  accentColor: COLORS.goldBright,
  glowColor: "rgba(212, 168, 83, 0.22)",
};

const Q2_META = {
  bannerTitle: "SECRETLESS SHOPPING",
  questionRibbon: "How can an AI agent check out without seeing your card?",
  causeLabel: "Paste passwords or cards into LLM prompts",
  causeDetail: "Raw credentials sit directly in model context",
  effectLabel: "Secrets leak across prompts, logs & phishing",
  effectDetail: "No vault isolation · No hardware confirmation",
  symbol: "?" as const,
  accentColor: COLORS.crimson,
  glowColor: "rgba(244, 63, 94, 0.22)",
};

const Q3_META = {
  bannerTitle: "CROSS-BORDER FX",
  questionRibbon: "Why lose 5% to legacy card FX when Celo exists?",
  causeLabel: "Cross-border checkout on legacy card rails",
  causeDetail: "4.5% to 6.2% hidden FX fees across emerging markets",
  effectLabel: "Margins vanish before reaching local currency",
  effectDetail: "Brazil · Argentina · Indonesia · Nigeria",
  symbol: "?" as const,
  accentColor: COLORS.teal,
  glowColor: "rgba(45, 212, 191, 0.20)",
};

export const MoharExplainer: React.FC = () => {
  const sQ1 = segById("act1_q1");
  const sQ2 = segById("act1_q2");
  const sQ3 = segById("act1_q3");
  const sProb = segById("act2_problem");
  const sSol = segById("act3_solution");
  const sHow = segById("act4_how_it_works");
  const sCore = segById("act5_core_mechanism");
  const sArch = segById("act6_architecture");
  const sDemo = segById("act6_live_demo");

  const renderBeatAudio = (seg: SegmentEntry, withWhoosh: boolean) => (
    <>
      {withWhoosh && (
        <Sequence from={0} durationInFrames={16}>
          <Audio src={staticFile(manifest.whooshFile)} volume={0.32} />
        </Sequence>
      )}
      <Sequence from={seg.audioStartFrame}>
        <Audio src={staticFile(seg.audioFile)} volume={1.0} />
      </Sequence>
    </>
  );

  const q1Config: QuestionBeatConfig = { ...Q1_META, cues: sQ1.captions };
  const q2Config: QuestionBeatConfig = { ...Q2_META, cues: sQ2.captions };
  const q3Config: QuestionBeatConfig = { ...Q3_META, cues: sQ3.captions };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Audio src={staticFile(manifest.ambientFile)} volume={0.22} />

      <Series>
        <Series.Sequence durationInFrames={sQ1.durationFrames}>
          <Act1QuestionBeat config={q1Config} />
          {renderBeatAudio(sQ1, false)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sQ2.durationFrames}>
          <Act1QuestionBeat config={q2Config} />
          {renderBeatAudio(sQ2, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sQ3.durationFrames}>
          <Act1QuestionBeat config={q3Config} />
          {renderBeatAudio(sQ3, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sProb.durationFrames}>
          <Act2Problem cues={sProb.captions} />
          {renderBeatAudio(sProb, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sSol.durationFrames}>
          <Act3Solution cues={sSol.captions} />
          {renderBeatAudio(sSol, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sHow.durationFrames}>
          <Act4HowItWorks cues={sHow.captions} />
          {renderBeatAudio(sHow, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sCore.durationFrames}>
          <Act5CoreMechanism cues={sCore.captions} />
          {renderBeatAudio(sCore, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sArch.durationFrames}>
          <Act6Architecture cues={sArch.captions} />
          {renderBeatAudio(sArch, true)}
        </Series.Sequence>

        <Series.Sequence durationInFrames={sDemo.durationFrames}>
          <Act6LiveDemoSlate cues={sDemo.captions} />
          {renderBeatAudio(sDemo, true)}
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
