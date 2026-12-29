import type React from "react";
import type { BeatReactiveMetrics } from "./audioReactive";
import type { TrackState } from "./timelineConfig";

export type CarSpriteProps = {
  readonly frame: number;
  readonly trackState: TrackState;
  readonly beatMetrics: BeatReactiveMetrics;
};

/**
 * 16-Bit SNES Rear-View Sports Car (Top Gear / OutRun inspired).
 * Drawn on a crisp 80x50 integer pixel grid with shapeRendering="crispEdges"
 * and scaled cleanly to 480x300 (6px per sprite pixel).
 */
export const CarSprite: React.FC<CarSpriteProps> = ({
  frame,
  trackState,
  beatMetrics,
}) => {
  const { roadCurve, roadZ, turbo, paletteShift, section } = trackState;
  const { beatPulse, bassEnergy } = beatMetrics;

  // Discrete pixel-step cabin shift for authentic 5-frame SNES steering bank
  const cabinShift = Math.round(roadCurve * 2.2);
  // Subtle chassis lateral drift and roll angle matching road curvature
  const lateralOffsetPx = Math.round(roadCurve * 44);
  const tiltDeg = roadCurve * 3.8;

  // Tiny deterministic suspension rumble + 125 BPM beat kick bounce
  const rumbleY =
    Math.sin(roadZ * 3.1) * (0.9 + turbo * 0.9) -
    beatPulse * 4.5;

  // Tire tread scroll phase (3 discrete pixel states for fast spinning rubber)
  const treadPhase = ((Math.floor(roadZ * 1.4) % 3) + 3) % 3;

  // Tail/brake lights glow brighter on sharp corners, breakdowns, and beat kicks
  const isBraking =
    section.kind === "breakdown" ||
    section.kind === "outro" ||
    Math.abs(roadCurve) > 0.58;
  const tailGlow = Math.min(
    1,
    0.58 + (isBraking ? 0.35 : 0) + beatPulse * 0.25,
  );

  // Twin exhaust flame length & flicker synced to 125 BPM beats + Turbo Boost
  const flameFlicker = frame % 2 === 0 ? 1 : 0.82;
  const baseFlameLen = 3 + beatPulse * 5 + bassEnergy * 2.5 + turbo * 7;
  const flameLen = Math.max(2, Math.round(baseFlameLen * flameFlicker));
  const isNitro = turbo > 0.42;

  // Exhaust palette transitions from warm orange/gold -> electric cyan/white on drops
  const flameOuter = isNitro ? "#ff2ed1" : "#ff4800";
  const flameMid = isNitro ? "#2af8ff" : "#ffb703";
  const flameCore = "#ffffff";

  // Subtle metallic highlight tint shifts toward neon magenta-cyan on drops
  const bodyHighlight = paletteShift > 0.5 ? "#ff70b8" : "#ff5a6e";
  const glassTint = paletteShift > 0.5 ? "#293368" : "#221a48";
  const glassGlint = paletteShift > 0.5 ? "#66f7ff" : "#ffd28a";

  // Drift sparks on sharp high-speed turbo corners
  const showSparks = turbo > 0.45 && Math.abs(roadCurve) > 0.46;
  const sparkSide = roadCurve > 0 ? 1 : -1;
  const sparkFrame = frame % 4;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        // Safely above Instagram Reels / TikTok bottom overlay zone (~400px margin)
        bottom: 405,
        width: 480,
        height: 300,
        marginLeft: -240,
        translate: `${lateralOffsetPx}px ${Math.round(rumbleY)}px`,
        rotate: `${tiltDeg.toFixed(2)}deg`,
        pointerEvents: "none",
      }}
    >
      <svg
        width={480}
        height={300}
        viewBox="0 0 80 50"
        shapeRendering="crispEdges"
        style={{
          display: "block",
          overflow: "visible",
          imageRendering: "pixelated",
        }}
      >
        {/* Ground contact shadow under chassis */}
        <rect x={8} y={37} width={64} height={4} fill="rgba(7,3,18,0.68)" />
        <rect x={12} y={41} width={56} height={2} fill="rgba(7,3,18,0.45)" />

        {/* Subtle neon underglow on asphalt during Turbo Boost */}
        {turbo > 0.25 && (
          <rect
            x={14}
            y={38}
            width={52}
            height={2}
            fill={`rgba(44,248,255,${(turbo * (0.28 + beatPulse * 0.28)).toFixed(2)})`}
          />
        )}

        {/* Rear wide slick tires (left & right) */}
        <g>
          {/* Left tire */}
          <rect x={10} y={26} width={12} height={13} fill="#14111f" />
          <rect x={11} y={27} width={10} height={11} fill="#1f1b2e" />
          <rect
            x={11}
            y={28 + treadPhase * 2}
            width={10}
            height={1}
            fill="#342e4a"
          />
          <rect
            x={11}
            y={33 + treadPhase}
            width={10}
            height={1}
            fill="#342e4a"
          />

          {/* Right tire */}
          <rect x={58} y={26} width={12} height={13} fill="#14111f" />
          <rect x={59} y={27} width={10} height={11} fill="#1f1b2e" />
          <rect
            x={59}
            y={28 + treadPhase * 2}
            width={10}
            height={1}
            fill="#342e4a"
          />
          <rect
            x={59}
            y={33 + treadPhase}
            width={10}
            height={1}
            fill="#342e4a"
          />
        </g>

        {/* Lower rear aerodynamic diffuser & bumper */}
        <rect x={16} y={31} width={48} height={6} fill="#181228" />
        <rect x={19} y={32} width={42} height={4} fill="#251d3a" />
        {/* Diffuser vertical fins */}
        <rect x={33} y={32} width={2} height={5} fill="#120d1f" />
        <rect x={39} y={32} width={2} height={5} fill="#120d1f" />
        <rect x={45} y={32} width={2} height={5} fill="#120d1f" />

        {/* Twin metallic exhaust pipes */}
        <rect x={23} y={33} width={6} height={3} fill="#6c758d" />
        <rect x={24} y={34} width={4} height={2} fill="#0e0a18" />
        <rect x={51} y={33} width={6} height={3} fill="#6c758d" />
        <rect x={52} y={34} width={4} height={2} fill="#0e0a18" />

        {/* Main sculpted wide rear fenders & bumper */}
        <rect x={11} y={24} width={58} height={8} fill="#9e1028" />
        <rect x={10} y={22} width={60} height={6} fill="#d91834" />
        <rect x={12} y={19} width={56} height={4} fill="#ee2440" />
        {/* Sunset specular highlight strip along upper fender edge */}
        <rect x={13} y={18} width={54} height={1} fill={bodyHighlight} />

        {/* Side air intake strakes (Testarossa / Top Gear signature) */}
        <rect x={11} y={25} width={4} height={1} fill="#5e0818" />
        <rect x={11} y={27} width={5} height={1} fill="#5e0818" />
        <rect x={65} y={25} width={4} height={1} fill="#5e0818" />
        <rect x={64} y={27} width={5} height={1} fill="#5e0818" />

        {/* Dark slatted rear tail-panel grille */}
        <rect x={14} y={21} width={52} height={5} fill="#1b0e20" />
        <rect x={28} y={22} width={24} height={1} fill="#361e38" />
        <rect x={28} y={24} width={24} height={1} fill="#361e38" />

        {/* Center license plate / Top Gear badge */}
        <rect x={35} y={27} width={10} height={4} fill="#ffe169" />
        <rect x={36} y={28} width={8} height={2} fill="#1a122e" />
        <rect x={37} y={28} width={2} height={1} fill="#ffd166" />
        <rect x={41} y={28} width={2} height={1} fill="#ffd166" />

        {/* Glowing Red Tail & Brake Lights (with pixel bloom) */}
        <g>
          {/* Subtle tail-light glow halo */}
          <rect
            x={13}
            y={20}
            width={16}
            height={7}
            fill={`rgba(255,42,68,${(tailGlow * 0.36).toFixed(2)})`}
          />
          <rect
            x={51}
            y={20}
            width={16}
            height={7}
            fill={`rgba(255,42,68,${(tailGlow * 0.36).toFixed(2)})`}
          />

          {/* Left tail cluster */}
          <rect x={15} y={22} width={12} height={3} fill="#ff1e38" />
          <rect
            x={16}
            y={23}
            width={7}
            height={1}
            fill={isBraking ? "#fff0f3" : "#ff8fa3"}
          />
          <rect x={24} y={22} width={3} height={3} fill="#ffaa22" />

          {/* Right tail cluster */}
          <rect x={53} y={22} width={12} height={3} fill="#ff1e38" />
          <rect
            x={57}
            y={23}
            width={7}
            height={1}
            fill={isBraking ? "#fff0f3" : "#ff8fa3"}
          />
          <rect x={53} y={22} width={3} height={3} fill="#ffaa22" />
        </g>

        {/* Upper cabin & roof (shifts horizontally on pixel grid to show steering bank!) */}
        <g transform={`translate(${cabinShift}, 0)`}>
          {/* Side mirrors */}
          <rect x={17} y={13} width={4} height={2} fill="#b8142e" />
          <rect x={18} y={13} width={3} height={1} fill={bodyHighlight} />
          <rect x={59} y={13} width={4} height={2} fill="#b8142e" />
          <rect x={59} y={13} width={3} height={1} fill={bodyHighlight} />

          {/* Rear window pillars & fastback silhouette */}
          <rect x={20} y={13} width={40} height={6} fill="#c81632" />
          <rect x={23} y={9} width={34} height={5} fill="#d91834" />
          <rect x={26} y={7} width={28} height={3} fill="#ee2440" />
          <rect x={28} y={6} width={24} height={1} fill={bodyHighlight} />

          {/* Louvered rear windshield glass */}
          <rect x={25} y={9} width={30} height={7} fill={glassTint} />
          {/* Louver slats */}
          <rect x={26} y={11} width={28} height={1} fill="#140d28" />
          <rect x={25} y={13} width={30} height={1} fill="#140d28" />
          <rect x={25} y={15} width={30} height={1} fill="#140d28" />
          {/* Diagonal sunset / cyan sky reflection across rear glass */}
          <rect x={29} y={9} width={5} height={1} fill={glassGlint} />
          <rect x={27} y={10} width={5} height={1} fill={glassGlint} />
          <rect x={44} y={10} width={6} height={1} fill={glassGlint} />
          <rect x={42} y={12} width={5} height={1} fill={glassGlint} />
        </g>

        {/* Iconic Wide Rear Spoiler Wing */}
        <g transform={`translate(${Math.round(cabinShift * 0.5)}, 0)`}>
          {/* Wing struts & trunk shadow */}
          <rect x={22} y={16} width={3} height={3} fill="#5e091a" />
          <rect x={55} y={16} width={3} height={3} fill="#5e091a" />
          <rect x={15} y={17} width={50} height={1} fill="rgba(16,4,22,0.5)" />
          {/* Spoiler blade */}
          <rect x={12} y={14} width={56} height={3} fill="#c41430" />
          <rect x={11} y={13} width={58} height={2} fill="#ef233c" />
          <rect x={12} y={13} width={56} height={1} fill={bodyHighlight} />
          {/* Wing endplates */}
          <rect x={11} y={13} width={2} height={4} fill="#8a0d22" />
          <rect x={67} y={13} width={2} height={4} fill="#8a0d22" />
        </g>

        {/* Twin Beat-Pulsing Exhaust / Nitro Flames */}
        <g>
          {/* Left exhaust jet */}
          <rect
            x={23}
            y={36}
            width={6}
            height={Math.max(2, Math.round(flameLen * 0.72))}
            fill={flameOuter}
          />
          <rect
            x={24}
            y={36}
            width={4}
            height={flameLen}
            fill={flameMid}
          />
          <rect
            x={25}
            y={36}
            width={2}
            height={Math.max(2, Math.round(flameLen * 0.55))}
            fill={flameCore}
          />
          {isNitro && (
            <rect
              x={25}
              y={36 + flameLen}
              width={2}
              height={2}
              fill="#2af8ff"
            />
          )}

          {/* Right exhaust jet */}
          <rect
            x={51}
            y={36}
            width={6}
            height={Math.max(2, Math.round(flameLen * 0.72))}
            fill={flameOuter}
          />
          <rect
            x={52}
            y={36}
            width={4}
            height={flameLen}
            fill={flameMid}
          />
          <rect
            x={53}
            y={36}
            width={2}
            height={Math.max(2, Math.round(flameLen * 0.55))}
            fill={flameCore}
          />
          {isNitro && (
            <rect
              x={53}
              y={36 + flameLen}
              width={2}
              height={2}
              fill="#2af8ff"
            />
          )}
        </g>

        {/* High-speed cornering pixel sparks behind outside tire */}
        {showSparks && (
          <g>
            {sparkSide > 0 ? (
              <>
                <rect x={8 - sparkFrame} y={37} width={2} height={1} fill="#fff3b0" />
                <rect x={6 - sparkFrame * 2} y={35} width={1} height={1} fill="#38f6ff" />
                <rect x={9 - sparkFrame} y={39} width={1} height={1} fill="#ff48b0" />
              </>
            ) : (
              <>
                <rect x={70 + sparkFrame} y={37} width={2} height={1} fill="#fff3b0" />
                <rect x={73 + sparkFrame * 2} y={35} width={1} height={1} fill="#38f6ff" />
                <rect x={70 + sparkFrame} y={39} width={1} height={1} fill="#ff48b0" />
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
