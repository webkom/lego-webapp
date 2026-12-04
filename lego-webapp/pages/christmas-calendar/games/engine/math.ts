export type Vec = { x: number; y: number };

export const dist = (ax: number, ay: number, bx: number, by: number) =>
  Math.hypot(ax - bx, ay - by);

export const distance = (a: Vec, b: Vec) => dist(a.x, a.y, b.x, b.y);

export const around = (center: Vec, angle: number, length: number): Vec => ({
  x: center.x + Math.cos(angle) * length,
  y: center.y + Math.sin(angle) * length,
});

export const nearest = <T extends Vec>(points: T[], to: Vec) =>
  points.reduce<T | undefined>(
    (best, p) => (!best || distance(p, to) < distance(best, to) ? p : best),
    undefined,
  );

export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

export const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export const pick = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];

export const shuffle = <T>(list: readonly T[]) =>
  list
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

/** Random numbers that are the same every time, for scenery */
export const mulberry = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
