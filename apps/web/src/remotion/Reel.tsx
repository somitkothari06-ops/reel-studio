import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";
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
  mediaUrl,
}: {
  story: Story;
  sceneIndex: number;
  localFrame: number;
  mediaUrl?: string;
}) {
  const scene = story.scenes[sceneIndex];
  const palette = palettes[story.accent];
  const bold = story.layout === "bold";
  const minimal = story.layout === "minimal";
  const background = mediaUrl ? palette.deep : bold ? palette.accent : minimal ? "#F9F6F0" : palette.deep;
  const foreground = mediaUrl ? "#FFF9F3" : bold || minimal ? palette.deep : "#FFF9F3";
  const secondary = mediaUrl ? "#FFF9F3" : bold || minimal ? palette.deep : "#F4E8DF";
  const smallText = mediaUrl ? "#FFF9F3" : bold || minimal ? palette.deep : palette.soft;
  const headlineSize = Math.max(72, (bold ? 132 : 118) - Math.floor(scene.headline.length / 24) * 10);
  const detailSize = Math.max(32, 47 - Math.floor(scene.detail.length / 50) * 5);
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
        background,
        color: foreground,
        fontFamily: "Arial, Helvetica, sans-serif",
        overflow: "hidden",
      }}
    >
      {mediaUrl && (
        <AbsoluteFill>
          {scene.mediaType === "video" ? (
            <Video src={mediaUrl} loop style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Img src={mediaUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          )}
          <AbsoluteFill style={{ background: "linear-gradient(180deg, #11101866 0%, #11101844 28%, #111018B8 62%, #111018CC 100%)" }} />
        </AbsoluteFill>
      )}
      {!mediaUrl && !minimal && <AbsoluteFill
        style={{
          background: bold
            ? `linear-gradient(145deg, ${palette.soft}77, transparent 55%)`
            : `radial-gradient(circle at 78% 24%, ${palette.accent}55, transparent 38%), radial-gradient(circle at 10% 86%, ${palette.accent}28, transparent 38%)`,
        }}
      />}
      {!mediaUrl && !minimal && <>
      {!mediaUrl && <div
        style={{
          position: "absolute",
          top: -180 + drift,
          right: -230 + drift * 0.3,
          width: 800,
          height: 800,
          borderRadius: "50%",
          border: `2px solid ${palette.accent}77`,
        }}
      />}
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
      </>}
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
          inset: bold ? "150px 72px 160px" : "120px 86px 160px",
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
            color: smallText,
          }}
        >
          <span style={{ width: 46, height: 3, background: palette.accent }} />
          {scene.label}
        </div>
        <div style={{ marginTop: "auto" }}>
          <div
            style={{
              fontSize: headlineSize,
              lineHeight: 1.04,
              fontWeight: 800,
              letterSpacing: bold ? -9 : -7,
              overflowWrap: "anywhere",
            }}
          >
            {scene.headline}
          </div>
          <div
            style={{
              width: 140,
              height: 8,
              background: bold && !mediaUrl ? palette.deep : palette.accent,
              borderRadius: 8,
              marginTop: 72,
            }}
          />
          <div
            style={{
              fontSize: detailSize,
              lineHeight: 1.25,
              maxWidth: 800,
              marginTop: 52,
              color: secondary,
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
              background: bold && !mediaUrl ? palette.deep : palette.accent,
              color: bold && !mediaUrl ? palette.accent : palette.deep,
              borderRadius: 10,
              fontSize: 27,
              letterSpacing: 4,
              fontWeight: 800,
            }}
          >
            {scene.emphasis}
          </div>
          <div style={{ fontSize: 24, letterSpacing: 5, color: smallText }}>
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
              background: index === sceneIndex ? (bold ? palette.deep : palette.accent) : (bold || minimal ? `${palette.deep}44` : "#FFFFFF44"),
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
}

export function Reel({ story, mediaUrls = {} }: { story: Story; mediaUrls?: Record<string, string> }) {
  const frame = useCurrentFrame();
  let start = 0;
  for (let index = 0; index < story.scenes.length; index++) {
    const length = story.scenes[index].durationSeconds * FPS;
    if (frame < start + length)
      return (
        <Sequence from={start} durationInFrames={length}>
          <Scene story={story} sceneIndex={index} localFrame={frame - start} mediaUrl={mediaUrls[story.scenes[index].id]} />
        </Sequence>
      );
    start += length;
  }
  return null;
}
