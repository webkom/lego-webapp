import { mulberry } from '../engine/math';
import { paint } from '../engine/sprites';
import { COLS, DOUGHS, ICING, ROWS, encode, inShape } from './figure';
import type { Design } from './figure';

export const SPRITE_W = COLS + 2;
export const SPRITE_H = ROWS + 2;

export const OUTLINE = '#3a1f10';
export const GOLD = '#f2b417';

/** Rows from here down are legs, and a lifted leg moves them up one */
const KNEE = 14;

type Grid = (string | null)[][];

const colorsOf = (design: Design): Grid => {
  const dough = DOUGHS[design.bake] ?? DOUGHS[1];
  return Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLS }, (__, x) => {
      if (!inShape(x, y)) return null;
      const icing = design.cells[y * COLS + x];
      if (icing) return ICING[icing - 1];
      if (!inShape(x + 1, y) || !inShape(x, y + 1)) return dough.shade;
      if (!inShape(x - 1, y) || !inShape(x, y - 1)) return dough.light;
      return dough.base;
    }),
  );
};

/** 0 stands, 1 lifts the left leg and 2 the right */
const lift = (grid: Grid, frame: number): Grid => {
  if (frame === 0) return grid;
  const next = grid.map((row) => [...row]);
  const side = (x: number) => (frame === 1 ? x < COLS / 2 - 1 : x > COLS / 2);
  for (let y = KNEE; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (side(x)) next[y][x] = y + 1 < ROWS ? grid[y + 1][x] : null;
    }
  }
  return next;
};

const draw = (grid: Grid, outline: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  // Taps read these back pixel by pixel, to hit only what you can see
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < COLS && y < ROWS && grid[y][x] !== null;
  for (let y = -1; y <= ROWS; y++) {
    for (let x = -1; x <= COLS; x++) {
      const color = filled(x, y) ? grid[y][x] : null;
      const edge =
        !color &&
        (filled(x + 1, y) ||
          filled(x - 1, y) ||
          filled(x, y + 1) ||
          filled(x, y - 1));
      if (!color && !edge) continue;
      ctx.fillStyle = color ?? outline;
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  return canvas;
};

const frames = new Map<string, HTMLCanvasElement[]>();

/** Standing, then left and right steps. Painted once per design */
export const framesOf = (design: Design, outline = OUTLINE) => {
  const key = `${outline}${encode(design)}`;
  const cached = frames.get(key);
  if (cached) return cached;
  if (frames.size > 600) frames.clear();
  const grid = colorsOf(design);
  const made = [0, 1, 2].map((frame) => draw(lift(grid, frame), outline));
  frames.set(key, made);
  return made;
};

const ICONS = {
  star: {
    rows: [
      '...o...',
      '..oyo..',
      'ooyyyoo',
      'oyyyyyo',
      '.oyyyo.',
      '.oyoyo.',
      '.oo.oo.',
    ],
    palette: { o: '#7a4a00', y: GOLD },
  },
  cross: {
    rows: [
      'oo...oo',
      'orro.ro',
      '.orrro.',
      '..orr..',
      '.orrro.',
      'oro.oro',
      'oo...oo',
    ],
    palette: { o: '#5a0d0a', r: '#e0352b' },
  },
  arrow: {
    rows: ['ooooooo', 'orrrrro', '.orrro.', '..oro..', '...o...'],
    palette: { o: '#5a0d0a', r: '#e0352b' },
  },
  shadow: {
    rows: ['..sssssss..', 'sssssssssss', '..sssssss..'],
    palette: { s: '#cbd8e5' },
  },
};

export const icon = (name: keyof typeof ICONS) =>
  paint(`pepperkake-${name}`, ICONS[name].rows, ICONS[name].palette);

const SKY = ['#a9cbe6', '#b7d4ec', '#c6ddf1', '#d4e6f5'];
const SNOW = '#eef3f8';
const SNOW_DOT = '#dbe5ef';
const FAR_TREES = '#9fbcd6';
const WALLS = ['#c27a3e', '#b36d35', '#cf8a4b', '#a9632e'];
const ROOFS = ['#6b3518', '#7d3f1d', '#5d2c13'];
const ICING_WHITE = ICING[0];
const WINDOW = '#ffd970';
const WINDOW_DARK = '#c98f2b';
const CANDY = ['#e0352b', '#2f9e4f', '#3d7fd6', '#f5c43b', '#f28bb6'];

type Ctx = CanvasRenderingContext2D;

const rect = (
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

const drawWindow = (ctx: Ctx, x: number, y: number) => {
  rect(ctx, x - 1, y - 1, 7, 8, ICING_WHITE);
  rect(ctx, x, y, 5, 6, WINDOW);
  rect(ctx, x + 2, y, 1, 6, WINDOW_DARK);
  rect(ctx, x, y + 2, 5, 1, WINDOW_DARK);
};

const drawHouse = (
  ctx: Ctx,
  x: number,
  base: number,
  w: number,
  h: number,
  random: () => number,
) => {
  const wall = WALLS[Math.floor(random() * WALLS.length)];
  const roof = ROOFS[Math.floor(random() * ROOFS.length)];
  const top = base - h;
  rect(ctx, x, top, w, h, OUTLINE);
  rect(ctx, x + 1, top + 1, w - 2, h - 1, wall);
  rect(ctx, x + w - 3, top + 1, 2, h - 1, 'rgb(0 0 0 / 12%)');

  // A steep roof, one pixel narrower on each side per row
  const peak = Math.ceil(w / 2) + 1;
  const center = x + w / 2;
  for (let i = 0; i <= peak; i++) {
    const half = w / 2 + 2 - i;
    if (half <= 0) break;
    const y = top - i;
    rect(ctx, center - half - 1, y, half * 2 + 2, 1, OUTLINE);
    const snowy = i > peak * 0.45;
    rect(ctx, center - half, y, half * 2, 1, snowy ? ICING_WHITE : roof);
  }
  // Icing scallops along the eaves
  for (let px = x - 2; px < x + w + 2; px += 2) {
    rect(ctx, px, top, 1, 1, ICING_WHITE);
    rect(ctx, px + 1, top + 1, 1, 1, ICING_WHITE);
  }
  // Candy on the corners
  rect(ctx, x - 1, top + 1, 2, 2, CANDY[Math.floor(random() * CANDY.length)]);
  rect(
    ctx,
    x + w - 1,
    top + 1,
    2,
    2,
    CANDY[Math.floor(random() * CANDY.length)],
  );

  const door = Math.round(center - 3);
  rect(ctx, door - 1, base - 10, 8, 10, ICING_WHITE);
  rect(ctx, door, base - 9, 6, 9, '#5a2d14');
  rect(ctx, door + 4, base - 5, 1, 1, '#f5c43b');

  const windows = w >= 30 ? [x + 4, x + w - 9] : [x + 3, x + w - 8];
  windows.forEach((wx) => drawWindow(ctx, wx, top + 5));
  if (h > 24) drawWindow(ctx, Math.round(center - 2.5), top - 8);
};

const drawTree = (ctx: Ctx, cx: number, base: number, random: () => number) => {
  rect(ctx, cx - 2, base - 6, 5, 6, '#5a2d14');
  const layers = [
    { y: base - 6, half: 15, h: 11 },
    { y: base - 15, half: 12, h: 10 },
    { y: base - 23, half: 9, h: 9 },
    { y: base - 30, half: 6, h: 8 },
  ];
  layers.forEach(({ y, half, h }) => {
    for (let i = 0; i < h; i++) {
      const w = Math.max(1, Math.round(half * (1 - i / h)));
      rect(ctx, cx - w - 1, y - i, w * 2 + 3, 1, '#0f3d22');
      rect(ctx, cx - w, y - i, w * 2 + 1, 1, i < 2 ? '#2a7a43' : '#1f6b3a');
    }
    // Snow resting on each layer
    rect(ctx, cx - half + 2, y - 1, half - 2, 1, ICING_WHITE);
  });
  for (let i = 0; i < 18; i++) {
    const layer = layers[i % layers.length];
    const t = random();
    const w = Math.round(layer.half * (1 - t) - 1);
    if (w < 1) continue;
    const lx = cx + Math.round((random() * 2 - 1) * w);
    rect(
      ctx,
      lx,
      layer.y - Math.round(t * layer.h),
      1,
      1,
      CANDY[i % CANDY.length],
    );
  }
  const top = base - 38;
  rect(ctx, cx - 1, top - 3, 3, 3, GOLD);
  rect(ctx, cx - 2, top - 2, 5, 1, GOLD);
  rect(ctx, cx, top - 4, 1, 1, GOLD);
};

const drawLamp = (ctx: Ctx, x: number, base: number) => {
  rect(ctx, x, base - 18, 1, 18, '#2b3a4a');
  rect(ctx, x - 2, base - 22, 5, 4, '#2b3a4a');
  rect(ctx, x - 1, base - 21, 3, 2, WINDOW);
  rect(ctx, x - 1, base - 1, 3, 1, '#2b3a4a');
};

/** The town behind the crowd, painted once */
export const createBackdrop = (width: number, height: number, top: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const random = mulberry(2012);

  rect(ctx, 0, 0, width, top, SKY[0]);
  SKY.forEach((color, i) => rect(ctx, 0, top + i * 7, width, 7, color));
  rect(ctx, 0, top + SKY.length * 7, width, height, SKY[SKY.length - 1]);

  // Far-off forest
  for (let x = -4; x < width; x += 7) {
    const h = 6 + Math.floor(random() * 6);
    for (let i = 0; i < h; i++) {
      const w = Math.max(0, Math.round(((h - i) / h) * 4));
      rect(ctx, x - w, top + 34 - i, w * 2 + 1, 1, FAR_TREES);
    }
  }

  const ground = top + 46;
  rect(ctx, 0, ground, width, height - ground, SNOW);
  for (let i = 0; i < 160; i++) {
    rect(
      ctx,
      Math.floor(random() * width),
      ground + 6 + Math.floor(random() * (height - ground)),
      2,
      1,
      SNOW_DOT,
    );
  }

  const base = ground + 4;
  const center = width / 2;
  const houses: [number, number, number][] = [
    [-6, 26, 22],
    [22, 30, 26],
    [56, 24, 20],
    [center + 18, 26, 22],
    [center + 46, 30, 27],
    [center + 78, 26, 21],
  ];
  houses.forEach(([x, w, h]) => drawHouse(ctx, x, base, w, h, random));
  drawLamp(ctx, 52, base);
  drawLamp(ctx, center + 14, base);
  drawLamp(ctx, center + 75, base);
  drawTree(ctx, center - 2, base + 2, random);

  // A soft line of shadow where the houses meet the snow
  rect(ctx, 0, base, width, 1, '#d5e0eb');
  return canvas;
};
