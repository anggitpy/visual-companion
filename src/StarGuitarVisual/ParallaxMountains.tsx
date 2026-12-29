import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  useVideoConfig,
} from "remotion";

type ParallaxMountainsProps = {
  readonly frame: number;
  readonly bpm: number;
  readonly kickPunch: number;
};

const TILE_WIDTH = 1920;

// Seamless repeating SVG paths: start Y and end Y match at x=0 and x=1920
const FAR_MOUNTAIN_PATH =
  "M 0 650 L 0 545 C 85 530, 155 470, 250 452 C 340 435, 420 495, 515 486 C 615 476, 705 408, 820 398 C 930 388, 1020 462, 1125 468 C 1235 474, 1320 418, 1435 426 C 1545 434, 1625 496, 1730 508 C 1810 518, 1865 552, 1920 545 L 1920 650 Z";

const MID_MOUNTAIN_PATH =
  "M 0 675 L 0 582 C 110 568, 190 520, 310 526 C 425 532, 495 572, 605 556 C 720 540, 800 478, 920 484 C 1045 490, 1135 558, 1255 546 C 1365 534, 1465 492, 1575 504 C 1690 516, 1795 592, 1920 582 L 1920 675 Z";

// Subtle hillside village lights visible as twilight falls
const DISTANT_LIGHTS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly r: number;
}> = [
  { x: 245, y: 598, r: 2.1 },
  { x: 262, y: 604, r: 1.7 },
  { x: 279, y: 601, r: 1.9 },
  { x: 590, y: 608, r: 2.0 },
  { x: 604, y: 612, r: 1.6 },
  { x: 965, y: 586, r: 2.2 },
  { x: 981, y: 592, r: 1.8 },
  { x: 1002, y: 590, r: 1.5 },
  { x: 1358, y: 598, r: 2.1 },
  { x: 1372, y: 603, r: 1.7 },
  { x: 1620, y: 594, r: 1.9 },
  { x: 1638, y: 600, r: 1.6 },
];

export const ParallaxMountains: React.FC<ParallaxMountainsProps> = ({
  frame,
  bpm,
  kickPunch,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const timeInSeconds = frame / fps;
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Tempo-scaled parallax speeds so motion feels subtly locked to 126 BPM
  const bpmFactor = bpm / 126;
  const farOffset = (timeInSeconds * 26 * bpmFactor) % TILE_WIDTH;
  const nearOffset = (timeInSeconds * 68 * bpmFactor) % TILE_WIDTH;

  const farTopColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#854b7a", "#5f3269", "#282252"],
  );
  const farBottomColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#d17779", "#8c426b", "#3a2957"],
  );
  const nearTopColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#4b2654", "#351b47", "#161436"],
  );
  const nearBottomColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#743662", "#4c2252", "#1f183d"],
  );
  const hazeColor = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#ffbe85", "#e86e68", "#5c3468"],
  );

  const villageGlowOpacity = interpolate(progress, [0.22, 0.72], [0.05, 0.88], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      {/* Distant hazy mountain range */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: TILE_WIDTH * 2,
          height: 1080,
          translate: `${-farOffset}px 0px`,
        }}
      >
        <svg
          width={TILE_WIDTH * 2}
          height={1080}
          viewBox={`0 0 ${TILE_WIDTH * 2} 1080`}
        >
          <defs>
            <linearGradient id="far-mtn-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={farTopColor} stopOpacity={0.85} />
              <stop offset="100%" stopColor={farBottomColor} stopOpacity={0.55} />
            </linearGradient>
          </defs>
          {[0, TILE_WIDTH].map((offsetX) => (
            <g key={offsetX} transform={`translate(${offsetX}, 0)`}>
              <path d={FAR_MOUNTAIN_PATH} fill="url(#far-mtn-grad)" />
            </g>
          ))}
        </svg>
      </div>

      {/* Atmospheric sunset mist band between far and near ridges */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 520,
          width: 1920,
          height: 145,
          background: `linear-gradient(180deg, transparent 0%, ${hazeColor}55 55%, transparent 100%)`,
          opacity: 0.62 + kickPunch * 0.25,
        }}
      />

      {/* Closer twilight foothills silhouette */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: TILE_WIDTH * 2,
          height: 1080,
          translate: `${-nearOffset}px 0px`,
        }}
      >
        <svg
          width={TILE_WIDTH * 2}
          height={1080}
          viewBox={`0 0 ${TILE_WIDTH * 2} 1080`}
        >
          <defs>
            <linearGradient id="near-mtn-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={nearTopColor} />
              <stop offset="100%" stopColor={nearBottomColor} />
            </linearGradient>
          </defs>
          {[0, TILE_WIDTH].map((offsetX) => (
            <g key={offsetX} transform={`translate(${offsetX}, 0)`}>
              <path d={MID_MOUNTAIN_PATH} fill="url(#near-mtn-grad)" />
              {/* Distant warm dusk village lights nestled on hillsides */}
              {DISTANT_LIGHTS.map((pt, i) => (
                <g key={i} opacity={villageGlowOpacity}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.r * 3.2}
                    fill="#ffbe6b"
                    opacity={0.22 + kickPunch * 0.18}
                  />
                  <circle cx={pt.x} cy={pt.y} r={pt.r} fill="#ffe8b0" />
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
