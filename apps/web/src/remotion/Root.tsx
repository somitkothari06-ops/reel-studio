import React from "react";
import { Composition } from "remotion";
import { durationInFrames, exampleStory, FPS, type Story } from "../lib/story";
import { Reel } from "./Reel";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ReelStudio"
    component={Reel}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={durationInFrames(exampleStory)}
    defaultProps={{ story: exampleStory }}
    calculateMetadata={({ props }) => ({
      durationInFrames: durationInFrames(props.story as Story),
    })}
  />
);
