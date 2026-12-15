import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { mulberry } from '../engine/math';
import { paint } from '../engine/sprites';
import {
  ARENA,
  TROLL,
  DRAGONS,
  MAX_UPGRADE,
  MECHA_HAZARDS,
  MECHA_BELTS,
  MECHA_OBSTACLES,
  MOB_TYPES,
  OVERWORLD,
  DEFAULT_LOOKS,
  DUEL_ARENA_R,
  ARENA_RADIUS,
  RARITY_COLORS,
  BAM_TYPES,
  PORTALS,
  REGIONS,
  TOWN_FOLK,
  TOWN_ARENA,
  ACCESSORIES,
  COLORS,
  FACES,
  HATS,
  TRIMS,
  ROADS,
  bridgeAt,
  insideShape,
  regionById,
  regionOutline,
  TOWN,
  ULT_HITS,
  ULT_WINDUP,
  VILLAGERS,
  isDragonRaid,
  HJORT,
  HJORT_COLORS,
  isWalkable,
  nearRoad,
  obstaclesIn,
  REDET,
  pathOf,
  VILLMARK_FIRES,
  VILLMARK_ORES,
  VILLMARK_RACE,
  FIRE_R,
  RACE_R,
  PATH,
} from './data';
import {
  insideTelegraph,
  mechaLaserAng,
  OFFER_R,
  puddleRadius,
  SHARE_R,
  SMOKE_TIME,
  AVALANCHE_REACH,
  AVALANCHE_TIME,
  STORHUGG_WINDUP,
  trollRockPos,
  wavePoints,
  gridCells,
} from './game';
import { coreIcon } from './pixelIcons';
import type {
  Accessory,
  BarrierKind,
  Cls,
  DuelMode,
  DragonKind,
  Face,
  Hat,
  Looks,
  MobKind,
  RaidKind,
  Rarity,
  RegionId,
} from './data';
import type { Bag, Enemy, Fx, Game, PlayerView, Raid, Telegraph } from './game';

const VIEW_W = 900;
// World units per art pixel; the world is rendered at this resolution and upscaled
const PX = 2.4;

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

const snap = (v: number) => Math.round(v / PX) * PX;

const hashId = (text: string) => {
  let value = 7;
  for (let i = 0; i < text.length; i++)
    value = (value * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(value);
};

type Palette = Record<string, string>;
type Art = { rows: string[]; palette: Palette };

const abakuCache = new Map<string, HTMLCanvasElement>();

const silhouettes = new WeakMap<
  HTMLCanvasElement,
  Map<string, HTMLCanvasElement>
>();

const silhouette = (sprite: HTMLCanvasElement, color: string) => {
  let byColor = silhouettes.get(sprite);
  if (!byColor) {
    byColor = new Map();
    silhouettes.set(sprite, byColor);
  }
  const cached = byColor.get(color);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  byColor.set(color, canvas);
  return canvas;
};

const span = (
  r: number,
  from: number,
  to: number,
  ch: string,
): [number, number, string][] =>
  Array.from({ length: to - from + 1 }, (_, i) => [r, from + i, ch]);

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

const HAT_PIXELS: Record<Hat, [number, number, string][]> = {
  none: [],
  antlers: [
    [0, 1, 'a'],
    [1, 1, 'a'],
    [0, 14, 'a'],
    [1, 14, 'a'],
    [2, 0, 'a'],
    [2, 15, 'a'],
  ],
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
  crown: [
    ...span(2, 5, 10, 'g'),
    [1, 5, 'g'],
    [1, 7, 'g'],
    [1, 8, 'g'],
    [1, 10, 'g'],
    [0, 5, 'g'],
    [0, 10, 'g'],
    [2, 7, 'j'],
    [2, 8, 'j'],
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
  halo: [...span(0, 5, 10, 'y'), [1, 4, 'y'], [1, 11, 'y']],
};

const NECK_PIXELS: Record<Accessory, [number, number, string][]> = {
  none: [],
  scarf: [...span(11, 2, 13, 't'), [12, 11, 't'], [13, 11, 't']],
  bell: [
    [12, 7, 'g'],
    [12, 8, 'g'],
    [13, 7, 'g'],
    [13, 8, 'g'],
  ],
  bowtie: [
    ...span(11, 5, 6, 't'),
    ...span(12, 5, 6, 't'),
    ...span(11, 9, 10, 't'),
    ...span(12, 9, 10, 't'),
    [11, 7, 'u'],
    [11, 8, 'u'],
    [12, 7, 'u'],
    [12, 8, 'u'],
  ],
};

const FACE_PIXELS: Record<Face, [number, number, string][]> = {
  none: [],
  shades: [
    ...span(5, 3, 5, 'K'),
    ...span(6, 3, 5, 'K'),
    ...span(5, 10, 12, 'K'),
    ...span(6, 10, 12, 'K'),
    ...span(5, 6, 9, 'K'),
    [5, 4, 'w'],
    [5, 11, 'w'],
  ],
  glasses: [
    ...span(4, 3, 5, 'k'),
    ...span(4, 10, 12, 'k'),
    ...span(5, 6, 9, 'k'),
    [5, 2, 'k'],
    [6, 2, 'k'],
    [5, 13, 'k'],
    [6, 13, 'k'],
  ],
  rudolf: [
    [8, 7, 'j'],
    [8, 8, 'j'],
    [9, 7, 'j'],
    [9, 8, 'j'],
    [8, 6, 'j'],
    [8, 9, 'j'],
  ],
  grumpy: [
    [4, 3, 'K'],
    [5, 4, 'K'],
    [4, 12, 'K'],
    [5, 11, 'K'],
  ],
};

const abakuSprite = (
  looks: Looks,
  gear: Partial<Record<string, Rarity | null>>,
  ang: number,
  evil = false,
) => {
  const [dx, dy] = facing(ang);
  const { color, accessory, hat, face, trim } = looks;
  const key = `abaku:${color}:${accessory}:${hat}:${face}:${trim}:${gear.head}:${gear.chest}:${dx}:${dy}:${evil}`;
  const cached = abakuCache.get(key);
  if (cached) return cached;
  const pixels: [number, number, string][] = [
    [6 + dy, 4 + dx, 'K'],
    [6 + dy, 11 + dx, 'K'],
  ];
  if (evil) {
    pixels.push([4, 3, 'K'], [5, 4, 'K'], [4, 12, 'K'], [5, 11, 'K']);
  }
  pixels.push(...(FACE_PIXELS[face] ?? []), ...(NECK_PIXELS[accessory] ?? []));
  if (gear.head) {
    for (let c = 4; c <= 11; c++) pixels.push([1, c, 'h'], [2, c, 'h']);
    pixels.push([0, 7, 'w'], [0, 8, 'w']);
  } else {
    pixels.push(...(HAT_PIXELS[hat] ?? []));
  }
  if (gear.chest) {
    for (let r = 12; r <= 13; r++) {
      for (let c = 3; c <= 12; c++) pixels.push([r, c, 'c']);
    }
  }
  const rows = setPixels(ABAKU_ROWS, pixels);
  const palette = evil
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
  const sprite = paint(key, rows, {
    ...palette,
    t: trim,
    u: shade(trim, -0.3),
    a: '#8d5524',
    g: '#f2c94c',
    y: '#fff59d',
    j: '#e53935',
    n: '#d32f2f',
    k: '#263238',
    h: gear.head ? RARITY_COLORS[gear.head] : '',
    w: '#ffffff',
    c: gear.chest ? RARITY_COLORS[gear.chest] : '',
  });
  abakuCache.set(key, sprite);
  return sprite;
};

export const previewSprite = (
  looks: Looks,
  gear: Partial<Record<string, Rarity | null>> = {},
) => abakuSprite(looks, gear, Math.PI / 2);

const lookOf = (p: PlayerView): Looks => ({
  color: p.color,
  accessory: p.acc,
  hat: p.hat ?? DEFAULT_LOOKS.hat,
  face: p.face ?? DEFAULT_LOOKS.face,
  trim: p.trim ?? DEFAULT_LOOKS.trim,
});

const MOB_ART: Record<MobKind, Art> = {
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
      '................',
      '................',
      '..........w..w..',
      '.........wwwww..',
      '.........wKwwww.',
      'l.......lwwwwwwk',
      'll...lwwwwwwlll.',
      '.llwwwwwwwwwl...',
      '..lwwwwwwwwww...',
      '...wwwwwwwwwl...',
      '...lwwlllwwll...',
      '...lw.l..lw.l...',
      '...lw.l..lw.l...',
      '...dd.d..dd.d...',
      '................',
      '................',
    ],
    palette: {
      w: '#dfe9f2',
      l: '#9fb6c9',
      d: '#5d738a',
      K: '#2c7be5',
      k: '#2b3440',
    },
  },
  julegolem: {
    rows: [
      '................',
      '.....wwwwww.....',
      '....SLLLLLLS....',
      '....SLyLLyLS....',
      '....SSSSSSSS....',
      '..SSDSSSSSSDSS..',
      '.SLLSrSSgSSySLS.',
      '.SLDSSSSSSSSDLS.',
      '.SS.SbSSrSSS.SS.',
      '.DD.SSSSSSSS.DD.',
      '.DD.DSSSSSSD.DD.',
      '....SSS..SSS....',
      '....SSS..SSS....',
      '...DDDD..DDDD...',
      '................',
      '................',
    ],
    palette: {
      w: '#ffffff',
      S: '#8d9aa6',
      L: '#b7c3cd',
      D: '#5b6672',
      y: '#ffe066',
      r: '#ff4d6d',
      g: '#7bc96f',
      b: '#4fa3ff',
    },
  },
  mekadrone: {
    rows: [
      '................',
      '.PPPP......PPPP.',
      '...M........M...',
      '...MMMMMMMMMM...',
      '....MLLLLLLM....',
      '...MLLDDDDLLM...',
      '...MLDRRRRDLM...',
      '...MLDRWRRDLM...',
      '...MLDRRRRDLM...',
      '...MLLDDDDLLM...',
      '....MLLLLLLM....',
      '.....MMMMMM.....',
      '......M..M......',
      '.....M....M.....',
      '................',
      '................',
    ],
    palette: {
      P: '#c7d5e0',
      M: '#4b5966',
      L: '#8796a3',
      D: '#2f3943',
      R: '#ff4d4d',
      W: '#ffffff',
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
    },
  },
  trollunge: {
    rows: [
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
    },
  },
  lysvette: {
    rows: [
      '.....pppppp.....',
      '....pllllllp....',
      '...plllllllllp..',
      '...pllkllkllp...',
      '...pllkllkllp...',
      '...pllllllllp...',
      '..pllllkkllllp..',
      '..pllllllllllp..',
      '.gpllllllllllpg.',
      '.g.pllllllllp.g.',
      '...pllllllllp...',
      '...plllllllllp..',
      '..pllpllpllpllp.',
      '..pl.pl..pl..pl.',
      '...p..p...p...p.',
      '................',
    ],
    palette: {
      p: '#8e7bff',
      l: '#e6f3ff',
      k: '#2a2350',
      g: '#5fe0a0',
    },
  },
  villvarg: {
    rows: [
      '................',
      '................',
      '..........w..w..',
      '.........wwwww..',
      '.........wKwwww.',
      'l.......lwwwwwwk',
      'll...lwwwwwwlll.',
      '.llwwwwwwwwwl...',
      '..lwwwwwwwwww...',
      '...wwwwwwwwwl...',
      '...lwwlllwwll...',
      '...lw.l..lw.l...',
      '...lw.l..lw.l...',
      '...dd.d..dd.d...',
      '................',
      '................',
    ],
    palette: {
      w: '#8a8a8a',
      l: '#5c5c5c',
      d: '#2e2e2e',
      K: '#ff5252',
      k: '#141414',
    },
  },
  steinjotul: {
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
      g: '#8d8d8d',
      d: '#555555',
      w: '#ffffff',
      N: '#c7c7c7',
      t: '#f6f0d0',
      b: '#4e4e4e',
    },
  },
};

const SIDE_VIEW = new Set<string>([
  'frostvarg',
  'frostbjorn',
  'villvarg',
  'urelgen',
]);
const HOVERING = new Set<string>(['mekadrone', 'nordlys', 'lysvette']);

const STAG: Art = {
  rows: [
    'g.g..........v.v',
    '.gg.g......v.vv.',
    '..ggg......vvv..',
    '...gbb....bbv...',
    '.....bhhhhb.....',
    '....hhHHHHhh....',
    '...EhkHHHHkhE...',
    '....hHHHHHHh....',
    '.....hHHHHh.....',
    '.....hhnnhh.....',
    '....hwwwwwwh....',
    '...hhwwwwwwhh...',
    '...hhhhhhhhhh...',
    '...hh.hhhh.hh...',
    '...dd..dd..dd...',
    '...dd......dd...',
  ],
  palette: {
    g: '#5fe0a0',
    b: '#4fa3ff',
    v: '#b77bff',
    h: '#b9a8e0',
    H: '#efe8ff',
    k: '#1d1838',
    E: '#9784cf',
    n: '#2a2350',
    w: '#ffffff',
    d: '#5f4f94',
  },
};

const TROLL_KING: Art = {
  rows: [
    '....c..cc..c....',
    '....cCcccCcc....',
    '...GLLGGGGGGG...',
    '..GGWWGGGGWWGG..',
    '..GGWKGGGGKWGG..',
    '..gGGGGggGGGGg..',
    '..gGtGGggGGtGg..',
    '...gGGGGGGGGg...',
    '.GGGffFFFFffGGG.',
    'GGg.fFFFFFFf.gGG',
    'GG..fFFrrFFf..bB',
    'gg..ffffffff.bBb',
    '...GGGGGGGG..bBb',
    '...GGG..GGG..bBb',
    '..gGGG..GGGg..b.',
    '..ggg....ggg....',
  ],
  palette: {
    c: '#f2c94c',
    C: '#fff0a8',
    G: '#6f9a4e',
    L: '#8fbc65',
    g: '#3d5a2a',
    W: '#ffffff',
    K: '#111111',
    t: '#f6f0d0',
    f: '#7a5430',
    F: '#a97a48',
    r: '#d1201b',
    b: '#6b4226',
    B: '#8d5a34',
  },
};

const DRAGON_ROWS = [
  '................',
  '.....A....A.....',
  '.....AB..BA.....',
  '......BBBB......',
  '.....BEBBEB.....',
  '......BLLB......',
  'W.....DBBD.....W',
  'WW...BBBBBB...WW',
  'WSW.BBLLLLBB.WSW',
  'WSSWBBLLLLBBWSSW',
  '.WSSBBLLLLBBSSW.',
  '..WWDBBLLBBDWW..',
  '....DBBBBBBD....',
  '....BB.BB.BB....',
  '...DD..BB..DD...',
  '........BA......',
];

const dragonPalette = (body: string, wing: string, accent: string) => ({
  B: body,
  D: shade(body, -0.35),
  L: shade(body, 0.25),
  W: wing,
  S: shade(wing, -0.25),
  A: accent,
  E: '#ffe066',
});

const dragonSprite = (kind: DragonKind) => {
  const art = DRAGONS[kind];
  return paint(
    `dragon:${kind}`,
    DRAGON_ROWS,
    dragonPalette(art.body, art.wing, art.accent),
  );
};

const VINTERDRAGEN_ROWS = [
  '.r.r..t..t..u.u.',
  '.RRR..TTTT..UUU.',
  '.RER..TETE..UEU.',
  '..R....TT....U..',
  'W.RR...TT...UU.W',
  'WW.RR.BBBB.UU.WW',
  'WSW.RBBBBBBU.WSW',
  'WSSWBBLLLLBBWSSW',
  'WSSWBBLLLLBBWSSW',
  '.WSSBBLLLLBBSSW.',
  '..WWDBBLLBBDWW..',
  '....DBBBBBBD....',
  '....BB.BB.BB....',
  '...DD..BB..DD...',
  '........BB......',
  '.........BA.....',
];

export const vinterdragenSprite = () =>
  paint('dragon:merged', VINTERDRAGEN_ROWS, {
    ...dragonPalette(
      DRAGONS.frost.body,
      DRAGONS.frost.wing,
      DRAGONS.frost.accent,
    ),
    R: DRAGONS.ember.wing,
    r: DRAGONS.ember.accent,
    T: DRAGONS.storm.wing,
    t: DRAGONS.storm.accent,
    U: DRAGONS.aurora.wing,
    u: DRAGONS.aurora.accent,
  });

const BAM_ART: Record<string, Art> = {
  gullrein: {
    rows: STAG.rows,
    palette: {
      g: '#ffd54f',
      b: '#ffb300',
      v: '#fff3c4',
      h: '#c8961c',
      H: '#fff8e1',
      k: '#3e2a10',
      E: '#e0a72e',
      n: '#5d4112',
      w: '#ffffff',
      d: '#a87412',
    },
  },
  urelgen: {
    rows: [
      '.........a.a.a..',
      '.........aaaaa..',
      '..........aaa...',
      '..........bbbk..',
      '.........bbbbbb.',
      '..bbbbbbbbbbbbd.',
      '.bbbbbbbbbbbbb..',
      'bbbbbbbbbbbbb...',
      'bbbbbbbbbbbbb...',
      '.bbbbbbbbbbbb...',
      '.bdd.b...bdd.b..',
      '.bd..b...bd..b..',
      '.bd..b...bd..b..',
      '.hh..h...hh..h..',
      '................',
      '................',
    ],
    palette: {
      a: '#e8dcc0',
      b: '#6d4c41',
      d: '#4e342e',
      k: '#111111',
      h: '#2b1d16',
    },
  },
  frostbjorn: {
    rows: [
      '................',
      '................',
      '................',
      '..........w..w..',
      '.........wwwwww.',
      '..wwwwwwwwwKwwww',
      '.wwwwwwwrrwwwwwk',
      'lwwwwwwwrrwwwll.',
      'lwwwwwwwwwwwwl..',
      'lwwwwwwwwwwwwl..',
      '.lwwwllllwwwl...',
      '.lww.l..lww.l...',
      '.lww.l..lww.l...',
      '.lll.l..lll.l...',
      '................',
      '................',
    ],
    palette: {
      w: '#eef7ff',
      l: '#b9d4e8',
      K: '#111111',
      k: '#222222',
      r: '#d1201b',
    },
  },
  pepperkakekonge: {
    rows: [
      '.....y.yy.y.....',
      '.....yyyyyy.....',
      '.....bbbbbb.....',
      '....bbKbbKbb....',
      '....bbbbbbbb....',
      '....bbwwwwbb....',
      '.....bbbbbb.....',
      '.bbbbbbbbbbbbbb.',
      '.bwbbbbrbbbbbwb.',
      '..rbbbbbbbbbbr..',
      '..rrbbbrbbbbrr..',
      '..rrdbbbbbbdrr..',
      '..r.bbb..bbb.r..',
      '...bbb....bbb...',
      '..bwb......bwb..',
      '..bbb......bbb..',
    ],
    palette: {
      y: '#f2c94c',
      b: '#c47a3d',
      d: '#8a4f22',
      K: '#2a1a10',
      w: '#fff3e0',
      r: '#b71c1c',
    },
  },
  isdrage: {
    rows: DRAGON_ROWS,
    palette: dragonPalette('#bfeaff', '#7ad7ff', '#2c7be5'),
  },
  nordlysjotnen: {
    rows: [
      '.....JJJJJJ.....',
      '....JLLLLLLJ....',
      '....JgJLLJgJ....',
      '....JJJJJJJJ....',
      '.....jjjjjj.....',
      '..JJJJjjjjJJJJ..',
      '.JLLJJJaaJJJLLJ.',
      '.JJ.JJabbaJJ.JJ.',
      '.JJ.JJJaaJJJ.JJ.',
      '.jj.JJJJJJJJ.jj.',
      '.jj.JjJJJJjJ.jj.',
      '....JJJ..JJJ....',
      '....JJJ..JJJ....',
      '....JJJ..JJJ....',
      '...jjjj..jjjj...',
      '................',
    ],
    palette: {
      J: '#5d4d78',
      L: '#8e7aa8',
      j: '#3b2f52',
      g: '#9cffcb',
      a: '#9cffcb',
      b: '#ffffff',
    },
  },
};

const SEAL_ROWS = [
  '................',
  '.......cc.......',
  '......cCCc......',
  '.....cCwCCc.....',
  '....cCwCCCCc....',
  '...cCCCCCCCCc...',
  '...dCCCCCCCCd...',
  '....dCCCCCCd....',
  '.....dCCCCd.....',
  '......dCCd......',
  '.......dd.......',
  '................',
  '................',
  '....aa....aa....',
  '..aa........aa..',
  '....aaaaaaaa....',
];

const sealSprite = (kind: DragonKind) => {
  const art = DRAGONS[kind];
  return paint(`seal:${kind}`, SEAL_ROWS, {
    C: art.wing,
    c: art.accent,
    d: shade(art.wing, -0.35),
    w: '#ffffff',
    a: art.accent,
  });
};

const TURRET: Art = {
  rows: [
    '................',
    '.......oo.......',
    '.......MM.......',
    '.......MM.......',
    '......MMMM......',
    '....MLLLLLLM....',
    '...MLLRRRRLLM...',
    '...MLRRWRRRLM...',
    '...MLLRRRRLLM...',
    '....MLLLLLLM....',
    '...MMMMMMMMMM...',
    '..MDDDDDDDDDDM..',
    '..MDDDDDDDDDDM..',
    '...MMMMMMMMMM...',
    '................',
    '................',
  ],
  palette: {
    o: '#ffb74d',
    M: '#2f3943',
    L: '#9fb3c4',
    R: '#ff7043',
    W: '#fff3b0',
    D: '#4b5966',
  },
};

const CORE: Art = {
  rows: [
    '................',
    '................',
    '.....MMMMMM.....',
    '....MOOOOOOM....',
    '...MOooooooOM...',
    '..MOooyyyyooOM..',
    '..MOoyywwyyoOM..',
    '..MOoyywwyyoOM..',
    '..MOooyyyyooOM..',
    '...MOooooooOM...',
    '....MOOOOOOM....',
    '.....MMMMMM.....',
    '......M..M......',
    '.....MM..MM.....',
    '................',
    '................',
  ],
  palette: {
    M: '#2f3943',
    O: '#ff7043',
    o: '#ffb74d',
    y: '#fff176',
    w: '#ffffff',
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

const EAGLE: Art = {
  rows: [
    '................',
    '.......ww.......',
    '......wwwy......',
    '......wkwy......',
    'FF...kbbbbk...II',
    'fFf.kbbbbbbk.iIi',
    'ffffkbbbbbbkiiii',
    '.fFfkbbbbbbkiIi.',
    '..ffkbbbbbbkii..',
    '...fkbbbbbbki...',
    '....kbbbbbbk....',
    '.....kbbbbk.....',
    '......kbbk......',
    '.....yk..ky.....',
    '.....y....y.....',
    '................',
  ],
  palette: {
    k: '#141018',
    w: '#f4f7fb',
    y: '#f2c94c',
    b: '#4a3a2a',
    f: '#ff7043',
    F: '#ffd54f',
    i: '#7fd8ff',
    I: '#e0f7ff',
  },
};

export const raidBossSprite = (kind: RaidKind): HTMLCanvasElement => {
  if (kind === 'redet') return paint('eagle', EAGLE.rows, EAGLE.palette);
  if (kind === 'mecha') return mechaSprite('#ff4d4d');
  if (isDragonRaid(kind)) return vinterdragenSprite();
  if (kind === 'troll')
    return paint('trollking', TROLL_KING.rows, TROLL_KING.palette);
  if (kind === 'hjort') return paint('stag', STAG.rows, STAG.palette);
  if (kind === 'bakeri')
    return paint(
      'bakeri:0',
      MOB_ART.pepperkake.rows,
      MOB_ART.pepperkake.palette,
    );
  return abakuSprite(
    { ...DEFAULT_LOOKS, accessory: 'none' },
    {},
    Math.PI / 2,
    true,
  );
};

const WEAPON_ROWS: Record<Cls, string[]> = {
  damage: ['..g.........', 'hhgLLLLLLLL.', 'hhgBBBBBBBBl', '..g.........'],
  healer: [
    '............ooo.',
    '...........oOwOo',
    'sssssssssssoOOOo',
    '...........oOOOo',
    '............ooo.',
  ],
  tank: ['.o.', 'oOo', 'oOo', 'oOo', 'oro', 'oOo', 'oOo', 'oOo', '.o.'],
};

export const weaponSprite = (cls: Cls, rarity: Rarity | null) => {
  const tint = rarity ? RARITY_COLORS[rarity] : '#cfd8dc';
  return paint(`weapon:${cls}:${rarity}`, WEAPON_ROWS[cls], {
    h: '#5c3a1a',
    s: '#8d5524',
    g: '#f2c94c',
    L: shade(tint, 0.35),
    B: tint,
    l: '#ffffff',
    o: shade(tint, -0.35),
    O: tint,
    w: '#ffffff',
    r: '#d1201b',
  });
};

const SNOWBALL = ['.ww.', 'wwwl', 'wwll', '.ll.'];

const THRALL: Art = {
  rows: [
    '................',
    '......wwww......',
    '.....wwwwww.....',
    '....wwKwwKww....',
    '....wwwwwwww....',
    '....wwwccwww....',
    '.....wwwwww.....',
    '...g.wwwwww.g...',
    '..gg.wwwwww.gg..',
    '...ggwwwwwwgg...',
    '.....wwwwww.....',
    '......wwww......',
    '.....w.ww.w.....',
    '......w..w......',
    '................',
    '................',
  ],
  palette: { w: '#e8fff4', K: '#2e7d5b', c: '#69f0ae', g: '#9cffcb' },
};

const shapeAt = (x: number, y: number) =>
  REGIONS.find((r) => insideShape(r, x, y)) ?? null;

const inRegion = (x: number, y: number) => shapeAt(x, y) !== null;

// Mountains and dark forest fill everything between the areas you can walk in
const VOID_DECOR = (() => {
  const random = mulberry(1224);
  const list: {
    x: number;
    y: number;
    s: number;
    peak: boolean;
    region: RegionId | null;
  }[] = [];
  for (let y = 0; y < OVERWORLD.h + 200; y += 190) {
    for (let x = 0; x < OVERWORLD.w + 200; x += 190) {
      const px = x + (random() - 0.5) * 150;
      const py = y + (random() - 0.5) * 150;
      const owner = shapeAt(px, py) ?? shapeAt(px, py + 60);
      list.push({
        x: px,
        y: py,
        s: 0.8 + random() * 0.9,
        peak: random() < 0.55,
        region: owner?.id ?? null,
      });
    }
  }
  return list.sort((a, b) => a.y - b.y);
})();

type Decor = { x: number; y: number; s: number; v: number };

const decorCache = new Map<string, Decor[]>();

const regionDecor = (region: (typeof REGIONS)[number], index: number) => {
  const cached = decorCache.get(region.id);
  if (cached) return cached;
  const random = mulberry(index * 31 + 7);
  const count = Math.round((region.w * region.h) / 22000);
  const list: Decor[] = [];
  for (let i = 0; i < count; i++) {
    const x = region.x + 40 + random() * (region.w - 80);
    const y = region.y + 40 + random() * (region.h - 80);
    if (!isWalkable(x, y) || nearRoad(region, { x, y }, 60)) continue;
    list.push({ x, y, s: 0.6 + random() * 0.7, v: random() });
  }
  list.sort((a, b) => a.y - b.y);
  decorCache.set(region.id, list);
  return list;
};

const EDGE_STEP = 64;

// Trees along the outer edges of an area, but not where it opens into the next one
const edgeTrees = (region: (typeof REGIONS)[number]) => {
  const c = { x: region.x + region.w / 2, y: region.y + region.h / 2 };
  let last = { x: -1e9, y: -1e9 };
  return regionOutline(region).flatMap((p) => {
    if (Math.hypot(p.x - last.x, p.y - last.y) < EDGE_STEP) return [];
    const d = Math.hypot(p.x - c.x, p.y - c.y) || 1;
    const out = {
      x: p.x + ((p.x - c.x) / d) * 26,
      y: p.y + ((p.y - c.y) / d) * 26 + 14,
    };
    if (inRegion(out.x, out.y + 30)) return [];
    last = p;
    return [out];
  });
};
const EDGE_TREES = new Map(REGIONS.map((r) => [r.id, edgeTrees(r)]));

type View = {
  ctx: CanvasRenderingContext2D;
  scale: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
};

const pineTiers = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tiers: { w: number; h: number; step: number },
  light: string,
  dark: string,
  snow: string,
) => {
  [0, 1, 2].forEach((i) => {
    const w = (tiers.w - i * tiers.w * 0.27) * s;
    const base = y - 4 * s - i * tiers.step * s;
    const tip = base - tiers.h * s;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x + w, base);
    ctx.lineTo(x, tip);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x - w * 0.1, base - 2 * s);
    ctx.lineTo(x, tip);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.42, tip + tiers.h * 0.58 * s);
    ctx.lineTo(x, tip);
    ctx.lineTo(x + w * 0.42, tip + tiers.h * 0.58 * s);
    ctx.lineTo(x + w * 0.2, tip + tiers.h * 0.48 * s);
    ctx.lineTo(x, tip + tiers.h * 0.62 * s);
    ctx.lineTo(x - w * 0.22, tip + tiers.h * 0.46 * s);
    ctx.closePath();
    ctx.fill();
  });
};

const drawTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = 'rgba(40, 60, 90, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 4 * s, y + 5 * s, 24 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x - 3 * s, y - 4 * s, 6 * s, 10 * s);
  ctx.fillStyle = '#3e2723';
  ctx.fillRect(x + 1 * s, y - 4 * s, 2 * s, 10 * s);
  pineTiers(
    ctx,
    x,
    y,
    s,
    { w: 26, h: 22, step: 12 },
    '#2e8b4e',
    '#1b5e34',
    'rgba(255, 255, 255, 0.9)',
  );
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(x - 2 * s, y - 51 * s, 4 * s, 4 * s);
};

const drawDarkPine = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 4 * s, y + 6 * s, 22 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(x - 3 * s, y - 2 * s, 6 * s, 9 * s);
  pineTiers(
    ctx,
    x,
    y + 2 * s,
    s,
    { w: 23, h: 22, step: 11 },
    '#1d3a30',
    '#0e1b17',
    'rgba(210, 235, 240, 0.35)',
  );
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
  ctx.fillStyle = 'rgba(30, 40, 60, 0.2)';
  ctx.fillRect(x + 10, y + 10, w + 4, h);
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = shade(wall, -0.18);
  for (let py = y + 12; py < y + h; py += 12) ctx.fillRect(x, py, w, 2);
  ctx.fillRect(x + w - 8, y, 8, h);
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(x - 4, y + h - 8, w + 8, 8);
  ctx.fillStyle = '#757575';
  for (let px = x; px < x + w; px += 18) ctx.fillRect(px, y + h - 8, 2, 8);

  ctx.fillStyle = shade(wall, -0.35);
  ctx.fillRect(x + w * 0.68, y - h * 0.75, w * 0.11, h * 0.45);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.66, y - h * 0.78, w * 0.15, 6);

  const peak = y - h * 0.8;
  ctx.fillStyle = shade(roof, -0.25);
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(x + w + 14, y + 4);
  ctx.lineTo(x + w / 2, peak);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x + w / 2, peak);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(roof, -0.4);
  ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) {
    const t = k / 4;
    ctx.beginPath();
    ctx.moveTo(x - 14 + (w / 2 + 14) * t, y - (y - peak) * t);
    ctx.lineTo(x + w + 14 - (w / 2 + 14) * t, y - (y - peak) * t);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, peak - 4);
  ctx.lineTo(x + w / 2 - w * 0.22, peak + h * 0.28);
  ctx.lineTo(x + w / 2 - w * 0.12, peak + h * 0.22);
  ctx.lineTo(x + w / 2, peak + h * 0.3);
  ctx.lineTo(x + w / 2 + w * 0.12, peak + h * 0.22);
  ctx.lineTo(x + w / 2 + w * 0.22, peak + h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 14, y - 2, w + 28, 5);
  ctx.fillStyle = '#cfe7f5';
  for (let px = x - 8; px < x + w + 8; px += 14)
    ctx.fillRect(px, y + 3, 3, 5 + ((px * 7) % 6));

  const door = { x: x + w * 0.42, y: y + h * 0.48, w: w * 0.16, h: h * 0.52 };
  ctx.fillStyle = '#2f1b0e';
  ctx.fillRect(door.x - 3, door.y - 3, door.w + 6, door.h + 3);
  ctx.fillStyle = '#5a3720';
  ctx.fillRect(door.x, door.y, door.w, door.h - 8);
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(door.x + door.w - 6, door.y + door.h * 0.5, 3, 3);
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.arc(door.x + door.w / 2, door.y + 10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(door.x + door.w / 2 - 2, door.y + 14, 4, 4);

  [0.12, 0.7].forEach((fx) => {
    const wx = x + w * fx;
    const wy = y + h * 0.2;
    const ww = w * 0.18;
    const wh = h * 0.24;
    ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    ctx.fillStyle = '#ffe082';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(wx, wy + wh / 2, ww, wh / 2);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    ctx.fillRect(wx, wy + wh / 2 - 1, ww, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx - 3, wy - 4, ww + 6, 3);
  });
};

type Floor = {
  tile: number;
  a: string;
  b: string;
  grout: string;
  style: 'diamond' | 'plates' | 'flag' | 'ice';
};

const tileNoise = (i: number, j: number) => {
  const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Tiles the arena floor inside radius r, only where the camera can see */
const drawFloor = (
  ctx: CanvasRenderingContext2D,
  view: View,
  r: number,
  floor: Floor,
) => {
  const t = floor.tile;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = floor.grout;
  ctx.fillRect(ARENA.x - r, ARENA.y - r, r * 2, r * 2);
  const x0 = Math.floor((view.cx - view.w / 2) / t) * t - t;
  const y0 = Math.floor((view.cy - view.h / 2) / t) * t - t;
  for (let y = y0; y < view.cy + view.h / 2 + t; y += t) {
    for (let x = x0; x < view.cx + view.w / 2 + t; x += t) {
      const i = Math.round(x / t);
      const j = Math.round(y / t);
      const n = tileNoise(i, j);
      if (floor.style === 'diamond') {
        ctx.fillStyle = (i + j) % 2 ? floor.a : floor.b;
        ctx.beginPath();
        ctx.moveTo(x + t / 2, y + 3);
        ctx.lineTo(x + t - 3, y + t / 2);
        ctx.lineTo(x + t / 2, y + t - 3);
        ctx.lineTo(x + 3, y + t / 2);
        ctx.closePath();
        ctx.fill();
        if (n > 0.8) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.fillRect(x + t / 2 - PX, y + t / 2 - PX * 3, PX * 2, PX * 2);
        }
      } else if (floor.style === 'plates') {
        ctx.fillStyle = n < 0.5 ? floor.a : floor.b;
        ctx.fillRect(x + 3, y + 3, t - 6, t - 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(x + 3, y + 3, t - 6, PX);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(x + 3, y + t - 3 - PX, t - 6, PX);
        ctx.fillStyle = floor.grout;
        [
          [8, 8],
          [t - 8, 8],
          [8, t - 8],
          [t - 8, t - 8],
        ].forEach(([rx, ry]) =>
          ctx.fillRect(x + rx - PX / 2, y + ry - PX / 2, PX, PX),
        );
      } else if (floor.style === 'flag') {
        const shift = j % 2 ? t / 2 : 0;
        ctx.fillStyle =
          n < 0.33 ? floor.a : n < 0.66 ? floor.b : shade(floor.a, -0.1);
        ctx.fillRect(x + shift + 3, y + 3, t - 6, t - 6);
        if (n > 0.82) {
          ctx.fillStyle = 'rgba(120, 180, 80, 0.35)';
          ctx.beginPath();
          ctx.ellipse(
            x + shift + t * 0.4,
            y + t * 0.6,
            t * 0.3,
            t * 0.15,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      } else {
        ctx.fillStyle = n < 0.5 ? floor.a : floor.b;
        ctx.fillRect(x, y, t, t);
        if (n > 0.55) {
          ctx.strokeStyle = floor.grout;
          ctx.lineWidth = PX;
          ctx.beginPath();
          ctx.moveTo(x + t * n, y);
          ctx.lineTo(x + t * 0.5, y + t * 0.45);
          ctx.lineTo(x + t * (1 - n), y + t);
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();
};

type PillarKind = 'ice' | 'metal' | 'stalagmite' | 'crystal';

const drawPillars = (
  ctx: CanvasRenderingContext2D,
  r: number,
  count: number,
  kind: PillarKind,
  now: number,
  banner?: string,
) => {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / count;
    const x = ARENA.x + Math.cos(a) * r;
    const y = ARENA.y + Math.sin(a) * r;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 18, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'ice' || kind === 'metal') {
      const body = kind === 'ice' ? '#a8d8f0' : '#56616d';
      ctx.fillStyle = shade(body, -0.25);
      ctx.fillRect(x - 22, y - 70, 44, 88);
      ctx.fillStyle = body;
      ctx.fillRect(x - 16, y - 76, 32, 90);
      ctx.fillStyle = kind === 'ice' ? '#ffffff' : '#9fb3c4';
      ctx.fillRect(x - 24, y - 84, 48, 12);
      ctx.fillRect(x - 10, y - 70, PX * 2, 70);
      if (banner && i % 2 === 0) {
        ctx.fillStyle = banner;
        ctx.fillRect(x - 12, y - 64, 24, 46);
        ctx.beginPath();
        ctx.moveTo(x - 12, y - 18);
        ctx.lineTo(x, y - 8 + Math.sin(now * 2 + i) * 2);
        ctx.lineTo(x + 12, y - 18);
        ctx.fill();
        ctx.fillStyle = '#f2c94c';
        ctx.fillRect(x - PX, y - 52, PX * 2, PX * 2);
      }
      if (kind === 'metal') {
        const on = Math.sin(now * 3 + i) > 0;
        ctx.fillStyle = on ? '#ffb74d' : '#6b4a2b';
        ctx.fillRect(x - PX, y - 40, PX * 2, PX * 2);
      }
    } else if (kind === 'stalagmite') {
      ctx.fillStyle = '#2a3624';
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 14);
      ctx.lineTo(x - 6, y - 90 - (i % 3) * 20);
      ctx.lineTo(x + 30, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d5131';
      ctx.beginPath();
      ctx.moveTo(x - 20, y + 10);
      ctx.lineTo(x - 6, y - 90 - (i % 3) * 20);
      ctx.lineTo(x - 2, y + 10);
      ctx.closePath();
      ctx.fill();
    } else {
      const glow = 0.4 + Math.sin(now * 2 + i) * 0.15;
      ctx.fillStyle = `rgba(127, 216, 255, ${glow})`;
      ctx.beginPath();
      ctx.arc(x, y - 30, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8f8ff';
      ctx.beginPath();
      ctx.moveTo(x, y - 90);
      ctx.lineTo(x + 16, y - 20);
      ctx.lineTo(x, y + 10);
      ctx.lineTo(x - 16, y - 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8fd4ff';
      ctx.beginPath();
      ctx.moveTo(x, y - 90);
      ctx.lineTo(x + 16, y - 20);
      ctx.lineTo(x, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }
};

const drawRim = (
  ctx: CanvasRenderingContext2D,
  r: number,
  color: string,
  width: number,
) => {
  ctx.strokeStyle = shade(color, -0.3);
  ctx.lineWidth = width + 8;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, r + width / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = shade(color, 0.3);
  ctx.lineWidth = PX;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, r + 2, 0, Math.PI * 2);
  ctx.stroke();
};

const CROWD = (() => {
  const random = mulberry(77);
  const colors = [
    '#d1201b',
    '#1e6fd9',
    '#3c9a3c',
    '#f2c94c',
    '#8e44ad',
    '#e67e22',
    '#16a085',
    '#e91e8c',
  ];
  return Array.from({ length: 64 }, (_, i) => {
    const row = i % 2;
    const a = (i / 64) * Math.PI * 2 + random() * 0.05;
    return {
      a,
      r: DUEL_ARENA_R + 95 + row * 55 + random() * 12,
      color: colors[Math.floor(random() * colors.length)],
      phase: random() * 6,
    };
  }).sort((p, q) => Math.sin(p.a) * p.r - Math.sin(q.a) * q.r);
})();

const drawDuelArena = (
  ctx: CanvasRenderingContext2D,
  now: number,
  view: View,
  mode: DuelMode,
) => {
  const r = ARENA_RADIUS[mode];
  const team = mode === '1v1' ? 1 : Number(mode[0]);
  ctx.fillStyle = '#1a2230';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.fillStyle = '#2b3445';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, r + 190, 0, Math.PI * 2);
  ctx.fill();
  [r + 85, r + 140].forEach((ring) => {
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7a5434';
    ctx.lineWidth = PX * 2;
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ring - 12, 0, Math.PI * 2);
    ctx.stroke();
  });
  CROWD.forEach(({ a, r: seat, color, phase }) => {
    const cr = seat - DUEL_ARENA_R + r;
    const x = ARENA.x + Math.cos(a) * cr;
    const hop = Math.max(0, Math.sin(now * 5 + phase)) * 6;
    const y = ARENA.y + Math.sin(a) * cr - hop;
    ctx.drawImage(
      abakuSprite({ ...DEFAULT_LOOKS, color }, {}, a + Math.PI),
      x - 18,
      y - 30,
      36,
      36,
    );
  });
  drawFloor(ctx, view, r, {
    tile: 44,
    a: '#d8c59c',
    b: '#ccb68a',
    grout: '#ad9468',
    style: 'ice',
  });
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = PX * 2;
  ctx.setLineDash([PX * 4, PX * 3]);
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  [
    [-1, '#d1201b'],
    [1, '#1e6fd9'],
  ].forEach(([side, color]) => {
    const x = ARENA.x + (side as number) * (team > 1 ? r - 110 : 220);
    ctx.fillStyle = color as string;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(x, ARENA.y + 14, 34, 14 + (team - 1) * 35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.save();
  ctx.translate(ARENA.x, ARENA.y);
  [-1, 1].forEach((dir) => {
    ctx.save();
    ctx.rotate(dir * 0.7);
    ctx.fillStyle = 'rgba(90, 60, 30, 0.55)';
    ctx.fillRect(-PX * 2, -60, PX * 4, 100);
    ctx.fillRect(-PX * 6, 20, PX * 12, PX * 2);
    ctx.restore();
  });
  ctx.restore();
  drawRim(ctx, r, '#8b5a2b', 14);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
    const x = ARENA.x + Math.cos(a) * (r + 14);
    const y = ARENA.y + Math.sin(a) * (r + 14);
    ctx.fillStyle = '#4a3020';
    ctx.fillRect(x - PX * 2, y - 46, PX * 4, 50);
    const flicker = 0.7 + Math.sin(now * 11 + i * 2.3) * 0.2;
    const glow = ctx.createRadialGradient(x, y - 52, 0, x, y - 52, 60);
    glow.addColorStop(0, `rgba(255, 180, 80, ${0.35 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, y - 112, 120, 120);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(x - PX * 2, y - 58 - flicker * 4, PX * 4, PX * 4);
    ctx.fillStyle = '#fff2a8';
    ctx.fillRect(x - PX, y - 54 - flicker * 2, PX * 2, PX * 2);
  }
  [
    [Math.PI, '#d1201b'],
    [0, '#1e6fd9'],
  ].forEach(([a, color]) => {
    const x = ARENA.x + Math.cos(a as number) * (r + 60);
    const y = ARENA.y + Math.sin(a as number) * (r + 60);
    ctx.fillStyle = '#4a3020';
    ctx.fillRect(x - PX, y - 110, PX * 2, 120);
    ctx.fillStyle = color as string;
    ctx.fillRect(x - 22, y - 106, 44, 56);
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 50);
    ctx.lineTo(x, y - 38 + Math.sin(now * 2 + (a as number)) * 3);
    ctx.lineTo(x + 22, y - 50);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(x - PX * 2, y - 86, PX * 4, PX * 4);
  });
};

const drawIceCastle = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const arenaR = game.raid?.arenaR ?? ARENA.r;
  ctx.fillStyle = '#0a1324';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect((i * 337) % ARENA.w, (i * 211) % ARENA.h, PX, PX);
  }
  ctx.fillStyle = '#123a5c';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(207, 231, 245, 0.55)';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + now * 0.04;
    const fr = arenaR + 40 + ((i * 37) % 120);
    if (fr < ARENA.r) {
      ctx.beginPath();
      ctx.ellipse(
        ARENA.x + Math.cos(a) * fr,
        ARENA.y + Math.sin(a) * fr,
        22 + (i % 3) * 8,
        10,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  drawFloor(ctx, view, arenaR, {
    tile: 88,
    a: '#d8eef9',
    b: '#c4e1f2',
    grout: '#9fc7e0',
    style: 'diamond',
  });
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = PX * 2;
  const arm = Math.min(220, arenaR * 0.5);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const ex = ARENA.x + Math.cos(a) * arm;
    const ey = ARENA.y + Math.sin(a) * arm;
    ctx.beginPath();
    ctx.moveTo(ARENA.x, ARENA.y);
    ctx.lineTo(ex, ey);
    [0.45, 0.72].forEach((t) => {
      const bx = ARENA.x + Math.cos(a) * arm * t;
      const by = ARENA.y + Math.sin(a) * arm * t;
      [-0.6, 0.6].forEach((da) => {
        ctx.moveTo(bx, by);
        ctx.lineTo(
          bx + Math.cos(a + da) * arm * 0.22,
          by + Math.sin(a + da) * arm * 0.22,
        );
      });
    });
    ctx.stroke();
  }
  drawRim(ctx, arenaR, '#e8f6fd', 10);
  drawRim(ctx, ARENA.r + 26, '#6d8fb0', 26);
  const tx = ARENA.x;
  const ty = ARENA.y - ARENA.r - 20;
  ctx.fillStyle = '#3a0f4f';
  ctx.fillRect(tx - 60, ty - 110, 120, 130);
  ctx.fillStyle = '#5b1f73';
  ctx.fillRect(tx - 44, ty - 90, 88, 80);
  ctx.fillStyle = '#a8d8f0';
  for (let k = -2; k <= 2; k++) {
    ctx.fillRect(tx + k * 24 - 6, ty - 140 + Math.abs(k) * 12, 12, 34);
  }
  drawPillars(ctx, ARENA.r + 30, 14, 'ice', now, '#5b1f73');
};

const drawMechaArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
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
  drawFloor(ctx, view, ARENA.r, {
    tile: 80,
    a: '#3a434d',
    b: '#333b44',
    grout: '#1f252c',
    style: 'plates',
  });
  ctx.save();
  ctx.lineWidth = 22;
  ctx.setLineDash([22, 22]);
  ctx.strokeStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineDashOffset = 22;
  ctx.strokeStyle = '#1f252c';
  ctx.stroke();
  ctx.restore();
  drawRim(ctx, ARENA.r + 20, '#4b5966', 24);
  drawPillars(ctx, ARENA.r + 24, 12, 'metal', now);
  ctx.strokeStyle = '#ffb74d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r, 0, Math.PI * 2);
  ctx.stroke();
  drawMechaProps(ctx, game, now);
};

/** Belts, vents and pillars that matter for play, in both Mecha rooms */
const drawMechaProps = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  MECHA_BELTS.forEach((belt) => {
    ctx.fillStyle = '#2a3038';
    ctx.fillRect(belt.x, belt.y, belt.w, belt.h);
    ctx.strokeStyle = '#ffb74d';
    ctx.lineWidth = 3;
    ctx.strokeRect(belt.x, belt.y, belt.w, belt.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(belt.x, belt.y, belt.w, belt.h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 183, 77, 0.55)';
    ctx.lineWidth = 6;
    const dir = Math.sign(belt.dx);
    const shift = (now * Math.abs(belt.dx) * 0.5) % 40;
    for (let x = -40; x < belt.w + 40; x += 40) {
      const cx = belt.x + x + dir * shift;
      ctx.beginPath();
      ctx.moveTo(cx - dir * 10, belt.y + 14);
      ctx.lineTo(cx + dir * 10, belt.y + belt.h / 2);
      ctx.lineTo(cx - dir * 10, belt.y + belt.h - 14);
      ctx.stroke();
    }
    ctx.restore();
  });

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
    glow.addColorStop(0, 'rgba(255, 196, 0, 0.38)');
    glow.addColorStop(0.7, 'rgba(210, 150, 0, 0.22)');
    glow.addColorStop(1, 'rgba(210, 150, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 196, 0, 0.45)';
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
  view: View,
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
  drawFloor(ctx, view, ARENA.r, {
    tile: 96,
    a: '#22465f',
    b: '#1f4058',
    grout: '#3f7fa8',
    style: 'ice',
  });
  ctx.save();
  ctx.strokeStyle = `rgba(255, 224, 102, ${0.35 + Math.sin(now * 1.5) * 0.1})`;
  ctx.lineWidth = PX * 2;
  [230, 300].forEach((rr) => {
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, rr, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + now * 0.05;
    const rx = ARENA.x + Math.cos(a) * 265;
    const ry = ARENA.y + Math.sin(a) * 265;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  ctx.restore();
  drawRim(ctx, ARENA.r, '#7fb3d0', 16);
  drawPillars(ctx, ARENA.r + 30, 10, 'crystal', now);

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
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(now * 8);
    ctx.fillStyle = '#b4f0ff';
    disc(ctx, ARENA.x, ARENA.y, ARENA.r + 30);
    ctx.fill();
    ctx.restore();
    text(
      ctx,
      `Vinterånde ${(f.breathUntil - now).toFixed(1)}`,
      ARENA.x,
      ARENA.y - ARENA.r + 40,
      '#e0f7ff',
      24,
    );
  }
};

const OVEN: Art = {
  rows: [
    '....cc....cc....',
    '....cc....cc....',
    '.bbbbbbbbbbbbbb.',
    '.bkkkkkkkkkkkkb.',
    '.bkooooooooookb.',
    '.bkoyyyooyyyokb.',
    '.bkoyrrrrrryokb.',
    '.bkorrrrrrrrokb.',
    '.bkooooooooookb.',
    '.bkkkkkkkkkkkkb.',
    '.bbbbbbbbbbbbbb.',
    '.bggbbggbbggbbb.',
    '.bbbbbbbbbbbbbb.',
    '.bb..........bb.',
    '.bb..........bb.',
    '................',
  ],
  palette: {
    b: '#6b4a3a',
    k: '#2b1d16',
    o: '#3a2a22',
    y: '#ffd54f',
    r: '#ff7043',
    c: '#4b4f45',
    g: '#c9b26a',
  },
};

const drawBakeriArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const stage = game.raid?.bakeri?.stage ?? 0;
  const room = BAKERI_ROOMS[stage];
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  drawFloor(ctx, view, ARENA.r + 28, room.floor);
  ctx.save();
  if (stage === 0) {
    arenaSpots(14, 21).forEach(({ x, y, i }) =>
      glow(ctx, x, y, 60 + (i % 3) * 20, '#ffffff', 0.25),
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = ARENA.x + Math.cos(a) * (ARENA.r - 10);
      const y = ARENA.y + Math.sin(a) * (ARENA.r - 10);
      if (i % 2) {
        ctx.fillStyle = '#8d6e63';
        ctx.fillRect(x - 40, y - 16, 80, 32);
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(x - 30, y - 10, 60, 8);
      } else {
        ctx.fillStyle = '#d7c4a3';
        disc(ctx, x, y, 22, 28);
        ctx.fill();
        ctx.fillStyle = '#b8a07c';
        ctx.fillRect(x - 10, y - 30, 20, 8);
      }
    }
  } else if (stage === 1) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const len = 14 + ((i * 7) % 5) * 8 + Math.sin(now * 2 + i) * 4;
      const x = ARENA.x + Math.cos(a) * (ARENA.r + 6);
      const y = ARENA.y + Math.sin(a) * (ARENA.r + 6);
      disc(ctx, x, y + len / 2, 7, len / 2 + 4);
      ctx.fill();
    }
    ['#ff5c9a', '#4fa3ff', '#ffd54f', '#69f0ae'].forEach((color, i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = ARENA.x + Math.cos(a) * (ARENA.r - 40);
      const y = ARENA.y + Math.sin(a) * (ARENA.r - 40);
      ctx.fillStyle = 'rgba(220, 240, 255, 0.5)';
      disc(ctx, x, y, 26, 32);
      ctx.fill();
      for (let k = 0; k < 5; k++)
        square(ctx, x - 10 + k * 5, y + 6 - (k % 2) * 8, PX * 2, color);
    });
  } else {
    const mx = ARENA.x;
    const my = ARENA.y - ARENA.r - 10;
    glow(ctx, mx, my + 30, 220, '#ff7043', 0.55 + 0.1 * Math.sin(now * 3));
    ctx.fillStyle = '#1a0c08';
    ctx.beginPath();
    ctx.arc(mx, my + 40, 110, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.arc(mx, my + 40, 80, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      const t = (now * 0.4 + i / 24) % 1;
      square(
        ctx,
        ARENA.x + Math.sin(i * 7.3) * ARENA.r * 0.9,
        ARENA.y + ARENA.r - t * ARENA.r * 2,
        PX * 2,
        t < 0.5 ? '#ffd54f' : '#ff7043',
      );
    }
  }
  ctx.restore();
  drawRim(ctx, ARENA.r + 28, room.rim, 30);
  drawPillars(ctx, ARENA.r + 40, 12, room.pillar, now);
};

/** Deigrommet, Glasurkjøkkenet and Ovnsrommet */
const BAKERI_ROOMS: Room[] = [
  {
    bg: '#2a2218',
    floor: {
      tile: 72,
      a: '#d9d2c5',
      b: '#cfc7b8',
      grout: '#9b9285',
      style: 'flag',
    },
    rim: '#8a7a66',
    pillar: 'metal',
  },
  {
    bg: '#2a1420',
    floor: {
      tile: 64,
      a: '#ffd1e3',
      b: '#fff4f8',
      grout: '#e7a6c2',
      style: 'diamond',
    },
    rim: '#f48fb1',
    pillar: 'crystal',
  },
  {
    bg: '#120806',
    floor: {
      tile: 72,
      a: '#5a2e22',
      b: '#4e281d',
      grout: '#2a1510',
      style: 'plates',
    },
    rim: '#3b1f17',
    pillar: 'stalagmite',
  },
];

const VILLMARK_X = 10400;

/** Campfires, Stjernemalm and the race course in Villmarka */
const drawVillmark = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  VILLMARK_FIRES.forEach((f, i) => {
    glow(ctx, f.x, f.y, FIRE_R, '#ff9f43', 0.35 + 0.08 * Math.sin(now * 7 + i));
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.fillStyle = '#5d4037';
    ctx.rotate(0.5);
    ctx.fillRect(-28, -6, 56, 12);
    ctx.rotate(-1);
    ctx.fillRect(-28, -6, 56, 12);
    ctx.restore();
    for (let k = 0; k < 5; k++) {
      const t = (now * 1.6 + k / 5) % 1;
      square(
        ctx,
        f.x + Math.sin(k * 2.3 + now * 3) * 10,
        f.y - 8 - t * 40,
        PX * (3 - t * 2),
        t < 0.4 ? '#ffd54f' : '#ff7043',
      );
    }
  });
  VILLMARK_ORES.forEach((o, i) => {
    const ready = game.oreWait(i) === 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    disc(ctx, o.x + 6, o.y + 14, 34, 12);
    ctx.fill();
    ctx.fillStyle = '#4e4b5c';
    disc(ctx, o.x, o.y, 32, 24);
    ctx.fill();
    if (ready)
      glow(
        ctx,
        o.x,
        o.y - 8,
        60,
        '#7fe3ff',
        0.35 + 0.1 * Math.sin(now * 3 + i),
      );
    [
      [-12, -10],
      [6, -18],
      [14, -4],
    ].forEach(([dx, dy]) =>
      square(ctx, o.x + dx, o.y + dy, PX * 3, ready ? '#b3f0ff' : '#6d6a80'),
    );
  });
  const race = game.race;
  const { start, checkpoints } = VILLMARK_RACE;
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(start.x - 3, start.y - 90, 6, 90);
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = (k + j) % 2 ? '#ffffff' : '#141018';
      ctx.fillRect(start.x + 3 + k * 12, start.y - 90 + j * 12, 12, 12);
    }
  checkpoints.forEach((c, i) => {
    const next = race?.next === i;
    ctx.save();
    ctx.globalAlpha = next ? 0.6 + 0.3 * Math.sin(now * 8) : 0.25;
    ctx.strokeStyle = next ? '#ffe27a' : '#f4f7fb';
    ctx.lineWidth = next ? 8 : 4;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, RACE_R, RACE_R * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (next || !race) text(ctx, String(i + 1), c.x, c.y - 30, '#f4f7fb', 18);
  });
};

const drawBakeriMechanics = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const state = game.raid?.bakeri;
  const boss = game.raid?.boss;
  if (!state || !boss || boss.dead) return;
  const player = (id: number) => game.raidPlayers.find((p) => p.id === id);
  if (state.shield > 0) {
    ctx.save();
    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.6 + Math.sin(now * 8) * 0.2;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.vulnUntil > now) glow(ctx, boss.x, boss.y, 110, '#ff4d4d', 0.5);
  if (state.offer) {
    const color = '#ff4d4d';
    glow(ctx, boss.x, boss.y, 120, color, 0.55);
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, OFFER_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const marked = player(state.offer.target);
    if (marked) {
      text(ctx, '!', marked.x, marked.y - 70, color, 30);
      text(
        ctx,
        `${Math.max(0, Math.ceil(state.offer.until - now))}`,
        boss.x,
        boss.y - 110,
        color,
        22,
      );
    }
  }
  if (state.flourMark) {
    const marked = player(state.flourMark.target);
    if (marked) {
      const fill = 1 - Math.max(0, state.flourMark.until - now) / 4;
      ctx.save();
      ctx.strokeStyle = '#fff4dc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(marked.x, marked.y, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#fff4dc';
      ctx.beginPath();
      ctx.arc(marked.x, marked.y, 90 * fill, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  state.puddles.forEach((puddle) => {
    const r = puddleRadius(puddle.start, now);
    ctx.save();
    if (now < puddle.start) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#ffb3d1';
      ctx.beginPath();
      ctx.arc(puddle.x, puddle.y, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#ffb3d1';
      ctx.beginPath();
      ctx.arc(puddle.x, puddle.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#ff5c9a';
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.restore();
  });
  if (state.slices) {
    const slices = state.slices;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = slices.base + (i * Math.PI * 2) / 3;
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = SLICE_COLORS[i];
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.arc(boss.x, boss.y, ARENA.r, a, a + (Math.PI * 2) / 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    Object.entries(slices.colors).forEach(([id, color]) => {
      const p = player(Number(id));
      if (!p || p.dead) return;
      ctx.save();
      ctx.strokeStyle = SLICE_COLORS[color];
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 20, 26, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    text(ctx, `${4 - slices.pulse}`, boss.x, boss.y - 120, '#ff9f43', 24);
  }
};

const SLICE_COLORS = ['#ff4d4d', '#4fa3ff', '#ffd54f'];

const drawHjortArena = (
  ctx: CanvasRenderingContext2D,
  now: number,
  view: View,
) => {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  drawFloor(ctx, view, ARENA.r + 28, {
    tile: 80,
    a: '#1d2340',
    b: '#191e38',
    grout: '#0d1022',
    style: 'flag',
  });
  HJORT_COLORS.forEach((color, i) => {
    ctx.save();
    ctx.globalAlpha = 0.08 + 0.05 * Math.sin(now * 0.9 + i * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 60;
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r - 30 - i * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
  drawRim(ctx, ARENA.r + 28, '#2a2f5a', 30);
  drawPillars(ctx, ARENA.r + 40, 12, 'crystal', now);
};

const drawHjortMechanics = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const state = game.raid?.hjort;
  const boss = game.raid?.boss;
  if (!state || !boss || boss.dead) return;
  if (state.channelUntil > now) {
    const left = state.channelUntil - now;
    ctx.save();
    HJORT.rings.forEach((outer, i) => {
      const inner = i ? HJORT.rings[i - 1] : 0;
      ctx.globalAlpha =
        0.32 + (left < 1 ? 0.15 * Math.abs(Math.sin(now * 20)) : 0);
      ctx.fillStyle = HJORT_COLORS[i];
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, outer, 0, Math.PI * 2);
      ctx.arc(boss.x, boss.y, inner, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = HJORT_COLORS[i];
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, outer, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
    text(ctx, left.toFixed(1), boss.x, boss.y - 130, '#efe8ff', 24);
  }
};

/** Every debuff a player carries, as rings under their feet */
const drawDebuffRings = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  game.raidPlayers.forEach((p) => {
    if (p.dead) return;
    game.playerDebuffs(p.id, now).forEach((debuff, k) => {
      ctx.save();
      ctx.strokeStyle = debuff.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 20, 26 + k * 9, 12 + k * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  });
};

/** Shared hard mode visuals: the wall, bonds between players and locked bosses */
const drawHmMechanics = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const raid = game.raid;
  const hm = raid?.hm;
  if (!raid || !hm) return;
  const ft = now - raid.started;
  if (raid.arenaR < ARENA.r) {
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.08 * Math.sin(now * 4);
    ctx.fillStyle = '#b3261e';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r + 40, 0, Math.PI * 2);
    ctx.arc(ARENA.x, ARENA.y, raid.arenaR, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#ff5252';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, raid.arenaR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const players = new Map(game.raidPlayers.map((p) => [p.id, p]));
  hm.bonds.forEach((bond) => {
    const a = players.get(bond.a);
    const b = players.get(bond.b);
    if (!a || !b) return;
    ctx.save();
    ctx.strokeStyle = bond.near ? '#f2c94c' : '#9fd8f3';
    ctx.lineWidth = 5;
    ctx.setLineDash(bond.near ? [] : [14, 10]);
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(now * 8);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
    text(
      ctx,
      Math.max(0, bond.at - ft).toFixed(1),
      (a.x + b.x) / 2,
      (a.y + b.y) / 2 - 10,
      '#fff',
      16,
    );
  });
  if (hm.grid) {
    const safe = hm.grid.safe;
    gridCells().forEach((cell, i) => {
      if (!safe.includes(i)) return;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.1 * Math.sin(now * 8);
      ctx.fillStyle = '#fff6c2';
      ctx.fillRect(
        cell.x - cell.r + 8,
        cell.y - cell.r + 8,
        cell.r * 2 - 16,
        cell.r * 2 - 16,
      );
      ctx.restore();
    });
  }
  const boss = raid.boss;
  if (hm.owl && !boss.dead) {
    const left = hm.owl.at - ft;
    glow(
      ctx,
      boss.x,
      boss.y - 40,
      160,
      '#ffe27a',
      left > 0 ? 0.7 - left * 0.2 : 0.9,
    );
    if (left > 0)
      text(ctx, left.toFixed(1), boss.x, boss.y - 140, '#ffe27a', 24);
  }
  const skinFrom = hm.next.skinFrom ?? 0;
  if (
    hm.room === 'mini' &&
    raid.kind === 'troll' &&
    ft > skinFrom - 1 &&
    ft < (hm.next.skinUntil ?? 0)
  ) {
    const on = ft >= skinFrom;
    glow(
      ctx,
      boss.x,
      boss.y,
      150,
      '#cfd8dc',
      on ? 0.7 : 0.35 * Math.abs(Math.sin(now * 12)),
    );
    ctx.drawImage(coreIcon('steinhud'), boss.x - 26, boss.y - 170, 52, 52);
  }
  const r = hm.redet;
  if (r?.claws) {
    const { x, y, ang } = r.claws;
    const left = Math.max(0, r.claws.at - ft);
    ctx.save();
    [
      { side: -Math.PI / 3, color: '#7fd8ff' },
      { side: Math.PI / 3, color: '#ff7043' },
    ].forEach(({ side, color }) => {
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(now * 10);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, REDET.claw, ang + side - 0.7, ang + side + 0.7);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
    text(ctx, left.toFixed(1), x, y - 120, '#fff', 20);
  }
  if (r?.wing) {
    const { x, y, inner, same } = r.wing;
    const color = (e: string) => (e === 'glod' ? '#ff7043' : '#7fd8ff');
    const outer = inner === 'glod' ? 'frost' : 'glod';
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.1 * Math.sin(now * 6);
    ctx.fillStyle = color(outer);
    ctx.beginPath();
    ctx.arc(x, y, ARENA.r + 200, 0, Math.PI * 2);
    ctx.arc(x, y, REDET.wing, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.fillStyle = color(inner);
    disc(ctx, x, y, REDET.wing);
    ctx.fill();
    ctx.restore();
    text(
      ctx,
      `${same ? 'SAMME' : 'MOTSATT'} ${Math.max(0, r.wing.at - ft).toFixed(1)}`,
      x,
      y - REDET.wing - 20,
      '#ffffff',
      26,
    );
  }
  hm.zones
    .filter((zone) => zone.kind === 'pillar')
    .forEach((zone) => {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      disc(ctx, zone.x + 6, zone.y + 10, zone.r, zone.r * 0.6);
      ctx.fill();
      ctx.fillStyle = '#6d6a66';
      ctx.fillRect(zone.x - zone.r * 0.7, zone.y - 110, zone.r * 1.4, 110);
      ctx.fillStyle = '#8d8a85';
      ctx.fillRect(zone.x - zone.r * 0.7, zone.y - 110, zone.r * 0.5, 110);
      ctx.fillStyle = '#4e4b48';
      disc(ctx, zone.x, zone.y, zone.r * 0.75, zone.r * 0.4);
      ctx.fill();
      ctx.restore();
      text(ctx, 'Bærestein', zone.x, zone.y - 122, '#f4f7fb', 14);
    });
  hm.zones
    .filter((zone) => zone.kind === 'soak' && zone.at > ft)
    .forEach((zone) => {
      const filled = game.raidPlayers.some(
        (p) => !p.dead && Math.hypot(p.x - zone.x, p.y - zone.y) <= zone.r,
      );
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(now * 8);
      ctx.fillStyle = filled ? '#69f0ae' : '#ffe27a';
      disc(ctx, zone.x, zone.y, zone.r);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = filled ? '#2fae6e' : '#ff9f1a';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
      text(
        ctx,
        (zone.at - ft).toFixed(1),
        zone.x,
        zone.y - zone.r - 10,
        '#fff',
        18,
      );
    });
  const locked = hm.floor > 0 ? hm.floorsDone.at(-1)?.split(':')[0] : null;
  const target = [raid.boss, ...raid.adds].find((e) => e.id === locked);
  if (target && !target.dead) {
    ctx.save();
    ctx.globalAlpha = 0.3 + Math.sin(now * 6) * 0.08;
    ctx.fillStyle = '#ffe27a';
    disc(ctx, target.x, target.y, 110);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = PX;
    ctx.stroke();
    ctx.restore();
  }
};

const drawTrollArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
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
  floor.addColorStop(0, 'rgba(7, 11, 8, 0)');
  floor.addColorStop(0.6, 'rgba(7, 11, 8, 0.25)');
  floor.addColorStop(1, 'rgba(7, 11, 8, 0.85)');
  drawFloor(ctx, view, ARENA.r + 28, {
    tile: 84,
    a: '#3d4f35',
    b: '#35452e',
    grout: '#1a2618',
    style: 'flag',
  });
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(ARENA.x, ARENA.y, ARENA.r + 28, 0, Math.PI * 2);
  ctx.fill();
  drawRim(ctx, ARENA.r + 28, '#2f3b2a', 30);
  drawPillars(ctx, ARENA.r + 40, 16, 'stalagmite', now);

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
  if (troll.burrow) {
    const { x, y } = troll.burrow;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
    ctx.beginPath();
    ctx.ellipse(x, y, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a120a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const len = 40 + Math.sin(now * 8 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.3);
      ctx.lineTo(
        x + Math.cos(a + 0.3) * len,
        y + Math.sin(a + 0.3) * len * 0.55,
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#7d7462';
    for (let i = 0; i < 5; i++) {
      const a = now * 6 + i * 1.3;
      ctx.fillRect(
        x + Math.cos(a) * 30,
        y - 10 - Math.abs(Math.sin(a * 1.7)) * 24,
        6,
        6,
      );
    }
    ctx.restore();
  }
  if (troll.greed > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, 0.12 + troll.greed * 0.03);
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 90 + Math.min(troll.greed, 20) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  troll.rocks.forEach((rock) => {
    if (now < rock.landAt) {
      const locked = now >= rock.lockAt;
      const color = locked ? '#ff4d4d' : '#ffd54f';
      const ex = rock.x + Math.cos(rock.ang) * ARENA.r * 2;
      const ey = rock.y + Math.sin(rock.ang) * ARENA.r * 2;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = color;
      ctx.lineWidth = TROLL.rockR * 2;
      ctx.beginPath();
      ctx.moveTo(rock.x, rock.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(rock.x, rock.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(TROLL.rockR + 46, 0);
      ctx.lineTo(TROLL.rockR + 12, -22);
      ctx.lineTo(TROLL.rockR + 12, 22);
      ctx.fill();
      ctx.globalAlpha = 0.5 + Math.sin(now * 12) * 0.2;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, TROLL.rockR, 0, Math.PI * 2);
      ctx.stroke();
      if (locked) {
        const fall = (rock.landAt - now) / (rock.landAt - rock.lockAt);
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(0, 0, TROLL.rockR * (1 - fall * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    const { x, y } = trollRockPos(rock, now);
    const impact = now - rock.landAt;
    if (impact < 0.45) {
      const p = impact / 0.45;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.45;
      ctx.fillStyle = '#e8e2d0';
      disc(ctx, rock.x, rock.y, TROLL.rockR * (0.7 + p * 0.5));
      ctx.fill();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = '#f2ecda';
      ctx.lineWidth = 6 * (1 - p) + 1;
      disc(ctx, rock.x, rock.y, TROLL.rockR * (0.5 + p * 2.2));
      ctx.stroke();
      ctx.restore();
      burst(
        ctx,
        rock.x,
        rock.y,
        p,
        14,
        TROLL.rockR * 1.2,
        ['#9a9486', '#6b6f66', '#c7c1b0', '#f2ecda'],
        impact * 9,
        30,
      );
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((now - rock.landAt) * TROLL.rockSpeed) / TROLL.rockR);
    ctx.fillStyle = '#6b6f66';
    ctx.strokeStyle = '#2f322c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, TROLL.rockR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b4f45';
    ctx.beginPath();
    ctx.arc(TROLL.rockR * 0.4, -TROLL.rockR * 0.2, 12, 0, Math.PI * 2);
    ctx.arc(-TROLL.rockR * 0.3, TROLL.rockR * 0.35, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  game.raid!.adds.forEach((add) => {
    if (add.variant !== 'goblin' || add.dead) return;
    const left = Math.hypot(add.x - ARENA.x, add.y - ARENA.y) - 40;
    text(
      ctx,
      `${Math.max(0, Math.ceil(left / TROLL.goblinSpeed))}`,
      add.x,
      add.y - 70,
      '#ff7043',
      22,
    );
  });
  if (troll.conduit) {
    const conduit = troll.conduit;
    const pulse = 0.55 + Math.sin(now * 10) * 0.25;
    ctx.save();
    ctx.strokeStyle = 'rgba(127, 224, 255, 0.85)';
    ctx.lineWidth = 9;
    ctx.setLineDash([18, 10]);
    ctx.shadowColor = '#7fe0ff';
    ctx.shadowBlur = 6;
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
      ctx.shadowBlur = 6;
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

const drawShare = (ctx: CanvasRenderingContext2D, game: Game, now: number) => {
  const share = game.raid?.share;
  if (!share) return;
  const target = game.raidPlayers.find((p) => p.id === share.target);
  if (!target) return;
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(target.x, target.y, SHARE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 4;
  ctx.stroke();
  const pull = (now * 40) % 30;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const r = SHARE_R + 30 - pull;
    const x = target.x + Math.cos(a) * r;
    const y = target.y + Math.sin(a) * r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI);
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -12);
    ctx.lineTo(-8, 12);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  text(
    ctx,
    `${Math.max(0, Math.ceil(share.until - now))}`,
    target.x,
    target.y - 70,
    '#ffd54f',
    22,
  );
};

const drawMechaLaser = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
) => {
  const laser = game.raid?.mecha?.laser;
  if (!laser) return;
  const ang = mechaLaserAng(laser, now);
  const reach = (game.raid?.arenaR ?? ARENA.r) + 40;
  const ex = ARENA.x + Math.cos(ang) * reach;
  const ey = ARENA.y + Math.sin(ang) * reach;
  const live = now >= laser.start;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = live
    ? 'rgba(255, 64, 64, 0.35)'
    : 'rgba(255, 64, 64, 0.25)';
  ctx.lineWidth = live ? 68 : 6;
  ctx.beginPath();
  ctx.moveTo(ARENA.x, ARENA.y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  if (live) {
    ctx.strokeStyle = '#ffe0e0';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ff4040';
    ctx.shadowBlur = 12;
    ctx.stroke();
  }
  ctx.restore();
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
    } else if (zone.kind === 'flour') {
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = '#fff4dc';
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8d3a8';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (zone.kind === 'ice') {
      ctx.globalAlpha *= 0.75;
      ctx.fillStyle = '#bfe9ff';
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = zone.x * 0.01 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(zone.x, zone.y);
        ctx.lineTo(
          zone.x + Math.cos(a) * zone.r * 0.8,
          zone.y + Math.sin(a) * zone.r * 0.8,
        );
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#4b4f45';
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2f322c';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#7d7462';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + zone.x;
        ctx.beginPath();
        ctx.arc(
          zone.x + Math.cos(a) * zone.r * 0.45,
          zone.y + Math.sin(a) * zone.r * 0.4,
          zone.r * 0.35,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  });
};

const drawPeak = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  rock: string,
  snow: string,
) => {
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(x - 70 * s, y + 30 * s);
  ctx.lineTo(x - 10 * s, y - 80 * s);
  ctx.lineTo(x + 70 * s, y + 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(rock, -0.25);
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 80 * s);
  ctx.lineTo(x + 70 * s, y + 30 * s);
  ctx.lineTo(x + 10 * s, y + 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = snow;
  ctx.beginPath();
  ctx.moveTo(x - 31 * s, y - 42 * s);
  ctx.lineTo(x - 10 * s, y - 80 * s);
  ctx.lineTo(x + 15 * s, y - 45 * s);
  ctx.lineTo(x - 2 * s, y - 50 * s);
  ctx.closePath();
  ctx.fill();
};

const drawRock = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = 'rgba(20, 30, 45, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 4 * s, y + 14 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7b8694';
  ctx.beginPath();
  ctx.moveTo(x - 28 * s, y + 12 * s);
  ctx.lineTo(x - 18 * s, y - 14 * s);
  ctx.lineTo(x + 6 * s, y - 22 * s);
  ctx.lineTo(x + 28 * s, y - 2 * s);
  ctx.lineTo(x + 24 * s, y + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b6573';
  ctx.beginPath();
  ctx.moveTo(x + 6 * s, y - 22 * s);
  ctx.lineTo(x + 28 * s, y - 2 * s);
  ctx.lineTo(x + 24 * s, y + 14 * s);
  ctx.lineTo(x + 4 * s, y + 13 * s);
  ctx.lineTo(x + 8 * s, y - 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eef4fa';
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, y - 14 * s);
  ctx.lineTo(x + 6 * s, y - 22 * s);
  ctx.lineTo(x + 18 * s, y - 10 * s);
  ctx.lineTo(x - 6 * s, y - 8 * s);
  ctx.closePath();
  ctx.fill();
};

const drawHill = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) => {
  ctx.fillStyle = 'rgba(120, 150, 180, 0.18)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.15, y + r * 0.12, r, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.1, y - r * 0.05, r * 0.8, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
};

const drawDecor = (
  ctx: CanvasRenderingContext2D,
  decor: (typeof REGIONS)[number]['decor'],
  d: { x: number; y: number; s: number; v: number },
) => {
  const { x, y, s, v } = d;
  if (decor === 'trees' || decor === 'hills') {
    if (v < 0.7) drawTree(ctx, x, y, s * 0.8);
    else if (v < 0.8) drawRock(ctx, x, y, s * 0.5);
    else {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(x, y, 18 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (decor === 'shadow') {
    if (v < 0.88) drawDarkPine(ctx, x, y, 0.7 + s * 0.6);
    else {
      ctx.fillStyle = v < 0.85 ? '#9be86b' : '#d7ecc0';
      ctx.fillRect(x - 3, y - 10, 6, 12);
      ctx.beginPath();
      ctx.arc(x, y - 12, 9 * s, Math.PI, 0);
      ctx.fill();
    }
  } else if (decor === 'mountain' || decor === 'peak') {
    if (v < 0.5) drawRock(ctx, x, y, s * 0.7);
    else if (v < 0.75) drawDarkPine(ctx, x, y, s * 0.6);
    else drawPeak(ctx, x, y, s * 0.35, '#8796a3', '#ffffff');
  } else if (decor === 'marsh') {
    if (v < 0.5) {
      ctx.fillStyle = 'rgba(160, 205, 230, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, 40 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a9a7a';
      ctx.lineWidth = 3;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 6, y);
        ctx.lineTo(x + k * 9, y - 22 * s);
        ctx.stroke();
      }
    }
  } else if (decor === 'candy') {
    ctx.fillStyle = v < 0.5 ? '#d96a6a' : '#7bc96f';
    ctx.beginPath();
    ctx.arc(x, y, 7 * s + 3, 0, Math.PI * 2);
    ctx.fill();
    if (v > 0.8) drawTree(ctx, x, y, s * 0.6);
  } else if (decor === 'aurora') {
    ctx.fillStyle =
      v < 0.5 ? 'rgba(232, 248, 255, 0.85)' : 'rgba(127, 216, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(x, y - 22 * s);
    ctx.lineTo(x + 8 * s, y);
    ctx.lineTo(x, y + 10 * s);
    ctx.lineTo(x - 8 * s, y);
    ctx.closePath();
    ctx.fill();
  } else if (decor === 'cave') {
    ctx.fillStyle = v < 0.6 ? '#6c6880' : '#9fd8f3';
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, y + 6);
    ctx.lineTo(x, y - 30 * s);
    ctx.lineTo(x + 10 * s, y + 6);
    ctx.closePath();
    ctx.fill();
  }
};

const drawObstacle = (
  ctx: CanvasRenderingContext2D,
  decor: (typeof REGIONS)[number]['decor'],
  o: { x: number; y: number; r: number; kind?: BarrierKind },
  now: number,
) => {
  const { x, y, r } = o;
  if (o.kind === 'ridge') {
    drawPeak(ctx, x, y + r * 0.4, r / 55, '#6e7d8d', '#f4f8fc');
    return;
  }
  if (o.kind === 'woods') {
    drawDarkPine(ctx, x - r * 0.3, y + r * 0.3, 1.2);
    drawDarkPine(ctx, x + r * 0.35, y + r * 0.1, 1.05);
    return;
  }
  if (decor === 'marsh') {
    ctx.fillStyle = '#cfe7f5';
    ctx.beginPath();
    ctx.ellipse(x, y, r + 10, (r + 10) * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7fa8';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(
      x - r * 0.2,
      y - r * 0.15,
      r * 0.4 + Math.sin(now + x) * 4,
      r * 0.15,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    return;
  }
  if (decor === 'trees' || decor === 'shadow') {
    const count = Math.max(3, Math.round(r / 22));
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + x;
      const d = (k % 2 ? 0.55 : 0.2) * r;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d * 0.7 + r * 0.25;
      if (decor === 'shadow') drawDarkPine(ctx, px, py, 1 + (k % 3) * 0.2);
      else drawTree(ctx, px, py, 1 + (k % 3) * 0.15);
    }
    return;
  }
  if (decor === 'candy') {
    ctx.fillStyle = '#8a4f22';
    ctx.fillRect(x - r * 0.7, y - r * 0.3, r * 1.4, r * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.9, y - r * 0.3);
    ctx.lineTo(x, y - r);
    ctx.lineTo(x + r * 0.9, y - r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d1201b';
    ctx.fillRect(x - r * 0.15, y + r * 0.1, r * 0.3, r * 0.5);
    return;
  }
  if (decor === 'aurora') {
    ctx.fillStyle = 'rgba(127, 216, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 4; k++) {
      const px = x + (k - 1.5) * r * 0.35;
      const h = r * (0.9 + (k % 2) * 0.5);
      ctx.fillStyle = k % 2 ? '#e8f8ff' : '#8fd4ff';
      ctx.beginPath();
      ctx.moveTo(px - r * 0.18, y + r * 0.3);
      ctx.lineTo(px, y + r * 0.3 - h);
      ctx.lineTo(px + r * 0.18, y + r * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (decor === 'cave') {
    ctx.fillStyle = '#4b4f5e';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c6880';
    for (let k = 0; k < 5; k++) {
      const px = x + (k - 2) * r * 0.32;
      ctx.beginPath();
      ctx.moveTo(px - r * 0.15, y + r * 0.2);
      ctx.lineTo(px, y - r * (0.5 + (k % 2) * 0.4));
      ctx.lineTo(px + r * 0.15, y + r * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  drawPeak(ctx, x, y + r * 0.3, r / 70, '#6e7d8d', '#f4f8fc');
  drawRock(ctx, x - r * 0.6, y + r * 0.4, r / 90);
  drawRock(ctx, x + r * 0.55, y + r * 0.45, r / 110);
};

const folkLooks = (i: number) => ({
  color: COLORS[(i * 5 + 2) % COLORS.length],
  hat: HATS[(i * 3 + 1) % HATS.length],
  accessory: ACCESSORIES[i % ACCESSORIES.length],
  face: FACES[(i * 2) % FACES.length],
  trim: TRIMS[(i * 3) % TRIMS.length],
});

/** A small sand ring with red and blue banners where the Arenamester stands */
const drawTownArena = (ctx: CanvasRenderingContext2D, now: number) => {
  const { x, y, r } = TOWN_ARENA;
  ctx.fillStyle = 'rgba(30, 40, 60, 0.2)';
  disc(ctx, x + 6, y + 8, r + 14, (r + 14) * 0.62);
  ctx.fill();
  ctx.fillStyle = '#7a5434';
  disc(ctx, x, y, r + 12, (r + 12) * 0.62);
  ctx.fill();
  ctx.fillStyle = '#d8c59c';
  disc(ctx, x, y, r, r * 0.62);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = PX;
  ctx.setLineDash([PX * 3, PX * 2]);
  disc(ctx, x, y, r * 0.35, r * 0.22);
  ctx.stroke();
  ctx.setLineDash([]);
  (
    [
      [-1, '#d1201b'],
      [1, '#1e6fd9'],
    ] as const
  ).forEach(([side, color]) => {
    const bx = x + side * (r + 4);
    ctx.fillStyle = '#4a3020';
    ctx.fillRect(bx - PX, y - 70, PX * 2, 64);
    ctx.fillStyle = color;
    ctx.fillRect(bx - 12, y - 68, 24, 26);
    ctx.beginPath();
    ctx.moveTo(bx - 12, y - 42);
    ctx.lineTo(bx, y - 34 + Math.sin(now * 2 + side) * 2);
    ctx.lineTo(bx + 12, y - 42);
    ctx.fill();
  });
  label('ARENA', x, y + r * 0.62 + 26, '#ffffff', 14);
};

const drawLamp = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  ctx.fillStyle = 'rgba(30, 40, 60, 0.2)';
  ctx.fillRect(x - 2, y, 10, 4);
  ctx.fillStyle = '#2b2f3a';
  ctx.fillRect(x - 2, y - 34, 4, 36);
  ctx.fillRect(x - 6, y - 40, 12, 8);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(x - 4, y - 38, 8, 4);
  glow(ctx, x, y - 36, 26, '#ffe082', 0.35);
};

type Fallen = {
  x: number;
  y: number;
  ang: number;
  turn: number;
  cls: Cls;
  looks: Looks;
};

const fallenCache = new Map<string, Fallen[]>();
const FALLEN_CLASSES: Cls[] = ['damage', 'tank', 'healer'];

/** Fallen adventurers scattered over a dangerous area, same spots every time */
const regionFallen = (region: (typeof REGIONS)[number], index: number) => {
  const cached = fallenCache.get(region.id);
  if (cached) return cached;
  const list: Fallen[] = [];
  if (!region.safe && region.id !== 'start') {
    const random = mulberry(index * 97 + 13);
    const count = Math.max(3, Math.round((region.w * region.h) / 7e5));
    for (let i = 0; i < count * 6 && list.length < count; i++) {
      const x = region.x + 80 + random() * (region.w - 160);
      const y = region.y + 80 + random() * (region.h - 160);
      if (!isWalkable(x, y) || nearRoad(region, { x, y }, 90)) continue;
      list.push({
        x,
        y,
        ang: random() * Math.PI * 2,
        turn: random() * Math.PI * 2,
        cls: FALLEN_CLASSES[Math.floor(random() * 3)],
        looks: folkLooks(Math.floor(random() * 50)),
      });
    }
  }
  fallenCache.set(region.id, list);
  return list;
};

const drawFallen = (ctx: CanvasRenderingContext2D, f: Fallen, now: number) => {
  const weapon = weaponSprite(f.cls, null);
  ctx.save();
  ctx.translate(f.x + 22, f.y + 14);
  ctx.rotate(f.turn);
  ctx.drawImage(
    weapon,
    (-weapon.width * PX) / 2,
    (-weapon.height * PX) / 2,
    weapon.width * PX,
    weapon.height * PX,
  );
  ctx.restore();
  drawPose(
    ctx,
    {
      id: `fallen:${Math.round(f.x)}:${Math.round(f.y)}`,
      x: f.x,
      y: f.y,
      hp: 0,
      ang: f.ang,
      sprite: abakuSprite(f.looks, {}, f.ang),
      size: 16 * PX,
      lying: true,
      alpha: 0.9,
    },
    now,
  );
  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(f.x - 10, f.y + 2, 6, 3);
  ctx.fillRect(f.x + 4, f.y - 4, 5, 3);
};

type Room = {
  bg: string;
  floor: Floor;
  rim: string;
  pillar: PillarKind;
};

/** Miniboss rooms in front of each hard mode boss */
const MINI_ROOMS: Partial<Record<RaidKind, Room>> = {
  mecha: {
    bg: '#07090d',
    floor: {
      tile: 64,
      a: '#3a414c',
      b: '#323840',
      grout: '#15181d',
      style: 'plates',
    },
    rim: '#59616d',
    pillar: 'metal',
  },
  troll: {
    bg: '#0a0806',
    floor: {
      tile: 72,
      a: '#3b342c',
      b: '#342e27',
      grout: '#17130f',
      style: 'flag',
    },
    rim: '#4a3f33',
    pillar: 'stalagmite',
  },
  hjort: {
    bg: '#040a08',
    floor: {
      tile: 80,
      a: '#1c2b24',
      b: '#18261f',
      grout: '#0b1410',
      style: 'flag',
    },
    rim: '#24382e',
    pillar: 'crystal',
  },
  dragon6: {
    bg: '#06101a',
    floor: {
      tile: 90,
      a: '#bfe3f5',
      b: '#a9d6ee',
      grout: '#6aa7c9',
      style: 'ice',
    },
    rim: '#7fb8d8',
    pillar: 'ice',
  },
};

/** Spots spread over the arena that stay put from frame to frame */
const arenaSpots = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = tileNoise(i, seed) * Math.PI * 2;
    const r = Math.sqrt(tileNoise(seed, i)) * (ARENA.r - 40);
    return { x: ARENA.x + Math.cos(a) * r, y: ARENA.y + Math.sin(a) * r, i };
  });

const drawLedge = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.h);
  sky.addColorStop(0, '#0d1424');
  sky.addColorStop(1, '#1f2b45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#cfd8e3';
  for (let i = 0; i < 8; i++) {
    const x = ((i * 190 + now * 18) % (ARENA.w + 200)) - 100;
    disc(ctx, x, 80 + ((i * 137) % (ARENA.h - 160)), 90, 26);
    ctx.fill();
  }
  ctx.restore();
  const r = game.raid!.arenaR;
  drawFloor(ctx, view, r, {
    tile: 70,
    a: '#7a6f66',
    b: '#6d635b',
    grout: '#3e3732',
    style: 'flag',
  });
  drawRim(ctx, r, '#4e443d', 18);
};

const drawMiniRoom = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const kind = game.raid!.kind;
  if (kind === 'redet') {
    drawLedge(ctx, game, now, view);
    return;
  }
  const room = MINI_ROOMS[kind] ?? MINI_ROOMS.mecha!;
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  drawFloor(ctx, view, ARENA.r + 28, room.floor);
  ctx.save();
  if (kind === 'mecha') {
    [-200, 200].forEach((y, k) => {
      ctx.fillStyle = '#1d2128';
      ctx.fillRect(ARENA.x - ARENA.r, ARENA.y + y - 30, ARENA.r * 2, 60);
      ctx.fillStyle = '#f2c94c';
      const shift = (((now * 60 * (k ? -1 : 1)) % 80) + 80) % 80;
      for (
        let x = ARENA.x - ARENA.r - 80 + shift;
        x < ARENA.x + ARENA.r;
        x += 80
      ) {
        ctx.beginPath();
        ctx.moveTo(x, ARENA.y + y - 18);
        ctx.lineTo(x + 18, ARENA.y + y);
        ctx.lineTo(x, ARENA.y + y + 18);
        ctx.lineTo(x + 8, ARENA.y + y);
        ctx.fill();
      }
    });
  } else if (kind === 'troll') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = ARENA.x + Math.cos(a) * (ARENA.r - 20);
      const y = ARENA.y + Math.sin(a) * (ARENA.r - 20);
      glow(ctx, x, y, 70, '#ffb74d', 0.35 + 0.08 * Math.sin(now * 5 + i));
      square(ctx, x, y, PX * 3, '#ffcc80');
    }
  } else if (kind === 'hjort') {
    arenaSpots(18, 7).forEach(({ x, y, i }) => {
      const color = i % 2 ? '#5fe0c0' : '#b77bff';
      glow(ctx, x, y, 40, color, 0.4 + 0.15 * Math.sin(now * 2 + i));
      square(ctx, x, y + 4, PX * 2, '#e8f0ff');
      square(ctx, x, y - 2, PX * 3, color);
    });
  } else {
    ctx.strokeStyle = 'rgba(40, 90, 130, 0.55)';
    ctx.lineWidth = 3;
    arenaSpots(9, 3).forEach(({ x, y, i }) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 60 * Math.cos(i), y + 60 * Math.sin(i));
      ctx.lineTo(x + 30 * Math.cos(i * 2), y + 90 * Math.sin(i * 3));
      ctx.stroke();
    });
  }
  ctx.restore();
  drawRim(ctx, ARENA.r + 28, room.rim, 30);
  drawPillars(ctx, ARENA.r + 40, 12, room.pillar, now);
};

/** Hard mode boss rooms, each its own place */
const drawHmMain = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const kind = game.raid!.kind;
  const room = HM_ROOMS[kind];
  if (!room) return false;
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  drawFloor(ctx, view, ARENA.r + 28, room.floor);
  ctx.save();
  if (kind === 'mecha') {
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r + 28, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#ff3d3d';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(now * 2);
    for (let d = -ARENA.r; d <= ARENA.r; d += 90) {
      ctx.beginPath();
      ctx.moveTo(ARENA.x + d, ARENA.y - ARENA.r);
      ctx.lineTo(ARENA.x + d, ARENA.y + ARENA.r);
      ctx.moveTo(ARENA.x - ARENA.r, ARENA.y + d);
      ctx.lineTo(ARENA.x + ARENA.r, ARENA.y + d);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    glow(ctx, ARENA.x, ARENA.y, 170, '#ff3d3d', 0.35 + 0.1 * Math.sin(now * 3));
    [440, 360, 300].forEach((r, i) => {
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(now * 3 + i);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ARENA.x, ARENA.y, r, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (kind === 'troll') {
    ctx.strokeStyle = '#ff8a3d';
    ctx.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.globalAlpha = 0.4 + 0.25 * Math.sin(now * 2 + i);
      ctx.beginPath();
      ctx.moveTo(ARENA.x + Math.cos(a) * 80, ARENA.y + Math.sin(a) * 80);
      ctx.lineTo(
        ARENA.x + Math.cos(a + 0.2) * 260,
        ARENA.y + Math.sin(a + 0.2) * 260,
      );
      ctx.lineTo(
        ARENA.x + Math.cos(a - 0.1) * (ARENA.r - 30),
        ARENA.y + Math.sin(a - 0.1) * (ARENA.r - 30),
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const r = ARENA.r + 6 + (i % 3) * 6;
      square(
        ctx,
        ARENA.x + Math.cos(a) * r,
        ARENA.y + Math.sin(a) * r,
        PX * (2 + (i % 2)),
        i % 3 ? '#f2c94c' : '#c8961c',
      );
    }
    const tx = ARENA.x;
    const ty = ARENA.y - ARENA.r - 10;
    ctx.fillStyle = '#3e3a36';
    ctx.fillRect(tx - 70, ty - 70, 140, 80);
    ctx.fillStyle = '#55504a';
    ctx.fillRect(tx - 50, ty - 40, 100, 50);
    ctx.fillStyle = '#c8961c';
    ctx.fillRect(tx - 70, ty - 74, 140, 6);
  } else if (kind === 'hjort') {
    arenaSpots(60, 11).forEach(({ x, y, i }) =>
      square(ctx, x, y, PX * (i % 3 ? 1 : 2), 'rgba(240, 248, 255, 0.55)'),
    );
    HJORT_COLORS.forEach((color, i) => {
      ctx.globalAlpha = 0.2 + 0.08 * Math.sin(now * 0.7 + i);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let x = -ARENA.r; x <= ARENA.r; x += 40) {
        const y =
          ARENA.y - 260 + i * 90 + Math.sin(x / 120 + now * 0.8 + i) * 50;
        if (x === -ARENA.r) ctx.moveTo(ARENA.x + x, y);
        else ctx.lineTo(ARENA.x + x, y);
      }
      for (let x = ARENA.r; x >= -ARENA.r; x -= 40) {
        const y =
          ARENA.y - 200 + i * 90 + Math.sin(x / 140 + now * 0.6 + i) * 40;
        ctx.lineTo(ARENA.x + x, y);
      }
      ctx.closePath();
      ctx.fill();
    });
  } else {
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 4;
    arenaSpots(10, 5).forEach(({ x, y, i }) => {
      ctx.beginPath();
      ctx.moveTo(x - 18, y);
      ctx.lineTo(x + 18, y + (i % 2 ? 6 : -6));
      ctx.stroke();
      disc(ctx, x - 20, y, 5);
      ctx.fillStyle = '#e8eef2';
      ctx.fill();
    });
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 + now * (0.4 + (i % 5) * 0.05);
      const r = ARENA.r - 30 + (i % 7) * 12;
      square(
        ctx,
        ARENA.x + Math.cos(a) * r,
        ARENA.y + Math.sin(a) * r,
        PX * 2,
        '#ffffff',
      );
    }
  }
  ctx.restore();
  drawRim(ctx, ARENA.r + 28, room.rim, 28);
  drawPillars(ctx, ARENA.r + 40, 12, room.pillar, now);
  if (kind === 'mecha') drawMechaProps(ctx, game, now);
  return true;
};

const HM_ROOMS: Partial<Record<RaidKind, Room>> = {
  mecha: {
    bg: '#050608',
    floor: {
      tile: 80,
      a: '#22252b',
      b: '#1d2025',
      grout: '#0c0d10',
      style: 'plates',
    },
    rim: '#3a1f22',
    pillar: 'metal',
  },
  troll: {
    bg: '#080605',
    floor: {
      tile: 84,
      a: '#3a2f26',
      b: '#33291f',
      grout: '#1a130e',
      style: 'flag',
    },
    rim: '#2e241c',
    pillar: 'stalagmite',
  },
  hjort: {
    bg: '#03060c',
    floor: {
      tile: 80,
      a: '#1a2a2e',
      b: '#172529',
      grout: '#0d1618',
      style: 'flag',
    },
    rim: '#2c3d4a',
    pillar: 'crystal',
  },
  dragon6: {
    bg: '#050a12',
    floor: {
      tile: 96,
      a: '#1a2c42',
      b: '#172739',
      grout: '#2f5a80',
      style: 'ice',
    },
    rim: '#5a7f9e',
    pillar: 'ice',
  },
};

const PATH_ROOMS: Partial<Record<RaidKind, Room>> = {
  mecha: { ...MINI_ROOMS.mecha!, bg: '#0a0c10', rim: '#2a3038' },
  troll: {
    bg: '#0b0806',
    floor: {
      tile: 64,
      a: '#4a3b2c',
      b: '#433526',
      grout: '#1f1812',
      style: 'flag',
    },
    rim: '#2b2118',
    pillar: 'stalagmite',
  },
  hjort: {
    bg: '#030805',
    floor: {
      tile: 70,
      a: '#22311f',
      b: '#1d2b1b',
      grout: '#0e160d',
      style: 'flag',
    },
    rim: '#0f1a0e',
    pillar: 'crystal',
  },
  dragon6: { ...MINI_ROOMS.dragon6!, rim: '#a9d6ee' },
  bakeri: {
    bg: '#2a1a10',
    floor: {
      tile: 64,
      a: '#e8dcc8',
      b: '#ddd0b8',
      grout: '#a89070',
      style: 'flag',
    },
    rim: '#6b4a3a',
    pillar: 'metal',
  },
  redet: {
    bg: '#1f2b45',
    floor: {
      tile: 70,
      a: '#7a6f66',
      b: '#6d635b',
      grout: '#3e3732',
      style: 'flag',
    },
    rim: '#4e443d',
    pillar: 'stalagmite',
  },
};

/** The narrow corridor between the miniboss and the boss */
const drawPath = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  const kind = game.raid!.kind;
  const room = PATH_ROOMS[kind] ?? PATH_ROOMS.mecha!;
  const left = ARENA.x - PATH.w / 2;
  const top = ARENA.y - PATH.h / 2;
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, PATH.w, PATH.h);
  ctx.clip();
  drawFloor(ctx, view, ARENA.r + 600, room.floor);
  if (kind === 'troll') {
    ctx.strokeStyle = '#8d8d8d';
    ctx.lineWidth = 4;
    [-30, 30].forEach((dy) => {
      ctx.beginPath();
      ctx.moveTo(left, ARENA.y + dy);
      ctx.lineTo(left + PATH.w, ARENA.y + dy);
      ctx.stroke();
    });
    ctx.fillStyle = '#5d4037';
    for (let x = left; x < left + PATH.w; x += 40)
      ctx.fillRect(x, ARENA.y - 40, 10, 80);
  }
  ctx.restore();
  const wall = (y: number, h: number) => {
    ctx.fillStyle = room.rim;
    ctx.fillRect(left - 30, y, PATH.w + 60, h);
  };
  if (kind === 'redet') {
    wall(top - 60, 60);
    ctx.fillStyle = 'rgba(207, 216, 227, 0.25)';
    for (let i = 0; i < 6; i++) {
      disc(
        ctx,
        ((i * 210 + now * 20) % (ARENA.w + 200)) - 100,
        top + PATH.h + 120 + (i % 3) * 60,
        90,
        24,
      );
      ctx.fill();
    }
  } else {
    wall(top - 60, 60);
    wall(top + PATH.h, 60);
  }
  for (let x = left + 40; x < left + PATH.w; x += 120) {
    [top - 30, top + PATH.h + 30].forEach((y, k) => {
      if (kind === 'redet' && k) return;
      if (kind === 'mecha') {
        const on = Math.floor(now * 2 + x / 120) % 2 === 0;
        glow(ctx, x, y, 30, on ? '#ff3d3d' : '#f2c94c', 0.6);
        square(ctx, x, y, PX * 2, on ? '#ff8a80' : '#fff59d');
      } else if (kind === 'troll') {
        glow(ctx, x, y, 50, '#ffb74d', 0.4 + 0.08 * Math.sin(now * 5 + x));
        square(ctx, x, y, PX * 3, '#ffcc80');
      } else if (kind === 'hjort') {
        ctx.fillStyle = '#0b140a';
        ctx.beginPath();
        ctx.moveTo(x - 40, y + 30);
        ctx.lineTo(x, y - 50);
        ctx.lineTo(x + 40, y + 30);
        ctx.fill();
        glow(
          ctx,
          x + 30,
          k ? y - 40 : y + 40,
          26,
          x % 240 ? '#5fe0c0' : '#b77bff',
          0.5,
        );
      } else if (isDragonRaid(kind)) {
        ctx.fillStyle = '#cfefff';
        ctx.beginPath();
        ctx.moveTo(x - 30, y);
        ctx.lineTo(x, k ? y - 40 : y + 40);
        ctx.lineTo(x + 30, y);
        ctx.fill();
      }
    });
  }
  const done =
    !game.raid!.adds.some((add) => !add.dead) &&
    (game.raid!.hm?.wave ?? 0) >=
      (pathOf(kind, game.raid!.bakeri?.stage)?.waves.length ?? 3);
  ctx.fillStyle = done ? '#ffe27a' : '#3e2723';
  ctx.fillRect(left + PATH.w, top + PATH.h / 2 - 70, 24, 140);
};

const drawRaidArena = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  if (game.raid) {
    if (game.raid.kind === 'mecha') {
      drawMechaArena(ctx, game, now, view);
      return;
    }
    if (isDragonRaid(game.raid.kind)) {
      drawDragonArena(ctx, game, now, view);
      return;
    }
    if (game.raid.kind === 'troll') {
      drawTrollArena(ctx, game, now, view);
      return;
    }
    if (game.raid.kind === 'bakeri') {
      drawBakeriArena(ctx, game, now, view);
      return;
    }
    if (game.raid.kind === 'hjort') {
      drawHjortArena(ctx, now, view);
      return;
    }
    if (game.raid.kind === 'redet') {
      drawNest(ctx, now, view);
      return;
    }
    drawIceCastle(ctx, game, now, view);
  }
};

/** The nest: one half smoulders, the other is frozen, like the claws */
const drawNest = (ctx: CanvasRenderingContext2D, now: number, view: View) => {
  ctx.fillStyle = '#120c0e';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  drawFloor(ctx, view, ARENA.r + 28, {
    tile: 76,
    a: '#5b4636',
    b: '#4f3d2f',
    grout: '#2a1f18',
    style: 'flag',
  });
  ctx.save();
  [
    { from: Math.PI / 2, color: '#ff7043' },
    { from: -Math.PI / 2, color: '#7fd8ff' },
  ].forEach(({ from, color }, i) => {
    ctx.globalAlpha = 0.16 + 0.05 * Math.sin(now * 1.5 + i * 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ARENA.x, ARENA.y);
    ctx.arc(ARENA.x, ARENA.y, ARENA.r + 28, from, from + Math.PI);
    ctx.closePath();
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 6;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = ARENA.r + 20 + (i % 3) * 8;
    ctx.beginPath();
    ctx.moveTo(ARENA.x + Math.cos(a) * r, ARENA.y + Math.sin(a) * r);
    ctx.lineTo(
      ARENA.x + Math.cos(a + 0.22) * (r + 14),
      ARENA.y + Math.sin(a + 0.22) * (r + 14),
    );
    ctx.stroke();
  }
  ctx.restore();
  drawRim(ctx, ARENA.r + 40, '#5d4037', 20);
};

const drawGround = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  now: number,
  view: View,
) => {
  if (game.raid) {
    if (game.raid.hm?.room === 'mini') {
      drawMiniRoom(ctx, game, now, view);
      return;
    }
    if (game.raid.hm?.room === 'path') {
      drawPath(ctx, game, now, view);
      return;
    }
    if (game.raid.hm && drawHmMain(ctx, game, now, view)) return;
    drawRaidArena(ctx, game, now, view);
    return;
  }
  if (game.duel) {
    drawDuelArena(ctx, now, view, game.duel.mode);
    return;
  }
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 0, OVERWORLD.w, OVERWORLD.h);
  const viewLeft = view.cx - view.w / 2 - 200;
  const viewRight = view.cx + view.w / 2 + 200;
  const viewTop = view.cy - view.h / 2 - 200;
  const viewBottom = view.cy + view.h / 2 + 260;
  const inView = (x: number, y: number) =>
    x >= viewLeft && x <= viewRight && y >= viewTop && y <= viewBottom;
  const regionVisible = (r: (typeof REGIONS)[number]) =>
    r.x + r.w >= viewLeft &&
    r.x <= viewRight &&
    r.y + r.h >= viewTop &&
    r.y <= viewBottom;

  VOID_DECOR.forEach((d) => {
    if (!inView(d.x, d.y)) return;
    if (d.region) {
      if (game.hasSeen(d.region)) return;
      ctx.fillStyle = 'rgba(120, 145, 175, 0.07)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 150 * d.s, 70 * d.s, d.s * 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (d.peak) drawPeak(ctx, d.x, d.y, d.s * 1.2, '#2f3b4d', '#dfe8f2');
    else drawDarkPine(ctx, d.x, d.y, d.s);
  });

  const outlinePath = (region: (typeof REGIONS)[number]) => {
    const points = regionOutline(region);
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };
  REGIONS.forEach((region) => {
    if (region.safe || !regionVisible(region) || !game.hasSeen(region.id))
      return;
    outlinePath(region);
    ctx.fillStyle = shade(region.ground, -0.12);
    ctx.lineWidth = 18;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = shade(region.ground, -0.12);
    ctx.stroke();
    ctx.fillStyle = region.ground;
    ctx.fill();
  });

  REGIONS.forEach((region, index) => {
    if (region.safe || !regionVisible(region)) return;
    const cx = region.x + region.w / 2;
    if (!game.hasSeen(region.id)) return;

    ctx.save();
    outlinePath(region);
    ctx.clip();

    ctx.fillStyle = region.accent;
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 12; i++) {
      const px = region.x + 160 + ((i * 487 + index * 97) % (region.w - 320));
      const py = region.y + 160 + ((i * 263 + index * 53) % (region.h - 320));
      if (!inView(px, py)) continue;
      ctx.beginPath();
      ctx.ellipse(px, py, 220, 110, (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (region.decor === 'hills') {
      for (let i = 0; i < 16; i++) {
        const px = region.x + 200 + ((i * 431) % (region.w - 400));
        const py = region.y + 200 + ((i * 317) % (region.h - 400));
        if (!inView(px, py)) continue;
        drawHill(ctx, px, py, 120 + (i % 4) * 40);
      }
    }

    ROADS.filter((road) => road.region === region.id).forEach((road, k) => {
      const mx = (road.from.x + road.to.x) / 2;
      const my = (road.from.y + road.to.y) / 2;
      const bend = (k % 2 ? 1 : -1) * 120;
      const len =
        Math.hypot(road.to.x - road.from.x, road.to.y - road.from.y) || 1;
      const qx = mx + ((road.to.y - road.from.y) / len) * bend;
      const qy = my - ((road.to.x - road.from.x) / len) * bend;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = shade(region.ground, -0.07);
      ctx.lineWidth = 46;
      ctx.beginPath();
      ctx.moveTo(road.from.x, road.from.y);
      ctx.quadraticCurveTo(qx, qy, road.to.x, road.to.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([6, 22]);
      ctx.strokeStyle = shade(region.ground, -0.18);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);
    });

    ctx.restore();

    BAM_TYPES.filter((bam) => bam.region === region.id).forEach((bam) =>
      bam.lairs.forEach((lair) => {
        if (!inView(lair.x, lair.y)) return;
        ctx.fillStyle = 'rgba(40, 30, 50, 0.18)';
        ctx.beginPath();
        ctx.ellipse(lair.x, lair.y, 150, 90, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          drawRock(
            ctx,
            lair.x + Math.cos(a) * 150,
            lair.y + Math.sin(a) * 90,
            0.45,
          );
        }
      }),
    );

    regionDecor(region, index).forEach((d) => {
      if (inView(d.x, d.y)) drawDecor(ctx, region.decor, d);
    });
    regionFallen(region, index).forEach((f) => {
      if (inView(f.x, f.y)) drawFallen(ctx, f, now);
    });

    const river = obstaclesIn(region.id).filter(
      (o) => o.kind === 'river' && inView(o.x, o.y),
    );
    [
      ['#cfe7f5', 16],
      ['#3f7fa8', 0],
    ].forEach(([color, extra]) => {
      ctx.fillStyle = color as string;
      river.forEach((o) => {
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r + (extra as number), 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 3;
    river.forEach((o, k) => {
      ctx.beginPath();
      ctx.moveTo(o.x - 20, o.y + ((now * 30 + k * 13) % 40) - 20);
      ctx.lineTo(o.x + 14, o.y + ((now * 30 + k * 13) % 40) - 20);
      ctx.stroke();
    });
    PORTALS.filter(
      (p) => (p.a === region.id || p.b === region.id) && bridgeAt(p),
    ).forEach((p) => {
      if (!inView(p.x, p.y)) return;
      const a = regionById(p.a);
      const b = regionById(p.b);
      const ang = Math.atan2(
        b.y + b.h / 2 - (a.y + a.h / 2),
        b.x + b.w / 2 - (a.x + a.w / 2),
      );
      const across =
        Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang)) ? 0 : Math.PI / 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(across);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(-120, -46, 240, 92);
      ctx.fillStyle = '#8d6e63';
      for (let k = -110; k < 110; k += 22) ctx.fillRect(k, -40, 18, 80);
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(-120, -50, 240, 8);
      ctx.fillRect(-120, 42, 240, 8);
      ctx.restore();
    });

    obstaclesIn(region.id).forEach((o) => {
      if (o.kind !== 'river' && inView(o.x, o.y))
        drawObstacle(ctx, region.decor, o, now);
    });

    EDGE_TREES.get(region.id)?.forEach((t) => {
      if (inView(t.x, t.y)) drawDarkPine(ctx, t.x, t.y, 0.95);
    });

    if (region.levels) {
      label(
        `${region.name} · Nv ${region.levels[0]}-${region.levels[1]}`,
        cx,
        region.y + 70,
        'rgba(40, 55, 75, 0.55)',
        20,
      );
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

  (
    [
      [-470, -640, '#8d6e63', '#1e6fd9'],
      [-230, -650, '#6d4c41', '#c62828'],
      [60, -640, '#795548', '#f2c94c'],
      [300, -650, '#5d4037', '#3c9a3c'],
      [-480, 480, '#6d4c41', '#3c9a3c'],
      [-240, 490, '#8d6e63', '#7e57c2'],
      [90, 480, '#5d4037', '#1e6fd9'],
    ] as const
  ).forEach(([x, y, wall, roof]) =>
    drawHouse(ctx, tx + x, ty + y, 150, 90, wall, roof),
  );
  (
    [
      [-430, -400],
      [430, -400],
      [-430, 410],
      [430, 410],
      [-160, 410],
      [160, 410],
      [-160, -400],
      [160, -400],
    ] as const
  ).forEach(([x, y]) => drawLamp(ctx, tx + x, ty + y));

  drawTownArena(ctx, now);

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
  ctx.fillRect(tx - 55, ty + 200, 110, 64);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(tx - 65, ty + 180, 130, 22);
  label('AUKSJON', tx, ty + 196, '#ffffff', 12);

  VILLAGERS.forEach((villager) => {
    if (villager.id === 'hjort') {
      if (!game.hasSeen('skumring')) return;
      glow(
        ctx,
        villager.x,
        villager.y,
        70 + Math.sin(now * 2) * 6,
        '#5fe0a0',
        0.35,
      );
      const { top } = drawPose(
        ctx,
        {
          id: 'villager:hjort',
          x: villager.x,
          y: villager.y,
          hp: 1,
          ang: 0,
          sprite: paint('stag', STAG.rows, STAG.palette),
          size: 16 * 5,
        },
        now,
      );
      label(villager.name, villager.x, top - 6, '#5fe0a0', 11);
      return;
    }
    const ang = Math.atan2(game.y - villager.y, game.x - villager.x);
    const { top } = drawPose(
      ctx,
      {
        id: `villager:${villager.id}`,
        x: villager.x,
        y: villager.y,
        hp: 1,
        ang,
        sprite: abakuSprite(
          { ...DEFAULT_LOOKS, color: villager.color },
          {},
          ang,
        ),
        size: 16 * PX,
      },
      now,
    );
    label(villager.name, villager.x, top - 6, '#ffe066', 11);
  });

  TOWN_FOLK.forEach((folk, i) => {
    const at = game.folkAt(i);
    const { top } = drawPose(
      ctx,
      {
        id: `folk:${i}`,
        x: at.x,
        y: at.y,
        hp: 1,
        ang: at.ang,
        sprite: abakuSprite(folkLooks(i), {}, at.ang),
        size: 16 * PX,
      },
      now,
    );
    label(folk.name, at.x, top - 6, '#ffffff', 10);
    if (game.talk?.i === i) drawBubble(at.x, at.y - 58, game.talk.line);
  });

  label('JULEBYEN', tx, ty + 300, '#ffffff', 22);
};

type Ui = (ctx: CanvasRenderingContext2D) => void;
let ui: Ui[] = [];
const later = (fn: Ui) => ui.push(fn);

const text = (
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  color: string,
  size = 12,
) => {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
};

const label = (
  value: string,
  x: number,
  y: number,
  color = '#ffffff',
  size = 12,
) => later((ctx) => text(ctx, value, x, y, color, size));

const nameplate = (
  name: string,
  x: number,
  top: number,
  frac: number | null,
  width: number,
  barColor: string,
  nameColor = '#ffffff',
  size = 11,
) =>
  later((ctx) => {
    text(ctx, name, x, top - 7, nameColor, size);
    if (frac === null) return;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(x - width / 2 - 1, top - 3, width + 2, 6);
    ctx.fillStyle = barColor;
    ctx.fillRect(x - width / 2, top - 2, width * Math.max(0, frac), 4);
  });

const levelColor = (level: number, own: number) => {
  const diff = level - own;
  if (diff >= 5) return '#ff5252';
  if (diff >= 3) return '#ff9f43';
  if (diff >= -2) return '#ffe066';
  if (diff >= -6) return '#7bed9f';
  return '#b0bec5';
};

const disc = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry = rx,
) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
};

const glow = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  disc(ctx, x, y, r);
  ctx.fill();
  ctx.restore();
};

const square = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) => {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x) - size / 2, snap(y) - size / 2, size, size);
};

const burst = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  count: number,
  reach: number,
  colors: string[],
  seed = 0,
  gravity = 0,
) => {
  if (age < 0 || age > 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - age;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + seed + ((i * 7) % 3) * 0.3;
    const d =
      reach * (0.5 + ((i * 13 + seed * 10) % 5) / 8) * (1 - (1 - age) ** 2);
    square(
      ctx,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * 0.8 + gravity * age * age,
      PX * (i % 3 === 0 ? 2 : 1),
      colors[i % colors.length],
    );
  }
  ctx.restore();
};

type Anim = {
  x: number;
  y: number;
  hp: number;
  moving: number;
  bornAt: number;
  hitAt: number;
  charging: boolean;
  releaseAt: number;
  atk?: number;
  atkAt: number;
  atkSk?: string;
  lvl?: number;
  levelAt: number;
  trail: { x: number; y: number }[];
  seen: number;
};

const anims = new Map<string, Anim>();

const track = (
  id: string,
  x: number,
  y: number,
  hp: number,
  now: number,
  charging = false,
) => {
  let a = anims.get(id);
  if (!a || now - a.seen > 1) {
    a = {
      x,
      y,
      hp,
      moving: 0,
      bornAt: a ? now : -9,
      hitAt: -9,
      charging: false,
      releaseAt: -9,
      atkAt: -9,
      levelAt: -9,
      trail: [],
      seen: now,
    };
    anims.set(id, a);
  }
  const step = Math.hypot(x - a.x, y - a.y);
  a.moving =
    step > 0.25 ? Math.min(1, a.moving + 0.2) : Math.max(0, a.moving - 0.1);
  if (hp < a.hp - 0.5) a.hitAt = now;
  if (a.charging && !charging) a.releaseAt = now;
  a.charging = charging;
  a.trail = [{ x, y }, ...a.trail].slice(0, 6);
  a.x = x;
  a.y = y;
  a.hp = hp;
  a.seen = now;
  return a;
};

type Pose = {
  id: string;
  x: number;
  y: number;
  hp: number;
  ang: number;
  sprite: HTMLCanvasElement;
  size: number;
  side?: boolean;
  hover?: boolean;
  alpha?: number;
  lying?: boolean;
};

const drawPose = (
  ctx: CanvasRenderingContext2D,
  p: Pose,
  now: number,
  windup = 0,
  lunge = 0,
  tracked?: Anim,
) => {
  const charging = windup > 0;
  const a = tracked ?? track(p.id, p.x, p.y, p.hp, now, charging);
  const tense = Math.max(0, (windup - 0.6) / 0.4);
  const s = p.size;
  const phase = (hashId(p.id) % 100) / 10;
  const grow = Math.min(1, (now - a.bornAt) / 0.3);
  const feet = p.y + s * 0.45;

  ctx.fillStyle = 'rgba(10, 20, 40, 0.28)';
  disc(ctx, snap(p.x), snap(feet), s * (p.hover ? 0.22 : 0.3), s * 0.07);
  ctx.fill();

  let ox = 0;
  let oy = 0;
  let sx = 1;
  let sy = 1;
  if (p.lying) {
    sy = 1;
  } else if (p.hover) {
    oy -= s * 0.12 + Math.sin(now * 3 + phase) * PX;
  } else if (a.moving > 0) {
    const hop = Math.abs(Math.sin(now * 11 + phase));
    oy -= hop * Math.max(PX, s * 0.05) * a.moving;
    sy = 1 - (1 - hop) * 0.06 * a.moving;
    sx = 2 - sy;
  } else {
    sy = 1 + Math.sin(now * 2.5 + phase) * 0.025;
  }
  if (charging) {
    sx *= 1 + 0.08 * windup;
    sy *= 1 - 0.08 * windup;
    ox += Math.sin(now * 55) * PX * 0.6 * tense;
  }
  const release = Math.max(lunge, 1 - (now - a.releaseAt) / 0.22);
  if (release > 0) {
    const push = Math.sin(release * Math.PI) * s * 0.14;
    ox += Math.cos(p.ang) * push;
    oy += Math.sin(p.ang) * push;
    sx *= 0.94;
    sy *= 1.06;
  }
  const hit = 1 - (now - a.hitAt) / 0.16;
  if (hit > 0) ox += Math.sin(now * 80) * PX * hit;

  const w = s * sx * grow;
  const h = s * sy * grow;
  ctx.save();
  ctx.globalAlpha = p.alpha ?? 1;
  ctx.translate(snap(p.x + ox), snap(feet + oy));
  if (p.lying) ctx.rotate(-Math.PI / 2);
  if (p.side && Math.cos(p.ang) < 0) ctx.scale(-1, 1);
  ctx.drawImage(p.sprite, -w / 2, -h, w, h);
  if (hit > 0) {
    ctx.globalAlpha = Math.min(1, hit * 1.2) * (p.alpha ?? 1);
    ctx.drawImage(silhouette(p.sprite, '#ffffff'), -w / 2, -h, w, h);
  } else if (tense > 0) {
    ctx.globalAlpha = tense * (0.12 + 0.1 * Math.sin(now * 16));
    ctx.drawImage(silhouette(p.sprite, '#ff3b30'), -w / 2, -h, w, h);
  }
  ctx.restore();
  return { a, top: feet + oy - h };
};

const SPAWN_SNOW = ['#ffffff', '#cfe7f5', '#9fd8f3'];

type Look = {
  sprite: HTMLCanvasElement;
  size: number;
  name: string;
  barColor: string;
  barWidth: number;
  side?: boolean;
  hover?: boolean;
  important?: boolean;
};

const OWL: Art = {
  rows: [
    '................',
    '...k........k...',
    '...kk......kk...',
    '....kbbbbbbk....',
    '...kbbbbbbbbk...',
    '..kbwwwbbwwwbk..',
    '..kbwykbbkywbk..',
    '..kbwwwbbwwwbk..',
    '..kbbbbnnbbbbk..',
    '..kbblbnnblbbk..',
    '..kbllllllllbk..',
    '..kbllllllllbk..',
    '...kbllllllbk...',
    '...kbbllllbbk...',
    '....kkbbbbkk....',
    '.....n.n.n.n....',
  ],
  palette: {
    k: '#141018',
    b: '#6a5acd',
    w: '#e8f0ff',
    y: '#ffe27a',
    l: '#9fd8f3',
    n: '#f2c94c',
  },
};

/** The miniboss guarding the first room of a hard mode raid */
const miniLook = (raid: Raid, name: string, e: Enemy): Look => {
  const base = {
    name: `${name} (${e.lvl})`,
    barWidth: 140,
    important: true,
  };
  if (raid.kind === 'mecha')
    return {
      ...base,
      sprite: mechaSprite('#4fa3ff'),
      size: 16 * 5,
      barColor: '#4fa3ff',
    };
  if (raid.kind === 'troll')
    return {
      ...base,
      sprite: paint(
        'steinvokter',
        MOB_ART.julegolem.rows,
        MOB_ART.julegolem.palette,
      ),
      size: 16 * 6,
      barColor: '#9e9e9e',
    };
  if (raid.kind === 'redet')
    return {
      ...base,
      sprite: paint('eagle-guard', EAGLE.rows, {
        ...EAGLE.palette,
        f: '#8d6e63',
        F: '#bcaaa4',
        i: '#8d6e63',
        I: '#bcaaa4',
      }),
      size: 16 * 6,
      barColor: '#bcaaa4',
      hover: true,
    };
  if (raid.kind === 'hjort')
    return {
      ...base,
      sprite: paint('owl', OWL.rows, OWL.palette),
      size: 16 * 6,
      barColor: '#b77bff',
      hover: true,
    };
  return {
    ...base,
    sprite: dragonSprite('frost'),
    size: 20 * 3.5,
    barColor: '#7fd8ff',
    hover: true,
  };
};

const enemyLook = (e: Enemy, game: Game): Look => {
  const raid = game.raid;
  const name =
    e.displayName ?? (e.kind === 'boss' ? 'Boss' : MOB_TYPES[e.kind].name);
  if (e.bam) {
    return {
      sprite: paint(
        `bam:${e.bam.id}`,
        BAM_ART[e.bam.id].rows,
        BAM_ART[e.bam.id].palette,
      ),
      size: 16 * 7,
      name: `${e.bam.name} (${e.lvl})`,
      barColor: '#f2c94c',
      barWidth: 120,
      side: SIDE_VIEW.has(e.bam.id),
      important: true,
    };
  }
  if (e.variant === 'dragon') {
    const kind = e.dragon ?? 'frost';
    return {
      sprite: dragonSprite(kind),
      size: 20 * (e.scale ?? 5),
      name: `${name} (${e.lvl})`,
      barColor: DRAGONS[kind].accent,
      barWidth: 100,
      hover: true,
      important: true,
    };
  }
  if (e.variant === 'seal') {
    return {
      sprite: sealSprite(e.dragon ?? 'frost'),
      size: 16 * 4,
      name,
      barColor: DRAGONS[e.dragon ?? 'frost'].accent,
      barWidth: 70,
      hover: true,
      important: true,
    };
  }
  if (e.variant === 'goblin') {
    return {
      sprite: paint('goblin', MOB_ART.trollunge.rows, {
        ...MOB_ART.trollunge.palette,
        g: '#a0453a',
        d: '#5a2420',
        N: '#ff7043',
        b: '#11151a',
      }),
      size: 16 * 4,
      name,
      barColor: '#ff7043',
      barWidth: 60,
      important: true,
    };
  }
  if (e.variant === 'turret') {
    return {
      sprite: paint('turret', TURRET.rows, TURRET.palette),
      size: 16 * 3,
      name,
      barColor: '#ffb74d',
      barWidth: 54,
      important: true,
    };
  }
  if (e.variant === 'core') {
    return {
      sprite: paint('core', CORE.rows, CORE.palette),
      size: 16 * 3.5,
      name,
      barColor: '#ff7043',
      barWidth: 60,
      hover: true,
      important: true,
    };
  }
  if (e.variant === 'cub') {
    const fire = e.element === 'glod';
    return {
      sprite: paint(`cub:${e.element}`, MOB_ART.frostvarg.rows, {
        ...MOB_ART.frostvarg.palette,
        w: fire ? '#ffd0a8' : '#e0f7ff',
        l: fire ? '#ff8a3d' : '#7fd8ff',
        d: fire ? '#b23c17' : '#2c7be5',
        K: fire ? '#ffd54f' : '#e0f7ff',
      }),
      size: 16 * 4,
      name,
      barColor: fire ? '#ff7043' : '#7fd8ff',
      barWidth: 80,
      side: true,
      important: true,
    };
  }
  if (e.variant === 'iceblock') {
    return {
      sprite: sealSprite('frost'),
      size: 16 * 4,
      name,
      barColor: '#7fd8ff',
      barWidth: 80,
      important: true,
    };
  }
  if (e.variant === 'crystal') {
    const color = e.crystal ?? 0;
    return {
      sprite: sealSprite((['aurora', 'frost', 'storm'] as const)[color]),
      size: 16 * 4,
      name,
      barColor: HJORT_COLORS[color],
      barWidth: 80,
      hover: true,
      important: true,
    };
  }
  if (e.variant === 'mecha-bot') {
    const core = name.includes('Laser')
      ? '#ff4d4d'
      : name.includes('Drill')
        ? '#ffb74d'
        : '#4fa3ff';
    return {
      sprite: mechaSprite(core),
      size: 16 * 4.4,
      name: `${name} (${e.lvl})`,
      barColor: '#ff4d6d',
      barWidth: 80,
      important: true,
    };
  }
  if (e.kind === 'boss' && raid && raid.hm?.room === 'mini' && e === raid.boss)
    return miniLook(raid, name, e);
  if (e.kind === 'boss' && raid) {
    const enraged = raid.boss.enraged;
    if (raid.kind === 'redet')
      return {
        sprite: paint('eagle', EAGLE.rows, EAGLE.palette),
        size: 16 * 9,
        name: `${name} (${e.lvl})`,
        barColor: enraged ? '#ff4d4d' : '#ff7043',
        barWidth: 160,
        hover: true,
        important: true,
      };
    if (isDragonRaid(raid.kind)) {
      return {
        sprite: vinterdragenSprite(),
        size: 20 * 7.5,
        name: `${name} (${e.lvl})`,
        barColor: enraged ? '#ff4d6d' : '#7fd8ff',
        barWidth: 160,
        hover: true,
        important: true,
      };
    }
    if (raid.bakeri) {
      const stage = raid.bakeri.stage;
      const art =
        stage === 2
          ? OVEN
          : stage === 1
            ? {
                rows: MOB_ART.pepperkake.rows,
                palette: {
                  ...MOB_ART.pepperkake.palette,
                  b: '#f4d6e4',
                  w: '#ff7eb6',
                  r: '#7fd8ff',
                },
              }
            : MOB_ART.pepperkake;
      return {
        sprite: paint(`bakeri:${stage}`, art.rows, art.palette),
        size: 16 * (stage === 2 ? 7 : 6),
        name: `${name} (${e.lvl})`,
        barColor: '#c98a4b',
        barWidth: 140,
        important: true,
      };
    }
    if (raid.kind === 'troll') {
      return {
        sprite: paint('trollking', TROLL_KING.rows, TROLL_KING.palette),
        size: 24 * 5.5,
        name: `${name} (${e.lvl})`,
        barColor: enraged ? '#ff4d4d' : '#8bc34a',
        barWidth: 150,
        important: true,
      };
    }
    if (raid.kind === 'hjort') {
      return {
        sprite: paint('stag', STAG.rows, STAG.palette),
        size: 16 * 8,
        name: `${name} (${e.lvl})`,
        barColor: '#5fe0a0',
        barWidth: 150,
        important: true,
      };
    }
    if (raid.kind === 'mecha') {
      return {
        sprite: mechaSprite(enraged ? '#ff2a2a' : '#ff4d4d'),
        size: 16 * 7,
        name: `${name} (${e.lvl})`,
        barColor: '#ff7043',
        barWidth: 140,
        important: true,
      };
    }
    return {
      sprite: abakuSprite(
        { ...DEFAULT_LOOKS, accessory: 'none' },
        {},
        e.ang,
        true,
      ),
      size: 16 * 6.5,
      name: `${name} (${e.lvl})`,
      barColor: enraged ? '#ff4d4d' : '#c792ea',
      barWidth: 140,
      important: true,
    };
  }
  const kind = e.kind as MobKind;
  const art = MOB_ART[kind];
  return {
    sprite: paint(`mob:${kind}`, art.rows, art.palette),
    size: 16 * PX * (e.scale ?? 1),
    name: `${name} (${e.lvl})`,
    barColor: '#e53935',
    barWidth: 36 * Math.min(2, e.scale ?? 1),
    side: SIDE_VIEW.has(kind),
    hover: HOVERING.has(kind),
    important: Boolean(e.gate),
  };
};

const drawEnemy = (
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  look: Look,
  game: Game,
  now: number,
  windup: number,
) => {
  const raid = game.raid;
  const boss = e.kind === 'boss' && raid ? raid.boss : null;
  const s = look.size;
  if (boss?.enraged) {
    glow(ctx, e.x, e.y, s * 0.7 + Math.sin(now * 6) * 6, '#ff2a2a', 0.45);
  }
  if (boss && raid?.kind === 'mecha') {
    glow(ctx, e.x, e.y, s * 0.75 + Math.sin(now * 5) * 6, '#ff7043', 0.35);
  }
  if (boss && raid?.hjort) {
    const color = HJORT_COLORS[Math.floor(now * 0.8) % HJORT_COLORS.length];
    const power = Math.min(0.7, 0.3 + raid.hjort.stacks * 0.05);
    glow(ctx, e.x, e.y, s * 0.7 + Math.sin(now * 3) * 8, color, power);
  }
  if (e.bam && (e.engagedUntil ?? 0) > now) {
    glow(ctx, e.x, e.y, s * 0.9, e.bam.color, 0.4);
  }
  if (e.variant === 'seal' || e.variant === 'core' || e.variant === 'goblin') {
    glow(
      ctx,
      e.x,
      e.y + s * 0.2,
      s * 0.8,
      look.barColor,
      0.3 + Math.sin(now * 4) * 0.1,
    );
  }
  const { top } = drawPose(
    ctx,
    {
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      ang: e.ang,
      sprite: look.sprite,
      size: s,
      side: look.side,
      hover: look.hover,
      alpha: now < e.stunnedUntil ? 0.7 : 1,
    },
    now,
    windup,
  );
  if (now < e.stunnedUntil || (boss && now < boss.staggeredUntil)) {
    for (let i = 0; i < 3; i++) {
      const a = now * 5 + (i * Math.PI * 2) / 3;
      square(
        ctx,
        e.x + Math.cos(a) * s * 0.3,
        top - PX * 2 + Math.sin(a) * PX * 2,
        PX * 2,
        '#f2c94c',
      );
    }
  }
  if (boss?.invuln) {
    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(now * 6) * 0.08;
    ctx.fillStyle = raid?.kind === 'troll' ? '#8bc34a' : '#7fd8ff';
    disc(ctx, e.x, e.y, s * 0.62);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = PX;
    ctx.stroke();
    ctx.restore();
  }
  const marks = [
    now < (e.exposedUntil ?? 0) && 'svekket',
    now < (e.frostbiteUntil ?? 0) && 'forfryst',
    now < (e.shredUntil ?? 0) && `rustning −${(e.shred ?? 0) * 3}%`,
  ].filter(Boolean);
  if (marks.length) {
    later((c) =>
      text(
        c,
        `▼ ${marks.join(' · ')}`,
        e.x,
        top - (boss ? 6 : 20),
        '#c792ea',
        11,
      ),
    );
  }
  if (boss) return;
  const near = Math.hypot(e.x - game.x, e.y - game.y) < 260;
  const hurt = e.hp < e.maxHp;
  if (!look.important && !near && !hurt) return;
  nameplate(
    look.name,
    e.x,
    top - 2,
    hurt || look.important ? e.hp / e.maxHp : null,
    look.barWidth,
    look.barColor,
    e.kind === 'boss' ? '#ffffff' : levelColor(e.lvl, game.c.level),
    look.important ? 13 : 11,
  );
};

const upgradeGlow = (upgrade = 0) =>
  Math.max(0, Math.min(1, (upgrade - 5) / (MAX_UPGRADE - 5)));

const SWING_TIME = 0.24;

const ULT_END = ULT_HITS[ULT_HITS.length - 1][0] + 0.3;

const ultTime = (cls: Cls, a: Anim, now: number) => {
  const t = now - a.atkAt;
  return cls === 'damage' && a.atkSk === 'ult' && t >= 0 && t < ULT_END
    ? t
    : null;
};

const HEAVY_END = STORHUGG_WINDUP + 0.45;
const HEAVY_R = 160;
const HEAVY_ARC = 1.05;

const heavyTime = (a: Anim, now: number) => {
  const t = now - a.atkAt;
  return a.atkSk === 'storhugg' && t >= 0 && t < HEAVY_END ? t : null;
};

/** Storhugg: a wedge fills up while charging (red only if it can hit you), then the ground splits */
const drawHeavy = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  t: number,
  front: boolean,
  hostile: boolean,
) => {
  const from = p.ang - HEAVY_ARC;
  const to = p.ang + HEAVY_ARC;
  const color = hostile ? '#ff5252' : '#ffd54f';
  if (t < STORHUGG_WINDUP) {
    if (front) return;
    const charge = t / STORHUGG_WINDUP;
    ctx.save();
    ctx.globalAlpha = 0.12 + charge * 0.1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, HEAVY_R, from, to);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.25 + charge * 0.3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, HEAVY_R * charge, from, to);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = color;
    ctx.lineWidth = PX;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, HEAVY_R, from, to);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    glow(ctx, p.x, p.y - 20, 18 + charge * 30, color, 0.3 + charge * 0.5);
    burst(ctx, p.x, p.y - 20, 1 - charge, 10, 60, [color, '#ffffff'], 5);
    return;
  }
  if (!front) return;
  const age = (t - STORHUGG_WINDUP) / (HEAVY_END - STORHUGG_WINDUP);
  ctx.save();
  ctx.globalAlpha = 0.9 * (1 - age);
  ctx.fillStyle = age < 0.12 ? '#ffffff' : '#c62828';
  ctx.beginPath();
  ctx.arc(p.x, p.y, HEAVY_R, from, to);
  ctx.arc(p.x, p.y, HEAVY_R * 0.3, to, from, true);
  ctx.fill();
  ctx.strokeStyle = '#3e0000';
  ctx.lineWidth = PX * 2;
  ctx.globalAlpha = 1 - age;
  for (let i = 0; i < 5; i++) {
    const a = from + ((i + 0.5) / 5) * HEAVY_ARC * 2;
    const length = HEAVY_R * (0.7 + 0.3 * Math.sin(i * 2.3));
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    for (let k = 1; k <= 4; k++) {
      const d = (length * k) / 4;
      const wobble = (k % 2 ? 1 : -1) * 6;
      ctx.lineTo(
        p.x + Math.cos(a) * d - Math.sin(a) * wobble,
        p.y + Math.sin(a) * d + Math.cos(a) * wobble,
      );
    }
    ctx.stroke();
  }
  ctx.restore();
  const hx = p.x + Math.cos(p.ang) * HEAVY_R * 0.55;
  const hy = p.y + Math.sin(p.ang) * HEAVY_R * 0.55;
  glow(ctx, hx, hy, 70, '#ff5252', 0.6 * (1 - age));
  burst(ctx, hx, hy, age, 24, 110, ['#ff5252', '#ffffff', '#8b0000'], 2, 20);
};

const drawUlt = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  t: number,
  front: boolean,
) => {
  if (t < ULT_WINDUP) {
    if (front) return;
    const charge = t / ULT_WINDUP;
    glow(ctx, p.x, p.y, 24 + charge * 40, '#ffd54f', 0.3 + charge * 0.5);
    ctx.save();
    ctx.globalAlpha = 0.4 + charge * 0.5;
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = PX;
    disc(
      ctx,
      p.x,
      p.y + 14,
      70 * (1 - charge) + 18,
      (70 * (1 - charge) + 18) * 0.4,
    );
    ctx.stroke();
    ctx.restore();
    burst(ctx, p.x, p.y, 1 - charge, 12, 70, ['#ffd54f', '#ffffff'], 3);
    return;
  }
  if (!front) return;
  ULT_HITS.forEach(([at], i) => {
    const age = (t - at) / 0.18;
    if (age < 0 || age > 1) return;
    const last = i === ULT_HITS.length - 1;
    const r = last ? 170 : 140;
    const side = i % 2 ? -1 : 1;
    const from = p.ang - side * 1.3;
    const to = from + side * 2.6 * Math.min(1, age * 2.5);
    ctx.save();
    ctx.globalAlpha = 0.9 * (1 - age);
    ctx.fillStyle = age < 0.15 ? '#ffffff' : last ? '#ffb300' : '#ffd54f';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, from, to, side < 0);
    ctx.arc(p.x, p.y, r * 0.45, to, from, side > 0);
    ctx.fill();
    ctx.strokeStyle = '#a15c00';
    ctx.lineWidth = PX;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, from, to, side < 0);
    ctx.stroke();
    ctx.restore();
  });
};

const weaponPose = (cls: Cls, a: Anim, now: number, block: boolean) => {
  const heavy = heavyTime(a, now);
  if (heavy !== null) {
    if (heavy < STORHUGG_WINDUP) {
      const lift = (heavy / STORHUGG_WINDUP) ** 0.6;
      return { turn: 0.9 - lift * 3.5, reach: 4 };
    }
    const slam = Math.min(1, (heavy - STORHUGG_WINDUP) / 0.08);
    return { turn: -2.6 + slam * 2.6, reach: 4 + slam * 12 };
  }
  if (a.atkSk === 'kampform' && now - a.atkAt < 0.6) {
    return { turn: -Math.PI / 2, reach: 6 };
  }
  const ult = ultTime(cls, a, now);
  if (ult !== null) {
    if (ult < ULT_WINDUP)
      return { turn: -2.4 * (ult / ULT_WINDUP) ** 0.5, reach: 4 };
    const i = ULT_HITS.findLastIndex(([at]) => ult >= at);
    const swing = Math.min(1, (ult - ULT_HITS[i][0]) / 0.1);
    const side = i % 2 ? -1 : 1;
    return { turn: side * (-1.3 + swing * 2.6), reach: 10 };
  }
  const t = (now - a.atkAt) / SWING_TIME;
  const active = t >= 0 && t < 1;
  const ease = 1 - (1 - Math.min(1, t)) ** 3;
  if (cls === 'damage') {
    if (!active) return { turn: 0.9, reach: 6 };
    if (a.atkSk === 'spin') return { turn: 0.9 + ease * Math.PI * 2, reach: 8 };
    if (a.atkSk === 'secondary') return { turn: Math.PI / 2, reach: 4 };
    if (a.atkSk === 'ult') return { turn: -2 + ease * 4, reach: 12 };
    return { turn: -1.4 + ease * 2.6, reach: 8 };
  }
  if (cls === 'tank') {
    const bash = active ? Math.sin(t * Math.PI) * 12 : 0;
    return { turn: 0, reach: (block ? 18 : 12) + bash };
  }
  if (!active) return { turn: 0.6, reach: 2 };
  return {
    turn: 0.6 - Math.sin(t * Math.PI) * 0.6,
    reach: 2 + Math.sin(t * Math.PI) * 8,
  };
};

const drawWeapon = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  a: Anim,
  x: number,
  y: number,
  now: number,
) => {
  const sprite = weaponSprite(p.cls, p.gear.weapon);
  const { turn, reach } = weaponPose(p.cls, a, now, p.block);
  const glowAmount = upgradeGlow(p.weaponUpgrade);
  const t = (now - a.atkAt) / SWING_TIME;
  ctx.save();
  ctx.translate(snap(x), snap(y));
  ctx.rotate(p.ang + turn);
  if (
    p.cls === 'damage' &&
    t >= 0 &&
    t < 1 &&
    a.atkSk !== 'spin' &&
    a.atkSk !== 'secondary' &&
    a.atkSk !== 'storhugg' &&
    a.atkSk !== 'kampform'
  ) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(0, 0, reach + sprite.width * PX, -1.2, 0);
    ctx.arc(0, 0, reach + 8, 0, -1.2, true);
    ctx.fill();
  }
  const w = sprite.width * PX;
  const h = sprite.height * PX;
  ctx.drawImage(sprite, reach, -h / 2, w, h);
  const tipX = reach + w - PX * 2;
  if (glowAmount > 0) {
    glow(
      ctx,
      tipX,
      0,
      10 + glowAmount * 14,
      'rgba(255, 230, 140, 1)',
      0.3 + glowAmount * 0.4,
    );
  }
  if (p.cls === 'healer' && t >= 0 && t < 1) {
    glow(ctx, tipX, 0, 22, '#69f0ae', 1 - t);
    burst(ctx, tipX, 0, t, 6, 18, ['#ffffff', '#69f0ae'], a.atkAt);
  }
  ctx.restore();
  if (p.block && p.cls === 'tank') {
    ctx.save();
    ctx.strokeStyle = 'rgba(159, 216, 243, 0.75)';
    ctx.lineWidth = PX;
    ctx.beginPath();
    ctx.arc(x, y, 34, p.ang - 1.13, p.ang + 1.13);
    ctx.stroke();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#9fd8f3';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 34, p.ang - 1.13, p.ang + 1.13);
    ctx.fill();
    ctx.restore();
  }
};

const TEAM_COLORS = ['#ff5252', '#4f8dff'];

const drawPlayer = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  isMe: boolean,
  now: number,
  team?: number,
  hostile = false,
) => {
  const id = `p:${p.id}`;
  const size = 16 * PX;
  const sprite = abakuSprite(lookOf(p), p.gear, p.ang);
  const a = track(id, p.x, p.y, p.hp, now);
  if (p.atk !== undefined && a.atk !== p.atk) {
    if (a.atk !== undefined) {
      a.atkAt = now;
      a.atkSk = p.sk;
    }
    a.atk = p.atk;
  }
  if (a.lvl !== undefined && p.lvl > a.lvl) a.levelAt = now;
  a.lvl = p.lvl;

  if (!p.dead && p.dodge) {
    ctx.save();
    a.trail.slice(1, 5).forEach((spot, i) => {
      ctx.globalAlpha = 0.3 - i * 0.07;
      ctx.drawImage(
        silhouette(sprite, '#9fd8f3'),
        snap(spot.x - size / 2),
        snap(spot.y - size / 2),
        size,
        size,
      );
    });
    ctx.restore();
  }
  if (p.thrall) {
    glow(
      ctx,
      p.thrall.x,
      p.thrall.y,
      60,
      '#69f0ae',
      0.35 + Math.sin(now * 4) * 0.1,
    );
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#69f0ae';
    ctx.lineWidth = PX;
    disc(ctx, p.thrall.x, p.thrall.y + 20, 250, 250 * 0.35);
    ctx.stroke();
    ctx.restore();
    drawPose(
      ctx,
      {
        id: `thrall:${p.id}`,
        x: p.thrall.x,
        y: p.thrall.y,
        hp: 1,
        ang: 0,
        sprite: paint('thrall', THRALL.rows, THRALL.palette),
        size: 16 * PX * 1.2,
        hover: true,
      },
      now,
    );
  }
  if (p.dp && !p.dead) {
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(now * 5) * 0.05;
    ctx.fillStyle = '#ffe066';
    disc(ctx, p.x, p.y, 300);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = PX;
    ctx.stroke();
    ctx.restore();
    glow(ctx, p.x, p.y, 40, '#fff3b0', 0.6);
  }
  if (p.stun && !p.dead) {
    for (let i = 0; i < 3; i++) {
      const a = now * 5 + (i * Math.PI * 2) / 3;
      square(
        ctx,
        p.x + Math.cos(a) * 16,
        p.y - 46 + Math.sin(a) * 5,
        PX,
        '#ffe066',
      );
    }
  }
  if (p.heat && !p.dead) {
    text(ctx, `${p.heat}`, p.x + 22, p.y - 40, '#ff7043', 14);
  }
  if (p.frost && !p.dead) {
    glow(ctx, p.x, p.y, 34, '#9fe7ff', 0.55);
    for (let i = 0; i < 3; i++) {
      const a = now * 1.5 + (i * Math.PI * 2) / 3;
      square(
        ctx,
        p.x + Math.cos(a) * 18,
        p.y - 6 + Math.sin(a) * 8,
        PX,
        '#e6fbff',
      );
    }
  }
  if (p.bless && !p.dead) {
    for (let i = 0; i < 4; i++) {
      const a = now * 2 + (i * Math.PI) / 2;
      square(
        ctx,
        p.x + Math.cos(a) * 20,
        p.y - 10 + Math.sin(a) * 8 - ((now * 20 + i * 7) % 14),
        PX,
        i % 2 ? '#ffe066' : '#ffffff',
      );
    }
  }
  const glowAmount = p.dead ? 0 : upgradeGlow(p.weaponUpgrade);
  if (glowAmount > 0) {
    glow(
      ctx,
      p.x,
      p.y,
      24 + glowAmount * 18,
      'rgba(255, 220, 120, 1)',
      0.15 + glowAmount * 0.25,
    );
  }
  const lunge =
    (a.atkSk === 'ult' && p.cls === 'damage') ||
    a.atkSk === 'storhugg' ||
    a.atkSk === 'kampform'
      ? 0
      : 1 - (now - a.atkAt) / SWING_TIME;
  const ult = p.dead ? null : ultTime(p.cls, a, now);
  if (ult !== null) drawUlt(ctx, p, ult, false);
  const heavy = p.dead ? null : heavyTime(a, now);
  if (heavy !== null) drawHeavy(ctx, p, heavy, false, hostile);
  if (team !== undefined) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = TEAM_COLORS[team];
    ctx.lineWidth = PX * 2;
    disc(ctx, snap(p.x), snap(p.y + size * 0.45), size * 0.45, size * 0.16);
    ctx.stroke();
    ctx.restore();
  }
  const behind = !p.dead && Math.sin(p.ang) < -0.3;
  if (behind) drawWeapon(ctx, p, a, p.x, p.y + 4, now);
  const { top } = drawPose(
    ctx,
    {
      id,
      x: p.x,
      y: p.y,
      hp: p.hp,
      ang: p.ang,
      sprite,
      size,
      alpha: p.dead ? 0.55 : p.dodge ? 0.65 : 1,
      lying: p.dead,
    },
    now,
    0,
    lunge > 0 && lunge <= 1 ? lunge : 0,
    a,
  );
  if (!p.dead && !behind) drawWeapon(ctx, p, a, p.x, p.y + 4, now);
  if (ult !== null) drawUlt(ctx, p, ult, true);
  if (heavy !== null) drawHeavy(ctx, p, heavy, true, hostile);
  if (!p.dead && (p.weaponUpgrade ?? 0) >= MAX_UPGRADE) {
    for (let i = 0; i < 3; i++) {
      const ang = now * 3.4 + (i * Math.PI * 2) / 3;
      square(
        ctx,
        p.x + Math.cos(ang) * 24,
        p.y + Math.sin(ang) * 15,
        PX,
        '#ffec96',
      );
    }
  }
  const levelAge = (now - a.levelAt) / 1.6;
  if (levelAge >= 0 && levelAge < 1) {
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - levelAge);
    const beam = ctx.createLinearGradient(0, p.y - 120, 0, p.y + 20);
    beam.addColorStop(0, 'rgba(255, 236, 150, 0)');
    beam.addColorStop(1, 'rgba(255, 236, 150, 1)');
    ctx.fillStyle = beam;
    ctx.fillRect(p.x - 16, p.y - 120, 32, 140);
    ctx.restore();
    burst(
      ctx,
      p.x,
      p.y,
      levelAge,
      14,
      60,
      ['#ffe066', '#ffffff', '#f2c94c'],
      1,
      -30,
    );
    label(`NIVÅ ${p.lvl}!`, p.x, p.y - 60 - levelAge * 30, '#ffe066', 16);
  }
  const color =
    team !== undefined ? TEAM_COLORS[team] : isMe ? '#fff7a8' : '#ffffff';
  nameplate(
    `${p.name} (${p.lvl})`,
    p.x,
    top - 2,
    p.dead ? null : p.hp / p.maxHp,
    40,
    team !== undefined ? TEAM_COLORS[team] : '#4caf50',
    color,
    12,
  );
};

const drawBag = (ctx: CanvasRenderingContext2D, bag: Bag, now: number) => {
  const bob = Math.abs(Math.sin(now * 3 + bag.x)) * PX * 2;
  if (bag.item) {
    glow(
      ctx,
      bag.x,
      bag.y,
      26,
      RARITY_COLORS[bag.item.rarity],
      0.45 + Math.sin(now * 4) * 0.15,
    );
  }
  ctx.fillStyle = 'rgba(10, 20, 40, 0.28)';
  disc(ctx, bag.x, bag.y + 12, 11, 3);
  ctx.fill();
  const y = bag.y - bob;
  ctx.fillStyle = '#8d5524';
  disc(ctx, bag.x, y + 2, 11);
  ctx.fill();
  ctx.fillRect(bag.x - 4, y - 14, 8, 6);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(bag.x - 6, y - 9, 12, 3);
  if (bag.gold) square(ctx, bag.x + 8, y + 8, PX * 2, '#f2c94c');
  if (Math.sin(now * 2 + bag.y) > 0.9)
    square(ctx, bag.x - 8, y - 6, PX, '#ffffff');
};

const drawBubble = (x: number, y: number, value: string) =>
  later((ctx) => {
    const words = value.split(' ');
    const lines = words.reduce<string[]>((rows, word) => {
      const last = rows[rows.length - 1];
      if (last !== undefined && `${last} ${word}`.length <= 34)
        rows[rows.length - 1] = `${last} ${word}`;
      else rows.push(word);
      return rows;
    }, []);
    if (lines.length > 3) lines.splice(3, lines.length, `${lines[2]}…`);
    ctx.font = '12px sans-serif';
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 14;
    const height = lines.length * 15 + 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - height - 2, width, height, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 2.5);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x + 5, y - 2.5);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.textAlign = 'center';
    lines.forEach((line, n) => ctx.fillText(line, x, y - height + 11 + n * 15));
  });

const teleShape = (ctx: CanvasRenderingContext2D, t: Telegraph, grow = 1) => {
  ctx.beginPath();
  if (t.shape === 'circle') {
    ctx.arc(t.x, t.y, t.r * grow, 0, Math.PI * 2);
  } else if (t.shape === 'square') {
    ctx.rect(
      t.x - t.r * grow,
      t.y - t.r * grow,
      t.r * 2 * grow,
      t.r * 2 * grow,
    );
  } else if (t.shape === 'ring') {
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.arc(t.x, t.y, t.r - (t.r - t.r2) * grow, 0, Math.PI * 2, true);
  } else if (t.shape === 'arc') {
    const from = t.ang - t.arc / 2;
    const to = t.ang + t.arc / 2;
    ctx.arc(t.x, t.y, t.r2 + (t.r - t.r2) * grow, from, to);
    ctx.arc(t.x, t.y, t.r2, to, from, true);
    ctx.closePath();
  } else if (t.shape === 'wave') {
    const points = wavePoints(t, grow);
    const side = (sign: number) =>
      points.map((p, i) => {
        const next = points[Math.min(i + 1, points.length - 1)];
        const prev = points[Math.max(i - 1, 0)];
        const a = Math.atan2(next.y - prev.y, next.x - prev.x);
        return {
          x: p.x - Math.sin(a) * (t.w / 2) * sign,
          y: p.y + Math.cos(a) * (t.w / 2) * sign,
        };
      });
    [...side(1), ...side(-1).reverse()].forEach((p, i) =>
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y),
    );
    ctx.closePath();
  } else if (t.shape === 'line') {
    const c = Math.cos(t.ang);
    const s = Math.sin(t.ang);
    const hw = t.w / 2;
    const len = t.r * grow;
    ctx.moveTo(t.x - s * hw, t.y + c * hw);
    ctx.lineTo(t.x - s * hw + c * len, t.y + c * hw + s * len);
    ctx.lineTo(t.x + s * hw + c * len, t.y - c * hw + s * len);
    ctx.lineTo(t.x + s * hw, t.y - c * hw);
    ctx.closePath();
  } else {
    ctx.moveTo(t.x, t.y);
    ctx.arc(t.x, t.y, t.r * grow, t.ang - t.arc / 2, t.ang + t.arc / 2);
    ctx.closePath();
  }
};

const drawTelegraph = (
  ctx: CanvasRenderingContext2D,
  t: Telegraph,
  now: number,
) => {
  if (now < t.start) {
    if (t.follow !== undefined) {
      ctx.strokeStyle = 'rgba(140, 255, 120, 0.55)';
      ctx.lineWidth = PX;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  const p = Math.max(0, Math.min(1, (now - t.start) / (t.end - t.start)));
  const rgb = t.toxic
    ? '255, 196, 0'
    : t.unavoidable
      ? '170, 60, 255'
      : '255, 40, 40';
  const flash = p > 0.75 ? 0.25 * Math.abs(Math.sin(now * 30)) : 0;
  ctx.fillStyle = `rgba(${rgb}, ${0.16 + flash})`;
  teleShape(ctx, t);
  ctx.fill('evenodd');
  ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
  ctx.lineWidth = PX;
  ctx.stroke();
  ctx.fillStyle = `rgba(${rgb}, 0.35)`;
  teleShape(ctx, t, p);
  ctx.fill('evenodd');
};

const drawTeleBurst = (
  ctx: CanvasRenderingContext2D,
  t: Telegraph,
  age: number,
) => {
  ctx.save();
  ctx.globalAlpha = 1 - age;
  ctx.fillStyle = t.toxic ? '#ffe082' : age < 0.3 ? '#fff3e0' : '#ff7043';
  teleShape(ctx, t);
  ctx.fill('evenodd');
  ctx.restore();
  const cx = t.shape === 'line' ? t.x + Math.cos(t.ang) * t.r * 0.5 : t.x;
  const cy = t.shape === 'line' ? t.y + Math.sin(t.ang) * t.r * 0.5 : t.y;
  burst(
    ctx,
    cx,
    cy,
    age,
    10,
    Math.min(t.r, 120),
    ['#ffffff', '#cfe7f5', '#ff7043'],
    t.x,
    20,
  );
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

const ring = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  width = PX * 2,
) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  disc(ctx, x, y, Math.max(0, r), Math.max(0, r) * 0.62);
  ctx.stroke();
  ctx.restore();
};

const stroke = (
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  color: string,
  width: number,
  alpha: number,
) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
};

const spike = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  alpha: number,
) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.lineTo(x, y - height);
  ctx.lineTo(x + width, y);
  ctx.fill();
  ctx.restore();
};

type SkillFx = (
  ctx: CanvasRenderingContext2D,
  f: Fx,
  age: number,
  t: number,
  now: number,
  seed: number,
) => void;

/** One look per 1/2/3 skill and R ability, so each is easy to tell apart */
const SKILL_FX: Record<string, SkillFx> = {
  kampform: (ctx, f, age, t, now, seed) => {
    glow(ctx, f.x, f.y - 16, 70, '#b71c1c', 0.6 * (1 - t));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + now;
      const r = 26 + t * 50;
      stroke(
        ctx,
        [
          [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.62],
          [
            f.x + Math.cos(a) * (r + 16),
            f.y + Math.sin(a) * (r + 16) * 0.62 - 6,
          ],
        ],
        i % 2 ? '#1a0505' : '#e53935',
        PX * 2,
        1 - t,
      );
    }
    square(ctx, f.x - 6, f.y - 44, PX * 2, '#ff1744');
    square(ctx, f.x + 6, f.y - 44, PX * 2, '#ff1744');
    burst(ctx, f.x, f.y - 10, t, 14, 60, ['#e53935', '#1a0505'], seed, -40);
  },
  warcry: (ctx, f, age, t) => {
    for (let k = 0; k < 3; k++) {
      const tk = t * 1.4 - k * 0.2;
      if (tk > 0 && tk < 1)
        ring(ctx, f.x, f.y, 24 + tk * 120, '#ff9f1a', 1 - tk, PX * 3);
    }
    ctx.save();
    ctx.globalAlpha = 1 - t;
    text(ctx, '!', f.x, f.y - 52 - t * 16, '#ff9f1a', 24);
    ctx.restore();
  },
  leap: (ctx, f, age, t, now, seed) => {
    if (f.tx !== undefined && f.ty !== undefined && t < 0.5) {
      const arc: [number, number][] = [];
      for (let i = 0; i <= 12; i++) {
        const k = i / 12;
        arc.push([
          f.tx + (f.x - f.tx) * k,
          f.ty + (f.y - f.ty) * k - Math.sin(k * Math.PI) * 70,
        ]);
      }
      stroke(ctx, arc, '#ffe0b2', PX * 2, 0.7 * (1 - t * 2));
    }
    ring(ctx, f.x, f.y + 10, 30 + t * 80, '#8d6e63', 1 - t, PX * 3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed;
      stroke(
        ctx,
        [
          [f.x, f.y + 10],
          [f.x + Math.cos(a) * 26, f.y + 10 + Math.sin(a) * 16],
          [f.x + Math.cos(a + 0.3) * 48, f.y + 10 + Math.sin(a + 0.3) * 30],
        ],
        '#4e342e',
        PX * 2,
        1 - t,
      );
    }
    burst(ctx, f.x, f.y + 10, t, 16, 60, ['#bcaaa4', '#ffffff'], seed, 30);
  },
  adrenaline: (ctx, f, age, t, now, seed) => {
    [0, 0.22].forEach((delay) => {
      const tk = (t - delay) / 0.5;
      if (tk > 0 && tk < 1)
        ring(ctx, f.x, f.y, 18 + tk * 46, '#e53935', 1 - tk, PX * 3);
    });
    glow(ctx, f.x, f.y - 16, 40, '#ff1744', 0.5 * (1 - t));
    burst(ctx, f.x, f.y - 20, t, 10, 40, ['#b71c1c', '#ff5252'], seed, -50);
  },
  stance: (ctx, f, age, t) => {
    const r = t < 0.35 ? 80 - (t / 0.35) * 44 : 36;
    const alpha = 1 - Math.max(0, t - 0.35) / 0.65;
    ring(ctx, f.x, f.y, r, '#b0bec5', alpha, PX * 3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      square(
        ctx,
        f.x + Math.cos(a) * r,
        f.y + Math.sin(a) * r * 0.62,
        PX * 3,
        '#eceff1',
      );
      ctx.restore();
    }
  },
  flurry: (ctx, f, age, t, now, seed) => {
    const a = f.a ?? 0;
    const mid = { x: f.x + Math.cos(a) * 50, y: f.y + Math.sin(a) * 50 };
    [-0.5, 0.45].forEach((tilt, i) => {
      const d = a + Math.PI / 2 + tilt + seed * 0.1;
      stroke(
        ctx,
        [
          [mid.x - Math.cos(d) * 38, mid.y - Math.sin(d) * 38],
          [mid.x + Math.cos(d) * 38, mid.y + Math.sin(d) * 38],
        ],
        i ? '#ff5252' : '#ffffff',
        PX * (i ? 3 : 2),
        1 - t * 4,
      );
    });
  },
  execute: (ctx, f, age, t) => {
    const a = f.a ?? 0;
    const len = 150 * Math.min(1, t * 4);
    const end = { x: f.x + Math.cos(a) * len, y: f.y + Math.sin(a) * len };
    stroke(
      ctx,
      [
        [f.x, f.y],
        [end.x, end.y],
      ],
      '#7f0000',
      PX * 5,
      1 - t,
    );
    stroke(
      ctx,
      [
        [f.x, f.y],
        [end.x, end.y],
      ],
      '#ffffff',
      PX,
      1 - t,
    );
    const s = 14;
    stroke(
      ctx,
      [
        [end.x - s, end.y - s],
        [end.x + s, end.y + s],
      ],
      '#ff1744',
      PX * 3,
      1 - t,
    );
    stroke(
      ctx,
      [
        [end.x + s, end.y - s],
        [end.x - s, end.y + s],
      ],
      '#ff1744',
      PX * 3,
      1 - t,
    );
  },
  shadowstep: (ctx, f, age, t) => {
    if (f.tx === undefined || f.ty === undefined) return;
    stroke(
      ctx,
      [
        [f.tx, f.ty],
        [f.x, f.y],
      ],
      '#7e57c2',
      PX * 2,
      0.8 * (1 - t),
    );
    for (let i = 1; i <= 3; i++) {
      const k = i / 4;
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - t);
      ctx.fillStyle = '#4527a0';
      disc(ctx, f.tx + (f.x - f.tx) * k, f.ty + (f.y - f.ty) * k - 14, 12, 16);
      ctx.fill();
      ctx.restore();
    }
  },
  shieldthrow: (ctx, f, age) => {
    const pts = f.pts ?? [];
    const path: [number, number][] = [[f.x, f.y]];
    for (let i = 0; i + 1 < pts.length; i += 2) path.push([pts[i], pts[i + 1]]);
    const legs = path.length - 1;
    if (legs < 1) return;
    const along = Math.min(legs, age / 0.15);
    const leg = Math.min(legs - 1, Math.floor(along));
    const k = along - leg;
    const [ax, ay] = path[leg];
    const [bx, by] = path[leg + 1];
    const x = ax + (bx - ax) * k;
    const y = ay + (by - ay) * k;
    stroke(ctx, [...path.slice(0, leg + 1), [x, y]], '#90caf9', PX, 0.5);
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.rotate(age * 20);
    ctx.fillStyle = '#5f8fd6';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#f2c94c';
    ctx.lineWidth = PX * 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
  },
  banner: (ctx, f, age, t, now) => {
    const r = f.r ?? 200;
    const fade = t > 0.92 ? (1 - t) / 0.08 : 1;
    ctx.save();
    ctx.globalAlpha = fade * 0.18;
    ctx.fillStyle = '#f2c94c';
    disc(ctx, f.x, f.y, r, r * 0.62);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.setLineDash([PX * 4, PX * 3]);
    ring(ctx, f.x, f.y, r, '#f2c94c', 0.8 * fade);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#4a3020';
    ctx.fillRect(f.x - PX, f.y - 80, PX * 2, 84);
    ctx.fillStyle = '#d1201b';
    ctx.beginPath();
    ctx.moveTo(f.x + PX, f.y - 78);
    ctx.lineTo(f.x + 34, f.y - 70 + Math.sin(now * 4) * 3);
    ctx.lineTo(f.x + PX, f.y - 56);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(f.x + 8, f.y - 72, PX * 2, PX * 2);
    ctx.restore();
  },
  stoneskin: (ctx, f, age, t) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + age * 4;
      const r = 60 * (1 - t) + 20;
      ctx.save();
      ctx.globalAlpha = 1 - t * 0.5;
      square(
        ctx,
        f.x + Math.cos(a) * r,
        f.y - 12 + Math.sin(a) * r * 0.62,
        PX * 4,
        i % 2 ? '#8d96a6' : '#5d4037',
      );
      ctx.restore();
    }
    ring(ctx, f.x, f.y, 30, '#8d96a6', t, PX * 3);
  },
  lance: (ctx, f, age, t) => {
    const a = f.a ?? 0;
    const len = 260 * Math.min(1, t * 5);
    const side = 10 * (1 - t);
    const tip = { x: f.x + Math.cos(a) * len, y: f.y + Math.sin(a) * len };
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.moveTo(f.x - Math.sin(a) * side, f.y + Math.cos(a) * side);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(f.x + Math.sin(a) * side, f.y - Math.cos(a) * side);
    ctx.fill();
    square(ctx, tip.x, tip.y, PX * 3, '#f2c94c');
    ctx.restore();
  },
  hook: (ctx, f, age) => {
    const a = f.a ?? 0;
    const out = age < 0.15 ? age / 0.15 : Math.max(0, 1 - (age - 0.15) / 0.3);
    if (out <= 0) return;
    const len = 300 * out;
    for (let d = 0; d < len; d += 12) {
      square(
        ctx,
        f.x + Math.cos(a) * d,
        f.y + Math.sin(a) * d,
        PX * 2,
        d % 24 ? '#9e9e9e' : '#616161',
      );
    }
    const end = { x: f.x + Math.cos(a) * len, y: f.y + Math.sin(a) * len };
    stroke(
      ctx,
      [
        [end.x - Math.sin(a) * 10, end.y + Math.cos(a) * 10],
        [end.x + Math.cos(a) * 8, end.y + Math.sin(a) * 8],
        [end.x + Math.sin(a) * 10, end.y - Math.cos(a) * 10],
      ],
      '#cfd8dc',
      PX * 2,
      1,
    );
  },
  dome: (ctx, f, age, t) => {
    const r = (f.r ?? 300) * Math.min(1, 0.6 + t * 2);
    ctx.save();
    ctx.globalAlpha = 0.18 * (1 - t);
    ctx.fillStyle = '#4fa3ff';
    disc(ctx, f.x, f.y, r, r * 0.62);
    ctx.fill();
    ctx.restore();
    ring(ctx, f.x, f.y, r, '#90caf9', 1 - t, PX * 3);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      square(
        ctx,
        f.x + Math.cos(a) * r * 0.7,
        f.y + Math.sin(a) * r * 0.43,
        PX * 3,
        '#e3f2fd',
      );
      ctx.restore();
    }
  },
  quakewave: (ctx, f, age, t, now, seed) => {
    const r = f.r ?? 140;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const jag = r + (i % 2 ? 6 : -6);
      pts.push([f.x + Math.cos(a) * jag, f.y + Math.sin(a) * jag * 0.62]);
    }
    stroke(ctx, pts, '#6d4c41', PX * 4, 1 - t);
    burst(ctx, f.x, f.y, t, 18, r, ['#8d6e63', '#bcaaa4'], seed, 40);
  },
  rage: (ctx, f, age, t, now) => {
    glow(ctx, f.x, f.y - 20, 50, '#ff3d00', 0.5 * (1 - t));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rise = ((age * 1.6 + i * 0.13) % 1) * 40;
      spike(
        ctx,
        f.x + Math.cos(a) * 24,
        f.y + Math.sin(a) * 12 - rise,
        5,
        12 + Math.sin(now * 10 + i) * 3,
        i % 2 ? '#ff7043' : '#d50000',
        1 - t,
      );
    }
  },
  rally: (ctx, f, age, t) => {
    const r = f.r ?? 300;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      stroke(
        ctx,
        [
          [f.x + Math.cos(a) * 30, f.y + Math.sin(a) * 18],
          [f.x + Math.cos(a) * r * t, f.y + Math.sin(a) * r * t * 0.62],
        ],
        '#f2c94c',
        PX * 2,
        1 - t,
      );
    }
    ring(ctx, f.x, f.y, r * t, '#ffe066', 1 - t, PX * 3);
    glow(ctx, f.x, f.y - 20, 60, '#ffe066', 0.6 * (1 - t));
  },
  healbeam: (ctx, f, age, t, now) => {
    if (f.tx === undefined || f.ty === undefined) return;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const wave = Math.sin(k * 12 + now * 20) * 6 * (1 - k);
      pts.push([f.tx + (f.x - f.tx) * k, f.ty + (f.y - f.ty) * k - 20 + wave]);
    }
    stroke(ctx, pts, '#69f0ae', PX * 3, 1 - t);
    stroke(ctx, pts, '#ffffff', PX, 1 - t);
    for (let i = 0; i < 4; i++) {
      const x = f.x - 18 + i * 12;
      const y = f.y - 30 - ((age * 50 + i * 9) % 40);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      [
        [0, 0],
        [-PX * 2, 0],
        [PX * 2, 0],
        [0, -PX * 2],
        [0, PX * 2],
      ].forEach(([dx, dy]) => square(ctx, x + dx, y + dy, PX * 2, '#69f0ae'));
      ctx.restore();
    }
  },
  curse: (ctx, f, age, t) => {
    const a = f.a ?? 0;
    const arc = f.arc ?? 1.4;
    const r = (f.r ?? 220) * Math.min(1, t * 3);
    ctx.save();
    ctx.globalAlpha = 0.35 * (1 - t);
    ctx.fillStyle = '#7b1fa2';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.arc(f.x, f.y, r, a - arc / 2, a + arc / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const sx = f.x + Math.cos(a) * r * 0.6;
    const sy = f.y + Math.sin(a) * r * 0.6 - 10;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = '#e1bee7';
    ctx.fillRect(sx - 10, sy - 10, 20, 16);
    ctx.fillRect(sx - 6, sy + 6, 12, 6);
    ctx.fillStyle = '#311b92';
    ctx.fillRect(sx - 6, sy - 4, 4, 4);
    ctx.fillRect(sx + 2, sy - 4, 4, 4);
    ctx.restore();
  },
  icedome: (ctx, f, age, t, now, seed) => {
    const r = (f.r ?? 250) * Math.min(1, 0.6 + t * 2);
    ctx.save();
    ctx.globalAlpha = 0.2 * (1 - t);
    ctx.fillStyle = '#b3e5fc';
    disc(ctx, f.x, f.y, r, r * 0.62);
    ctx.fill();
    ctx.restore();
    ring(ctx, f.x, f.y, r, '#e1f5fe', 1 - t, PX * 3);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spike(
        ctx,
        f.x + Math.cos(a) * r,
        f.y + Math.sin(a) * r * 0.62,
        4,
        14,
        '#9fd8f3',
        1 - t,
      );
    }
    burst(
      ctx,
      f.x,
      f.y - 20,
      t,
      10,
      r * 0.5,
      ['#ffffff', '#9fd8f3'],
      seed,
      -10,
    );
  },
  snowzone: (ctx, f, age, t) => {
    const r = f.r ?? 110;
    const fade = t > 0.9 ? (1 - t) / 0.1 : Math.min(1, age * 4);
    ctx.save();
    ctx.globalAlpha = 0.25 * fade;
    ctx.fillStyle = '#e3f2fd';
    disc(ctx, f.x, f.y, r, r * 0.62);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 22; i++) {
      const px = f.x + Math.sin(i * 7.3) * r * 0.85 + Math.sin(age * 2 + i) * 6;
      const fall = (age * 90 + i * 37) % 120;
      const py = f.y + Math.cos(i * 3.1) * r * 0.45 - 120 + fall;
      ctx.save();
      ctx.globalAlpha = fade;
      square(ctx, px, py, PX * 2, '#ffffff');
      ctx.restore();
    }
  },
  frostmark: (ctx, f, age, t) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + age;
      const x = f.x + Math.cos(a) * 22;
      const y = f.y - 16 + Math.sin(a) * 14;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#9fd8f3';
      ctx.beginPath();
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x + 4, y);
      ctx.lineTo(x, y + 7);
      ctx.lineTo(x - 4, y);
      ctx.fill();
      ctx.restore();
    }
    glow(ctx, f.x, f.y - 16, 36, '#4fa3d8', 0.4 * (1 - t));
  },
  lightrain: (ctx, f, age, t) => {
    const r = f.r ?? 350;
    const fade = t > 0.9 ? (1 - t) / 0.1 : Math.min(1, age * 3);
    glow(ctx, f.x, f.y, r * 0.8, '#b9f6ca', 0.25 * fade);
    for (let i = 0; i < 40; i++) {
      const px = f.x + Math.sin(i * 5.7) * r * 0.9;
      const fall = (age * 160 + i * 29) % 140;
      const py = f.y + Math.cos(i * 2.3) * r * 0.5 - 140 + fall;
      stroke(
        ctx,
        [
          [px, py],
          [px, py + 10],
        ],
        i % 3 ? '#b9f6ca' : '#fff59d',
        PX,
        fade,
      );
    }
  },
  icefall: (ctx, f, age, t, now, seed) => {
    const r = f.r ?? 120;
    if (age < 1) {
      ctx.save();
      ctx.globalAlpha = 0.15 + age * 0.35;
      ctx.fillStyle = '#0d2a40';
      disc(ctx, f.x, f.y, r * age, r * age * 0.62);
      ctx.fill();
      ctx.restore();
      ring(ctx, f.x, f.y, r, '#9fd8f3', 0.6, PX);
      if (age > 0.6) {
        const y = f.y - 260 * (1 - (age - 0.6) / 0.4) - 30;
        ctx.save();
        ctx.fillStyle = '#b3e5fc';
        ctx.fillRect(f.x - 26, y - 26, 52, 52);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = PX * 2;
        ctx.strokeRect(f.x - 26, y - 26, 52, 52);
        ctx.restore();
      }
      return;
    }
    const k = (age - 1) / 0.6;
    ring(ctx, f.x, f.y, r * (0.5 + k * 0.6), '#e1f5fe', 1 - k, PX * 4);
    burst(
      ctx,
      f.x,
      f.y - 10,
      k,
      20,
      r,
      ['#ffffff', '#9fd8f3', '#4fa3d8'],
      seed,
      40,
    );
  },
  deepfreeze: (ctx, f, age, t) => {
    const r = (f.r ?? 400) * Math.min(1, t * 2);
    ring(ctx, f.x, f.y, r, '#9fd8f3', 1 - t, PX * 3);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      spike(
        ctx,
        f.x + Math.cos(a) * r,
        f.y + Math.sin(a) * r * 0.62,
        5,
        20,
        i % 2 ? '#e1f5fe' : '#4fa3d8',
        1 - t,
      );
    }
  },
};

const drawFx = (ctx: CanvasRenderingContext2D, f: Fx, now: number) => {
  const age = now - f.at;
  const fade = Math.max(0, 1 - age / 1.2);
  const seed = (f.at * 1000) % 7;
  if (f.kind === 'quake') return;
  if (SKILL_FX[f.kind]) {
    const t = age / (f.dur ?? 1.2);
    if (t <= 1) SKILL_FX[f.kind](ctx, f, age, t, now, seed);
    return;
  }
  if (f.kind === 'avalanche') {
    const t = age / AVALANCHE_TIME;
    if (t > 1) return;
    const a = f.a ?? 0;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const front = AVALANCHE_REACH * Math.min(1, age / 0.45) ** 0.8;
    const fadeOut = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
    const at = (d: number, side: number) => ({
      x: f.x + cos * d - sin * side,
      y: f.y + sin * d + cos * side,
    });
    ctx.save();
    ctx.globalAlpha = 0.6 * fadeOut;
    ctx.fillStyle = '#e8f4fb';
    ctx.beginPath();
    [at(0, -22), at(front, -70), at(front, 70), at(0, 22)].forEach((p, i) =>
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y),
    );
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.45 * fadeOut;
    ctx.strokeStyle = '#9fc9e3';
    ctx.lineWidth = PX;
    [-44, -18, 12, 38].forEach((side) => {
      const from = at(0, side * 0.3);
      const to = at(front * 0.95, side);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    });
    ctx.restore();
    const head = at(front, 0);
    glow(ctx, head.x, head.y - 10, 100, '#cfe7f5', 0.45 * fadeOut);
    const tones = ['#ffffff', '#e3f2fb', '#cfe7f5'];
    for (let i = 0; i < 11; i++) {
      const side = (i - 5) * 13;
      const roll = Math.sin(now * 16 + i * 1.7) * 7;
      const r = Math.max(
        5,
        24 + ((i * 7) % 3) * 9 - Math.abs(i - 5) * 2 - t * 12,
      );
      const p = at(front - Math.abs(i - 5) * 6 + roll, side);
      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = tones[i % 3];
      disc(ctx, p.x, p.y - 12 - Math.abs(roll), r);
      ctx.fill();
      ctx.restore();
    }
    burst(
      ctx,
      head.x,
      head.y - 14,
      (age % 0.3) / 0.3,
      12,
      80,
      ['#ffffff', '#cfe7f5'],
      seed + Math.floor(age / 0.3),
      24,
    );
    return;
  }
  if (f.kind === 'smoke') {
    const life = age / SMOKE_TIME;
    if (life > 1) return;
    const r = (f.r ?? 150) * Math.min(1, age / 0.15);
    const fadeOut = life > 0.8 ? (1 - life) / 0.2 : 1;
    ctx.save();
    ctx.globalAlpha = 0.3 * fadeOut;
    ctx.fillStyle = '#9e9e9e';
    disc(ctx, f.x, f.y, r);
    ctx.fill();
    ctx.globalAlpha = 0.45 * fadeOut;
    ctx.fillStyle = '#cfcfcf';
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + seed;
      const d = r * (0.2 + 0.6 * (((i * 37) % 10) / 10));
      const wobble = Math.sin(now * 2 + i) * 4;
      disc(
        ctx,
        f.x + Math.cos(a) * d + wobble,
        f.y + Math.sin(a) * d * 0.8 - age * 10,
        16 + (i % 3) * 8,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 0.85 * fadeOut;
    ctx.strokeStyle = '#eeeeee';
    ctx.lineWidth = PX;
    ctx.setLineDash([8, 6]);
    disc(ctx, f.x, f.y, r);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = PX * 2;
    ctx.beginPath();
    ctx.arc(
      f.x,
      f.y,
      r + PX * 3,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - life),
    );
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (f.kind === 'impact') {
    ctx.save();
    ctx.globalAlpha = fade * 0.6;
    ctx.strokeStyle = f.color ?? '#ff7043';
    ctx.lineWidth = PX * 2;
    disc(ctx, f.x, f.y, (f.r ?? 18) * (0.4 + age * 2.2));
    ctx.stroke();
    ctx.restore();
    burst(
      ctx,
      f.x,
      f.y,
      age / 0.5,
      8,
      30,
      [f.color ?? '#ff7043', '#ffffff'],
      seed,
    );
    return;
  }
  if (f.kind === 'swing') {
    const t = age / (f.dur ?? 0.2);
    if (t > 1) return;
    const arc = f.arc ?? 1;
    const r = f.r ?? 60;
    const a = f.a ?? 0;
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - t);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    if (arc >= Math.PI * 2 - 0.01) {
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.arc(f.x, f.y, r * 0.7, 0, Math.PI * 2, true);
    } else {
      const from = a - arc / 2;
      const to = from + arc * Math.min(1, t * 2.5);
      ctx.arc(f.x, f.y, r, from, to);
      ctx.arc(f.x, f.y, r * 0.55, to, from, true);
    }
    ctx.fill('evenodd');
    ctx.restore();
    return;
  }
  if (f.kind === 'healzone' || f.kind === 'buff' || f.kind === 'taunt') {
    const color =
      f.kind === 'healzone'
        ? '#69f0ae'
        : f.kind === 'buff'
          ? '#ff7043'
          : '#f2c94c';
    const r = (f.r ?? 40) * (0.6 + Math.min(1, age * 2) * 0.5);
    ctx.save();
    ctx.globalAlpha = fade * 0.25;
    ctx.fillStyle = color;
    disc(ctx, f.x, f.y, r);
    ctx.fill();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = color;
    ctx.lineWidth = PX;
    ctx.stroke();
    ctx.restore();
    if (f.kind === 'healzone') {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.7 + seed;
        const rise = Math.min(1, age * 1.3);
        const x = f.x + Math.cos(a) * r * 0.6;
        const y = f.y + Math.sin(a) * r * 0.4 - rise * 30;
        ctx.globalAlpha = fade;
        square(ctx, x, y, PX, color);
        square(ctx, x - PX, y, PX, color);
        square(ctx, x + PX, y, PX, color);
        square(ctx, x, y - PX, PX, color);
        square(ctx, x, y + PX, PX, color);
        ctx.globalAlpha = 1;
      }
    }
    return;
  }
  if (f.kind === 'ultslash') {
    const t = age / 0.5;
    if (t > 1) return;
    const a = f.a ?? 0;
    const r = f.r ?? 150;
    const x = f.x + Math.cos(a) * r * 0.6;
    const y = f.y + Math.sin(a) * r * 0.6;
    glow(ctx, x, y, r * 0.8, '#ffd54f', 0.7 * (1 - t));
    burst(
      ctx,
      x,
      y,
      t,
      20,
      r * 0.7,
      ['#ffd54f', '#ffffff', '#ff9f1a'],
      seed,
      30,
    );
    return;
  }
  if (f.kind === 'dp' || f.kind === 'bless') {
    const color = f.kind === 'dp' ? '#ffe066' : '#fff3b0';
    const t = Math.min(1, age / 0.6);
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = color;
    ctx.lineWidth = PX * 2;
    disc(ctx, f.x, f.y, (f.r ?? 100) * t);
    ctx.stroke();
    ctx.restore();
    burst(ctx, f.x, f.y, t, 14, 50, [color, '#ffffff'], seed, -20);
    return;
  }
  if (f.kind === 'parry') {
    const t = age / 0.35;
    if (t > 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = PX;
    disc(ctx, f.x, f.y, 34 - t * 14);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (f.kind === 'blink') {
    burst(
      ctx,
      f.x,
      f.y,
      age / 0.4,
      12,
      30,
      [f.color ?? '#c792ea', '#ffffff'],
      seed,
    );
    glow(
      ctx,
      f.x,
      f.y,
      30,
      f.color ?? '#c792ea',
      0.6 * Math.max(0, 1 - age / 0.3),
    );
    return;
  }
  if (f.kind === 'loot') {
    const color = RARITY_COLORS[(f.color as Rarity) ?? 'common'];
    glow(ctx, f.x, f.y - age * 30, 26, color, fade * 0.8);
    burst(ctx, f.x, f.y - age * 30, age / 1.2, 8, 34, [color, '#ffffff'], seed);
    label('★', f.x, f.y - age * 40, color, 22);
    return;
  }
  if (f.kind === 'dmg' || f.kind === 'crit' || f.kind === 'backcrit') {
    const colors =
      f.kind === 'dmg'
        ? ['#ffffff', '#ffe0b2']
        : ['#ff5252', '#ffd54f', '#ffffff'];
    burst(
      ctx,
      f.x,
      f.y + 34,
      age / 0.3,
      f.kind === 'dmg' ? 5 : 9,
      f.kind === 'dmg' ? 16 : 28,
      colors,
      seed,
    );
  }
  if (f.kind === 'hurt') {
    burst(ctx, f.x, f.y + 24, age / 0.3, 6, 18, ['#ff5252', '#ffffff'], seed);
  }
  if (f.kind === 'gold') {
    for (let i = 0; i < 5; i++) {
      const t = Math.min(1, age / 0.6);
      const dx = (i - 2) * 8 * t;
      const dy = -Math.sin(t * Math.PI) * (16 + i * 3) + t * 10;
      ctx.globalAlpha = fade;
      square(
        ctx,
        f.x + dx,
        f.y + 20 + dy,
        PX * 2,
        i % 2 ? '#f2c94c' : '#ffe066',
      );
      ctx.globalAlpha = 1;
    }
  }
  const v = Math.round(f.v ?? 0);
  const value =
    f.kind === 'miss'
      ? 'Unnvikt'
      : f.kind === 'shielded'
        ? 'Skjermet'
        : f.kind === 'steal'
          ? 'SVAK'
          : f.kind === 'slow'
            ? `-${v}% fart`
            : f.kind === 'gold'
              ? `+${v} g`
              : `${f.kind === 'heal' || f.kind === 'healcrit' ? '+' : ''}${v}`;
  const big =
    f.kind === 'crit' || f.kind === 'backcrit' || f.kind === 'healcrit';
  const pop = 1 + Math.max(0, 1 - age / 0.12) * 0.6;
  const drift = (seed - 3) * 3 * age;
  later((ctx) => {
    ctx.save();
    ctx.globalAlpha = fade;
    text(
      ctx,
      big ? `${value}!` : value,
      f.x + drift,
      f.y - 34 * (1 - (1 - Math.min(1, age)) ** 2),
      FX_COLORS[f.kind] ?? '#cfd8dc',
      Math.round((big ? 20 : 14) * pop),
    );
    ctx.restore();
  });
};

const drawSnowfall = (
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  w: number,
  h: number,
  now: number,
) => {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < 70; i++) {
    const speed = 22 + (i % 5) * 9;
    const x =
      left +
      ((((i * 97.3 + Math.sin(now * 0.7 + i) * 18 + now * 8) % w) + w) % w);
    const y = top + ((i * 53.7 + now * speed) % h);
    ctx.fillRect(
      snap(x),
      snap(y),
      PX * (i % 4 === 0 ? 2 : 1),
      PX * (i % 4 === 0 ? 2 : 1),
    );
  }
};

type Corpse = {
  x: number;
  y: number;
  sprite: HTMLCanvasElement;
  size: number;
  at: number;
};

let buffer: HTMLCanvasElement | null = null;
let lastEnemies = new Map<string, Corpse>();
let lastPlace = '';
let corpses: Corpse[] = [];
let lastTele = new Map<string, Telegraph>();
let bursts: { t: Telegraph; at: number }[] = [];
let shake = { power: 0, at: 0 };
let lastHp = 0;

/** The snowy clearing behind the character select podiums */
export const drawSelectScene = (canvas: HTMLCanvasElement) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const horizon = h * 0.6;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#081028');
  sky.addColorStop(0.7, '#2d4a78');
  sky.addColorStop(1, '#8fb0d6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  [
    ['rgba(95, 224, 160, 0.22)', 0.16],
    ['rgba(183, 123, 255, 0.16)', 0.24],
  ].forEach(([color, y], i) => {
    ctx.strokeStyle = color as string;
    ctx.lineWidth = h * 0.06;
    ctx.beginPath();
    ctx.moveTo(-20, h * (y as number));
    ctx.bezierCurveTo(
      w * 0.3,
      h * ((y as number) - 0.1 + i * 0.05),
      w * 0.6,
      h * ((y as number) + 0.12),
      w + 20,
      h * ((y as number) - 0.04),
    );
    ctx.stroke();
  });
  const random = mulberry(7);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + random() * 0.6})`;
    ctx.fillRect(random() * w, random() * horizon * 0.8, 2, 2);
  }
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, '#b9cde2');
  ground.addColorStop(1, '#eef4fa');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, w, h - horizon);
  for (let x = -20; x < w + 40; x += 26 + random() * 30) {
    drawDarkPine(ctx, x, horizon + 4 + random() * 10, 1 + random() * 0.8);
  }
  for (let x = -40; x < w + 60; x += 60 + random() * 70) {
    if (x > w * 0.2 && x < w * 0.8) continue;
    drawTree(ctx, x, h * (0.72 + random() * 0.2), 2.4 + random() * 1.6);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 160; i++) {
    const size = 1 + random() * 3;
    ctx.fillRect(random() * w, random() * h, size, size);
  }
};

export const draw = (canvas: HTMLCanvasElement, game: Game, now: number) => {
  const ctx = canvas.getContext('2d')!;
  const viewW = canvas.width < 700 ? 600 : VIEW_W;
  const scale = canvas.width / viewW;
  const viewH = canvas.height / scale;
  const worldW = game.raid || game.duel ? ARENA.w : OVERWORLD.w;
  const worldH = game.raid || game.duel ? ARENA.h : OVERWORLD.h;

  if (game.hp < lastHp - 1 && !game.dead) {
    const power = Math.min(9, ((lastHp - game.hp) / game.maxHp) * 50);
    if (power > 1) shake = { power: Math.max(power, shake.power), at: now };
  }
  lastHp = game.hp;
  if (game.fx.some((f) => f.kind === 'ultslash' && now - f.at < 0.05)) {
    shake = { power: 6, at: now };
  }
  if (game.fx.some((f) => f.kind === 'quake' && now - f.at < 0.05)) {
    shake = { power: 12, at: now };
  }
  if (game.fx.some((f) => f.kind === 'avalanche' && now - f.at < 0.45)) {
    shake = { power: Math.max(5, shake.power), at: now };
  }
  const quake = Math.max(0, 1 - (now - shake.at) / 0.3) * shake.power;
  if (quake === 0) shake.power = 0;

  const cx =
    Math.max(viewW / 2, Math.min(worldW - viewW / 2, game.x)) +
    Math.sin(now * 70) * quake;
  const cy =
    Math.max(viewH / 2, Math.min(worldH - viewH / 2, game.y)) +
    Math.cos(now * 63) * quake;
  const view: View = { ctx, scale, cx, cy, w: viewW, h: viewH };
  const left = cx - viewW / 2;
  const top = cy - viewH / 2;
  const ox = Math.floor(left / PX) * PX;
  const oy = Math.floor(top / PX) * PX;
  const bw = Math.ceil(viewW / PX) + 2;
  const bh = Math.ceil(viewH / PX) + 2;

  buffer ??= document.createElement('canvas');
  if (buffer.width !== bw || buffer.height !== bh) {
    buffer.width = bw;
    buffer.height = bh;
  }
  const b = buffer.getContext('2d')!;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.imageSmoothingEnabled = false;
  b.globalAlpha = 1;
  b.fillStyle = '#0d1426';
  b.fillRect(0, 0, bw, bh);
  b.setTransform(1 / PX, 0, 0, 1 / PX, -ox / PX, -oy / PX);
  ui = [];

  drawGround(b, game, now, view);
  if (game.raid?.terrain.length) drawTerrain(b, game, now);
  if (!game.raid && !game.duel) {
    game.bags.forEach((bag) => drawBag(b, bag, now));
    if (view.cx + view.w / 2 > VILLMARK_X) drawVillmark(b, game, now);
  }

  const tele = new Map(game.tele.map((t) => [t.id, t]));
  lastTele.forEach((t, id) => {
    if (!tele.has(id) && now >= t.end - 0.1 && now - t.end < 0.3) {
      bursts.push({ t, at: now });
      const near =
        insideTelegraph(t, game.x, game.y) ||
        Math.hypot(t.x - game.x, t.y - game.y) < t.r + 60;
      if (near && t.r > 110)
        shake = { power: Math.max(3, shake.power), at: now };
    }
  });
  lastTele = tele;
  bursts = bursts.filter((burst) => now - burst.at < 0.35);
  game.tele.forEach((t) => drawTelegraph(b, t, now));
  bursts.forEach(({ t, at }) => drawTeleBurst(b, t, (now - at) / 0.35));

  const mechanic = game.raid?.boss.mechanic;
  mechanic?.pads.forEach((pad, i) => {
    const occupied = game.raidPlayers.some(
      (p) => !p.dead && Math.hypot(p.x - pad.x, p.y - pad.y) < 45,
    );
    b.fillStyle = occupied
      ? 'rgba(105, 240, 174, 0.55)'
      : 'rgba(79, 163, 255, 0.45)';
    b.strokeStyle = '#ffffff';
    b.lineWidth = PX;
    disc(b, pad.x, pad.y, 45 + (occupied ? 0 : Math.sin(now * 5 + i) * 3));
    b.fill();
    b.stroke();
  });

  const self: PlayerView = {
    id: game.uid,
    name: game.name,
    cls: game.c.cls,
    color: game.c.color,
    acc: game.c.accessory,
    hat: game.c.hat,
    face: game.c.face,
    trim: game.c.trim,
    lvl: game.c.level,
    x: game.x,
    y: game.y,
    ang: game.ang,
    hp: game.hp,
    maxHp: game.maxHp,
    dead: game.dead,
    dodge: now < game.iframesUntil,
    block: game.block,
    bless: now < game.blessUntil,
    frost: now < game.frostUntil,
    stun: now < game.stunUntil,
    heat: game.heat,
    dp: now < game.dpUntil ? 1 : 0,
    thrall: game.thrall,
    gear: Object.fromEntries(
      Object.entries(game.c.equipment).map(([slot, item]) => [
        slot,
        item?.rarity ?? null,
      ]),
    ) as PlayerView['gear'],
    weaponUpgrade: game.c.equipment.weapon?.upgrade ?? 0,
    atk: game.attacks,
    sk: game.lastSkill,
  };

  const windups = new Map<string, number>();
  game.tele.forEach((t) => {
    if (now >= t.end) return;
    const progress = Math.max(0.01, (now - t.start) / (t.end - t.start));
    windups.set(
      t.src,
      Math.max(windups.get(t.src) ?? 0, Math.min(1, progress)),
    );
  });
  const teamOf = (id: number) =>
    game.duel
      ? game.duel.teams[0].includes(id)
        ? 0
        : game.duel.teams[1].includes(id)
          ? 1
          : undefined
      : undefined;
  const players = [...game.remotes.values()].filter(
    (r) => r.zone === game.zone,
  );
  const place = game.raid
    ? game.raid.id
    : game.duel
      ? game.duel.id
      : `${game.zone}:${game.region.id}`;
  const seen = new Map<string, Corpse>();
  const drawables = [
    ...game.enemies.map((e) => ({
      y: e.y,
      paint: () => {
        const look = enemyLook(e, game);
        seen.set(e.id, {
          x: e.x,
          y: e.y,
          sprite: look.sprite,
          size: look.size,
          at: now,
        });
        drawEnemy(b, e, look, game, now, windups.get(e.id) ?? 0);
      },
    })),
    ...players.map((p) => ({
      y: p.y,
      paint: () =>
        drawPlayer(
          b,
          p,
          false,
          now,
          teamOf(p.id),
          !game.isAlly(p.id) && game.pvpTargets.some((t) => t.id === p.id),
        ),
    })),
    {
      y: game.y,
      paint: () => drawPlayer(b, self, true, now, teamOf(game.uid)),
    },
  ].sort((a, c) => a.y - c.y);

  corpses = corpses.filter((corpse) => now - corpse.at < 0.6);
  corpses.forEach((corpse) => {
    const t = (now - corpse.at) / 0.6;
    const w = corpse.size * (1 + t * 0.5);
    const h = corpse.size * (1 - t);
    b.save();
    b.globalAlpha = 1 - t;
    b.drawImage(
      silhouette(corpse.sprite, t < 0.25 ? '#ffffff' : '#cfe7f5'),
      snap(corpse.x - w / 2),
      snap(corpse.y + corpse.size * 0.45 - h),
      w,
      h,
    );
    b.restore();
    burst(
      b,
      corpse.x,
      corpse.y,
      t,
      12,
      corpse.size * 0.8,
      SPAWN_SNOW,
      corpse.x,
      20,
    );
  });

  drawables.forEach((d) => d.paint());

  if (place === lastPlace) {
    lastEnemies.forEach((corpse, id) => {
      if (!seen.has(id)) corpses.push({ ...corpse, at: now });
    });
  }
  lastEnemies = seen;
  lastPlace = place;

  if (game.raid?.fimbul) drawFimbulMechanics(b, game, now);
  if (game.raid?.troll) drawTrollMechanics(b, game, now);
  if (game.raid?.hjort) drawHjortMechanics(b, game, now);
  drawMechaLaser(b, game, now);
  drawBakeriMechanics(b, game, now);
  drawShare(b, game, now);
  if (game.raid) drawDebuffRings(b, game, now);
  drawHmMechanics(b, game, now);
  if (now < game.slowUntil) {
    b.strokeStyle = 'rgba(127, 216, 255, 0.75)';
    b.lineWidth = PX;
    disc(b, game.x, game.y + 18, 20, 7);
    b.stroke();
    square(b, game.x - 14, game.y + 14 - ((now * 20) % 10), PX, '#cfe7f5');
    square(b, game.x + 12, game.y + 10 - ((now * 16) % 10), PX, '#cfe7f5');
  }

  game.proj.forEach((p) => {
    const speed = Math.hypot(p.vx, p.vy) || 1;
    if (p.look) {
      const a = Math.atan2(p.vy, p.vx);
      b.save();
      b.translate(snap(p.x), snap(p.y));
      if (p.look === 'knife') {
        b.rotate(now * 25);
        b.fillStyle = '#cfd8dc';
        b.fillRect(-PX, -PX * 5, PX * 2, PX * 7);
        b.fillStyle = '#5d4037';
        b.fillRect(-PX, PX * 2, PX * 2, PX * 3);
      } else {
        b.rotate(a);
        b.fillStyle = '#b3e5fc';
        b.beginPath();
        b.moveTo(PX * 10, 0);
        b.lineTo(-PX * 6, -PX * 3);
        b.lineTo(-PX * 6, PX * 3);
        b.fill();
        b.fillStyle = '#ffffff';
        b.fillRect(-PX * 2, -PX / 2, PX * 8, PX);
      }
      b.restore();
      return;
    }
    for (let i = 3; i >= 1; i--) {
      b.globalAlpha = 0.5 - i * 0.12;
      square(
        b,
        p.x - (p.vx / speed) * i * 7,
        p.y - (p.vy / speed) * i * 7,
        PX * (i === 1 ? 2 : 1),
        '#bfe8fa',
      );
    }
    b.globalAlpha = 1;
    b.drawImage(
      paint('snowball', SNOWBALL, { w: '#ffffff', l: '#9fd8f3' }),
      snap(p.x) - PX * 2,
      snap(p.y) - PX * 2,
      PX * 4,
      PX * 4,
    );
  });

  [self, ...players].forEach((p) => {
    const bubble = game.bubbles.get(p.id);
    if (bubble && now < bubble.until) drawBubble(p.x, p.y - 58, bubble.text);
  });

  game.fx.forEach((f) => drawFx(b, f, now));

  const danger = game.tele.some(
    (t) => now >= t.start && insideTelegraph(t, game.x, game.y),
  );
  if (danger && !game.dead) {
    b.strokeStyle = `rgba(255, 60, 60, ${0.6 + Math.sin(now * 20) * 0.3})`;
    b.lineWidth = PX;
    disc(b, game.x, game.y + 18, 22, 8);
    b.stroke();
  }

  const kind = game.raid?.kind;
  if (!kind || kind === 'abakua') drawSnowfall(b, left, top, viewW, viewH, now);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    buffer,
    (ox - left) * scale,
    (oy - top) * scale,
    bw * PX * scale,
    bh * PX * scale,
  );
  ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  ui.forEach((fn) => fn(ctx));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const low = game.dead ? 0 : 1 - game.hp / game.maxHp;
  if (low > 0.7) {
    const pulse = (low - 0.7) / 0.3;
    const vignette = ctx.createRadialGradient(
      canvas.width / 2,
      canvas.height / 2,
      Math.min(canvas.width, canvas.height) * 0.35,
      canvas.width / 2,
      canvas.height / 2,
      Math.max(canvas.width, canvas.height) * 0.7,
    );
    vignette.addColorStop(0, 'rgba(200, 0, 0, 0)');
    vignette.addColorStop(
      1,
      `rgba(200, 0, 0, ${(0.25 + Math.sin(now * 6) * 0.1) * pulse})`,
    );
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return view;
};

export type { View };
