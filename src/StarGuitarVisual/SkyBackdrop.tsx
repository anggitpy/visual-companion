import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  useVideoConfig,
} from "remotion";

type SkyBackdropProps = {
  readonly frame: number;
  readonly bassEnergy: number;
  readonly kickPunch: number;
  readonly highEnergy: number;
};

// Deterministic star positions in the upper twilight canopy
const STARS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly phase: number;
  readonly threshold: number;
}> = Array.from({ length: 64 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
  const frac = (v: number) => v - Math.floor(v);
  return {
    x: frac(s1) * 1920,
    y: 28 + frac(s2) * 340,
    r: 0.9 + frac(s3) * 1.9,
    phase: frac(s1 + s2) * Math.PI * 2,
    threshold: 0.25 + frac(s3) * 0.45,
  };
});

const CLOUD_TILE_WIDTH = 1920;

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  frame,
  bassEnergy,
  kickPunch,
  highEnergy,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const timeInSeconds = frame / fps;

  // Gradual sunset-to-twilight color journey across the full track
  const zenithColor = interpolateColors(
    progress,
    [0, 0.35, 0.7, 1],
    ["#2c2459", "#24194f", "#14143b", "#090b22"],
  );
  const upperMidColor = interpolateColors(
    progress,
    [0, 0.35, 0.7, 1],
    ["#6e3a6e", "#5b2868", "#2d2159", "#171842"],
  );
  const lowerMidColor = interpolateColors(
    progress,
    [0, 0.35, 0.7, 1],
    ["#cf5c67", "#b84366", "#783164", "#3b2459"],
  );
  const horizonColor = interpolateColors(
    progress,
    [0, 0.35, 0.7, 1],
    ["#ffab62", "#f57654", "#cc4e5c", "#7c3959"],
  );
  const horizonGlowColor = interpolateColors(
    progress,
    [0, 0.35, 0.7, 1],
    ["#ffe29c", "#ffae70", "#f0726b", "#b84e6d"],
  );

  // Slow subtle hue drift layered smoothly over the track duration
  const slowHueShiftDeg = interpolate(progress, [0, 0.5, 1], [-4, 8, -10], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Setting sun drifts gradually downward toward the mountain crest
  const sunX = interpolate(progress, [0, 1], [1340, 1180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sunY = interpolate(progress, [0, 1], [455, 615], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sunOpacity = interpolate(progress, [0, 0.85, 1], [0.95, 0.75, 0.45], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sunCoreScale = interpolate(kickPunch, [0, 1], [1, 1.12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sunFlareOpacity = interpolate(
    kickPunch,
    [0, 1],
    [0.32, 0.72],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Slow drifting cirrus clouds
  const cloudOffset = (timeInSeconds * 14) % CLOUD_TILE_WIDTH;
  const cloudRimColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#ffd29d", "#f58a76", "#6a4278"],
  );
  const cloudBodyColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#8c4a6b", "#5c2b59", "#1e1b44"],
  );

  // Water / valley haze shimmer strip around y=668..800
  const nearShoreColor = interpolateColors(
    progress,
    [0, 0.45, 1],
    ["#743662", "#4c2252", "#1f183d"],
  );
  const shimmerOffset = (timeInSeconds * 55) % 480;
  const reflectionOpacity = interpolate(
    bassEnergy,
    [0, 1],
    [0.45, 0.78],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  return (
    <AbsoluteFill
      style={{
        filter: `hue-rotate(${slowHueShiftDeg.toFixed(2)}deg)`,
      }}
    >
      {/* Warm multi-stop sunset to twilight sky gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, ${zenithColor} 0%, ${upperMidColor} 28%, ${lowerMidColor} 53%, ${horizonColor} 69%, ${horizonGlowColor} 78%, #211530 100%)`,
        }}
      />

      {/* Emerging twilight stars */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0 }}
      >
        {STARS.map((star, idx) => {
          const reveal = interpolate(
            progress,
            [star.threshold - 0.18, star.threshold + 0.16],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          );
          if (reveal <= 0.01) {
            return null;
          }
          const twinkle =
            0.55 +
            0.45 * Math.sin(timeInSeconds * 1.9 + star.phase) +
            highEnergy * 0.25;
          const opacity = Math.min(0.92, reveal * twinkle * 0.85);
          return (
            <circle
              key={idx}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="#fff5e6"
              opacity={opacity}
            />
          );
        })}

        {/* Setting sun disc & layered atmospheric corona */}
        <defs>
          <radialGradient id="sun-outer-corona" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={horizonGlowColor} stopOpacity={0.9} />
            <stop offset="32%" stopColor={horizonColor} stopOpacity={0.48} />
            <stop offset="68%" stopColor={lowerMidColor} stopOpacity={0.14} />
            <stop offset="100%" stopColor={lowerMidColor} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="sun-disc-grad" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#fff8df" stopOpacity={1} />
            <stop offset="62%" stopColor="#ffd28a" stopOpacity={0.96} />
            <stop offset="100%" stopColor="#ff8b5c" stopOpacity={0.85} />
          </radialGradient>
        </defs>

        <g opacity={sunOpacity}>
          {/* Wide atmospheric bloom */}
          <circle
            cx={sunX}
            cy={sunY}
            r={340 * sunCoreScale}
            fill="url(#sun-outer-corona)"
            opacity={sunFlareOpacity}
          />
          {/* Horizontal anamorphic sunset halo */}
          <ellipse
            cx={sunX}
            cy={sunY}
            rx={720 * sunCoreScale}
            ry={62 + kickPunch * 26}
            fill="url(#sun-outer-corona)"
            opacity={0.34 + kickPunch * 0.34}
          />
          {/* Sun core disc */}
          <circle
            cx={sunX}
            cy={sunY}
            r={66 * (1 + kickPunch * 0.04)}
            fill="url(#sun-disc-grad)"
          />
        </g>
      </svg>

      {/* High-altitude backlit cirrus cloud bands (seamless horizontal loop) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: CLOUD_TILE_WIDTH * 2,
          height: 540,
          translate: `${-cloudOffset}px 0px`,
          opacity: interpolate(progress, [0, 0.8, 1], [0.78, 0.56, 0.36], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <svg
          width={CLOUD_TILE_WIDTH * 2}
          height={540}
          viewBox={`0 0 ${CLOUD_TILE_WIDTH * 2} 540`}
        >
          <defs>
            <linearGradient id="cloud-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={cloudBodyColor} stopOpacity={0.55} />
              <stop offset="72%" stopColor={cloudBodyColor} stopOpacity={0.35} />
              <stop offset="100%" stopColor={cloudRimColor} stopOpacity={0.78} />
            </linearGradient>
          </defs>
          {[0, CLOUD_TILE_WIDTH].map((offsetX) => (
            <g key={offsetX} transform={`translate(${offsetX}, 0)`}>
              <path
                d="M 80 230 C 170 198, 290 196, 410 218 C 490 202, 590 210, 665 232 C 530 242, 230 246, 80 230 Z"
                fill="url(#cloud-grad)"
              />
              <path
                d="M 520 328 C 650 302, 810 302, 955 322 C 1045 312, 1150 318, 1230 335 C 1010 344, 710 346, 520 328 Z"
                fill="url(#cloud-grad)"
                opacity={0.85}
              />
              <path
                d="M 1110 195 C 1225 168, 1380 170, 1510 192 C 1615 182, 1740 190, 1840 210 C 1640 218, 1320 218, 1110 195 Z"
                fill="url(#cloud-grad)"
                opacity={0.75}
              />
              <path
                d="M 1420 385 C 1540 368, 1710 370, 1885 388 C 1730 398, 1540 398, 1420 385 Z"
                fill="url(#cloud-grad)"
                opacity={0.68}
              />
              <path
                d="M 160 395 C 295 378, 435 382, 560 398 C 420 407, 280 407, 160 395 Z"
                fill="url(#cloud-grad)"
                opacity={0.62}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Distant shimmering river / lake reflection ribbon near horizon */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 668,
          width: 1920,
          height: 132,
          background: `linear-gradient(180deg, ${nearShoreColor} 0%, ${horizonColor}cc 18%, ${horizonGlowColor}bb 44%, ${lowerMidColor}88 78%, #1a1128 100%)`,
          opacity: reflectionOpacity,
        }}
      >
        <svg
          width={2400}
          height={132}
          viewBox="0 0 2400 132"
          style={{
            translate: `${-shimmerOffset}px 0px`,
          }}
        >
          {/* Subtle sun-column water reflection glints */}
          {Array.from({ length: 30 }, (_, idx) => {
            const x = idx * 80 + ((idx * 37) % 45);
            const y = 16 + (idx % 6) * 16;
            const w = 36 + (idx % 4) * 32 + kickPunch * 24;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={w}
                height={2.2}
                rx={1.2}
                fill={horizonGlowColor}
                opacity={0.22 + (idx % 3) * 0.14 + kickPunch * 0.24}
              />
            );
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
