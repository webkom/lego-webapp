import { pick, shuffle } from '../engine/math';

/** A gingerbread person is a grid of cells, each bare dough or one icing color */
export const COLS = 13;
export const ROWS = 17;

const SHAPE = [
  '....#####....',
  '...#######...',
  '..#########..',
  '..#########..',
  '..#########..',
  '...#######...',
  '.###########.',
  '#############',
  '#############',
  '##.#######.##',
  '...#######...',
  '...#######...',
  '...#######...',
  '...###.###...',
  '..####.####..',
  '..####.####..',
  '..###...###..',
];

export const inShape = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS && SHAPE[y][x] === '#';

export const ICING = [
  '#fbfbf7',
  '#e0352b',
  '#2f9e4f',
  '#3d7fd6',
  '#f5c43b',
  '#f28bb6',
  '#4a2512',
];

export const ICING_NAMES = [
  'Hvit',
  'Rød',
  'Grønn',
  'Blå',
  'Gul',
  'Rosa',
  'Sjokolade',
];

export const DOUGHS = [
  { light: '#f6d29a', base: '#e7ac68', shade: '#c98a4b', name: 'Lys' },
  { light: '#e0a462', base: '#c7843f', shade: '#a2652c', name: 'Gyllen' },
  { light: '#b97a42', base: '#9a5c2c', shade: '#7a4420', name: 'Godt stekt' },
];

/** Cells hold 0 for bare dough, or 1 + the index of an icing color */
export type Design = { bake: number; cells: number[] };

const at = (x: number, y: number) => y * COLS + x;

export const blank = (bake = 1): Design => ({
  bake,
  cells: Array.from({ length: COLS * ROWS }, () => 0),
});

export const encode = (design: Design) =>
  `${design.bake}${design.cells.join('')}`;

export const icedCount = (design: Design) =>
  design.cells.filter((c) => c > 0).length;

export const colorsIn = (design: Design) =>
  new Set(design.cells.filter((c) => c > 0));

/** Few colors keep a drawing tidy enough to recognize from across the square */
export const MAX_COLORS = 3;

/** A little over half the cookie, so there is always dough showing */
export const MAX_ICING = 80;

/** Fewer than this and there is nothing to put on a wanted poster */
export const MIN_ICING = 4;

const PATTERN = new RegExp(`^[0-2][0-7]{${COLS * ROWS}}$`);

/** Reads a drawing, and turns away any that break the editor's limits */
export const decode = (value: unknown): Design | null => {
  if (typeof value !== 'string' || !PATTERN.test(value)) return null;
  const cells = [...value.slice(1)].map((ch, i) =>
    inShape(i % COLS, Math.floor(i / COLS)) ? Number(ch) : 0,
  );
  const design = { bake: Number(value[0]), cells };
  if (icedCount(design) > MAX_ICING) return null;
  if (colorsIn(design).size > MAX_COLORS) return null;
  return design;
};

type Cells = [number, number][];

const WHITE = 1;
const RED = 2;
const GREEN = 3;
const BLUE = 4;
const YELLOW = 5;
const PINK = 6;
const CHOCOLATE = 7;

const EYES: Cells = [
  [5, 2],
  [7, 2],
];
const SMILE: Cells = [
  [4, 3],
  [5, 4],
  [6, 4],
  [7, 4],
  [8, 3],
];
const GRIN: Cells = [
  [5, 4],
  [6, 4],
  [7, 4],
];
const CHEEKS: Cells = [
  [3, 4],
  [9, 4],
];
const BUTTONS: Cells = [
  [6, 7],
  [6, 9],
  [6, 11],
];
const SCARF: Cells = [
  [3, 5],
  [4, 5],
  [5, 5],
  [6, 5],
  [7, 5],
  [8, 5],
  [9, 5],
  [8, 6],
  [8, 7],
];
const BELT: Cells = [3, 4, 5, 6, 7, 8, 9].map((x) => [x, 10]);
const CUFFS: Cells = [
  [2, 7],
  [2, 8],
  [10, 7],
  [10, 8],
];
const BOOTS: Cells = [
  [2, 15],
  [3, 15],
  [4, 15],
  [5, 15],
  [7, 15],
  [8, 15],
  [9, 15],
  [10, 15],
  [2, 16],
  [3, 16],
  [4, 16],
  [8, 16],
  [9, 16],
  [10, 16],
];
const HAT: Cells = [
  [4, 0],
  [5, 0],
  [6, 0],
  [7, 0],
  [8, 0],
  [3, 1],
  [4, 1],
  [5, 1],
  [6, 1],
  [7, 1],
  [8, 1],
  [9, 1],
];
const ZIGZAG: Cells = [
  [0, 7],
  [1, 8],
  [12, 7],
  [11, 8],
  [3, 13],
  [4, 14],
  [5, 13],
  [7, 13],
  [8, 14],
  [9, 13],
];
const STRIPE: Cells = [3, 4, 5, 6, 7, 8, 9].map((x) => [x, 12]);

const paint = (design: Design, cells: Cells, color: number) =>
  cells.forEach(([x, y]) => {
    if (inShape(x, y)) design.cells[at(x, y)] = color;
  });

const ACCESSORIES = [SCARF, BELT, CUFFS, BOOTS, HAT, ZIGZAG, STRIPE];
const BRIGHT = [RED, GREEN, BLUE, YELLOW, PINK, WHITE];

const COLORFUL = [RED, GREEN, BLUE, YELLOW, PINK];

/** A gingerbread person from the bakery, iced at random in a few colors */
export const generate = (): Design => {
  const design = blank(pick([0, 1, 1, 1, 2]));
  const palette =
    Math.random() < 0.7
      ? [WHITE, ...shuffle(COLORFUL).slice(0, MAX_COLORS - 1)]
      : shuffle([...COLORFUL, CHOCOLATE]).slice(0, MAX_COLORS);
  shuffle(ACCESSORIES)
    .slice(0, pick([1, 2, 2, 3]))
    .forEach((cells) => paint(design, cells, pick(palette)));
  const eyes = [WHITE, CHOCOLATE].find((c) => palette.includes(c));
  paint(design, EYES, eyes ?? pick(palette));
  if (Math.random() < 0.8) {
    paint(design, pick([SMILE, SMILE, GRIN]), pick(palette));
  }
  const blush = [PINK, RED].find((c) => palette.includes(c));
  if (blush && Math.random() < 0.35) paint(design, CHEEKS, blush);
  BUTTONS.slice(0, pick([0, 2, 3, 3])).forEach((cell) =>
    paint(design, [cell], pick(palette)),
  );
  return design;
};

/** Whoever has not drawn one yet gets this one */
export const classic = (): Design => {
  const design = blank(1);
  paint(design, EYES, WHITE);
  paint(design, SMILE, WHITE);
  paint(design, CUFFS, WHITE);
  paint(design, BUTTONS, RED);
  return design;
};

/** Patches of icing in one color that touch each other */
const blobs = (design: Design) => {
  const seen = new Set<number>();
  const found: number[][] = [];
  design.cells.forEach((color, start) => {
    if (!color || seen.has(start)) return;
    const blob: number[] = [];
    const queue = [start];
    seen.add(start);
    while (queue.length) {
      const i = queue.pop()!;
      blob.push(i);
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      (
        [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as const
      ).forEach(([nx, ny]) => {
        const j = at(nx, ny);
        if (inShape(nx, ny) && !seen.has(j) && design.cells[j] === color) {
          seen.add(j);
          queue.push(j);
        }
      });
    }
    found.push(blob);
  });
  return found;
};

/** Changes one thing: a patch gets another color, goes away, or a dot appears */
const change = (design: Design, subtle: boolean): Design => {
  const next = { bake: design.bake, cells: [...design.cells] };
  const all = blobs(design);
  const small = all.filter((blob) => blob.length <= 3);
  const choices = ['dot', 'dot'];
  if ((subtle ? small : all).length) choices.push('recolor', 'recolor');
  if (small.length && all.length > 1) choices.push('remove');
  if (!subtle) choices.push('bake');
  const kind = pick(choices);
  if (kind === 'bake') {
    next.bake = (design.bake + pick([1, 2])) % 3;
  } else if (kind === 'recolor') {
    const blob = pick(subtle ? small : all);
    const before = design.cells[blob[0]];
    const color = pick([1, 2, 3, 4, 5, 6, 7].filter((c) => c !== before));
    blob.forEach((i) => (next.cells[i] = color));
  } else if (kind === 'remove') {
    pick(small).forEach((i) => (next.cells[i] = 0));
  } else {
    const bare = next.cells
      .map((_, i) => i)
      .filter(
        (i) => inShape(i % COLS, Math.floor(i / COLS)) && next.cells[i] === 0,
      );
    if (bare.length) next.cells[pick(bare)] = pick(BRIGHT);
  }
  return next;
};

/** How hard a lookalike is to tell apart from the wanted one */
export type Level = 'bold' | 'medium' | 'small';

const COLORS = [1, 2, 3, 4, 5, 6, 7];

/** Head, arms, belly and legs */
const REGIONS: ((x: number, y: number) => boolean)[] = [
  (_, y) => y <= 5,
  (x, y) => y >= 6 && y <= 9 && (x <= 2 || x >= 10),
  (x, y) => y >= 6 && y <= 12 && x >= 3 && x <= 9,
  (_, y) => y >= 13,
];

/** Lots of loose specks of icing, where one more or less is impossible to see */
const isBusy = (design: Design) =>
  blobs(design).filter((blob) => blob.length <= 2).length >= 12;

/**
 * A change you can see from across the square. On a busy drawing new colors
 * among the specks drown, so it gets solid icing or a bare patch instead
 */
const bold = (design: Design, busy: boolean): Design => {
  const next = { bake: design.bake, cells: [...design.cells] };
  const used = [...new Set(design.cells.filter(Boolean))];
  const kinds = ['bake', 'stamp', 'stamp'];
  if (busy) kinds.push('wipe', 'wipe');
  else if (used.length) kinds.push('swap', 'swap', 'region', 'region');
  const kind = pick(kinds);
  if (kind === 'bake') {
    next.bake = (design.bake + pick([1, 2])) % 3;
  } else if (kind === 'stamp') {
    paint(next, pick(ACCESSORIES), pick(BRIGHT));
  } else if (kind === 'swap') {
    const from = pick(used);
    const to = pick(COLORS.filter((c) => c !== from));
    next.cells = next.cells.map((c) => (c === from ? to : c));
  } else {
    const inRegion = pick(REGIONS);
    const color = kind === 'wipe' ? 0 : pick([0, ...COLORS]);
    next.cells = next.cells.map((c, i) =>
      c && inRegion(i % COLS, Math.floor(i / COLS)) ? color : c,
    );
  }
  return next;
};

/** Whether the change is gathered in one place, so it can be seen at a glance */
const obvious = (before: Design, after: Design) => {
  if (before.bake !== after.bake) return true;
  const changed = new Set(
    before.cells.flatMap((c, i) => (c !== after.cells[i] ? [i] : [])),
  );
  // A few specks scattered all over is not enough, but a whole head is
  const crowded = REGIONS.some(
    (inRegion) =>
      [...changed].filter((i) => inRegion(i % COLS, Math.floor(i / COLS)))
        .length >= 8,
  );
  if (crowded) return true;
  const seen = new Set<number>();
  let biggest = 0;
  changed.forEach((start) => {
    if (seen.has(start)) return;
    seen.add(start);
    const queue = [start];
    let size = 0;
    while (queue.length) {
      const i = queue.pop()!;
      size += 1;
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
          const j = at(nx, ny);
          if (changed.has(j) && !seen.has(j)) {
            seen.add(j);
            queue.push(j);
          }
        }
      }
    }
    biggest = Math.max(biggest, size);
  });
  return biggest >= 4;
};

/** Almost the same gingerbread person, with one thing changed */
export const lookalike = (design: Design, level: Level): Design => {
  const busy = isBusy(design);
  const effective = busy ? 'bold' : level;
  const original = encode(design);
  for (let attempt = 0; attempt < 40; attempt++) {
    const next =
      effective === 'bold'
        ? bold(design, busy)
        : change(design, level === 'small');
    if (encode(next) === original) continue;
    if (effective === 'bold' && !obvious(design, next)) continue;
    return next;
  }
  return { bake: (design.bake + 1) % 3, cells: [...design.cells] };
};

export const mirrorX = (x: number) => COLS - 1 - x;

export const cellIndex = at;
