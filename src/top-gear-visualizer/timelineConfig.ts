export type SectionKind =
  | "intro"
  | "verse"
  | "buildup"
  | "drop"
  | "breakdown"
  | "outro";

export type SongSection = {
  readonly id: string;
  readonly kind: SectionKind;
  readonly label: string;
  /** Start timestamp in seconds */
  readonly startSec: number;
  /** End timestamp in seconds */
  readonly endSec: number;
  /** Cruise speed at section start (km/h) */
  readonly startKmh: number;
  /** Cruise speed at section end (km/h) */
  readonly endKmh: number;
  /** 0 = standard sunset cruise, 1 = full Turbo Boost drop */
  readonly turboLevel: number;
  /** 0 = crisp, 1 = peak buildup scanline shimmer */
  readonly shimmerLevel: number;
  /** 0 = warm indigo-magenta-amber sunset, 1 = euphoric cyan-magenta-gold */
  readonly paletteShift: number;
  /** Base RPM meter fill in [0, 1] */
  readonly rpmStart: number;
  readonly rpmEnd: number;
};

export const TOP_GEAR_FPS = 60;
export const TOP_GEAR_WIDTH = 1080;
export const TOP_GEAR_HEIGHT = 1920;
export const DEFAULT_BPM = 125;
export const DEFAULT_DURATION_SEC = 236;

/**
 * Editable song section timeline (pre-mapped to the attached 3:56 125 BPM track).
 * Adjust startSec / endSec values anytime to align with a different Suno render.
 */
export const DEFAULT_TIMELINE_SECTIONS: readonly SongSection[] = [
  {
    id: "intro-arp",
    kind: "intro",
    label: "SUNRISE CRUISE",
    startSec: 0,
    endSec: 15,
    startKmh: 145,
    endKmh: 185,
    turboLevel: 0,
    shimmerLevel: 0.08,
    paletteShift: 0,
    rpmStart: 0.36,
    rpmEnd: 0.54,
  },
  {
    id: "verse-groove",
    kind: "verse",
    label: "HIGHWAY GROOVE",
    startSec: 15,
    endSec: 30,
    startKmh: 205,
    endKmh: 222,
    turboLevel: 0.15,
    shimmerLevel: 0.12,
    paletteShift: 0.18,
    rpmStart: 0.62,
    rpmEnd: 0.72,
  },
  {
    id: "vocal-lift",
    kind: "breakdown",
    label: "EUPHORIC HORIZON",
    startSec: 30,
    endSec: 51,
    startKmh: 192,
    endKmh: 205,
    turboLevel: 0.05,
    shimmerLevel: 0.15,
    paletteShift: 0.25,
    rpmStart: 0.52,
    rpmEnd: 0.64,
  },
  {
    id: "buildup-1",
    kind: "buildup",
    label: "NITRO CHARGE",
    startSec: 51,
    endSec: 60,
    startKmh: 205,
    endKmh: 274,
    turboLevel: 0.35,
    shimmerLevel: 0.95,
    paletteShift: 0.55,
    rpmStart: 0.68,
    rpmEnd: 0.98,
  },
  {
    id: "drop-1",
    kind: "drop",
    label: "TURBO BOOST",
    startSec: 60,
    endSec: 90,
    startKmh: 302,
    endKmh: 318,
    turboLevel: 1.0,
    shimmerLevel: 0.25,
    paletteShift: 1.0,
    rpmStart: 0.92,
    rpmEnd: 0.98,
  },
  {
    id: "drop-1-vocal",
    kind: "drop",
    label: "HYPER SUNRISE",
    startSec: 90,
    endSec: 120,
    startKmh: 294,
    endKmh: 310,
    turboLevel: 0.92,
    shimmerLevel: 0.2,
    paletteShift: 0.92,
    rpmStart: 0.88,
    rpmEnd: 0.95,
  },
  {
    id: "breakdown-acid",
    kind: "breakdown",
    label: "NEON BREAKDOWN",
    startSec: 120,
    endSec: 135,
    startKmh: 174,
    endKmh: 186,
    turboLevel: 0,
    shimmerLevel: 0.22,
    paletteShift: 0.12,
    rpmStart: 0.44,
    rpmEnd: 0.56,
  },
  {
    id: "buildup-2",
    kind: "buildup",
    label: "FILTER RISER",
    startSec: 135,
    endSec: 149,
    startKmh: 188,
    endKmh: 282,
    turboLevel: 0.4,
    shimmerLevel: 1.0,
    paletteShift: 0.62,
    rpmStart: 0.6,
    rpmEnd: 1.0,
  },
  {
    id: "drop-2",
    kind: "drop",
    label: "OVERDRIVE BOOST",
    startSec: 149,
    endSec: 180,
    startKmh: 312,
    endKmh: 328,
    turboLevel: 1.0,
    shimmerLevel: 0.28,
    paletteShift: 1.0,
    rpmStart: 0.95,
    rpmEnd: 1.0,
  },
  {
    id: "drop-2-climax",
    kind: "drop",
    label: "EUPHORIA PEAK",
    startSec: 180,
    endSec: 207,
    startKmh: 298,
    endKmh: 314,
    turboLevel: 0.94,
    shimmerLevel: 0.22,
    paletteShift: 0.95,
    rpmStart: 0.9,
    rpmEnd: 0.96,
  },
  {
    id: "verse-coast",
    kind: "verse",
    label: "COASTLINE RUN",
    startSec: 207,
    endSec: 223,
    startKmh: 232,
    endKmh: 210,
    turboLevel: 0.2,
    shimmerLevel: 0.1,
    paletteShift: 0.28,
    rpmStart: 0.68,
    rpmEnd: 0.58,
  },
  {
    id: "outro-fade",
    kind: "outro",
    label: "TWILIGHT ECHO",
    startSec: 223,
    endSec: 236,
    startKmh: 206,
    endKmh: 128,
    turboLevel: 0,
    shimmerLevel: 0.05,
    paletteShift: 0,
    rpmStart: 0.55,
    rpmEnd: 0.28,
  },
];

export type SectionMetrics = {
  readonly section: SongSection;
  readonly sectionProgress: number;
  readonly speedKmh: number;
  readonly turbo: number;
  readonly shimmer: number;
  readonly paletteShift: number;
  readonly rpm: number;
  /** Time since start of current drop section (null if not in a drop) */
  readonly dropElapsedSec: number | null;
};

export type TrackState = SectionMetrics & {
  /** Monotonically increasing road Z position in world units */
  readonly roadZ: number;
  /** Current road curvature in [-1, 1] (negative = left curve, positive = right curve) */
  readonly roadCurve: number;
  /** Current vertical hill slope / crest displacement */
  readonly hillElevation: number;
  /** Cumulative horizontal parallax pan offset for mountains/skyline */
  readonly skyParallaxX: number;
  /** Overall track progress in [0, 1] */
  readonly trackProgress: number;
  /** Current lap (1..3) */
  readonly lap: number;
  readonly totalLaps: number;
  /** Progress within current lap in [0, 1] */
  readonly lapProgress: number;
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const smoothstep = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Evaluates section parameters smoothly at any timestamp (strictly deterministic).
 */
export const evaluateSectionAtTime = (
  timeSec: number,
  sections: readonly SongSection[] = DEFAULT_TIMELINE_SECTIONS,
): SectionMetrics => {
  const clampedTime = Math.max(0, timeSec);
  let activeIndex = sections.length - 1;
  for (let i = 0; i < sections.length; i++) {
    if (clampedTime < sections[i].endSec) {
      activeIndex = i;
      break;
    }
  }

  const current = sections[activeIndex];
  const prev = activeIndex > 0 ? sections[activeIndex - 1] : null;
  const duration = Math.max(0.001, current.endSec - current.startSec);
  const progress = clamp01((clampedTime - current.startSec) / duration);

  const curSpeed = lerp(current.startKmh, current.endKmh, progress);
  const curRpm = lerp(current.rpmStart, current.rpmEnd, progress);
  const curTurbo =
    current.kind === "buildup"
      ? lerp(0.05, current.turboLevel, progress * progress)
      : current.turboLevel;
  const curShimmer =
    current.kind === "buildup"
      ? lerp(0.12, current.shimmerLevel, progress)
      : current.shimmerLevel;
  const curPalette =
    current.kind === "buildup"
      ? lerp(0.2, current.paletteShift, progress)
      : current.paletteShift;

  // Fast punchy blend into drops, silky blend for everything else
  const blendWindow = current.kind === "drop" ? 0.24 : 1.15;
  const timeInSection = clampedTime - current.startSec;

  let speedKmh = curSpeed;
  let turbo = curTurbo;
  let shimmer = curShimmer;
  let paletteShift = curPalette;
  let rpm = curRpm;

  if (prev && timeInSection < blendWindow) {
    const blend = smoothstep(timeInSection / blendWindow);
    speedKmh = lerp(prev.endKmh, curSpeed, blend);
    turbo = lerp(prev.turboLevel, curTurbo, blend);
    shimmer = lerp(prev.shimmerLevel, curShimmer, blend);
    paletteShift = lerp(prev.paletteShift, curPalette, blend);
    rpm = lerp(prev.rpmEnd, curRpm, blend);
  }

  // Detect drop entry (ignore chained drops like drop-1 -> drop-1-vocal for banner spam)
  const isFreshDrop =
    current.kind === "drop" && (!prev || prev.kind !== "drop");
  const dropElapsedSec = isFreshDrop ? timeInSection : null;

  return {
    section: current,
    sectionProgress: progress,
    speedKmh,
    turbo,
    shimmer,
    paletteShift,
    rpm,
    dropElapsedSec,
  };
};

/**
 * Deterministic road curvature function based on world distance Z and bar tempo.
 * Produces classic Top Gear sweeping left/right turns synced to musical phrases.
 */
export const evaluateRoadCurveAtZ = (z: number, turbo: number): number => {
  const wave1 = Math.sin(z * 0.0082) * 0.58;
  const wave2 = Math.sin(z * 0.0215 + 1.15) * 0.34;
  const wave3 = Math.cos(z * 0.0041 - 0.6) * 0.22;
  const raw = wave1 + wave2 + wave3;
  // Slightly tighter, thrilling curves during turbo drops
  const boost = 1 + turbo * 0.22;
  return Math.max(-1, Math.min(1, raw * boost));
};

/**
 * Deterministic gentle rolling hills synced to distance Z.
 */
export const evaluateHillAtZ = (z: number): number => {
  return (
    Math.sin(z * 0.0115) * 0.65 +
    Math.cos(z * 0.026 + 0.8) * 0.35
  );
};

// Precomputed cumulative integration table for O(1) deterministic roadZ & skyParallaxX
type IntegrationTable = {
  readonly stepSec: number;
  readonly roadZ: Float64Array;
  readonly skyParallaxX: Float64Array;
};

const tableCache = new WeakMap<readonly SongSection[], IntegrationTable>();

const getIntegrationTable = (
  sections: readonly SongSection[],
  maxDurationSec: number,
): IntegrationTable => {
  const existing = tableCache.get(sections);
  const stepSec = 1 / 120;
  const requiredSamples = Math.ceil((maxDurationSec + 10) / stepSec) + 2;

  if (existing && existing.roadZ.length >= requiredSamples) {
    return existing;
  }

  const roadZ = new Float64Array(requiredSamples);
  const skyParallaxX = new Float64Array(requiredSamples);

  let z = 0;
  let skyX = 0;

  for (let i = 1; i < requiredSamples; i++) {
    const tMid = (i - 0.5) * stepSec;
    const m = evaluateSectionAtTime(tMid, sections);
    // World speed factor: 200 km/h -> ~28 world units/sec for punchy 16-bit stripe cadence
    const worldSpeed = (m.speedKmh / 200) * 28;
    const dz = worldSpeed * stepSec;
    z += dz;
    const curve = evaluateRoadCurveAtZ(z, m.turbo);
    // Sky & mountains pan counter to road turn proportional to speed & curvature
    skyX += curve * worldSpeed * stepSec * 1.45;

    roadZ[i] = z;
    skyParallaxX[i] = skyX;
  }

  const table: IntegrationTable = { stepSec, roadZ, skyParallaxX };
  tableCache.set(sections, table);
  return table;
};

export const computeTrackStateAtTime = ({
  timeSec,
  totalDurationSec,
  sections = DEFAULT_TIMELINE_SECTIONS,
}: {
  readonly timeSec: number;
  readonly totalDurationSec: number;
  readonly sections?: readonly SongSection[];
}): TrackState => {
  const safeDuration = Math.max(1, totalDurationSec);
  const clampedTime = Math.max(0, timeSec);
  const metrics = evaluateSectionAtTime(clampedTime, sections);

  const table = getIntegrationTable(
    sections,
    Math.max(safeDuration, clampedTime + 2),
  );
  const exactIndex = clampedTime / table.stepSec;
  const idx0 = Math.min(table.roadZ.length - 2, Math.floor(exactIndex));
  const frac = exactIndex - idx0;

  const roadZ = lerp(table.roadZ[idx0], table.roadZ[idx0 + 1], frac);
  const skyParallaxX = lerp(
    table.skyParallaxX[idx0],
    table.skyParallaxX[idx0 + 1],
    frac,
  );

  const roadCurve = evaluateRoadCurveAtZ(roadZ, metrics.turbo);
  const hillElevation = evaluateHillAtZ(roadZ);

  const trackProgress = clamp01(clampedTime / safeDuration);
  const totalLaps = 3;
  const scaledLap = trackProgress * totalLaps;
  const lap = Math.min(totalLaps, Math.floor(scaledLap) + 1);
  const lapProgress =
    trackProgress >= 1 ? 1 : scaledLap - Math.floor(scaledLap);

  return {
    ...metrics,
    roadZ,
    roadCurve,
    hillElevation,
    skyParallaxX,
    trackProgress,
    lap,
    totalLaps,
    lapProgress,
  };
};
