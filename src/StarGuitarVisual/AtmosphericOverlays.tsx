import type React from "react";
import { AbsoluteFill, interpolate } from "remotion";

type ChromaticFilterDefProps = {
  readonly filterId: string;
  readonly shiftPx: number;
};

/**
 * Deterministic SVG RGB chromatic aberration filter.
 * Splits Red left by -shiftPx and Blue right by +shiftPx while keeping Green centered,
 * then recombines via additive screen blending (exact RGB reconstruction with zero darkening).
 */
export const ChromaticFilterDef: React.FC<ChromaticFilterDefProps> = ({
  filterId,
  shiftPx,
}) => {
  return (
    <svg
      width={0}
      height={0}
      style={{ position: "absolute", pointerEvents: "none" }}
      aria-hidden="true"
    >
      <defs>
        <filter
          id={filterId}
          x="-2%"
          y="-2%"
          width="104%"
          height="104%"
          colorInterpolationFilters="sRGB"
        >
          {/* Red channel shifted left */}
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="redOnly"
          />
          <feOffset in="redOnly" dx={-shiftPx} dy={0} result="redShifted" />

          {/* Green channel centered */}
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="greenOnly"
          />

          {/* Blue channel shifted right */}
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blueOnly"
          />
          <feOffset in="blueOnly" dx={shiftPx} dy={0} result="blueShifted" />

          <feBlend in="redShifted" in2="greenOnly" mode="screen" result="rg" />
          <feBlend in="rg" in2="blueShifted" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
};

type AtmosphericOverlaysProps = {
  readonly frame: number;
  readonly kickPunch: number;
  readonly bassEnergy: number;
};

export const AtmosphericOverlays: React.FC<AtmosphericOverlaysProps> = ({
  frame,
  kickPunch,
  bassEnergy,
}) => {
  // Step grain seed at ~30fps cadence (every 2 frames at 60fps) for authentic 35mm cinema texture
  const grainSeed = (Math.floor(frame / 2) % 48) + 1;

  // Warm sunset / magenta glow & brightness flare on kick hits
  const kickGlowOpacity = interpolate(kickPunch, [0, 1], [0.04, 0.36], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle horizontal cyan/warm edge bloom accentuating chromatic aberration on strong kicks
  const chromaEdgeOpacity = interpolate(kickPunch, [0.15, 1], [0, 0.24], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const windowSheenOffset = interpolate(
    Math.sin(frame * 0.012),
    [-1, 1],
    [-18, 18],
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Warm anamorphic kick-hit brightness flare & glow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 74% 46% at 64% 52%, rgba(255, 198, 130, 0.72) 0%, rgba(242, 102, 114, 0.32) 48%, rgba(45, 18, 66, 0) 82%)",
          mixBlendMode: "screen",
          opacity: kickGlowOpacity,
        }}
      />

      {/* Subtle opposing chromatic fringe glow along edges during kick hits */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(255, 86, 108, 0.35) 0%, rgba(255, 86, 108, 0) 14%, rgba(84, 210, 255, 0) 86%, rgba(84, 210, 255, 0.32) 100%)",
          mixBlendMode: "screen",
          opacity: chromaEdgeOpacity,
        }}
      />

      {/* Subtle nostalgic train-window glass reflection & carriage frame vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(112deg, rgba(255, 226, 196, 0) ${38 + windowSheenOffset * 0.2}%, rgba(255, 226, 196, 0.045) ${47 + windowSheenOffset * 0.2}%, rgba(255, 226, 196, 0) ${54 + windowSheenOffset * 0.2}%)`,
        }}
      />

      {/* Cinematic lens & train window corner vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 92% 88% at 50% 50%, rgba(0, 0, 0, 0) 56%, rgba(8, 4, 16, 0.36) 84%, rgba(5, 2, 12, 0.72) 100%)",
          opacity: 0.9 - bassEnergy * 0.14,
        }}
      />

      {/* Soft deterministic 35mm analog film grain overlay */}
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{
          position: "absolute",
          inset: 0,
          mixBlendMode: "overlay",
          opacity: 0.14,
        }}
      >
        <defs>
          <filter id="analog-film-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves={2}
              seed={grainSeed}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect
          width={1920}
          height={1080}
          filter="url(#analog-film-grain)"
        />
      </svg>
    </AbsoluteFill>
  );
};
