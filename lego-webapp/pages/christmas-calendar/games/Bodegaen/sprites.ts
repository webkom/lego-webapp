import { ABAKU_ROWS } from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';

export type Pixels = [number, number, number, number, string][];

export const GOLD = '#c9a227';
export const BARREL = 9;
export const BOOK_COLORS = ['#8d5cdd', '#2482eb', '#c81917', '#39b147'];

export const ARMS_UP = [
  ...ABAKU_ROWS.slice(0, 6),
  'R.RWWWRRRRWWWR.R',
  'R.RWWWRRRRWWWR.R',
  'R.RRRRSSSSRRRR.R',
  'R.RRRSKSSKSRRR.R',
  'R.RRRSSSSSSRRR.R',
  '.RDRRRRRRRRRRDR.',
  ABAKU_ROWS[12],
  '...RRRRRRRRRR...',
  ...ABAKU_ROWS.slice(14),
];

export const OUTFITS: Record<string, Pixels> = {
  bedkom: [
    [5, 11, 2, 1, '#f2f2f2'],
    [9, 11, 2, 1, '#f2f2f2'],
    [7, 11, 2, 3, '#2a4d8f'],
    [7, 11, 2, 1, '#1f3a6e'],
    [14, 10, 3, 1, '#b5772f'],
    [14, 11, 3, 1, '#ffcf3a'],
    [15, 12, 2, 1, '#ffcf3a'],
    [15, 13, 1, 1, '#ffcf3a'],
    [15, 11, 1, 1, '#c81917'],
  ],
  backup: [
    [3, 4, 3, 1, '#e0e0e0'],
    [10, 4, 3, 1, '#e0e0e0'],
    [2, 9, 1, 2, '#e0e0e0'],
    [13, 9, 1, 2, '#e0e0e0'],
    [3, 10, 2, 1, '#e0e0e0'],
    [11, 10, 2, 1, '#e0e0e0'],
    [4, 11, 8, 1, '#e0e0e0'],
    [5, 12, 6, 1, '#e0e0e0'],
    [6, 13, 4, 1, '#cfcfcf'],
    [14, 8, 2, 1, '#6b4a2b'],
    [15, 9, 1, 7, '#6b4a2b'],
  ],
  webkom: [
    [3, 1, 10, 1, '#222222'],
    [2, 2, 1, 2, '#222222'],
    [13, 2, 1, 2, '#222222'],
    [0, 4, 2, 4, '#333333'],
    [14, 4, 2, 4, '#333333'],
    [0, 5, 1, 2, '#17c964'],
    [15, 5, 1, 2, '#17c964'],
    [14, 10, 2, 3, '#1f6feb'],
    [14, 10, 2, 1, '#bdbdbd'],
  ],
  hs: [
    [3, 11, 1, 1, GOLD],
    [4, 12, 2, 1, GOLD],
    [6, 13, 4, 1, GOLD],
    [10, 12, 2, 1, GOLD],
    [12, 11, 1, 1, GOLD],
    [7, 13, 2, 2, '#ffcf3a'],
    [15, 10, 1, 4, '#6b4a2b'],
    [14, 8, 3, 2, '#8a5a32'],
  ],
  pr: [
    [4, 1, 8, 2, '#2b2b2b'],
    [3, 2, 1, 1, '#2b2b2b'],
    [8, 0, 1, 1, '#2b2b2b'],
    [5, 11, 6, 3, '#222222'],
    [6, 10, 2, 1, '#222222'],
    [7, 12, 2, 2, '#5a5f66'],
    [7, 12, 1, 1, '#8fd3ff'],
    [9, 11, 1, 1, '#f2f2f2'],
  ],
  fagkom: [
    [2, 1, 12, 1, '#3a3a3a'],
    [2, 1, 12, 0.4, '#5a5f66'],
    [4, 2, 8, 1, '#2b2b2b'],
    [13, 1, 1, 3, '#ffcf3a'],
    [14, 10, 2, 3, '#2482eb'],
    [14, 10, 2, 1, '#f2f2f2'],
  ],
  readme: [
    [2, 4, 5, 1, '#111111'],
    [9, 4, 5, 1, '#111111'],
    [2, 8, 5, 1, '#111111'],
    [9, 8, 5, 1, '#111111'],
    [2, 5, 1, 3, '#111111'],
    [6, 5, 1, 3, '#111111'],
    [9, 5, 1, 3, '#111111'],
    [13, 5, 1, 3, '#111111'],
    [7, 5, 2, 1, '#111111'],
    [14, 0, 1, 3, '#c81917'],
    [14, 0, 1, 1, '#f2f2f2'],
  ],
  labamba: [
    [6, -1, 4, 1, '#c98a55'],
    [5, 0, 6, 2, '#c98a55'],
    [5, 1, 6, 1, '#c81917'],
    [-1, 2, 18, 1, '#b5772f'],
    [14, 10, 2, 2, '#dfe8ee'],
    [14, 11, 2, 1, '#f67a0b'],
  ],
  arrkom: [
    [4, 0, 8, 3, '#ffcf3a'],
    [5, 0, 3, 1, '#ffe08a'],
    [7, 0, 2, 3, '#e0b020'],
    [2, 3, 12, 1, '#e0b020'],
  ],
  koskom: [
    [7, -2, 2, 2, '#f2f2f2'],
    [3, 0, 10, 3, '#c81917'],
    [3, 1, 10, 1, '#e8524a'],
    [3, 3, 10, 1, '#f2f2f2'],
    [3, 11, 10, 1, '#2f7a3a'],
    [10, 12, 2, 2, '#2f7a3a'],
    [14, 10, 2, 2, '#f2f2f2'],
    [16, 10, 1, 1, '#f2f2f2'],
    [14, 10, 2, 1, '#5a3a22'],
  ],
  bankkom: [
    [5, -3, 6, 5, '#2b2b2b'],
    [5, -3, 1, 3, '#4a4a4a'],
    [5, 0, 6, 1, GOLD],
    [3, 2, 10, 1, '#3a3a3a'],
    [9, 4, 5, 1, GOLD],
    [9, 8, 5, 1, GOLD],
    [9, 5, 1, 3, GOLD],
    [13, 5, 1, 3, GOLD],
    [13, 9, 1, 2, GOLD],
    [14, 11, 3, 3, '#b5915a'],
    [15, 10, 1, 1, '#6b4a2b'],
    [15, 12, 1, 1, '#ffcf3a'],
  ],
};

export const SHOTGUN_PIXELS: Pixels = [
  [-3, 0, 3, 1.2, '#6b4a2b'],
  [-3, 1.2, 1.5, 0.8, '#5a3a22'],
  [0, 0, BARREL, 0.8, '#3a3f45'],
  [0, 0, BARREL, 0.3, '#5a5f66'],
  [2, 0.8, 3, 0.7, '#8a5a32'],
  [0, 0.8, 1, 1.2, '#2b2f33'],
];

export const PEN_PIXELS: Pixels = [
  [0, 0, 4, 1, '#c81917'],
  [4, 0, 1, 1, '#f2f2f2'],
  [5, 0.25, 0.6, 0.5, '#ff2a1f'],
];
export const PIZZA_PIXELS: Pixels = [
  [0, 0, 4, 1, '#b5772f'],
  [0, 1, 3, 1, '#ffcf3a'],
  [0, 2, 2, 1, '#ffcf3a'],
  [0, 3, 1, 1, '#ffcf3a'],
  [1, 1, 1, 1, '#c81917'],
];
export const FLOPPY_PIXELS: Pixels = [
  [0, 0, 4, 4, '#2b2f33'],
  [1, 0, 2, 1.4, '#bdbdbd'],
  [0.7, 2.3, 2.6, 1.7, '#f2f2f2'],
];
export const CAN_PIXELS: Pixels = [
  [0, -4, 2, 4, '#17c964'],
  [0, -4, 2, 0.6, '#bdbdbd'],
  [0, -2.4, 2, 0.9, '#111111'],
];
export const CAMERA_PIXELS: Pixels = [
  [0, 0, 4, 3, '#2b2b2b'],
  [0.5, -0.8, 1.5, 0.8, '#2b2b2b'],
  [2.3, 0.6, 1.7, 1.7, '#5a5f66'],
  [2.7, 1, 0.9, 0.9, '#8fd3ff'],
  [0.3, 0.3, 0.8, 0.5, '#f2f2f2'],
];
export const BOOK_STACK_PIXELS: Pixels = [
  [0, 0, 4, 1.2, '#8d5cdd'],
  [0.4, -1.2, 3.4, 1.2, '#2482eb'],
  [0, -2.4, 4, 1.2, '#c81917'],
  [0.3, -3.6, 3.6, 1.2, '#39b147'],
  [3.6, -3.6, 0.4, 4.8, '#f2f2f2'],
];
export const TERMINAL_PIXELS: Pixels = [
  [0, 0, 3, 4.5, '#2b2b2b'],
  [0.4, 0.4, 2.2, 1.4, '#17c964'],
  [0.4, 2.2, 0.6, 0.6, '#bdbdbd'],
  [1.2, 2.2, 0.6, 0.6, '#bdbdbd'],
  [2, 2.2, 0.6, 0.6, '#bdbdbd'],
  [0.4, 3.1, 0.6, 0.6, '#bdbdbd'],
  [1.2, 3.1, 0.6, 0.6, '#bdbdbd'],
  [2, 3.1, 0.6, 0.6, '#bdbdbd'],
];

export const SCRIBBLE = [
  [-6, 13],
  [5, 11],
  [-5, 9],
  [6, 7],
  [-5, 5],
  [6, 3],
];

export const PROJECTILES: Partial<Record<string, string>> = {
  fagkom: 'book',
  readme: 'pen',
  labamba: 'bullet',
  koskom: 'cocoa',
};

export const COUNTERS: Partial<
  Record<string, { every: number; color: string }>
> = {
  bedkom: { every: 3, color: '#ffcf3a' },
  fagkom: { every: 3, color: '#2482eb' },
  labamba: { every: 4, color: '#ff2a1f' },
};

export const SPECIALS: Partial<
  Record<string, { color: string; impact?: string }>
> = {
  pizzapause: { color: '#ffcf3a' },
  backup: { color: '#17c964' },
  hotfix: { color: '#ff7a1a' },
  vedtak: { color: '#ff2a1f', impact: '#8a7f72' },
  blits: { color: '#ffffff' },
  lynkurs: { color: '#a884ec' },
  rodpenn: { color: '#ff2a1f', impact: '#c81917' },
  shots: { color: '#f67a0b', impact: '#f67a0b' },
  hagle: { color: '#ffcf3a', impact: '#ffcf3a' },
  kakao: { color: '#c98a55', impact: '#7a4a2a' },
  overforing: { color: '#ffcf3a' },
};

export const ICON_COLORS: Record<string, string> = {
  Y: '#ffcf3a',
  O: '#ff7a1a',
  A: '#f67a0b',
  R: '#c81917',
  r: '#ff2a1f',
  W: '#f2f2f2',
  G: '#17c964',
  B: '#2482eb',
  P: '#a884ec',
  N: '#5a3a22',
  n: '#c98a55',
  S: '#8a8a8a',
  s: '#bdbdbd',
  K: '#2b2b2b',
  C: '#8fd3ff',
};

export const ICONS: Partial<Record<string, string[]>> = {
  pizzapause: [
    'nnnnnnn',
    '.YYYYY.',
    '.YRYYY.',
    '..YYR..',
    '..YYY..',
    '...Y...',
    '.......',
  ],
  tredjestykke: [
    'nnnnnnn',
    '.YYYYY.',
    '.YRYYY.',
    '..YYR..',
    '..YYY..',
    '...Y...',
    '.......',
  ],
  backup: [
    '...G..G',
    '..GG.GG',
    '.GGGGGG',
    'GGGGGGG',
    '.GGGGGG',
    '..GG.GG',
    '...G..G',
  ],
  hotfix: [
    '....OO.',
    '...OOOO',
    '..OWOWO',
    '.OOWOO.',
    'OWOWO..',
    'OOOO...',
    '.OO....',
  ],
  vedtak: [
    'Nnnnnn.',
    'Nnnnnn.',
    'Nnnnnn.',
    '...N...',
    '...N...',
    '...N...',
    'sssssss',
  ],
  blits: [
    '.ss...W',
    'sssssss',
    'ssKKKss',
    'ssKCKss',
    'ssKKKss',
    'sssssss',
    '.......',
  ],
  lynkurs: [
    '.......',
    'PPP.PPP',
    'PWW.WWP',
    'PWW.WWP',
    'PWWPWWP',
    'PPPPPPP',
    '.......',
  ],
  rodpenn: [
    '.....WW',
    '....RRW',
    '...RRR.',
    '..RRR..',
    '.RRR...',
    'rR.....',
    'r......',
  ],
  shots: [
    '.......',
    's.....s',
    'sAAAAAs',
    'sAAAAAs',
    '.sAAAs.',
    '.sAAAs.',
    '.sssss.',
  ],
  hagle: [
    'Y..Y..Y',
    '.Y.Y.Y.',
    '..OOO..',
    'YYOWOYY',
    '..OOO..',
    '.Y.Y.Y.',
    'Y..Y..Y',
  ],
  kakao: [
    '..W.W..',
    '.W.W...',
    'WWWWW..',
    'WNNNWWW',
    'WnnnW.W',
    'WnnnWWW',
    '.WWW...',
  ],
  overforing: [
    '..YYY..',
    '.YOOOY.',
    'YOYYYOY',
    'YOYOYOY',
    'YOYYYOY',
    '.YOOOY.',
    '..YYY..',
  ],
  burn: [
    '...R...',
    '..RR...',
    '..RORR.',
    '.ROOOR.',
    '.ROYOR.',
    '.RYYYR.',
    '..RRR..',
  ],
  shred: [
    'SSS.SSS',
    'SsS.SsS',
    'SssS.sS',
    '.SsS.S.',
    '.Ss.SS.',
    '..S.S..',
    '...S...',
  ],
  hodeskudd: [
    '...r...',
    '.rrrrr.',
    '.r...r.',
    'rr.r.rr',
    '.r...r.',
    '.rrrrr.',
    '...r...',
  ],
  pensum: [
    '.......',
    'BBB.BBB',
    'BWW.WWB',
    'BWW.WWB',
    'BWWBWWB',
    'BBBBBBB',
    '.......',
  ],
};
