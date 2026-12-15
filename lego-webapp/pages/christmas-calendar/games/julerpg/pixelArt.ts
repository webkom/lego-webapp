import { RARITY_COLORS } from './data';
import type { Item, SetId, Slot } from './data';

const SIZE = 16;
type Grid = string[][];
type Palette = Record<string, string>;

const cache = new Map<string, HTMLCanvasElement>();

const blank = (): Grid =>
  Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));

const put = (grid: Grid, x: number, y: number, ch: string) => {
  if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y][x] = ch;
};

const rect = (
  grid: Grid,
  x: number,
  y: number,
  width: number,
  height: number,
  ch: string,
) => {
  for (let row = y; row < y + height; row++) {
    for (let col = x; col < x + width; col++) put(grid, col, row, ch);
  }
};

const line = (
  grid: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ch: string,
) => {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    put(grid, x, y, ch);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
};

const disc = (
  grid: Grid,
  cx: number,
  cy: number,
  radius: number,
  ch: string,
) => {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) put(grid, x, y, ch);
    }
  }
};

const ring = (
  grid: Grid,
  cx: number,
  cy: number,
  radius: number,
  ch: string,
) => {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= radius - 0.7 && d <= radius + 0.7) put(grid, x, y, ch);
    }
  }
};

const star = (
  grid: Grid,
  cx: number,
  cy: number,
  radius: number,
  ch: string,
) => {
  line(grid, cx, cy - radius, cx, cy + radius, ch);
  line(grid, cx - radius, cy, cx + radius, cy, ch);
  line(
    grid,
    cx - radius + 1,
    cy - radius + 1,
    cx + radius - 1,
    cy + radius - 1,
    ch,
  );
  line(
    grid,
    cx + radius - 1,
    cy - radius + 1,
    cx - radius + 1,
    cy + radius - 1,
    ch,
  );
};

const addOutline = (grid: Grid) => {
  const add: [number, number][] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (grid[y][x] === '.') continue;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (
            nx >= 0 &&
            nx < SIZE &&
            ny >= 0 &&
            ny < SIZE &&
            grid[ny][nx] === '.'
          ) {
            add.push([nx, ny]);
          }
        }
      }
    }
  }
  add.forEach(([x, y]) => put(grid, x, y, 'k'));
};

const paint = (grid: Grid, palette: Palette) => {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  grid.forEach((row, y) =>
    row.forEach((ch, x) => {
      if (palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
  return canvas;
};

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
};

const hash = (text: string) => {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
};

const SET_PALETTE: Record<SetId, [string, string, string]> = {
  snofnugg: ['#557a99', '#9fd4f0', '#e8f8ff'],
  vintervakt: ['#334b66', '#6f96b8', '#d4e7f5'],
  frostskog: ['#2f5a45', '#5fa87f', '#c8f0d8'],
  isfjell: ['#2a6d85', '#61c3df', '#d8f8ff'],
  mekanisk: ['#4a3a26', '#8f6a32', '#f0b45a'],
  troll: ['#2f3d24', '#5f7a3c', '#c9b26a'],
  pepperkake: ['#5a3418', '#a8662e', '#f6e3c4'],
  evig: ['#352456', '#6e55a8', '#cbb6ff'],
  arena: ['#4a1c1c', '#b23a3a', '#f2c94c'],
};

const charmAccent = (item: Item) => {
  if (item.name.includes('Nordlys')) return '#5fe0a0';
  if (item.name.includes('stjerne')) return '#f2c94c';
  if (item.name.includes('klokke')) return '#8fd4ff';
  if (item.name.includes('nese')) return '#e5533d';
  return RARITY_COLORS[item.rarity];
};

const itemPalette = (item: Item): Palette => {
  const rarity = RARITY_COLORS[item.rarity];
  const setColors = item.set ? SET_PALETTE[item.set] : null;
  const body: [string, string, string] = setColors ?? [
    shade(rarity, -0.55),
    shade(rarity, -0.15),
    shade(rarity, 0.4),
  ];
  const accent = item.type === 'charm' ? charmAccent(item) : rarity;
  if (item.type === 'lootbag') {
    return {
      k: '#141018',
      d: '#5a3a1f',
      m: '#8b5a2b',
      l: '#b98a52',
      a: rarity,
      b: shade(rarity, -0.35),
      c: shade(rarity, 0.45),
      g: '#fff6c2',
      s: '#6b4a2b',
      w: '#ffffff',
    };
  }
  return {
    k: '#141018',
    d: body[0],
    m: body[1],
    l: body[2],
    a: accent,
    b: shade(accent, -0.35),
    c: shade(accent, 0.45),
    g: '#fff6c2',
    s: '#6b4a2b',
    w: '#ffffff',
  };
};

const drawSword = (grid: Grid, variant: number) => {
  const wide = variant === 2;
  const x0 = wide ? 6 : 7;
  const width = wide ? 4 : 2;
  for (let y = 2; y <= 8; y++) {
    for (let x = x0; x < x0 + width; x++) put(grid, x, y, 'm');
  }
  for (let x = x0; x < x0 + width; x++) put(grid, x, 1, 'l');
  for (let y = 2; y <= 8; y++) {
    put(grid, x0, y, 'l');
    put(grid, x0 + width - 1, y, 'd');
  }
  if (variant % 2 === 0) {
    put(grid, 8, 3, 'a');
    put(grid, 8, 6, 'a');
  } else {
    put(grid, 7, 4, 'a');
    put(grid, 7, 7, 'a');
  }
  if (variant === 1) {
    line(grid, 3, 10, 6, 9, 'a');
    line(grid, 10, 9, 13, 10, 'a');
    put(grid, 3, 11, 'b');
    put(grid, 13, 11, 'b');
  } else if (variant === 3) {
    line(grid, 4, 9, 12, 9, 'a');
    put(grid, 5, 8, 'b');
    put(grid, 11, 8, 'b');
  } else {
    rect(grid, 4, 9, 8, 1, 'a');
    put(grid, 3, 9, 'b');
    put(grid, 12, 9, 'b');
  }
  put(grid, 7, 9, 'g');
  put(grid, 8, 9, 'g');
  rect(grid, 7, 10, 2, 3, 's');
  put(grid, 7, 11, 'd');
  put(grid, 8, 12, 'd');
  rect(grid, 6, 13, 4, 1, 'a');
  put(grid, 7, 14, 'b');
  put(grid, 8, 14, 'b');
};

const drawStaff = (grid: Grid, variant: number) => {
  line(grid, 7, 13, 7, 7, 's');
  line(grid, 8, 13, 8, 7, 's');
  put(grid, 7, 9, 'a');
  put(grid, 8, 10, 'a');
  const cx = 8;
  const cy = 4;
  if (variant === 1) {
    ring(grid, cx, cy, 3, 'a');
    for (let y = cy - 2; y <= cy + 2; y++) put(grid, cx + 2, y, '.');
    put(grid, 4, 4, 'a');
    put(grid, 12, 4, 'a');
    put(grid, 3, 3, 'c');
    put(grid, 13, 3, 'c');
  } else if (variant === 2) {
    line(grid, cx, cy - 2, cx + 2, cy, 'a');
    line(grid, cx + 2, cy, cx, cy + 2, 'a');
    line(grid, cx, cy + 2, cx - 2, cy, 'a');
    line(grid, cx - 2, cy, cx, cy - 2, 'a');
    put(grid, cx, cy, 'g');
    put(grid, cx, cy - 1, 'c');
  } else {
    disc(grid, cx, cy, 2, 'a');
    put(grid, cx - 1, cy - 1, 'c');
    put(grid, cx, cy - 1, 'c');
    put(grid, cx + 1, cy + 1, 'b');
    put(grid, cx, cy + 1, 'b');
    put(grid, cx, cy, 'g');
  }
  if (variant !== 1) {
    line(grid, 6, 6, 4, 3, 'd');
    line(grid, 10, 6, 12, 3, 'd');
    put(grid, 3, 2, 'a');
    put(grid, 13, 2, 'a');
  }
};

const shieldRows: [number, number][] = [
  [4, 11],
  [3, 12],
  [2, 13],
  [2, 13],
  [2, 13],
  [3, 12],
  [4, 11],
  [5, 10],
  [6, 9],
  [7, 8],
];

const drawShield = (grid: Grid, variant: number) => {
  shieldRows.forEach(([x0, x1], i) => {
    for (let x = x0; x <= x1; x++) put(grid, x, 2 + i, 'm');
    put(grid, x0, 2 + i, 'l');
    put(grid, x1, 2 + i, 'd');
  });
  if (variant === 0) {
    rect(grid, 7, 5, 2, 5, 'a');
    rect(grid, 5, 7, 6, 2, 'a');
    put(grid, 8, 8, 'g');
  } else if (variant === 1) {
    star(grid, 8, 7, 3, 'a');
    put(grid, 8, 7, 'g');
  } else if (variant === 2) {
    line(grid, 6, 5, 9, 7, 'a');
    line(grid, 9, 7, 6, 9, 'a');
    put(grid, 8, 7, 'g');
  } else {
    disc(grid, 8, 7, 2, 'a');
    put(grid, 8, 7, 'g');
  }
  put(grid, 3, 4, 'l');
  put(grid, 12, 4, 'l');
  put(grid, 6, 10, 'l');
  put(grid, 9, 10, 'l');
};

const drawHelmet = (grid: Grid, variant: number) => {
  for (let y = 2; y <= 7; y++) {
    for (let x = 4; x <= 11; x++) put(grid, x, y, 'm');
  }
  for (let x = 6; x <= 9; x++) put(grid, x, 1, 'l');
  rect(grid, 3, 9, 10, 1, 'a');
  for (let y = 6; y <= 9; y++) {
    put(grid, 3, y, 'm');
    put(grid, 12, y, 'm');
  }
  rect(grid, 5, 6, 6, 1, 'd');
  rect(grid, 7, 6, 2, 3, 'm');
  rect(grid, 4, 2, 2, 1, 'l');
  put(grid, 4, 3, 'l');
  if (variant === 0) {
    line(grid, 3, 4, 1, 2, 'l');
    line(grid, 12, 4, 14, 2, 'l');
    put(grid, 0, 1, 'a');
    put(grid, 15, 1, 'a');
  } else if (variant === 1) {
    rect(grid, 7, 0, 2, 2, 'a');
    put(grid, 6, 1, 'b');
    put(grid, 9, 1, 'b');
  } else if (variant === 2) {
    line(grid, 2, 5, 0, 3, 'a');
    line(grid, 13, 5, 15, 3, 'a');
    put(grid, 0, 2, 'c');
    put(grid, 15, 2, 'c');
  } else {
    put(grid, 8, 4, 'g');
    put(grid, 7, 4, 'c');
    put(grid, 9, 4, 'c');
  }
  put(grid, 6, 6, 'c');
  put(grid, 9, 6, 'c');
};

const drawChest = (grid: Grid, variant: number) => {
  rect(grid, 2, 4, 3, 3, 'm');
  rect(grid, 11, 4, 3, 3, 'm');
  rect(grid, 4, 4, 8, 8, 'm');
  rect(grid, 6, 4, 4, 1, 'd');
  rect(grid, 4, 10, 8, 2, 'a');
  if (variant % 2 === 0) {
    rect(grid, 7, 6, 2, 3, 'a');
    rect(grid, 6, 7, 4, 1, 'a');
    put(grid, 8, 7, 'g');
  } else {
    disc(grid, 8, 7, 2, 'a');
    put(grid, 8, 7, 'g');
  }
  rect(grid, 4, 5, 1, 5, 'l');
  rect(grid, 5, 4, 2, 1, 'l');
  if (variant === 1) {
    for (let x = 4; x <= 11; x++) put(grid, x, 3, 'l');
  }
  if (variant === 2) {
    put(grid, 2, 3, 'a');
    put(grid, 13, 3, 'a');
    put(grid, 2, 4, 'c');
    put(grid, 13, 4, 'c');
  }
  if (variant === 3) {
    put(grid, 5, 5, 'c');
    put(grid, 10, 5, 'c');
  }
  put(grid, 7, 10, 'g');
  put(grid, 8, 10, 'g');
};

const drawLegs = (grid: Grid, variant: number) => {
  rect(grid, 3, 2, 10, 3, 'm');
  rect(grid, 3, 3, 10, 1, 'a');
  rect(grid, 4, 5, 3, 8, 'm');
  rect(grid, 9, 5, 3, 8, 'm');
  rect(grid, 4, 8, 3, 2, 'a');
  rect(grid, 9, 8, 3, 2, 'a');
  rect(grid, 4, 5, 1, 7, 'l');
  rect(grid, 9, 5, 1, 7, 'l');
  rect(grid, 4, 13, 3, 1, 'd');
  rect(grid, 9, 13, 3, 1, 'd');
  if (variant === 1) {
    rect(grid, 2, 4, 2, 4, 'd');
    rect(grid, 12, 4, 2, 4, 'd');
  }
  if (variant === 2) {
    put(grid, 4, 12, 'a');
    put(grid, 10, 12, 'a');
  }
  if (variant === 3) {
    rect(grid, 6, 5, 1, 3, 'a');
    rect(grid, 9, 5, 1, 3, 'a');
  }
};

const drawFeet = (grid: Grid, variant: number) => {
  rect(grid, 2, 5, 5, 2, 'l');
  rect(grid, 9, 5, 5, 2, 'l');
  rect(grid, 2, 7, 5, 6, 'm');
  rect(grid, 9, 7, 5, 6, 'm');
  rect(grid, 2, 11, 5, 2, 'a');
  rect(grid, 9, 11, 5, 2, 'a');
  rect(grid, 2, 13, 5, 1, 'd');
  rect(grid, 9, 13, 5, 1, 'd');
  rect(grid, 3, 7, 1, 4, 'l');
  rect(grid, 10, 7, 1, 4, 'l');
  if (variant === 1) {
    rect(grid, 2, 9, 5, 1, 'd');
    rect(grid, 9, 9, 5, 1, 'd');
  }
  if (variant === 2) {
    put(grid, 2, 4, 'a');
    put(grid, 13, 4, 'a');
  }
  if (variant === 3) {
    put(grid, 4, 7, 'a');
    put(grid, 11, 7, 'a');
  }
};

const drawCharm = (grid: Grid, variant: number) => {
  put(grid, 8, 1, 's');
  put(grid, 8, 2, 's');
  put(grid, 7, 3, 'a');
  put(grid, 9, 3, 'a');
  if (variant === 0) {
    line(grid, 8, 4, 8, 12, 'a');
    line(grid, 4, 8, 12, 8, 'a');
    line(grid, 5, 5, 11, 11, 'a');
    line(grid, 11, 5, 5, 11, 'a');
    put(grid, 8, 8, 'g');
    put(grid, 7, 8, 'c');
    put(grid, 9, 8, 'c');
  } else if (variant === 1) {
    disc(grid, 8, 8, 3, 'a');
    put(grid, 7, 7, 'c');
    put(grid, 8, 7, 'c');
    put(grid, 6, 8, 'c');
    put(grid, 8, 8, 'g');
  } else if (variant === 2) {
    rect(grid, 6, 6, 4, 1, 'a');
    rect(grid, 5, 7, 6, 2, 'a');
    rect(grid, 4, 9, 8, 1, 'a');
    rect(grid, 7, 10, 2, 1, 'a');
    put(grid, 8, 11, 'g');
  } else if (variant === 3) {
    disc(grid, 8, 8, 3, 'a');
    put(grid, 7, 7, 'w');
    put(grid, 6, 8, 'c');
    put(grid, 8, 8, 'b');
  } else {
    line(grid, 8, 4, 8, 12, 'a');
    line(grid, 4, 8, 12, 8, 'a');
    line(grid, 6, 6, 10, 10, 'l');
    line(grid, 10, 6, 6, 10, 'l');
    put(grid, 8, 4, 'c');
    put(grid, 8, 12, 'c');
    put(grid, 4, 8, 'c');
    put(grid, 12, 8, 'c');
    put(grid, 8, 8, 'w');
  }
};

/** Two colours per raid material: the main one and a detail */
const MATERIAL_COLORS: Record<string, [string, string]> = {
  abakua: ['#7fd8ff', '#c792ea'],
  mecha: ['#9aa3ad', '#ff9f43'],
  troll: ['#7d8574', '#8bc34a'],
  bakeri: ['#c98a4b', '#ffffff'],
  dragon6: ['#8e7bff', '#ff5252'],
  dragon20: ['#8e7bff', '#ff5252'],
  hjort: ['#5fe0a0', '#b77bff'],
  himmelsplint: ['#ffe27a', '#ffffff'],
  tindehjerte: ['#ff7043', '#7fd8ff'],
};

const materialPalette = (material: string): Palette => {
  const [main, detail] = MATERIAL_COLORS[material] ?? MATERIAL_COLORS.abakua;
  return {
    k: '#141018',
    a: main,
    b: shade(main, -0.35),
    c: shade(main, 0.45),
    m: detail,
    d: shade(detail, -0.35),
    l: shade(detail, 0.4),
    g: '#fff6c2',
    s: '#6b4a2b',
    w: '#ffffff',
  };
};

/** Diamond shape, wide in the middle */
const gem = (grid: Grid, top: number, bottom: number, half: number) => {
  const mid = (top + bottom) / 2;
  for (let y = top; y <= bottom; y++) {
    const w = Math.round(half * (1 - Math.abs(y - mid) / (mid - top + 1)));
    for (let x = 8 - w; x <= 8 + w; x++) put(grid, x, y, x > 8 ? 'b' : 'a');
  }
};

const drawMaterial = (grid: Grid, material?: string) => {
  if (material === 'mecha') {
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => {
      const a = (i * Math.PI) / 4;
      rect(
        grid,
        Math.round(7 + Math.cos(a) * 5),
        Math.round(7 + Math.sin(a) * 5),
        2,
        2,
        'a',
      );
    });
    disc(grid, 8, 8, 5, 'a');
    disc(grid, 8, 8, 4, 'b');
    disc(grid, 8, 8, 2, 'm');
    put(grid, 8, 8, 'd');
    put(grid, 6, 5, 'c');
    put(grid, 5, 6, 'c');
  } else if (material === 'troll') {
    rect(grid, 4, 6, 9, 7, 'a');
    rect(grid, 5, 4, 7, 2, 'a');
    rect(grid, 3, 8, 1, 4, 'a');
    rect(grid, 9, 6, 4, 7, 'b');
    rect(grid, 5, 4, 5, 2, 'm');
    put(grid, 4, 6, 'm');
    put(grid, 11, 5, 'm');
    line(grid, 6, 8, 8, 11, 'l');
    line(grid, 8, 11, 10, 8, 'l');
    put(grid, 6, 7, 'c');
  } else if (material === 'bakeri') {
    disc(grid, 8, 9, 5, 'a');
    disc(grid, 10, 11, 3, 'b');
    disc(grid, 8, 9, 3, 'a');
    line(grid, 4, 7, 6, 6, 'm');
    line(grid, 6, 6, 8, 7, 'm');
    line(grid, 8, 7, 10, 6, 'm');
    line(grid, 10, 6, 12, 7, 'm');
    put(grid, 7, 10, 'd');
    put(grid, 10, 9, 'd');
    put(grid, 6, 8, 'c');
  } else if (material === 'dragon6' || material === 'dragon20') {
    gem(grid, 1, 14, 3);
    line(grid, 8, 3, 8, 12, 'c');
    rect(grid, 7, 7, 3, 2, 'm');
    put(grid, 8, 7, 'w');
    put(grid, 6, 4, 'w');
  } else if (material === 'hjort') {
    rect(grid, 5, 3, 6, 1, 'a');
    rect(grid, 4, 4, 8, 4, 'a');
    rect(grid, 4, 8, 8, 4, 'm');
    rect(grid, 5, 12, 6, 1, 'm');
    rect(grid, 9, 4, 3, 4, 'b');
    rect(grid, 9, 8, 3, 4, 'd');
    line(grid, 4, 8, 11, 8, 'c');
    put(grid, 6, 5, 'w');
    put(grid, 5, 6, 'w');
  } else {
    gem(grid, 3, 13, 5);
    disc(grid, 8, 8, 2, 'm');
    put(grid, 8, 8, 'l');
    put(grid, 6, 6, 'w');
    put(grid, 5, 7, 'c');
  }
};

const drawScroll = (grid: Grid) => {
  rect(grid, 4, 3, 8, 10, 'l');
  rect(grid, 3, 2, 10, 2, 'm');
  rect(grid, 3, 12, 10, 2, 'm');
  for (let y = 6; y <= 10; y += 2) {
    rect(grid, 6, y, 4, 1, 'b');
  }
  put(grid, 7, 9, 'g');
};

const drawSack = (grid: Grid) => {
  put(grid, 6, 1, 'm');
  put(grid, 9, 1, 'm');
  rect(grid, 6, 2, 4, 1, 'm');
  rect(grid, 6, 3, 4, 1, 'a');
  rect(grid, 5, 4, 6, 1, 'm');
  rect(grid, 4, 5, 8, 1, 'm');
  rect(grid, 3, 6, 10, 1, 'm');
  rect(grid, 2, 7, 12, 5, 'm');
  rect(grid, 3, 12, 10, 1, 'm');
  rect(grid, 4, 13, 8, 1, 'd');
  rect(grid, 3, 7, 2, 3, 'l');
  rect(grid, 5, 6, 1, 1, 'l');
  rect(grid, 7, 8, 3, 3, 'a');
  put(grid, 8, 9, 'g');
};

export const itemSprite = (item: Item) => {
  const key = `item:${item.type}:${item.slot}:${item.wclass}:${item.rarity}:${item.set ?? ''}:${item.name}:${item.level}:${item.cls ?? ''}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const grid = blank();
  const variant = hash(`${item.name}:${item.level}`) % 4;
  if (item.type === 'material') {
    drawMaterial(grid, item.material);
  } else if (item.type === 'scroll') {
    drawScroll(grid);
  } else if (item.type === 'lootbag') {
    drawSack(grid);
  } else if (item.slot === 'weapon') {
    if (item.wclass === 'staff') drawStaff(grid, variant);
    else if (item.wclass === 'shield') drawShield(grid, variant);
    else drawSword(grid, variant);
  } else if (item.slot === 'head') {
    drawHelmet(grid, variant);
  } else if (item.slot === 'chest') {
    drawChest(grid, variant);
  } else if (item.slot === 'legs') {
    drawLegs(grid, variant);
  } else if (item.slot === 'feet') {
    drawFeet(grid, variant);
  } else if (item.slot === 'charm') {
    const charm = item.name.includes('Nordlys')
      ? 4
      : item.name.includes('stjerne')
        ? 0
        : item.name.includes('klokke')
          ? 2
          : item.name.includes('nese')
            ? 3
            : variant % 2;
    drawCharm(grid, charm);
  }
  addOutline(grid);
  const canvas = paint(
    grid,
    item.type === 'material' && item.material
      ? materialPalette(item.material)
      : itemPalette(item),
  );
  cache.set(key, canvas);
  return canvas;
};

const ghostItem = (slot: Slot): Item => ({
  id: 'ghost',
  type: slot === 'weapon' ? 'weapon' : slot === 'charm' ? 'charm' : 'armor',
  slot,
  wclass: slot === 'weapon' ? 'sword' : null,
  rarity: 'common',
  name: 'ghost',
  level: 1,
  upgrade: 0,
  atk: 0,
  def: 0,
  hp: 0,
  crit: 0,
  haste: 0,
});

export const ghostSprite = (slot: Slot) => itemSprite(ghostItem(slot));
