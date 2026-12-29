import {
  type CalculateMetadataFunction,
  Composition,
  staticFile,
} from "remotion";
import { getAudioDuration } from "./get-audio-duration";
import {
  StarGuitarVisual,
  type StarGuitarVisualProps,
} from "./StarGuitarVisual/StarGuitarVisual";
import {
  DEFAULT_BPM,
  DEFAULT_DURATION_SEC,
  TOP_GEAR_FPS,
  TOP_GEAR_HEIGHT,
  TOP_GEAR_WIDTH,
} from "./top-gear-visualizer/timelineConfig";
import {
  TopGearBigBeat,
  type TopGearBigBeatProps,
} from "./top-gear-visualizer/TopGearBigBeat";

const calculateMetadata: CalculateMetadataFunction<
  StarGuitarVisualProps
> = async ({ props }) => {
  try {
    const durationInSeconds = await getAudioDuration(props.audioSrc);
    return {
      durationInFrames: Math.max(1, Math.ceil(durationInSeconds * 60)),
    };
  } catch {
    return {};
  }
};

const calculateTopGearMetadata: CalculateMetadataFunction<
  TopGearBigBeatProps
> = async ({ props }) => {
  if (!props.audioSrc) {
    return {
      props: {
        ...props,
        hasAudio: false,
      },
    };
  }

  try {
    const durationInSeconds = await getAudioDuration(props.audioSrc);
    return {
      durationInFrames: Math.max(
        1,
        Math.ceil(durationInSeconds * TOP_GEAR_FPS),
      ),
      props: {
        ...props,
        hasAudio: true,
      },
    };
  } catch {
    // Clean procedural 125 BPM fallback when public/track.mp3 is not added yet
    return {
      props: {
        ...props,
        hasAudio: false,
      },
    };
  }
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StarGuitarVisual"
        component={StarGuitarVisual}
        durationInFrames={12553}
        fps={60}
        width={1920}
        height={1080}
        calculateMetadata={calculateMetadata}
        defaultProps={{
          audioSrc: staticFile("star-guitar.mp3"),
          bpm: 126,
          title: "Seamless Momentum",
          subtitle: "Twilight Express · 1920×1080",
          bassSensitivity: 1,
        }}
      />
      <Composition
        id="TopGearBigBeat"
        component={TopGearBigBeat}
        durationInFrames={DEFAULT_DURATION_SEC * TOP_GEAR_FPS}
        fps={TOP_GEAR_FPS}
        width={TOP_GEAR_WIDTH}
        height={TOP_GEAR_HEIGHT}
        calculateMetadata={calculateTopGearMetadata}
        defaultProps={{
          audioSrc: staticFile("track.mp3"),
          hasAudio: false,
          bpm: DEFAULT_BPM,
          enableCrt: true,
        }}
      />
    </>
  );
};
