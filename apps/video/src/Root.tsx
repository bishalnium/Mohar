import React from "react";
import { Composition } from "remotion";
import manifest from "./audio-manifest.json";
import { MoharExplainer } from "./MoharExplainer";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MoharExplainer"
      component={MoharExplainer}
      durationInFrames={manifest.totalFrames}
      fps={manifest.fps}
      width={manifest.width}
      height={manifest.height}
    />
  );
};
