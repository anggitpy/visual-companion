# Visual Companion (Remotion)

Audio-reactive music visualizers built with [Remotion](https://www.remotion.dev/), TypeScript, and React.

Includes two isolated compositions:
- **`TopGearBigBeat`** (`1080×1920`, 9:16 portrait, 60 fps) — 16-bit SNES *Top Gear* / *OutRun* pseudo-3D racing visualizer tailored for Instagram Reels & TikTok, synced to **125 BPM** with section-driven Turbo Boost drops.
- **`StarGuitarVisual`** (`1920×1080`, 16:9 widescreen, 60 fps) — Sunset parallax train-window visualizer driven by low-frequency bass/kick energy.

> **Note:** Both `public/` (local audio tracks) and `out/` (rendered video exports) are ignored by Git via `.gitignore`.

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Launch Remotion Studio

```bash
npm run dev
```

*(On Windows PowerShell if script execution policy blocks `npm`/`npx`, use `npm.cmd run dev` and `npx.cmd remotion ...`.)*

Open the Studio URL in your browser and choose **`TopGearBigBeat`** or **`StarGuitarVisual`** in the left sidebar.

---

## Using `TopGearBigBeat` (16-Bit SNES Racing Visualizer)

### 1. Drop in your audio track

1. Create a `public/` folder in the project root (if it doesn't exist yet).
2. Place your audio file at:
   ```text
   public/track.mp3
   ```
3. Reload Remotion Studio (or run a render). `calculateTopGearMetadata` in `src/Root.tsx` automatically:
   - Measures the exact audio length and sets `durationInFrames` (at `60 fps`).
   - Mounts `<Audio src={staticFile("track.mp3")} />`.
   - Switches the beat pulses and 10-band HUD equalizer from the procedural fallback to live FFT audio analysis via `@remotion/media-utils` (`useWindowedAudioData` + `visualizeAudio`).

**Procedural Fallback (No Audio File Needed):**  
If `public/track.mp3` is not present yet, the composition renders cleanly without errors using a deterministic 125 BPM procedural beat & spectrum engine.

### 2. Configure song sections & drop timestamps

Open `src/top-gear-visualizer/timelineConfig.ts` and edit `DEFAULT_TIMELINE_SECTIONS` to match your track's exact timestamps:

```ts
{
  id: "drop-1",
  kind: "drop",           // "intro" | "verse" | "buildup" | "drop" | "breakdown" | "outro"
  label: "TURBO BOOST",   // Displayed in the retro HUD badge
  startSec: 60,           // Section start (seconds)
  endSec: 90,             // Section end (seconds)
  startKmh: 302,          // Speedometer start (km/h)
  endKmh: 318,            // Speedometer end (km/h)
  turboLevel: 1.0,        // 0..1: speed lines, cyan/magenta nitro flames, downbeat flash
  shimmerLevel: 0.25,     // 0..1: horizon heat/scanline shimmer
  paletteShift: 1.0,      // 0 = warm indigo-magenta-amber sunset, 1 = euphoric cyan-magenta-gold
  rpmStart: 0.92,         // 0..1 RPM/NITRO bar level at section start
  rpmEnd: 0.98,           // 0..1 RPM/NITRO bar level at section end
}
```

#### Section Visual Modes
| Section `kind` | Visual Behavior |
| --- | --- |
| `intro` / `breakdown` | Slower warm sunset cruise, red/white rumble strips, gentle rolling curves |
| `verse` | Mid-speed groove with steady beat bounce and sunset parallax |
| `buildup` | Accelerating speed, rising RPM gauge, horizontal horizon scanline shimmer |
| `drop` | **Turbo Boost** — speed jumps above 300 km/h, neon cyan/magenta rumble strips, edge speed lines, cyan/magenta twin nitro flames, `>> TURBO BOOST <<` callout, and downbeat RGB chromatic aberration |
| `outro` | Smooth deceleration back into deep twilight tones |

### 3. Customize props

You can change `defaultProps` in `src/Root.tsx` (or override them in Remotion Studio / CLI `--props`):

- `audioSrc` (default: `staticFile("track.mp3")`) — Path to your track inside `public/`.
- `bpm` (default: `125`) — Tempo driving beat pulses, exhaust flares, sun glow, camera bounce, and downbeat flashes.
- `enableCrt` (default: `true`) — Toggles pixel-aligned 4px CRT scanlines and light warm vignette.
- `sections` (optional) — Custom array of `SongSection` objects overriding `DEFAULT_TIMELINE_SECTIONS`.

### 4. Render `TopGearBigBeat` for Reels / TikTok

Render full 9:16 (`1080×1920`, `60 fps`) MP4 into `out/`:

```bash
npx remotion render TopGearBigBeat out/top-gear-big-beat.mp4
```

Render a single preview still at any frame (e.g., frame `3648` ≈ `01:00.8` drop):

```bash
npx remotion still TopGearBigBeat out/preview-drop.png --frame=3648
```

Override BPM or disable CRT via CLI props:

```bash
npx remotion render TopGearBigBeat out/top-gear-no-crt.mp4 --props='{"bpm":125,"enableCrt":false}'
```

### Architecture (`src/top-gear-visualizer/`)

- `TopGearBigBeat.tsx` — Root composition, optional live `<Audio>` + FFT bridge, beat-reactive camera bounce, drop downbeat chromatic aberration, and toggleable CRT overlay.
- `RoadCanvas.tsx` — Deterministic `270×480` HTML5 `<canvas>` (integer-upscaled `4×` with `image-rendering: pixelated`) rendering the dithered sunset/turbo sky, striped horizon sun, parallax mountains & city skyline, pseudo-3D curved scanline road, roadside palm trees, streetlights, curve chevrons, overhead checkpoint arches, and speed lines.
- `CarSprite.tsx` — Crisp-edge pixel-art rear-view sports car locked in the lower-third Reels/TikTok safe zone with curve-synced steering tilt, scrolling tire treads, glowing brake/tail lights, cornering sparks, and twin beat-pulsing exhaust/nitro flames.
- `RetroHUD.tsx` — Portrait-safe Top HUD (`Press Start 2P`) with BPM LED, section badge, lap/stopwatch readout, speedometer, segmented RPM/NITRO bar, 10-band LED equalizer, and color-coded stage progress minimap.
- `timelineConfig.ts` — Editable section definitions and deterministic cumulative track distance/parallax integration.
- `audioReactive.ts` — 125 BPM beat math + `@remotion/media-utils` FFT spectrum analyzer with procedural fallback.

---

## Using `StarGuitarVisual` (16:9 Widescreen)

1. Place your audio file at `public/star-guitar.mp3`.
2. Preview via `npm run dev` (select `StarGuitarVisual`) or render:
   ```bash
   npx remotion render StarGuitarVisual out/star-guitar.mp4
   ```

---

## Development Scripts

- `npm run dev` — Start Remotion Studio.
- `npm run lint` — Run ESLint and TypeScript type-checking (`eslint src && tsc`).
- `npm run build` — Bundle the Remotion project.
