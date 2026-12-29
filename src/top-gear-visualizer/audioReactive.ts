import { type AudioData, visualizeAudio } from "@remotion/media-utils";
import { interpolate } from "remotion";
import type { SectionMetrics } from "./timelineConfig";

export type BeatReactiveMetrics = {
  /** Continuous beat count at track BPM */
  readonly beatFloat: number;
  /** Phase within current beat in [0, 1) */
  readonly beatPhase: number;
  /** Current 4/4 bar index */
  readonly barIndex: number;
  /** Beat index within bar (0, 1, 2, 3) */
  readonly beatInBar: number;
  /** Crisp decaying pulse on every 125 BPM beat in [0, 1] */
  readonly beatPulse: number;
  /** Strong downbeat flash (beat 1 of each bar, boosted on drops) in [0, 1] */
  readonly downbeatFlash: number;
  /** Low-end bass/kick energy in [0, 1] */
  readonly bassEnergy: number;
  /** Mid-range synth/vocal energy in [0, 1] */
  readonly midEnergy: number;
  /** High-end shimmer/hi-hat energy in [0, 1] */
  readonly highEnergy: number;
  /** 10 normalized equalizer bar heights in [0, 1] for the retro HUD */
  readonly eqBars: readonly number[];
  /** True when live FFT audio data is driving the visualizer */
  readonly usingLiveAudio: boolean;
};

const EQ_BAR_COUNT = 10;
const FFT_SAMPLES = 128;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * Computes deterministic 125 BPM procedural spectrum & beat metrics,
 * seamlessly enhanced with real FFT spectrum data when AudioData is available.
 */
export const computeBeatReactiveMetrics = ({
  frame,
  fps,
  bpm,
  sectionMetrics,
  audioData,
  dataOffsetInSeconds = 0,
}: {
  readonly frame: number;
  readonly fps: number;
  readonly bpm: number;
  readonly sectionMetrics: SectionMetrics;
  readonly audioData: AudioData | null;
  readonly dataOffsetInSeconds?: number;
}): BeatReactiveMetrics => {
  const timeSec = Math.max(0, frame) / fps;
  const beatsPerSec = bpm / 60;
  const beatFloat = timeSec * beatsPerSec;
  const beatIndex = Math.floor(beatFloat);
  const beatPhase = beatFloat - beatIndex;
  const barIndex = Math.floor(beatIndex / 4);
  const beatInBar = ((beatIndex % 4) + 4) % 4;

  const { section, turbo, shimmer } = sectionMetrics;

  // Section energy scale for the procedural 125 BPM engine
  const sectionDrive =
    section.kind === "drop"
      ? 1.0
      : section.kind === "buildup"
        ? 0.72 + sectionMetrics.sectionProgress * 0.28
        : section.kind === "verse"
          ? 0.76
          : section.kind === "breakdown"
            ? 0.48
            : section.kind === "intro"
              ? 0.35 + sectionMetrics.sectionProgress * 0.35
              : 0.5 * (1 - sectionMetrics.sectionProgress * 0.6);

  // Crisp beat decay curve (1.0 at beat onset -> sharp decay to 0)
  const rawBeatDecay = Math.pow(1 - beatPhase, 3.0);
  const downbeatBoost = beatInBar === 0 ? 1.18 : beatInBar === 2 ? 1.05 : 0.92;
  const proceduralBeatPulse = clamp01(
    rawBeatDecay * downbeatBoost * (0.45 + sectionDrive * 0.55),
  );

  // Offbeat 8th-note hi-hat / bass bounce
  const eighthPhase = (beatFloat * 2) % 1;
  const offbeatBounce = Math.pow(1 - eighthPhase, 2.4);

  // Downbeat flash strictly on beat 0 of every bar (or double-time on peak turbo)
  const isBarDownbeat = beatInBar === 0;
  const downbeatDecay = isBarDownbeat ? Math.pow(1 - beatPhase, 4.2) : 0;
  const downbeatFlash = clamp01(downbeatDecay * (0.35 + turbo * 0.65));

  // Procedural 10-band spectrum (musical big-beat contour with lively inter-beat synth energy)
  const proceduralEq: number[] = [];
  for (let i = 0; i < EQ_BAR_COUNT; i++) {
    const norm = i / (EQ_BAR_COUNT - 1);
    let band = 0;
    if (i <= 2) {
      // Sub-bass & kick punch + driving offbeat bassline
      const kick = Math.pow(1 - beatPhase, 2.2 + i * 0.35);
      band = (0.34 + kick * 0.56 + offbeatBounce * 0.22) * (0.45 + sectionDrive * 0.55);
    } else if (i <= 5) {
      // Snare on 2 & 4 + lush euphoric synth chord pads
      const snareHit =
        beatInBar === 1 || beatInBar === 3
          ? Math.pow(1 - beatPhase, 2.2)
          : 0.32 * offbeatBounce;
      const padWave =
        0.5 + 0.5 * Math.sin(beatFloat * Math.PI * 0.75 + i * 1.15);
      band =
        (0.32 + snareHit * 0.45 + padWave * 0.36) *
        (0.5 + sectionDrive * 0.5);
    } else {
      // 16th-note arpeggio shimmer & hi-hats
      const arpWave =
        0.5 + 0.5 * Math.sin(beatFloat * Math.PI * 2 + i * 1.35);
      const hat = Math.pow(1 - ((beatFloat * 4) % 1), 2.0);
      band =
        (0.24 + arpWave * 0.46 + hat * 0.32 + shimmer * 0.24) *
        (0.48 + sectionDrive * 0.52) *
        (1.06 - norm * 0.14);
    }
    proceduralEq.push(clamp01(band));
  }

  // If live audioData is loaded via @remotion/media-utils, blend live FFT spectrum!
  if (audioData) {
    const safeFrame = Math.max(0, frame);
    const spectrum = visualizeAudio({
      fps,
      frame: safeFrame,
      audioData,
      numberOfSamples: FFT_SAMPLES,
      optimizeFor: "speed",
      dataOffsetInSeconds,
    });

    const prevSpectrum = visualizeAudio({
      fps,
      frame: Math.max(0, safeFrame - 2),
      audioData,
      numberOfSamples: FFT_SAMPLES,
      optimizeFor: "speed",
      dataOffsetInSeconds,
    });

    // Low bins (0..5) -> bass & kick
    const rawBass =
      (spectrum[0] * 1.2 +
        spectrum[1] * 1.35 +
        spectrum[2] * 1.2 +
        spectrum[3] * 0.9 +
        spectrum[4] * 0.55) /
      5.2;
    const prevBass =
      (prevSpectrum[0] * 1.2 +
        prevSpectrum[1] * 1.35 +
        prevSpectrum[2] * 1.2 +
        prevSpectrum[3] * 0.9 +
        prevSpectrum[4] * 0.55) /
      5.2;
    const bassTransient = Math.max(0, rawBass - prevBass * 0.8);

    const bassEnergy = interpolate(rawBass, [0.04, 0.38], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const transientPunch = interpolate(bassTransient, [0.015, 0.18], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    let midSum = 0;
    for (let i = 6; i < 26; i++) {
      midSum += spectrum[i];
    }
    const midEnergy = interpolate(midSum / 20, [0.012, 0.18], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    let highSum = 0;
    for (let i = 26; i < 64; i++) {
      highSum += spectrum[i];
    }
    const highEnergy = interpolate(highSum / 38, [0.004, 0.08], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    // Map logarithmic frequency bands to 10 crisp retro LED bars
    const bandEdges = [0, 2, 4, 7, 11, 16, 23, 32, 44, 60, 84];
    const eqBars: number[] = [];
    for (let b = 0; b < EQ_BAR_COUNT; b++) {
      const lo = bandEdges[b];
      const hi = bandEdges[b + 1];
      let sum = 0;
      for (let k = lo; k < hi; k++) {
        sum += spectrum[k] ?? 0;
      }
      const avg = sum / Math.max(1, hi - lo);
      // Gentle perceptual boost for upper frequencies so all 10 bars dance cleanly
      const freqBoost = 1 + b * 0.42;
      const scaled = clamp01(Math.pow(avg * 3.1 * freqBoost, 0.72));
      // Blend 80% live FFT + 20% 125 BPM rhythmic floor for arcade crispness
      eqBars.push(clamp01(scaled * 0.8 + proceduralEq[b] * 0.2));
    }

    const blendedBeatPulse = clamp01(
      proceduralBeatPulse * 0.45 +
        bassEnergy * 0.35 +
        transientPunch * 0.42,
    );

    return {
      beatFloat,
      beatPhase,
      barIndex,
      beatInBar,
      beatPulse: blendedBeatPulse,
      downbeatFlash: clamp01(downbeatFlash * (0.7 + bassEnergy * 0.4)),
      bassEnergy,
      midEnergy,
      highEnergy,
      eqBars,
      usingLiveAudio: true,
    };
  }

  // Procedural 125 BPM fallback (clean, musical, zero external dependencies)
  const bassEnergy = clamp01(
    (0.22 + rawBeatDecay * 0.78) * sectionDrive,
  );
  const midEnergy = clamp01(
    (0.25 + offbeatBounce * 0.45 + 0.3 * Math.sin(beatFloat * 0.5) ** 2) *
      (0.5 + sectionDrive * 0.5),
  );
  const highEnergy = clamp01(
    (0.2 + Math.pow(1 - ((beatFloat * 4) % 1), 2.2) * 0.55 + shimmer * 0.3) *
      (0.45 + sectionDrive * 0.55),
  );

  return {
    beatFloat,
    beatPhase,
    barIndex,
    beatInBar,
    beatPulse: proceduralBeatPulse,
    downbeatFlash,
    bassEnergy,
    midEnergy,
    highEnergy,
    eqBars: proceduralEq,
    usingLiveAudio: false,
  };
};
