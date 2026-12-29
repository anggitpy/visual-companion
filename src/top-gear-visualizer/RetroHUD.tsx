import { loadFont } from "@remotion/google-fonts/PressStart2P";
import type React from "react";
import { interpolate, spring } from "remotion";
import type { BeatReactiveMetrics } from "./audioReactive";
import {
  DEFAULT_TIMELINE_SECTIONS,
  type SectionKind,
  type SongSection,
  type TrackState,
} from "./timelineConfig";

const { fontFamily: PIXEL_FONT } = loadFont("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

export type RetroHUDProps = {
  readonly frame: number;
  readonly fps: number;
  readonly bpm: number;
  readonly trackState: TrackState;
  readonly beatMetrics: BeatReactiveMetrics;
  readonly sections?: readonly SongSection[];
  readonly totalDurationSec: number;
};

const formatArcadeTime = (seconds: number): string => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
};

const getSectionAccent = (kind: SectionKind): string => {
  switch (kind) {
    case "drop":
      return "#30f8ff";
    case "buildup":
      return "#ff4dd2";
    case "verse":
      return "#ffbe3b";
    case "breakdown":
      return "#b388ff";
    case "intro":
      return "#ff9e5e";
    case "outro":
      return "#8c7ae6";
  }
};

export const RetroHUD: React.FC<RetroHUDProps> = ({
  frame,
  fps,
  bpm,
  trackState,
  beatMetrics,
  sections = DEFAULT_TIMELINE_SECTIONS,
  totalDurationSec,
}) => {
  const timeSec = frame / fps;
  const { section, speedKmh, rpm, turbo, trackProgress, lap, totalLaps, dropElapsedSec } =
    trackState;
  const { beatPulse, eqBars } = beatMetrics;

  const isDrop = section.kind === "drop";
  const accentColor = getSectionAccent(section.kind);
  const displaySpeed = Math.round(speedKmh + beatPulse * (isDrop ? 6 : 2));
  const effectiveRpm = Math.min(1, rpm + beatPulse * 0.08);
  const rpmSegments = 14;
  const activeRpmSegments = Math.round(effectiveRpm * rpmSegments);

  // Brief classic arcade ">> TURBO BOOST <<" callout on fresh drop downbeats
  const showTurboBanner = dropElapsedSec !== null && dropElapsedSec < 3.1;
  const dropFrame = dropElapsedSec !== null ? Math.round(dropElapsedSec * fps) : 0;
  const bannerScale = showTurboBanner
    ? spring({
        frame: dropFrame,
        fps,
        config: { damping: 14, stiffness: 220, mass: 0.6 },
      })
    : 0;
  const bannerOpacity =
    showTurboBanner && dropElapsedSec !== null
      ? interpolate(dropElapsedSec, [0, 0.12, 2.5, 3.1], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;
  const bannerBlink = frame % 8 < 5 ? 1 : 0.72;

  return (
    <div
      style={{
        position: "absolute",
        // Portrait-safe top zone (below status bar / Reels header, clear of right-side icons)
        top: 146,
        left: 44,
        right: 44,
        fontFamily: PIXEL_FONT,
        color: "#fff8eb",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      {/* Main 16-Bit Beveled Arcade HUD Frame */}
      <div
        style={{
          backgroundColor: "rgba(12, 6, 32, 0.8)",
          border: `4px solid ${isDrop ? "#30f8ff" : "#ff4d94"}`,
          boxShadow: `0 0 0 4px #120826, inset 0 0 0 4px rgba(255,255,255,0.08)`,
          padding: "18px 22px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {/* ROW 1: BPM + Section Mode Pill | LAP & TIME */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* Beat-pulsing pixel LED */}
            <div
              style={{
                width: 14,
                height: 14,
                backgroundColor: beatPulse > 0.35 ? accentColor : "#3a255e",
                border: "2px solid #ffffff",
              }}
            />
            <span
              style={{
                fontSize: 18,
                letterSpacing: 1,
                color: "#ffd166",
                textShadow: "3px 3px 0 #1b0a33",
              }}
            >
              BPM {bpm}
            </span>
            <span
              style={{
                fontSize: 12,
                padding: "5px 10px",
                backgroundColor: isDrop
                  ? "rgba(48, 248, 255, 0.22)"
                  : "rgba(255, 77, 148, 0.18)",
                border: `2px solid ${accentColor}`,
                color: accentColor,
                letterSpacing: 1,
              }}
            >
              {section.label}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              fontSize: 15,
              textShadow: "3px 3px 0 #1b0a33",
            }}
          >
            <span style={{ color: "#ff79c6" }}>
              LAP {lap}/{totalLaps}
            </span>
            <span style={{ color: "#ffffff" }}>
              {formatArcadeTime(timeSec)}
            </span>
          </div>
        </div>

        {/* ROW 2: SPEED Readout | Segmented RPM Meter | 10-Band Beat Equalizer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 20,
            paddingTop: 2,
          }}
        >
          {/* SPEED Counter */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 210 }}>
            <span
              style={{
                fontSize: 11,
                color: "#a892d6",
                letterSpacing: 1.5,
              }}
            >
              SPEED
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span
                style={{
                  fontSize: 38,
                  lineHeight: 1,
                  color: isDrop ? "#30f8ff" : "#fff5cc",
                  textShadow: isDrop
                    ? "4px 4px 0 #b5179e"
                    : "4px 4px 0 #661045",
                }}
              >
                {String(displaySpeed).padStart(3, "0")}
              </span>
              <span
                style={{
                  fontSize: 13,
                  color: "#ffbe3b",
                }}
              >
                KM/H
              </span>
            </div>
          </div>

          {/* Segmented 16-Bit RPM / NITRO Bar */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                letterSpacing: 1,
              }}
            >
              <span style={{ color: "#a892d6" }}>
                {isDrop ? "NITRO" : "RPM"}
              </span>
              <span style={{ color: accentColor }}>
                {isDrop ? "MAX!" : `${Math.round(effectiveRpm * 9.5)}K`}
              </span>
            </div>
            <div style={{ display: "flex", gap: 4, height: 26, alignItems: "flex-end" }}>
              {Array.from({ length: rpmSegments }).map((_, idx) => {
                const lit = idx < activeRpmSegments;
                const ratio = idx / (rpmSegments - 1);
                let segColor = "#38e882";
                if (ratio > 0.78) {
                  segColor = isDrop ? "#30f8ff" : "#ff2a6d";
                } else if (ratio > 0.52) {
                  segColor = "#ff9f1c";
                } else if (ratio > 0.28) {
                  segColor = "#ffe14d";
                }

                // Classic rising staircase height
                const barH = Math.round(12 + ratio * 14);
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      height: barH,
                      backgroundColor: lit ? segColor : "rgba(70, 50, 110, 0.45)",
                      border: lit ? "2px solid rgba(255,255,255,0.35)" : "2px solid rgba(20,10,40,0.6)",
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* 10-Band 125 BPM Pixel Equalizer */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              width: 196,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                color: "#a892d6",
              }}
            >
              <span>EQ</span>
              <span style={{ color: "#ffd166" }}>16-BIT</span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 4,
                height: 44,
                backgroundColor: "rgba(7, 3, 18, 0.72)",
                padding: "4px 5px",
                border: "2px solid rgba(168, 146, 214, 0.42)",
              }}
            >
              {eqBars.map((val, i) => {
                const blocks = 6;
                const litBlocks = Math.max(1, Math.min(blocks, Math.round(val * blocks)));
                return (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: "100%",
                      display: "flex",
                      flexDirection: "column-reverse",
                      gap: 2,
                    }}
                  >
                    {Array.from({ length: blocks }).map((__, b) => {
                      const active = b < litBlocks;
                      const col =
                        b >= 5
                          ? "#ffffff"
                          : b >= 4
                            ? "#30f8ff"
                            : b >= 2
                              ? "#ff4dd2"
                              : "#ffb703";
                      return (
                        <div
                          key={b}
                          style={{
                            width: "100%",
                            height: 4,
                            backgroundColor: active
                              ? col
                              : "rgba(44, 28, 78, 0.4)",
                          }}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ROW 3: Mini 16-Bit Track Progress Bar / Section Minimap */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 10,
              color: "#a892d6",
              letterSpacing: 1,
            }}
          >
            <span>STAGE: NEON SUNSET HIGHWAY</span>
            <span>{Math.round(trackProgress * 100)}%</span>
          </div>
          <div
            style={{
              position: "relative",
              height: 16,
              backgroundColor: "#0c061f",
              border: "2px solid #6b4fa8",
              display: "flex",
              overflow: "hidden",
            }}
          >
            {/* Color-coded section map segments */}
            {sections.map((sec) => {
              const dur = Math.max(0, sec.endSec - sec.startSec);
              const widthPct = (dur / Math.max(1, totalDurationSec)) * 100;
              return (
                <div
                  key={sec.id}
                  style={{
                    width: `${widthPct}%`,
                    height: "100%",
                    backgroundColor: getSectionAccent(sec.kind),
                    opacity: sec.id === section.id ? 0.92 : 0.32,
                    borderRight: "2px solid #0c061f",
                  }}
                />
              );
            })}

            {/* Tiny pixel car marker cruising along the track progress bar */}
            <div
              style={{
                position: "absolute",
                top: 1,
                left: `calc(${(trackProgress * 100).toFixed(2)}% - 8px)`,
                width: 16,
                height: 10,
                backgroundColor: "#ff2a4b",
                border: "2px solid #ffffff",
              }}
            />
          </div>
        </div>
      </div>

      {/* Brief Classic Arcade Turbo Boost Notification on Drop Downbeat */}
      {showTurboBanner && (
        <div
          style={{
            marginTop: 22,
            display: "flex",
            justifyContent: "center",
            opacity: bannerOpacity * bannerBlink,
            scale: `${(0.75 + bannerScale * 0.25).toFixed(3)}`,
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(12, 8, 38, 0.88)",
              border: "4px solid #30f8ff",
              boxShadow: "0 0 0 4px #ff2ed1",
              padding: "12px 24px",
              fontSize: 22,
              letterSpacing: 2,
              color: "#fff8a6",
              textShadow: "3px 3px 0 #d9148a",
            }}
          >
            &gt;&gt; TURBO BOOST &lt;&lt;
          </div>
        </div>
      )}

      {/* Subtle Turbo Active Edge Indicator Pill */}
      {turbo > 0.7 && !showTurboBanner && (
        <div
          style={{
            marginTop: 12,
            display: "flex",
            justifyContent: "center",
            opacity: 0.7 + beatPulse * 0.3,
          }}
        >
          <span
            style={{
              fontSize: 12,
              letterSpacing: 2,
              color: "#30f8ff",
              textShadow: "2px 2px 0 #14082b",
            }}
          >
            ★ OVERDRIVE ACTIVE ★
          </span>
        </div>
      )}
    </div>
  );
};
