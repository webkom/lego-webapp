import {
  ABAKU_PALETTE,
  BOULDER_PALETTE,
  BOULDER_ROWS,
  ICE_PALETTE,
  ICE_ROWS,
  SNOW_PALETTE,
} from '../IceTower/iceTowerSprites';

export type Sprite = { palette: Record<string, string>; rows: string[] };

const WOOD = { o: '#3a2a1c', d: '#7a5a3e', m: '#a8845c', h: '#d4b488' };

const PENGUIN_PALETTE = {
  o: '#0e1824',
  n: '#22364b',
  b: '#3d5c7a',
  w: '#f2f2f2',
  h: '#bdbdbd',
  y: '#f0962a',
  k: '#111111',
  s: '#ffffff',
  d: '#c3d1e0',
};

const GOLD = '#d9a520';

const BALL_PALETTE = { w: '#ffffff', s: '#c3d1e0', e: '#7fb6d6' };

export const ICE: Sprite = { palette: ICE_PALETTE, rows: ICE_ROWS };

export const BOULDER: Sprite = { palette: BOULDER_PALETTE, rows: BOULDER_ROWS };

export const BANK: Sprite = {
  palette: { ...SNOW_PALETTE, w: '#ffffff', e: '#9cc9e2' },
  rows: [
    'wwwwwwwwwwwwwwww',
    'ssssssssssssssss',
    'ssdsssssssssksss',
    'ssssssssssssssss',
    'sssssskssssssdss',
    'ssssssssssssssss',
    'dddddddddddddddd',
    'eeeeeeeeeeeeeeee',
  ],
};

export const COUNTER: Sprite = {
  palette: WOOD,
  rows: [
    'oooooooooooooooo',
    'hhhhhhhhhhhhhhho',
    'mmmmmmmmmmmmmmmo',
    'mmmmmmmmmmmmmmmo',
    'dddddddddddddddo',
    'oooooooooooooooo',
  ],
};

export const AWNING: Sprite = {
  palette: {
    R: '#d1201b',
    D: '#8e0f0c',
    S: '#e8524a',
    W: '#f2f2f2',
    H: '#bdbdbd',
    o: '#2b3a4a',
  },
  rows: [
    'oooooooooooooooo',
    'SSSSSSSSWWWWWWWW',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'SRRRRRRDWWWWWWWH',
    'oRRRRRDoHWWWWWHo',
    '.oDDDDo..oHHHHo.',
    '..oooo....oooo..',
  ],
};

export const TARGET: Sprite = {
  palette: {
    o: '#2e3038',
    R: '#d1201b',
    D: '#8e0f0c',
    S: '#e8524a',
    W: '#f2f2f2',
    H: '#bdbdbd',
    m: '#a8845c',
    d: '#7a5a3e',
  },
  rows: [
    '.....oooooo.....',
    '....oSSSSSSo....',
    '...oSRRRRRRRo...',
    '..oSRWWWWWWRRo..',
    '..oRWWWWWWWWRo..',
    '.oSRWWRRRRWWDDo.',
    '.oSRWWRRRRWHDDo.',
    '.oSRWWRRDDHHDDo.',
    '.oSRWWRRDDHHDDo.',
    '..oRWWWWHHHHDo..',
    '..oRRWWHHHHDDo..',
    '...oRRDDDDDDo...',
    '....oDDDDDDo....',
    '.....oooooo.....',
    '......omdo......',
    '......omdo......',
  ],
};

export const TURNING: Sprite = {
  palette: { ...TARGET.palette, o: GOLD },
  rows: TARGET.rows,
};

export const TURNING_PENGUIN: Sprite = {
  palette: { ...PENGUIN_PALETTE, g: GOLD, m: WOOD.m },
  rows: [
    '.....gggggg.....',
    '....gnnnnnng....',
    '...gbbnnnnnng...',
    '..gbnnnnnnnnng..',
    '..gnnwwnnwwnng..',
    '.gnnnkwnnkwnnng.',
    '.gnnnnnyynnnnng.',
    '.gnnnnwyywnnnng.',
    '.gnnnwwwwwwnnng.',
    '..gnwwwwwwwhng..',
    '..gnwwwwwwwhng..',
    '...gnwwwwwhng...',
    '....gnnnnnng....',
    '.....gggggg.....',
    '......gmmg......',
    '......gmmg......',
  ],
};

const ICE_BLOCK_PALETTE = {
  c: '#f2fbff',
  l: '#7fb6d6',
  k: '#9cc9e2',
  w: '#ffffff',
};

export const ICE_BLOCK: Sprite = {
  palette: ICE_BLOCK_PALETTE,
  rows: [
    '................',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '.cccccccccccccc.',
    '................',
  ],
};

export const ICE_FRAME: Sprite = {
  palette: ICE_BLOCK_PALETTE,
  rows: [
    '.llllllllllllll.',
    'lwwwwwwwwwwwwwkl',
    'lww..........kkl',
    'lw.w..........kl',
    'lw............kl',
    'lw............kl',
    'lw............kl',
    'lw............kl',
    'lw............kl',
    'lw............kl',
    'lw............kl',
    'lw..........w.kl',
    'lw.........w..kl',
    'lwk..........kkl',
    'lkkkkkkkkkkkkkkl',
    '.llllllllllllll.',
  ],
};

export const ICE_CRACKED: Sprite = {
  palette: ICE_BLOCK_PALETTE,
  rows: [
    '.llll.....lllll.',
    'lwwww.....wwwwkl',
    'lww..........kkl',
    'lw............kl',
    'lw............k.',
    'l...............',
    '..............kl',
    'lw............kl',
    'lw............kl',
    'l.............kl',
    '..............kl',
    'lw..........w.k.',
    'lw.........w....',
    'lwk..........kkl',
    'lkkkk...kkkkkkkl',
    '.llll...lllllll.',
  ],
};

export const PENGUIN: Sprite = {
  palette: PENGUIN_PALETTE,
  rows: [
    '................',
    '.....oooooo.....',
    '....obbnnnno....',
    '...obnnnnnnno...',
    '...onwwnnwwno...',
    '...onkwnnkwno...',
    '...onnnyynnno...',
    '..oonnwyywnnoo..',
    '.onnnwwwwwwnnno.',
    '.onnwwwwwwwwnno.',
    '.onnwwwwwwwwnno.',
    '.oonwwwwwwwhnoo.',
    '..onwwwwwwwhno..',
    '..onnwwwwwhnno..',
    '...oooooooooo...',
    '..yyyy....yyyy..',
  ],
};

export const PENGUIN_HIT: Sprite = {
  palette: PENGUIN_PALETTE,
  rows: [
    '......s..s......',
    '....sssssss.....',
    '...sssssssssd...',
    '...ossssssssd...',
    '...onssssssno...',
    '...onkknnkkno...',
    '...onnnyynnno...',
    '..oonnwyywnnoo..',
    '.onnnwwwwwwnnno.',
    '.onnwwwwwwwwnno.',
    '.onnwwwwwwwwnno.',
    '.oonwwwwwwwhnoo.',
    '..onwwwwwwwhno..',
    '..onnwwwwwhnno..',
    '...oooooooooo...',
    '..yyyy....yyyy..',
  ],
};

export const PENGUIN_SLIDE: Sprite = {
  palette: PENGUIN_PALETTE,
  rows: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......ooooooo...',
    '...ooonnnnnbbo..',
    '.oonnnnnnnnwkno.',
    'onnnnnnnnnnnnnyy',
    'onnwwwwwwwwwnoy.',
    'yoowwwwwwwwwo...',
    'yy.ooooooooo....',
  ],
};

export const ABAKU_BACK: Sprite = {
  palette: ABAKU_PALETTE,
  rows: [
    '..W..........W..',
    '..WH........HW..',
    '...WH......HW...',
    '..SSSSSSSSSSRR..',
    '.DSRRRRRRRRRRRD.',
    '.DSRRRRRRRRRRRD.',
    '..SRRRRRRRRRRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRRRDRRRRR..',
    '..RRRRRRDRRRRR..',
    '..DRRRRRDDRRRD..',
    '...DRRRRDDRRD...',
    '..RRRRRRRRRRRR..',
    '...RRRR..RRRR...',
    '...DDD....DDD...',
  ],
};

export const ABAKU_THROW: Sprite = {
  palette: ABAKU_PALETTE,
  rows: [
    '..W..........WRR',
    '..WH........HWRD',
    '...WH......HWRD.',
    '..SSSSSSSSSSRRD.',
    '.DSRRRRRRRRRRRD.',
    '.DSRRRRRRRRRRR..',
    '..SRRRRRRRRRRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRRRRRRRRR..',
    '..RRRRRRDRRRRR..',
    '..RRRRRRDRRRRR..',
    '..DRRRRRDDRRRD..',
    '...DRRRRDDRRD...',
    '..RRRRRRRRRRRR..',
    '...RRRR..RRRR...',
    '...DDD....DDD...',
  ],
};

export const BALLS: Sprite[] = [
  {
    palette: BALL_PALETTE,
    rows: [
      '..eee..',
      '.ewwwe.',
      'ewwwwse',
      'ewwwsse',
      'ewwssse',
      '.essse.',
      '..eee..',
    ],
  },
  {
    palette: BALL_PALETTE,
    rows: ['.eee.', 'ewwse', 'ewsse', 'essse', '.eee.'],
  },
  {
    palette: BALL_PALETTE,
    rows: ['ewe', 'wws', 'ese'],
  },
];

export const SPLAT: Sprite = {
  palette: { w: '#ffffff', s: '#dbe5ef', e: '#86c6e8' },
  rows: [
    '..e.e.e..',
    '.ewewewe.',
    'ewwwwwwwe',
    '.ewwwwswe',
    'ewwwwsswe',
    '.ewwsssse',
    'ewwssswe.',
    '.eweseee.',
    '..e.e....',
  ],
};

export const HEART: Sprite = {
  palette: { r: '#d1201b', s: '#f2f2f2', d: '#8e0f0c' },
  rows: ['.rr.rr.', 'rsrrrrd', 'rrrrrrd', '.rrrrd.', '..rrd..', '...d...'],
};

export const HEART_LOST: Sprite = {
  palette: { r: '#4a5868', s: '#4a5868', d: '#3a4656' },
  rows: HEART.rows,
};

const PLUS_10 = [
  '.....#..###',
  '.#..##..#.#',
  '###..#..#.#',
  '.#...#..#.#',
  '....###.###',
];

const PLUS_20 = [
  '....###.###',
  '.#....#.#.#',
  '###.###.#.#',
  '.#..#...#.#',
  '....###.###',
];

const PLUS_40 = [
  '....#.#.###',
  '.#..#.#.#.#',
  '###.###.#.#',
  '.#....#.#.#',
  '......#.###',
];

export const POINTS: Record<number, Sprite> = {
  10: { palette: { '#': '#2b3a4a' }, rows: PLUS_10 },
  20: { palette: { '#': '#d1201b' }, rows: PLUS_20 },
  40: { palette: { '#': '#8e0f0c' }, rows: PLUS_40 },
};

export const DOUBLE: Sprite = {
  palette: { '#': '#f0962a' },
  rows: ['#.#.###', '#.#...#', '.#..###', '#.#.#..', '#.#.###'],
};
