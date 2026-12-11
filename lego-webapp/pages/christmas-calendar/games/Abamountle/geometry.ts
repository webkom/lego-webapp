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

// Rubber duck, facing +x, built from spheres: [x, y, z, radius]
export type Ball = [number, number, number, number];
export const DUCK_BODY: Ball[] = [
  [-0.22, -0.3, 0, 0.62],
  [0.18, -0.32, 0, 0.58],
  [-0.72, -0.08, 0, 0.26],
];
export const DUCK_HEAD: Ball = [0.38, 0.48, 0, 0.42];
export const DUCK_BEAK: Ball[] = [
  [0.78, 0.42, 0, 0.15],
  [0.9, 0.4, 0, 0.12],
];
export const DUCK_EYES: Ball[] = [
  [0.6, 0.6, 0.27, 0.07],
  [0.6, 0.6, -0.27, 0.07],
];

const ballExtremes = ([x, y, z, r]: Ball): Vec3[] => [
  { x: x + r, y, z },
  { x: x - r, y, z },
  { x, y: y + r, z },
  { x, y: y - r, z },
  { x, y, z: z + r },
  { x, y, z: z - r },
];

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
  ball: null,
  beer: [
    ...makeRing(BEER_SIDES, BEER_R_BODY, BEER_Y_BOT),
    ...makeRing(BEER_SIDES, BEER_R_FOAM, BEER_Y_TOP),
    BEER_HANDLE_PTS[1],
    BEER_HANDLE_PTS[2],
  ],
  duck: [...DUCK_BODY, DUCK_HEAD, ...DUCK_BEAK].flatMap(ballExtremes),
  gift: [...CUBE_VERTS, { x: 0, y: 1.35, z: 0 }],
};
