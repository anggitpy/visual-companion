import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  useVideoConfig,
} from "remotion";

type ParallaxMidgroundProps = {
  readonly frame: number;
  readonly bpm: number;
  readonly kickPunch: number;
  readonly midEnergy: number;
};

// Wide 3840px seamless panorama so buildings, viaducts, and tree groves feel rich and varied
const TILE_WIDTH = 3840;

type WindowSpec = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly phase: number;
};

const TOWN_WINDOWS: ReadonlyArray<WindowSpec> = [
  // Cluster 1: countryside cottages (x ~ 540..840)
  { x: 562, y: 742, w: 12, h: 16, phase: 0.2 },
  { x: 584, y: 742, w: 12, h: 16, phase: 1.1 },
  { x: 646, y: 730, w: 11, h: 15, phase: 2.3 },
  { x: 666, y: 730, w: 11, h: 15, phase: 0.7 },
  { x: 646, y: 754, w: 11, h: 14, phase: 3.1 },
  { x: 742, y: 736, w: 13, h: 16, phase: 1.8 },
  { x: 766, y: 736, w: 13, h: 16, phase: 4.0 },
  { x: 790, y: 736, w: 13, h: 16, phase: 2.7 },
  // Cluster 2: station & industrial mill (x ~ 1660..2150)
  { x: 1690, y: 724, w: 16, h: 14, phase: 0.5 },
  { x: 1716, y: 724, w: 16, h: 14, phase: 1.9 },
  { x: 1742, y: 724, w: 16, h: 14, phase: 3.4 },
  { x: 1814, y: 712, w: 12, h: 22, phase: 0.9 },
  { x: 1838, y: 712, w: 12, h: 22, phase: 2.2 },
  { x: 1862, y: 712, w: 12, h: 22, phase: 4.6 },
  { x: 1966, y: 734, w: 14, h: 14, phase: 1.4 },
  { x: 1990, y: 734, w: 14, h: 14, phase: 2.8 },
  { x: 2054, y: 728, w: 12, h: 16, phase: 3.9 },
  { x: 2076, y: 728, w: 12, h: 16, phase: 0.3 },
  // Cluster 3: hillside town & apartment blocks (x ~ 2920..3390)
  { x: 2948, y: 718, w: 11, h: 14, phase: 1.2 },
  { x: 2968, y: 718, w: 11, h: 14, phase: 2.5 },
  { x: 2948, y: 742, w: 11, h: 14, phase: 4.1 },
  { x: 3036, y: 704, w: 14, h: 16, phase: 0.8 },
  { x: 3060, y: 704, w: 14, h: 16, phase: 1.7 },
  { x: 3084, y: 704, w: 14, h: 16, phase: 3.2 },
  { x: 3036, y: 732, w: 14, h: 16, phase: 2.1 },
  { x: 3084, y: 732, w: 14, h: 16, phase: 4.9 },
  { x: 3172, y: 726, w: 12, h: 15, phase: 1.5 },
  { x: 3194, y: 726, w: 12, h: 15, phase: 3.7 },
  { x: 3268, y: 738, w: 12, h: 15, phase: 0.4 },
  { x: 3290, y: 738, w: 12, h: 15, phase: 2.9 },
];

const PineTree: React.FC<{
  readonly x: number;
  readonly baseY: number;
  readonly height: number;
  readonly width: number;
  readonly fill: string;
}> = ({ x, baseY, height, width, fill }) => {
  const half = width / 2;
  const top = baseY - height;
  const d = [
    `M ${x} ${top}`,
    `L ${x + half * 0.58} ${top + height * 0.34}`,
    `L ${x + half * 0.3} ${top + height * 0.34}`,
    `L ${x + half * 0.82} ${top + height * 0.66}`,
    `L ${x + half * 0.48} ${top + height * 0.66}`,
    `L ${x + half} ${baseY}`,
    `L ${x - half} ${baseY}`,
    `L ${x - half * 0.48} ${top + height * 0.66}`,
    `L ${x - half * 0.82} ${top + height * 0.66}`,
    `L ${x - half * 0.3} ${top + height * 0.34}`,
    `L ${x - half * 0.58} ${top + height * 0.34}`,
    "Z",
  ].join(" ");
  return <path d={d} fill={fill} />;
};

const CypressTree: React.FC<{
  readonly x: number;
  readonly baseY: number;
  readonly height: number;
  readonly radius: number;
  readonly fill: string;
}> = ({ x, baseY, height, radius, fill }) => {
  const top = baseY - height;
  const d = `M ${x} ${top} C ${x + radius * 1.15} ${top + height * 0.25}, ${x + radius} ${baseY - height * 0.2}, ${x + radius * 0.38} ${baseY} L ${x - radius * 0.38} ${baseY} C ${x - radius} ${baseY - height * 0.2}, ${x - radius * 1.15} ${top + height * 0.25}, ${x} ${top} Z`;
  return <path d={d} fill={fill} />;
};

export const ParallaxMidground: React.FC<ParallaxMidgroundProps> = ({
  frame,
  bpm,
  kickPunch,
  midEnergy,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const timeInSeconds = frame / fps;
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 1 full 3840px panorama every 24 beats (6 bars at 126 BPM = ~336 px/s)
  const speedPxPerSec = (TILE_WIDTH * (bpm / 60)) / 24;
  const offset = (timeInSeconds * speedPxPerSec) % TILE_WIDTH;

  const silhouetteColor = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#261433", "#1a0e29", "#0c0a1d"],
  );
  const backTreeColor = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#351c45", "#241336", "#110f29"],
  );
  const rimHighlight = interpolateColors(
    progress,
    [0, 0.5, 1],
    ["#e87d68", "#b34663", "#4c2b59"],
  );

  // Warm town windows brighten steadily from sunset into twilight
  const windowBaseOpacity = interpolate(progress, [0.05, 0.65], [0.22, 0.96], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: TILE_WIDTH * 2,
          height: 1080,
          translate: `${-offset}px 0px`,
        }}
      >
        <svg
          width={TILE_WIDTH * 2}
          height={1080}
          viewBox={`0 0 ${TILE_WIDTH * 2} 1080`}
        >
          {[0, TILE_WIDTH].map((tileX) => (
            <g key={tileX} transform={`translate(${tileX}, 0)`}>
              {/* Back silhouette tree line & low rolling hill base */}
              <path
                d="M 0 1080 L 0 778 C 190 762, 340 788, 520 772 C 740 754, 960 792, 1210 778 C 1470 764, 1730 786, 1980 770 C 2280 752, 2520 790, 2820 776 C 3120 762, 3460 788, 3840 778 L 3840 1080 Z"
                fill={backTreeColor}
              />

              {/* Section A: Cypress & Pine Grove (x: 40..500) */}
              <PineTree x={78} baseY={790} height={155} width={64} fill={silhouetteColor} />
              <PineTree x={132} baseY={794} height={124} width={52} fill={backTreeColor} />
              <PineTree x={182} baseY={788} height={176} width={72} fill={silhouetteColor} />
              <CypressTree x={256} baseY={786} height={164} radius={22} fill={silhouetteColor} />
              <CypressTree x={294} baseY={788} height={138} radius={18} fill={backTreeColor} />
              <PineTree x={358} baseY={792} height={148} width={62} fill={silhouetteColor} />
              <circle cx={430} cy={742} r={46} fill={silhouetteColor} />
              <circle cx={468} cy={756} r={36} fill={silhouetteColor} />

              {/* Section B: Nostalgic Countryside Village & Water Tower (x: 520..960) */}
              {/* Gabled Cottage 1 */}
              <path
                d="M 545 810 L 545 726 L 582 694 L 619 726 L 619 810 Z"
                fill={silhouetteColor}
              />
              <rect x={596} y={692} width={11} height={26} fill={silhouetteColor} />
              {/* Tall Townhouse */}
              <path
                d="M 628 810 L 628 708 L 664 676 L 700 708 L 700 810 Z"
                fill={silhouetteColor}
              />
              {/* Long Farmhouse */}
              <path
                d="M 720 810 L 720 722 L 732 706 L 814 706 L 826 722 L 826 810 Z"
                fill={silhouetteColor}
              />
              {/* Vintage Water Tower */}
              <rect x={878} y={698} width={6} height={112} fill={silhouetteColor} />
              <rect x={908} y={698} width={6} height={112} fill={silhouetteColor} />
              <line
                x1={881}
                y1={725}
                x2={911}
                y2={765}
                stroke={silhouetteColor}
                strokeWidth={3.5}
              />
              <line
                x1={911}
                y1={725}
                x2={881}
                y2={765}
                stroke={silhouetteColor}
                strokeWidth={3.5}
              />
              <path
                d="M 866 702 L 866 656 L 896 638 L 926 656 L 926 702 Z"
                fill={silhouetteColor}
              />

              {/* Section C: Arched Stone Viaduct Bridge over Valley (x: 1020..1580) */}
              <g fill={silhouetteColor}>
                <rect x={1020} y={716} width={540} height={18} />
                {[0, 1, 2, 3, 4].map((archIdx) => {
                  const ax = 1030 + archIdx * 106;
                  return (
                    <path
                      key={archIdx}
                      d={`M ${ax} 825 L ${ax} 730 L ${ax + 106} 730 L ${ax + 106} 825 L ${ax + 90} 825 L ${ax + 90} 768 C ${ax + 90} 740, ${ax + 16} 740, ${ax + 16} 768 L ${ax + 16} 825 Z`}
                    />
                  );
                })}
              </g>
              {/* Subtle sunset rim highlight along viaduct parapet */}
              <line
                x1={1020}
                y1={716}
                x2={1560}
                y2={716}
                stroke={rimHighlight}
                strokeWidth={2}
                opacity={0.45 + kickPunch * 0.25}
              />

              {/* Section D: Industrial Rail Yard, Sawtooth Mill & Smokestacks (x: 1650..2240) */}
              <path
                d="M 1665 815 L 1665 708 L 1705 688 L 1705 708 L 1745 688 L 1745 708 L 1785 688 L 1785 815 Z"
                fill={silhouetteColor}
              />
              {/* Brick Mill Warehouse */}
              <rect x={1796} y={692} width={104} height={125} fill={silhouetteColor} />
              {/* Twin Industrial Smokestacks */}
              <path
                d="M 1912 815 L 1918 606 L 1933 606 L 1939 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 1948 815 L 1953 638 L 1966 638 L 1971 815 Z"
                fill={silhouetteColor}
              />
              {/* Subtle drifting sunset steam wisp */}
              <path
                d="M 1925 606 C 1945 588, 1982 586, 2018 576 C 2042 570, 2068 574, 2088 566"
                fill="none"
                stroke={rimHighlight}
                strokeWidth={8}
                strokeLinecap="round"
                opacity={0.18 + kickPunch * 0.1}
              />
              {/* Depot & Silos */}
              <path
                d="M 1952 815 L 1952 720 L 2016 704 L 2016 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 2036 815 L 2036 710 L 2070 684 L 2104 710 L 2104 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 2128 815 L 2128 692 C 2128 668, 2174 668, 2174 692 L 2174 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 2178 815 L 2178 708 C 2178 688, 2216 688, 2216 708 L 2216 815 Z"
                fill={silhouetteColor}
              />

              {/* Section E: Rolling Forest & Distant Radio Mast (x: 2290..2860) */}
              <circle cx={2340} cy={748} r={54} fill={silhouetteColor} />
              <circle cx={2396} cy={736} r={62} fill={silhouetteColor} />
              <circle cx={2458} cy={754} r={48} fill={silhouetteColor} />
              <PineTree x={2528} baseY={796} height={184} width={74} fill={silhouetteColor} />
              <PineTree x={2582} baseY={798} height={152} width={60} fill={backTreeColor} />
              <PineTree x={2632} baseY={792} height={192} width={76} fill={silhouetteColor} />
              {/* Distant hilltop telecom spire with subtle red beacon */}
              <line
                x1={2715}
                y1={795}
                x2={2715}
                y2={598}
                stroke={silhouetteColor}
                strokeWidth={4}
              />
              <line
                x1={2698}
                y1={648}
                x2={2732}
                y2={648}
                stroke={silhouetteColor}
                strokeWidth={3}
              />
              <circle
                cx={2715}
                cy={598}
                r={5.5 + kickPunch * 4}
                fill="#ff4d5a"
                opacity={0.45 + 0.55 * (0.5 + 0.5 * Math.sin(timeInSeconds * 4.2))}
              />
              <circle cx={2715} cy={598} r={2.5} fill="#ffd6da" />
              <CypressTree x={2786} baseY={792} height={154} radius={21} fill={silhouetteColor} />
              <CypressTree x={2828} baseY={794} height={172} radius={23} fill={silhouetteColor} />

              {/* Section F: Twilight Town Skyline & Church Steeple (x: 2910..3440) */}
              <rect x={2932} y={700} width={64} height={115} fill={silhouetteColor} />
              <rect x={3018} y={684} width={96} height={132} fill={silhouetteColor} />
              {/* Narrow Church Spire */}
              <path
                d="M 3128 815 L 3128 708 L 3142 622 L 3156 708 L 3156 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 3162 815 L 3162 710 L 3194 686 L 3226 710 L 3226 815 Z"
                fill={silhouetteColor}
              />
              <path
                d="M 3250 815 L 3250 722 L 3284 698 L 3318 722 L 3318 815 Z"
                fill={silhouetteColor}
              />
              <circle cx={3378} cy={748} r={48} fill={silhouetteColor} />

              {/* Section G: Closing Forest Belt connecting seamlessly to x=3840 */}
              <PineTree x={3468} baseY={792} height={162} width={66} fill={silhouetteColor} />
              <PineTree x={3524} baseY={796} height={138} width={54} fill={backTreeColor} />
              <CypressTree x={3592} baseY={790} height={168} radius={22} fill={silhouetteColor} />
              <PineTree x={3668} baseY={794} height={180} width={72} fill={silhouetteColor} />
              <circle cx={3745} cy={754} r={46} fill={silhouetteColor} />
              <PineTree x={3808} baseY={792} height={148} width={60} fill={silhouetteColor} />

              {/* Warm glowing amber dusk windows */}
              {TOWN_WINDOWS.map((win, idx) => {
                const warmPulse =
                  0.82 +
                  0.18 * Math.sin(timeInSeconds * 1.4 + win.phase) +
                  midEnergy * 0.22;
                const opacity = Math.min(1, windowBaseOpacity * warmPulse);
                return (
                  <g key={idx} opacity={opacity}>
                    <rect
                      x={win.x - 3}
                      y={win.y - 3}
                      width={win.w + 6}
                      height={win.h + 6}
                      rx={3}
                      fill="#ffaa4c"
                      opacity={0.28 + kickPunch * 0.22}
                    />
                    <rect
                      x={win.x}
                      y={win.y}
                      width={win.w}
                      height={win.h}
                      rx={1.5}
                      fill="#ffe4a3"
                    />
                  </g>
                );
              })}

              {/* Lower ground embankment */}
              <rect x={0} y={782} width={TILE_WIDTH} height={298} fill={silhouetteColor} />
            </g>
          ))}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
