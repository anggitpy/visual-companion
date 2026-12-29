import { type AudioData, visualizeAudio } from "@remotion/media-utils";
import { interpolate } from "remotion";

export type AudioMetrics = {
  /** Smoothed low-frequency (bass/kick) energy in [0, 1] */
  readonly bassEnergy: number;
  /** Punchy kick transient + bass impulse in [0, 1] for camera/flare/aberration */
  readonly kickPunch: number;
  /** Mid-frequency harmonic energy in [0, 1] for ambient shimmer & window glow */
  readonly midEnergy: number;
  /** High-frequency sparkle in [0, 1] for subtle star/water glint */
  readonly highEnergy: number;
  /** Continuous beat count at the track BPM */
  readonly beatFloat: number;
  /** Phase within the current beat in [0, 1) */
  readonly beatPhase: number;
};

const NUM_SAMPLES = 128;

const readBandAverages = (
  audioData: AudioData,
  frame: number,
  fps: number,
) => {
  const safeFrame = Math.max(0, frame);
  const spectrum = visualizeAudio({
    fps,
    frame: safeFrame,
    audioData,
    numberOfSamples: NUM_SAMPLES,
    optimizeFor: "speed",
  });

  // Low bins (0..4) capture sub-bass & kick fundamental (~0-350 Hz)
  const bass =
    (spectrum[0] * 1.15 +
      spectrum[1] * 1.35 +
      spectrum[2] * 1.2 +
      spectrum[3] * 0.85 +
      spectrum[4] * 0.45) /
    5;

  // Mid bins (6..24) capture guitars, synths, pads
  let midSum = 0;
  for (let i = 6; i < 24; i++) {
    midSum += spectrum[i];
  }
  const mid = midSum / 18;

  // Upper-mid / high bins (24..56) capture hi-hats & shimmer
  let highSum = 0;
  for (let i = 24; i < 56; i++) {
    highSum += spectrum[i];
  }
  const high = highSum / 32;

  return { bass, mid, high };
};

export const analyzeAudioFrame = ({
  audioData,
  frame,
  fps,
  bpm,
  bassSensitivity,
}: {
  readonly audioData: AudioData | null;
  readonly frame: number;
  readonly fps: number;
  readonly bpm: number;
  readonly bassSensitivity: number;
}): AudioMetrics => {
  const timeInSeconds = frame / fps;
  const beatFloat = timeInSeconds * (bpm / 60);
  const beatPhase = beatFloat % 1;

  if (!audioData) {
    return {
      bassEnergy: 0,
      kickPunch: 0,
      midEnergy: 0,
      highEnergy: 0,
      beatFloat,
      beatPhase,
    };
  }

  const current = readBandAverages(audioData, frame, fps);
  const prev1 = readBandAverages(audioData, frame - 2, fps);
  const prev2 = readBandAverages(audioData, frame - 4, fps);

  // Subtle 3-tap weighted smoothing keeps camera movement organic rather than jittery
  const smoothedBass =
    current.bass * 0.58 + prev1.bass * 0.28 + prev2.bass * 0.14;

  // Positive transient highlights sharp kick drum attacks over sustained bass
  const bassTransient = Math.max(0, current.bass - prev2.bass * 0.82);

  const normalizedBass = interpolate(
    smoothedBass * bassSensitivity,
    [0.05, 0.42],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const normalizedTransient = interpolate(
    bassTransient * bassSensitivity,
    [0.02, 0.22],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Blend shaped bass body with crisp transient attack for musical kick pulses
  const rawKick = Math.min(
    1,
    Math.pow(normalizedBass, 1.35) * 0.65 +
      Math.pow(normalizedTransient, 1.1) * 0.65,
  );

  const midEnergy = interpolate(current.mid, [0.015, 0.18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const highEnergy = interpolate(current.high, [0.004, 0.08], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return {
    bassEnergy: normalizedBass,
    kickPunch: rawKick,
    midEnergy,
    highEnergy,
    beatFloat,
    beatPhase,
  };
};
