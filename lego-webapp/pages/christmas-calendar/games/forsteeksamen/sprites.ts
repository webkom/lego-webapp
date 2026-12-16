import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { paint } from '../engine/sprites';

export type Hat =
  | 'none'
  | 'santa'
  | 'beanie'
  | 'antlers'
  | 'earmuffs'
  | 'crown';
const HATS: Hat[] = [
  'santa',
  'beanie',
  'antlers',
  'none',
  'earmuffs',
  'santa',
  'beanie',
  'crown',
];
const TRIMS = [
  '#f2f2f2',
  '#2e7d32',
  '#1565c0',
  '#f9a825',
  '#6a1b9a',
  '#c62828',
  '#00838f',
];

export const hatOf = (id: number) => HATS[Math.abs(id * 7 + 3) % HATS.length];
export const trimOf = (id: number) =>
  TRIMS[Math.abs(id * 5 + 1) % TRIMS.length];

type Px = [number, number, string];
const span = (r: number, c0: number, c1: number, ch: string): Px[] =>
  Array.from({ length: c1 - c0 + 1 }, (_, i) => [r, c0 + i, ch]);

const HAT_PIXELS: Record<Hat, Px[]> = {
  none: [],
  santa: [
    ...span(3, 3, 12, 'w'),
    ...span(2, 5, 10, 'n'),
    ...span(1, 6, 10, 'n'),
    ...span(0, 8, 10, 'n'),
    [0, 11, 'w'],
    [1, 11, 'w'],
  ],
  beanie: [
    ...span(3, 3, 12, 'u'),
    ...span(2, 4, 11, 't'),
    ...span(1, 5, 10, 't'),
    [0, 7, 'w'],
    [0, 8, 'w'],
  ],
  antlers: [
    [0, 1, 'a'],
    [1, 1, 'a'],
    [0, 14, 'a'],
    [1, 14, 'a'],
    [2, 0, 'a'],
    [2, 15, 'a'],
  ],
  earmuffs: [
    ...span(2, 4, 11, 'k'),
    [4, 0, 't'],
    [5, 0, 't'],
    [4, 1, 't'],
    [5, 1, 't'],
    [4, 14, 't'],
    [5, 14, 't'],
    [4, 15, 't'],
    [5, 15, 't'],
  ],
  crown: [
    ...span(2, 5, 10, 'g'),
    [1, 5, 'g'],
    [1, 7, 'g'],
    [1, 8, 'g'],
    [1, 10, 'g'],
    [0, 5, 'g'],
    [0, 10, 'g'],
  ],
};

const SCARF: Px[] = [...span(11, 2, 13, 't'), [12, 11, 't'], [13, 11, 't']];
const DEAD_EYES: Px[] = [3, 10].flatMap((c) => [
  [5, c, 'K'],
  [5, c + 2, 'K'],
  [6, c + 1, 'K'],
  [7, c, 'K'],
  [7, c + 2, 'K'],
]) as Px[];

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

const setPixels = (rows: string[], pixels: Px[]) => {
  const grid = rows.map((row) => row.split(''));
  pixels.forEach(([r, c, ch]) => {
    if (grid[r]?.[c] !== undefined) grid[r][c] = ch;
  });
  return grid.map((row) => row.join(''));
};

export type Look = {
  color: string;
  hat: Hat;
  trim: string;
  /** Where the eyes look: -1, 0 or 1 each way */
  dx: number;
  dy: number;
  dead?: boolean;
  snow?: boolean;
};

/** A 16×16 Abaku like in JuleRPG, painted once per look */
export const abakuSprite = ({ color, hat, trim, dx, dy, dead, snow }: Look) => {
  const key = `forsteeksamen:${color}:${hat}:${trim}:${dx}:${dy}:${!!dead}:${!!snow}`;
  const pixels: Px[] = dead
    ? [...DEAD_EYES]
    : [
        [6 + dy, 4 + dx, 'K'],
        [6 + dy, 11 + dx, 'K'],
      ];
  if (snow) pixels.push([9, 7, 'o'], [9, 8, 'o'], [10, 8, 'o']);
  else pixels.push(...SCARF, ...HAT_PIXELS[hat]);
  const body = snow ? '#f4f8ff' : color;
  return paint(key, setPixels(ABAKU_ROWS, pixels), {
    R: body,
    D: snow ? '#c9d6e6' : shade(color, -0.35),
    S: snow ? '#ffffff' : shade(color, 0.25),
    W: '#f2f2f2',
    H: '#bdbdbd',
    K: '#111111',
    t: trim,
    u: shade(trim, -0.3),
    a: '#8d5524',
    g: '#f2c94c',
    n: '#d32f2f',
    k: '#263238',
    w: '#ffffff',
    o: '#ff8f00',
  });
};

const urls = new Map<string, string>();

/** The same sprite as an image URL, for the meeting screen */
export const spriteUrl = (look: Look) => {
  const key = JSON.stringify(look);
  let url = urls.get(key);
  if (!url) {
    url = abakuSprite(look).toDataURL();
    urls.set(key, url);
  }
  return url;
};

export const TREE_ROWS = [
  '.......ww.......',
  '......wGGw......',
  '.....wGGGGw.....',
  '....GGGGGGGG....',
  '.....wwGGww.....',
  '....wGGGGGGw....',
  '...GGGGGGGGGG...',
  '..GGGGGgGGGGGG..',
  '....wwGGGGww....',
  '...wGGGGGGGGw...',
  '..GGGGGGGGGGGG..',
  '.GGGGgGGGGGgGGG.',
  'GGGGGGGGGGGGGGGG',
  '.......bb.......',
  '.......bb.......',
  '......bbbb......',
];

export const mechaLive = () =>
  paint(
    'forsteeksamen:mechaLive',
    setPixels(ABAKU_ROWS, [
      [5, 3, 'r'],
      [5, 4, 'r'],
      [5, 5, 'r'],
      [6, 3, 'r'],
      [6, 4, 'r'],
      [6, 5, 'r'],
      [5, 10, 'r'],
      [5, 11, 'r'],
      [5, 12, 'r'],
      [6, 10, 'r'],
      [6, 11, 'r'],
      [6, 12, 'r'],
      [11, 6, 'r'],
      [11, 7, 'w'],
      [11, 8, 'w'],
      [11, 9, 'r'],
      [12, 6, 'r'],
      [12, 7, 'r'],
      [12, 8, 'r'],
      [12, 9, 'r'],
    ]),
    {
      W: '#c7d5e0',
      H: '#8d99a6',
      R: '#5c6b7a',
      D: '#2f3943',
      S: '#a7b4c0',
      K: '#11151a',
      r: '#ff4d4d',
      w: '#fff3b0',
    },
  );

export const mechaWreck = () =>
  paint(
    'forsteeksamen:mecha',
    setPixels(ABAKU_ROWS, [
      [5, 3, 'r'],
      [5, 4, 'r'],
      [6, 3, 'r'],
      [6, 4, 'r'],
      [5, 11, 'K'],
      [5, 12, 'K'],
      [6, 11, 'K'],
      [6, 12, 'K'],
      [11, 6, 'r'],
      [11, 7, 'w'],
      [11, 8, 'w'],
      [11, 9, 'r'],
      [12, 6, 'r'],
      [12, 9, 'r'],
    ]),
    {
      W: '#9aa6b0',
      H: '#6f7b86',
      R: '#4f5c69',
      D: '#2a333c',
      S: '#7d8a96',
      K: '#11151a',
      r: '#5a1a1a',
      w: '#ff6b4d',
    },
  );

export const tree = () =>
  paint('forsteeksamen:tree', TREE_ROWS, {
    G: '#2e6b4a',
    g: '#245a3d',
    w: '#f4f8ff',
    b: '#6d4c41',
  });
