import { Audio } from "@remotion/media";
import { useAudioData } from "@remotion/media-utils";
import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AtmosphericOverlays,
  ChromaticFilterDef,
} from "./AtmosphericOverlays";
import { analyzeAudioFrame } from "./audioAnalysis";
import { ParallaxForeground } from "./ParallaxForeground";
import { ParallaxMidground } from "./ParallaxMidground";
import { ParallaxMountains } from "./ParallaxMountains";
import { SkyBackdrop } from "./SkyBackdrop";
import { TitleCard } from "./TitleCard";

export type StarGuitarVisualProps = {
  readonly audioSrc: string;
  readonly bpm: number;
  readonly title: string;
  readonly subtitle: string;
  readonly bassSensitivity: number;
};

const CHROMATIC_FILTER_ID = "star-guitar-chromatic-kick";

export const StarGuitarVisual: React.FC<StarGuitarVisualProps> = ({
  audioSrc,
  bpm,
  title,
  subtitle,
  bassSensitivity,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audioData = useAudioData(audioSrc);

  const metrics = analyzeAudioFrame({
    audioData,
    frame,
    fps,
    bpm,
    bassSensitivity,
  });

  // Subtle camera zoom/scale pulse driven by low-frequency bass/kick hits
  // Base scale > 1.008 ensures chromatic aberration & micro-sway never expose canvas edges
  const cameraScale = interpolate(metrics.kickPunch, [0, 1], [1.01, 1.042], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Gentle nostalgic rail carriage micro-sway synced to track motion
  const railSwayY =
    Math.sin((frame / fps) * (bpm / 60) * Math.PI) * 1.4 +
    metrics.kickPunch * -2.2;

  // Subtle brightness flare on bass/kick impacts
  const brightness = interpolate(metrics.kickPunch, [0, 1], [1.0, 1.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const saturation = interpolate(metrics.kickPunch, [0, 1], [1.04, 1.16], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Horizontal RGB chromatic aberration split triggered cleanly on kick hits
  const chromaticShiftPx = interpolate(
    metrics.kickPunch,
    [0.18, 1],
    [0, 4.2],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const cameraFilter =
    chromaticShiftPx > 0.2
      ? `brightness(${brightness.toFixed(3)}) saturate(${saturation.toFixed(3)}) url(#${CHROMATIC_FILTER_ID})`
      : `brightness(${brightness.toFixed(3)}) saturate(${saturation.toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0714", overflow: "hidden" }}>
      <Audio name="Seamless Momentum Track" src={audioSrc} />

      <ChromaticFilterDef
        filterId={CHROMATIC_FILTER_ID}
        shiftPx={chromaticShiftPx}
      />

      {/* Bass-reactive camera container holding all sunset parallax layers */}
      <AbsoluteFill
        style={{
          scale: `${cameraScale}`,
          translate: `0px ${railSwayY.toFixed(2)}px`,
          filter: cameraFilter,
          transformOrigin: "50% 52%",
        }}
      >
        <SkyBackdrop
          frame={frame}
          bassEnergy={metrics.bassEnergy}
          kickPunch={metrics.kickPunch}
          highEnergy={metrics.highEnergy}
        />
        <ParallaxMountains
          frame={frame}
          bpm={bpm}
          kickPunch={metrics.kickPunch}
        />
        <ParallaxMidground
          frame={frame}
          bpm={bpm}
          kickPunch={metrics.kickPunch}
          midEnergy={metrics.midEnergy}
        />
        <ParallaxForeground
          frame={frame}
          bpm={bpm}
          kickPunch={metrics.kickPunch}
        />
      </AbsoluteFill>

      {/* Atmospheric glow, chromatic edge bloom, train-window glass sheen & 35mm film grain */}
      <AtmosphericOverlays
        frame={frame}
        kickPunch={metrics.kickPunch}
        bassEnergy={metrics.bassEnergy}
      />

      {/* Minimal retro-styled track title card (0s -> 4s) */}
      <TitleCard title={title} subtitle={subtitle} bpm={bpm} />
    </AbsoluteFill>
  );
};
