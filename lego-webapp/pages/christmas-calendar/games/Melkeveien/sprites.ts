import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import type { BossKind, EnemyKind, HazardKind, PickupKind } from './types';

const canvasCache = new Map<string, HTMLCanvasElement>();
const dataUrlCache = new Map<string, string>();

const makeCanvas = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return c;
};

const cachedCanvas = (
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement => {
  const hit = canvasCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(w, h, draw);
  canvasCache.set(key, c);
  return c;
};

/** Unified 3px pixel-art renderer matching Abakua's canonical IceTower sprite grid */
const paintGrid = (
  ctx: CanvasRenderingContext2D,
  rows: string[],
  pal: Record<string, string>,
  ox = 0,
  oy = 0,
  px = 3,
) => {
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = pal[row[c]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + c * px, oy + r * px, px, px);
    }
  });
};

const ROCKET_PACK_ROWS = [
  '.RR.',
  'DRRD',
  'DWWB',
  'DWWB',
  'DRRB',
  'DRRB',
  'DWWB',
  'DBBB',
];

/** Canonical plain red pixel Abakua (exact 3px grid for body and every accessory) */
export const getAbakuaSprite = (
  facing: -1 | 1,
  shooting: boolean,
  rocket: boolean,
  propeller = false,
  dizzy = false,
): HTMLCanvasElement => {
  const key = `abaku:${facing}:${shooting ? 1 : 0}:${rocket ? 1 : 0}:${propeller ? 1 : 0}:${dizzy ? 1 : 0}`;
  return cachedCanvas(key, 60, 56, (ctx) => {
    const px = 3;
    const ox = 9;
    const oy = 6;
    ctx.save();
    if (facing === -1) {
      ctx.translate(60, 0);
      ctx.scale(-1, 1);
    }

    // Optional red-and-white Milk-Carton Rocket strapped on back (snapped to 3px grid)
    if (rocket) {
      paintGrid(
        ctx,
        ROCKET_PACK_ROWS,
        {
          R: '#d1201b',
          D: '#8e0f0c',
          W: '#f2f2f2',
          B: '#cbd5e1',
        },
        ox - 3 * px,
        oy + 4 * px,
        px,
      );
    }

    paintGrid(
      ctx,
      ABAKU_ROWS,
      {
        R: '#d1201b',
        D: '#8e0f0c',
        S: '#e8524a',
        W: '#f2f2f2',
        H: '#bdbdbd',
        K: '#111111',
      },
      ox,
      oy,
      px,
    );

    if (dizzy) {
      // Cartoonish knocked-out X-eyes snapped to Abakua's exact 3x3 eye whites
      ctx.fillStyle = '#111111';
      ctx.fillRect(ox + 3 * px, oy + 5 * px, px, px);
      ctx.fillRect(ox + 5 * px, oy + 5 * px, px, px);
      ctx.fillRect(ox + 4 * px, oy + 6 * px, px, px);
      ctx.fillRect(ox + 3 * px, oy + 7 * px, px, px);
      ctx.fillRect(ox + 5 * px, oy + 7 * px, px, px);

      ctx.fillRect(ox + 10 * px, oy + 5 * px, px, px);
      ctx.fillRect(ox + 12 * px, oy + 5 * px, px, px);
      ctx.fillRect(ox + 11 * px, oy + 6 * px, px, px);
      ctx.fillRect(ox + 10 * px, oy + 7 * px, px, px);
      ctx.fillRect(ox + 12 * px, oy + 7 * px, px, px);
    } else {
      // Expressive Abakua pupils looking slightly upward/forward
      ctx.fillStyle = '#111111';
      ctx.fillRect(ox + 5 * px, oy + 5 * px, px, px);
      ctx.fillRect(ox + 11 * px, oy + 5 * px, px, px);
    }

    // Optional spinning Propeller Beanie when soaring (snapped to 3px grid)
    if (propeller) {
      paintGrid(
        ctx,
        ['.YYYYYYYYYY.', '.....GG.....', '..DDDBBDDD..', '..BBBBBBBB..'],
        {
          Y: '#fef08a',
          G: '#d97706',
          B: '#2f6fd6',
          D: '#1d4ed8',
        },
        ox + 2 * px,
        oy - 1 * px,
        px,
      );
    }

    // Cute white milk-splash snout pop when shooting
    if (shooting) {
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(ox + 6 * px, oy + 7 * px, 4 * px, 2 * px);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ox + 7 * px, oy + 6 * px, 2 * px, px);
    }

    ctx.restore();
  });
};

export const getAbakuaDataUrl = (): string => {
  const hit = dataUrlCache.get('abakua-icon');
  if (hit) return hit;
  if (typeof document === 'undefined') return '';
  const url = getAbakuaSprite(1, false, false, false).toDataURL();
  dataUrlCache.set('abakua-icon', url);
  return url;
};

type PixelArt = {
  pal: Record<string, string>;
  rows: string[];
};

/** Regular climb enemies (14×14 at px=3 = 42×42) matching Abakua's self-shaded chunky pixel style */
const ENEMY_ART: Record<EnemyKind, PixelArt> = {
  // Hungry Grey Wolf (pointed ears, fluffy cheeks, golden eyes, snout & fangs)
  thilde: {
    pal: {
      D: '#374151',
      G: '#6b7280',
      L: '#9ca3af',
      W: '#f3f4f6',
      Y: '#facc15',
      K: '#111111',
      P: '#f472b6',
    },
    rows: [
      '..DD......DD..',
      '..DGD....DGD..',
      '.DGPDGGGGDPGD.',
      '.DGGLLLLLLGGD.',
      '.DGGGGGGGGGGD.',
      '.DGYYGGGGYYGD.',
      '.DGYKGGGGKYGD.',
      '..DGGWWWWGGD..',
      '..DGWWKKWWGD..',
      '..DGGWWWWGGD..',
      '...DWWGGWWD...',
      '...DGGGGGGD...',
      '...DDD..DDD...',
      '..............',
    ],
  },
  // Swooping Chestnut Hawk (warm feathered wings, big eyes, hooked yellow beak & talons)
  flyer: {
    pal: {
      D: '#78350f',
      B: '#b45309',
      L: '#d97706',
      C: '#fef3c7',
      W: '#f8fafc',
      Y: '#facc15',
      A: '#ca8a04',
      K: '#111111',
    },
    rows: [
      '....DDDDDD....',
      '...DBLLLLBD...',
      'DD.DBBBBBBD.DD',
      'DLDBWWBBWWBDLD',
      'DBBBWKBBKWBBBD',
      'DDBBWWYYWWBBDD',
      '.DDBBBYYBBBDD.',
      '..DDBBYYBBDD..',
      '...DBCCCCBD...',
      '...DBCCCCBD...',
      '....DBBBBD....',
      '....DYYDYYD...',
      '....A.A.A.A...',
      '..............',
    ],
  },
  // Cow-abducting Alien UFO (glass dome, cute green alien inside, metallic saucer & beam)
  ufo: {
    pal: {
      D: '#334155',
      S: '#94a3b8',
      L: '#e2e8f0',
      C: '#7dd3fc',
      W: '#e0f2fe',
      G: '#4ade80',
      E: '#16a34a',
      Y: '#facc15',
      K: '#111111',
      B: 'rgba(74, 222, 128, 0.5)',
    },
    rows: [
      '....CCCCCC....',
      '...CWWCCGGC...',
      '...CWGGGGGC...',
      '...CGKGKGGC...',
      '...CEGGGGEC...',
      '.DDSSSSSSSSDD.',
      'DLLSSSSSSSSLLD',
      'DSYSSSYSSSYSSD',
      '.DDDDDDDDDDDD.',
      '...BBBBBBBB...',
      '....BBBBBB....',
      '....BBBBBB....',
      '.....BBBB.....',
      '..............',
    ],
  },
  // Armored Polar Bear (IceTower snow palette + steel battle helmet + red visor)
  iceguard: {
    pal: {
      D: '#94a3b8',
      W: '#f3f7fb',
      C: '#dbe5ef',
      H: '#334155',
      M: '#64748b',
      R: '#ef4444',
      K: '#111111',
    },
    rows: [
      '..DD......DD..',
      '.DWWDDDDDDWWD.',
      '.DWHMMMMMMHWD.',
      '.DHHHHHHHHHHD.',
      '.DHHWWWWWWHD..',
      '.DWWRRWWWRRWD.',
      '.DWWWWWWWWWWC.',
      '..DWWWWWWWWC..',
      '..DWWWKKWWWC..',
      '..DWWCCCCWWC..',
      '..DWWKKKKWWC..',
      '...DWWWWWWC...',
      '...DDD..DDD...',
      '..............',
    ],
  },
  // Grumpy Frost Snowman (high-altitude ranged thrower: top hat, red scarf, carrot nose & snowball)
  thrower: {
    pal: {
      H: '#334155',
      M: '#475569',
      R: '#d1201b',
      A: '#8e0f0c',
      D: '#94a3b8',
      W: '#f3f7fb',
      C: '#dbe5ef',
      K: '#111111',
      O: '#f97316',
      B: '#7dd3fc',
    },
    rows: [
      '....HHHHHH....',
      '....HMMMMH....',
      '....HRRRRH....',
      '..HHHHHHHHHH..',
      '...DWWWWWWC...',
      '...DWKWWKWC...',
      '...DWWOOOWC...',
      '..AARRRRRRAA..',
      '.BBDWWWWWWCAA.',
      'BBWDWWKWWWCAA.',
      '.BBDWWWWWWC...',
      '..DDWWWWWWCC..',
      '...DCCCCCCCD..',
      '....DDDDDDD...',
    ],
  },
};

export const getEnemySprite = (kind: EnemyKind): HTMLCanvasElement =>
  cachedCanvas(`enemy:${kind}`, 42, 42, (ctx) => {
    const art = ENEMY_ART[kind];
    paintGrid(ctx, art.rows, art.pal, 0, 0, 3);
  });

/** Red damage-flash silhouette for enemies (matches boss flash, zero ctx.filter) */
export const getEnemyHitSprite = (kind: EnemyKind): HTMLCanvasElement =>
  cachedCanvas(`enemy-hit:${kind}`, 42, 42, (ctx) => {
    const base = getEnemySprite(kind);
    ctx.drawImage(base, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(239, 35, 35, 0.78)';
    ctx.fillRect(0, 0, 42, 42);
    ctx.globalCompositeOperation = 'source-over';
  });

type BossArt = {
  pal: Record<string, string>;
  frames: [string[], string[]];
};

/**
 * Iconic NTNU Linjeforening Mascot Bosses (32×25 at px=3 = 96×75 in 96×76).
 * Uses Abakua's exact 3px pixel density and self-colored deep shadow edges.
 */
const BOSS_ART: Record<BossKind, BossArt> = {
  // Online-ugla: actual navy-and-gold Owl with ear tufts, big round eyes, hooked beak, flapping feathered wings & talons
  online: {
    pal: {
      O: '#0b1e3d',
      N: '#123163',
      B: '#1e4b8c',
      L: '#3b71bd',
      G: '#f9b759',
      Y: '#fde08d',
      A: '#d97706',
      W: '#f8fafc',
      C: '#dbeafe',
      K: '#111111',
    },
    frames: [
      [
        '.........OO..........OO.........',
        '........OGNO........ONGO........',
        '.OO.....OGBBOOOOOOOOBBGO.....OO.',
        'OBLO....OOBBBBBBBBBBBBOO....OLBO',
        'OBLBO..OOBBWWWWWWWWWWBBOO..OBLBO',
        'OBLBBO.OBWWYYWWOOWWYYWWBO.OBBLBO',
        '.OBBBBOOBWYYKWWOOWWKYYWBOOBBBBO.',
        '.OBNNBBOBWYYKWOGGOWKYYWBOBBNNBO.',
        '..OBNNNOBWWYYWOGGOWYYWWBONNNBO..',
        '..OOBNNNOOBWWWOAAOWWWBOONNNBOO..',
        '...OOBNNNOOOOWOAAOWOOOONNNBOO...',
        '....OOOBNNNBWWCWWCWWBNNNBOOO....',
        '......OOBNNBWWCWWCWWBNNBOO......',
        '.......OBNNBWGGGGGGWBNNBO.......',
        '.......OBNNBWGCCCCGWBNNBO.......',
        '.......OBNNBWGCCCCGWBNNBO.......',
        '.......OBNNBWGGGGGGWBNNBO.......',
        '.......OOBNBWWCWWCWWBNBOO.......',
        '........OBNNBWWCCWWBNNBO........',
        '........OOBNNBBWWBBNNBOO........',
        '.........OOBNNNNNNNNBOO.........',
        '.........OOGGOOOOOOGGOO.........',
        '........OGAGGO....OGGAGO........',
        '........O.O.O......O.O.O........',
        '................................',
      ],
      [
        '.........OO..........OO.........',
        '........OGNO........ONGO........',
        '........OGBBOOOOOOOOBBGO........',
        '........OOBBBBBBBBBBBBOO........',
        '.......OOBBWWWWWWWWWWBBOO.......',
        '.......OBWWYYWWOOWWYYWWBO.......',
        '.......OBWYYKWWOOWWKYYWBO.......',
        '......OOBWYYKWOGGOWKYYWBOO......',
        '.....OBBOBWWYYOGGOYYWWBOBBO.....',
        '...OOBLLBOOBWWOAAOWWBOOBLLBOO...',
        '..OBLLBBBNOOOWOAAOWOOONBBBLLBO..',
        '.OBLBBBBNNNBWWCWWCWWBNNNBBBBLBO.',
        'OBLBBNNNNNNBWWCWWCWWBNNNNNNBBLBO',
        'OBBNNNOOBNNBWGGGGGGWBNNBOONNNBBO',
        'OBNNO..OBNNBWGCCCCGWBNNBO..ONNBO',
        '.OO....OBNNBWGCCCCGWBNNBO....OO.',
        '.......OBNNBWGGGGGGWBNNBO.......',
        '.......OOBNBWWCWWCWWBNBOO.......',
        '........OBNNBWWCCWWBNNBO........',
        '........OOBNNBBWWBBNNBOO........',
        '.........OOBNNNNNNNNBOO.........',
        '.........OOGGOOOOOOGGOO.........',
        '........OGAGGO....OGGAGO........',
        '........O.O.O......O.O.O........',
        '................................',
      ],
    ],
  },

  // TIHLDE-pyton: actual coiled blue-and-gold crowned Python snake with slit eyes, fangs & flicking forked tongue
  tihlde: {
    pal: {
      O: '#132863',
      D: '#1e3a8a',
      B: '#2563eb',
      L: '#60a5fa',
      Y: '#facc15',
      G: '#f59e0b',
      E: '#fef08a',
      K: '#111111',
      W: '#f2f2f2',
      R: '#ef4444',
    },
    frames: [
      [
        '............O..OO..O............',
        '............OGOGGOGO............',
        '..........OOGYYYYYYGOO..........',
        '........OOBBBLBBBBBLBBOO........',
        '.......OBBBOOOOBBOOOOBBBO.......',
        '......OBBBOEKBOOBBOKEOBBBO......',
        '......OBBBOEEBOOBBOEEOBBBO......',
        '.......OBBBOOOOBBOOOOBBBO.......',
        '........OBBBKBBBBBBKBBBO........',
        '.........OOBWOBRROBOWBOO........',
        '..........OOBOORROOOBOO.........',
        '.........OOBBBOOOOBBBBO.....OO..',
        '.....OOOOBBLLBBO.OOBBLBBO..OBBO.',
        '...OOBBLLBBBBBO...OBBBBLBO.OBLBO',
        '..OBBBLBBBBDDDO..OOBBBBDDDOOBBO.',
        '.OBBYYYYYYYDDDO.OBBBLBBBBBOOBBO.',
        '.OBBYGGGGGYDDDOOBBLLBBBBDDDOBO..',
        '..OBBDDDDDDDDOOBBYYYYYYYDDDBBO..',
        '...OOBBBBBBBBOOBBYGGGGGYDDDBBO..',
        '....OOBBLLBBBBBBBDDDDDDDDBBBO...',
        '...OOBBBBLBBBBBBBBBBBLLBBBBBO...',
        '..OBBBYYYYYYYYYYYYYYYYYYDDDDO...',
        '..OBBBYGGGGGGGGGGGGGGGGYDDDDO...',
        '...OOOBBDDDDDDDDDDDDDDDDBBOO....',
        '......OOOOOOOOOOOOOOOOOOOO......',
      ],
      [
        '............O..OO..O............',
        '............OGOGGOGO............',
        '..........OOGYYYYYYGOO..........',
        '........OOBBBLBBBBBLBBOO........',
        '.......OBBBOOOOBBOOOOBBBO.......',
        '......OBBBOEKBOOBBOKEOBBBO......',
        '......OBBBOEEBOOBBOEEOBBBO......',
        '.......OBBBOOOOBBOOOOBBBO.......',
        '........OBBBKBBBBBBKBBBO........',
        '.........OOBWOBRROBOWBOO........',
        '..........OOBOORROOOBOO......OO.',
        '.........OOBBBORROBBBBO.....OBBO',
        '.....OOOOBBLLBR..RBLBBBO...OBLBO',
        '...OOBBLLBBBBBO...OBBBBLBO.OBBO.',
        '..OBBBLBBBBDDDO..OOBBBBDDDOOBBO.',
        '.OBBYYYYYYYDDDO.OBBBLBBBBBOOBBO.',
        '.OBBYGGGGGYDDDOOBBLLBBBBDDDOBO..',
        '..OBBDDDDDDDDOOBBYYYYYYYDDDBBO..',
        '...OOBBBBBBBBOOBBYGGGGGYDDDBBO..',
        '....OOBBLLBBBBBBBDDDDDDDDBBBO...',
        '...OOBBBBLBBBBBBBBBBBLLBBBBBO...',
        '..OBBBYYYYYYYYYYYYYYYYYYDDDDO...',
        '..OBBBYGGGGGGGGGGGGGGGGYDDDDO...',
        '...OOOBBDDDDDDDDDDDDDDDDBBOO....',
        '......OOOOOOOOOOOOOOOOOOOO......',
      ],
    ],
  },

  // EMIL-elgen: actual electric Moose with massive palmate antlers, side ears, long moose snout & chin bell
  emil: {
    pal: {
      O: '#2d1204',
      A: '#fde68a',
      T: '#d97706',
      S: '#92400e',
      Z: '#fef08a',
      B: '#451a03',
      M: '#78350f',
      N: '#a16207',
      C: '#ca8a04',
      G: '#16a34a',
      D: '#14532d',
      K: '#111111',
    },
    frames: [
      [
        '.O..O..O................O..O..O.',
        'OAO.OAO.O..............O.OAO.OAO',
        'OATOOATOOAO..........OAOOTAOOTAO',
        'OAAATTTAATO..........OTAATTTAAAO',
        '.OATTSTTTTO..OOOOOO..OTTTTSTTAO.',
        '..OOTTTTTTOOBMMMMMMBOOTTTTTTOO..',
        '....OOSTTTOBMMBZZBMMBOTTTTSOO...',
        '.....OOOSOBMMBZZZZBMMBOSOOO.....',
        '...OOOOBOOBMMMBZZBMMMBOOBOOOO...',
        '..OBMMMBOOBMOZZOOZZOMBOOBMMMBO..',
        '..OBBBBO.OBMOZKOOKZOMBO.OBBBBO..',
        '...OOOO.OOBMMOOOOOOMMBOO.OOOO...',
        '.......ODGBMMMMMMMMMMBGDO.......',
        '......ODGGBMMNNNNNNMMBGGDO......',
        '.....ODGGGBMNCCCCCCNMGBGGDO.....',
        '.....ODGGGBNCCCCCCCCNBGGGDO.....',
        '.....ODDDGBNKCNNNNCKNBGDDDO.....',
        '......ODDGBNKCNNNNCKNBGDDO......',
        '......OODDBNNNNNNNNNNBDDOO......',
        '.......OOOBMMBBBBBBMMBOOO.......',
        '.........OOBMMBBBBMMBOO.........',
        '..........OOBMMMMMMBOO..........',
        '...........OOBBBBBBOO...........',
        '............OOBBBBOO............',
        '.............OOOOOO.............',
      ],
      [
        'ZO.ZO.ZO................OZ.OZ.OZ',
        'OAO.OAO.O..............O.OAO.OAO',
        'OATOOATOOAO..........OAOOTAOOTAO',
        'OAAATTTAATO..........OTAATTTAAAO',
        '.OATTSTTTTO..OOOOOO..OTTTTSTTAO.',
        '..OOTTTTTTOOBMMMMMMBOOTTTTTTOO..',
        '....OOSTTTOBMMBZZBMMBOTTTTSOO...',
        '.....OOOSOBMMBZZZZBMMBOSOOO.....',
        '...OOOOBOOBMMMBZZBMMMBOOBOOOO...',
        '..OBMMMBOOBMOZZOOZZOMBOOBMMMBO..',
        '..OBBBBO.OBMOZKOOKZOMBO.OBBBBO..',
        '...OOOO.OOBMMOOOOOOMMBOO.OOOO...',
        '.......ODGBMMMMMMMMMMBGDO.......',
        '......ODGGBMMNNNNNNMMBGGDO......',
        '.....ODGGGBMNCCCCCCNMGBGGDO.....',
        '.....ODGGGBNCCCCCCCCNBGGGDO.....',
        '.....ODDDGBNKCNNNNCKNBGDDDO.....',
        '......ODDGBNKCNNNNCKNBGDDO......',
        '......OODDBNNNNNNNNNNBDDOO......',
        '.......OOOBMMBBBBBBMMBOOO.......',
        '.........OOBMMBBBBMMBOO.........',
        '..........OOBMMMMMMBOO..........',
        '...........OOBBBBBBOO...........',
        '............OOBBBBOO............',
        '.............OOOOOO.............',
      ],
    ],
  },

  // Mannhullet-ubåten: sleek yellow-and-navy marine submarine with curved periscope, portholes & spinning propeller
  mannhullet: {
    pal: {
      O: '#122642',
      Y: '#facc15',
      G: '#eab308',
      A: '#ca8a04',
      N: '#1e3a5f',
      D: '#0f223d',
      C: '#38bdf8',
      W: '#e0f2fe',
      B: '#94a3b8',
    },
    frames: [
      [
        '..............OOOOOO............',
        '..............OYYCWOO...........',
        '..............OYOCWOO...........',
        '..............OYOOOO............',
        '..............OYO...............',
        '...........OOOOOOOOO............',
        '..........OYYYYYYYYYO...........',
        '..........ONNNNNNNNNO...........',
        '..........OGGGGGGGGGO...........',
        '......OOOOOOOOOOOOOOOOOO........',
        '....OOYYYYYYYYYYYYYYYYYYOO......',
        '...OYYYYYYYYYYYYYYYYYYYYYYO.....',
        '.OOYYYYOOCOYYOOCOYYOOCOYYYYO....',
        'OAAOYYOCWWCOOCWWCOOCWWCOYYYYO...',
        'OAAOBOOCWWCOOCWWCOOCWWCOYYYYYO..',
        'OAAOBBOOCCOOGOCCOOGOCCOOGGGGGO..',
        'OAAOBOOGGGGGGGGGGGGGGGGGGGGGGO..',
        '.OOONNNNNNNNNNNNNNNNNNNNNNNNO...',
        '...ONDDDDDDDDDDDDDDDDDDDDDNO....',
        '....OODDDDDDDDDDDDDDDDDDDOO.....',
        '......OOOOOOOOOOOOOOOOOOO.......',
        '...........OOBBBBBOO............',
        '............OOOOOOO.............',
        '................................',
        '................................',
      ],
      [
        '..............OOOOOO............',
        '..............OYYWWOO...........',
        '..............OYOWCOO...........',
        '..............OYOOOO............',
        '..............OYO...............',
        '...........OOOOOOOOO............',
        '..........OYYYYYYYYYO...........',
        '..........ONNNNNNNNNO...........',
        '..........OGGGGGGGGGO...........',
        '......OOOOOOOOOOOOOOOOOO........',
        '....OOYYYYYYYYYYYYYYYYYYOO......',
        '...OYYYYYYYYYYYYYYYYYYYYYYO.....',
        'W..OYYYOOCOYYOOCOYYOOCOYYYYO....',
        '.OO.YYOCWWCOOCWWCOOCWWCOYYYYO...',
        'OAAOBOOCWWCOOCWWCOOCWWCOYYYYYO..',
        'OAAOBBOOCCOOGOCCOOGOCCOOGGGGGO..',
        '.OO.BOOGGGGGGGGGGGGGGGGGGGGGGO..',
        'W..ONNNNNNNNNNNNNNNNNNNNNNNNO...',
        '...ONDDDDDDDDDDDDDDDDDDDDDNO....',
        '....OODDDDDDDDDDDDDDDDDDDOO.....',
        '......OOOOOOOOOOOOOOOOOOO.......',
        '...........OOBBBBBOO............',
        '............OOOOOOO.............',
        '................................',
        '................................',
      ],
    ],
  },

  // Nabla-vokteren: sculpted floating crystal Nabla (∇) guardian with glowing arcane eye & orbiting runes
  nabla: {
    pal: {
      O: '#2b0f54',
      D: '#4c1d95',
      P: '#7e22ce',
      V: '#a855f7',
      L: '#e9d5ff',
      C: '#38bdf8',
      W: '#f8fafc',
    },
    frames: [
      [
        '................................',
        '..OOOOOOOOOOOOOOOOOOOOOOOOOOOO..',
        '..OLLLLLLLLLLLLLLLLLLLLLLLLLLO..',
        '..OLVVVVVVVVVVVVVVVVVVVVVVVVDO..',
        '...OLVPPPPPPPPPPPPPPPPPPPPVDO...',
        '...OLVPPPPOOOOOOOOOOPPPPPVDO....',
        '....OVPPPOCCWWWWWWCCOPPPVDO.....',
        '.O..OLVPPOCWWCCCCWWCOPPVDO...O..',
        'OCO..OVPPOCWCCOOCCWCOPPVO...OCO.',
        '.O...OLVPPOCCWWWWCCOPPVO.....O..',
        '......OVPPPOOOOOOOOPPVO.........',
        '......OLVPPPPPPPPPPPVDO.........',
        '.......OVPPPPPPPPPPVDO..........',
        '.......OLVPPPPPPPPVDO...........',
        '........OVPPPPPPPVDO............',
        '........OLVPPPPPVDO.............',
        '.........OVPPPPVDO..............',
        '.........OLVPPVDO...............',
        '..........OVPVDO................',
        '..........OLVDO.................',
        '...........OVO..................',
        '...........ODO..................',
        '............O...................',
        '................................',
        '................................',
      ],
      [
        '................................',
        '..OOOOOOOOOOOOOOOOOOOOOOOOOOOO..',
        '..OLLLLLLLLLLLLLLLLLLLLLLLLLLO..',
        '..OLVVVVVVVVVVVVVVVVVVVVVVVVDO..',
        '...OLVPPPPPPPPPPPPPPPPPPPPVDO...',
        '...OLVPPPPOOOOOOOOOOPPPPPVDO....',
        '....OVPPPOCCWWWWWWCCOPPPVDO.....',
        '....OLVPPOCWWCCCCWWCOPPVDO......',
        '.....OVPPOCWCCOOCCWCOPPVO.......',
        '.O...OLVPPOCCWWWWCCOPPVO.....O..',
        'OCO...OVPPPOOOOOOOOPPVO.....OCO.',
        '.O....OLVPPPPPPPPPPPVDO......O..',
        '.......OVPPPPPPPPPPVDO..........',
        '.......OLVPPPPPPPPVDO...........',
        '........OVPPPPPPPVDO............',
        '........OLVPPPPPVDO.............',
        '.........OVPPPPVDO..............',
        '.........OLVPPVDO...............',
        '..........OVPVDO................',
        '..........OLVDO.................',
        '...........OVO..................',
        '...........ODO..................',
        '............O...................',
        '................................',
        '................................',
      ],
    ],
  },

  // Delta-prisme: sculpted fiery crystalline Delta (Δ) prism with flame fins & glowing eyes
  delta: {
    pal: {
      O: '#5c1a08',
      D: '#9a3412',
      R: '#ea580c',
      F: '#f97316',
      Y: '#facc15',
      W: '#fef9c3',
    },
    frames: [
      [
        '...............OO...............',
        '..............OYYO..............',
        '.............OYFFYO.............',
        '............OYFFFFYO............',
        '...........OYFFWWFFYO...........',
        '..........OYFFWWWWFFYO..........',
        '.........OYFFFRRRRFFFDO.........',
        '........OYFFRRRRRRRRFFDO........',
        '.......OYFFRRRRRRRRRRFFDO.......',
        '......OYFFRROOORROOORRFFDO......',
        '.....OYFFRROWWORROWORRFFDO......',
        '....OYFFRRROWYORROWYORRFFDO.....',
        '.O..OYFFRRROOORROOORRFFFDO...O..',
        'OYO.OYFFRRRRRRRRRRRRRRFFDO..OYO.',
        'OFYO.OYFFRRRRRYYYYRRRRFFDO.OYFO.',
        '.OO..OYFFRRRRYYYYYYRRRFFDO..OO..',
        '....OYFFRRRRRYYYYYYRRRRFFDO.....',
        '...OYFFRRRRRRRRRRRRRRRRRFFDO....',
        '..OYFFRRRRRRRRRRRRRRRRRRRFFDO...',
        '..OYFFDDDDDDDDDDDDDDDDDDDDDDO...',
        '..OOOOOOOOOOOOOOOOOOOOOOOOOO....',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
      [
        '...............OO...............',
        '..............OWWO..............',
        '.............OYFFYO.............',
        '............OYFFFFYO............',
        '...........OYFFWWFFYO...........',
        '..........OYFFWWWWFFYO..........',
        '.........OYFFFRRRRFFFDO.........',
        '........OYFFRRRRRRRRFFDO........',
        '.......OYFFRRRRRRRRRRFFDO.......',
        '......OYFFRROOORROOORRFFDO......',
        '.O...OYFFRROWWORROWORRFFDO...O..',
        'OYO.OYFFRRROWYORROWYORRFFDO.OYO.',
        'OFYOOYFFRRROOORROOORRFFFDOOOYFO.',
        '.OO.OYFFRRRRRRRRRRRRRRFFDO..OO..',
        '.....OYFFRRRRRYYYYRRRRFFDO......',
        '....OYFFRRRRRYYYYYYRRRFFDO......',
        '....OYFFRRRRRYYYYYYRRRRFFDO.....',
        '...OYFFRRRRRRRRRRRRRRRRRFFDO....',
        '..OYFFRRRRRRRRRRRRRRRRRRRFFDO...',
        '..OYFFDDDDDDDDDDDDDDDDDDDDDDO...',
        '..OOOOOOOOOOOOOOOOOOOOOOOOOO....',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    ],
  },

  // Omega-kongen: sculpted golden Ω colossus with royal ruby crown & glowing red eyes
  omega: {
    pal: {
      O: '#181c28',
      K: '#111827',
      S: '#242c3d',
      A: '#b45309',
      G: '#f2c94c',
      Y: '#fef08a',
      R: '#ef4444',
      W: '#f8fafc',
    },
    frames: [
      [
        '.........O.....OO.....O.........',
        '.........OG...OGGO...GO.........',
        '.........OGG.OGYRGO.GGO.........',
        '.........OGGGGYRRYGGGGO.........',
        '.........OYYYYYYYYYYYYO.........',
        '........OOOOOOOOOOOOOOOO........',
        '......OOYYYYYYYYYYYYYYYYOO......',
        '.....OYGGGGGGGGGGGGGGGGGGYO.....',
        '....OYGGGOOOOOOOOOOOOGGGGAO.....',
        '...OYGGGOSSSSSSSSSSSSOGGGAO.....',
        '...OGGGOSKSSSOOSSOSSKSOGGAO.....',
        '..OYGGOSKSSORROORROSSKSOGGAO....',
        '..OGGGOSKSSORYOORYOSSKSOGGAO....',
        '..OGGGOSKSSORROORROSSKSOGGAO....',
        '..OYGGOSKSSSOOSSOSSKSOGGGAO.....',
        '...OGGGOSKSSSSSSSSSSKOGGAO......',
        '...OAGGGOKKKKKKKKKKKOGGGAO......',
        '....OAGGGGOOOOOOOOOGGGGAO.......',
        '.....OAAAGGO.....OGGAAAO........',
        '.....OOGGGGO.....OGGGGOO........',
        '...OOYYYYYYO.....OYYYYYYOO......',
        '..OYYYYGGGGO.....OGGGGYYYYO.....',
        '..OAAAAAAAOO.....OOAAAAAAAO.....',
        '..OOOOOOOOO.......OOOOOOOOO.....',
        '................................',
      ],
      [
        '.........Y.....OO.....Y.........',
        '.........OG...OGGO...GO.........',
        '.........OGG.OGWRGO.GGO.........',
        '.........OGGGGYRRYGGGGO.........',
        '.........OYYYYYYYYYYYYO.........',
        '........OOOOOOOOOOOOOOOO........',
        '......OOYYYYYYYYYYYYYYYYOO......',
        '.....OYGGGGGGGGGGGGGGGGGGYO.....',
        '....OYGGGOOOOOOOOOOOOGGGGAO.....',
        '...OYGGGOSSSSSSSSSSSSOGGGAO.....',
        '...OGGGOSKSSSOOSSOSSKSOGGAO.....',
        '..OYGGOSKSSORROORROSSKSOGGAO....',
        '..OGGGOSKSSOWYOOWYOSSKSOGGAO....',
        '..OGGGOSKSSORROORROSSKSOGGAO....',
        '..OYGGOSKSSSOOSSOSSKSOGGGAO.....',
        '...OGGGOSKSSSSSSSSSSKOGGAO......',
        '...OAGGGOKKKKKKKKKKKOGGGAO......',
        '....OAGGGGOOOOOOOOOGGGGAO.......',
        '.....OAAAGGO.....OGGAAAO........',
        '.....OOGGGGO.....OGGGGOO........',
        '...OOYYYYYYO.....OYYYYYYOO......',
        '..OYYYYGGGGO.....OGGGGYYYYO.....',
        '..OAAAAAAAOO.....OOAAAAAAAO.....',
        '..OOOOOOOOO.......OOOOOOOOO.....',
        '................................',
      ],
    ],
  },
};

export const getBossSprite = (
  kind: BossKind,
  frame: 0 | 1 = 0,
): HTMLCanvasElement =>
  cachedCanvas(`boss:${kind}:${frame}`, 96, 76, (ctx) => {
    const art = BOSS_ART[kind];
    paintGrid(ctx, art.frames[frame], art.pal, 0, 0, 3);
  });

/** Red silhouette damage-flash variant of each boss sprite (cross-browser, zero ctx.filter) */
export const getBossHitSprite = (
  kind: BossKind,
  frame: 0 | 1 = 0,
): HTMLCanvasElement =>
  cachedCanvas(`boss-hit:${kind}:${frame}`, 96, 76, (ctx) => {
    const base = getBossSprite(kind, frame);
    ctx.drawImage(base, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(239, 35, 35, 0.78)';
    ctx.fillRect(0, 0, 96, 76);
    ctx.globalCompositeOperation = 'source-over';
  });

/** Pickups (10×10 at px=3 = 30×30) matching Abakua's exact 3px self-shaded pixel style */
const PICKUP_ART: Record<PickupKind, PixelArt> = {
  // Classic red-and-gold Abakule
  bead: {
    pal: {
      R: '#d1201b',
      D: '#8e0f0c',
      S: '#f26a65',
      W: '#f2f2f2',
      G: '#f2c94c',
      A: '#b45309',
    },
    rows: [
      '..........',
      '...DDDD...',
      '..DRSSRD..',
      '.DRWRRRRD.',
      'AGDRRRRRDA',
      'GGDRRRRRDG',
      '.DRRRRRDD.',
      '..DRRRDD..',
      '...DDDD...',
      '..........',
    ],
  },
  // Norwegian red-and-white Milk Carton Rocket
  rocket: {
    pal: {
      R: '#d1201b',
      D: '#8e0f0c',
      W: '#f2f2f2',
      B: '#cbd5e1',
      C: '#38bdf8',
      L: '#e0f2fe',
    },
    rows: [
      '....DD....',
      '...DRRD...',
      '..DRRRRD..',
      '..DWWWWB..',
      '..DWWWWB..',
      '..DRRRRD..',
      '..DWWWWB..',
      '..DBBBBB..',
      '...CLLC...',
      '....CC....',
    ],
  },
  // Spinning Propeller Beanie
  cape: {
    pal: {
      Y: '#fef08a',
      G: '#d97706',
      B: '#2f6fd6',
      N: '#1d4ed8',
      R: '#d1201b',
      D: '#8e0f0c',
    },
    rows: [
      '..........',
      '.YYYYYYYY.',
      '....GG....',
      '...NBBBN..',
      '..NBBRBBN.',
      '..NBBRBBN.',
      '.NNBBRBBNN',
      '.NNNNNNNN.',
      '..........',
      '..........',
    ],
  },
  // Creamy Milk-Bubble Shield
  shield: {
    pal: {
      B: '#0284c7',
      C: '#38bdf8',
      L: '#bae6fd',
      W: '#ffffff',
    },
    rows: [
      '...BBBB...',
      '.BBCCCCBB.',
      '.BCWWLLCB.',
      'BCWWLLLLCB',
      'BCWLLLLLCB',
      'BCLLLLLLCB',
      'BCLLLLCCCB',
      '.BCLLCCCB.',
      '.BBCCCCBB.',
      '...BBBB...',
    ],
  },
  // Horseshoe Abakule Magnet
  magnet: {
    pal: {
      R: '#d1201b',
      D: '#8e0f0c',
      S: '#e8524a',
      W: '#f2f2f2',
      G: '#94a3b8',
    },
    rows: [
      '..........',
      '.WWG..GWW.',
      '.WWG..GWW.',
      '.DRD..DRD.',
      '.SRD..DRS.',
      '.DRD..DRD.',
      '.DRRDDDRD.',
      '..DRRRRD..',
      '...DDDD...',
      '..........',
    ],
  },
};

export const getPickupSprite = (kind: PickupKind): HTMLCanvasElement =>
  cachedCanvas(`pickup:${kind}`, 30, 30, (ctx) => {
    const art = PICKUP_ART[kind];
    paintGrid(ctx, art.rows, art.pal, 0, 0, 3);
  });

/** Crisp 3px pixel-art Milk Droplet shot (matches Abakua's pixel grid, no vector arcs) */
export const getMilkShotSprite = (mega: boolean): HTMLCanvasElement =>
  cachedCanvas(
    `shot:${mega ? 1 : 0}`,
    mega ? 18 : 15,
    mega ? 21 : 18,
    (ctx) => {
      if (mega) {
        paintGrid(
          ctx,
          [
            '..BB..',
            '.BWWB.',
            'BWWWWB',
            'BWWWWB',
            'BWWLLB',
            '.BLLB.',
            '..LL..',
          ],
          {
            W: '#ffffff',
            L: '#bae6fd',
            B: '#38bdf8',
          },
          0,
          0,
          3,
        );
      } else {
        paintGrid(
          ctx,
          ['..B..', '.BWB.', 'BWWWB', 'BWWLB', '.BLB.', '..L..'],
          {
            W: '#ffffff',
            L: '#bae6fd',
            B: '#7dd3fc',
          },
          0,
          0,
          3,
        );
      }
    },
  );

/** Crisp 3px pixel-art Crescent Moon for Melkeveien night sky */
export const getMoonSprite = (): HTMLCanvasElement =>
  cachedCanvas('sky:moon', 48, 48, (ctx) => {
    paintGrid(
      ctx,
      [
        '.....GGGG.......',
        '...GGYYYYG......',
        '..GYYYYGG.......',
        '.GYYYYG.........',
        '.GYYYG..........',
        'GYYYG...........',
        'GYYYG...........',
        'GYYYG...........',
        'GYYYG...........',
        'GYYYYG..........',
        '.GYYYYG.......G.',
        '.GYYYYYGG...GGY.',
        '..GYYYYYYYYYYYG.',
        '...GGYYYYYYYYG..',
        '.....GGYYYYGG...',
        '.......GGGG.....',
      ],
      {
        Y: '#fef08a',
        G: '#eab308',
      },
      0,
      0,
      3,
    );
  });

/** Crisp 3px pixel-art Ringed Abakus Planet for high-altitude space sky */
export const getPlanetSprite = (): HTMLCanvasElement =>
  cachedCanvas('sky:planet', 66, 48, (ctx) => {
    paintGrid(
      ctx,
      [
        '......................',
        '........DDDDDD........',
        '......DDRRSSRRDD......',
        '.....DRRWWWRRRRRD.....',
        '....DRRWWWRRRRRRRD....',
        '....DRRRRRRRRRRRRD.WW.',
        '...DRRRRRRRRRRRWWWWW..',
        '...DRRRRRRRRRWWWWDD...',
        '..WWWRRRRRRWWWWDRD....',
        'WWWWWRRRRWWWWWRRRD....',
        'WW..WWWWWWWWRRRRDD....',
        '....DRRRRRRRRRRRD.....',
        '.....DRRRRRRRRRD......',
        '......DDRRRRRDD.......',
        '........DDDDDD........',
        '......................',
      ],
      {
        R: '#d1201b',
        D: '#8e0f0c',
        S: '#e8524a',
        W: '#f2f2f2',
      },
      0,
      0,
      3,
    );
  });

/** Boss Hazards (12×12 at px=3 = 36×36) matching Abakua's exact 3px pixel style */
export const getHazardSprite = (
  kind: HazardKind,
  accentColor = '#f2c94c',
): HTMLCanvasElement =>
  cachedCanvas(`hazard:${kind}:${accentColor}`, 36, 36, (ctx) => {
    if (kind === 'bomb') {
      paintGrid(
        ctx,
        [
          '.....YY.....',
          '....YRY.....',
          '.....AA.....',
          '...GGGGG....',
          '..DDDRRDD...',
          '.DDRSSRRDD..',
          '.DRWRRRRRD..',
          '.DRRRRRRRD..',
          '.DRRRYRRRD..',
          '..DRRRRRD...',
          '...DDDDD....',
          '............',
        ],
        {
          Y: '#facc15',
          R: '#d1201b',
          D: '#7f1d1d',
          S: '#f87171',
          W: '#fef2f2',
          G: '#475569',
          A: '#92400e',
        },
        0,
        0,
        3,
      );
    } else if (kind === 'grinder') {
      paintGrid(
        ctx,
        [
          '....SSSS....',
          '....SLLS....',
          '..SSDDDDSS..',
          '..SLDDDDLS..',
          'SSDDAAAADDSS',
          'SLDDAKKADDLS',
          'SLDDAKKADDLS',
          'SSDDAAAADDSS',
          '..SLDDDDLS..',
          '..SSDDDDSS..',
          '....SLLS....',
          '....SSSS....',
        ],
        {
          S: '#64748b',
          L: '#e2e8f0',
          D: '#334155',
          A: accentColor === '#f2c94c' ? '#f2c94c' : '#d1201b',
          K: '#111111',
        },
        0,
        0,
        3,
      );
    } else if (kind === 'mine') {
      paintGrid(
        ctx,
        [
          '.....YY.....',
          '.....DD.....',
          '..Y.DDDD.Y..',
          '...DSLLSD...',
          '..DSLRRLSD..',
          'YDDSRRRRSDDY',
          'YDDSRRRRSDDY',
          '..DSLRRLSD..',
          '...DSLLSD...',
          '..Y.DDDD.Y..',
          '.....DD.....',
          '.....YY.....',
        ],
        {
          D: '#334155',
          S: '#64748b',
          L: '#cbd5e1',
          Y: '#facc15',
          R: '#ef4444',
        },
        0,
        0,
        3,
      );
    } else if (kind === 'boomerang') {
      paintGrid(
        ctx,
        [
          '............',
          '.DDDDDDDDDD.',
          '.DLLLLLLLLD.',
          '..DVVVVVVD..',
          '..DVVVVVVD..',
          '...DVVVVD...',
          '...DVVVVD...',
          '....DVVD....',
          '....DVVD....',
          '.....DD.....',
          '............',
          '............',
        ],
        {
          D: '#4c1d95',
          V: '#a855f7',
          L: '#e9d5ff',
        },
        0,
        0,
        3,
      );
    } else if (kind === 'snowball') {
      paintGrid(
        ctx,
        [
          '............',
          '............',
          '....BBBB....',
          '...BLLLLB...',
          '..BLWWWWLB..',
          '..BLWWWWLB..',
          '..BLLWWLLB..',
          '..BBLLLLBB..',
          '...BBBBBB...',
          '............',
          '............',
          '............',
        ],
        {
          B: '#60a5fa',
          L: '#bae6fd',
          W: '#ffffff',
        },
        0,
        0,
        3,
      );
    } else {
      paintGrid(
        ctx,
        [
          '.....DD.....',
          '....DYYD....',
          '....DFFDD...',
          '...DFWWFD...',
          '...DFWWFD...',
          '..DFFFFFFD..',
          '..DFFFFFFD..',
          '.DFFFFFFFFD.',
          '.DDDDDDDDDD.',
          '............',
          '............',
          '............',
        ],
        {
          D: '#7c2d12',
          F: accentColor,
          Y: '#facc15',
          W: '#fef9c3',
        },
        0,
        0,
        3,
      );
    }
  });
