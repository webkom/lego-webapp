import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import {
  ARENA,
  DRAGONS,
  MAX_UPGRADE,
  MECHA_HAZARDS,
  MECHA_OBSTACLES,
  MOB_TYPES,
  OVERWORLD,
  RARITY_COLORS,
  REGIONS,
  TOWN,
  VILLAGERS,
  isDragonRaid,
  isTown,
  isWalkable,
  regionAt,
} from './data';
import { insideTelegraph } from './game';
import type { DragonKind, MobKind, Rarity } from './data';
import type { Bag, Enemy, Fx, Game, PlayerView, Telegraph } from './game';

const VIEW_W = 900;
const SPRITE = 2.4;

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

const sprites = new Map<string, HTMLCanvasElement>();

const paint = (
  key: string,
  rows: string[],
  palette: Record<string, string>,
) => {
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
  sprites.set(key, canvas);
  return canvas;
};

const outlineRows = (rows: string[]) => {
  const width = rows[0].length;
  const grid = rows.map((row) =>
    row.padEnd(width, '.').slice(0, width).split(''),
  );
  const add: [number, number][] = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x] === '.') continue;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (
            nx >= 0 &&
            nx < width &&
            ny >= 0 &&
            ny < grid.length &&
            grid[ny][nx] === '.'
          ) {
            add.push([nx, ny]);
          }
        }
      }
    }
  }
  add.forEach(([x, y]) => (grid[y][x] = 'k'));
  return grid.map((row) => row.join(''));
};

const TROLL_ROWS = outlineRows([
  '.......kk....kc....kk......kNkk.',
  '.......kckkk.kck..kcck.kk...kkk.',
  '.......kkcckkkckkkkcck.Nk.kkqkk.',
  '........kccckccckkkcckkkNkkqqqkk',
  '........kccccccccccckkkkkNQQQQqN',
  '......kkkCCCCCrCCCCCkkk.kNQQdQQN',
  '......kkkcccccrccccckkhkkNNQQdqN',
  '..kgkk.kshhhGgggghhhhkkkqqdqqqqq',
  '..kggkkkhhhGGGGggghhhhkkqqqdqqqq',
  '...kdddkhsddkdggdkddddkddqqqdqqk',
  '...kdddhhskekkGgkeekhHhddgqqqqqk',
  '...kgggghhsekgGggepkhhgggkkkNkk.',
  '....kkgghhgggGgggGGGhhggkkkNNNk.',
  '.....kkkdhggdGggdGGGhdkkk.kbbbk.',
  '.......kktNggGGGGGGddkk..kkbbbk.',
  '........ktttddddddttgk...kbBbbk.',
  '........ktttkkkkktttkk...kbBbbk.',
  '....kkkFktttktkrkkkkdFkkkbBbbk..',
  '....kFkkkggggggggggggkkFkbBbbk..',
  '....kkkgfFfffffffffFffgkkbBbbk..',
  '...kFFfFFfFFfFFfFffFffFffBbbk...',
  '..kkggggffffffffffffffffgBbbk...',
  '..kfggggffffffffffffffffgBbbk...',
  '..kkggggffffffffffffffGGGbbbk...',
  '..kfggggfffffffffffffGGGGGbbk...',
  '..kkgggggGdGGGGGGssdGGGGGGGg....',
  '...kggggggdGGGGGGssdgGGGGGbg....',
  '...kggggggdgGGGGGgssgGGGGGbg....',
  '...kgggggbbbbbccbbbbgggGbbgk....',
  '...kgGGGgbbbbbccbbbbgggbbbkk....',
  '...kGGGGgbbbbbccbbbbgggbbbk.....',
  '...kkNkkkgNgggkkNNgNgk..........',
]);

const DRAGON_ROWS = outlineRows([
  '................................',
  '.........A.....A.A..............',
  '.........AA....AAA...AA.........',
  '...........AA..AAAAAAA..........',
  '...........AAA..B..AA...........',
  '......A......BBBBBBB......A.....',
  '.....AA.....BBBBBBBBB.....A.....',
  '...WAWAA...DDDDBBBDDDD...AAWAW..',
  '..WAWAWAA..BMMBBBBMMB....AAWWWW.',
  '...WWAWAA..BBBBBBBBBBA..AAWWWW..',
  '...WWAWAAAABBBBBBBBBBAAAAWWWWW..',
  '...WWAWAAA..BMMMMMMMB..AAWWWW...',
  '...WWWWAWA...BBBBBBM...AAWWAW...',
  '...SWWWWAAA..BBBBBB....AAWWAWW..',
  '..WWSWWWAAA..BBLLLBB.AAAAWWASWW.',
  '.WWWWSWWWWAABBBLLLBBBAAAWWWWWWW.',
  '...WWWSWWWAAABBDLLBB.AAAAWSWW...',
  '.....WSWWWWBBBBBBBBBBBWWWSS.....',
  '.....WWSSWBBBBBBBBBBBBBWSWWW....',
  '....WWWWWBBBBBBBBBBBBBBWWWWWW...',
  '.........DBBBBBBBBBBBBBBB.......',
  '..A......BBBBLLLLLLLBBBBB.......',
  '..A......BBBBLLLLLLLLDBBB.......',
  '...A.....BBBDLLLLLLLLDDBBB......',
  '...AA..A.BBBDLLLLLLLLDBBBB......',
  '...BBAA.DDBBBLLLLLLLBBBBDDB.....',
  '...BB.ADDDBBBBB.L...BBBBDDD.....',
  '.....AAAABBBBBB.....BBBBAAA.....',
  '.....BBDDB.BBBB......BBBBDD.....',
  '...........DDBB......DDBB.......',
  '.........DDDDBB......DDDD.......',
  '.........DDDBB.......BDDD.......',
]);

const DRAGON_HEAD_ROWS = outlineRows([
  '................',
  '..A..........A..',
  '..AA...AA...AA..',
  '...AA.BBBB.AA...',
  '....BBBBBBBB....',
  '...BBBBBBBBBB...',
  '..BBDDBBBBDDBB..',
  '..BBEBBBBBBEBB..',
  '..BBBBBBBBBBBB..',
  '...BBBBNNBBBBB..',
  '...BBMMMMMMBB...',
  '...BBMABBAMBB...',
  '....BBBBBBBB....',
  '.....BBBBBB.....',
  '......BBBB......',
  '................',
]);

const trollSprite = () =>
  paint('boss:trollkongen', TROLL_ROWS, {
    k: '#141018',
    c: '#f2c94c',
    C: '#ffe082',
    y: '#b8860b',
    r: '#d1201b',
    h: '#2b2118',
    H: '#4a3828',
    g: '#6f9a4e',
    G: '#8fbc65',
    d: '#3d5a2a',
    e: '#ffe066',
    p: '#1a1a1a',
    t: '#f6f0d0',
    s: '#b74a3a',
    f: '#7a5430',
    F: '#a97a48',
    b: '#6b4226',
    B: '#8d5a34',
    N: '#e8e0c0',
    q: '#6b6f75',
    Q: '#9aa0a6',
  });

const dragonPalette = (kind: DragonKind) => {
  const art = DRAGONS[kind];
  return {
    k: '#141018',
    B: art.body,
    D: shade(art.body, -0.35),
    L: shade(art.body, 0.25),
    W: art.wing,
    S: shade(art.wing, -0.25),
    A: art.accent,
    E: '#fff6c2',
    M: '#1a1420',
    N: shade(art.body, -0.5),
  };
};

const dragonSprite = (kind: DragonKind) =>
  paint(`boss:dragon:${kind}`, DRAGON_ROWS, dragonPalette(kind));

const dragonHeadSprite = (kind: DragonKind) =>
  paint(`boss:dragonhead:${kind}`, DRAGON_HEAD_ROWS, dragonPalette(kind));

const setPixels = (rows: string[], pixels: [number, number, string][]) => {
  const grid = rows.map((row) => row.split(''));
  pixels.forEach(([r, c, ch]) => {
    if (grid[r]?.[c] !== undefined) grid[r][c] = ch;
  });
  return grid.map((row) => row.join(''));
};

const facing = (ang: number): [number, number] => {
  const dx = Math.round(Math.cos(ang));
  const dy = Math.round(Math.sin(ang));
  return [dx, dy];
};

const abakuSprite = (
  color: string,
  acc: string,
  gear: Partial<Record<string, Rarity | null>>,
  ang: number,
  evil = false,
  mecha = false,
) => {
  const [dx, dy] = facing(ang);
  const key = `abaku:${color}:${acc}:${gear.head}:${gear.chest}:${dx}:${dy}:${evil}:${mecha}`;
  if (sprites.has(key)) return sprites.get(key)!;
  const pixels: [number, number, string][] = [
    [6 + dy, 4 + dx, 'K'],
    [6 + dy, 11 + dx, 'K'],
  ];
  if (evil) {
    pixels.push([4, 3, 'K'], [5, 4, 'K'], [4, 12, 'K'], [5, 11, 'K']);
  }
  if (acc === 'scarf') {
    for (let c = 2; c <= 13; c++) pixels.push([11, c, 'f']);
    pixels.push([12, 11, 'f'], [13, 11, 'f']);
  }
  if (acc === 'antlers') {
    pixels.push(
      [0, 1, 'a'],
      [1, 1, 'a'],
      [0, 14, 'a'],
      [1, 14, 'a'],
      [2, 0, 'a'],
      [2, 15, 'a'],
    );
  }
  if (acc === 'bell')
    pixels.push([12, 7, 'g'], [12, 8, 'g'], [13, 7, 'g'], [13, 8, 'g']);
  if (gear.head) {
    for (let c = 4; c <= 11; c++) pixels.push([1, c, 'h'], [2, c, 'h']);
    pixels.push([0, 7, 'w'], [0, 8, 'w']);
  }
  if (gear.chest) {
    for (let r = 12; r <= 13; r++) {
      for (let c = 3; c <= 12; c++) pixels.push([r, c, 'c']);
    }
  }
  const rows = setPixels(ABAKU_ROWS, pixels);
  const palette = mecha
    ? {
        R: '#687887',
        D: '#39434e',
        S: '#9fb3c4',
        W: '#2b3037',
        H: '#11151a',
        K: '#ff4d4d',
      }
    : evil
      ? {
          R: '#3a0f4f',
          D: '#1f0730',
          S: '#5b1f73',
          W: '#2b2b2b',
          H: '#121212',
          K: '#ff2a2a',
        }
      : {
          R: color,
          D: shade(color, -0.35),
          S: shade(color, 0.25),
          W: '#f2f2f2',
          H: '#bdbdbd',
          K: '#111111',
        };
  return paint(key, rows, {
    ...palette,
    f: '#2e7d32',
    a: '#8d5524',
    g: '#f2c94c',
    h: gear.head ? RARITY_COLORS[gear.head] : '',
    w: '#ffffff',
    c: gear.chest ? RARITY_COLORS[gear.chest] : '',
  });
};

export const previewSprite = (
  color: string,
  acc: string,
  gear: Partial<Record<string, Rarity | null>> = {},
) => abakuSprite(color, acc, gear, Math.PI / 2);

const MOB_ROWS: Record<
  MobKind,
  { rows: string[]; palette: Record<string, string> }
> = {
  snomann: {
    rows: [
      '.....kkkkkk.....',
      '.....kkkkkk.....',
      '....kkkkkkkk....',
      '.....wwwwww.....',
      '....wwkwwkww....',
      '....wwwwoooo....',
      '....wwwwwwww....',
      '.....rrrrrr.....',
      '....wwwwwrww....',
      '...wwwwkwwwww...',
      '..wwwwwwwwwwww..',
      '..wwwwwkwwwwww..',
      '..wwwwwwwwwwwl..',
      '..lwwwwkwwwwll..',
      '...llwwwwwwll...',
      '.....llllll.....',
    ],
    palette: {
      w: '#ffffff',
      l: '#c5d3e2',
      k: '#222',
      o: '#e67e22',
      r: '#d1201b',
    },
  },
  pepperkake: {
    rows: [
      '......bbbb......',
      '.....bbbbbb.....',
      '.....bkbbkb.....',
      '.....bbbbbb.....',
      '.....bwwwwb.....',
      '......bbbb......',
      '.bbbbbbbbbbbbbb.',
      '.bwbbbbrbbbbwbb.',
      '..bbbbbbbbbbbb..',
      '......bbbb......',
      '......brbb......',
      '.....bbbbbb.....',
      '....bbb..bbb....',
      '...bbb....bbb...',
      '..bwb......bwb..',
      '..bbb......bbb..',
    ],
    palette: { b: '#b5651d', w: '#ffffff', k: '#222', r: '#d1201b' },
  },
  isnisse: {
    rows: [
      '.......cc.......',
      '......cccc......',
      '.....cccccc.....',
      '....cccccccc....',
      '...wwwwwwwwww...',
      '....ffffffff....',
      '....fkffffkf....',
      '....ffffffff....',
      '....wwwwwwww....',
      '...wwwwwwwwww...',
      '..llllwwwwllll..',
      '..llllllllllll..',
      '..llllllllllll..',
      '...llll..llll...',
      '...dddd..dddd...',
      '...dddd..dddd...',
    ],
    palette: {
      c: '#4fa3ff',
      w: '#ffffff',
      f: '#f8c8a0',
      k: '#222',
      l: '#9fd8f3',
      d: '#2c5aa0',
    },
  },
  soldat: {
    rows: [
      '.....kkkkkk.....',
      '.....kkkkkk.....',
      '....kkkkkkkk....',
      '.....bbbbbb.....',
      '.....bkbbkb.....',
      '.....bbbbbb.....',
      '.....bwwwwb.....',
      '.rrrrrrrrrrrrrr.',
      '.rrrrrryyrrrrrr.',
      '..rrrrrryyrrrr..',
      '......rrrr......',
      '.....bbbbbb.....',
      '....bbb..bbb....',
      '...bbb....bbb...',
      '..kkk......kkk..',
      '..kkk......kkk..',
    ],
    palette: {
      b: '#b5651d',
      w: '#ffffff',
      k: '#222',
      r: '#c0392b',
      y: '#f2c94c',
    },
  },
  frostvarg: {
    rows: [
      '.......cc.......',
      '......cccc......',
      '.....cccccc.....',
      '....cccccccc....',
      '...wwwwwwwwww...',
      '....ffffffff....',
      '....fkffffkf....',
      '....ffffffff....',
      '....wwwwwwww....',
      '...wwwwwwwwww...',
      '..llllwwwwllll..',
      '..llllllllllll..',
      '..llllllllllll..',
      '...llll..llll...',
      '...dddd..dddd...',
      '...dddd..dddd...',
    ],
    palette: {
      c: '#8fd4ff',
      w: '#dfe9f2',
      f: '#b8c6d4',
      k: '#222',
      l: '#7f9cb5',
      d: '#394b5c',
    },
  },
  julegolem: {
    rows: [
      '.....kkkkkk.....',
      '.....kkkkkk.....',
      '....kkkkkkkk....',
      '.....wwwwww.....',
      '....wwkwwkww....',
      '....wwwwoooo....',
      '....wwwwwwww....',
      '.....rrrrrr.....',
      '....wwwwwrww....',
      '...wwwwkwwwww...',
      '..wwwwwwwwwwww..',
      '..wwwwwkwwwwww..',
      '..wwwwwwwwwwwl..',
      '..lwwwwkwwwwll..',
      '...llwwwwwwll...',
      '.....llllll.....',
    ],
    palette: {
      w: '#b48a5a',
      l: '#7a5836',
      k: '#2a1d12',
      o: '#f2c94c',
      r: '#6e2f2f',
    },
  },
  mekadrone: {
    rows: [
      '......bbbb......',
      '.....bbbbbb.....',
      '.....bkbbkb.....',
      '.....bbbbbb.....',
      '.....bwwwwb.....',
      '......bbbb......',
      '.bbbbbbbbbbbbbb.',
      '.bwbbbbrbbbbwbb.',
      '..bbbbbbbbbbbb..',
      '......bbbb......',
      '......brbb......',
      '.....bbbbbb.....',
      '....bbb..bbb....',
      '...bbb....bbb...',
      '..bwb......bwb..',
      '..bbb......bbb..',
    ],
    palette: {
      b: '#657786',
      w: '#d7e1ea',
      k: '#11151a',
      r: '#ff4d4d',
    },
  },
  troll: {
    rows: [
      '................',
      '...gg....gg.....',
      '..gggggggggg....',
      '..ggwggggwgg....',
      '..ggggNNgggg....',
      '..ggtggggtgg....',
      '...gggggggg.....',
      '..gggggggggg....',
      '.gggggggggggg...',
      '.ggggggggggggb..',
      '..gggggggggbbb..',
      '..gggg..ggg.bb..',
      '..ggg....gg..b..',
      '..ddd....ddd....',
      '..ddd....ddd....',
      '................',
    ],
    palette: {
      g: '#5f8c4b',
      d: '#34522b',
      w: '#ffffff',
      N: '#a9cf82',
      t: '#f6f0d0',
      b: '#7a5430',
      k: '#11151a',
    },
  },
  trollunge: {
    rows: [
      '................',
      '...h...h...h....',
      '..hhh.hhh.hhh...',
      '..gggggggggggg..',
      '.gggggggggggggg.',
      '.gggkkggggkkggg.',
      '.gggkeggggkeggg.',
      '.gggkkggggkkggg.',
      '.gggggNNNNggggg.',
      '.gggggggggggggg.',
      '..ggtggggggtgg..',
      '..gggggggggggg..',
      '...gggggggggg...',
      '..gggggggggggg..',
      '.ggggggggggggbb.',
      '..ddd......ddd..',
      '..ddd......ddd..',
    ],
    palette: {
      g: '#6f9a4e',
      d: '#3d5a2a',
      h: '#2b2118',
      k: '#11151a',
      e: '#ffe066',
      N: '#8fbc65',
      t: '#f6f0d0',
      b: '#6b4226',
    },
  },
  nordlys: {
    rows: [
      '................',
      '......aaaa......',
      '....aaccccaa....',
      '...acccwccca....',
      '..acccwwwccca...',
      '..acccwwwccca...',
      '...acccwccca....',
      '....aaccccaa....',
      '......aaaa......',
      '....a..a..a.....',
      '...a..a....a....',
      '..a..a......a...',
      '..a...a......a..',
      '...a...a........',
      '....a...........',
      '................',
    ],
    palette: {
      a: '#8e6bff',
      c: '#5fe0c0',
      w: '#ffffff',
      k: '#11151a',
    },
  },
};

const MECHA_ROWS = setPixels(ABAKU_ROWS, [
  [5, 3, 'r'],
  [5, 4, 'r'],
  [5, 5, 'r'],
  [5, 10, 'r'],
  [5, 11, 'r'],
  [5, 12, 'r'],
  [6, 3, 'r'],
  [6, 4, 'r'],
  [6, 5, 'r'],
  [6, 10, 'r'],
  [6, 11, 'r'],
  [6, 12, 'r'],
  [7, 3, 'r'],
  [7, 4, 'r'],
  [7, 5, 'r'],
  [7, 10, 'r'],
  [7, 11, 'r'],
  [7, 12, 'r'],
  [11, 6, 'r'],
  [11, 7, 'w'],
  [11, 8, 'w'],
  [11, 9, 'r'],
  [12, 6, 'r'],
  [12, 7, 'r'],
  [12, 8, 'r'],
  [12, 9, 'r'],
]);

const mechaSprite = (core = '#ff4d4d') =>
  paint(`mecha:${core}`, MECHA_ROWS, {
    W: '#c7d5e0',
    H: '#8d99a6',
    R: '#5c6b7a',
    D: '#2f3943',
    S: '#a7b4c0',
    K: '#11151a',
    r: core,
    w: '#fff3b0',
  });

const mulberry = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const random = mulberry(1224);
const TREES = Array.from({ length: 220 }, () => ({
  x: 420 + random() * (OVERWORLD.w - 440),
  y: 30 + random() * (OVERWORLD.h - 60),
  s: 0.7 + random() * 0.6,
}));
const SNOW_DOTS = Array.from({ length: 400 }, () => ({
  x: random() * OVERWORLD.w,
  y: random() * OVERWORLD.h,
}));
const VOID_TREES = Array.from({ length: 1000 }, () => ({
  x: random() * OVERWORLD.w,
  y: random() * OVERWORLD.h,
  s: 0.7 + random() * 1.1,
}));

type View = {
  ctx: CanvasRenderingContext2D;
  scale: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
};

const drawTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x - 3 * s, y - 4 * s, 6 * s, 10 * s);
  ctx.fillStyle = '#1f6b3a';
  [0, 1, 2].forEach((i) => {
    const w = (26 - i * 7) * s;
    ctx.beginPath();
    ctx.moveTo(x - w, y - 4 * s - i * 12 * s);
    ctx.lineTo(x + w, y - 4 * s - i * 12 * s);
    ctx.lineTo(x, y - 26 * s - i * 12 * s);
    ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2 * s, y - 50 * s, 4 * s, 3 * s);
};

const drawDarkPine = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = '#0e1b17';
  ctx.fillRect(x - 3 * s, y - 2 * s, 6 * s, 9 * s);
  [0, 1, 2].forEach((i) => {
    const w = (23 - i * 6) * s;
    ctx.beginPath();
    ctx.moveTo(x - w, y - 2 * s - i * 11 * s);
    ctx.lineTo(x + w, y - 2 * s - i * 11 * s);
    ctx.lineTo(x, y - 24 * s - i * 11 * s);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(200, 230, 230, 0.12)';
  ctx.fillRect(x - 2 * s, y - 47 * s, 4 * s, 3 * s);
};

const drawHouse = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  wall: string,
  roof: string,
) => {
  ctx.fillStyle = 'rgba(30, 40, 60, 0.18)';
  ctx.fillRect(x + 8, y + 8, w, h);
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + w + 12, y);
  ctx.lineTo(x + w / 2, y - h * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4b2e1a';
  ctx.fillRect(x + w * 0.42, y + h * 0.5, w * 0.16, h * 0.5);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(x + w * 0.12, y + h * 0.22, w * 0.18, h * 0.2);
  ctx.fillRect(x + w * 0.7, y + h * 0.22, w * 0.18, h * 0.2);
};

const drawMechaArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  ctx.fillStyle = '#1b2026';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.strokeStyle = 'rgba(120, 145, 170, 0.18)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= ARENA.w; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.h);
    ctx.stroke();
  }
  for (let y = 0; y <= ARENA.h; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.w, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#252c34';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r + 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb74d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r, 0, Math.PI * 2);
  ctx.stroke();

  MECHA_HAZARDS.forEach((hazard, i) => {
    const pulse = 0.55 + 0.45 * Math.sin(now * 4 + i);
    const glow = ctx.createRadialGradient(
      hazard.x,
      hazard.y,
      0,
      hazard.x,
      hazard.y,
      hazard.r + 24,
    );
    glow.addColorStop(0, `rgba(255, 112, 67, ${0.25 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(255, 112, 67, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.r + 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2b22';
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff7043';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 183, 77, 0.7)';
    ctx.lineWidth = 3;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(hazard.x - hazard.r + 10, hazard.y + k * 14);
      ctx.lineTo(hazard.x + hazard.r - 10, hazard.y + k * 14);
      ctx.stroke();
    }
  });

  game.raid?.toxicZones.forEach((zone) => {
    const glow = ctx.createRadialGradient(
      zone.x,
      zone.y,
      0,
      zone.x,
      zone.y,
      zone.r,
    );
    glow.addColorStop(0, 'rgba(120, 255, 110, 0.38)');
    glow.addColorStop(0.7, 'rgba(80, 200, 70, 0.22)');
    glow.addColorStop(1, 'rgba(80, 200, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 255, 110, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  MECHA_OBSTACLES.forEach((obstacle) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(
      obstacle.x + 8,
      obstacle.y + 10,
      obstacle.r,
      obstacle.r * 0.7,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = '#3d4651';
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#56616d';
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 183, 77, 0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  });
};

const DRAGON_ORDER: DragonKind[] = ['frost', 'ember', 'storm', 'aurora'];

const drawDragonArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  ctx.fillStyle = '#08101d';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.fillStyle = '#10283b';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r + 24, 0, Math.PI * 2);
  ctx.fill();
  DRAGON_ORDER.forEach((kind, i) => {
    const spot = {
      x: ARENA.x + (i % 2 === 0 ? -300 : 300),
      y: ARENA.y + (i < 2 ? -220 : 220),
    };
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = DRAGONS[kind].wing;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 300, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = '#1c3a50';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 235, 255, 0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Aurora ribbons
  ctx.save();
  ctx.globalAlpha = 0.18;
  for (let band = 0; band < 4; band++) {
    ctx.strokeStyle = ['#7fd8ff', '#8e6bff', '#5fe0c0', '#ff8fe0'][band];
    ctx.lineWidth = 26 - band * 4;
    ctx.beginPath();
    for (let x = 0; x <= ARENA.w; x += 20) {
      const y =
        ARENA.y -
        300 +
        band * 60 +
        Math.sin(x * 0.006 + now * 0.25 + band) * 46;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Ice crystals around the rim
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + 0.15;
    const radius = ARENA.r - 40 - (i % 3) * 24;
    const x = ARENA.x + Math.cos(angle) * radius;
    const y = ARENA.y + Math.sin(angle) * radius;
    ctx.fillStyle = i % 2 ? '#8fd4ff' : '#e8f8ff';
    ctx.beginPath();
    ctx.moveTo(x, y - 38);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x, y + 18);
    ctx.lineTo(x - 12, y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#7fd8ff';
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Snow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 197 + now * 18 * (1 + (i % 3))) % ARENA.w;
    const y = (i * 83 + now * 24) % ARENA.h;
    ctx.fillRect(x, y, 2, 2);
  }

  // World Tree glow
  const treeGlow = ctx.createRadialGradient(
    ARENA.x,
    ARENA.y,
    10,
    ARENA.x,
    ARENA.y,
    260,
  );
  treeGlow.addColorStop(0, 'rgba(255, 240, 150, 0.16)');
  treeGlow.addColorStop(1, 'rgba(255, 240, 150, 0)');
  ctx.fillStyle = treeGlow;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, 260, 0, Math.PI * 2);
  ctx.fill();

  drawTree(ctx, ARENA.x, ARENA.y + 55, 5.4);

  const f = game.raid?.fimbul;
  f?.covers.forEach((cover) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(cover.x + 8, cover.y + 14, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3423';
    ctx.fillRect(cover.x - 18, cover.y - 42, 36, 60);
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(cover.x - 12, cover.y - 36, 24, 50);
    ctx.strokeStyle = '#3d2a1a';
    ctx.lineWidth = 5;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(cover.x + side * 8, cover.y - 10);
      ctx.quadraticCurveTo(
        cover.x + side * 42,
        cover.y + 4,
        cover.x + side * 58,
        cover.y + 24,
      );
      ctx.stroke();
    });
    ctx.fillStyle = '#e8f8ff';
    ctx.beginPath();
    ctx.ellipse(cover.x, cover.y - 42, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(127, 216, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cover.x, cover.y - 10, 30 + Math.sin(now * 2) * 3, 0, Math.PI * 2);
    ctx.stroke();
  });
};

const drawDragon = (ctx: CanvasRenderingContext2D, e: Enemy, now: number) => {
  const kind = e.dragon ?? 'frost';
  const art = DRAGONS[kind];
  const size = 20 * (e.scale ?? 5);
  const bob = Math.sin(now * 3 + e.x * 0.01) * 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(
    e.x,
    e.y + size * 0.4,
    size * 0.38,
    size * 0.13,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    dragonSprite(kind),
    e.x - size / 2,
    e.y - size / 2 + bob,
    size,
    size,
  );
  ctx.restore();
  ctx.fillStyle = '#ffe1e1';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  const label = `${e.displayName ?? 'Drage'} (${e.lvl})`;
  ctx.strokeText(label, e.x, e.y - size / 2 - 12);
  ctx.fillText(label, e.x, e.y - size / 2 - 12);
  drawBar(ctx, e.x, e.y - size / 2 - 6, 100, e.hp / e.maxHp, art.accent);
};

const drawSeal = (ctx: CanvasRenderingContext2D, e: Enemy, now: number) => {
  const art = DRAGONS[e.dragon ?? 'frost'];
  const pulse = 0.6 + Math.sin(now * 4 + e.x) * 0.2;
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = art.wing;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 42 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = art.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#10283b';
  ctx.beginPath();
  ctx.arc(e.x, e.y, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8f8ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y - 16);
  ctx.lineTo(e.x + 12, e.y);
  ctx.lineTo(e.x, e.y + 16);
  ctx.lineTo(e.x - 12, e.y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe1e1';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  const label = e.displayName ?? 'Segl';
  ctx.strokeText(label, e.x, e.y - 44);
  ctx.fillText(label, e.x, e.y - 44);
  drawBar(ctx, e.x, e.y - 38, 78, e.hp / e.maxHp, art.accent);
};

const drawMergedDragon = (
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  game: Game,
  now: number,
) => {
  const boss = game.raid?.boss;
  const size = 20 * 7.5;
  const bob = Math.sin(now * 2.2) * 3;
  const enraged = Boolean(boss?.enraged);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(
    e.x,
    e.y + size * 0.38,
    size * 0.4,
    size * 0.12,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  if (enraged) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(e.x, e.y, size * 0.62 + Math.sin(now * 5) * 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    dragonSprite('frost'),
    e.x - size / 2,
    e.y - size / 2 + bob,
    size,
    size,
  );
  const head = size * 0.27;
  const heads: [DragonKind, number, number][] = [
    ['ember', -size * 0.28, -size * 0.22],
    ['storm', 0, -size * 0.34],
    ['aurora', size * 0.28, -size * 0.22],
  ];
  heads.forEach(([kind, ox, oy]) => {
    ctx.drawImage(
      dragonHeadSprite(kind),
      e.x + ox - head / 2,
      e.y + oy - head / 2 + bob,
      head,
      head,
    );
  });
  ctx.restore();
  ctx.fillStyle = '#ffe1e1';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const label = `${e.displayName ?? 'Vinterdragen'} (${e.lvl})`;
  ctx.strokeText(label, e.x, e.y - size / 2 - 12);
  ctx.fillText(label, e.x, e.y - size / 2 - 12);
  drawBar(
    ctx,
    e.x,
    e.y - size / 2 - 6,
    160,
    e.hp / e.maxHp,
    enraged ? '#ff4d6d' : '#7fd8ff',
  );
};

const drawFimbulMechanics = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const f = game.raid?.fimbul;
  if (!f) return;
  const players = game.raidPlayers;
  f.tethers.forEach(({ a, b }) => {
    const pa = players.find((p) => p.id === a);
    const pb = players.find((p) => p.id === b);
    if (!pa || !pb) return;
    const far = Math.hypot(pa.x - pb.x, pa.y - pb.y) > 280;
    ctx.strokeStyle = far
      ? 'rgba(255, 70, 70, 0.9)'
      : 'rgba(127, 216, 255, 0.9)';
    ctx.lineWidth = far ? 5 : 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y - 20);
    ctx.lineTo(pb.x, pb.y - 20);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  if (f.ember) {
    const glow = ctx.createRadialGradient(
      f.ember.x,
      f.ember.y,
      0,
      f.ember.x,
      f.ember.y,
      46,
    );
    glow.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
    glow.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(f.ember.x, f.ember.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.moveTo(f.ember.x, f.ember.y - 18);
    ctx.lineTo(f.ember.x + 12, f.ember.y + 12);
    ctx.lineTo(f.ember.x - 12, f.ember.y + 12);
    ctx.closePath();
    ctx.fill();
  }
  f.runes.forEach((rune, i) => {
    ctx.strokeStyle =
      DRAGON_ORDER[i % DRAGON_ORDER.length] === 'frost'
        ? '#8fd4ff'
        : DRAGONS[DRAGON_ORDER[i % DRAGON_ORDER.length]].accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rune.x, rune.y, 46 + Math.sin(now * 4 + i) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  if (f.ice) {
    ctx.fillStyle = 'rgba(127, 216, 255, 0.22)';
    ctx.strokeStyle = 'rgba(200, 245, 255, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.ice.x, f.ice.y, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (f.breathUntil > now) {
    ctx.strokeStyle = 'rgba(180, 240, 255, 0.8)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, 420 + Math.sin(now * 8) * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
};

const drawTrollArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  ctx.fillStyle = '#070b08';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);

  const floor = ctx.createRadialGradient(
    ARENA.x,
    ARENA.y,
    60,
    ARENA.x,
    ARENA.y,
    ARENA.r + 30,
  );
  floor.addColorStop(0, '#3b5130');
  floor.addColorStop(0.55, '#263a22');
  floor.addColorStop(1, '#101a12');
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r + 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1a2618';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = ARENA.r + 10 + (i % 4) * 14;
    const x = ARENA.x + Math.cos(a) * r;
    const y = ARENA.y + Math.sin(a) * r;
    const size = 34 + (i % 5) * 10;
    ctx.beginPath();
    ctx.moveTo(x - size, y + size * 0.7);
    ctx.lineTo(x, y - size);
    ctx.lineTo(x + size, y + size * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  // Stalactites and cave teeth around the rim
  ctx.fillStyle = '#11180f';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const r = ARENA.r - 18;
    const x = ARENA.x + Math.cos(a) * r;
    const y = ARENA.y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 8);
    ctx.lineTo(x, y + 54 + (i % 3) * 16);
    ctx.lineTo(x + 22, y - 8);
    ctx.closePath();
    ctx.fill();
  }

  // Moss patches
  ctx.fillStyle = 'rgba(100, 160, 70, 0.18)';
  [
    [-320, -190, 110],
    [300, 120, 140],
    [-180, 260, 90],
    [210, -260, 80],
  ].forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.ellipse(ARENA.x + dx, ARENA.y + dy, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Central rune circle
  ctx.strokeStyle = 'rgba(150, 220, 100, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150, 220, 100, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = ARENA.x + Math.cos(a) * 150;
    const y = ARENA.y + Math.sin(a) * 150;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  }

  // Torches
  [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((a, i) => {
    const x = ARENA.x + Math.cos(a) * 420;
    const y = ARENA.y + Math.sin(a) * 420;
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x - 5, y - 26, 10, 30);
    ctx.fillStyle = '#ffb74d';
    ctx.beginPath();
    ctx.moveTo(x, y - 44 - Math.sin(now * 6 + i) * 4);
    ctx.lineTo(x + 11, y - 24);
    ctx.lineTo(x - 11, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 170, 60, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y - 28, 58, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mushrooms
  const mushrooms = [
    [-260, -40],
    [250, 210],
    [-190, 210],
    [320, -150],
    [40, -330],
  ];
  mushrooms.forEach(([dx, dy], i) => {
    const x = ARENA.x + dx;
    const y = ARENA.y + dy;
    ctx.fillStyle = '#d7ecc0';
    ctx.fillRect(x - 3, y - 8, 6, 12);
    ctx.fillStyle = i % 2 ? '#8bc34a' : '#7fe0c0';
    ctx.beginPath();
    ctx.arc(x, y - 12, 12 + (i % 2) * 4, 0, Math.PI, true);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 230, 150, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y - 10, 30, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bones and treasure
  ctx.strokeStyle = '#c9c2a4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ARENA.x - 390, ARENA.y + 140);
  ctx.lineTo(ARENA.x - 330, ARENA.y + 100);
  ctx.moveTo(ARENA.x - 380, ARENA.y + 100);
  ctx.lineTo(ARENA.x - 340, ARENA.y + 145);
  ctx.stroke();
  ctx.fillStyle = '#d8c27a';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(
      ARENA.x + 330 + ((i * 17) % 50),
      ARENA.y + 230 + ((i * 13) % 26),
      8,
      4,
    );
  }
  ctx.fillStyle = '#2f3b2a';
  ctx.beginPath();
  ctx.arc(ARENA.x + 350, ARENA.y + 250, 28, 0, Math.PI * 2);
  ctx.fill();

  // Mist
  ctx.fillStyle = 'rgba(150, 200, 140, 0.035)';
  for (let i = 0; i < 5; i++) {
    const y = ARENA.y - 300 + i * 150 + Math.sin(now * 0.6 + i) * 20;
    ctx.beginPath();
    ctx.ellipse(ARENA.x, y, 380, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (game.raid?.boss.enraged) {
    ctx.fillStyle = 'rgba(255, 40, 30, 0.08)';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r, 0, Math.PI * 2);
    ctx.fill();
  }
};

const drawTroll = (
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  game: Game,
  now: number,
) => {
  const boss = game.raid?.boss;
  const enraged = Boolean(boss?.enraged);
  const invuln = Boolean(boss?.invuln);
  const size = 24 * 5.5;
  const bob = Math.sin(now * 1.5) * 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(
    e.x,
    e.y + size * 0.44,
    size * 0.42,
    size * 0.12,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  if (invuln) {
    ctx.fillStyle = 'rgba(120, 220, 140, 0.28)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, size * 0.64 + Math.sin(now * 5) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (enraged) {
    ctx.fillStyle = 'rgba(255, 60, 40, 0.22)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, size * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    trollSprite(),
    e.x - size / 2,
    e.y - size / 2 + bob,
    size,
    size,
  );
  ctx.restore();
  ctx.fillStyle = '#eaffd0';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const label = `${e.displayName ?? 'Trollkongen'} (${e.lvl})`;
  ctx.strokeText(label, e.x, e.y - size / 2 - 14);
  ctx.fillText(label, e.x, e.y - size / 2 - 14);
  drawBar(
    ctx,
    e.x,
    e.y - size / 2 - 8,
    150,
    e.hp / e.maxHp,
    enraged ? '#ff4d4d' : '#8bc34a',
  );
};

const drawTotem = (ctx: CanvasRenderingContext2D, e: Enemy, now: number) => {
  const pulse = 0.6 + Math.sin(now * 4 + e.x) * 0.2;
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#8bc34a';
  ctx.beginPath();
  ctx.arc(e.x, e.y, 38 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#4b4f45';
  ctx.strokeStyle = '#1c2417';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(e.x - 18, e.y + 32);
  ctx.lineTo(e.x - 13, e.y - 38);
  ctx.lineTo(e.x + 13, e.y - 38);
  ctx.lineTo(e.x + 18, e.y + 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#8bc34a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y - 24);
  ctx.lineTo(e.x + 10, e.y - 4);
  ctx.lineTo(e.x, e.y + 16);
  ctx.lineTo(e.x - 10, e.y - 4);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#eaffd0';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText(e.displayName ?? 'Totem', e.x, e.y - 46);
  ctx.fillText(e.displayName ?? 'Totem', e.x, e.y - 46);
  drawBar(ctx, e.x, e.y - 40, 66, e.hp / e.maxHp, '#8bc34a');
};

const pointSegmentDist = (
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = dx * dx + dy * dy;
  if (length === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(
    0,
    Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length),
  );
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
};

const drawTrollMechanics = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const troll = game.raid?.troll;
  const boss = game.raid?.boss;
  if (!troll || !boss) return;
  if (troll.conduit) {
    const conduit = troll.conduit;
    const pulse = 0.55 + Math.sin(now * 10) * 0.25;
    ctx.save();
    ctx.strokeStyle = 'rgba(127, 224, 255, 0.85)';
    ctx.lineWidth = 9;
    ctx.setLineDash([18, 10]);
    ctx.shadowColor = '#7fe0ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(conduit.x1, conduit.y1);
    ctx.lineTo(conduit.x2, conduit.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#4b4f45';
    ctx.beginPath();
    ctx.arc(conduit.x1, conduit.y1, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(conduit.x2, conduit.y2, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    game.raidPlayers.forEach((player) => {
      if (
        !player.dead &&
        pointSegmentDist(
          player.x,
          player.y,
          conduit.x1,
          conduit.y1,
          conduit.x2,
          conduit.y2,
        ) < 80
      ) {
        ctx.strokeStyle = '#7fe0ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 10, 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
  if (troll.steal) {
    const victim = game.raidPlayers.find(
      (player) => player.id === troll.steal!.target,
    );
    if (victim) {
      const pulse = 0.55 + Math.sin(now * 12) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#c792ea';
      ctx.lineWidth = 8;
      ctx.shadowColor = '#c792ea';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y - 20);
      ctx.lineTo(victim.x, victim.y - 20);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (troll.stolenUntil > now) {
    ctx.save();
    ctx.globalAlpha = 0.24 + Math.sin(now * 5) * 0.08;
    ctx.fillStyle = '#c792ea';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

const drawTerrain = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  game.raid?.terrain.forEach((zone) => {
    const fade = Math.max(0, Math.min(1, (zone.until - now) / 3));
    ctx.save();
    ctx.globalAlpha = Math.min(1, fade + 0.25);
    if (zone.kind === 'steam') {
      const glow = ctx.createRadialGradient(
        zone.x,
        zone.y,
        0,
        zone.x,
        zone.y,
        zone.r,
      );
      glow.addColorStop(0, 'rgba(255,255,255,0.45)');
      glow.addColorStop(0.7, 'rgba(180,200,210,0.25)');
      glow.addColorStop(1, 'rgba(180,200,210,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = now * 0.4 + i * 2.1;
        ctx.fillStyle = 'rgba(240,250,255,0.18)';
        ctx.beginPath();
        ctx.arc(
          zone.x + Math.cos(a) * zone.r * 0.35,
          zone.y + Math.sin(a) * zone.r * 0.25 - i * 10,
          zone.r * 0.42,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#5d5a50';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + zone.x;
        ctx.beginPath();
        ctx.ellipse(
          zone.x + Math.cos(a) * zone.r * 0.35,
          zone.y + Math.sin(a) * zone.r * 0.25,
          zone.r * 0.4,
          zone.r * 0.24,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#7d7462';
      ctx.beginPath();
      ctx.arc(zone.x, zone.y - 6, zone.r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
};

const drawGround = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  if (game.raid) {
    if (game.raid.kind === 'mecha') {
      drawMechaArena(ctx, game, now);
      return;
    }
    if (isDragonRaid(game.raid.kind)) {
      drawDragonArena(ctx, game, now);
      return;
    }
    if (game.raid.kind === 'troll') {
      drawTrollArena(ctx, game, now);
      return;
    }
    ctx.fillStyle = '#0d1426';
    ctx.fillRect(0, 0, ARENA.w, ARENA.h);
    const arenaR = game.raid.arenaR;
    ctx.fillStyle = '#123a5c';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(207, 231, 245, 0.35)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + now * 0.05;
      const r = arenaR + 30 + ((i * 37) % 120);
      if (r < ARENA.r)
        ctx.fillRect(
          ARENA.x + Math.cos(a) * r,
          ARENA.y + Math.sin(a) * r,
          18,
          8,
        );
    }
    ctx.fillStyle = '#9fc7e0';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, arenaR + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe7f5';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, arenaR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    [120, 260, 400]
      .filter((r) => r < arenaR)
      .forEach((r) => {
        ctx.beginPath();
        ctx.arc(ARENA.x, ARENA.y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    return;
  }
  ctx.fillStyle = '#08111d';
  ctx.fillRect(0, 0, OVERWORLD.w, OVERWORLD.h);
  const viewLeft = view.cx - view.w / 2 - 160;
  const viewRight = view.cx + view.w / 2 + 160;
  const viewTop = view.cy - view.h / 2 - 160;
  const viewBottom = view.cy + view.h / 2 + 160;
  const inView = (x: number, y: number) =>
    x >= viewLeft && x <= viewRight && y >= viewTop && y <= viewBottom;
  VOID_TREES.forEach((tree) => {
    if (inView(tree.x, tree.y) && !isWalkable(tree.x, tree.y)) {
      drawDarkPine(ctx, tree.x, tree.y, tree.s);
    }
  });
  REGIONS.forEach((region) => {
    const visible =
      region.x + region.w >= viewLeft &&
      region.x <= viewRight &&
      region.y + region.h >= viewTop &&
      region.y <= viewBottom;
    if (!visible) return;
    for (let x = region.x - 10; x < region.x + region.w + 10; x += 54) {
      if (x < viewLeft - 40 || x > viewRight + 40) continue;
      drawDarkPine(ctx, x, region.y - 8, 0.9);
      drawDarkPine(ctx, x, region.y + region.h + 12, 0.9);
    }
  });

  REGIONS.filter((region) => !region.safe).forEach((region) => {
    const visible =
      region.x + region.w >= viewLeft &&
      region.x <= viewRight &&
      region.y + region.h >= viewTop &&
      region.y <= viewBottom;
    if (!visible) return;
    const cx = region.x + region.w / 2;
    if (!game.hasSeen(region.id)) {
      ctx.fillStyle = '#09111d';
      ctx.fillRect(region.x, region.y, region.w, region.h);
      ctx.fillStyle = 'rgba(100, 130, 160, 0.08)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.ellipse(
          region.x + 90 + ((i * 173) % (region.w - 180)),
          region.y + 90 + ((i * 211) % (region.h - 180)),
          90,
          34,
          i * 0.7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(205, 225, 245, 0.2)';
      ctx.font = 'bold 44px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, region.y + region.h / 2 + 12);
      return;
    }
    ctx.fillStyle = region.ground;
    ctx.fillRect(region.x, region.y, region.w, region.h);
    ctx.strokeStyle = region.accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(region.x + 8, region.y + 8, region.w - 16, region.h - 16);

    if (region.decor === 'trees' || region.decor === 'shadow') {
      TREES.forEach((tree) => {
        if (
          inView(tree.x, tree.y) &&
          tree.x >= region.x &&
          tree.x < region.x + region.w &&
          tree.y >= region.y &&
          tree.y < region.y + region.h
        ) {
          drawTree(
            ctx,
            tree.x,
            tree.y,
            region.decor === 'shadow' ? 1.2 : tree.s,
          );
        }
      });
    } else if (region.decor === 'ice') {
      ctx.fillStyle = 'rgba(180, 220, 245, 0.8)';
      for (let i = 0; i < 18; i++) {
        const x = region.x + 120 + ((i * 317) % (region.w - 240));
        const y = region.y + 120 + ((i * 211) % (region.h - 240));
        ctx.beginPath();
        ctx.moveTo(x, y - 26);
        ctx.lineTo(x + 10, y);
        ctx.lineTo(x - 10, y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (region.decor === 'workshop') {
      ctx.strokeStyle = 'rgba(90, 105, 120, 0.5)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        const x = region.x + 150 + ((i * 271) % (region.w - 300));
        const y = region.y + 150 + ((i * 193) % (region.h - 300));
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (region.decor === 'candy') {
      for (let i = 0; i < 20; i++) {
        const x = region.x + 100 + ((i * 283) % (region.w - 200));
        const y = region.y + 100 + ((i * 191) % (region.h - 200));
        ctx.fillStyle = i % 2 ? '#d96a6a' : '#f2c94c';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (region.decor === 'forest') {
      for (let i = 0; i < 30; i++) {
        const x = region.x + 70 + ((i * 227) % (region.w - 140));
        const y = region.y + 70 + ((i * 173) % (region.h - 140));
        if (!inView(x, y)) continue;
        drawDarkPine(ctx, x, y + 18, 0.65 + (i % 3) * 0.12);
      }
    } else if (region.decor === 'mountain') {
      for (let i = 0; i < 10; i++) {
        const x = region.x + 100 + ((i * 317) % (region.w - 200));
        const y = region.y + region.h - 40 - (i % 2) * 120;
        if (!inView(x, y)) continue;
        ctx.fillStyle = i % 2 ? '#8796a3' : '#6e7d8d';
        ctx.beginPath();
        ctx.moveTo(x - 120, y + 80);
        ctx.lineTo(x, y - 90);
        ctx.lineTo(x + 120, y + 80);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#eef6ff';
        ctx.beginPath();
        ctx.moveTo(x - 42, y - 30);
        ctx.lineTo(x, y - 90);
        ctx.lineTo(x + 42, y - 30);
        ctx.closePath();
        ctx.fill();
      }
    } else if (region.decor === 'cave') {
      ctx.fillStyle = '#4b4f5e';
      for (let i = 0; i < 16; i++) {
        const x = region.x + 80 + ((i * 263) % (region.w - 160));
        const top = i % 2 === 0;
        const y = top ? region.y + 40 : region.y + region.h - 40;
        if (!inView(x, y)) continue;
        ctx.beginPath();
        ctx.moveTo(x - 24, y);
        ctx.lineTo(x, top ? y + 100 : y - 100);
        ctx.lineTo(x + 24, y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (region.decor === 'aurora') {
      ctx.save();
      ctx.globalAlpha = 0.16;
      for (let band = 0; band < 3; band++) {
        ctx.strokeStyle = ['#7fd8ff', '#8e6bff', '#5fe0c0'][band];
        ctx.lineWidth = 18;
        ctx.beginPath();
        for (let x = region.x + 20; x <= region.x + region.w - 20; x += 40) {
          const y =
            region.y + 90 + band * 42 + Math.sin(x * 0.01 + now * 0.4) * 24;
          if (x === region.x + 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(232, 248, 255, 0.8)';
      for (let i = 0; i < 14; i++) {
        const x = region.x + 100 + ((i * 307) % (region.w - 200));
        const y = region.y + 100 + ((i * 211) % (region.h - 200));
        if (!inView(x, y)) continue;
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x - 8, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (region.levels) {
      ctx.fillStyle = 'rgba(30, 40, 60, 0.45)';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${region.name} · Nv ${region.levels[0]}-${region.levels[1]}`,
        cx,
        region.y + 52,
      );
    }
  });

  SNOW_DOTS.forEach((d) => {
    if (
      inView(d.x, d.y) &&
      isWalkable(d.x, d.y) &&
      !isTown(d.x, d.y) &&
      game.hasSeen(regionAt(d.x, d.y).id)
    ) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(d.x, d.y, 4, 2);
    }
  });

  ctx.fillStyle = '#c9c2b8';
  ctx.fillRect(TOWN.x, TOWN.y, TOWN.w, TOWN.h);
  ctx.strokeStyle = '#b8b0a4';
  ctx.lineWidth = 2;
  for (let x = TOWN.x; x <= TOWN.x + TOWN.w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, TOWN.y);
    ctx.lineTo(x, TOWN.y + TOWN.h);
    ctx.stroke();
  }
  for (let y = TOWN.y; y <= TOWN.y + TOWN.h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(TOWN.x, y);
    ctx.lineTo(TOWN.x + TOWN.w, y);
    ctx.stroke();
  }

  const tx = TOWN.x + TOWN.w / 2;
  const ty = TOWN.y + TOWN.h / 2;

  drawHouse(ctx, tx - 280, ty + 80, 160, 100, '#8d6e63', '#b71c1c');
  drawHouse(ctx, tx + 120, ty + 80, 160, 100, '#6d4c41', '#1e6fd9');
  drawHouse(ctx, tx - 270, ty - 220, 150, 100, '#795548', '#3c9a3c');
  drawHouse(ctx, tx + 130, ty - 210, 150, 100, '#5d4037', '#c62828');

  drawTree(ctx, tx, ty - 120, 3.4);
  const lights = ['#ff4d6d', '#f2c94c', '#4fa3ff', '#7bc96f'];
  for (let i = 0; i < 24; i++) {
    const blink = Math.floor(now * 2 + i) % 4;
    ctx.fillStyle = lights[(i + blink) % 4];
    ctx.fillRect(tx - 55 + ((i * 29) % 110), ty - 160 - ((i * 19) % 110), 5, 5);
  }

  ctx.fillStyle = '#7a4f2e';
  ctx.fillRect(tx - 240, ty + 150, 110, 64);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(tx - 250, ty + 130, 130, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AUKSJON', tx - 185, ty + 146);

  VILLAGERS.forEach((villager) => {
    ctx.drawImage(
      abakuSprite(villager.color, 'scarf', {}, Math.PI / 2),
      villager.x - 16,
      villager.y - 16,
      32,
      32,
    );
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3;
    ctx.font = 'bold 11px sans-serif';
    ctx.strokeText(villager.name, villager.x, villager.y - 22);
    ctx.fillText(villager.name, villager.x, villager.y - 22);
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('JULEBYEN', tx, ty + 300);
};

const drawTelegraph = (
  ctx: CanvasRenderingContext2D,
  t: Telegraph,
  now: number,
) => {
  if (now < t.start) {
    if (t.follow !== undefined) {
      ctx.strokeStyle = 'rgba(140, 255, 120, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  const p = Math.max(0, Math.min(1, (now - t.start) / (t.end - t.start)));
  ctx.strokeStyle = t.toxic
    ? 'rgba(120, 255, 110, 0.9)'
    : 'rgba(255, 40, 40, 0.9)';
  ctx.fillStyle = t.toxic
    ? 'rgba(120, 255, 110, 0.18)'
    : 'rgba(255, 40, 40, 0.18)';
  ctx.lineWidth = 2;
  const fill = t.toxic
    ? 'rgba(120, 255, 110, 0.38)'
    : 'rgba(255, 40, 40, 0.38)';
  ctx.beginPath();
  if (t.shape === 'circle') {
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * p, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.shape === 'square') {
    ctx.fillRect(t.x - t.r, t.y - t.r, t.r * 2, t.r * 2);
    ctx.strokeRect(t.x - t.r, t.y - t.r, t.r * 2, t.r * 2);
    ctx.fillStyle = fill;
    ctx.fillRect(t.x - t.r, t.y - t.r, t.r * 2 * p, t.r * 2 * p);
  } else if (t.shape === 'ring') {
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.arc(t.x, t.y, t.r2, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.arc(t.x, t.y, t.r - (t.r - t.r2) * p, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  } else if (t.shape === 'line') {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.ang);
    ctx.fillRect(0, -t.w / 2, t.r, t.w);
    ctx.strokeRect(0, -t.w / 2, t.r, t.w);
    ctx.fillStyle = fill;
    ctx.fillRect(0, -t.w / 2, t.r * p, t.w);
    ctx.restore();
  } else {
    ctx.moveTo(t.x, t.y);
    ctx.arc(t.x, t.y, t.r, t.ang - t.arc / 2, t.ang + t.arc / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.arc(t.x, t.y, t.r * p, t.ang - t.arc / 2, t.ang + t.arc / 2);
    ctx.closePath();
    ctx.fill();
  }
};

const drawBar = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  frac: number,
  color: string,
) => {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
};

const upgradeGlow = (upgrade = 0) =>
  Math.max(0, Math.min(1, (upgrade - 5) / (MAX_UPGRADE - 5)));

const drawWeapon = (
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number; ang: number; cls: string; block: boolean },
  rarity: Rarity | null,
  upgrade: number,
  now: number,
) => {
  const glow = upgradeGlow(upgrade);
  const pulse = 0.65 + 0.35 * Math.sin(now * (4 + glow * 3));
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);
  if (glow > 0) {
    ctx.shadowColor = 'rgba(255, 213, 79, 0.9)';
    ctx.shadowBlur = (6 + glow * 18) * pulse;
    const tip = p.cls === 'damage' ? 42 : p.cls === 'healer' ? 44 : 28;
    const radius = 8 + glow * 12 + pulse * 4;
    const halo = ctx.createRadialGradient(tip, 0, 0, tip, 0, radius);
    halo.addColorStop(0, `rgba(255, 240, 170, ${0.25 + glow * 0.45})`);
    halo.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(tip, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  const tint = rarity ? RARITY_COLORS[rarity] : '#cfd8dc';
  if (p.cls === 'damage') {
    ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(14, -2, 6, 4);
    ctx.fillStyle = tint;
    ctx.fillRect(20, -2, 22, 4);
  } else if (p.cls === 'healer') {
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(12, -1.5, 30, 3);
    ctx.fillStyle = tint;
    ctx.fillRect(40, -5, 8, 8);
  } else {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(p.block ? 22 : 16, 0, p.block ? 16 : 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d1201b';
    ctx.fillRect(p.block ? 20 : 14, -3, 4, 6);
  }
  ctx.restore();
};

const drawPlayer = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  isMe: boolean,
  now: number,
) => {
  const sprite = abakuSprite(p.color, p.acc, p.gear, p.ang);
  const size = 16 * SPRITE;
  const upgrade = p.weaponUpgrade ?? 0;
  const glow = p.dead ? 0 : upgradeGlow(upgrade);
  const pulse = 0.6 + 0.4 * Math.sin(now * (3 + glow * 3));
  ctx.save();
  if (p.dead) ctx.globalAlpha = 0.35;
  else if (p.dodge) ctx.globalAlpha = 0.55;
  if (p.rage) {
    ctx.fillStyle = 'rgba(255, 60, 30, 0.3)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  if (glow > 0) {
    const radius = 22 + glow * 18 + pulse * 6;
    const alpha = 0.08 + glow * 0.22 + pulse * 0.05;
    const aura = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, radius);
    aura.addColorStop(0, `rgba(255, 230, 140, ${alpha})`);
    aura.addColorStop(0.6, `rgba(255, 190, 70, ${alpha * 0.45})`);
    aura.addColorStop(1, 'rgba(255, 190, 70, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
  if (!p.dead) drawWeapon(ctx, p, p.gear.weapon, upgrade, now);
  if (!p.dead && upgrade >= MAX_UPGRADE) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 236, 150, 0.95)';
    ctx.shadowColor = '#ffd54f';
    ctx.shadowBlur = 10;
    for (let i = 0; i < 3; i++) {
      const a = now * 3.4 + (i * Math.PI * 2) / 3;
      const r = 24 + Math.sin(now * 5 + i) * 5;
      ctx.beginPath();
      ctx.arc(
        p.x + Math.cos(a) * r,
        p.y + Math.sin(a) * r * 0.65,
        2.2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = isMe ? '#fff7a8' : '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  const label = `${p.name} (${p.lvl})`;
  ctx.strokeText(label, p.x, p.y - size / 2 - 10);
  ctx.fillText(label, p.x, p.y - size / 2 - 10);
  drawBar(ctx, p.x, p.y - size / 2 - 6, 40, p.hp / p.maxHp, '#4caf50');
};

const drawBamModel = (
  ctx: CanvasRenderingContext2D,
  bam: Enemy,
  now: number,
) => {
  const def = bam.bam!;
  const flip = Math.cos(bam.ang) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(bam.x, bam.y);
  ctx.scale(flip, 1);
  if (def.id === 'frostbjorn') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(4, 34, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9f6ff';
    ctx.beginPath();
    ctx.ellipse(0, 8, 46, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, -24, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(24, -42, 8, 0, Math.PI * 2);
    ctx.arc(48, -42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9d9ee';
    ctx.beginPath();
    ctx.ellipse(52, -18, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#202c38';
    ctx.beginPath();
    ctx.arc(30, -30, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fd4ff';
    ctx.beginPath();
    ctx.arc(30, -30, 1.5 + Math.sin(now * 5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9f6ff';
    [-26, -4, 18].forEach((x) => {
      ctx.fillRect(x, 28, 16, 18);
    });
  } else if (def.id === 'pepperkakekonge') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(4, 38, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c47a3d';
    ctx.beginPath();
    ctx.roundRect(-34, -18, 68, 62, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -38, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.moveTo(-26, -56);
    ctx.lineTo(-20, -84);
    ctx.lineTo(-8, -63);
    ctx.lineTo(0, -88);
    ctx.lineTo(10, -63);
    ctx.lineTo(22, -84);
    ctx.lineTo(26, -56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8, -40, 3, 0, Math.PI * 2);
    ctx.arc(8, -40, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3e0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.lineTo(24, 6);
    ctx.moveTo(-20, 22);
    ctx.lineTo(20, 22);
    ctx.stroke();
    ctx.fillStyle = '#d1201b';
    [0, 14, 28].forEach((y) => {
      ctx.beginPath();
      ctx.arc(0, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (def.id === 'isdrage') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(4, 34, 52, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fd4ff';
    ctx.beginPath();
    ctx.ellipse(0, 8, 46, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-76, -42);
    ctx.lineTo(-18, -16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.lineTo(68, -44);
    ctx.lineTo(40, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d7f2ff';
    ctx.beginPath();
    ctx.arc(42, -18, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(48, -32);
    ctx.lineTo(56, -50);
    ctx.lineTo(58, -30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(32, -31);
    ctx.lineTo(30, -50);
    ctx.lineTo(42, -33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#17232e';
    ctx.beginPath();
    ctx.arc(48, -20, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4aa3d8';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-24 + i * 12, 8 + (i % 2) * 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#8fd4ff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-42, 12);
    ctx.quadraticCurveTo(-78, 18, -92, -8);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 48, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    const aura = ctx.createRadialGradient(0, -10, 4, 0, -10, 76);
    aura.addColorStop(0, `${def.color}55`);
    aura.addColorStop(1, `${def.color}00`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#443a5c';
    ctx.beginPath();
    ctx.roundRect(-30, -22, 60, 78, 16);
    ctx.fill();
    ctx.fillStyle = '#5d4d78';
    ctx.beginPath();
    ctx.arc(0, -44, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8e7aa8';
    ctx.fillRect(-50, -12, 20, 52);
    ctx.fillRect(30, -12, 20, 52);
    ctx.fillStyle = '#9cffcb';
    ctx.shadowColor = '#9cffcb';
    ctx.shadowBlur = 14;
    [-8, 2, 12].forEach((x, i) => {
      ctx.fillRect(x, -12 + (i % 2) * 12, 5, 18);
    });
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8fff4';
    ctx.beginPath();
    ctx.arc(-8, -48, 3, 0, Math.PI * 2);
    ctx.arc(8, -48, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const drawBam = (ctx: CanvasRenderingContext2D, bam: Enemy, now: number) => {
  const def = bam.bam!;
  const size = 16 * 6;
  const engaged = (bam.engagedUntil ?? 0) > now;
  ctx.save();
  if (engaged) {
    const glow = ctx.createRadialGradient(bam.x, bam.y, 20, bam.x, bam.y, 110);
    glow.addColorStop(0, `${def.color}55`);
    glow.addColorStop(1, `${def.color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bam.x, bam.y, 110, 0, Math.PI * 2);
    ctx.fill();
  }
  if (bam.dead) ctx.globalAlpha = 0.25;
  drawBamModel(ctx, bam, now);
  ctx.restore();
  if (bam.dead) return;
  ctx.fillStyle = '#ffe3a3';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const label = `${def.name} (${bam.lvl})`;
  ctx.strokeText(label, bam.x, bam.y - size / 2 - 12);
  ctx.fillText(label, bam.x, bam.y - size / 2 - 12);
  drawBar(ctx, bam.x, bam.y - size / 2 - 6, 120, bam.hp / bam.maxHp, '#f2c94c');
};

const drawEnemy = (
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  game: Game,
  now: number,
) => {
  if (e.bam) {
    drawBam(ctx, e, now);
    return;
  }
  if (e.variant === 'dragon') {
    drawDragon(ctx, e, now);
    return;
  }
  if (e.variant === 'seal') {
    drawSeal(ctx, e, now);
    return;
  }
  if (e.variant === 'totem') {
    drawTotem(ctx, e, now);
    return;
  }
  if (e.variant === 'turret') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 112, 67, 0.2)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 28 + Math.sin(now * 7) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4b5966';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fb3c4';
    ctx.fillRect(e.x - 4, e.y - 30, 8, 18);
    ctx.fillStyle = '#ffb74d';
    ctx.fillRect(e.x - 4, e.y - 30, 8, 4);
    ctx.restore();
    ctx.fillStyle = '#ffdddd';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(e.displayName ?? 'Drone', e.x, e.y - 38);
    ctx.fillText(e.displayName ?? 'Drone', e.x, e.y - 38);
    drawBar(ctx, e.x, e.y - 32, 54, e.hp / e.maxHp, '#ffb74d');
    return;
  }
  if (e.variant === 'core') {
    const max = e.maxHp || 1;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 120, 60, 0.25)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 34 + Math.sin(now * 6) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7043';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffdddd';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(e.displayName ?? 'Kjerne', e.x, e.y - 34);
    ctx.fillText(e.displayName ?? 'Kjerne', e.x, e.y - 34);
    drawBar(ctx, e.x, e.y - 28, 60, e.hp / max, '#ff7043');
    return;
  }
  if (e.variant === 'mecha-bot') {
    const size = 16 * 4.4;
    const core = e.displayName?.includes('Laser')
      ? '#ff4d4d'
      : e.displayName?.includes('Drill')
        ? '#ffb74d'
        : '#4fa3ff';
    ctx.drawImage(
      mechaSprite(core),
      e.x - size / 2,
      e.y - size / 2,
      size,
      size,
    );
    ctx.fillStyle = '#ffdddd';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 3;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const label = `${e.displayName ?? 'Mecha-kalv'} (${e.lvl})`;
    ctx.strokeText(label, e.x, e.y - size / 2 - 9);
    ctx.fillText(label, e.x, e.y - size / 2 - 9);
    drawBar(ctx, e.x, e.y - size / 2 - 4, 80, e.hp / e.maxHp, '#ff4d6d');
    return;
  }
  if (e.kind === 'boss') {
    const boss = game.raid!.boss;
    if (isDragonRaid(game.raid!.kind)) {
      drawMergedDragon(ctx, e, game, now);
      return;
    }
    if (game.raid!.kind === 'troll') {
      drawTroll(ctx, e, game, now);
      return;
    }
    const mecha = game.raid?.kind === 'mecha';
    const size = 16 * (mecha ? 7 : 6.5);
    ctx.save();
    if (mecha) {
      ctx.fillStyle = 'rgba(255, 90, 60, 0.18)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 84 + Math.sin(now * 5) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (boss.invuln) {
      ctx.fillStyle = 'rgba(120, 200, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 70 + Math.sin(now * 6) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (now < boss.staggeredUntil) {
      ctx.fillStyle = '#f2c94c';
      for (let i = 0; i < 3; i++) {
        const a = now * 4 + (i * Math.PI * 2) / 3;
        ctx.fillRect(
          e.x + Math.cos(a) * 30 - 4,
          e.y - 62 + Math.sin(a) * 8,
          8,
          8,
        );
      }
    }
    if (boss.enraged) {
      ctx.fillStyle = 'rgba(255, 30, 30, 0.25)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 64, 0, Math.PI * 2);
      ctx.fill();
    }
    if (mecha) {
      ctx.shadowColor = boss.enraged ? '#ff2a2a' : '#ff7043';
      ctx.shadowBlur = 22 + Math.sin(now * 6) * 8;
    }
    ctx.drawImage(
      mecha
        ? mechaSprite(boss.enraged ? '#ff2a2a' : '#ff4d4d')
        : abakuSprite('#3a0f4f', 'none', {}, e.ang, true),
      e.x - size / 2,
      e.y - size / 2,
      size,
      size,
    );
    ctx.restore();
    return;
  }
  const art = MOB_ROWS[e.kind as MobKind];
  const sprite = paint(`mob:${e.kind}`, art.rows, art.palette);
  const size = 16 * 2.4 * (e.scale ?? 1);
  ctx.save();
  if (now < e.stunnedUntil) ctx.globalAlpha = 0.6;
  ctx.drawImage(sprite, e.x - size / 2, e.y - size / 2, size, size);
  ctx.restore();
  const spec = MOB_TYPES[e.kind as MobKind];
  ctx.fillStyle = '#ffdddd';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  const label = `${e.displayName ?? spec.name} (${e.lvl})`;
  ctx.strokeText(label, e.x, e.y - size / 2 - 9);
  ctx.fillText(label, e.x, e.y - size / 2 - 9);
  drawBar(ctx, e.x, e.y - size / 2 - 5, 36, e.hp / e.maxHp, '#e53935');
};

const drawBag = (ctx: CanvasRenderingContext2D, bag: Bag, now: number) => {
  if (bag.item) {
    ctx.fillStyle = RARITY_COLORS[bag.item.rarity];
    ctx.globalAlpha = 0.35 + Math.sin(now * 4) * 0.15;
    ctx.beginPath();
    ctx.arc(bag.x, bag.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#8d5524';
  ctx.beginPath();
  ctx.arc(bag.x, bag.y + 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bag.x - 4, bag.y - 14, 8, 6);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(bag.x - 6, bag.y - 9, 12, 3);
  if (bag.gold) {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(bag.x + 8, bag.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
};

const drawBubble = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
) => {
  const label = text.length > 42 ? `${text.slice(0, 40)}…` : text;
  ctx.font = '12px sans-serif';
  const width = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 22, width, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 8);
};

const FX_COLORS: Record<string, string> = {
  dmg: '#ffffff',
  crit: '#ff5252',
  backcrit: '#ff9f1a',
  hurt: '#ff5252',
  heal: '#69f0ae',
  healcrit: '#ffd54f',
  gold: '#f2c94c',
  shielded: '#9fd8f3',
  steal: '#c792ea',
  slow: '#8fd4ff',
};

const drawFx = (ctx: CanvasRenderingContext2D, f: Fx, now: number) => {
  const age = now - f.at;
  const fade = Math.max(0, 1 - age / 1.2);
  ctx.save();
  ctx.globalAlpha = fade;
  if (f.kind === 'impact') {
    const radius = (f.r ?? 18) * (0.35 + age * 1.8);
    ctx.fillStyle = f.color ?? '#ff7043';
    ctx.globalAlpha = fade * 0.5;
    ctx.beginPath();
    ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.kind === 'swing') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const arc = f.arc ?? 1;
    ctx.arc(f.x, f.y, f.r ?? 60, (f.a ?? 0) - arc / 2, (f.a ?? 0) + arc / 2);
    ctx.stroke();
  } else if (f.kind === 'healzone' || f.kind === 'buff' || f.kind === 'taunt') {
    ctx.strokeStyle =
      f.kind === 'healzone'
        ? '#69f0ae'
        : f.kind === 'buff'
          ? '#ff7043'
          : '#f2c94c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.x, f.y, (f.r ?? 40) * (0.6 + age * 0.6), 0, Math.PI * 2);
    ctx.stroke();
  } else if (f.kind === 'loot') {
    ctx.fillStyle = RARITY_COLORS[(f.color as Rarity) ?? 'common'];
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', f.x, f.y - age * 40);
  } else {
    const text =
      f.kind === 'miss'
        ? 'Unnvikt'
        : f.kind === 'shielded'
          ? 'Skjermet'
          : f.kind === 'steal'
            ? 'SVAK'
            : f.kind === 'slow'
              ? `-${f.v}% fart`
              : f.kind === 'gold'
                ? `+${f.v} g`
                : `${f.kind === 'heal' || f.kind === 'healcrit' ? '+' : ''}${f.v}`;
    ctx.fillStyle = FX_COLORS[f.kind] ?? '#cfd8dc';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 3;
    ctx.font = `bold ${
      f.kind === 'crit' || f.kind === 'backcrit' || f.kind === 'healcrit'
        ? 20
        : 14
    }px sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeText(text, f.x, f.y - age * 40);
    ctx.fillText(text, f.x, f.y - age * 40);
  }
  ctx.restore();
};

export const draw = (canvas: HTMLCanvasElement, game: Game, now: number) => {
  const ctx = canvas.getContext('2d')!;
  const viewW = canvas.width < 700 ? 600 : VIEW_W;
  const scale = canvas.width / viewW;
  const viewH = canvas.height / scale;
  const worldW = game.raid ? ARENA.w : OVERWORLD.w;
  const worldH = game.raid ? ARENA.h : OVERWORLD.h;
  const cx = Math.max(viewW / 2, Math.min(worldW - viewW / 2, game.x));
  const cy = Math.max(viewH / 2, Math.min(worldH - viewH / 2, game.y));
  const view: View = { ctx, scale, cx, cy, w: viewW, h: viewH };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d1426';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    -(cx - viewW / 2) * scale,
    -(cy - viewH / 2) * scale,
  );

  drawGround(ctx, game, now, view);
  if (game.raid?.terrain.length) drawTerrain(ctx, game, now);
  if (!game.raid) game.bags.forEach((bag) => drawBag(ctx, bag, now));
  game.tele.forEach((t) => drawTelegraph(ctx, t, now));

  const mechanic = game.raid?.boss.mechanic;
  if (mechanic) {
    mechanic.pads.forEach((pad) => {
      const occupied = game.raidPlayers.some(
        (p) => !p.dead && Math.hypot(p.x - pad.x, p.y - pad.y) < 45,
      );
      ctx.fillStyle = occupied
        ? 'rgba(105, 240, 174, 0.55)'
        : 'rgba(79, 163, 255, 0.45)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  const self: PlayerView = {
    id: game.uid,
    name: game.name,
    cls: game.c.cls,
    color: game.c.color,
    acc: game.c.accessory,
    lvl: game.c.level,
    x: game.x,
    y: game.y,
    ang: game.ang,
    hp: game.hp,
    maxHp: game.maxHp,
    dead: game.dead,
    dodge: now < game.iframesUntil,
    block: game.block,
    rage: now < game.rageUntil,
    gear: Object.fromEntries(
      Object.entries(game.c.equipment).map(([slot, item]) => [
        slot,
        item?.rarity ?? null,
      ]),
    ) as PlayerView['gear'],
    weaponUpgrade: game.c.equipment.weapon?.upgrade ?? 0,
  };

  const players = [...game.remotes.values()].filter(
    (r) => r.zone === game.zone,
  );
  const enemies = game.enemies;
  const drawables = [
    ...enemies.map((e) => ({
      y: e.y,
      paint: () => drawEnemy(ctx, e, game, now),
    })),
    ...players.map((p) => ({
      y: p.y,
      paint: () => drawPlayer(ctx, p, false, now),
    })),
    { y: game.y, paint: () => drawPlayer(ctx, self, true, now) },
  ].sort((a, b) => a.y - b.y);
  drawables.forEach((d) => d.paint());

  if (game.raid?.fimbul) drawFimbulMechanics(ctx, game, now);
  if (game.raid?.troll) drawTrollMechanics(ctx, game, now);
  if (now < game.slowUntil) {
    ctx.strokeStyle = 'rgba(127, 216, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(game.x, game.y + 4, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#bfe8fa';
  game.proj.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  [self, ...players].forEach((p) => {
    const bubble = game.bubbles.get(p.id);
    if (bubble && now < bubble.until)
      drawBubble(ctx, p.x, p.y - 62, bubble.text);
  });

  game.fx.forEach((f) => drawFx(ctx, f, now));

  const danger = game.tele.some(
    (t) => now >= t.start && insideTelegraph(t, game.x, game.y),
  );
  if (danger && !game.dead) {
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(game.x, game.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  return view;
};

export const screenToWorld = (
  view: View | null,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
) => {
  if (!view) return null;
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  const viewW = canvas.width / view.scale;
  const viewH = canvas.height / view.scale;
  return {
    x: view.cx - viewW / 2 + px / view.scale,
    y: view.cy - viewH / 2 + py / view.scale,
  };
};

export type { View };
