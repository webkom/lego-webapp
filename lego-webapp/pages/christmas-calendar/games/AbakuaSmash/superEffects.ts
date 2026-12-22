import { drawFighter } from '../Bodegaen/pit';
import {
  BOOK_STACK_PIXELS,
  CAMERA_PIXELS,
  FLOPPY_PIXELS,
  PIZZA_PIXELS,
  SHOTGUN_PIXELS,
  TERMINAL_PIXELS,
} from '../Bodegaen/sprites';
import {
  COCOA_MUG_PIXELS,
  GAVEL_PIXELS,
  GRID,
  RED_PEN_BLADE_PIXELS,
  SHOT_GLASS_PIXELS,
  drawOrbMark,
  drawPixelArc,
  drawPixelDisc,
  drawPixelProp,
  easeOutCubic,
  snap,
} from './pixels';
import { FIGHTER_H } from './stage';
import type { FighterId, PlayerRuntime, SmashWorld } from './types';
import type { Pixels } from '../Bodegaen/sprites';

type Ctx = CanvasRenderingContext2D;

type Shot = {
  x: number;
  y: number;
  floor: number;
  dir: 1 | -1;
  u: number;
  world: SmashWorld;
  p: PlayerRuntime;
};

const LEAD = 6;
const FADE_FROM = 22;
const FADE_FRAMES = 14;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

// Frames since the super landed, negative while it is being cast
export const superFrame = (p: PlayerRuntime) =>
  p.stocks > 0 && p.state === 'attack' && p.move?.id === 'super'
    ? p.stateFrame - p.move.startup
    : null;

const giant = (
  ctx: Ctx,
  pixels: Pixels,
  px: number,
  x: number,
  y: number,
  rot: number,
  dir: number,
  ox = 0,
  oy = 0,
) => {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir, 1);
  ctx.rotate(rot);
  drawPixelProp(ctx, pixels, px, ox, oy);
  ctx.restore();
};

const block = (ctx: Ctx, x: number, y: number, w: number, h = w) =>
  ctx.fillRect(snap(x - w / 2), snap(y - h / 2), snap(w), snap(h));

const ray = (
  ctx: Ctx,
  x: number,
  y: number,
  angle: number,
  from: number,
  to: number,
  size: number,
) => {
  for (let d = from; size >= GRID && d < to; d += size) {
    const w = Math.max(GRID, size * (1 - (d - from) / (to - from)));
    block(ctx, x + Math.cos(angle) * d, y + Math.sin(angle) * d, w);
  }
};

const stroke = (
  ctx: Ctx,
  [x0, y0]: number[],
  [x1, y1]: number[],
  k: number,
  size: number,
) => {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
  for (const [grow, color] of [
    [1.5, '#5c0b0a'],
    [1, '#ff2a1f'],
    [0.4, '#ffd9d2'],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i <= steps * k; i++) {
      const t = i / steps;
      const w = size * grow * Math.sin(Math.PI * (0.08 + t * 0.86));
      if (w >= 2) {
        block(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.max(GRID, w));
      }
    }
  }
};

const PEN_STROKES = [
  { from: [-90, -230], to: [360, 120], start: -12 },
  { from: [350, -220], to: [-70, 130], start: -6 },
  { from: [-120, 30], to: [420, 10], start: 1 },
];

const drawPenStrokes = (ctx: Ctx, { x, y, dir, u }: Shot) => {
  const at = ([px, py]: number[]) => [x + px * dir, y + py];
  const thin = 1 - easeOutCubic((u - 14) / 18);
  for (const s of PEN_STROKES) {
    const k = easeOutCubic((u - s.start) / 6);
    if (k <= 0) continue;
    stroke(ctx, at(s.from), at(s.to), k, 34 * thin);
  }
  for (let i = 0; i < 16; i++) {
    const t = u - noise(i) * 8;
    if (t < 0) continue;
    ctx.fillStyle = i % 3 ? '#ff2a1f' : '#8f1210';
    block(
      ctx,
      x + dir * (noise(i + 9) * 420 - 60),
      y - 90 + noise(i + 20) * 120 + t * t * 0.35,
      6 + noise(i + 4) * 10,
    );
  }
  if (u >= 12) return;
  const active = PEN_STROKES.findLast((s) => u >= s.start) ?? null;
  if (!active) {
    const grow = 6 + easeOutCubic((u + 36) / 16) * 9;
    giant(ctx, RED_PEN_BLADE_PIXELS, grow, x, y - 50, -1.2, dir);
    return;
  }
  const k = easeOutCubic((u - active.start) / 6);
  const [hx, hy] = at([
    active.from[0] + (active.to[0] - active.from[0]) * k,
    active.from[1] + (active.to[1] - active.from[1]) * k,
  ]);
  giant(ctx, RED_PEN_BLADE_PIXELS, 17, hx, hy, 2.2, dir, -11.8, 0);
};

const drawGavel = (ctx: Ctx, { x, y, floor, dir, u }: Shot) => {
  const grow = easeOutCubic((u + 38) / 14);
  if (grow <= 0) return;
  const swing = clamp01((u + 6) / 6) ** 2;
  const lift = easeOutCubic((u + 24) / 14);
  const bounce = u > 0 ? Math.sin(clamp01(u / 8) * Math.PI) * 0.16 : 0;
  const rot = -0.9 - lift * 1.1 + swing * 2.02 - bounce;
  const hitX = x + dir * 130;

  if (u >= -2) {
    ctx.fillStyle = '#5a3a22';
    block(ctx, hitX, floor - 10, 190, 20);
    ctx.fillStyle = '#8a5a32';
    block(ctx, hitX, floor - 18, 190, 8);
  }
  if (u >= 0) {
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 8; i++) {
        const k = clamp01((u + 4 - i * 1.6) / 13);
        const h = Math.sin(k * Math.PI) * (190 - i * 16);
        if (h < GRID) continue;
        const cx = x + side * i * 38;
        ctx.fillStyle = '#6b4a2b';
        block(ctx, cx, floor - h / 2, 32, h);
        ctx.fillStyle = '#ffcf3a';
        block(ctx, cx, floor - h / 2, 16, h);
        ctx.fillStyle = '#fff6df';
        block(ctx, cx, floor - h, 24, 12);
      }
    }
    ctx.fillStyle = '#ffd873';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + i * 0.105);
      ray(ctx, hitX, floor, a, 60 + u * 14, 190 + u * 16, 16 - u * 0.4);
    }
  }
  giant(ctx, GAVEL_PIXELS, 10 + grow * 18, x - dir * 40, y - 10, rot, dir);
};

const PEPPERONI = [
  [0.45, 0.2],
  [0.55, 1.5],
  [0.62, 2.7],
  [0.4, 3.6],
  [0.66, 4.4],
  [0.5, 5.5],
];

const drawPizza = (
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  spin: number,
  eaten: number,
) => {
  const n = Math.round(radius / 8);
  for (let gy = -n; gy <= n; gy++) {
    for (let gx = -n; gx <= n; gx++) {
      const d = Math.hypot(gx, gy) / n;
      if (d > 1.03) continue;
      const a = (Math.atan2(gy, gx) + Math.PI * 2.5) % (Math.PI * 2);
      if (a < eaten * Math.PI * 2) continue;
      const topping = PEPPERONI.some(
        ([r, pa]) =>
          Math.hypot(
            gx / n - Math.cos(pa + spin) * r,
            gy / n - Math.sin(pa + spin) * r,
          ) < 0.16,
      );
      ctx.fillStyle =
        d > 0.86
          ? '#b5772f'
          : topping
            ? '#c81917'
            : (gx * 7 + gy * 3) % 11 === 0
              ? '#ffe58a'
              : '#ffcf3a';
      ctx.fillRect(snap(cx + gx * 8 - 4), snap(cy + gy * 8 - 4), 8, 8);
    }
  }
};

const drawPizzaBreak = (ctx: Ctx, { x, y, u }: Shot) => {
  const v = u + LEAD;
  if (v < 0) {
    const grow = easeOutCubic((u + 42) / 10);
    const eaten = clamp01((u + 26) / 19);
    const bite = Math.floor(eaten * 6) / 6;
    const cy = y - 135 + easeOutCubic(eaten) * 40;
    if (grow > 0) {
      drawPizza(ctx, x, cy, 92 * grow * (1 - eaten * 0.25), u * 0.05, bite);
    }
    ctx.fillStyle = '#ffcf3a';
    for (let i = 0; i < 12; i++) {
      const t = (u + 60 + i * 5) % 18;
      block(
        ctx,
        x + (noise(i) - 0.5) * (40 + t * 8),
        y - 40 + t * t * 0.3,
        i % 3 ? 4 : 8,
      );
    }
    return;
  }
  const reach = easeOutCubic(v / 20);
  for (let i = 0; i < 3; i++) {
    const r = reach * 270 - i * 40;
    if (r > 10) {
      const color = ['#ffcf3a', '#ffffff', '#17c964'][i];
      drawPixelArc(ctx, x, y, r, 0, Math.PI * 2, 16 - i * 4, color);
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const d = reach * 250 + 20;
    giant(
      ctx,
      PIZZA_PIXELS,
      15,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * 0.8,
      a + v * 0.3,
      1,
      -1.5,
      -1.5,
    );
  }
  ctx.fillStyle = '#17c964';
  for (let i = 0; i < 7; i++) {
    const t = v - i * 2;
    if (t < 0) continue;
    const px = x + (noise(i + 3) - 0.5) * 110;
    const py = y + 20 - t * 5;
    block(ctx, px, py, 24, 8);
    block(ctx, px, py, 8, 24);
  }
};

const drawFlame = (
  ctx: Ctx,
  cx: number,
  floor: number,
  w: number,
  h: number,
  seed: number,
) => {
  for (const [part, color] of [
    [1, '#c81917'],
    [0.76, '#ff7a1a'],
    [0.5, '#ffcf3a'],
    [0.24, '#fff6df'],
  ] as const) {
    ctx.fillStyle = color;
    const top = h * (0.4 + part * 0.6);
    for (let d = 0; d < top; d += 12) {
      const t = d / top;
      const wide = w * part * (1 - t * t) * (0.85 + noise(seed + d) * 0.4);
      const sway = Math.sin(d * 0.05 + seed) * 10 * t;
      if (wide > 3) block(ctx, cx + sway, floor - d - 6, wide, 12);
    }
  }
};

const drawFire = (ctx: Ctx, { x, y, floor, u, world }: Shot) => {
  const v = u + LEAD;
  const flicker = Math.floor(world.frame / 2);
  if (v < 0) {
    const k = clamp01((u + 40) / 34);
    for (const i of [-2, 2, -1, 1]) {
      drawFlame(ctx, x + i * 24, floor, 28, 30 + k * 80, flicker + i);
    }
    return;
  }
  for (let i = 6; i >= 0; i--) {
    const k = clamp01((v - i * 2) / 24);
    const h = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (330 - i * 30);
    if (h < 12) continue;
    for (const side of i === 0 ? [1] : [-1, 1]) {
      drawFlame(ctx, x + side * i * 40, floor, 74, h, flicker + i * side);
    }
  }
  for (let i = 0; i < 30; i++) {
    const a = noise(i) * Math.PI * 2;
    const d = easeOutCubic(v / 26) * (140 + noise(i + 40) * 220);
    ctx.fillStyle =
      i % 3 === 0 ? '#17c964' : i % 3 === 1 ? '#ffcf3a' : '#ff7a1a';
    block(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d - v * 2, 8, 8);
  }
};

const drawRewind = (ctx: Ctx, { x, y, dir, u, p }: Shot) => {
  const v = u + LEAD;
  const grow = easeOutCubic((u + 42) / 12);
  if (grow <= 0) return;
  const r = 150 * grow + Math.max(0, v) * 2;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.45;
  drawPixelDisc(ctx, x, y, r, '#0b2b1a');
  ctx.globalAlpha = alpha;
  drawPixelArc(ctx, x, y, r, 0, Math.PI * 2, 12, '#17c964');
  ctx.fillStyle = '#d8ffe6';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const big = i % 3 === 0;
    ray(ctx, x, y, a, r - (big ? 34 : 24), r - 10, big ? 12 : 8);
  }
  const wound = (u + 46) ** 2 * 0.011;
  ctx.fillStyle = '#ffffff';
  ray(ctx, x, y, -wound, 10, r * 0.82, 14);
  ctx.fillStyle = '#ffcf3a';
  ray(ctx, x, y, -wound / 6 - 1, 10, r * 0.55, 16);

  if (v >= 0) {
    for (let i = 0; i < 4; i++) {
      const ring = 340 - ((v * 13 + i * 85) % 340);
      drawPixelArc(
        ctx,
        x,
        y,
        ring,
        0,
        Math.PI * 2,
        8,
        i % 2 ? '#ffffff' : '#17c964',
      );
    }
    for (let i = 1; i <= 4; i++) {
      ctx.save();
      ctx.globalAlpha = alpha * (0.7 - i * 0.13);
      ctx.translate(
        Math.round(x - dir * i * Math.max(0, 62 - v * 2)),
        Math.round(p.y),
      );
      drawFighter(ctx, p.def.org, 3.5, dir, { flash: '#17c964' });
      ctx.restore();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - v * 0.12;
      const d = Math.max(76, 300 - easeOutCubic(v / 30) * 270);
      const fx = x + Math.cos(a) * d;
      const fy = y + Math.sin(a) * d;
      giant(ctx, FLOPPY_PIXELS, 10, fx, fy, -v * 0.2, 1, -2, -2);
    }
  }
  ctx.fillStyle = '#ffffff';
  for (const step of [0, 1]) {
    for (let i = -4; i <= 4; i++) {
      const cx = x - 26 + step * 44 + Math.abs(i) * 8 - 8;
      if ((Math.floor(u / 4) + step) % 3)
        block(ctx, cx, y - r - 46 + i * 8, 12, 8);
    }
  }
};

const drawFlash = (ctx: Ctx, { x, y, dir, u, world, p }: Shot) => {
  const grow = easeOutCubic((u + 42) / 12);
  if (grow <= 0) return;
  const px = 12 + grow * 24;
  const cx = x;
  const cy = y - 150 + (u > 0 ? Math.sin(u) * 3 : 0);
  if (u < 14) {
    giant(ctx, CAMERA_PIXELS, px, cx, cy, 0, dir, -2, -1.5);
  }
  const lensX = cx + dir * px * 1.15;
  const lensY = cy - px * 0.02;
  const charge = clamp01((u + 26) / 24);
  if (u < 0) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      ray(
        ctx,
        lensX,
        lensY,
        (i * Math.PI) / 4 + u * 0.05,
        4,
        20 + charge * 110,
        6 + charge * 12,
      );
    }
    drawPixelDisc(ctx, lensX, lensY, 8 + charge * 34, '#ffffff');
    return;
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.1;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#ffe58a';
    ray(ctx, lensX, lensY, a, 30 + u * 22, 330 + (i % 3) * 90 + u * 12, 30 - u);
  }
  drawPixelDisc(ctx, lensX, lensY, Math.max(4, 90 - u * 4), '#ffffff');
  for (const other of world.players) {
    if (other === p || other.state !== 'stunned') continue;
    const pop = 1 + Math.max(0, 6 - u) * 0.12;
    const w = snap(92 * pop);
    const h = snap(96 * pop);
    const ox = snap(other.x);
    const oy = snap(other.y - FIGHTER_H * 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox - w / 2 - 8, oy - h / 2 - 8, w + 16, 8);
    ctx.fillRect(ox - w / 2 - 8, oy + h / 2, w + 16, 28);
    ctx.fillRect(ox - w / 2 - 8, oy - h / 2, 8, h);
    ctx.fillRect(ox + w / 2, oy - h / 2, 8, h);
  }
};

const drawBook = (ctx: Ctx, { x, y, floor, dir, u }: Shot) => {
  const grow = easeOutCubic((u + 42) / 14);
  if (grow <= 0) return;
  const open = easeOutCubic((u + 28) / 16);
  const cy = y - 110;
  const w = 24 + open * 130;
  const h = 124 * grow;
  for (const side of [-1, 1]) {
    for (let d = 0; d < w; d += 8) {
      const bend = Math.sin((d / w) * Math.PI) * -18 * open;
      ctx.fillStyle = '#542899';
      block(ctx, x + side * d, cy + bend + 6, 12, h + 20);
      ctx.fillStyle = d < 10 ? '#d9cfc0' : '#f7f1e4';
      if (d < w - 10) block(ctx, x + side * d, cy + bend, 12, h);
    }
    ctx.fillStyle = '#8d7bb0';
    for (let row = 0; row < 7 && open > 0.6; row++) {
      const len = w * (0.55 + noise(row + side) * 0.25);
      block(ctx, x + side * (w * 0.5), cy - h * 0.36 + row * 15 - 14, len, 4);
    }
  }
  if (u > -26 && u < 6) {
    const flip = ((u + 30) % 6) / 6;
    const turn = Math.cos(flip * Math.PI) * w * 0.85;
    ctx.fillStyle = '#ffffff';
    for (let d = 0; d < Math.abs(turn); d += 8) {
      block(ctx, x + Math.sign(turn) * d, cy - 20 - flip * 16, 12, h);
    }
  }
  for (let i = 0; i < 34; i++) {
    const t = u + 8 - noise(i) * 10;
    if (t < 0) continue;
    const a = (noise(i + 7) - 0.5) * 2.1;
    const d = easeOutCubic(t / 30) * (180 + noise(i + 30) * 320);
    const px = x + dir * Math.cos(a) * d;
    const py = cy + Math.sin(a) * d + Math.sin(t * 0.5 + i) * 10;
    ctx.fillStyle = i % 4 ? '#f7f1e4' : '#c9a6ff';
    block(ctx, px, py, 24, Math.abs(Math.sin(t * 0.4 + i)) * 24 + 4);
  }
  if (u < -LEAD) return;
  for (let i = 0; i < 6; i++) {
    const k = clamp01((u + LEAD - i * 2) / 9) ** 2;
    if (k <= 0) continue;
    const bx = x + dir * (90 + i * 62);
    const top = floor - 24;
    const by = top - (1 - k) * 420;
    giant(ctx, BOOK_STACK_PIXELS, 15, bx, by, (1 - k) * 2, dir, -2, 0);
    if (k === 1 && u - i * 2 < 12) {
      ctx.fillStyle = '#ffffff';
      const puff = (u + LEAD - i * 2 - 9) * 5;
      for (const side of [-1, 1]) {
        block(ctx, bx + side * (30 + puff), floor - 8, 16, 16);
      }
    }
  }
};

const drawCheers = (ctx: Ctx, { x, y, floor, u }: Shot) => {
  const show = easeOutCubic((u + 42) / 12);
  if (show <= 0) return;
  const clash = clamp01((u + 12) / 12) ** 3;
  const back = u > 0 ? easeOutCubic(u / 16) * 46 : 0;
  const cy = y - 150;
  for (const side of [-1, 1]) {
    const gx = x + side * (230 - clash * 192 + back);
    const wobble = u < -12 ? Math.sin(u * 0.5) * 0.08 : 0;
    const rot = 0.25 - clash * 0.6 + back * 0.012 + wobble;
    giant(ctx, SHOT_GLASS_PIXELS, 30 * show, gx, cy, rot, -side, -1.3, 0);
  }
  if (u < 0) return;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ray(ctx, x, cy, a, 20 + u * 12, 130 + u * 14, Math.max(4, 20 - u));
  }
  for (let i = 0; i < 46; i++) {
    const a = -Math.PI * noise(i);
    const speed = 5 + noise(i + 50) * 11;
    const px = x + Math.cos(a) * speed * u * 1.5;
    const py = cy + Math.sin(a) * speed * u + u * u * 0.55;
    const size = 8 + noise(i + 80) * 16;
    if (py > floor) {
      drawFlame(ctx, px, floor, 26, 40 + noise(i) * 40, i + Math.floor(u / 2));
      continue;
    }
    ctx.fillStyle = i % 4 ? '#f67a0b' : '#ffcf3a';
    block(ctx, px, py, size);
  }
};

const drawBlast = (ctx: Ctx, { x, y, floor, dir, u }: Shot) => {
  const grow = easeOutCubic((u + 42) / 12);
  if (grow <= 0) return;
  const pump = u > -24 && u < -12 ? Math.sin(((u + 24) / 12) * Math.PI) : 0;
  const kick = u >= 0 ? 1 - easeOutCubic(u / 20) : 0;
  const px = 9 + grow * 12;
  const gunX = x + dir * (10 - pump * 14 - kick * 56);
  const gunY = y + 12;
  const muzzleX = gunX + dir * px * 9;
  const muzzleY = gunY - (kick ? kick * px * 3 : 0);

  if (u >= 0) {
    const life = 1 - clamp01(u / 16);
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.13 + (noise(i + Math.floor(u / 2)) - 0.5) * 0.06;
      const angle = dir > 0 ? a : Math.PI - a;
      const len = (460 - Math.abs(i - 4) * 48) * (0.6 + life * 0.4);
      for (const [part, color] of [
        [1, '#ff7a1a'],
        [0.7, '#ffcf3a'],
        [0.4, '#ffffff'],
      ] as const) {
        ctx.fillStyle = color;
        if (life > 0)
          ray(
            ctx,
            muzzleX,
            muzzleY,
            angle,
            0,
            len * part,
            52 * life * part + 4,
          );
      }
    }
    for (let i = 0; i < 14; i++) {
      const d = 40 + noise(i) * 300 * easeOutCubic(u / 24);
      const grey =
        i % 2 ? 'rgba(210, 214, 220, 0.5)' : 'rgba(120, 126, 136, 0.5)';
      drawPixelDisc(
        ctx,
        muzzleX + dir * d,
        muzzleY + (noise(i + 5) - 0.5) * d * 0.7 - u * 1.5,
        14 + u * 1.3,
        grey,
      );
    }
    for (let i = 0; i < 5; i++) {
      const sx = x - dir * (u * (4 + i * 2.4));
      const sy = Math.min(floor - 8, y - 20 - u * (12 + i) + u * u * 0.8);
      ctx.save();
      ctx.translate(snap(sx), snap(sy));
      ctx.rotate(u * 0.35 + i);
      ctx.fillStyle = '#c81917';
      ctx.fillRect(-16, -8, 24, 16);
      ctx.fillStyle = '#ffcf3a';
      ctx.fillRect(8, -8, 8, 16);
      ctx.restore();
    }
  }
  giant(ctx, SHOTGUN_PIXELS, px, gunX, gunY, -kick * 0.45, dir, 0, -0.5);
};

const drawCocoa = (ctx: Ctx, { x, y, floor, u, world }: Shot) => {
  const v = u + LEAD;
  const grow = easeOutCubic((u + 42) / 14);
  if (grow <= 0) return;
  const boil = clamp01((u + 30) / 24);
  const tip = easeOutCubic(v / 10);
  const shake = v < 0 ? Math.sin(world.frame * 1.7) * boil * 5 : 0;
  const px = 34 * grow;
  const cy = y - 165;

  if (v >= 0) {
    const reach = easeOutCubic(v / 24) * 330;
    const pour = clamp01(1 - (v - 14) / 12);
    if (pour > 0) {
      ctx.fillStyle = '#5a3a22';
      block(ctx, x, (cy + floor) / 2, 90 * pour, floor - cy);
      ctx.fillStyle = '#8a5a32';
      block(ctx, x - 12, (cy + floor) / 2, 28 * pour, floor - cy);
    }
    const sink = 1 - clamp01((v - 20) / 20);
    for (const side of [-1, 1]) {
      for (let d = 0; d < reach; d += 12) {
        const crest = Math.exp(-(((reach - d - 34) / 52) ** 2)) * 130;
        const h = (34 + crest + Math.sin(d * 0.06 - v * 0.5) * 8) * sink;
        if (h < 8) continue;
        const wx = x + side * d;
        ctx.fillStyle = '#5a3a22';
        block(ctx, wx, floor - h / 2, 12, h);
        ctx.fillStyle = '#8a5a32';
        block(ctx, wx, floor - h + 10, 12, 20);
        ctx.fillStyle = '#f7e6cf';
        block(ctx, wx, floor - h, 12, 8 + (crest > 60 ? 8 : 0));
        if (d % 72 === 36) {
          ctx.fillStyle = '#ffffff';
          block(ctx, wx, floor - h - 12, 24, 20);
        }
      }
    }
  } else {
    ctx.fillStyle = '#8a5a32';
    for (let i = 0; i < 12; i++) {
      const t = (world.frame + i * 7) % 20;
      const size = 6 + noise(i) * 12 * boil;
      block(ctx, x + (noise(i + 2) - 0.5) * 110, cy - 60 - t * 3 * boil, size);
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = (world.frame * 1.5 + i * 11) % 60;
    const spread = v > 0 ? 420 : 100;
    drawPixelDisc(
      ctx,
      x + (noise(i + 11) - 0.5) * spread,
      (v > 0 ? floor - 90 : cy - 70) - t * 1.8,
      10 + t * 0.3,
      `rgba(255, 244, 230, ${(0.34 * (1 - t / 60)).toFixed(2)})`,
    );
  }
  giant(ctx, COCOA_MUG_PIXELS, px, x + shake, cy, tip * Math.PI, 1, -1.7, 0);
};

const drawTransfer = (ctx: Ctx, { x, y, floor, u, world }: Shot) => {
  const v = u + LEAD;
  const drop = clamp01((u + 40) / 12) ** 2;
  if (drop <= 0) return;
  const px = 32;
  const cy = y - 205 - (1 - drop) * 420;
  giant(ctx, TERMINAL_PIXELS, px, x, cy, 0, 1, -1.5, 0);

  const paper = clamp01((u + 26) / 30) * 200;
  for (let d = 0; d < paper; d += 8) {
    const sway = Math.sin(d * 0.05 + world.frame * 0.15) * (d / 200) * 26;
    ctx.fillStyle = '#ffffff';
    block(ctx, x + sway, cy - d, 64, 8);
    ctx.fillStyle = '#9aa3ad';
    if (d % 24 === 8) block(ctx, x + sway - 8, cy - d, 32, 4);
  }
  if (drop === 1 && u < -LEAD) {
    const key = Math.floor((u + 28) / 4);
    ctx.fillStyle = '#ffcf3a';
    ctx.fillRect(
      snap(x + (-1.1 + (key % 3) * 0.8) * px),
      snap(cy + (key % 2 ? 3.1 : 2.2) * px),
      20,
      20,
    );
    return;
  }
  if (v < 0) return;
  const out = easeOutCubic(v / 12);
  const home = clamp01((v - 14) / 22) ** 2;
  for (let i = 0; i < 44; i++) {
    const a = noise(i) * Math.PI * 2 + home * 3;
    const d = (90 + noise(i + 60) * 240) * out * (1 - home);
    const cx = x + Math.cos(a) * d;
    const coinY = Math.min(floor - 8, y + Math.sin(a) * d);
    const face = Math.abs(Math.sin(v * 0.35 + i));
    const r = 14 + noise(i + 33) * 8;
    const w = r * 2 * face;
    ctx.fillStyle = '#8a6418';
    block(ctx, cx, coinY, w + 8, r * 1.3);
    block(ctx, cx, coinY, w * 0.6 + 8, r * 2 + 8);
    ctx.fillStyle = '#ffcf3a';
    block(ctx, cx, coinY, w, r * 1.1);
    block(ctx, cx, coinY, w * 0.6, r * 2);
    ctx.fillStyle = '#fff6df';
    block(ctx, cx - w * 0.2, coinY - 4, w * 0.2, r * 0.8);
  }
  for (let i = 0; i < 3; i++) {
    const r = 330 - ((v * 12 + i * 110) % 330);
    if (v > 12) drawPixelArc(ctx, x, y, r, 0, Math.PI * 2, 8, '#17c964');
  }
};

const EFFECTS: Record<FighterId, (ctx: Ctx, shot: Shot) => void> = {
  webkom: drawFire,
  readme: drawPenStrokes,
  bedkom: drawPizzaBreak,
  backup: drawRewind,
  pr: drawFlash,
  fagkom: drawBook,
  labamba: drawCheers,
  arrkom: drawBlast,
  koskom: drawCocoa,
  bankkom: drawTransfer,
  hs: drawGavel,
};

const drawHolderGlow = (ctx: Ctx, p: PlayerRuntime, frame: number) => {
  const y = p.y - FIGHTER_H * 0.5;
  const pulse = Math.sin(frame * 0.18) * 6;
  drawPixelDisc(ctx, p.x, y, 58 + pulse, 'rgba(234, 176, 58, 0.16)');
  drawPixelDisc(ctx, p.x, y, 44 + pulse, 'rgba(234, 176, 58, 0.26)');
  for (let i = 0; i < 12; i++) {
    const age = (frame * 2 + i * 13) % 96;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 ? '#ffd873' : '#eab03a';
    ctx.fillRect(
      snap(p.x - 38 + ((i * 17) % 76)),
      snap(p.y - age),
      age > 60 ? GRID : 8,
      age > 60 ? GRID : 12,
    );
  }
};

export const drawSuperBackdrop = (ctx: Ctx, world: SmashWorld) => {
  for (const p of world.players) {
    if (p.stocks <= 0) continue;
    const u = superFrame(p);
    if (u === null) {
      if (p.hasSuper) drawHolderGlow(ctx, p, world.frame);
      continue;
    }
    const y = p.y - FIGHTER_H * 0.5;
    const dim =
      u < 0 ? clamp01(p.stateFrame / 8) * 0.78 : 0.78 * (1 - clamp01(u / 26));
    if (dim <= 0) continue;
    ctx.fillStyle = `rgba(8, 6, 14, ${dim.toFixed(2)})`;
    ctx.fillRect(-1600, -1200, 4600, 3200);

    ctx.save();
    const lines = u < 0 ? 26 : 38;
    const tick = Math.floor(p.stateFrame / 2);
    ctx.globalAlpha = u < 0 ? 0.55 : 0.8 * (1 - clamp01(u / 20));
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + noise(i + tick) * 0.12;
      const inner = u < 0 ? 210 + noise(i * 3 + tick) * 160 : 150 + u * 22;
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : i % 2 ? p.def.color : '#eab03a';
      ray(ctx, p.x, y, a + Math.PI, inner, inner + 520, u < 0 ? 10 : 18);
    }
    ctx.restore();

    if (u < 0) {
      const k = easeOutCubic(p.stateFrame / 14);
      const swell = 1 + Math.max(0, u + 10) * 0.09;
      ctx.save();
      ctx.globalAlpha = 1 - clamp01((u + 10) / 10);
      const r = 118 * k * swell;
      if (r > 20) {
        drawOrbMark(ctx, snap(p.x), snap(y), r, 12, '#eab03a', '#ffd873', null);
      }
      ctx.restore();
    }
  }
};

export const drawSuperEffects = (ctx: Ctx, world: SmashWorld) => {
  for (const p of world.players) {
    const u = superFrame(p);
    if (u === null) continue;
    ctx.save();
    ctx.globalAlpha = 1 - clamp01((u - FADE_FROM) / FADE_FRAMES);
    EFFECTS[p.def.id](ctx, {
      x: p.x,
      y: p.y - FIGHTER_H * 0.5,
      floor: p.y,
      dir: p.facing,
      u,
      world,
      p,
    });
    ctx.restore();
  }
};
