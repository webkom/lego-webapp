import type { Tile } from './iceTower';

type Palette = Record<string, string>;

const toUrl = (palette: Palette, rows: string[]) => {
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let run = 1;
      while (row[x + run] === c) run++;
      if (palette[c]) {
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${palette[c]}"/>`;
      }
      x += run;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const ICE = toUrl({ a: '#bfe8fa', b: '#9fd8f3', w: '#ffffff', e: '#86c6e8' }, [
  'aaaaaaaaaaaaaaae',
  'awwaaaaaaaaaaaae',
  'awaaaaaaaaaaaaae',
  'aaaaaaaaaaaabaae',
  'aaaaaaaaaaabaaae',
  'aaaaaaaaaabaaaae',
  'aaaaaaaaaaaaaaae',
  'aaaaaaaaaaaaaaae',
  'aaaaaawwaaaaaaae',
  'aaaaaawaaaaaaaae',
  'aaabaaaaaaaaaaae',
  'aabaaaaaaaaaaaae',
  'abaaaaaaaaaawaae',
  'aaaaaaaaaaawaaae',
  'aaaaaaaaaaaaaaae',
  'eeeeeeeeeeeeeeee',
]);

const SNOW = toUrl({ s: '#f3f7fb', d: '#dbe5ef', k: '#c3d1e0' }, [
  'ssssssssssssssss',
  'ssssssssssssssss',
  'ssdsssssssssssss',
  'sddsssssssssksss',
  'ssssssssssssssss',
  'ssssssssssssssss',
  'sssssskssssssdss',
  'ssssssssssssddss',
  'ssssssssssssssss',
  'ssssdsssssssssss',
  'sssddsssssssssss',
  'ssssssssssksssss',
  'ssssssssssssssss',
  'sksssssssssssdss',
  'ssssssssssssssss',
  'dddddddddddddddd',
]);

const THIN = toUrl({ c: '#f2fbff', l: '#7fb6d6', k: '#9cc9e2' }, [
  'llllllllllllllll',
  'lcccccckcccccccl',
  'lcccccckcccccccl',
  'lccccckccccccccl',
  'lkkcccckccccckcl',
  'lcckkcckkcccckcl',
  'lcccckkcckkkkccl',
  'lcccccckcccccccl',
  'lcccccckcccccccl',
  'lccccckkkccccccl',
  'lcccckcccckkcccl',
  'lkkkkcccccckkkkl',
  'lccccccccccckccl',
  'lcccccccccccckcl',
  'lccccccccccccccl',
  'llllllllllllllll',
]);

const CRACKED = toUrl(
  { c: '#cfe9f6', l: '#a9d6ec', k: '#3d5c7a', h: '#16283a' },
  [
    'llllllllllllllll',
    'lccccccckccccccl',
    'lcccccccckcccccl',
    'lcckcccckccccccl',
    'lccckcckccccckcl',
    'lcccckkhhccckccl',
    'lcccckhhhhkkcccl',
    'lkkkkhhhhhhccccl',
    'lccckhhhhhkccccl',
    'lccckkhhhkckcccl',
    'lccckcckkcccckcl',
    'lcckccccckcccccl',
    'lckccccccccccccl',
    'lccccccccckccccl',
    'lcccccccccckcccl',
    'llllllllllllllll',
  ],
);

const ROCK = toUrl(
  { o: '#2e3038', g: '#666a77', m: '#979bab', h: '#c8ccd8', s: '#7fa9c4' },
  [
    '................',
    '.....oooooo.....',
    '....ohhhhmmo....',
    '...ohhmmmmmmo...',
    '..ohhmmmmmmmgo..',
    '..ohmmmmmmmmgo..',
    '.ohmmmmmmmmggo..',
    '.ohmmmmmmmmggo..',
    '.ommmmmmmmgggo..',
    '.ommmmmmmggggo..',
    '.ogmmmmmgggggo..',
    '..ogggmmggggo...',
    '...ogggggggo....',
    '....ooooooo.....',
    '...sssssssss....',
    '................',
  ],
);

export const BOULDER = toUrl(
  { o: '#3a2a1c', d: '#7a5a3e', m: '#a8845c', h: '#d4b488' },
  [
    '................',
    '.....oooooo.....',
    '...oohhhhmmoo...',
    '..ohhhmmmmmmdo..',
    '.ohhmmmmmmmmmdo.',
    '.ohmmmomommmmdo.',
    'ohmmmmmommmmmddo',
    'ohmmmmmmommmmddo',
    'ommmmmmmmmmmdddo',
    'ommmommmmmmddddo',
    'odmmmommmmdddddo',
    'odmmmmommddoddo.',
    '.oddmmmddddoddo.',
    '..oddddddddddo..',
    '...oooooooooo...',
    '................',
  ],
);

const HOLE = toUrl(
  { a: '#bfe8fa', e: '#86c6e8', r: '#5a7c98', n: '#22364b', h: '#0e1824' },
  [
    'aaaaaaaaaaaaaaae',
    'aaaaarrrrrraaaae',
    'aaarrnnnnnnrraae',
    'aarnnhhhhhhnnrae',
    'arnhhhhhhhhhhnre',
    'arnhhhhhhhhhhnre',
    'rnhhhhhhhhhhhhnr',
    'rnhhhhhhhhhhhhnr',
    'rnhhhhhhhhhhhhnr',
    'rnhhhhhhhhhhhhnr',
    'arnhhhhhhhhhhnre',
    'arnhhhhhhhhhhnre',
    'aarnnhhhhhhnnrae',
    'aaarrnnnnnnrraae',
    'aaaaarrrrrraaaae',
    'eeeeeeeeeeeeeeee',
  ],
);

const FILLED = toUrl(
  {
    a: '#bfe8fa',
    e: '#86c6e8',
    r: '#5a7c98',
    d: '#7a5a3e',
    m: '#a8845c',
    h: '#c9a77c',
  },
  [
    'aaaaaaaaaaaaaaae',
    'aaaaarrrrrraaaae',
    'aaarrmmmmmmrraae',
    'aarmmhhhmmmmmrae',
    'armhhmmmmmmmmdre',
    'armhmmmmdmmmmdre',
    'rmmmmmmmdmmmmddr',
    'rmmmmmmmmdmmmddr',
    'rmmmmmmmmmmmdddr',
    'rmmmdmmmmmmddddr',
    'armmdmmmmmdddddr',
    'armmmmmmmddddddr',
    'aarddmmmddddddre',
    'aaarrddddddrraae',
    'aaaaarrrrrraaaae',
    'eeeeeeeeeeeeeeee',
  ],
);

const STAIRS_ROWS = [
  'oooooooooooooooo',
  'otttttttttttttto',
  'offffffffffffffo',
  'oooooooooooooooo',
  'o.tttttttttttt.o',
  'o.ffffffffffff.o',
  'o.oooooooooooo.o',
  'o..tttttttttt..o',
  'o..ffffffffff..o',
  'o..oooooooooo..o',
  'o...tttttttt...o',
  'o...ffffffff...o',
  'o...oooooooo...o',
  'o....dddddd....o',
  'o....dddddd....o',
  'oooooooooooooooo',
];

const STAIRS = toUrl(
  { o: '#3a3530', t: '#c9bda8', f: '#8a7f6c', d: '#1a1714', '.': '#5a5248' },
  STAIRS_ROWS,
);

const STAIRS_FROZEN = toUrl(
  { o: '#6fa9cc', t: '#e6f6fd', f: '#b6dff2', d: '#8cc4e2', '.': '#a3d4ee' },
  STAIRS_ROWS,
);

export const tileBackground = (tile: Tile, stairsOpen: boolean) => {
  switch (tile) {
    case '.':
      return ICE;
    case '_':
      return SNOW;
    case 't':
      return THIN;
    case 'x':
      return CRACKED;
    case '#':
      return `${ROCK}, ${ICE}`;
    case 'O':
      return HOLE;
    case 'F':
      return FILLED;
    case 'E':
      return stairsOpen ? STAIRS : STAIRS_FROZEN;
  }
};

const TRAINER_PALETTE: Palette = {
  o: '#202020',
  r: '#e0302c',
  R: '#a01c1c',
  w: '#ffffff',
  s: '#f8c8a0',
  S: '#d89870',
  h: '#4a3428',
  j: '#e0302c',
  J: '#a01c1c',
  p: '#30344a',
};

export const TRAINER = {
  down: toUrl(TRAINER_PALETTE, [
    '.....oooooo.....',
    '....orrrrrro....',
    '...orrrwwrrro...',
    '...oRRRRRRRRo...',
    '..ooooooooooo...',
    '..ohsssssssho...',
    '..ohsosssosho...',
    '...osssssssoo...',
    '....oSSSSSo.....',
    '...owjjwwjjwo...',
    '..osjjjwwjjjso..',
    '..osJjjwwjjJso..',
    '...ooJjjjjJoo...',
    '....oppoppo.....',
    '....oppoppo.....',
    '....ooo.ooo.....',
  ]),
  up: toUrl(TRAINER_PALETTE, [
    '.....oooooo.....',
    '....orrrrrro....',
    '...orrrrrrrro...',
    '...oRRRRRRRRo...',
    '..ohhhhhhhhho...',
    '..ohhhhhhhhho...',
    '..ohhhhhhhhho...',
    '...ohhhhhhho....',
    '....oSSSSSo.....',
    '...ojjjjjjjjo...',
    '..osjjjjjjjjso..',
    '..osJjjjjjjJso..',
    '...ooJjjjjJoo...',
    '....oppoppo.....',
    '....oppoppo.....',
    '....ooo.ooo.....',
  ]),
  right: toUrl(TRAINER_PALETTE, [
    '.....oooooo.....',
    '....orrrrrro....',
    '...orrrrrwwro...',
    '...oRRRRRRRRoo..',
    '...ohhhhooooooo.',
    '...ohhhssssso...',
    '...ohhhsssoso...',
    '....ohhsssssSo..',
    '.....oSSSSSo....',
    '....ojjjwwjo....',
    '....ojjjwwjso...',
    '....oJjjwwJso...',
    '.....oJjjjJo....',
    '.....oppppo.....',
    '.....opoopo.....',
    '.....ooooooo....',
  ]),
};
