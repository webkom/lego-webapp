import { ABAKU_ROWS, toDataUri } from '../IceTower/iceTowerSprites';
import { abakuPalette } from '../engine/sprites';
import { BUILDINGS } from './data';
import { LEADERS } from './leaders';
import type { Kind, UnitType } from './data';
import type { LeaderId } from './leaders';

type Palette = Record<string, string>;

/** The source is for images on the page, and the rest is for the canvas */
export type Sprite = { src: string; rows: string[]; palette: Palette };

const createSprite = (palette: Palette, rows: string[]): Sprite => ({
  src: toDataUri(palette, rows),
  rows,
  palette,
});

const PALETTE: Palette = {
  K: '#111111',
  w: '#ffffff',
  q: '#9db4c7',
  G: '#1f7a3a',
  g: '#2f9e50',
  Y: '#f2c94c',
  B: '#7a4a22',
  b: '#c8955c',
  o: '#f2842b',
};

/** Draws an outfit on top of Abakua: '.' keeps the pixel and ' ' erases it */
const dress = (outfit: Record<number, string>) =>
  ABAKU_ROWS.map((row, r) =>
    row
      .split('')
      .map((ch, c) => {
        const pixel = outfit[r]?.[c] ?? '.';
        if (pixel !== '.') return pixel;
        // Pupils
        return r === 7 && (c === 4 || c === 11) ? 'K' : ch;
      })
      .join(''),
  );

const WORKSHOP = [
  '................',
  '.......ww..BB...',
  '......wwww.BB...',
  '.....wwRRwwBB...',
  '....wwRRRRwwB...',
  '...wwRRRRRRww...',
  '..wwRRRRRRRRww..',
  '.wwRRRRRRRRRRww.',
  '.w.bbbbbbbbbb.w.',
  '...bbbbbbbbbb...',
  '...bYYbbbbYYb...',
  '...bYYbBBbYYb...',
  '...bbbbBBbbbb...',
  '...bbbbBBbbbb...',
  '...bbbbBBbbbb...',
  '..wwwwwwwwwwww..',
];

const HOUSE = [
  '................',
  '................',
  '.......ww.......',
  '.....wwRRww.....',
  '...wwRRRRRRww...',
  '.wwRRRRRRRRRRww.',
  'wwRRRRRRRRRRRRww',
  '..BBBBBBBBBBBB..',
  '..bbbbbbbbbbbb..',
  '..BBYYBBBKKKBB..',
  '..bbYYbbbKKKbb..',
  '..BBBBBBBKKKBB..',
  '..bbbbbbbKKKbb..',
  '.wwwwwwwwwwwwww.',
  '................',
  '................',
];

const BARRACKS = [
  '.......BRRR.....',
  '.......BRRRR....',
  '.......BRRR.....',
  '.......B........',
  '.qq.qq.qq.qq.qq.',
  '.qqqqqqqqqqqqqq.',
  '.qRRRRRRRRRRRRq.',
  '.qRRRRRRRRRRRRq.',
  '.qqqqqqqqqqqqqq.',
  '.qHqqqqqqqqqqHq.',
  '.qHHqqKKKKqqHHq.',
  '.qqqqKKKKKKqqqq.',
  '.qqqqKKKKKKqqqq.',
  '.qqqqKKKKKKqqqq.',
  '.qqqqKKKKKKqqqq.',
  'wwwwwwwwwwwwwwww',
];

const FORTRESS = [
  '....qq.qq.qq....',
  '....qqqqqqqq....',
  '....qRRRRRRq....',
  '....qRRRRRRq....',
  '....qqqqqqqq....',
  '.....qqqqqq.....',
  '.....qqKKqq.....',
  '.....qqKKqq.....',
  '.....qqqqqq.....',
  '.....qHqqqq.....',
  '.....qqqqHq.....',
  '.....qqqqqq.....',
  '.....qHqqqq.....',
  '....qqqqqqqq....',
  '....qqqqqqqq....',
  '...wwwwwwwwww...',
];

const MAST = [
  '.......YY.......',
  '....Y..YY..Y....',
  '...Y...qq...Y...',
  '....Y..qq..Y....',
  '.......qq.......',
  '......qqqq......',
  '......qRRq......',
  '......qqqq......',
  '.....qq..qq.....',
  '.....qqqqqq.....',
  '.....qRRRRq.....',
  '.....qqqqqq.....',
  '....qq....qq....',
  '....qqqqqqqq....',
  '...RRRRRRRRRR...',
  '..wwwwwwwwwwww..',
];

const CANNON = [
  '................',
  '................',
  '..........KKK...',
  '........RRRKKK..',
  '......RRRRRRKK..',
  '....RRRRRRRRR...',
  '...RRRRRRRRR....',
  '..DRRRRRRRR.....',
  '..DDRRRRRR......',
  '...DDRRBBBB.....',
  '....BBBBBBBBB...',
  '...BBKKBBBKKBB..',
  '....KqqKBKqqK...',
  '....KqqK.KqqK...',
  '.....KK...KK....',
  '..wwwwwwwwwwww..',
];

const BAR = [
  '................',
  '..YYYYYYYYYYYY..',
  '..YRRYRRYRRYRY..',
  '..YYYYYYYYYYYY..',
  '.RRwwRRwwRRwwRR.',
  '.RRwwRRwwRRwwRR.',
  '..B..........B..',
  '..B..oo..oo..B..',
  '..B..ww..ww..B..',
  '.BBBBBBBBBBBBBB.',
  '..bbbbbbbbbbbb..',
  '..bBBbbBBbbBBb..',
  '..bbbbbbbbbbbb..',
  '..bBBbbBBbbBBb..',
  '..bbbbbbbbbbbb..',
  '.wwwwwwwwwwwwww.',
];

const STORAGE = [
  '................',
  '................',
  '..RRRRRRRRRRRR..',
  '.RRRRRRRRRRRRRR.',
  '.DDDDDDDDDDDDDD.',
  '..B..........B..',
  '..B..........B..',
  '..B.....bbbb.B..',
  '..B.....bBBb.B..',
  '..B.....bbbb.B..',
  '..BbbbbbbbbbbB..',
  '..BYBYBYBYBYbB..',
  '..BbbbbbbbbbbB..',
  '..BYBYBYBYBYbB..',
  '..BbbbbbbbbbbB..',
  '.wwwwwwwwwwwwww.',
];

const WALL = [
  '................',
  '................',
  '..wwwwwwwwwwww..',
  '.wwwwwwwwwwwwww.',
  '.qqqqqqqHqqqqqq.',
  '.qqqqqqqHqqqqqq.',
  '.HHHHHHHHHHHHHH.',
  '.RRRRRRRRRRRRRR.',
  '.RRRRRRRRRRRRRR.',
  '.HHHHHHHHHHHHHH.',
  '.qqqHqqqqqqqHqq.',
  '.qqqHqqqqqqqHqq.',
  '.HHHHHHHHHHHHHH.',
  '.qqqqqqqHqqqqqq.',
  '.qqqqqqqHqqqqqq.',
  '................',
];

const ROWS: Record<Kind, string[]> = {
  elf: dress({
    0: '      GGGG      ',
    1: '    GGGGGGGG    ',
    2: '   GGGGGGGGGG   ',
    3: '..wwwwwwwwwwww..',
    12: '....AAAAAAAA....',
    13: '...AAAAAAAAAA...',
  }),
  swordsman: dress({
    0: '   KKKKKKKKKK   ',
    1: '   KKKKKKKKKK   ',
    2: '   KKKKYYKKKK   ',
    3: '..YYYYYYYYYYYY..',
    12: '....AAAAAAAA....',
    13: '..YYAAAAAAAAYY..',
  }),
  reindeer: dress({
    0: 'B B B      B B B',
    1: ' BBBB      BBBB ',
    2: '   BB      BB   ',
    8: '.....bbbbbb.....',
    9: '....bbboobbb....',
    10: '....bbboobbb....',
    11: '.....bbbbbb.....',
    12: '....AAAAAAAA....',
    13: '...AAAAAAAAAA...',
  }),
  snowman: dress({
    9: '.....ooooo......',
    10: '..AAAAAAAAAAAA..',
    11: '.qwwwwwwwwwwwwq.',
    12: '.qwwwwwKKwwwwwq.',
    13: '.qwwwwwwwwwwwwq.',
    14: '.qwwwwwKKwwwwwq.',
    15: '..qqqqqqqqqqqq..',
  }),
  robot: dress({
    0: '       YY       ',
    1: '       qq       ',
    2: '  qqqqqqqqqqqq  ',
    3: '..qqqqqqqqqqqq..',
    5: '..KKKKKKKKKKKK..',
    6: '..KKggKKKKggKK..',
    7: '..KKKKKKKKKKKK..',
    12: '....AAAAAAAA....',
    13: '..qAAAYYYYAAAq..',
  }),
  drone: dress({
    0: 'KKKKKK    KKKKKK',
    1: '  qq        qq  ',
    2: '  qqqqqqqqqqqq  ',
    12: '....AAAAAAAA....',
    14: '    qq    qq    ',
    15: '   qqqq  qqqq   ',
  }),
  hacker: dress({
    0: '                ',
    1: '    KKKKKKKK    ',
    2: '   KKKKKKKKKK   ',
    3: '..KKKKKKKKKKKK..',
    4: '.KKRRRRRRRRRRKK.',
    5: '..KKKKKRRKKKKK..',
    6: '..KgggKKKKgggK..',
    7: '..KKKKKRRKKKKK..',
    12: '....AAAAAAAA....',
    13: '...KqqqqqqqqK...',
  }),
  runner: dress({
    0: '                ',
    1: '                ',
    2: '                ',
    3: '..wwwwwwwwwwww..',
    11: '...wwwwwwwwww...',
    12: '....wAAKKAAw....',
    13: '..wwAAAAAAAAww..',
    14: '...RRRR..RRRR...',
    15: '..GGGG....GGGG..',
  }),
  goat: dress({
    0: '  YYY      YYY  ',
    1: ' YY YY    YY YY ',
    2: ' Y   Y    Y   Y ',
    8: '.....bbbbbb.....',
    9: '....bbKbbKbb....',
    10: '....bbbbbbbb....',
    11: '.....wwwwww.....',
    12: '....AAwwwwAA....',
    13: '...AAAAwwAAAA...',
  }),
  sprayer: dress({
    0: '     w  w  w    ',
    1: '    YYYYYYYY    ',
    2: '   wYYYYYYYYw   ',
    3: '..AAAAAAAAAAAA..',
    12: '....AAAAAAAA....',
  }),
  miner: dress({
    0: '                ',
    1: '    YYYYYYYY    ',
    2: '   YYYYwwYYYY   ',
    3: '..YYYYYYYYYYYY..',
    12: '....AAAAAAAA....',
    13: '..qqqAAAAAAqqq..',
  }),
  bear: dress({
    0: '                ',
    1: '  qqq      qqq  ',
    2: '  qwwq    qwwq  ',
    3: '..qwwwwwwwwwwq..',
    4: '.qwwwwwwwwwwwwq.',
    8: '....wwwwwwww....',
    9: '....wwwKKwww....',
    10: '....wwwwwwww....',
    12: '....AAAAAAAA....',
    13: '...AAAAAAAAAA...',
  }),
  witch: dress({
    0: '       KK       ',
    1: '      KKKK      ',
    2: '    KKKggKKK    ',
    3: '.KKKKKKKKKKKKKK.',
    12: '....AAAggAAA....',
    13: '...AAAggggAAA...',
  }),
  base: WORKSHOP,
  house: HOUSE,
  barracks: BARRACKS,
  mast: MAST,
  cannon: CANNON,
  bar: BAR,
  fortress: FORTRESS,
  storage: STORAGE,
  wall: WALL,
};

/** What buildings and armor (A) are made of in each grade */
const GRADE_PALETTES: Palette[] = [
  {},
  { A: '#b5763a', q: '#b9793f', H: '#fff3e0', b: '#d99a55', B: '#8a5226' },
  { A: '#d5ecf7', q: '#93cfe8', H: '#e3f5fc', b: '#bfe3f2', B: '#5b9fc0' },
  { A: '#f2c94c', q: '#e3b437', H: '#fff0b3', b: '#f3d377', B: '#a8741a' },
];

const createSprites = (id: LeaderId, color = LEADERS[id].color) => {
  const { soldiers, special } = LEADERS[id];
  const kinds: Kind[] = ['elf', ...soldiers, 'base', ...BUILDINGS, special];
  return GRADE_PALETTES.map((grade) => {
    const palette = { ...PALETTE, ...abakuPalette(color), A: color, ...grade };
    return Object.fromEntries(
      kinds.map((kind) => [kind, createSprite(palette, ROWS[kind])]),
    ) as Record<Kind, Sprite>;
  });
};

/** Indexed by leader, grade and kind, with only the kinds the leader has */
export const SPRITES: Record<LeaderId, Record<Kind, Sprite>[]> = {
  rikke: createSprites('rikke'),
  sondre: createSprites('sondre'),
  vilde: createSprites('vilde'),
  bjorn: createSprites('bjorn'),
};

const recolored = new Map<string, Record<Kind, Sprite>[]>();

/** A side's sprites, in its color, indexed by grade and kind */
export const getSprites = (leader: LeaderId, color: string) => {
  if (color === LEADERS[leader].color) return SPRITES[leader];
  const key = leader + color;
  const sprites = recolored.get(key) ?? createSprites(leader, color);
  recolored.set(key, sprites);
  return sprites;
};

/** Shown on every soldier: a sword, a lightning bolt and a target */
export const TYPE_SPRITES: Record<UnitType, Sprite> = {
  foot: createSprite(PALETTE, [
    '.....KKKKKK.....',
    '...KwwwwwwwwK...',
    '..KwwwwwwwwwwK..',
    '.KwwwwwwwwKKKwK.',
    '.KwwwwwwwKKKKwK.',
    'KwwwwwwwKKKKwwwK',
    'KwwKwwwKKKKwwwwK',
    'KwwKKwKKKKwwwwwK',
    'KwwwKKKKKwwwwwwK',
    'KwwwwKKKwwwwwwwK',
    'KwwwKKKKKwwwwwwK',
    '.KwKKKwKKwwwwwK.',
    '.KwKKwwwwwwwwwK.',
    '..KwwwwwwwwwwK..',
    '...KwwwwwwwwK...',
    '.....KKKKKK.....',
  ]),
  hunter: createSprite(PALETTE, [
    '.....KKKKKK.....',
    '...KwwwwwwwwK...',
    '..KwwwwwwwwwwK..',
    '.KwwwwwwKKKwwwK.',
    '.KwwwwwKKKwwwwK.',
    'KwwwwwKKKwwwwwwK',
    'KwwwwKKKwwwwwwwK',
    'KwwwwKKKKKKKwwwK',
    'KwwwKKKKKKKwwwwK',
    'KwwwwwwwKKKwwwwK',
    'KwwwwwwKKKwwwwwK',
    '.KwwwwKKKwwwwwK.',
    '.KwwwKKwwwwwwwK.',
    '..KwwwwwwwwwwK..',
    '...KwwwwwwwwK...',
    '.....KKKKKK.....',
  ]),
  archer: createSprite(PALETTE, [
    '.....KKKKKK.....',
    '...KwwwwwwwwK...',
    '..KwwwwwwwwwwK..',
    '.KwwwwwKKwwwwwK.',
    '.KwwwKKKKKKwwwK.',
    'KwwwKKwKKwKKwwwK',
    'KwwwKwwKKwwKwwwK',
    'KwwKKKKKKKKKKwwK',
    'KwwKKKKKKKKKKwwK',
    'KwwwKwwKKwwKwwwK',
    'KwwwKKwKKwKKwwwK',
    '.KwwwKKKKKKwwwK.',
    '.KwwwwwKKwwwwwK.',
    '..KwwwwwwwwwwK..',
    '...KwwwwwwwwK...',
    '.....KKKKKK.....',
  ]),
};

export const LOGS = createSprite(PALETTE, [
  '................',
  '................',
  '................',
  '.bbbbbbbbbbbKKK.',
  'bBBBBBBBBBBKYYYK',
  'BBBBBBBBBBBKYBYK',
  'BBBBBBBBBBBKYYYK',
  '.KKKKKKKKKKKKKK.',
  '.bbbbbbbbbbbKKK.',
  'bBBBBBBBBBBKYYYK',
  'BBBBBBBBBBBKYBYK',
  'BBBBBBBBBBBKYYYK',
  '.KKKKKKKKKKKKKK.',
  '................',
  '................',
  '................',
]);

export const GOLD = createSprite(PALETTE, [
  '................',
  '................',
  '......YYY.......',
  '....qYYwYqq.....',
  '...qYYYYYYqq....',
  '..qqYwYYYYqqq...',
  '..qYYYYYqYYYq...',
  '.qqYYYYqqYwYqq..',
  '.qYYYqqqYYYYYq..',
  'qqYwYYqYYYYYYqq.',
  'qYYYYYqqYYwYYYq.',
  'qqqqqqqqqqqqqqq.',
  '................',
  '................',
  '................',
  '................',
]);

export const GIFT = createSprite(PALETTE, [
  '................',
  '................',
  '.....YY..YY.....',
  '....YYYYYYYY....',
  '......YYYY......',
  '..GGGGGYYGGGGG..',
  '..GGGGGYYGGGGG..',
  '..gggggYYggggg..',
  '..GGGGGYYGGGGG..',
  '..YYYYYYYYYYYY..',
  '..GGGGGYYGGGGG..',
  '..GGGGGYYGGGGG..',
  '..GGGGGYYGGGGG..',
  '................',
  '................',
  '................',
]);
