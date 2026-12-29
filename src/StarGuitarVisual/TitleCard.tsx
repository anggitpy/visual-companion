import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadDisplay } from "@remotion/google-fonts/SpaceGrotesk";
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const { fontFamily: displayFont } = loadDisplay("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

const { fontFamily: monoFont } = loadMono("normal", {
  weights: ["400", "500"],
  subsets: ["latin"],
});

type TitleCardProps = {
  readonly title: string;
  readonly subtitle: string;
  readonly bpm: number;
};

/**
 * Minimal, retro-styled track title card.
 * Fades in cleanly at the start (0.2s -> 1.1s) and fades out after 4 seconds (3.2s -> 4.0s).
 */
export const TitleCard: React.FC<TitleCardProps> = ({
  title,
  subtitle,
  bpm,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Do not mount DOM after 4.2s to keep later frames lean
  if (frame > 4.2 * fps) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "flex-start",
        paddingLeft: 112,
        paddingBottom: 78,
        pointerEvents: "none",
      }}
    >
      <Interactive.Div
        name="Retro Track Title Card"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          opacity: interpolate(
            frame,
            [0.2 * fps, 1.1 * fps, 3.2 * fps, 4 * fps],
            [0, 1, 1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            },
          ),
          translate: interpolate(
            frame,
            [0.2 * fps, 1.1 * fps, 3.2 * fps, 4 * fps],
            ["0px 18px", "0px 0px", "0px 0px", "0px -10px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          ),
        }}
      >
        {/* Minimal retro catalog / side tag */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: monoFont,
            fontSize: 20,
            letterSpacing: "0.26em",
            textTransform: "uppercase",
            color: "rgba(255, 224, 178, 0.85)",
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              borderRadius: "50%",
              backgroundColor: "#ff9b5e",
              boxShadow: "0 0 14px rgba(255, 155, 94, 0.9)",
            }}
          />
          <span>SIDE A · {bpm} BPM</span>
        </div>

        {/* Main retro track title */}
        <Interactive.Div
          name="Track Title"
          style={{
            fontFamily: displayFont,
            fontSize: 92,
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#fff4e4",
            textShadow:
              "0 4px 28px rgba(255, 128, 86, 0.42), 0 2px 10px rgba(12, 6, 24, 0.65)",
          }}
        >
          {title}
        </Interactive.Div>

        {/* Retro hairline rule */}
        <div
          style={{
            height: 2,
            background:
              "linear-gradient(90deg, rgba(255, 214, 158, 0.95) 0%, rgba(255, 146, 114, 0.55) 68%, rgba(255, 146, 114, 0) 100%)",
            width: interpolate(frame, [0.35 * fps, 1.25 * fps], [0, 520], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        />

        {/* Subtitle / line stamp */}
        <Interactive.Div
          name="Track Subtitle"
          style={{
            fontFamily: monoFont,
            fontSize: 22,
            fontWeight: 400,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "rgba(255, 234, 212, 0.78)",
          }}
        >
          {subtitle}
        </Interactive.Div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};
