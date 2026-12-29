import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  useVideoConfig,
} from "remotion";

type ParallaxForegroundProps = {
  readonly frame: number;
  readonly bpm: number;
  readonly kickPunch: number;
};

// Two catenary spans per 1920px tile (960px per pole spacing)
const POLE_TILE_WIDTH = 1920;
const FENCE_TILE_WIDTH = 960;

export const ParallaxForeground: React.FC<ParallaxForegroundProps> = ({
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

  // Strictly synced to 126 BPM:
  // 1 main power pole passes every 2 beats (960px / (2 beats) = 1008 px/s at 126 BPM)
  // 1 trackside lamp or pole landmark passes every 1 beat!
  const beatsPerSecond = bpm / 60;
  const poleSpeedPxPerSec = (POLE_TILE_WIDTH * beatsPerSecond) / 4;
  const poleOffset = (timeInSeconds * poleSpeedPxPerSec) % POLE_TILE_WIDTH;

  // Ultra-fast foreground embankment fence & ballast markers (2x speed: every half-beat)
  const fenceSpeedPxPerSec = poleSpeedPxPerSec * 1.95;
  const fenceOffset = (timeInSeconds * fenceSpeedPxPerSec) % FENCE_TILE_WIDTH;

  const poleColor = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#140b1d", "#0e0817", "#06050e"],
  );
  const wireColor = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#1e112b", "#140c21", "#0b0918"],
  );
  const lampGlowStrength = interpolate(progress, [0, 0.45, 1], [0.45, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const kickHaloScale = interpolate(kickPunch, [0, 1], [1, 1.38], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      {/* Fast-moving overhead catenary power lines, utility poles & trackside lamps */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: POLE_TILE_WIDTH * 2,
          height: 1080,
          translate: `${-poleOffset}px 0px`,
        }}
      >
        <svg
          width={POLE_TILE_WIDTH * 2}
          height={1080}
          viewBox={`0 0 ${POLE_TILE_WIDTH * 2} 1080`}
        >
          <defs>
            <radialGradient id="sodium-lamp-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff3c4" stopOpacity={0.95} />
              <stop offset="28%" stopColor="#ffae42" stopOpacity={0.62} />
              <stop offset="68%" stopColor="#ff6b35" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#ff6b35" stopOpacity={0} />
            </radialGradient>
            <radialGradient id="sodium-flare-horiz" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe49e" stopOpacity={0.85} />
              <stop offset="45%" stopColor="#ffae42" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#ff6b35" stopOpacity={0} />
            </radialGradient>
          </defs>

          {[0, POLE_TILE_WIDTH].map((tileX) => (
            <g key={tileX} transform={`translate(${tileX}, 0)`}>
              {/* Seamless parabolic sagging overhead power lines (2 spans of 960px each) */}
              {[0, 960].map((spanX) => (
                <g key={spanX} fill="none" stroke={wireColor}>
                  {/* Upper messenger catenary cable */}
                  <path
                    d={`M ${spanX} 214 Q ${spanX + 480} 312, ${spanX + 960} 214`}
                    strokeWidth={3.2}
                    opacity={0.92}
                  />
                  {/* Secondary upper telegraph line */}
                  <path
                    d={`M ${spanX} 262 Q ${spanX + 480} 348, ${spanX + 960} 262`}
                    strokeWidth={2.4}
                    opacity={0.85}
                  />
                  {/* Lower taut contact wire */}
                  <path
                    d={`M ${spanX} 326 Q ${spanX + 480} 366, ${spanX + 960} 326`}
                    strokeWidth={2.8}
                    opacity={0.9}
                  />
                  {/* Parallel lower communication line */}
                  <path
                    d={`M ${spanX} 376 Q ${spanX + 480} 442, ${spanX + 960} 376`}
                    strokeWidth={1.9}
                    opacity={0.75}
                  />
                </g>
              ))}

              {/* Pole 1 (x = 0): Heavy steel rail catenary mast with cross-arm & insulators */}
              <g fill={poleColor}>
                {/* Slight horizontal motion-blur streak behind fast mast */}
                <rect x={-26} y={96} width={52} height={984} opacity={0.14} />
                <rect x={-11} y={92} width={22} height={988} />
                {/* Upper cantilevered gantry arm */}
                <rect x={-86} y={208} width={172} height={11} />
                {/* Diagonal brace strut */}
                <path d="M -11 278 L 62 214 L 74 214 L -11 292 Z" />
                <path d="M 11 278 L -62 214 L -74 214 L 11 292 Z" />
                {/* Lower insulator cross-arm */}
                <rect x={-56} y={322} width={112} height={8} />
                {/* Ceramic insulator bells */}
                <rect x={-76} y={219} width={10} height={16} rx={3} />
                <rect x={66} y={219} width={10} height={16} rx={3} />
                <rect x={-44} y={330} width={9} height={14} rx={3} />
                <rect x={35} y={330} width={9} height={14} rx={3} />
              </g>

              {/* Mid-span trackside sodium-vapor street lamp (x = 480 — hits on the off-beat!) */}
              <g>
                <rect
                  x={474}
                  y={482}
                  width={12}
                  height={598}
                  fill={poleColor}
                />
                <path
                  d="M 476 488 C 476 462, 496 452, 534 452 L 534 462 C 502 462, 488 470, 486 492 Z"
                  fill={poleColor}
                />
                {/* Lamp housing */}
                <ellipse cx={532} cy={460} rx={15} ry={6} fill={poleColor} />
                {/* Warm sodium-vapor lamp halo flare */}
                <circle
                  cx={532}
                  cy={466}
                  r={88 * kickHaloScale}
                  fill="url(#sodium-lamp-glow)"
                  opacity={lampGlowStrength * (0.68 + kickPunch * 0.32)}
                />
                <ellipse
                  cx={532}
                  cy={466}
                  rx={165 * kickHaloScale}
                  ry={18 + kickPunch * 10}
                  fill="url(#sodium-flare-horiz)"
                  opacity={lampGlowStrength * (0.45 + kickPunch * 0.45)}
                />
                <circle
                  cx={532}
                  cy={464}
                  r={6.5}
                  fill="#fff7db"
                  opacity={0.95}
                />
              </g>

              {/* Pole 2 (x = 960): Concrete utility pole with transformer & double cross-arms */}
              <g fill={poleColor}>
                <rect x={934} y={108} width={52} height={972} opacity={0.14} />
                <path d="M 951 105 L 969 105 L 976 1080 L 944 1080 Z" />
                <rect x={896} y={210} width={128} height={10} />
                <rect x={912} y={258} width={96} height={8} />
                <rect x={922} y={322} width={76} height={7} />
                {/* Pole-mounted transformer cylinder */}
                <rect x={968} y={388} width={28} height={58} rx={4} />
              </g>

              {/* Second mid-span trackside lamp + railway signal post (x = 1440) */}
              <g>
                <rect
                  x={1435}
                  y={520}
                  width={11}
                  height={560}
                  fill={poleColor}
                />
                {/* Railway signal head */}
                <rect
                  x={1428}
                  y={496}
                  width={25}
                  height={54}
                  rx={12}
                  fill={poleColor}
                />
                {/* Glowing warm amber signal aspect */}
                <circle
                  cx={1440.5}
                  cy={512}
                  r={32 * kickHaloScale}
                  fill="url(#sodium-lamp-glow)"
                  opacity={lampGlowStrength * (0.6 + kickPunch * 0.35)}
                />
                <circle cx={1440.5} cy={512} r={5.5} fill="#ffdf8e" />
                <circle cx={1440.5} cy={534} r={4.5} fill="#3d1e2b" />
              </g>
            </g>
          ))}
        </svg>
      </div>

      {/* Ultra-fast foreground trackside fence, posts & dark lower embankment (3 tiles cover full 1920px during scroll) */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: FENCE_TILE_WIDTH * 3,
          height: 1080,
          translate: `${-fenceOffset}px 0px`,
        }}
      >
        <svg
          width={FENCE_TILE_WIDTH * 3}
          height={1080}
          viewBox={`0 0 ${FENCE_TILE_WIDTH * 3} 1080`}
        >
          {[0, FENCE_TILE_WIDTH, FENCE_TILE_WIDTH * 2].map((tileX) => (
            <g key={tileX} transform={`translate(${tileX}, 0)`} fill={poleColor}>
              {/* Horizontal fence rails */}
              <rect x={0} y={896} width={FENCE_TILE_WIDTH} height={6} opacity={0.92} />
              <rect x={0} y={932} width={FENCE_TILE_WIDTH} height={5} opacity={0.85} />
              {/* Fast-streaking fence posts */}
              {[0, 160, 320, 480, 640, 800].map((px) => (
                <g key={px}>
                  <rect x={px - 10} y={874} width={34} height={206} opacity={0.18} />
                  <rect x={px} y={870} width={14} height={210} />
                </g>
              ))}
              {/* Fast passing trackside embankment silhouette */}
              <path d="M 0 1080 L 0 966 C 140 950, 290 976, 460 958 C 630 942, 790 974, 960 966 L 960 1080 Z" />
            </g>
          ))}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
