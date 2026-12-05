import { ABAKU_PALETTE, ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import type { Side, TurretType, UnitType } from './abakuaWarLogic';

type Palette = Record<string, string>;

// Abakua with pupils looking forward (towards the enemy).
// Enemy sprites are mirrored, so Thildekua's cows look the other way.
const PUPILS: [number, number][] = [
  [6, 5],
  [7, 5],
  [6, 12],
  [7, 12],
];
const COW_ROWS = ABAKU_ROWS.map((row, r) =>
  row
    .split('')
    .map((ch, c) =>
      PUPILS.some(([pr, pc]) => pr === r && pc === c) ? 'K' : ch,
    )
    .join(''),
);

export type SpriteInfo = {
  url: string;
  w: number;
  h: number;
  center: number; // x of the unit's middle inside the sprite
};

const WEAPON_PALETTE: Palette = {
  G: '#8d99a6', // metal
  L: '#e6edf3', // shiny metal / string
  B: '#7a4a21', // wood
  N: '#4e2c10', // dark wood
  T: '#9aa3ad', // stone
  Y: '#f2c94c', // gold
  C: '#5cf2ff', // laser
  c: '#d4fdff', // laser glow
  O: '#ff8a3d', // rocket flame
};

const PALETTES: Record<Side, Palette> = {
  player: { ...ABAKU_PALETTE, ...WEAPON_PALETTE },
  enemy: {
    ...ABAKU_PALETTE,
    ...WEAPON_PALETTE,
    R: '#2f6fd6',
    D: '#1b3f8a',
    S: '#6aa0f0',
  },
};

// Every weapon is a list of [row, column, pixels] placed on top of the cow
type Overlay = [number, number, string][];

// Foot soldiers: 24x18 grid, cow in columns 2-17, weapon in front (16-23)
const WEAPONS: Partial<Record<UnitType, Overlay>> = {
  club: [
    [2, 20, 'NN'],
    [3, 19, 'NBBN'],
    [4, 19, 'NBBN'],
    [5, 19, 'BBB'],
    [6, 19, 'B'],
    [7, 18, 'B'],
    [8, 18, 'B'],
    [9, 17, 'B'],
    [10, 17, 'B'],
    [11, 16, 'B'],
  ],
  sling: [
    [7, 18, 'B..B'],
    [8, 18, 'BLLB'],
    [9, 19, 'BB'],
    [10, 19, 'B'],
    [11, 18, 'B'],
    [12, 17, 'B'],
    [8, 22, 'T'],
  ],
  sword: [
    [3, 23, 'L'],
    [4, 22, 'LG'],
    [5, 21, 'LG'],
    [6, 20, 'LG'],
    [7, 19, 'LG'],
    [8, 17, 'YLG'],
    [9, 18, 'Y'],
    [10, 17, 'B'],
    [11, 16, 'B'],
  ],
  bow: [
    [6, 17, 'LB'],
    [7, 17, 'L.B'],
    [8, 17, 'L..B'],
    [9, 17, 'L..B'],
    [10, 16, 'BBBBBBG'],
    [11, 17, 'L..B'],
    [12, 17, 'L..B'],
    [13, 17, 'L.B'],
    [14, 17, 'LB'],
  ],
  laserSword: [
    [1, 23, 'c'],
    [2, 22, 'cC'],
    [3, 21, 'cC'],
    [4, 20, 'cC'],
    [5, 19, 'cC'],
    [6, 18, 'cC'],
    [7, 17, 'GG'],
    [8, 17, 'G'],
    [9, 16, 'G'],
  ],
  blaster: [
    [9, 17, 'GGGGG'],
    [10, 17, 'GCGGGGc'],
    [11, 17, 'GG'],
    [12, 17, 'G'],
  ],
};

// A small cow (8x8) that sits on top of the big cow
const MINI_COW = [
  '.W....W.',
  '.RRRRRR.',
  'RWKRRWKR',
  'RRRRRRRR',
  '.RSSSSR.',
  '.RSKKSR.',
  '..RRRR..',
  '.DD..DD.',
];

// Riders: 28x26 grid, big cow in rows 10-25, small cow on its head, lance in front
const RIDER_W = 28;
const RIDER_H = 26;
const RIDERS: Partial<Record<UnitType, Overlay>> = {
  bullRider: [
    [7, 14, 'BBBBBBBBBNT'],
    [6, 24, 'TT'],
    [8, 24, 'TT'],
  ],
  knight: [
    [2, 7, 'GGGGGG'],
    [3, 8, 'GGGG'],
    [7, 14, 'BBBBBBBGGGGL'],
    [6, 22, 'GG'],
    [8, 22, 'GG'],
  ],
  rocketRider: [
    [7, 14, 'GGGGGcCCCCCc'],
    [6, 20, 'cc'],
    [8, 20, 'cc'],
    [18, 0, 'GG'],
    [19, 0, 'GG'],
    [20, 0, 'OO'],
    [21, 0, 'O'],
  ],
};

const makeGrid = (w: number, h: number) =>
  Array.from({ length: h }, () => Array<string>(w).fill('.'));

const stamp = (grid: string[][], rows: string[], top: number, left: number) =>
  rows.forEach((row, r) =>
    row.split('').forEach((ch, c) => {
      if (ch !== '.') grid[r + top][c + left] = ch;
    }),
  );

const applyOverlay = (grid: string[][], overlay: Overlay) => {
  for (const [r, c, pixels] of overlay) stamp(grid, [pixels], r, c);
};

const footRows = (type: UnitType) => {
  const grid = makeGrid(24, 18);
  stamp(grid, COW_ROWS, 2, 2);
  applyOverlay(grid, WEAPONS[type] ?? []);
  return grid.map((row) => row.join(''));
};

const riderRows = (type: UnitType) => {
  const grid = makeGrid(RIDER_W, RIDER_H);
  stamp(grid, COW_ROWS, 10, 2);
  stamp(grid, MINI_COW, 3, 6);
  applyOverlay(grid, RIDERS[type] ?? []);
  return grid.map((row) => row.join(''));
};

const mirror = (rows: string[]) =>
  rows.map((row) => row.split('').reverse().join(''));

export const toDataUrl = (palette: Palette, rows: string[]) => {
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let run = 1;
      while (row[x + run] === ch) run++;
      if (palette[ch]) {
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[ch]}"/>`;
      }
      x += run;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${rects}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const makeSprite = (side: Side, type: UnitType): SpriteInfo => {
  const isRider = type in RIDERS;
  const rows = isRider ? riderRows(type) : footRows(type);
  const w = rows[0].length;
  const center = 10; // the big cow is always drawn in columns 2-17
  return {
    url: toDataUrl(PALETTES[side], side === 'player' ? rows : mirror(rows)),
    w,
    h: rows.length,
    center: side === 'player' ? center : w - center,
  };
};

const ALL_TYPES: UnitType[] = [
  'club',
  'sling',
  'bullRider',
  'sword',
  'bow',
  'knight',
  'laserSword',
  'blaster',
  'rocketRider',
];

const buildSide = (side: Side) =>
  Object.fromEntries(ALL_TYPES.map((t) => [t, makeSprite(side, t)])) as Record<
    UnitType,
    SpriteInfo
  >;

export const UNIT_SPRITES: Record<Side, Record<UnitType, SpriteInfo>> = {
  player: buildSide('player'),
  enemy: buildSide('enemy'),
};

// The two leaders standing on top of their bases
const KING_ROWS = [
  '.....Y..Y..Y....',
  '.....YYYYYYY....',
  ...COW_ROWS.slice(2),
];
export const LEADER_SPRITES: Record<Side, string> = {
  player: toDataUrl(PALETTES.player, KING_ROWS),
  enemy: toDataUrl(PALETTES.enemy, mirror(KING_ROWS)),
};

// Towers: 8x8, drawn on a little platform on the barn wall
const TURRET_ROWS: Record<TurretType, string[]> = {
  catapult: [
    '......TT',
    '.....BTT',
    '....B...',
    '...B....',
    '..BB....',
    'NBBBBBBN',
    '.N....N.',
    'NNN..NNN',
  ],
  crossbow: [
    '...B....',
    '...BL...',
    '...B.L..',
    'BBBBBBGG',
    '...B.L..',
    '...BL...',
    '..NNN...',
    '.NNNNN..',
  ],
  laserTurret: [
    '........',
    '..GGG...',
    '.GGGGGCc',
    '.GCGGG..',
    '..GGG...',
    '...G....',
    '..GGG...',
    '.GGGGG..',
  ],
};

export const TURRET_SPRITES: Record<Side, Record<TurretType, string>> = {
  player: {
    catapult: toDataUrl(PALETTES.player, TURRET_ROWS.catapult),
    crossbow: toDataUrl(PALETTES.player, TURRET_ROWS.crossbow),
    laserTurret: toDataUrl(PALETTES.player, TURRET_ROWS.laserTurret),
  },
  enemy: {
    catapult: toDataUrl(PALETTES.enemy, mirror(TURRET_ROWS.catapult)),
    crossbow: toDataUrl(PALETTES.enemy, mirror(TURRET_ROWS.crossbow)),
    laserTurret: toDataUrl(PALETTES.enemy, mirror(TURRET_ROWS.laserTurret)),
  },
};
