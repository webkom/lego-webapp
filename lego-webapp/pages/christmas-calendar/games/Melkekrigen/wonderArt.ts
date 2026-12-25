import { paint } from '../engine/sprites';
import { WONDER_H, WONDER_W, wonderSprite } from './buildings';
import { cowSprite } from './render';
import { WONDER_LEVELS, damageLeft, wonderCost, wonderHealth } from './rules';
import { bucket } from './scene';
import { nextLevelOf, wonderNeeds } from './sim';
import type { Wonder } from './sim';

export const SCENE_W = 150;
export const SCENE_H = 136;
const LEFT = (SCENE_W - WONDER_W) / 2;
const TOP = 20;
/** Where the statue and the cows stand */
export const FEET = TOP + WONDER_H;
const COW = 14;
/** Where the statue is in the drawing */
export const STATUE = { x: LEFT, y: TOP };

export type WonderLook = {
  level: number;
  /** How many cows are at work */
  cows: number;
  /** From 0 to 1 */
  health: number;
  started: boolean;
  /** Seconds since attackers got to the workers */
  slain?: number;
};

export const healthOf = (wonder: Wonder, now: number) =>
  1 -
  damageLeft(wonder.damage, now - wonder.hurtAt, wonder.level) /
    wonderHealth(wonder.level);

export const lookOf = (
  wonder: Wonder | null | undefined,
  now: number,
): WonderLook => {
  if (!wonder) return { level: 0, cows: 1, health: 1, started: false };
  const next = nextLevelOf(wonder);
  const paid =
    next > WONDER_LEVELS ? 1 : 1 - wonderNeeds(wonder) / wonderCost(next);
  return {
    level: wonder.level,
    cows: 2 + Math.round(paid * 4) + (wonder.until ? 2 : 0),
    health: healthOf(wonder, now),
    started: true,
  };
};

type Ctx = CanvasRenderingContext2D;

const CRACKS: { below: number; points: [number, number][] }[] = [
  {
    below: 0.95,
    points: [
      [62, 90],
      [66, 94],
      [63, 98],
    ],
  },
  {
    below: 0.95,
    points: [
      [44, 60],
      [47, 65],
      [44, 69],
    ],
  },
  {
    below: 0.75,
    points: [
      [15, 88],
      [19, 93],
      [16, 97],
      [21, 104],
    ],
  },
  {
    below: 0.75,
    points: [
      [58, 24],
      [54, 31],
      [59, 37],
      [55, 44],
    ],
  },
  {
    below: 0.5,
    points: [
      [31, 58],
      [36, 65],
      [32, 70],
      [38, 80],
    ],
  },
  {
    below: 0.5,
    points: [
      [73, 88],
      [68, 94],
      [72, 99],
      [67, 105],
    ],
  },
  {
    below: 0.25,
    points: [
      [24, 28],
      [30, 40],
      [26, 46],
      [34, 56],
    ],
  },
  {
    below: 0.25,
    points: [
      [80, 40],
      [77, 48],
      [81, 54],
      [76, 62],
    ],
  },
];

const drawCracks = (ctx: Ctx, health: number, built: number) => {
  ctx.fillStyle = '#2a0b0a';
  CRACKS.filter((c) => health < c.below).forEach(({ points }) =>
    points.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = points[i];
      for (let at = fromY; at <= y; at++) {
        if (at < built) continue;
        const across = fromX + ((x - fromX) * (at - fromY)) / (y - fromY);
        ctx.fillRect(LEFT + Math.round(across), TOP + at, 1.6, 1);
      }
    }),
  );
};

const drawHammer = (
  ctx: Ctx,
  x: number,
  y: number,
  side: number,
  at: number,
) => {
  const lift = at < 0.6 ? at / 0.6 : Math.max(0, 1 - (at - 0.6) / 0.1);
  ctx.save();
  ctx.translate(x + side * COW * 0.4, y - COW * 0.3);
  ctx.scale(side, 1);
  ctx.rotate(1.35 - lift * 1.7);
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(-0.75, -9, 1.5, 9);
  ctx.fillStyle = '#5f6d7a';
  ctx.fillRect(-3, -12, 6, 4);
  ctx.fillStyle = '#aebbc7';
  ctx.fillRect(-3, -12, 6, 1);
  ctx.restore();
  if (at < 0.7 || at > 0.88) return;
  const spread = (at - 0.7) * 25;
  const hitX = x + side * (COW * 0.4 + 10);
  ctx.fillStyle = '#f2c94c';
  [-1, 0, 1].forEach((dir) =>
    ctx.fillRect(
      hitX + dir * spread,
      y - 3 - spread * (dir ? 0.6 : 1.2),
      1.3,
      1.3,
    ),
  );
};

/** The statue on a drawing that is held upside down */
const BLUEPRINT = [
  'LLLLLLLLLLLLLLLLLLLLL',
  'LBBBBBBBBBBBBBBBBBBBL',
  'LBBBBWWWWBBBWWWWBBBBL',
  'LBBBBWWWWBBBWWWWBBBBL',
  'LBBBBWWWWWWWWWWWWWWBL',
  'LBBBBWWWWWWWWWWWBBWBL',
  'LBBBWWWWWWWWWWWWWBWBL',
  'LBBBWWWWBWWWBWWWWBWBL',
  'LBBBWWWWWWWWWWWWWBWBL',
  'LBBBWWBBWWWWWBBWWBWBL',
  'LBBBWWBBWWWWWBBWWBWBL',
  'LBBBWWWWWWWWWWWWWYYYL',
  'LBBBBBYYYYYYYYYBBYYYL',
  'LBBBBBYBYYYYYBYBBBYBL',
  'LBBBBBYBBBYBBBYBBBBBL',
  'LBBBBBBBBBBBBBBBBBBBL',
  'LLLLLLLLLLLLLLLLLLLLL',
];
const drawBlueprint = (ctx: Ctx, x: number, top: number) => {
  const art = paint('melkekrigen-blueprint', BLUEPRINT, {
    B: '#2b62a6',
    L: '#17406f',
    W: '#e6f0fa',
    Y: '#f2c230',
  });
  ctx.drawImage(art, x - 10.5, top + 9, 21, 17);
  ctx.fillStyle = '#9c8a6e';
  ctx.fillRect(x - 12, top + 14, 3, 3);
  ctx.fillRect(x + 9, top + 14, 3, 3);
};

const drawTears = (ctx: Ctx, x: number, top: number, now: number) => {
  ctx.fillStyle = '#4aa3e0';
  [-0.27, 0.2].forEach((eye, i) =>
    [0, 0.5].forEach((later) => {
      const fall = (now * 1.1 + i * 0.3 + later) % 1;
      ctx.fillRect(x + COW * eye, top + COW * 0.5 + fall * 7, 1.4, 2);
    }),
  );
};

const drawBucket = (ctx: Ctx, x: number, side: number, spilt: boolean) => {
  if (!spilt) {
    bucket(ctx, x - 3.5, FEET - 6);
    return;
  }
  ctx.save();
  ctx.translate(x, FEET - 3);
  ctx.rotate((side * Math.PI) / 2);
  bucket(ctx, -3.5, -3);
  ctx.restore();
};

const drawSpill = (ctx: Ctx, x: number, side: number, now: number) => {
  const long = 14 + Math.sin(now * 1.5) * 2;
  const left = side > 0 ? x : x - long;
  ctx.fillStyle = '#b9cbdc';
  ctx.fillRect(left - 1, FEET - 1, long + 2, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(left, FEET - 1, long, 4);
};

const drawSlain = (
  ctx: Ctx,
  x: number,
  y: number,
  side: number,
  since: number,
) => {
  const fade = 1 - (since - 0.9) / 0.6;
  if (fade <= 0) return;
  const top = Math.min(y - COW / 2 + since * since * 130, FEET - COW / 2 + 2);
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade);
  ctx.translate(x - side * Math.min(1, since) * 10, top);
  ctx.rotate((-side * Math.min(1, since * 2.5) * Math.PI) / 2);
  ctx.drawImage(cowSprite('worker'), -COW / 2, -COW / 2, COW, COW);
  ctx.restore();
};

const HOLES: { below: number; at: [number, number] }[] = [
  { below: 0.6, at: [58, 92] },
  { below: 0.6, at: [30, 77] },
  { below: 0.45, at: [12, 98] },
  { below: 0.45, at: [54, 52] },
  { below: 0.3, at: [28, 46] },
  { below: 0.3, at: [70, 66] },
  { below: 0.15, at: [44, 30] },
  { below: 0.15, at: [36, 62] },
];

const drawHoles = (ctx: Ctx, health: number, built: number) =>
  HOLES.filter((h) => health < h.below && h.at[1] >= built).forEach(
    ({ at: [x, y] }) => {
      ctx.fillStyle = '#5a1210';
      ctx.fillRect(LEFT + x - 1, TOP + y + 1, 8, 4);
      ctx.fillStyle = '#2a0b0a';
      ctx.fillRect(LEFT + x, TOP + y, 6, 5);
      ctx.fillRect(LEFT + x + 2, TOP + y - 1, 3, 7);
    },
  );

/** Small stones that come loose, more of them the worse it is */
const drawStones = (ctx: Ctx, health: number, built: number, now: number) => {
  const many = Math.ceil((0.75 - health) * 10);
  for (let i = 0; i < many; i++) {
    const fall = (now * 0.7 + i * 0.37) % 1;
    const from = Math.max(built, 30 + ((i * 23) % 60));
    ctx.fillStyle = i % 2 ? '#8a96a3' : '#a3201b';
    ctx.fillRect(
      LEFT + 12 + ((i * 29) % 64),
      TOP + from + fall * fall * (WONDER_H - from),
      2,
      2,
    );
  }
};

const FIRES: { below: number; at: [number, number] }[] = [
  { below: 0.3, at: [14, 87] },
  { below: 0.3, at: [68, 87] },
  { below: 0.15, at: [30, 74] },
  { below: 0.15, at: [56, 62] },
  { below: 0.15, at: [42, 87] },
];

const drawFires = (ctx: Ctx, health: number, built: number, now: number) =>
  FIRES.filter((f) => health < f.below && f.at[1] >= built).forEach(
    ({ at: [x, y] }, i) => {
      const left = LEFT + x;
      const foot = TOP + y;
      for (let puff = 0; puff < 3; puff++) {
        const rise = (now * 0.5 + puff / 3 + i * 0.2) % 1;
        const size = 3 + rise * 5;
        ctx.fillStyle = `rgba(70, 70, 78, ${0.45 * (1 - rise)})`;
        ctx.fillRect(
          left - size / 2 + Math.sin(now * 2 + puff) * 2,
          foot - 9 - rise * 26,
          size,
          size,
        );
      }
      ['#e8622c', '#ffb02e', '#fff3b0'].forEach((color, layer) => {
        const wide = 8 - layer * 2.5;
        const tall =
          (11 - layer * 3.5) *
          (0.8 + Math.abs(Math.sin(now * 9 + i * 2 + layer)) * 0.35);
        ctx.fillStyle = color;
        ctx.fillRect(left - wide / 2, foot - tall * 0.6, wide, tall * 0.6);
        ctx.fillRect(left - wide / 4, foot - tall, wide / 2, tall * 0.5);
      });
    },
  );

/** On the map there is only room for the statue and those who stand on it */
export const drawWonder = (
  ctx: Ctx,
  look: WonderLook,
  now: number,
  onMap = false,
) => {
  const { level, cows, health, started, slain = 0 } = look;
  const done = level >= WONDER_LEVELS;
  const built = done ? 0 : Math.round(86 * (1 - level / WONDER_LEVELS));
  const sad = health < 0.6;

  ctx.drawImage(wonderSprite(level, true), LEFT, TOP, WONDER_W, WONDER_H);
  drawCracks(ctx, health, built);
  drawHoles(ctx, health, built);
  drawStones(ctx, health, built, now);
  drawFires(ctx, health, built, now);

  if (sad && built < 78) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(LEFT + 6, TOP + 82, 1.6, 4);
    [0, 0.33, 0.66].forEach((later) => {
      const fall = (now * 0.9 + later) % 1;
      ctx.fillRect(LEFT + 6, TOP + 85 + fall * 20, 1.6, 2.6);
    });
  }

  if (!onMap)
    [
      { side: 1, stone: 13, bucketX: 33 },
      { side: -1, stone: SCENE_W - 20, bucketX: SCENE_W - 33 },
    ].forEach(({ side, stone, bucketX }) => {
      ctx.fillStyle = '#8a96a3';
      ctx.fillRect(stone, FEET - 5, 7, 5);
      ctx.fillStyle = '#c3ccd5';
      ctx.fillRect(stone, FEET - 5, 7, 1.4);
      if (sad) drawSpill(ctx, bucketX, -side, now);
      drawBucket(ctx, bucketX, side, sad);
    });

  const plank = done ? FEET : TOP + built - 1;
  const spots = [
    { x: LEFT + 34, y: plank, side: 1 },
    { x: 7, y: FEET, side: 1 },
    { x: LEFT + 56, y: plank, side: -1 },
    { x: SCENE_W - 7, y: FEET, side: -1 },
    { x: LEFT + 14, y: plank, side: 1 },
    { x: 26, y: FEET, side: -1 },
    { x: LEFT + 76, y: plank, side: -1 },
    { x: SCENE_W - 26, y: FEET, side: 1 },
  ];
  spots
    .filter((_, i) => i < cows && !(done && i % 2 === 0))
    .filter(({ y }) => !onMap || (y === plank && !done))
    .forEach(({ x, y, side }, i) => {
      const at = (now * (sad ? 0.8 : 1.3) + i * 0.37) % 1;
      const works = started && !done;
      const dead = slain - i * 0.2;
      if (dead > 0) {
        drawSlain(ctx, x, y, side, dead);
        return;
      }
      const hop = done && !sad ? Math.abs(Math.sin(now * 6 + i)) * 6 : 0;
      const duck = works && at > 0.68 && at < 0.85 ? 1 : 0;
      const top = y - COW - hop + duck;
      ctx.drawImage(cowSprite('worker'), x - COW / 2, top, COW, COW - duck);
      if (sad) drawTears(ctx, x, top, now + i * 0.21);
      if (!started) drawBlueprint(ctx, x, top);
      if (works) drawHammer(ctx, x, y, side, at);
    });
};
