import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { clamp } from '../engine/math';

export const SPRITE_W = 36;
export const SPRITE_H = 34;

type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const SNOW = '#ffffff';
const SHADE = '#cddbe8';
const DARK = '#3a2a22';
const CREAM = '#f4efe6';
const GOLD = '#f2c94c';
const STONE = '#8a96a3';
const STONE_LIGHT = '#aab4be';

type Walls = [string, string, string];
const NPC_WALLS: Walls = ['#94785a', '#6d5842', '#ab9071'];
const WALLS: Walls[] = [
  ['#c0392b', '#8f2a20', '#d9594c'],
  ['#2f6fa8', '#214f78', '#4c8cc5'],
  ['#3f7d4c', '#2b5a36', '#5b9a68'],
  ['#d39a2c', '#a07219', '#e6b655'],
  ['#7a4f9a', '#573570', '#966cb5'],
];
export const wallColor = (color: number) => WALLS[color][0];

/** A new look at level 4, 7, 10 and 13 */
export const tierOf = (level: number) => Math.floor((level - 1) / 3);
const stepOf = (level: number) => (level - 1) % 3;

const cache = new Map<string, HTMLCanvasElement>();
const sprite = (
  key: string,
  draw: (r: Rect) => void,
  width = SPRITE_W,
  height = SPRITE_H,
) => {
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw((color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  });
  cache.set(key, canvas);
  return canvas;
};

const gable = (
  r: Rect,
  x: number,
  top: number,
  w: number,
  h: number,
  wall: string,
) => {
  for (let i = 0; i < h; i++) {
    const inset = Math.round(((h - 1 - i) / h) * (w / 2 - 1));
    r(SNOW, x - 1 + inset, top + i, w + 2 - inset * 2, 1);
    if (i > 2) r(wall, x + 3 + inset, top + i, w - 6 - inset * 2, 1);
  }
  r(SHADE, x - 1, top + h, 3, 1);
  r(SHADE, x + w - 2, top + h, 3, 1);
};

const planks = (
  r: Rect,
  x: number,
  y: number,
  w: number,
  h: number,
  [wall, dark, light]: string[],
) => {
  r(wall, x, y, w, h);
  for (let i = 0; i < w; i += 4) r(dark, x + i, y, 1, h);
  for (let i = 2; i < w; i += 8) r(light, x + i, y + 2, 1, h - 5);
};

const crossDoor = (r: Rect, x: number, y: number, w: number, h: number) => {
  r(CREAM, x, y, w, h);
  r(DARK, x + 1, y + 1, w - 2, h - 1);
  for (let i = 0; i < h - 1; i++) {
    const at = Math.round((i / (h - 2)) * (w - 3));
    r(CREAM, x + 1 + at, y + 1 + i, 1, 1);
    r(CREAM, x + w - 2 - at, y + 1 + i, 1, 1);
  }
  r(CREAM, x + Math.floor(w / 2), y, 1, h);
};

const bale = (r: Rect, x: number, y: number) => {
  r('#d9b24a', x, y, 6, 4);
  r('#b58f33', x, y + 2, 6, 1);
  r('#b58f33', x + 2, y, 1, 4);
};

const lights = (r: Rect, x: number, y: number, w: number) => {
  const colors = [GOLD, '#e2574c', '#5fb878', '#5aa9e6'];
  for (let i = 0; i * 3 < w; i++)
    r(colors[i % 4], x + i * 3, y + (i % 2), 1, 1);
};

const silo = (r: Rect, x: number, top: number) => {
  r(STONE_LIGHT, x, top + 3, 7, SPRITE_H - top - 3);
  r(STONE, x + 5, top + 3, 2, SPRITE_H - top - 3);
  for (let y = top + 7; y < SPRITE_H; y += 5) r('#77838f', x, y, 7, 1);
  r(SNOW, x + 1, top, 5, 1);
  r(SNOW, x, top + 1, 7, 2);
};

export const barnSprite = (color: number | null, level: number) =>
  sprite(`barn-${color}-${level}`, (r) => {
    const walls = color === null ? NPC_WALLS : WALLS[color];
    const [wall, dark] = walls;
    const tier = tierOf(level);
    const step = stepOf(level);
    if (tier === 0) {
      planks(r, 7, 22, 22, 12, walls);
      r(DARK, 13, 25, 10, 9);
      r('#d9b24a', 13, 31, 10, 3);
      r('#b58f33', 15, 32, 5, 1);
      r('#c9a344', 5, 19, 26, 3);
      r('#a9842f', 5, 21, 26, 1);
      r('#c9a344', 7, 17, 22, 2);
      r(SNOW, 7, 16, 14, 2);
      r(SNOW, 5, 18, 9, 1);
      r(SNOW, 24, 18, 5, 1);
    } else if (tier === 1) {
      gable(r, 5, 8, 26, 12, wall);
      r(wall, 5, 20, 26, 14);
      r(dark, 5, 20, 1, 14);
      r(dark, 30, 20, 1, 14);
      r(dark, 5, 33, 26, 1);
      r(CREAM, 15, 13, 6, 6);
      r(DARK, 16, 14, 4, 4);
      crossDoor(r, 12, 23, 12, 11);
    } else {
      const top = tier >= 3;
      silo(r, 28, top ? 4 : 9);
      gable(r, 2, top ? 5 : 7, 25, 12, wall);
      const y = top ? 17 : 19;
      r(wall, 2, y, 25, SPRITE_H - y);
      r(dark, 2, y, 1, SPRITE_H - y);
      r(dark, 26, y, 1, SPRITE_H - y);
      r(CREAM, 2, y + 2, 25, 1);
      r(CREAM, 11, y - 7, 7, 6);
      r(DARK, 12, y - 6, 5, 4);
      r('#d9b24a', 12, y - 3, 5, 1);
      crossDoor(r, 9, 24, 11, 10);
      [4, 22].forEach((x) => {
        r(CREAM, x, 25, 4, 5);
        r('#ffe08a', x + 1, 26, 2, 3);
      });
      if (top) {
        r(STONE, 2, 31, 7, 3);
        r(STONE, 20, 31, 7, 3);
        r(STONE_LIGHT, 3, 31, 2, 1);
        r(STONE_LIGHT, 22, 32, 3, 1);
        lights(r, 3, 21, 23);
        r(GOLD, 14, 0, 1, 5);
        r(GOLD, 12, 1, 5, 1);
        r(GOLD, 16, 0, 1, 3);
      }
      if (tier === 4) {
        r(GOLD, 28, 6, 7, 1);
        for (let i = 0; i < 12; i++) {
          const inset = Math.round(((11 - i) / 12) * 11.5);
          r(GOLD, 1 + inset, 5 + i, 2, 1);
          r(GOLD, 26 - inset, 5 + i, 2, 1);
        }
        r(GOLD, 2, y + 2, 25, 1);
        r(GOLD, 8, 23, 13, 1);
        r(GOLD, 8, 24, 1, 10);
        r(GOLD, 20, 24, 1, 10);
      }
    }
    if (step >= 1) bale(r, tier === 2 ? 0 : 1, 30);
    if (step >= 2) {
      if (tier === 0) bale(r, 29, 30);
      else {
        r(dark, tier === 1 ? 26 : 14, tier === 1 ? 22 : 21, 2, 1);
        r(GOLD, tier === 1 ? 26 : 14, tier === 1 ? 23 : 22, 2, 2);
        bale(r, tier === 1 ? 29 : 22, 30);
      }
    }
  });

const chimney = (r: Rect, x: number, top: number, h: number) => {
  r('#7d6a62', x, top, 4, h);
  r('#94807a', x, top, 1, h);
  r(SNOW, x - 1, top - 1, 6, 1);
};

const windowPane = (r: Rect, x: number, y: number, w = 5) => {
  r(CREAM, x, y, w, 5);
  r('#ffe08a', x + 1, y + 1, w - 2, 3);
  r('#4d6f8f', x + Math.floor(w / 2), y + 1, 1, 3);
};

const bricks = (r: Rect, x: number, y: number, w: number, h: number) => {
  r('#a8553f', x, y, w, h);
  for (let row = 0; row < h; row += 3) {
    r('#8d4433', x, y + row + 2, w, 1);
    for (let i = (row / 3) % 2 ? 2 : 5; i < w; i += 6) {
      r('#c06c53', x + i, y + row, 2, 1);
    }
  }
};

export const stallSprite = (level: number) =>
  sprite(`stall-${level}`, (r) => {
    const tier = tierOf(level);
    const step = stepOf(level);
    if (tier === 0) {
      planks(r, 9, 22, 18, 12, ['#a47c55', '#7f5c3b', '#b98f66']);
      gable(r, 9, 15, 18, 7, '#a47c55');
      r(DARK, 15, 25, 6, 9);
      r('#7f5c3b', 16, 26, 4, 8);
      r(GOLD, 19, 30, 1, 1);
    } else if (tier === 1) {
      chimney(r, 23, 9, 8);
      r('#f0e6d2', 5, 21, 26, 13);
      r('#d8caaf', 30, 21, 1, 13);
      r(STONE, 5, 32, 26, 2);
      for (let i = 0; i < 6; i++) r(SNOW, 4 + i, 20 - i, 28 - i * 2, 1);
      r(SHADE, 4, 21, 28, 1);
      windowPane(r, 7, 24);
      windowPane(r, 24, 24);
      r('#8a5a3c', 15, 24, 6, 10);
      r('#6f452c', 15, 24, 1, 10);
      r(GOLD, 19, 29, 1, 1);
    } else {
      const top = tier >= 3;
      const y = top ? 14 : 18;
      chimney(r, 5, y - 13, 14);
      chimney(r, 11, y - 10, 11);
      bricks(r, 2, y, 32, SPRITE_H - y);
      r(SNOW, 1, y - 2, 34, 2);
      r(SHADE, 1, y, 34, 1);
      for (let i = 0; i < 3; i++) {
        r(SNOW, 17 + i * 6, y - 5, 2, 1);
        r(SNOW, 16 + i * 6, y - 4, 4, 1);
        r('#8fb3cf', 16 + i * 6, y - 3, 5, 1);
      }
      [4, 11, 21, 28].forEach((x) => windowPane(r, x, 22, 5));
      r('#4d6f8f', 14, 27, 8, 7);
      r('#7f9fbc', 15, 28, 3, 6);
      r('#7f9fbc', 19, 28, 2, 6);
      if (top) {
        [4, 11, 21, 28].forEach((x) => windowPane(r, x, 16, 5));
        r(GOLD, 1, y, 34, 1);
        r(GOLD, 15, 15, 6, 6);
        r(CREAM, 16, 16, 4, 4);
        r(DARK, 18, 16, 1, 3);
        lights(r, 2, 28, 12);
        lights(r, 23, 28, 11);
      }
      if (tier === 4) {
        for (let x = 1; x < 35; x += 4) r(GOLD, x, y - 4, 2, 3);
        r(GOLD, 13, 26, 10, 1);
        r(GOLD, 13, 27, 1, 7);
        r(GOLD, 22, 27, 1, 7);
        r('#c0392b', 14, 33, 8, 1);
      }
    }
    if (step >= 1) bale(r, 0, 30);
    if (step >= 2) {
      bale(r, 30, 30);
      if (tier === 0) windowPane(r, 22, 25, 4);
    }
  });

const tower = (r: Rect, x: number, top: number, w: number) => {
  r('#8f2a20', x, top + 9, w, 50 - top - 9);
  r('#c0392b', x, top + 9, w - 2, 50 - top - 9);
  r('#d9594c', x + 1, top + 11, 1, 50 - top - 14);
  for (let i = 0; i < 9; i++) {
    const inset = Math.round(((8 - i) / 8) * (w / 2));
    r(GOLD, x - 1 + inset, top + i, w + 2 - inset * 2, 1);
    r('#c99a2e', x + w - inset, top + i, 1, 1);
  }
  r(DARK, x + w / 2 - 1.5, top + 14, 3, 5);
  r('#ffe08a', x + w / 2 - 0.5, top + 15, 1, 3);
  r(DARK, x + w / 2, top - 6, 1, 6);
  r('#e21617', x + w / 2 + 1, top - 6, 6, 4);
  r(SNOW, x + w / 2 + 2, top - 5, 2, 2);
};

/** Abakuas gård, the only one of its kind */
export const castleSprite = () =>
  sprite(
    'castle',
    (r) => {
      tower(r, 5, 12, 11);
      tower(r, 56, 12, 11);
      gable(r, 14, 8, 44, 20, '#c0392b');
      for (let i = 0; i < 20; i++) {
        const inset = Math.round(((19 - i) / 20) * 21);
        r(GOLD, 13 + inset, 8 + i, 2, 1);
        r(GOLD, 57 - inset, 8 + i, 2, 1);
      }
      r('#c0392b', 14, 28, 44, 22);
      for (let x = 14; x < 58; x += 5) r('#a8332a', x, 28, 1, 22);
      r(GOLD, 14, 28, 44, 2);
      r(CREAM, 30, 15, 12, 11);
      r('#e21617', 32, 17, 8, 7);
      r(SNOW, 33, 18, 2, 2);
      r(SNOW, 37, 18, 2, 2);
      r(SNOW, 34, 21, 4, 2);
      r(GOLD, 27, 33, 18, 17);
      crossDoor(r, 28, 34, 16, 16);
      [18, 49].forEach((x) => {
        r(CREAM, x, 34, 6, 7);
        r('#ffe08a', x + 1, 35, 4, 5);
        r('#8a6242', x + 2, 35, 1, 5);
      });
      lights(r, 15, 31, 42);
      r(STONE, 0, 44, 26, 10);
      r(STONE, 46, 44, 26, 10);
      for (let x = 0; x < 72; x += 6) {
        if (x > 21 && x < 46) continue;
        r(STONE, x, 41, 4, 3);
        r(SNOW, x, 40, 4, 1);
        r(STONE_LIGHT, x, 46, 4, 2);
        r(STONE_LIGHT, x + 2, 50, 3, 2);
      }
      r('#c9d3dd', 26, 50, 20, 4);
    },
    72,
    54,
  );

export const WONDER_W = 88;
export const WONDER_H = 108;
const KING: Record<string, string> = {
  R: '#d1201b',
  D: '#8f1512',
  S: '#e8635c',
  W: '#f7f4ec',
  H: '#c9c2b4',
  K: '#1b1b1b',
};
const CAPE = '#5b3a9e';
const CAPE_DARK = '#432a78';

const colossus = (r: Rect) => {
  r(CAPE_DARK, 14, 60, 60, 22);
  r(CAPE, 17, 60, 54, 20);
  r(CREAM, 14, 80, 60, 4);
  for (let x = 17; x < 72; x += 8) r(KING.K, x, 81, 2, 2);

  r(KING.R, 66, 58, 16, 8);
  r(KING.S, 66, 58, 12, 2);
  r(KING.R, 75, 36, 9, 28);
  r(KING.D, 82, 36, 2, 30);
  r('#6d4a26', 77, 10, 5, 32);
  r(GOLD, 74, 7, 11, 4);
  r('#a07219', 76, 11, 7, 2);
  r(KING.S, 74, 34, 11, 7);
  r(KING.D, 74, 39, 11, 2);

  r(KING.R, 8, 60, 14, 7);
  r(KING.R, 6, 62, 8, 9);
  r(KING.D, 6, 69, 8, 2);
  r('#5f6d7a', 3, 69, 1, 5);
  r('#5f6d7a', 15, 69, 1, 5);
  r('#aebbc7', 2, 73, 15, 11);
  r('#dfe7ee', 3, 73, 3, 11);
  r('#8494a3', 14, 73, 3, 11);
  r(SNOW, 2, 72, 15, 2);

  r(KING.R, 24, 58, 40, 20);
  r(KING.D, 60, 62, 4, 16);
  r(KING.R, 24, 76, 14, 8);
  r(KING.R, 50, 76, 14, 8);
  r(KING.D, 22, 82, 17, 4);
  r(KING.D, 49, 82, 17, 4);
  r(GOLD, 24, 71, 40, 3);
  r('#a07219', 24, 73, 40, 1);
  r(GOLD, 40, 69, 8, 7);
  r(SNOW, 42, 71, 4, 3);

  ABAKU_ROWS.slice(0, 12).forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const pupil = y === 7 && (x === 4 || x === 11);
      const color = KING[pupil ? 'K' : ch];
      if (color) r(color, 12 + x * 4, 12 + y * 4, 4, 4);
    }),
  );
  r(KING.S, 20, 24, 48, 2);

  r(CREAM, 22, 59, 44, 6);
  r(CREAM, 26, 65, 6, 3);
  r(CREAM, 56, 65, 6, 3);
  for (let x = 25; x < 64; x += 7) r(KING.K, x, 61, 2, 2);

  r(GOLD, 30, 17, 28, 8);
  r('#a07219', 30, 23, 28, 2);
  [30, 37, 42, 47, 54].forEach((x, i) => {
    const h = [8, 5, 12, 5, 8][i];
    r(GOLD, x, 17 - h, 4, h);
    r('#fff0b8', x, 17 - h, 1, h);
  });
  r('#fff0b8', 30, 17, 28, 1);
  r(KING.R, 42, 18, 4, 4);
  r('#5aa9e6', 34, 19, 3, 3);
  r('#5aa9e6', 51, 19, 3, 3);
};

const WONDER_FOOT = 86;

const PLAN = '#a5c3dc';

/** Only the shape, so nobody sees what it will look like */
export const wonderOutline = () =>
  sprite(
    'wonder-outline',
    (r) => {
      colossus((_, x, y, w, h) => r(PLAN, x, y, w, h));
      [8, 51].forEach((x) => {
        r(PLAN, x - 1, 84, 32, 5);
        r(PLAN, x, 88, 30, 20);
      });
    },
    WONDER_W,
    WONDER_H,
  );

/** King Abakua as the Colossus of Rhodes, built from the feet and up */
export const wonderSprite = (level: number, plan = false) =>
  sprite(
    `wonder-${level}-${plan}`,
    (r) => {
      const done = level >= 15;
      const cut = done ? 0 : Math.round(WONDER_FOOT * (1 - level / 15));
      if (plan && !done) {
        colossus((_, x, y, w, h) => r(PLAN, x, y, w, h));
      }
      [8, 51].forEach((x) => {
        r(STONE, x, 88, 30, 20);
        r(STONE_LIGHT, x - 1, 85, 32, 4);
        r(SNOW, x - 1, 84, 32, 1);
        for (let y = 91, odd = 0; y < 106; y += 5, odd ^= 1) {
          for (let i = 0; i < 3; i++) {
            r(STONE_LIGHT, x + 2 + i * 10 - odd * 1, y, 7, 2);
          }
        }
      });
      colossus((color, x, y, w, h) => {
        const top = Math.max(y, cut);
        if (y + h > top) r(color, x, top, w, y + h - top);
      });
      if (done) {
        r('#e8622c', 75, 0, 9, 7);
        r('#ffb02e', 77, 0, 5, 7);
        r('#fff3b0', 78, 3, 3, 4);
        return;
      }
      const low = Math.min(84, cut + 22);
      [7, 82].forEach((x) => r('#8a6242', x, cut - 3, 2, 87 - cut));
      for (let y = cut; y <= low; y += 9) {
        r('#a87b52', 5, y, 13, 2);
        r('#a87b52', 72, y, 13, 2);
      }
      r('#a87b52', 5, cut - 1, 80, 1);
    },
    WONDER_W,
    WONDER_H,
  );

export const drawBuilding = (
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  bottom: number,
  scale: number,
) =>
  ctx.drawImage(
    image,
    x - (SPRITE_W * scale) / 2,
    bottom - SPRITE_H * scale,
    SPRITE_W * scale,
    SPRITE_H * scale,
  );

export const fenceHeight = (level: number) =>
  [8, 9, 10, 13, 14, 16, 15, 17, 18, 22, 22, 23, 24, 25, 26][level - 1];

export const drawFence = (
  ctx: CanvasRenderingContext2D,
  w: number,
  bottom: number,
  level: number,
) => {
  const r: Rect = (color, x, y, rw, rh) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, rw, rh);
  };
  const h = fenceHeight(level);
  const top = bottom - h;
  const tier = tierOf(level);
  const step = stepOf(level);
  if (tier === 0) {
    for (let i = 0; i <= step; i++) r('#8a6242', 0, top + 2 + i * 3, w, 1.5);
    for (let x = 3; x < w; x += 18 - step * 3) {
      r('#a3764f', x, top, 3, h);
      r(SNOW, x, top - 1, 3, 1);
    }
  } else if (tier === 1) {
    for (let x = 0; x < w; x += 6) {
      r(x % 12 ? '#8f6545' : '#9d7150', x, top + 2, 5, h - 2);
      r(x % 12 ? '#8f6545' : '#9d7150', x + 1, top, 3, 2);
      r(SNOW, x + 1, top - 1, 3, 1);
    }
    r('#6b4a31', 0, top + 6, w, 2);
    if (step >= 1) r('#6b4a31', 0, bottom - 4, w, 2);
    if (step >= 2) {
      for (let x = 14; x < w; x += 48) {
        r('#e2574c', x, top + 2, 7, 6);
        r('#b63d33', x, top + 8, 3, 2);
      }
    }
  } else {
    r('#7f8b97', 0, top, w, h);
    for (let row = 0; row * 5 < h; row++) {
      for (let x = row % 2 ? -5 : 0; x < w; x += 10) {
        r('#a3aeb9', x, top + row * 5, 9, Math.min(4, h - row * 5));
      }
    }
    r(SNOW, 0, top - 1, w, 2);
    if (step >= 1 || tier >= 3) {
      for (let x = 0; x < w; x += 14) {
        r('#a3aeb9', x, top - 5, 8, 5);
        r(SNOW, x, top - 6, 8, 1.5);
      }
    }
    if (step >= 2 || tier >= 3) {
      for (let x = 24; x < w; x += 56) {
        r(DARK, x, top + 4, 2, 6);
        r('#f08a2c', x - 1, top, 4, 4);
        r(GOLD, x, top + 1, 2, 3);
      }
    }
    if (tier === 4) r(GOLD, 0, top + 1, w, 2);
    if (tier >= 3) {
      for (let x = 52; x < w; x += 56) {
        r(GOLD, x, top + 1, 8, 10);
        r('#c0392b', x + 1, top + 2, 6, 8);
        r(SNOW, x + 3, top + 4, 2, 4);
      }
    }
  }
};

export const tankCount = (level: number) =>
  level >= 8 ? 3 : level >= 5 ? 2 : 1;

const tankWidth = (level: number) => (tankCount(level) === 1 ? 18 : 14);
export const tanksWidth = (level: number) =>
  tankCount(level) * (tankWidth(level) + 1);

export const drawTanks = (
  ctx: CanvasRenderingContext2D,
  x: number,
  bottom: number,
  level: number,
  part: number,
  now: number,
) => {
  const r: Rect = (color, rx, ry, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, w, h);
  };
  const wood = tierOf(level) === 0;
  const count = tankCount(level);
  const w = tankWidth(level);
  const height = wood ? 22 + level * 2 : 30 + level;
  const frame = wood
    ? '#8a6242'
    : level >= 13
      ? '#e6c567'
      : level >= 7
        ? '#c4d1dd'
        : '#5d6d7e';
  const band = wood ? '#5b4030' : level >= 10 ? GOLD : '#7f8fa0';
  const filling = Math.min(count - 1, Math.floor(part * count));
  for (let i = 0; i < count; i++) {
    const left = x + i * (w + 1);
    const top = bottom - height;
    r(DARK, left + 2, bottom, 2, 4);
    r(DARK, left + w - 4, bottom, 2, 4);
    r(frame, left, top, w, height);
    r(SNOW, left + 1, top - 2, w - 2, 2);
    const innerW = w - 4;
    const innerX = left + (w - innerW) / 2;
    const inner = height - 6;
    r(wood ? '#4a3527' : '#8fb3cf', innerX, top + 3, innerW, inner);
    const milk = inner * clamp(part * count - i, 0, 1);
    r(SNOW, innerX, top + 3 + inner - milk, innerW, milk);
    if (i === filling && part < 1) {
      const drop = (now * 1.2) % 1;
      r(SNOW, left + w / 2 - 1, top + 3 + drop * (inner - milk), 2, 2);
    }
    for (const y of [0.3, 0.72]) {
      r(band, left, top + Math.round(height * y), 2, 2);
      r(band, left + w - 2, top + Math.round(height * y), 2, 2);
    }
  }
};

/** In the same order as DECOR. x and bottom are where it stands */
export const drawDecor = (
  ctx: CanvasRenderingContext2D,
  id: number,
  x: number,
  bottom: number,
  now: number,
) => {
  const r: Rect = (color, x, y, rw, rh) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), rw, rh);
  };
  if (id === 0) {
    r('#dfe8f1', x - 9, bottom - 12, 18, 12);
    r(SNOW, x - 8, bottom - 13, 15, 11);
    r('#dfe8f1', x - 6, bottom - 22, 12, 9);
    r(SNOW, x - 5, bottom - 22, 10, 8);
    r('#c0392b', x - 6, bottom - 14, 12, 2);
    r('#c0392b', x + 3, bottom - 13, 3, 6);
    r(DARK, x - 6, bottom - 24, 12, 2);
    r(DARK, x - 4, bottom - 30, 8, 6);
    r(DARK, x - 3, bottom - 19, 2, 2);
    r(DARK, x + 2, bottom - 19, 2, 2);
    r('#f08a2c', x, bottom - 17, 5, 1);
  } else if (id === 1) {
    ctx.fillStyle = `rgba(255, 214, 110, ${0.22 + Math.sin(now * 3) * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, bottom - 26, 14, 0, Math.PI * 2);
    ctx.fill();
    r(DARK, x - 1, bottom - 22, 2, 22);
    r(DARK, x - 3, bottom - 2, 6, 2);
    r(DARK, x - 4, bottom - 31, 8, 10);
    r('#ffe08a', x - 3, bottom - 29, 6, 7);
    r(SNOW, x - 5, bottom - 33, 10, 2);
  } else if (id === 2) {
    r('#6d4c41', x - 2, bottom - 5, 4, 5);
    for (let i = 0; i < 32; i++) {
      const half = Math.floor((i % 11) * 0.55 + i / 4);
      r(
        i % 11 < 2 ? '#dfe9f5' : '#1f6b3a',
        x - half,
        bottom - 36 + i,
        half * 2 + 1,
        1,
      );
    }
    const lit = [GOLD, '#e2574c', '#5aa9e6'];
    [
      [-3, 26],
      [3, 23],
      [-5, 16],
      [1, 14],
      [6, 11],
      [-7, 7],
      [-1, 7],
    ].forEach(([dx, up], i) =>
      r(lit[(i + Math.floor(now * 1.5)) % 3], x + dx, bottom - up, 2, 2),
    );
    r(GOLD, x - 2, bottom - 39, 5, 2);
    r(GOLD, x - 1, bottom - 41, 3, 6);
  } else if (id === 3) {
    r('#d8dee5', x, bottom - 50, 2, 50);
    r(GOLD, x - 1, bottom - 52, 4, 2);
    for (let i = 0; i < 22; i++) {
      const y = bottom - 48 + Math.round(Math.sin(now * 4 - i * 0.4) * 1.2);
      const cross = i >= 6 && i <= 9;
      r(cross ? '#ffffff' : '#ba2434', x + 2 + i, y, 1, 14);
      r('#ffffff', x + 2 + i, y + 5, 1, 4);
      r(
        '#1b2f63',
        x + 2 + i,
        y + (i === 7 || i === 8 ? 0 : 6),
        1,
        i === 7 || i === 8 ? 14 : 2,
      );
    }
  } else if (id === 4) {
    [
      [-15, 0],
      [1, 0],
      [-7, 10],
    ].forEach(([dx, up]) => {
      r('#b98a2e', x + dx, bottom - up - 10, 14, 10);
      r('#e6b655', x + dx, bottom - up - 10, 14, 8);
      r('#f3d184', x + dx + 2, bottom - up - 8, 6, 1);
      r('#8d3b2e', x + dx + 3, bottom - up - 10, 1, 10);
      r('#8d3b2e', x + dx + 10, bottom - up - 10, 1, 10);
    });
    r(SNOW, x - 6, bottom - 21, 12, 2);
  } else if (id === 5) {
    ctx.fillStyle = `rgba(255, 170, 70, ${0.2 + Math.sin(now * 5) * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, bottom - 8, 17, 0, Math.PI * 2);
    ctx.fill();
    r('#6d4c41', x - 9, bottom - 4, 18, 3);
    r('#4e342e', x - 6, bottom - 6, 12, 2);
    for (let i = 0; i < 5; i++) {
      const tall =
        10 - Math.abs(i - 2) * 3 + Math.round(Math.sin(now * 9 + i * 2) * 2);
      r('#f08a2c', x - 5 + i * 2, bottom - 5 - tall, 2, tall);
      if (i % 4)
        r(
          '#ffd95e',
          x - 5 + i * 2,
          bottom - 5 - tall / 2,
          2,
          Math.round(tall / 2),
        );
    }
  } else if (id === 6) {
    r('#8a5a3b', x - 15, bottom - 14, 30, 14);
    for (let i = 0; i < 6; i++)
      r('#6d4430', x - 11 + i * 5, bottom - 14, 1, 14);
    r('#5d6d7e', x - 15, bottom - 10, 30, 1);
    r('#5d6d7e', x - 15, bottom - 4, 30, 1);
    r('#bfe0ee', x - 13, bottom - 15, 26, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 3; i++) {
      const up = (now * 6 + i * 6) % 18;
      ctx.fillRect(
        Math.round(x - 8 + i * 7 + Math.sin(now * 2 + i) * 2),
        Math.round(bottom - 18 - up),
        3,
        2,
      );
    }
  } else if (id === 7) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5 - row; i++) {
        const left = x - 15 + row * 3 + i * 6;
        const top = bottom - 6 - row * 6;
        r('#6d4430', left, top, 6, 6);
        r('#d9b27c', left + 1, top + 1, 4, 4);
        r('#b98a55', left + 2, top + 2, 2, 2);
      }
    }
    r(SNOW, x - 9, bottom - 20, 18, 2);
  } else if (id === 8) {
    r('#6d4430', x - 1, bottom - 26, 2, 26);
    r('#6d4430', x - 13, bottom - 21, 26, 2);
    r('#3f6fa8', x - 5, bottom - 22, 10, 12);
    r('#3f6fa8', x - 11, bottom - 22, 22, 4);
    r(GOLD, x - 13, bottom - 22, 2, 5);
    r(GOLD, x + 11, bottom - 22, 2, 5);
    r('#c0392b', x - 1, bottom - 18, 4, 4);
    r('#e6b655', x - 4, bottom - 30, 8, 8);
    r(DARK, x - 2, bottom - 27, 1, 2);
    r(DARK, x + 2, bottom - 27, 1, 2);
    r('#8a5a3b', x - 7, bottom - 32, 14, 2);
    r('#8a5a3b', x - 4, bottom - 36, 8, 4);
    const crow = Math.round(Math.abs(Math.sin(now * 2)) * 2);
    r('#25313d', x + 6, bottom - 26 - crow, 5, 4);
    r('#f08a2c', x + 11, bottom - 25 - crow, 2, 1);
  } else if (id === 9) {
    [-13, 1].forEach((dx) => {
      r('#8a96a3', x + dx, bottom - 15, 12, 15);
      r('#c3ccd5', x + dx + 2, bottom - 15, 3, 15);
      r('#6c7681', x + dx, bottom - 11, 12, 1);
      r('#6c7681', x + dx, bottom - 4, 12, 1);
      r('#8a96a3', x + dx + 3, bottom - 19, 6, 4);
      r('#6c7681', x + dx + 2, bottom - 21, 8, 2);
    });
    r(SNOW, x - 11, bottom - 23, 8, 2);
    r(SNOW, x + 3, bottom - 23, 8, 2);
  } else if (id === 10) {
    r('#a83a2c', x - 11, bottom - 14, 22, 14);
    for (let i = 0; i < 9; i++) {
      r('#a83a2c', x - 10 + i, bottom - 15 - i, 20 - i * 2, 1);
      r(SNOW, x - 14 + i, bottom - 14 - i, 5, 2);
      r(SNOW, x + 9 - i, bottom - 14 - i, 5, 2);
    }
    r(DARK, x - 6, bottom - 12, 12, 12);
    r('#c08a52', x - 4, bottom - 9, 8, 8);
    r('#7d5230', x - 5, bottom - 9, 2, 5);
    r('#7d5230', x + 3, bottom - 9, 2, 5);
    if (now % 4 > 0.2 || now === 0) {
      r(DARK, x - 2, bottom - 7, 1, 2);
      r(DARK, x + 1, bottom - 7, 1, 2);
    }
    r(CREAM, x - 2, bottom - 4, 4, 3);
    r(DARK, x - 1, bottom - 4, 2, 1);
  } else if (id === 11) {
    r('#6d4430', x - 1, bottom - 32, 3, 32);
    r('#b98a55', x - 4, bottom - 30, 16, 7);
    r('#b98a55', x + 12, bottom - 28, 2, 3);
    r('#6d4430', x - 1, bottom - 27, 9, 1);
    r('#b98a55', x - 12, bottom - 20, 16, 7);
    r('#b98a55', x - 14, bottom - 18, 2, 3);
    r('#6d4430', x - 8, bottom - 17, 9, 1);
    r(SNOW, x - 4, bottom - 32, 16, 2);
    r(SNOW, x - 12, bottom - 22, 11, 2);
    r(SNOW, x - 5, bottom - 2, 11, 2);
  } else if (id === 12) {
    r('#6d4430', x - 15, bottom - 2, 28, 2);
    r('#6d4430', x + 13, bottom - 5, 2, 4);
    r('#6d4430', x + 15, bottom - 9, 2, 5);
    r('#6d4430', x - 10, bottom - 7, 2, 5);
    r('#6d4430', x + 6, bottom - 7, 2, 5);
    r('#c0392b', x - 15, bottom - 10, 28, 3);
    r('#e2574c', x - 15, bottom - 10, 28, 1);
    r('#b98a2e', x - 11, bottom - 18, 14, 8);
    r('#e6b655', x - 11, bottom - 18, 14, 6);
    r('#8d3b2e', x - 5, bottom - 18, 2, 8);
  } else if (id === 13) {
    r('#6d4430', x - 11, bottom - 27, 2, 18);
    r('#6d4430', x + 9, bottom - 27, 2, 18);
    r(STONE, x - 13, bottom - 11, 26, 11);
    for (let i = 0; i < 4; i++) {
      r(STONE_LIGHT, x - 12 + i * 6, bottom - 10, 5, 4);
      r(STONE_LIGHT, x - 12 + i * 6 + (i ? -2 : 0), bottom - 5, 5, 4);
    }
    for (let i = 0; i < 7; i++) {
      r(
        i > 3 ? SNOW : '#a83a2c',
        x - 15 + i * 2,
        bottom - 28 - i,
        30 - i * 4,
        1,
      );
    }
    const down = Math.round(Math.abs(Math.sin(now * 0.8)) * 6);
    r(DARK, x, bottom - 27, 1, 6 + down);
    r('#8a5a3b', x - 3, bottom - 21 + down, 7, 5);
    r('#bfe0ee', x - 2, bottom - 21 + down, 5, 1);
  } else if (id === 14) {
    r('#bcd3e6', x - 17, bottom - 16, 34, 16);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4; i++) {
        const left = x - 16 + i * 8 + (row % 2) * 2;
        r('#eef6fc', left, bottom - 15 + row * 5, 6, 4);
      }
    }
    [-17, -7, 3, 11].forEach((dx) => {
      r('#bcd3e6', x + dx, bottom - 21, 6, 5);
      r(SNOW, x + dx, bottom - 22, 6, 3);
    });
    r('#5d7f9e', x - 3, bottom - 9, 7, 9);
    r('#6d4430', x, bottom - 34, 1, 14);
    const wave = Math.round(Math.sin(now * 4));
    r('#c0392b', x + 1, bottom - 34, 5, 5);
    r('#c0392b', x + 6, bottom - 34 + wave, 4, 5);
  } else if (id === 15) {
    const beat = Math.sin(now * 5) > 0 ? 3 : 0;
    r('#c0392b', x - 11, bottom - 15, 22, 13);
    r('#8f2a20', x + 5, bottom - 15, 6, 13);
    r(GOLD, x - 12, bottom - 17, 24, 3);
    r(GOLD, x - 12, bottom - 3, 24, 3);
    for (let i = 0; i < 4; i++) r(CREAM, x - 9 + i * 6, bottom - 14, 1, 11);
    r(CREAM, x - 10, bottom - 19, 20, 2);
    r('#6d4430', x - 9, bottom - 26 + beat, 2, 6);
    r('#d9b27c', x - 7, bottom - 22 + beat, 3, 3);
    r('#6d4430', x + 7, bottom - 23 - beat, 2, 6);
    r('#d9b27c', x + 4, bottom - 19 - beat, 3, 3);
  } else if (id === 16) {
    for (let i = 0; i < 32; i++) {
      const half = 5 + Math.floor(i / 6);
      r(CREAM, x - half, bottom - 32 + i, half * 2, 1);
      r('#d8cdb9', x + half - 3, bottom - 32 + i, 3, 1);
    }
    for (let i = 0; i < 7; i++) {
      r('#a83a2c', x - i, bottom - 39 + i, i * 2 + 1, 1);
    }
    r('#6d4430', x - 3, bottom - 9, 6, 9);
    r('#5d7f9e', x - 2, bottom - 21, 4, 4);
    for (let blade = 0; blade < 4; blade++) {
      const angle = now * 0.9 + 0.5 + (blade * Math.PI) / 2;
      for (let i = 2; i < 18; i++) {
        const size = i > 5 ? 3 : 1;
        r(
          i > 5 && i % 3 ? SNOW : '#6d4430',
          x + Math.cos(angle) * i,
          bottom - 31 + Math.sin(angle) * i,
          size,
          size,
        );
      }
    }
    r(DARK, x - 1, bottom - 32, 3, 3);
  } else if (id === 17) {
    r(STONE, x - 13, bottom - 5, 26, 5);
    r(STONE_LIGHT, x - 11, bottom - 9, 22, 4);
    r(GOLD, x - 4, bottom - 8, 8, 2);
    [-9, -4, 4, 8].forEach((dx) => r(STONE, x + dx, bottom - 16, 2, 7));
    r(STONE_LIGHT, x - 9, bottom - 25, 19, 10);
    r(STONE, x - 9, bottom - 17, 19, 2);
    r(STONE, x - 11, bottom - 24, 2, 7);
    r(STONE_LIGHT, x + 6, bottom - 32, 9, 10);
    r(STONE, x + 12, bottom - 26, 5, 4);
    r(GOLD, x + 5, bottom - 35, 2, 4);
    r(GOLD, x + 13, bottom - 35, 2, 4);
    r(DARK, x + 11, bottom - 30, 1, 2);
    r(SNOW, x - 8, bottom - 26, 13, 2);
  }
};

export const drawLights = (
  ctx: CanvasRenderingContext2D,
  w: number,
  now: number,
) => {
  const colors = [GOLD, '#e2574c', '#5fb878', '#5aa9e6'];
  for (let x = 4, i = 0; x < w; x += 9, i++) {
    const lit = (i + Math.floor(now * 2)) % 4 !== 0;
    ctx.fillStyle = lit ? colors[i % 4] : '#6c7681';
    ctx.fillRect(x, 74 + (i % 2) * 2, 3, 3);
  }
};
