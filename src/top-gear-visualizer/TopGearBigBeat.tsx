import { Audio } from "@remotion/media";
import { type AudioData, useWindowedAudioData } from "@remotion/media-utils";
import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { computeBeatReactiveMetrics } from "./audioReactive";
import { CarSprite } from "./CarSprite";
import { RetroHUD } from "./RetroHUD";
import { RoadCanvas } from "./RoadCanvas";
import {
  computeTrackStateAtTime,
  DEFAULT_BPM,
  DEFAULT_TIMELINE_SECTIONS,
  type SongSection,
} from "./timelineConfig";

export type TopGearBigBeatProps = {
  /** Placeholder audio path (e.g. staticFile("track.mp3")); drop your Suno track into public/track.mp3 */
  readonly audioSrc: string;
  /** Automatically resolved in Root.tsx calculateMetadata when the audio file exists */
  readonly hasAudio?: boolean;
  /** Track BPM driving the beat-reactive effects (default: 125) */
  readonly bpm?: number;
  /** Toggle subtle CRT scanlines & vignette polish (default: true) */
  readonly enableCrt?: boolean;
  /** Optional custom timeline section config */
  readonly sections?: readonly SongSection[];
};

const CHROMATIC_FILTER_ID = "top-gear-downbeat-chroma";

const ChromaticAberrationDef: React.FC<{ readonly shiftPx: number }> = ({
  shiftPx,
}) => {
  if (shiftPx <= 0.25) return null;
  const shift = Number(shiftPx.toFixed(2));
  return (
    <svg
      width={0}
      height={0}
      style={{ position: "absolute", pointerEvents: "none" }}
      aria-hidden
    >
      <defs>
        <filter
          id={CHROMATIC_FILTER_ID}
          x="-2%"
          y="-2%"
          width="104%"
          height="104%"
          colorInterpolationFilters="sRGB"
        >
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="red"
          />
          <feOffset in="red" dx={shift} dy={0} result="redShift" />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="green"
          />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blue"
          />
          <feOffset in="blue" dx={-shift} dy={0} result="blueShift" />
          <feBlend in="redShift" in2="green" mode="screen" result="rg" />
          <feBlend in="rg" in2="blueShift" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
};

type SceneProps = {
  readonly frame: number;
  readonly fps: number;
  readonly durationInFrames: number;
  readonly bpm: number;
  readonly enableCrt: boolean;
  readonly sections: readonly SongSection[];
  readonly audioData: AudioData | null;
  readonly dataOffsetInSeconds: number;
};

const TopGearScene: React.FC<SceneProps> = ({
  frame,
  fps,
  durationInFrames,
  bpm,
  enableCrt,
  sections,
  audioData,
  dataOffsetInSeconds,
}) => {
  const timeSec = frame / fps;
  const totalDurationSec = durationInFrames / fps;

  const trackState = computeTrackStateAtTime({
    timeSec,
    totalDurationSec,
    sections,
  });

  const beatMetrics = computeBeatReactiveMetrics({
    frame,
    fps,
    bpm,
    sectionMetrics: trackState,
    audioData,
    dataOffsetInSeconds,
  });

  // Tiny beat-synced camera bounce + downbeat punch (always >= 1.008 so edges never show)
  const cameraScale = interpolate(
    beatMetrics.beatPulse * 0.65 + beatMetrics.downbeatFlash * 0.35,
    [0, 1],
    [1.008, 1.028],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  const cameraBounceY = -(
    beatMetrics.beatPulse * 3.5 +
    beatMetrics.downbeatFlash * 2.5
  );

  // Subtle CRT chromatic aberration flash strictly on drop downbeats
  const chromaticShiftPx = interpolate(
    beatMetrics.downbeatFlash * trackState.turbo,
    [0.12, 1],
    [0, 5.5],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Subtle brightness/saturation kick on Turbo Boost downbeats
  const brightness =
    1 + beatMetrics.downbeatFlash * trackState.turbo * 0.14 + beatMetrics.beatPulse * 0.03;
  const saturate = 1.05 + trackState.turbo * 0.12;

  const filterValue =
    chromaticShiftPx > 0.25
      ? `brightness(${brightness.toFixed(3)}) saturate(${saturate.toFixed(3)}) url(#${CHROMATIC_FILTER_ID})`
      : `brightness(${brightness.toFixed(3)}) saturate(${saturate.toFixed(3)})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a051d", overflow: "hidden" }}>
      <ChromaticAberrationDef shiftPx={chromaticShiftPx} />

      {/* Main 16-bit racing world (RoadCanvas + CarSprite) */}
      <AbsoluteFill
        style={{
          scale: `${cameraScale.toFixed(4)}`,
          translate: `0px ${cameraBounceY.toFixed(1)}px`,
          filter: filterValue,
          transformOrigin: "50% 54%",
        }}
      >
        <RoadCanvas
          frame={frame}
          trackState={trackState}
          beatMetrics={beatMetrics}
        />
        <CarSprite
          frame={frame}
          trackState={trackState}
          beatMetrics={beatMetrics}
        />
      </AbsoluteFill>

      {/* Authentic 16-Bit Portrait-Safe Top HUD */}
      <RetroHUD
        frame={frame}
        fps={fps}
        bpm={bpm}
        trackState={trackState}
        beatMetrics={beatMetrics}
        sections={sections}
        totalDurationSec={totalDurationSec}
      />

      {/* Toggleable Subtle CRT Polish (pixel-aligned scanlines + warm edge vignette) */}
      {enableCrt && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          {/* 4px-pitch horizontal CRT scanlines aligned with the 4x integer upscale */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(9, 4, 22, 0.17) 2px, rgba(9, 4, 22, 0.17) 4px)",
            }}
          />
          {/* Subtle RGB phosphor warmth & light CRT vignette */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse at 50% 48%, rgba(255,255,255,0) 56%, rgba(12, 4, 28, 0.34) 100%)",
            }}
          />
          {/* Subtle flash bloom on fresh Turbo Boost downbeats */}
          {beatMetrics.downbeatFlash * trackState.turbo > 0.25 && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "radial-gradient(circle at 50% 45%, rgba(48, 248, 255, 0.16) 0%, rgba(255, 46, 209, 0.08) 45%, rgba(0,0,0,0) 75%)",
                opacity: Number(
                  (beatMetrics.downbeatFlash * trackState.turbo).toFixed(3),
                ),
              }}
            />
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/**
 * Mounted only when the user's audio file exists in public/ (resolved in Root.tsx).
 * Plays the audio track and feeds real-time FFT spectrum data into the visualizer.
 */
const LiveAudioScene: React.FC<{
  readonly audioSrc: string;
  readonly frame: number;
  readonly fps: number;
  readonly durationInFrames: number;
  readonly bpm: number;
  readonly enableCrt: boolean;
  readonly sections: readonly SongSection[];
}> = ({
  audioSrc,
  frame,
  fps,
  durationInFrames,
  bpm,
  enableCrt,
  sections,
}) => {
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src: audioSrc,
    frame,
    fps,
    windowInSeconds: 30,
  });

  return (
    <>
      <Audio name="Top Gear Big Beat Track" src={audioSrc} />
      <TopGearScene
        frame={frame}
        fps={fps}
        durationInFrames={durationInFrames}
        bpm={bpm}
        enableCrt={enableCrt}
        sections={sections}
        audioData={audioData}
        dataOffsetInSeconds={dataOffsetInSeconds}
      />
    </>
  );
};

export const TopGearBigBeat: React.FC<TopGearBigBeatProps> = ({
  audioSrc,
  hasAudio = false,
  bpm = DEFAULT_BPM,
  enableCrt = true,
  sections = DEFAULT_TIMELINE_SECTIONS,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  if (hasAudio && audioSrc) {
    return (
      <LiveAudioScene
        audioSrc={audioSrc}
        frame={frame}
        fps={fps}
        durationInFrames={durationInFrames}
        bpm={bpm}
        enableCrt={enableCrt}
        sections={sections}
      />
    );
  }

  return (
    <TopGearScene
      frame={frame}
      fps={fps}
      durationInFrames={durationInFrames}
      bpm={bpm}
      enableCrt={enableCrt}
      sections={sections}
      audioData={null}
      dataOffsetInSeconds={0}
    />
  );
};
