import { paint } from '../engine/sprites';

export const EMBLEMS: [name: string, rows: string[]][] = [
  [
    'Ku',
    [
      'W......W',
      'WW....WW',
      '.WWWWWW.',
      '.W.WW.W.',
      '.WWWWWW.',
      '..WWWW..',
      '..W..W..',
      '..WWWW..',
    ],
  ],
  [
    'Melkeflaske',
    [
      '..WWWW..',
      '...WW...',
      '...WW...',
      '..WWWW..',
      '.WWWWWW.',
      '.W....W.',
      '.WWWWWW.',
      '.WWWWWW.',
    ],
  ],
  [
    'Stjerne',
    [
      '...WW...',
      '...WW...',
      'WWWWWWWW',
      '.WWWWWW.',
      '..WWWW..',
      '.WWWWWW.',
      '.WW..WW.',
      'W......W',
    ],
  ],
  [
    'Krone',
    [
      '........',
      'W..WW..W',
      'W..WW..W',
      'WW.WW.WW',
      'WWWWWWWW',
      'WWWWWWWW',
      '........',
      'WWWWWWWW',
    ],
  ],
  [
    'Grantre',
    [
      '...WW...',
      '..WWWW..',
      '...WW...',
      '..WWWW..',
      '.WWWWWW.',
      '..WWWW..',
      'WWWWWWWW',
      '...WW...',
    ],
  ],
  [
    'Snøfnugg',
    [
      '...WW...',
      'W..WW..W',
      '.W.WW.W.',
      'WWW..WWW',
      'WWW..WWW',
      '.W.WW.W.',
      'W..WW..W',
      '...WW...',
    ],
  ],
  [
    'Hjerte',
    [
      '........',
      '.WW..WW.',
      'WWWWWWWW',
      'WWWWWWWW',
      'WWWWWWWW',
      '.WWWWWW.',
      '..WWWW..',
      '...WW...',
    ],
  ],
  [
    'Lyn',
    [
      '....WWW.',
      '...WWW..',
      '..WWW...',
      '.WWWWWW.',
      '...WWW..',
      '..WWW...',
      '..WW....',
      '.WW.....',
    ],
  ],
];

export const EMBLEM_COLORS: [name: string, main: string, second: string][] = [
  ['Rød', '#c0392b', '#8f2a20'],
  ['Blå', '#2f6fa8', '#214f78'],
  ['Grønn', '#3f7d4c', '#2b5a36'],
  ['Gul', '#c98a14', '#96650b'],
  ['Lilla', '#7a4f9a', '#573570'],
  ['Turkis', '#128383', '#0b5f5f'],
  ['Rosa', '#c4568a', '#963d67'],
  ['Svart', '#3a424b', '#22282f'],
];

export const PATTERNS: [
  name: string,
  second: (x: number, y: number) => boolean,
][] = [
  ['Ensfarget', () => false],
  ['Delt', (x) => x > 7],
  ['Striper', (x) => x % 4 > 1],
  ['Ruter', (x, y) => (x >> 2) % 2 !== (y >> 2) % 2],
  ['Kors', (x, y) => (x > 5 && x < 10) || (y > 5 && y < 10)],
  ['Skrå', (x, y) => (x + y) % 8 > 3],
];

export type Emblem = { sign: number; color: number; pattern: number };

/** The three choices as one number, which is what the log keeps */
export const packEmblem = ({ sign, color, pattern }: Emblem) =>
  sign * 100 + color * 10 + pattern;

export const unpackEmblem = (code: number): Emblem => ({
  sign: Math.floor(code / 100),
  color: Math.floor(code / 10) % 10,
  pattern: code % 10,
});

export const isEmblem = (code: unknown): code is number => {
  if (!Number.isInteger(code) || (code as number) < 0) return false;
  const { sign, color, pattern } = unpackEmblem(code as number);
  return (
    sign < EMBLEMS.length &&
    color < EMBLEM_COLORS.length &&
    pattern < PATTERNS.length
  );
};

const insetAt = (y: number) => (y < 11 ? 0 : [1, 1, 2, 3, 4, 5, 7][y - 11]);

export const emblemSprite = (code: number) => {
  const { sign, color, pattern } = unpackEmblem(code);
  const [, main, second] = EMBLEM_COLORS[color];
  const rows = Array.from({ length: 18 }, (_, y) =>
    Array.from({ length: 16 }, (__, x) => {
      const inset = insetAt(y);
      if (x < inset || x > 15 - inset) return '.';
      const edge = x === inset || x === 15 - inset || y === 0 || y === 17;
      if (edge || insetAt(Math.min(17, y + 1)) > Math.min(x, 15 - x))
        return 'I';
      if (EMBLEMS[sign][1][y - 4]?.[x - 4] === 'W') return 'W';
      return PATTERNS[pattern][1](x, y) ? 'D' : 'M';
    }).join(''),
  );
  return paint(`melkekrigen-emblem-${code}`, rows, {
    I: '#1c2f33',
    W: '#ffffff',
    M: main,
    D: second,
  });
};

/** Alliances that haven't chosen get one each, so they can be told apart */
export const emblemOf = ({ id, emblem }: { id: number; emblem?: number }) =>
  emblem ??
  packEmblem({
    sign: id % EMBLEMS.length,
    color: (id * 3) % EMBLEM_COLORS.length,
    pattern: 0,
  });
