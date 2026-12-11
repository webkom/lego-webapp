// Glass shapes are surfaces of revolution: a profile of (height, radius)
// points from the base up to the rim, linearly interpolated in between.

export type GlassKind = 'tumbler' | 'jar' | 'fishbowl' | 'vase' | 'bowl';

export type ProfilePoint = { y: number; r: number };

export type Glass = {
  kind: GlassKind;
  height: number;
  profile: ProfilePoint[];
  rimRadius: number;
  // Narrowest radius from the widest point up to the rim; pieces must fit
  // through it on the way in.
  neckRadius: number;
  // Volume below USABLE_HEIGHT of the glass; pieces are sized from this so
  // even wide-topped glasses like the bowl don't overflow
  volume: number;
};

// Top of the thick glass base; pieces rest here, not at y = 0
export const GLASS_FLOOR = 0.14;

export const MIN_COUNT = 30;
export const MAX_COUNT = 200;

// Log-normal around ~75: most rounds land in 50–110, but anything from 30 to
// 200 can show up.
const COUNT_MEDIAN = 75;
const COUNT_SIGMA = 0.45;

const USABLE_HEIGHT = 0.8;
const FILL_MIN = 0.35;
const FILL_MAX = 0.7;
// How densely pieces settle (share of space actually filled)
export const DEFAULT_PACKING = 0.6;

const MIN_HALF_SIZE = 0.09;
const MAX_HALF_SIZE = 0.32;

const p = (y: number, r: number): ProfilePoint => ({ y, r });

const fishbowl = (): ProfilePoint[] => {
  const center = 1.3;
  const radius = 1.5;
  const from = Math.asin(-center / radius);
  const to = Math.acos(0.6);
  const steps = 12;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / steps;
    return p(center + Math.sin(t) * radius, Math.cos(t) * radius);
  });
};

const PROFILES: Record<GlassKind, ProfilePoint[]> = {
  tumbler: [p(0, 0.88), p(2.8, 1.18)],
  jar: [p(0, 1.2), p(2.05, 1.26), p(2.35, 1.06), p(2.5, 0.98), p(2.75, 0.98)],
  fishbowl: fishbowl(),
  vase: [
    p(0, 0.76),
    p(0.8, 1.15),
    p(1.6, 1.1),
    p(2.3, 0.8),
    p(2.7, 0.74),
    p(3.0, 0.92),
  ],
  bowl: [p(0, 0.8), p(0.4, 1.22), p(1.0, 1.52), p(1.6, 1.66), p(1.9, 1.68)],
};

const randomRange = (min: number, max: number) =>
  min + Math.random() * (max - min);

export const makeGlass = (kind: GlassKind): Glass => {
  const sx = randomRange(0.93, 1.07);
  const sy = randomRange(0.93, 1.05);
  const profile = PROFILES[kind].map((pt) => p(pt.y * sy, pt.r * sx));
  const height = profile[profile.length - 1].y;

  let widest = 0;
  for (let i = 1; i < profile.length; i++) {
    if (profile[i].r > profile[widest].r) widest = i;
  }
  const neckRadius = Math.min(...profile.slice(widest).map((pt) => pt.r));

  const glass: Glass = {
    kind,
    height,
    profile,
    rimRadius: profile[profile.length - 1].r,
    neckRadius,
    volume: 0,
  };

  // Frustum sum from the floor up, in thin slices
  const slices = 60;
  const dy = (height * USABLE_HEIGHT - GLASS_FLOOR) / slices;
  for (let i = 0; i < slices; i++) {
    const r = glassRadius(glass, GLASS_FLOOR + (i + 0.5) * dy);
    glass.volume += Math.PI * r * r * dy;
  }
  return glass;
};

export const glassRadius = (glass: Glass, y: number) => {
  const { profile } = glass;
  if (y <= profile[0].y) return profile[0].r;
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1];
    const b = profile[i];
    if (y <= b.y) return a.r + ((b.r - a.r) * (y - a.y)) / (b.y - a.y);
  }
  return glass.rimRadius;
};

const gaussian = () => {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export const sampleCount = () => {
  for (;;) {
    const n = Math.round(
      Math.exp(Math.log(COUNT_MEDIAN) + COUNT_SIGMA * gaussian()),
    );
    if (n >= MIN_COUNT && n <= MAX_COUNT) return n;
  }
};

// Pick a piece size so `count` pieces fill a random share of the glass. Fill
// level and piece size both vary, so the player can't just read the count
// off the height of the pile.
export const pieceHalfSize = (
  glass: Glass,
  count: number,
  colScale: number,
  colSquash: number,
  packing = DEFAULT_PACKING,
) => {
  const fill = randomRange(FILL_MIN, FILL_MAX);
  const unitVolume = ((4 / 3) * Math.PI * colScale ** 3) / colSquash / packing;
  const size = Math.cbrt((fill * glass.volume) / (count * unitVolume));
  const maxSize = Math.min(MAX_HALF_SIZE, glass.neckRadius * 0.35);
  return Math.max(MIN_HALF_SIZE, Math.min(maxSize, size));
};
