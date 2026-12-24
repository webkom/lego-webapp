import { clamp, mulberry } from '../engine/math';
import type { Vec } from '../engine/math';

export type Ground = 'water' | 'mountain' | 'sand' | 'grass' | 'snow';

type Spot = [x: number, y: number, radius: number];

const RIVERS: [number, number][][] = [
  [
    [29, -4],
    [34, 10],
    [27, 23],
    [33, 36],
    [45, 45],
    [55, 58],
    [52, 71],
    [60, 84],
    [54, 98],
    [61, 118],
    [55, 134],
    [64, 148],
    [60, 166],
  ],
  [
    [166, 40],
    [152, 47],
    [138, 36],
    [124, 40],
    [110, 31],
    [98, 38],
    [84, 34],
    [72, 45],
    [50, 50],
  ],
  [
    [166, 118],
    [150, 112],
    [137, 120],
    [122, 134],
    [104, 130],
    [84, 136],
    [63, 146],
  ],
];
const RIVER_WIDTH = 1.3;
const LAKES: Spot[] = [
  [48, 49, 6],
  [20, 86, 6.5],
  [98, 82, 5.5],
  [137, 119, 7],
  [24, 142, 6],
  [140, 14, 5],
];
const RANGES: [number, number][][] = [
  [
    [70, 10],
    [84, 15],
    [101, 11],
  ],
  [
    [7, 44],
    [13, 56],
    [11, 66],
  ],
  [
    [78, 100],
    [90, 107],
    [106, 104],
  ],
  [
    [134, 62],
    [146, 72],
    [144, 88],
  ],
  [
    [88, 151],
    [106, 148],
    [118, 154],
  ],
];
const RANGE_WIDTH = 3.6;
const DESERTS: Spot[] = [
  [8, 14, 9],
  [17, 22, 9],
  [9, 30, 8],
  [98, 54, 9],
  [109, 60, 10],
  [104, 68, 7],
  [32, 108, 9],
  [43, 113, 8],
  [73, 22, 7],
  [83, 25, 6],
  [153, 97, 8],
  [130, 82, 7],
  [80, 124, 8],
  [153, 26, 7],
  [6, 124, 8],
  [43, 149, 8],
  [151, 150, 8],
];
const MEADOWS: Spot[] = [
  [48, 12, 8],
  [57, 19, 7],
  [29, 63, 9],
  [38, 70, 8],
  [32, 77, 6],
  [74, 62, 7],
  [80, 70, 9],
  [110, 90, 8],
  [113, 80, 6],
  [113, 20, 7],
  [8, 100, 7],
  [14, 107, 6],
  [127, 54, 6],
  [119, 112, 8],
  [110, 118, 6],
  [135, 143, 9],
  [77, 152, 6],
  [40, 128, 8],
  [32, 124, 6],
  [8, 153, 8],
  [122, 8, 7],
  [154, 62, 6],
];

const CELL = 5;
const SIDE = 70;
const random = mulberry(2404);
const BUMPS = Array.from({ length: SIDE * SIDE }, () => random() * 2 - 1);

/** Uneven ground, from -1 to 1 */
const bump = (x: number, y: number) => {
  const cx = clamp(x / CELL + 2, 0, SIDE - 2);
  const cy = clamp(y / CELL + 2, 0, SIDE - 2);
  const col = Math.floor(cx);
  const row = Math.floor(cy);
  const at = (dx: number, dy: number) => BUMPS[(row + dy) * SIDE + col + dx];
  const above = at(0, 0) + (at(1, 0) - at(0, 0)) * (cx - col);
  const below = at(0, 1) + (at(1, 1) - at(0, 1)) * (cx - col);
  return above + (below - above) * (cy - row);
};

const length = (x: number, y: number) => Math.sqrt(x * x + y * y);

const toLines = (lines: [number, number][][], x: number, y: number) => {
  let best = Infinity;
  lines.forEach((line) => {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1];
      const dx = line[i][0] - ax;
      const dy = line[i][1] - ay;
      const part = clamp(
        ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy),
        0,
        1,
      );
      best = Math.min(best, length(x - ax - dx * part, y - ay - dy * part));
    }
  });
  return best;
};

const toLakes = (x: number, y: number) =>
  LAKES.reduce(
    (best, [lx, ly, radius]) => Math.min(best, length(x - lx, y - ly) - radius),
    Infinity,
  );

/** 1 in the middle and 0 at the edge */
const inside = (spots: Spot[], x: number, y: number) =>
  spots.reduce(
    (most, [sx, sy, radius]) =>
      Math.max(most, 1 - length(x - sx, y - sy) / radius),
    0,
  );

/** The landscape is drawn on 160 x 160 */
const STRETCH = 160 / 120;

export const landAt = (at: Vec): { ground: Ground; soil: number } => {
  const spot = { x: at.x * STRETCH, y: at.y * STRETCH };
  const uneven = bump(spot.x * 1.7, spot.y * 1.7);
  const x = spot.x + bump(spot.x * 0.6, spot.y * 0.6) * 7 + uneven * 2.2;
  const y =
    spot.y +
    bump(spot.y * 0.6 + 80, spot.x * 0.6 + 80) * 7 +
    bump(spot.y * 1.7, spot.x * 1.7) * 2.2;
  const shore = Math.min(toLines(RIVERS, x, y) - RIVER_WIDTH, toLakes(x, y));
  const rock = toLines(RANGES, x, y) - RANGE_WIDTH;
  if (shore <= 0) return { ground: 'water', soil: 0 };
  if (rock <= 0) return { ground: 'mountain', soil: 0 };
  const meadow = clamp(inside(MEADOWS, x, y) * 1.6 - 0.45, 0, 1);
  const desert = clamp(inside(DESERTS, x, y) * 1.6, 0, 1);
  const good = meadow + clamp(1 - shore / 3.2, 0, 1) * 0.5;
  const bad = Math.max(desert * 0.5, clamp(1 - rock / 5, 0, 1) * 0.35);
  const soil = clamp(Math.round((1 + good - bad) * 20) / 20, 0.5, 2);
  const ground = soil <= 0.85 ? 'sand' : soil >= 1.15 ? 'grass' : 'snow';
  return { ground, soil };
};

/** From 0.5 to 2, or 0 on water and mountains */
export const fertility = (spot: Vec) => landAt(spot).soil;

export const canBuildOn = (spot: Vec) => landAt(spot).soil > 0;

const PER_UNIT = 3;
const COLORS: Record<Ground, [string, string]> = {
  water: ['#4f93c4', '#6dabd6'],
  mountain: ['#9aa5b1', '#a8b3be'],
  sand: ['#dcc48e', '#d1b67c'],
  grass: ['#a9d08a', '#9cc67c'],
  snow: ['#eaf0f6', '#e3ebf3'],
};
const RICH: [string, string] = ['#6fb257', '#63a64c'];
const POOR: [string, string] = ['#c79f5f', '#bb9252'];
const SHORE = '#d9ecf7';

export const tonesOf = ({ ground, soil }: ReturnType<typeof landAt>) =>
  ground === 'grass' && soil >= 1.6
    ? RICH
    : ground === 'sand' && soil <= 0.65
      ? POOR
      : COLORS[ground];

export const LEGEND: [string, string][] = [
  [RICH[0], 'Svært god jord'],
  [COLORS.grass[0], 'God jord'],
  [COLORS.snow[0], 'Vanlig'],
  [COLORS.sand[0], 'Dårlig jord'],
  [POOR[0], 'Svært dårlig jord'],
];

let picture: HTMLCanvasElement | null = null;
export const landPicture = (size: number) => {
  if (picture) return picture;
  const canvas = document.createElement('canvas');
  const side = size * PER_UNIT;
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d')!;
  const speckle = mulberry(5);
  const lands = Array.from({ length: side * side }, (_, i) =>
    landAt({
      x: (i % side) / PER_UNIT,
      y: Math.floor(i / side) / PER_UNIT,
    }),
  );
  lands.forEach((land, i) => {
    const byWater =
      land.ground !== 'water' &&
      [i - 1, i + 1, i - side, i + side].some(
        (n) => lands[n]?.ground === 'water',
      );
    ctx.fillStyle = byWater ? SHORE : tonesOf(land)[speckle() < 0.14 ? 1 : 0];
    ctx.fillRect(i % side, Math.floor(i / side), 1, 1);
  });
  picture = canvas;
  return canvas;
};
