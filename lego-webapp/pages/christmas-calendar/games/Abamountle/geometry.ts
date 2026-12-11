import type { ShapeKind } from './game';

export type Vec3 = { x: number; y: number; z: number };

// Rotation order X → Z → Y (yaw last). Snapping rx/rz to right angles then
// leaves a piece resting flat on one of its faces, with free yaw.
export const rotator = (rx: number, ry: number, rz: number) => {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  return (v: Vec3, scale = 1): Vec3 => {
    const x = v.x * scale;
    const y = v.y * scale;
    const z = v.z * scale;
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cz - y1 * sz;
    const y2 = x * sz + y1 * cz;
    return { x: x2 * cy + z1 * sy, y: y2, z: -x2 * sy + z1 * cy };
  };
};

export const rotateEuler = (v: Vec3, rx: number, ry: number, rz: number) =>
  rotator(rx, ry, rz)(v);

// 2x2 LEGO brick: 16 × 9.6 × 16 mm body, Ø4.8 × 1.7 mm studs (half-width = 1)
export const BRICK_H = 0.6;
export const STUD_R = 0.3;
export const STUD_H = 0.26;
export const STUD_CENTERS: Vec3[] = [
  { x: -0.5, y: BRICK_H, z: -0.5 },
  { x: 0.5, y: BRICK_H, z: -0.5 },
  { x: -0.5, y: BRICK_H, z: 0.5 },
  { x: 0.5, y: BRICK_H, z: 0.5 },
];

export const CUBE_VERTS: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

export const BRICK_VERTS: Vec3[] = CUBE_VERTS.map((v) => ({
  ...v,
  y: v.y * BRICK_H,
}));

// Committee medal ("dalj"): a striped ribbon with a medal hanging below it,
// flat in the local x/y plane (half-thickness MEDAL_T along z)
export const MEDAL_T = 0.07;
export const RIBBON_W = 0.5;
export const RIBBON_TOP = 0.95;
export const RIBBON_SIDE = 0.05;
export const RIBBON_TIP = -0.2;
export const MEDAL_Y = -0.72;
export const MEDAL_R = 0.42;

// Bottom edge of the ribbon's chevron at x
export const ribbonBottom = (x: number) =>
  RIBBON_TIP + (RIBBON_SIDE - RIBBON_TIP) * Math.min(1, Math.abs(x) / RIBBON_W);

export const BEER_SIDES = 6;
export const BEER_R_BODY = 0.78;
export const BEER_R_FOAM = 0.83;
export const BEER_Y_BOT = -1.1;
export const BEER_Y_MID = 0.45;
export const BEER_Y_TOP = 1.08;

export const makeRing = (
  sides: number,
  r: number,
  y: number,
  cx = 0,
  cz = 0,
): Vec3[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y, z: cz - Math.sin(a) * r };
  });

export const BEER_HANDLE_PTS: Vec3[] = [
  { x: BEER_R_BODY * 0.92, y: 0.28, z: 0 },
  { x: 1.18, y: 0.22, z: 0 },
  { x: 1.18, y: -0.52, z: 0 },
  { x: BEER_R_BODY * 0.92, y: -0.58, z: 0 },
];

// Convex hull points (unit space) used to keep every visible part inside the
// glass. null = sphere of radius 1.
export const HULLS: Record<ShapeKind, Vec3[] | null> = {
  lego: [
    ...BRICK_VERTS,
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => ({
        x: sx * (0.5 + STUD_R),
        y: BRICK_H + STUD_H,
        z: sz * (0.5 + STUD_R),
      })),
    ),
  ],
  abakule: null,
  beer: [
    ...makeRing(BEER_SIDES, BEER_R_BODY, BEER_Y_BOT),
    ...makeRing(BEER_SIDES, BEER_R_FOAM, BEER_Y_TOP),
    BEER_HANDLE_PTS[1],
    BEER_HANDLE_PTS[2],
  ],
  medal: [-MEDAL_T, MEDAL_T].flatMap((z) => [
    { x: -RIBBON_W, y: RIBBON_TOP, z },
    { x: RIBBON_W, y: RIBBON_TOP, z },
    { x: -MEDAL_R, y: MEDAL_Y, z },
    { x: MEDAL_R, y: MEDAL_Y, z },
    { x: 0, y: MEDAL_Y - MEDAL_R, z },
  ]),
  gift: [...CUBE_VERTS, { x: 0, y: 1.35, z: 0 }],
};
