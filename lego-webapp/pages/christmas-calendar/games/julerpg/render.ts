import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { ARENA, MOB_TYPES, OVERWORLD, RARITY_COLORS } from './data';
import { insideTelegraph } from './game';
import type { MobKind, Rarity } from './data';
import type { Bag, Enemy, Fx, Game, PlayerView, Telegraph } from './game';

const VIEW_W = 900;
const SPRITE = 2.4;

const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

const sprites = new Map<string, HTMLCanvasElement>();

const paint = (
  key: string,
  rows: string[],
  palette: Record<string, string>,
) => {
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
  sprites.set(key, canvas);
  return canvas;
};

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

const abakuSprite = (
  color: string,
  acc: string,
  gear: Partial<Record<string, Rarity | null>>,
  ang: number,
  evil = false,
) => {
  const [dx, dy] = facing(ang);
  const key = `abaku:${color}:${acc}:${gear.head}:${gear.chest}:${dx}:${dy}:${evil}`;
  if (sprites.has(key)) return sprites.get(key)!;
  const pixels: [number, number, string][] = [
    [6 + dy, 4 + dx, 'K'],
    [6 + dy, 11 + dx, 'K'],
  ];
  if (evil) {
    pixels.push([4, 3, 'K'], [5, 4, 'K'], [4, 12, 'K'], [5, 11, 'K']);
  }
  if (acc === 'scarf') {
    for (let c = 2; c <= 13; c++) pixels.push([11, c, 'f']);
    pixels.push([12, 11, 'f'], [13, 11, 'f']);
  }
  if (acc === 'antlers') {
    pixels.push(
      [0, 1, 'a'],
      [1, 1, 'a'],
      [0, 14, 'a'],
      [1, 14, 'a'],
      [2, 0, 'a'],
      [2, 15, 'a'],
    );
  }
  if (acc === 'bell')
    pixels.push([12, 7, 'g'], [12, 8, 'g'], [13, 7, 'g'], [13, 8, 'g']);
  if (gear.head) {
    for (let c = 4; c <= 11; c++) pixels.push([1, c, 'h'], [2, c, 'h']);
    pixels.push([0, 7, 'w'], [0, 8, 'w']);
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
  return paint(key, rows, {
    ...palette,
    f: '#2e7d32',
    a: '#8d5524',
    g: '#f2c94c',
    h: gear.head ? RARITY_COLORS[gear.head] : '',
    w: '#ffffff',
    c: gear.chest ? RARITY_COLORS[gear.chest] : '',
  });
};

export const previewSprite = (color: string, acc: string) =>
  abakuSprite(color, acc, {}, Math.PI / 2);

const MOB_ROWS: Record<
  MobKind,
  { rows: string[]; palette: Record<string, string> }
> = {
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
};

const mulberry = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const random = mulberry(1224);
const TREES = Array.from({ length: 140 }, () => ({
  x: 420 + random() * (OVERWORLD.w - 440),
  y: 30 + random() * (OVERWORLD.h - 60),
  s: 0.7 + random() * 0.6,
}));
const SNOW_DOTS = Array.from({ length: 500 }, () => ({
  x: random() * OVERWORLD.w,
  y: random() * OVERWORLD.h,
}));

type View = {
  ctx: CanvasRenderingContext2D;
  scale: number;
  cx: number;
  cy: number;
};

const drawTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
) => {
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x - 3 * s, y - 4 * s, 6 * s, 10 * s);
  ctx.fillStyle = '#1f6b3a';
  [0, 1, 2].forEach((i) => {
    const w = (26 - i * 7) * s;
    ctx.beginPath();
    ctx.moveTo(x - w, y - 4 * s - i * 12 * s);
    ctx.lineTo(x + w, y - 4 * s - i * 12 * s);
    ctx.lineTo(x, y - 26 * s - i * 12 * s);
    ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2 * s, y - 50 * s, 4 * s, 3 * s);
};

const drawGround = (ctx: CanvasRenderingContext2D, game: Game, now: number) => {
  if (game.raid) {
    ctx.fillStyle = '#0d1426';
    ctx.fillRect(0, 0, ARENA.w, ARENA.h);
    const arenaR = game.raid.arenaR;
    ctx.fillStyle = '#123a5c';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, ARENA.r + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(207, 231, 245, 0.35)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + now * 0.05;
      const r = arenaR + 30 + ((i * 37) % 120);
      if (r < ARENA.r)
        ctx.fillRect(
          ARENA.x + Math.cos(a) * r,
          ARENA.y + Math.sin(a) * r,
          18,
          8,
        );
    }
    ctx.fillStyle = '#9fc7e0';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, arenaR + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe7f5';
    ctx.beginPath();
    ctx.arc(ARENA.x, ARENA.y, arenaR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    [120, 260, 400]
      .filter((r) => r < arenaR)
      .forEach((r) => {
        ctx.beginPath();
        ctx.arc(ARENA.x, ARENA.y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    return;
  }
  ctx.fillStyle = '#eef3f8';
  ctx.fillRect(0, 0, OVERWORLD.w, OVERWORLD.h);
  ctx.fillStyle = '#dbe5ef';
  SNOW_DOTS.forEach((d) => ctx.fillRect(d.x, d.y, 4, 2));
  ctx.fillStyle = '#c9c2b8';
  ctx.fillRect(0, 0, OVERWORLD.townX, OVERWORLD.h);
  ctx.fillStyle = '#b8b0a4';
  for (let y = 0; y < OVERWORLD.h; y += 24) {
    for (let x = (y / 24) % 2 ? 12 : 0; x < OVERWORLD.townX; x += 24) {
      ctx.fillRect(x, y, 22, 22);
    }
  }
  ctx.fillStyle = '#c9c2b8';
  ctx.fillRect(OVERWORLD.townX - 6, 0, 6, OVERWORLD.h);
  drawTree(ctx, 200, 600, 3.2);
  const lights = ['#ff4d6d', '#f2c94c', '#4fa3ff', '#7bc96f'];
  for (let i = 0; i < 18; i++) {
    const blink = Math.floor(now * 2 + i) % 4;
    ctx.fillStyle = lights[(i + blink) % 4];
    ctx.fillRect(
      200 - 60 + ((i * 37) % 120),
      600 - 30 - ((i * 23) % 110),
      5,
      5,
    );
  }
  ctx.fillStyle = '#7a4f2e';
  ctx.fillRect(60, 980, 120, 70);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(50, 960, 140, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('AUKSJON', 86, 976);
  ctx.fillStyle = 'rgba(30,40,60,0.5)';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('JULEBYEN', 120, 120);
  ctx.fillText('JULESKOGEN', 650, 60);
  TREES.forEach((t) => drawTree(ctx, t.x, t.y, t.s));
};

const drawTelegraph = (
  ctx: CanvasRenderingContext2D,
  t: Telegraph,
  now: number,
) => {
  if (now < t.start) return;
  const p = Math.max(0, Math.min(1, (now - t.start) / (t.end - t.start)));
  ctx.strokeStyle = 'rgba(255, 40, 40, 0.9)';
  ctx.fillStyle = 'rgba(255, 40, 40, 0.18)';
  ctx.lineWidth = 2;
  const fill = 'rgba(255, 40, 40, 0.38)';
  ctx.beginPath();
  if (t.shape === 'circle') {
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * p, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.shape === 'ring') {
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.arc(t.x, t.y, t.r2, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.arc(t.x, t.y, t.r - (t.r - t.r2) * p, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  } else if (t.shape === 'line') {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.ang);
    ctx.fillRect(0, -t.w / 2, t.r, t.w);
    ctx.strokeRect(0, -t.w / 2, t.r, t.w);
    ctx.fillStyle = fill;
    ctx.fillRect(0, -t.w / 2, t.r * p, t.w);
    ctx.restore();
  } else {
    ctx.moveTo(t.x, t.y);
    ctx.arc(t.x, t.y, t.r, t.ang - t.arc / 2, t.ang + t.arc / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.arc(t.x, t.y, t.r * p, t.ang - t.arc / 2, t.ang + t.arc / 2);
    ctx.closePath();
    ctx.fill();
  }
};

const drawBar = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  frac: number,
  color: string,
) => {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
};

const drawWeapon = (
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number; ang: number; cls: string; block: boolean },
  rarity: Rarity | null,
) => {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);
  const tint = rarity ? RARITY_COLORS[rarity] : '#cfd8dc';
  if (p.cls === 'damage') {
    ctx.fillStyle = '#5c3a1a';
    ctx.fillRect(14, -2, 6, 4);
    ctx.fillStyle = tint;
    ctx.fillRect(20, -2, 22, 4);
  } else if (p.cls === 'healer') {
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(12, -1.5, 30, 3);
    ctx.fillStyle = tint;
    ctx.fillRect(40, -5, 8, 8);
  } else {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(p.block ? 22 : 16, 0, p.block ? 16 : 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d1201b';
    ctx.fillRect(p.block ? 20 : 14, -3, 4, 6);
  }
  ctx.restore();
};

const drawPlayer = (
  ctx: CanvasRenderingContext2D,
  p: PlayerView,
  isMe: boolean,
) => {
  const sprite = abakuSprite(p.color, p.acc, p.gear, p.ang);
  const size = 16 * SPRITE;
  ctx.save();
  if (p.dead) ctx.globalAlpha = 0.35;
  else if (p.dodge) ctx.globalAlpha = 0.55;
  if (p.rage) {
    ctx.fillStyle = 'rgba(255, 60, 30, 0.3)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
  if (!p.dead) drawWeapon(ctx, p, p.gear.weapon);
  ctx.restore();
  ctx.fillStyle = isMe ? '#fff7a8' : '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  const label = `${p.name} (${p.lvl})`;
  ctx.strokeText(label, p.x, p.y - size / 2 - 10);
  ctx.fillText(label, p.x, p.y - size / 2 - 10);
  drawBar(ctx, p.x, p.y - size / 2 - 6, 40, p.hp / p.maxHp, '#4caf50');
};

const drawEnemy = (
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  game: Game,
  now: number,
) => {
  if (e.kind === 'boss') {
    const boss = game.raid!.boss;
    const size = 16 * 6.5;
    ctx.save();
    if (boss.invuln) {
      ctx.fillStyle = 'rgba(120, 200, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 70 + Math.sin(now * 6) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (now < boss.staggeredUntil) {
      ctx.fillStyle = '#f2c94c';
      for (let i = 0; i < 3; i++) {
        const a = now * 4 + (i * Math.PI * 2) / 3;
        ctx.fillRect(
          e.x + Math.cos(a) * 30 - 4,
          e.y - 62 + Math.sin(a) * 8,
          8,
          8,
        );
      }
    }
    if (boss.enraged) {
      ctx.fillStyle = 'rgba(255, 30, 30, 0.25)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 64, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(
      abakuSprite('#3a0f4f', 'none', {}, e.ang, true),
      e.x - size / 2,
      e.y - size / 2,
      size,
      size,
    );
    ctx.restore();
    return;
  }
  const art = MOB_ROWS[e.kind as MobKind];
  const sprite = paint(`mob:${e.kind}`, art.rows, art.palette);
  const size = 16 * 2.4;
  ctx.save();
  if (now < e.stunnedUntil) ctx.globalAlpha = 0.6;
  ctx.drawImage(sprite, e.x - size / 2, e.y - size / 2, size, size);
  ctx.restore();
  const spec = MOB_TYPES[e.kind as MobKind];
  ctx.fillStyle = '#ffdddd';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  const label = `${spec.name} (${e.lvl})`;
  ctx.strokeText(label, e.x, e.y - size / 2 - 9);
  ctx.fillText(label, e.x, e.y - size / 2 - 9);
  drawBar(ctx, e.x, e.y - size / 2 - 5, 36, e.hp / e.maxHp, '#e53935');
};

const drawBag = (ctx: CanvasRenderingContext2D, bag: Bag, now: number) => {
  if (bag.item) {
    ctx.fillStyle = RARITY_COLORS[bag.item.rarity];
    ctx.globalAlpha = 0.35 + Math.sin(now * 4) * 0.15;
    ctx.beginPath();
    ctx.arc(bag.x, bag.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#8d5524';
  ctx.beginPath();
  ctx.arc(bag.x, bag.y + 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bag.x - 4, bag.y - 14, 8, 6);
  ctx.fillStyle = '#d1201b';
  ctx.fillRect(bag.x - 6, bag.y - 9, 12, 3);
  if (bag.gold) {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(bag.x + 8, bag.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
};

const FX_COLORS: Record<string, string> = {
  dmg: '#ffffff',
  crit: '#ffd54f',
  hurt: '#ff5252',
  heal: '#69f0ae',
  gold: '#f2c94c',
};

const drawFx = (ctx: CanvasRenderingContext2D, f: Fx, now: number) => {
  const age = now - f.at;
  const fade = Math.max(0, 1 - age / 1.2);
  ctx.save();
  ctx.globalAlpha = fade;
  if (f.kind === 'swing') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const arc = f.arc ?? 1;
    ctx.arc(f.x, f.y, f.r ?? 60, (f.a ?? 0) - arc / 2, (f.a ?? 0) + arc / 2);
    ctx.stroke();
  } else if (f.kind === 'healzone' || f.kind === 'buff' || f.kind === 'taunt') {
    ctx.strokeStyle =
      f.kind === 'healzone'
        ? '#69f0ae'
        : f.kind === 'buff'
          ? '#ff7043'
          : '#f2c94c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.x, f.y, (f.r ?? 40) * (0.6 + age * 0.6), 0, Math.PI * 2);
    ctx.stroke();
  } else if (f.kind === 'loot') {
    ctx.fillStyle = RARITY_COLORS[(f.color as Rarity) ?? 'common'];
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', f.x, f.y - age * 40);
  } else {
    const text =
      f.kind === 'miss'
        ? 'Unnvikt'
        : f.kind === 'gold'
          ? `+${f.v} g`
          : `${f.kind === 'heal' ? '+' : ''}${f.v}`;
    ctx.fillStyle = FX_COLORS[f.kind] ?? '#cfd8dc';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 3;
    ctx.font = `bold ${f.kind === 'crit' ? 20 : 14}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeText(text, f.x, f.y - age * 40);
    ctx.fillText(text, f.x, f.y - age * 40);
  }
  ctx.restore();
};

export const draw = (canvas: HTMLCanvasElement, game: Game, now: number) => {
  const ctx = canvas.getContext('2d')!;
  const viewW = canvas.width < 700 ? 600 : VIEW_W;
  const scale = canvas.width / viewW;
  const viewH = canvas.height / scale;
  const worldW = game.raid ? ARENA.w : OVERWORLD.w;
  const worldH = game.raid ? ARENA.h : OVERWORLD.h;
  const cx = Math.max(viewW / 2, Math.min(worldW - viewW / 2, game.x));
  const cy = Math.max(viewH / 2, Math.min(worldH - viewH / 2, game.y));
  const view: View = { ctx, scale, cx, cy };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d1426';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(
    scale,
    0,
    0,
    scale,
    -(cx - viewW / 2) * scale,
    -(cy - viewH / 2) * scale,
  );

  drawGround(ctx, game, now);
  if (!game.raid) game.bags.forEach((bag) => drawBag(ctx, bag, now));
  game.tele.forEach((t) => drawTelegraph(ctx, t, now));

  const mechanic = game.raid?.boss.mechanic;
  if (mechanic) {
    mechanic.pads.forEach((pad) => {
      const occupied = game.raidPlayers.some(
        (p) => !p.dead && Math.hypot(p.x - pad.x, p.y - pad.y) < 45,
      );
      ctx.fillStyle = occupied
        ? 'rgba(105, 240, 174, 0.55)'
        : 'rgba(79, 163, 255, 0.45)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  const self: PlayerView = {
    id: game.uid,
    name: game.name,
    cls: game.c.cls,
    color: game.c.color,
    acc: game.c.accessory,
    lvl: game.c.level,
    x: game.x,
    y: game.y,
    ang: game.ang,
    hp: game.hp,
    maxHp: game.maxHp,
    dead: game.dead,
    dodge: now < game.iframesUntil,
    block: game.block,
    rage: now < game.rageUntil,
    gear: Object.fromEntries(
      Object.entries(game.c.equipment).map(([slot, item]) => [
        slot,
        item?.rarity ?? null,
      ]),
    ) as PlayerView['gear'],
  };

  const players = [...game.remotes.values()].filter(
    (r) => r.zone === game.zone,
  );
  const enemies = game.enemies;
  const drawables = [
    ...enemies.map((e) => ({
      y: e.y,
      paint: () => drawEnemy(ctx, e, game, now),
    })),
    ...players.map((p) => ({ y: p.y, paint: () => drawPlayer(ctx, p, false) })),
    { y: game.y, paint: () => drawPlayer(ctx, self, true) },
  ].sort((a, b) => a.y - b.y);
  drawables.forEach((d) => d.paint());

  ctx.fillStyle = '#bfe8fa';
  game.proj.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  game.fx.forEach((f) => drawFx(ctx, f, now));

  const danger = game.tele.some(
    (t) => now >= t.start && insideTelegraph(t, game.x, game.y),
  );
  if (danger && !game.dead) {
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(game.x, game.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  return view;
};

export const screenToWorld = (
  view: View | null,
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
) => {
  if (!view) return null;
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  const viewW = canvas.width / view.scale;
  const viewH = canvas.height / view.scale;
  return {
    x: view.cx - viewW / 2 + px / view.scale,
    y: view.cy - viewH / 2 + py / view.scale,
  };
};

export type { View };
