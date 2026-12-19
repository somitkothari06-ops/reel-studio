import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FPS, type Story } from "../lib/story";

const palettes = {
  coral: { accent: "#FF795E", soft: "#FFD0B8", deep: "#341B22" },
  mint: { accent: "#A6E6CB", soft: "#D6F2E7", deep: "#12342F" },
  violet: { accent: "#C8B4FF", soft: "#E8DCFF", deep: "#271C43" },
};

function Scene({
  story,
  sceneIndex,
  localFrame,
}: {
  story: Story;
  sceneIndex: number;
  localFrame: number;
}) {
  const scene = story.scenes[sceneIndex];
  const palette = palettes[story.accent];
  const { fps } = useVideoConfig();
  const opacity = interpolate(
    localFrame,
    [0, 10, scene.durationSeconds * fps - 12, scene.durationSeconds * fps],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const lift = interpolate(localFrame, [0, 22], [56, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const drift = interpolate(
    localFrame,
    [0, scene.durationSeconds * fps],
    [0, 110],
  );

  return (
    <AbsoluteFill
      style={{
        background: palette.deep,
        color: "#FFF9F3",
        fontFamily: "Arial, Helvetica, sans-serif",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 78% 24%, ${palette.accent}55, transparent 38%), radial-gradient(circle at 10% 86%, ${palette.accent}28, transparent 38%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -180 + drift,
          right: -230 + drift * 0.3,
          width: 800,
          height: 800,
          borderRadius: "50%",
          border: `2px solid ${palette.accent}77`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -60 + drift * 0.5,
          right: -110,
          width: 550,
          height: 550,
          borderRadius: "50%",
          border: `2px solid ${palette.accent}55`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 620,
          height: 620,
          borderRadius: 100,
          background: palette.accent,
          filter: "blur(130px)",
          opacity: 0.12,
          transform: `rotate(24deg) translate(${-250 + drift * 0.4}px, ${780 - drift}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "120px 86px 160px",
          display: "flex",
          flexDirection: "column",
          opacity,
          transform: `translateY(${lift}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 25,
            fontWeight: 700,
            letterSpacing: 6,
            color: palette.soft,
          }}
        >
          <span style={{ width: 46, height: 3, background: palette.accent }} />
          {scene.label}
        </div>
        <div style={{ marginTop: "auto" }}>
          <div
            style={{
              fontSize: 118,
              lineHeight: 1.04,
              fontWeight: 800,
              letterSpacing: -7,
              overflowWrap: "anywhere",
            }}
          >
            {scene.headline}
          </div>
          <div
            style={{
              width: 140,
              height: 8,
              background: palette.accent,
              borderRadius: 8,
              marginTop: 72,
            }}
          />
          <div
            style={{
              fontSize: 47,
              lineHeight: 1.25,
              maxWidth: 800,
              marginTop: 52,
              color: "#F4E8DF",
            }}
          >
            {scene.detail}
          </div>
        </div>
        <div
          style={{
            marginTop: "auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "end",
          }}
        >
          <div
            style={{
              padding: "20px 28px",
              background: palette.accent,
              color: palette.deep,
              borderRadius: 10,
              fontSize: 27,
              letterSpacing: 4,
              fontWeight: 800,
            }}
          >
            {scene.emphasis}
          </div>
          <div style={{ fontSize: 24, letterSpacing: 5, color: palette.soft }}>
            {String(sceneIndex + 1).padStart(2, "0")} /{" "}
            {String(story.scenes.length).padStart(2, "0")}
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 75,
          left: 86,
          right: 86,
          display: "flex",
          gap: 8,
        }}
      >
        {story.scenes.map((item, index) => (
          <div
            key={item.id}
            style={{
              height: 5,
              flex: item.durationSeconds,
              borderRadius: 5,
              background: index === sceneIndex ? palette.accent : "#FFFFFF44",
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
}

export function Reel({ story }: { story: Story }) {
  const frame = useCurrentFrame();
  let start = 0;
  for (let index = 0; index < story.scenes.length; index++) {
    const length = story.scenes[index].durationSeconds * FPS;
    if (frame < start + length)
      return (
        <Scene story={story} sceneIndex={index} localFrame={frame - start} />
      );
    start += length;
  }
  return null;
}
