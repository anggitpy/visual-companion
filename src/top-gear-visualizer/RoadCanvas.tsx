import type React from "react";
import { useLayoutEffect, useRef } from "react";
import type { BeatReactiveMetrics } from "./audioReactive";
import { evaluateRoadCurveAtZ, type TrackState } from "./timelineConfig";

export type RoadCanvasProps = {
  readonly frame: number;
  readonly trackState: TrackState;
  readonly beatMetrics: BeatReactiveMetrics;
};

/**
 * Crisp internal 16-bit resolution (exact 4x integer upscale to 1080x1920).
 * Every single pixel maps cleanly to a 4x4 block with zero subpixel blur.
 */
const CANVAS_W = 270;
const CANVAS_H = 480;
const BASE_HORIZON_Y = 218;
const CAMERA_DEPTH = 132;
const Z_SCALE = 1.55;
const PROP_SPACING = 4.4;

type Rgb = readonly [number, number, number];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => {
  const c = clamp01(t);
  return [
    Math.round(lerp(a[0], b[0], c)),
    Math.round(lerp(a[1], b[1], c)),
    Math.round(lerp(a[2], b[2], c)),
  ];
};

const toCss = (c: Rgb, alpha = 1): string =>
  alpha >= 0.999
    ? `rgb(${c[0]},${c[1]},${c[2]})`
    : `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;

// Deterministic hash for stars, buildings, and roadside variation
const hashInt = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// Precomputed sunset & turbo euphoric sky gradients (5 stops from zenith to horizon)
const SUNSET_SKY: readonly Rgb[] = [
  [10, 6, 36], // Deep cosmic indigo
  [36, 12, 74], // Rich twilight violet
  [114, 22, 102], // Warm magenta
  [212, 62, 92], // Coral rose
  [255, 166, 74], // Glowing horizon amber
];

const TURBO_SKY: readonly Rgb[] = [
  [8, 18, 56], // Deep electric night blue
  [22, 56, 124], // Vibrant azure-indigo
  [146, 20, 152], // Electric neon magenta
  [244, 58, 148], // Hot euphoric pink
  [255, 220, 96], // Radiant solar gold
];

const sampleSkyColor = (normY: number, paletteShift: number): Rgb => {
  const stops = SUNSET_SKY.length - 1;
  const scaled = clamp01(normY) * stops;
  const idx = Math.min(stops - 1, Math.floor(scaled));
  const frac = scaled - idx;
  const sunset = mixRgb(SUNSET_SKY[idx], SUNSET_SKY[idx + 1], frac);
  const turbo = mixRgb(TURBO_SKY[idx], TURBO_SKY[idx + 1], frac);
  return mixRgb(sunset, turbo, paletteShift);
};

const drawSkyAndSun = (
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  trackState: TrackState,
  beatMetrics: BeatReactiveMetrics,
  frame: number,
) => {
  const { paletteShift, turbo, shimmer, skyParallaxX } = trackState;
  const { beatPulse, highEnergy, beatFloat } = beatMetrics;

  // 16-bit stepped/dithered horizontal gradient bands
  const bandStep = 2;
  for (let y = 0; y < horizonY; y += bandStep) {
    const normY = y / Math.max(1, horizonY);
    // Subtle 16-bit quantization + alternating 2px dither step
    const quantNorm = Math.floor(normY * 26) / 26;
    const nextQuant = Math.min(1, (Math.floor(normY * 26) + 1) / 26);
    const colA = sampleSkyColor(quantNorm, paletteShift);
    const colB = sampleSkyColor(nextQuant, paletteShift);
    const rowPhase = ((y / bandStep) | 0) % 2;
    const c = rowPhase === 0 ? colA : mixRgb(colA, colB, 0.5);

    ctx.fillStyle = toCss(c);
    ctx.fillRect(0, y, CANVAS_W, bandStep);
  }

  // Subtle euphoric cyan aurora ribbons in the upper-mid sky during Turbo drops
  if (paletteShift > 0.25) {
    const auroraAlpha = (paletteShift - 0.25) * 0.34 * (0.75 + beatPulse * 0.45);
    for (let i = 0; i < 4; i++) {
      const bandY = Math.round(
        horizonY * (0.28 + i * 0.1) + Math.sin(beatFloat * 0.6 + i * 1.9) * 5,
      );
      const waveW = 90 + i * 24;
      const startX = Math.round(
        ((i * 71 - skyParallaxX * 0.12) % (CANVAS_W + waveW)) - waveW * 0.5,
      );
      ctx.fillStyle = `rgba(38, 244, 255, ${(auroraAlpha * (1 - i * 0.15)).toFixed(3)})`;
      ctx.fillRect(startX, bandY, waveW, 2);
      ctx.fillStyle = `rgba(255, 76, 210, ${(auroraAlpha * 0.55).toFixed(3)})`;
      ctx.fillRect(startX + 12, bandY + 2, waveW - 18, 1);
    }
  }

  // Crisp 1-pixel stars in upper sky
  const starCount = 38;
  for (let i = 0; i < starCount; i++) {
    const sx = Math.floor(
      (((hashInt(i * 3 + 1) * CANVAS_W - skyParallaxX * 0.08) % CANVAS_W) +
        CANVAS_W) %
        CANVAS_W,
    );
    const sy = Math.floor(hashInt(i * 3 + 2) * (horizonY * 0.56));
    const twinkle =
      0.35 +
      0.65 *
        Math.pow(
          0.5 + 0.5 * Math.sin(beatFloat * 1.8 + hashInt(i * 3 + 3) * 14),
          2,
        );
    const alpha = twinkle * (0.45 + highEnergy * 0.45) * (1 - sy / horizonY);
    if (alpha > 0.18) {
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(120, 248, 255, ${alpha.toFixed(2)})`
          : `rgba(255, 244, 218, ${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1);
      if (i % 7 === 0 && beatPulse > 0.55) {
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }
  }

  // Pixel-art sunset clouds (2 layers drifting lazily)
  for (let i = 0; i < 6; i++) {
    const baseW = 42 + Math.floor(hashInt(i * 11 + 5) * 44);
    const cx =
      (((hashInt(i * 11 + 2) * (CANVAS_W + 100) -
        skyParallaxX * 0.16 -
        frame * 0.06) %
        (CANVAS_W + 100)) +
        (CANVAS_W + 100)) %
        (CANVAS_W + 100) -
      50;
    const cy = Math.round(horizonY * (0.24 + (i % 3) * 0.15));
    const topCol = mixRgb([96, 32, 118], [52, 92, 178], paletteShift);
    const rimCol = mixRgb([255, 146, 102], [255, 128, 216], paletteShift);
    const xi = Math.round(cx);

    ctx.fillStyle = toCss(topCol, 0.72);
    ctx.fillRect(xi + 6, cy - 3, baseW - 12, 3);
    ctx.fillRect(xi + 2, cy, baseW - 4, 3);
    ctx.fillRect(xi, cy + 3, baseW, 2);
    ctx.fillStyle = toCss(rimCol, 0.85);
    ctx.fillRect(xi + 4, cy + 4, baseW - 8, 1);
  }

  // Glowing Striped Retro Sun poised dramatically over the horizon
  const sunX = Math.round(CANVAS_W * 0.5 - Math.sin(skyParallaxX * 0.008) * 20);
  const sunY = Math.round(horizonY - 46);
  const baseRadius = 42;
  const sunR = Math.round(baseRadius + beatPulse * 3.5 + turbo * 2.5);

  // Beat-pulsing concentric retro halo rings behind sun
  const haloRings = [
    { r: sunR + 24 + Math.round(beatPulse * 6), a: 0.09 + beatPulse * 0.05 },
    { r: sunR + 14 + Math.round(beatPulse * 4), a: 0.15 + beatPulse * 0.08 },
    { r: sunR + 6 + Math.round(beatPulse * 2), a: 0.24 + beatPulse * 0.1 },
  ];
  const haloRgb = mixRgb([255, 120, 96], [255, 92, 224], paletteShift);

  for (const ring of haloRings) {
    ctx.fillStyle = toCss(haloRgb, ring.a);
    for (let dy = -ring.r; dy <= ring.r; dy += 2) {
      const y = sunY + dy;
      if (y >= horizonY || y < 0) continue;
      const dx = Math.floor(Math.sqrt(ring.r * ring.r - dy * dy));
      ctx.fillRect(sunX - dx, y, dx * 2, 2);
    }
  }

  // Subtle retro sunbeams flaring upward during Turbo drops
  if (turbo > 0.2) {
    const rayAlpha = turbo * (0.08 + beatPulse * 0.1);
    ctx.fillStyle = `rgba(255, 240, 150, ${rayAlpha.toFixed(3)})`;
    for (let r = -3; r <= 3; r++) {
      const angle = r * 0.24 + Math.sin(beatFloat * 0.25) * 0.04;
      for (let step = sunR + 4; step < 120; step += 3) {
        const rx = Math.round(sunX + Math.sin(angle) * step);
        const ry = Math.round(sunY - Math.cos(angle) * step);
        if (ry >= horizonY || ry < 0) continue;
        const w = Math.max(1, Math.round(step * 0.05));
        ctx.fillRect(rx - Math.floor(w / 2), ry, w, 3);
      }
    }
  }

  // Main pixel sun disc with classic OutRun horizontal slice cutouts
  for (let dy = -sunR; dy <= sunR; dy++) {
    const y = sunY + dy;
    if (y >= horizonY || y < 0) continue;

    // Classic horizontal cutout slices in lower 48% of the sun
    const normSunY = (dy + sunR) / (sunR * 2); // 0 top -> 1 bottom
    if (normSunY > 0.48) {
      const bandPeriod = normSunY > 0.78 ? 5 : 6;
      const cutThickness = normSunY > 0.82 ? 3 : normSunY > 0.65 ? 2 : 1;
      const mod = ((y + Math.floor(frame * 0.06)) % bandPeriod + bandPeriod) % bandPeriod;
      if (mod < cutThickness) {
        continue;
      }
    }

    const dx = Math.floor(Math.sqrt(sunR * sunR - dy * dy));
    // Vertical sun gradient: incandescent pale gold -> rich amber -> vibrant magenta
    let sunCol: Rgb;
    if (normSunY < 0.38) {
      sunCol = mixRgb([255, 250, 198], [255, 212, 84], normSunY / 0.38);
    } else if (normSunY < 0.72) {
      sunCol = mixRgb(
        [255, 212, 84],
        mixRgb([255, 88, 92], [255, 62, 168], paletteShift),
        (normSunY - 0.38) / 0.34,
      );
    } else {
      sunCol = mixRgb(
        mixRgb([255, 88, 92], [255, 62, 168], paletteShift),
        [192, 22, 132],
        (normSunY - 0.72) / 0.28,
      );
    }

    // Subtle horizontal heat-shimmer offset during buildups
    const shimmerShift =
      shimmer > 0.2
        ? Math.round(
            Math.sin(y * 0.55 + frame * 0.45) * shimmer * 2.2 * normSunY,
          )
        : 0;

    ctx.fillStyle = toCss(sunCol);
    ctx.fillRect(sunX - dx + shimmerShift, y, dx * 2, 1);
  }
};

const drawParallaxMountainsAndCity = (
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  trackState: TrackState,
  beatMetrics: BeatReactiveMetrics,
) => {
  const { skyParallaxX, paletteShift, turbo } = trackState;
  const { midEnergy, beatPulse } = beatMetrics;

  // LAYER 1: Distant Jagged Alpine Mountain Silhouette (Top Gear style)
  const mtnScroll = skyParallaxX * 0.42;
  const mtnBody = mixRgb([26, 11, 52], [20, 18, 72], paletteShift);
  const mtnRim = mixRgb([255, 118, 128], [62, 242, 255], paletteShift);

  for (let x = 0; x < CANVAS_W; x += 2) {
    const wx = x + mtnScroll;
    // Layered triangular mountain ridges framed lower so the striped sun shines cleanly
    const tri1 = 1 - Math.abs(((wx * 0.014) % 2 + 2) % 2 - 1);
    const tri2 = 1 - Math.abs((((wx * 0.029 + 0.7) % 2) + 2) % 2 - 1);
    const tri3 = 1 - Math.abs((((wx * 0.007 + 1.3) % 2) + 2) % 2 - 1);
    // Gentle valley dip near screen center so the horizon sun slices remain crisp
    const centerDist = Math.abs(x - CANVAS_W * 0.5) / (CANVAS_W * 0.5);
    const valleyScale = 0.48 + 0.52 * Math.min(1, centerDist * 1.25);
    const peakH = Math.round((8 + tri1 * 18 + tri2 * 10 + tri3 * 12) * valleyScale);
    const topY = horizonY - peakH;

    ctx.fillStyle = toCss(mtnBody);
    ctx.fillRect(x, topY, 2, peakH);
    // Crisp 1-pixel rim-light along peak crest
    ctx.fillStyle = toCss(mtnRim, 0.72 + beatPulse * 0.2);
    ctx.fillRect(x, topY, 2, 1);
  }

  // LAYER 2: Retro Pixel City Skyline (Mid-Parallax)
  const cityScroll = skyParallaxX * 0.85;
  const cityBody = mixRgb([16, 7, 36], [12, 10, 44], paletteShift);
  const winWarm: Rgb = [255, 206, 98];
  const winCyan: Rgb = [48, 248, 255];
  const winPink: Rgb = [255, 76, 206];

  const blockW = 14;
  const startBlock = Math.floor(cityScroll / blockW) - 1;
  const visibleBlocks = Math.ceil(CANVAS_W / blockW) + 3;

  for (let b = startBlock; b < startBlock + visibleBlocks; b++) {
    const hHash = hashInt(b * 17 + 9);
    // Leave scenic gaps so the horizon sun & mountains breathe cleanly
    if (hHash < 0.28) continue;

    const screenX = Math.round(b * blockW - cityScroll);
    const bWidth = 8 + Math.floor(hashInt(b * 17 + 3) * 6);
    const bHeight = 7 + Math.floor(Math.pow(hHash, 1.5) * 20);
    const topY = horizonY - bHeight;

    ctx.fillStyle = toCss(cityBody);
    ctx.fillRect(screenX, topY, bWidth, bHeight);

    // Occasional radio spire on tall skyscrapers
    if (bHeight > 26 && hashInt(b * 17 + 11) > 0.45) {
      const spireX = screenX + Math.floor(bWidth / 2);
      ctx.fillRect(spireX, topY - 6, 1, 6);
      const beaconAlpha = 0.5 + 0.5 * beatPulse;
      ctx.fillStyle = `rgba(255, 62, 118, ${beaconAlpha.toFixed(2)})`;
      ctx.fillRect(spireX, topY - 7, 1, 1);
    }

    // Glowing roof trim on turbo drops
    if (turbo > 0.2) {
      ctx.fillStyle = toCss(
        b % 2 === 0 ? winCyan : winPink,
        turbo * (0.45 + beatPulse * 0.35),
      );
      ctx.fillRect(screenX, topY, bWidth, 1);
    }

    // Tiny pixel windows
    for (let wy = topY + 3; wy < horizonY - 3; wy += 4) {
      for (let wx = screenX + 2; wx < screenX + bWidth - 2; wx += 3) {
        const wSeed = hashInt(b * 97 + wy * 13 + wx * 7);
        if (wSeed > 0.52) {
          const isNeon = wSeed > 0.84;
          const col = isNeon
            ? paletteShift > 0.4
              ? winCyan
              : winPink
            : winWarm;
          const glow = 0.55 + midEnergy * 0.45;
          ctx.fillStyle = toCss(col, glow);
          ctx.fillRect(wx, wy, 1, 2);
        }
      }
    }
  }

  // Luminous horizon haze line separating sky & road
  const horizonGlow = mixRgb([255, 168, 92], [72, 248, 255], paletteShift);
  ctx.fillStyle = toCss(horizonGlow, 0.55 + beatPulse * 0.35);
  ctx.fillRect(0, horizonY - 1, CANVAS_W, 1);
};

// Helper: compute road center X and half width for any scanline dy below horizon
const projectRoadScanline = ({
  dy,
  roadHeight,
  roadCurve,
  farCurveDelta,
  playerDriftX,
}: {
  readonly dy: number;
  readonly roadHeight: number;
  readonly roadCurve: number;
  readonly farCurveDelta: number;
  readonly playerDriftX: number;
}) => {
  const scale = dy / Math.max(1, roadHeight);
  const p = 1 - scale; // 0 at bottom (camera), 1 at horizon
  const curveOffset =
    roadCurve * p * p * 112 + farCurveDelta * p * p * p * 44;
  const centerX = CANVAS_W * 0.5 + curveOffset + playerDriftX * (1 - p);
  const halfRoadW = 6 + scale * 148;
  return { centerX, halfRoadW, scale, p };
};

const drawPseudo3DRoad = (
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  trackState: TrackState,
  beatMetrics: BeatReactiveMetrics,
  frame: number,
) => {
  const { roadZ, roadCurve, paletteShift, turbo, shimmer } = trackState;
  const { beatPulse } = beatMetrics;
  const roadHeight = CANVAS_H - horizonY;

  const farCurve = evaluateRoadCurveAtZ(roadZ + 95, turbo);
  const farCurveDelta = farCurve - roadCurve;
  const playerDriftX = -roadCurve * 14;

  // Ground terrain palette (alternating stripes)
  const grassLight = mixRgb([26, 20, 62], [30, 26, 86], paletteShift);
  const grassDark = mixRgb([14, 11, 38], [14, 16, 52], paletteShift);

  // Rumble strips: classic Red/White -> Turbo Neon Magenta/Cyan!
  const rumbleA = mixRgb([238, 36, 68], [255, 28, 206], paletteShift);
  const rumbleB = mixRgb([252, 242, 232], [34, 246, 255], paletteShift);

  // Asphalt road surface
  const asphaltLight = mixRgb([44, 34, 66], [40, 34, 78], paletteShift);
  const asphaltDark = mixRgb([32, 25, 50], [28, 24, 58], paletteShift);

  // Center dashed lane markers & glowing shoulder pinstripe
  const dashCol = mixRgb([255, 208, 92], [240, 255, 255], paletteShift);
  const edgeGlow = mixRgb([255, 110, 128], [46, 248, 255], paletteShift);

  for (let y = horizonY; y < CANVAS_H; y++) {
    const dy = y - horizonY + 1;
    const z = CAMERA_DEPTH / dy;
    const worldZ = roadZ + z * Z_SCALE;

    const stripeIndex = Math.floor(worldZ * 0.42);
    const isAlt = ((stripeIndex % 2) + 2) % 2 === 0;

    const { centerX, halfRoadW, scale, p } = projectRoadScanline({
      dy,
      roadHeight,
      roadCurve,
      farCurveDelta,
      playerDriftX,
    });

    // Subtle horizon heat-shimmer displacement during buildup
    const rowJitter =
      shimmer > 0.18 && p > 0.72
        ? Math.round(
            Math.sin(y * 0.75 + frame * 0.5) * shimmer * 2.4 * ((p - 0.72) / 0.28),
          )
        : 0;

    const cx = centerX + rowJitter;

    // 1. Ground terrain band
    ctx.fillStyle = toCss(isAlt ? grassLight : grassDark);
    ctx.fillRect(0, y, CANVAS_W, 1);

    // Subtle retro perspective ground grid lines during Turbo Boost
    if (turbo > 0.25 && isAlt && dy % 3 === 0) {
      const gridAlpha = turbo * 0.16 * (0.4 + scale * 0.6);
      ctx.fillStyle = `rgba(48, 244, 255, ${gridAlpha.toFixed(3)})`;
      ctx.fillRect(0, y, CANVAS_W, 1);
    }

    // 2. Rumble strips on both edges of the road
    const rumbleW = Math.max(1, Math.round(halfRoadW * 0.145));
    const roadLeft = Math.round(cx - halfRoadW);
    const roadRight = Math.round(cx + halfRoadW);

    ctx.fillStyle = toCss(isAlt ? rumbleA : rumbleB);
    ctx.fillRect(roadLeft - rumbleW, y, rumbleW, 1);
    ctx.fillRect(roadRight, y, rumbleW, 1);

    // 3. Asphalt highway surface
    ctx.fillStyle = toCss(isAlt ? asphaltLight : asphaltDark);
    ctx.fillRect(roadLeft, y, roadRight - roadLeft, 1);

    // Subtle sunset / euphoric reflection shimmer down center of highway
    if (scale < 0.72) {
      const sheenW = Math.max(2, Math.round(halfRoadW * 0.28));
      const sheenAlpha = (1 - scale / 0.72) * (0.12 + beatPulse * 0.08);
      ctx.fillStyle = toCss(edgeGlow, sheenAlpha);
      ctx.fillRect(Math.round(cx - sheenW * 0.5), y, sheenW, 1);
    }

    // 4. Crisp shoulder edge pinstripes
    const pinW = Math.max(1, Math.round(halfRoadW * 0.032));
    ctx.fillStyle = toCss(edgeGlow, 0.78 + beatPulse * 0.2);
    ctx.fillRect(roadLeft + 1, y, pinW, 1);
    ctx.fillRect(roadRight - pinW - 1, y, pinW, 1);

    // 5. Scrolling dashed 3-lane markers (crisp 44% dash duty cycle)
    const dashFrac = ((worldZ * 0.34) % 1 + 1) % 1;
    if (dashFrac < 0.44 && dy > 4) {
      const dashW = Math.max(1, Math.round(halfRoadW * 0.036));
      const laneOffset = halfRoadW * 0.34;
      ctx.fillStyle = toCss(dashCol, 0.92);
      ctx.fillRect(Math.round(cx - laneOffset - dashW * 0.5), y, dashW, 1);
      ctx.fillRect(Math.round(cx + laneOffset - dashW * 0.5), y, dashW, 1);
    }
  }
};

// Pixel-art palm tree drawn cleanly with integer pixel blocks
const drawPalmTree = (
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  paletteShift: number,
  sway: number,
) => {
  const height = Math.max(8, Math.round(126 * scale));
  const trunkW = Math.max(2, Math.round(7 * scale));
  const lean = side * (16 + sway * 3) * scale;

  const trunkDark = mixRgb([30, 12, 46], [18, 14, 54], paletteShift);
  const trunkRim = mixRgb([238, 102, 118], [58, 246, 255], paletteShift);
  const frondDark = mixRgb([20, 8, 40], [16, 10, 52], paletteShift);
  const frondLit = mixRgb([196, 54, 126], [234, 48, 206], paletteShift);

  // Curved segmented trunk
  const segs = Math.min(14, Math.max(5, Math.round(height / 7)));
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const segY = Math.round(baseY - t * height);
    const segH = Math.max(2, Math.ceil(height / segs) + 1);
    const curveX = Math.round(baseX + Math.sin(t * 1.45) * lean);
    const w = Math.max(1, Math.round(trunkW * (1 - t * 0.42)));

    ctx.fillStyle = toCss(trunkDark);
    ctx.fillRect(curveX - Math.floor(w / 2), segY - segH, w, segH);
    // Warm sunset rim highlight on inner side facing the sun
    ctx.fillStyle = toCss(trunkRim, 0.8);
    const rimX = side < 0 ? curveX + Math.floor(w / 2) : curveX - Math.floor(w / 2);
    ctx.fillRect(rimX, segY - segH, Math.max(1, Math.round(scale * 1.5)), segH);
  }

  // Crown & 6 lush fanned 16-bit palm fronds
  const topX = Math.round(baseX + Math.sin(1.45) * lean);
  const topY = Math.round(baseY - height);
  const frondLen = Math.max(6, Math.round(46 * scale));
  const angles = [-2.6, -2.05, -1.5, -0.95, -0.45, 0.12];

  for (let f = 0; f < angles.length; f++) {
    const a = angles[f] + sway * 0.05;
    const steps = Math.max(4, Math.round(frondLen / 3));
    for (let s = 1; s <= steps; s++) {
      const frac = s / steps;
      const fx = Math.round(topX + Math.cos(a) * frondLen * frac);
      const droop = frac * frac * frondLen * 0.48;
      const fy = Math.round(topY + Math.sin(a) * frondLen * 0.56 * frac + droop);
      const fw = Math.max(2, Math.round((1 - frac * 0.45) * 9 * scale));
      const fh = Math.max(1, Math.round(4.4 * scale));

      ctx.fillStyle = toCss(f % 2 === 0 ? frondDark : frondLit);
      ctx.fillRect(fx - Math.floor(fw / 2), fy, fw, fh);
    }
  }
};

// Retro glowing highway streetlight / neon pylon
const drawStreetlight = (
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  side: -1 | 1,
  paletteShift: number,
  beatPulse: number,
) => {
  const poleH = Math.max(10, Math.round(124 * scale));
  const poleW = Math.max(2, Math.round(4 * scale));
  const armLen = Math.max(4, Math.round(24 * scale));
  const topY = Math.round(baseY - poleH);

  // Metallic dark indigo pole
  ctx.fillStyle = "#1c1338";
  ctx.fillRect(Math.round(baseX - poleW / 2), topY, poleW, poleH);
  // Arm extending inward over the road
  const armStartX = side < 0 ? Math.round(baseX) : Math.round(baseX - armLen);
  ctx.fillRect(armStartX, topY, armLen, Math.max(1, Math.round(2 * scale)));

  // Glowing sodium/cyan lamp fixture + pixel bloom
  const lampX = side < 0 ? Math.round(baseX + armLen - 1) : Math.round(baseX - armLen);
  const lampCol = mixRgb([255, 214, 112], [58, 248, 255], paletteShift);
  const lampW = Math.max(2, Math.round(6 * scale));
  const lampH = Math.max(1, Math.round(3 * scale));

  // Soft pixel halo around lamp
  const glowR = Math.max(3, Math.round((10 + beatPulse * 3) * scale));
  ctx.fillStyle = toCss(lampCol, 0.22 + beatPulse * 0.14);
  ctx.fillRect(lampX - glowR, topY - Math.round(glowR * 0.5), glowR * 2, glowR * 2);

  // Bright core bulb
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(lampX - Math.floor(lampW / 2), topY + 1, lampW, lampH);
};

// Classic Top Gear curve chevron warning billboard
const drawChevronSign = (
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  turnDir: -1 | 1,
  paletteShift: number,
) => {
  const postH = Math.max(4, Math.round(24 * scale));
  const boardW = Math.max(5, Math.round(22 * scale));
  const boardH = Math.max(4, Math.round(16 * scale));
  const postW = Math.max(1, Math.round(2 * scale));

  const bx = Math.round(baseX - boardW / 2);
  const by = Math.round(baseY - postH - boardH);

  // Support post
  ctx.fillStyle = "#221a3c";
  ctx.fillRect(Math.round(baseX - postW / 2), Math.round(baseY - postH), postW, postH);

  // High-contrast sign backing
  const bg = mixRgb([255, 206, 48], [255, 42, 198], paletteShift);
  const arrowCol = mixRgb([22, 12, 40], [42, 248, 255], paletteShift);

  ctx.fillStyle = toCss(bg);
  ctx.fillRect(bx, by, boardW, boardH);

  // Pixel chevron arrow inside board
  if (boardH >= 6 && boardW >= 8) {
    ctx.fillStyle = toCss(arrowCol);
    const midY = by + Math.floor(boardH / 2);
    const chevW = Math.max(2, Math.round(boardW * 0.25));
    const rows = Math.floor(boardH / 2) - 1;
    for (let r = -rows; r <= rows; r++) {
      const indent = (rows - Math.abs(r)) * turnDir;
      const ax = Math.round(baseX + indent - chevW / 2);
      ctx.fillRect(ax, midY + r, chevW, 1);
    }
  }
};

// Iconic Top Gear / OutRun overhead checkpoint gantry arch spanning the road!
const drawCheckpointArch = (
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  baseY: number,
  scale: number,
  paletteShift: number,
  beatPulse: number,
  slotIdx: number,
) => {
  const pillarH = Math.max(10, Math.round(112 * scale));
  const pillarW = Math.max(2, Math.round(9 * scale));
  const bannerH = Math.max(4, Math.round(20 * scale));
  const topY = Math.round(baseY - pillarH);
  const spanW = Math.max(12, Math.round(rightX - leftX + pillarW * 2));
  const archLeft = Math.round(leftX - pillarW);

  // Twin side trusses
  ctx.fillStyle = "#191233";
  ctx.fillRect(archLeft, topY, pillarW, pillarH);
  ctx.fillRect(Math.round(rightX), topY, pillarW, pillarH);

  // Glowing side accent stripes on pillars
  const accentA = mixRgb([255, 76, 118], [40, 248, 255], paletteShift);
  const accentB = mixRgb([255, 214, 92], [255, 58, 210], paletteShift);
  const stripeW = Math.max(1, Math.round(pillarW * 0.35));
  ctx.fillStyle = toCss(accentA, 0.85);
  ctx.fillRect(archLeft + 1, topY, stripeW, pillarH);
  ctx.fillRect(Math.round(rightX + pillarW - stripeW - 1), topY, stripeW, pillarH);

  // Overhead gantry banner beam
  ctx.fillStyle = "#140b2c";
  ctx.fillRect(archLeft - 1, topY, spanW + 2, bannerH);

  // Top & bottom glowing neon trim bars
  const trimH = Math.max(1, Math.round(2 * scale));
  ctx.fillStyle = toCss(accentB, 0.92);
  ctx.fillRect(archLeft - 1, topY, spanW + 2, trimH);
  ctx.fillStyle = toCss(accentA, 0.92);
  ctx.fillRect(archLeft - 1, topY + bannerH - trimH, spanW + 2, trimH);

  // Checkered racing flags / glowing beat-synced LED blocks across banner
  if (bannerH >= 6 && spanW >= 24) {
    const ledCount = 7;
    const innerMargin = Math.round(spanW * 0.12);
    const usableW = spanW - innerMargin * 2;
    const ledW = Math.max(2, Math.floor((usableW / ledCount) * 0.65));
    const ledH = Math.max(2, Math.round(bannerH * 0.36));
    const ledY = topY + Math.round((bannerH - ledH) / 2);

    for (let i = 0; i < ledCount; i++) {
      const lx =
        archLeft +
        innerMargin +
        Math.round((i / Math.max(1, ledCount - 1)) * (usableW - ledW));
      const lit = (i + slotIdx) % 2 === 0;
      const col = lit ? accentB : accentA;
      ctx.fillStyle = toCss(col, 0.65 + beatPulse * 0.35);
      ctx.fillRect(lx, ledY, ledW, ledH);
    }
  }
};

const drawRoadsideSprites = (
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  trackState: TrackState,
  beatMetrics: BeatReactiveMetrics,
) => {
  const { roadZ, roadCurve, paletteShift, turbo } = trackState;
  const { beatPulse, beatFloat } = beatMetrics;
  const roadHeight = CANVAS_H - horizonY;

  const farCurve = evaluateRoadCurveAtZ(roadZ + 95, turbo);
  const farCurveDelta = farCurve - roadCurve;
  const playerDriftX = -roadCurve * 14;

  const firstSlot = Math.floor(roadZ / PROP_SPACING) + 1;
  const maxSlotsAhead = 46;
  const sway = Math.sin(beatFloat * Math.PI * 0.5) * 0.6 + beatPulse * 0.4;

  // Painter's algorithm: draw back-to-front (farthest slot -> nearest slot)
  for (let offset = maxSlotsAhead; offset >= 0; offset--) {
    const slotIdx = firstSlot + offset;
    const propWorldZ = slotIdx * PROP_SPACING;
    const relWorldZ = propWorldZ - roadZ;
    const z = relWorldZ / Z_SCALE;

    if (z <= 0.48 || z > 140) continue;

    const dy = CAMERA_DEPTH / z;
    if (dy < 2 || dy > roadHeight + 60) continue;

    const screenY = horizonY + dy;
    const { centerX, halfRoadW, scale } = projectRoadScanline({
      dy,
      roadHeight,
      roadCurve,
      farCurveDelta,
      playerDriftX,
    });

    const rumbleW = Math.max(1, halfRoadW * 0.145);
    const leftEdgeX = centerX - halfRoadW - rumbleW;
    const rightEdgeX = centerX + halfRoadW + rumbleW;

    // 1. Every 24th slot: Grand Retro Overhead Checkpoint / Turbo Arch
    if (((slotIdx % 24) + 24) % 24 === 0) {
      drawCheckpointArch(
        ctx,
        leftEdgeX - 4 * scale,
        rightEdgeX + 4 * scale,
        screenY,
        scale,
        paletteShift,
        beatPulse,
        slotIdx,
      );
      continue;
    }

    // 2. Sharp curve warning chevron signs on outside edge of bends
    if (Math.abs(roadCurve) > 0.34 && slotIdx % 3 === 1) {
      const turnDir: -1 | 1 = roadCurve > 0 ? 1 : -1;
      const outsideX =
        turnDir > 0
          ? leftEdgeX - 10 * scale
          : rightEdgeX + 10 * scale;
      drawChevronSign(ctx, outsideX, screenY, scale, turnDir, paletteShift);
    }

    // 3. Alternating Palm Trees & Retro Streetlights lining both sides of the highway
    const isPalmSlot = ((slotIdx % 3) + 3) % 3 !== 0;
    const lateralMargin = (12 + (slotIdx % 2) * 7) * scale;

    if (isPalmSlot) {
      drawPalmTree(
        ctx,
        leftEdgeX - lateralMargin,
        screenY,
        scale,
        -1,
        paletteShift,
        sway,
      );
      drawPalmTree(
        ctx,
        rightEdgeX + lateralMargin,
        screenY,
        scale,
        1,
        paletteShift,
        -sway,
      );
    } else {
      drawStreetlight(
        ctx,
        leftEdgeX - 6 * scale,
        screenY,
        scale,
        -1,
        paletteShift,
        beatPulse,
      );
      drawStreetlight(
        ctx,
        rightEdgeX + 6 * scale,
        screenY,
        scale,
        1,
        paletteShift,
        beatPulse,
      );
    }
  }
};

const drawTurboSpeedLines = (
  ctx: CanvasRenderingContext2D,
  trackState: TrackState,
  beatMetrics: BeatReactiveMetrics,
  frame: number,
) => {
  const { turbo } = trackState;
  const { beatPulse } = beatMetrics;
  if (turbo <= 0.18) return;

  const intensity = clamp01((turbo - 0.18) / 0.82);
  const lineCount = Math.round(16 + intensity * 16);
  const stepBucket = Math.floor(frame / 2);

  for (let i = 0; i < lineCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const seed = hashInt(i * 41 + stepBucket * 13);
    const yStart = Math.round(92 + seed * (CANVAS_H - 130));
    const len = Math.round((22 + hashInt(i * 19 + stepBucket * 7) * 42) * intensity);
    const alpha = (0.42 + beatPulse * 0.48) * intensity;

    const col =
      i % 3 === 0
        ? `rgba(48, 248, 255, ${alpha.toFixed(2)})`
        : i % 3 === 1
          ? `rgba(255, 248, 180, ${alpha.toFixed(2)})`
          : `rgba(255, 72, 212, ${alpha.toFixed(2)})`;

    ctx.fillStyle = col;
    // Crisp arcade edge speed streaks darting inward
    const xOuter = side < 0 ? 0 : CANVAS_W - len;
    const slant = Math.round((yStart - CANVAS_H * 0.45) * 0.045);
    const thickness = i % 4 === 0 ? 2 : 1;
    for (let s = 0; s < len; s += 3) {
      const px = xOuter + s;
      const py = yStart + Math.round(((side < 0 ? s : len - s) / Math.max(1, len)) * slant);
      ctx.fillRect(px, py, 3, thickness);
    }
  }
};

export const RoadCanvas: React.FC<RoadCanvasProps> = ({
  frame,
  trackState,
  beatMetrics,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    // Gentle hill cresting + subtle 125 BPM beat kick horizon bounce
    const beatBounce = Math.round(beatMetrics.beatPulse * 1.4);
    const horizonY = Math.round(
      BASE_HORIZON_Y - trackState.hillElevation * 16 + beatBounce,
    );

    drawSkyAndSun(ctx, horizonY, trackState, beatMetrics, frame);
    drawParallaxMountainsAndCity(ctx, horizonY, trackState, beatMetrics);
    drawPseudo3DRoad(ctx, horizonY, trackState, beatMetrics, frame);
    drawRoadsideSprites(ctx, horizonY, trackState, beatMetrics);
    drawTurboSpeedLines(ctx, trackState, beatMetrics, frame);
  }, [frame, trackState, beatMetrics]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      style={{
        width: "100%",
        height: "100%",
        display: "block",
        imageRendering: "pixelated",
      }}
    />
  );
};
