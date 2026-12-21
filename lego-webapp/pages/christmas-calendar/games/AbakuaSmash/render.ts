import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import { drawFighter } from '../Bodegaen/pit';
import { ORGS, RAINBOW_COLORS } from '../Bodegaen/roster';
import {
  ARMS_UP,
  BOOK_STACK_PIXELS,
  CAMERA_PIXELS,
  CAN_PIXELS,
  FLOPPY_PIXELS,
  GOLD,
  ICONS,
  ICON_COLORS,
  OUTFITS,
  PEN_PIXELS,
  PIZZA_PIXELS,
  SHOTGUN_PIXELS,
  TERMINAL_PIXELS,
} from '../Bodegaen/sprites';
import { createMatchWorld } from './engine';
import {
  FIGHTER_H,
  MAIN_FLOOR_Y,
  STAGES,
  WORLD_H,
  WORLD_W,
  getStageLedges,
  getStagePlatforms,
} from './stage';
import type { MapId, Platform, StageDef } from './stage';
import type {
  FighterId,
  PlayerRuntime,
  Projectile,
  SmashWorld,
  WeaponKind,
} from './types';
import type { Pixels } from '../Bodegaen/sprites';

// Unified pixel-art texel scale matching the 16x16 Bodegaen Abakua reference!
const PX = 3.5;
const FIGHTER_PX = PX;
const GRID = 4;

// Curated high-contrast Smash-style alternate coat palettes for mirror matchups
const ALT_COATS = [
  { color: '#dce6f2', dark: '#7c8ea6', light: '#ffffff' }, // Frost White
  { color: '#f2b705', dark: '#8f6300', light: '#ffe078' }, // Royal Gold
  { color: '#3b4252', dark: '#1e222a', light: '#68738a' }, // Midnight Shadow
  { color: '#17b86a', dark: '#0b6639', light: '#62e0a1' }, // Emerald
  { color: '#e03131', dark: '#8a1616', light: '#ff7a7a' }, // Crimson
  { color: '#9c5cff', dark: '#542899', light: '#c9a6ff' }, // Amethyst
  { color: '#15aabf', dark: '#0b6270', light: '#66d9e8' }, // Ocean Teal
];

// Disciplined color hierarchy:
// 1. Background = weak/muted dark values
// 2. Terrain = grounded medium contrast with crisp snow edges
// 3. Fighters & active hit flashes = strong, vivid focal colors
const SNOW_TOP = '#d8e3ef';
const SNOW_SHADE = '#92a5bd';
const BRASS = '#b08b2e';
const BRASS_HI = '#e0be60';

const ORNAMENTS = [
  [-2, 3],
  [1, 5],
  [-1, 7],
  [2, 4],
  [0, 9],
];

const GAVEL_PIXELS: Pixels = [
  [0, -0.5, 6, 1, '#6b4a2b'],
  [5, -2.8, 3, 5.5, '#8a5a32'],
  [5.6, -2.8, 1.8, 0.8, GOLD],
  [5.6, 1.9, 1.8, 0.8, GOLD],
];

const COCOA_MUG_PIXELS: Pixels = [
  [0, -1.8, 3.4, 3.6, '#f2f2f2'],
  [0.4, -1.4, 2.6, 1, '#5a3a22'],
  [3.4, -0.8, 1, 2, '#f2f2f2'],
];

const SHOT_GLASS_PIXELS: Pixels = [
  [0, -1.8, 2.6, 3.4, '#dfe8ee'],
  [0.3, -0.5, 2, 1.8, '#f67a0b'],
];

const CANE_PIXELS: Pixels = [
  [0, -0.5, 8, 1, '#6b4a2b'],
  [7, -2, 1.2, 2, '#8a5a32'],
  [5.8, -2.2, 2.2, 0.9, '#8a5a32'],
];

const RED_PEN_BLADE_PIXELS: Pixels = [
  [0, -0.5, 2, 1, '#2482eb'],
  [2, -1.6, 0.8, 3.2, '#ffcf3a'],
  [2.8, -0.6, 7.5, 1.2, '#f2f2f2'],
  [2.8, -0.25, 7.5, 0.5, '#c81917'],
  [10.3, -0.5, 1.6, 1, '#ff2a1f'],
];

const FLAKES = Array.from({ length: 44 }, (_, i) => ({
  x: (i * 311 + 17) % WORLD_W,
  y: (i * 179 + 41) % WORLD_H,
  size: i % 3 === 0 ? GRID : 3,
  speed: 20 + (i % 5) * 9,
  drift: 0.35 + (i % 4) * 0.2,
}));

const FG_FLAKES = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 421 + 83) % WORLD_W,
  y: (i * 233 + 19) % WORLD_H,
  speed: 34 + (i % 4) * 14,
  drift: 0.5 + (i % 3) * 0.3,
}));

const snap = (n: number) => Math.round(n / GRID) * GRID;
const easeOutCubic = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

const hexDist = (a: string, b: string) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const dr = ((pa >> 16) & 255) - ((pb >> 16) & 255);
  const dg = ((pa >> 8) & 255) - ((pb >> 8) & 255);
  const db = (pa & 255) - (pb & 255);
  return Math.hypot(dr, dg, db);
};

export const getAltCoatForOrg = (org: string, altIndex: number) => {
  if (altIndex <= 0) return null;
  const baseColor = ORGS[org]?.color ?? '#e21617';
  const distinct = ALT_COATS.filter((c) => hexDist(c.color, baseColor) > 105);
  const pool = distinct.length > 0 ? distinct : ALT_COATS;
  return pool[(altIndex - 1) % pool.length];
};

type FighterDrawPose = {
  armsUp?: boolean;
  dead?: boolean;
  blind?: boolean;
  flash?: string;
};

// Renders the exact original Bodegaen sprite (or crisp alternate coat for mirror matches!)
export const drawAbakuaFighter = (
  ctx: CanvasRenderingContext2D,
  org: string,
  px: number,
  dir: number,
  altIndex = 0,
  pose: FighterDrawPose = {},
) => {
  if (altIndex <= 0) {
    drawFighter(ctx, org, px, dir, pose);
    return;
  }
  const alt = getAltCoatForOrg(org, altIndex);
  if (!alt) {
    drawFighter(ctx, org, px, dir, pose);
    return;
  }

  const palette: Record<string, string> = {
    ...ABAKU_PALETTE,
    R: alt.color,
    D: alt.dark,
    S: alt.light,
  };
  if (ORGS[org]?.rainbow) {
    for (let i = 0; i < 12; i++) {
      palette[`R${i + 3}`] =
        i % 2 === 0
          ? alt.color
          : RAINBOW_COLORS[
              (Math.floor(i / 2) + altIndex * 2) % RAINBOW_COLORS.length
            ];
    }
  }

  const dot = (c: number, r: number, w: number, h: number, color: string) => {
    ctx.fillStyle = pose.flash ?? color;
    ctx.fillRect((c - 8) * px, (r - 16) * px, w * px + 0.5, h * px + 0.5);
  };
  (pose.armsUp ? ARMS_UP : ABAKU_ROWS).forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = palette[row[c] + r] ?? palette[row[c]];
      if (color) dot(c, r, 1, 1, color);
    }
  });
  for (const left of [3, 10]) {
    if (!pose.dead) {
      dot(left + 1 + dir, 6, 1, 1, palette.K);
      continue;
    }
    for (const [c, r] of [
      [0, 0],
      [2, 0],
      [1, 1],
      [0, 2],
      [2, 2],
    ]) {
      dot(left + c, 5 + r, 1, 1, palette.K);
    }
  }
  for (const [c, r, w, h, color] of OUTFITS[org] ?? []) {
    dot(dir > 0 ? c : 16 - c - w, r, w, h, color);
  }
  if (pose.blind) dot(1, 5, 14, 3, '#4a2c17');
};

const drawPixelProp = (
  ctx: CanvasRenderingContext2D,
  pixels: Pixels,
  px: number,
  ox = 0,
  oy = 0,
) => {
  for (const [c, r, w, h, color] of pixels) {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round((c + ox) * px),
      Math.round((r + oy) * px),
      Math.ceil(w * px),
      Math.ceil(h * px),
    );
  }
};

// Crisp true-circle pixel art disc (for train wheels, moon, steam puffs!)
const drawPixelDisc = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
) => {
  ctx.fillStyle = color;
  const rSteps = Math.max(1, Math.round(radius / GRID));
  const scx = snap(cx);
  const scy = snap(cy);
  for (let dy = -rSteps; dy <= rSteps; dy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, rSteps * rSteps - dy * dy)));
    if (span >= 0) {
      ctx.fillRect(
        scx - span * GRID,
        scy + dy * GRID,
        (span * 2 + 1) * GRID,
        GRID,
      );
    }
  }
};

// Flowing tapered pixel-art swing ribbon (wide bright head tapering smoothly to tail!)
const drawFlowRibbon = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tailA: number,
  headA: number,
  maxThickness: number,
  color: string,
  highlight?: string,
) => {
  const steps = Math.max(10, Math.ceil((Math.abs(headA - tailA) * radius) / 4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = tail, 1 = leading edge
    const a = tailA + (headA - tailA) * t;
    const thick = Math.max(GRID, snap(maxThickness * (0.25 + t * 0.75)));
    const half = thick / 2;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.2 + t * 0.75;
    ctx.fillRect(
      snap(cx + Math.cos(a) * radius - half),
      snap(cy + Math.sin(a) * radius - half),
      thick,
      thick,
    );
    if (highlight && t > 0.45) {
      ctx.fillStyle = highlight;
      ctx.globalAlpha = (t - 0.35) * 1.1;
      ctx.fillRect(
        snap(cx + Math.cos(a) * (radius + 3) - GRID / 2),
        snap(cy + Math.sin(a) * (radius + 3) - GRID / 2),
        GRID,
        GRID,
      );
    }
  }
  ctx.globalAlpha = 1;
};

const drawPixelArc = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startA: number,
  endA: number,
  thickness: number,
  color: string,
) => {
  ctx.fillStyle = color;
  const steps = Math.max(8, Math.ceil((Math.abs(endA - startA) * radius) / 5));
  const size = Math.max(GRID, snap(thickness));
  const half = size / 2;
  for (let i = 0; i <= steps; i++) {
    const a = startA + ((endA - startA) * i) / steps;
    ctx.fillRect(
      snap(cx + Math.cos(a) * radius - half),
      snap(cy + Math.sin(a) * radius - half),
      size,
      size,
    );
  }
};

const drawPixelLine = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string,
) => {
  ctx.fillStyle = color;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.ceil(dist / GRID));
  const size = Math.max(GRID, snap(thickness));
  const half = size / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(
      snap(x0 + (x1 - x0) * t - half),
      snap(y0 + (y1 - y0) * t - half),
      size,
      size,
    );
  }
};

const drawBodegaIcon = (
  ctx: CanvasRenderingContext2D,
  name: string,
  cx: number,
  cy: number,
  size: number,
) => {
  const rows = ICONS[name];
  if (!rows) return;
  const p = size / rows.length;
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const color = ICON_COLORS[row[c]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(cx - size / 2 + c * p),
        Math.round(cy - size / 2 + r * p),
        Math.ceil(p),
        Math.ceil(p),
      );
    }
  });
};

// Sloped pixel-art alpine mountain peak (true 4px pixel mountain silhouette with shadowed side & snow cap!)
const drawPixelPeak = (
  ctx: CanvasRenderingContext2D,
  peakX: number,
  peakY: number,
  baseY: number,
  slopeLeft: number,
  slopeRight: number,
  litColor: string,
  shadeColor: string,
  snowColor: string,
) => {
  const py = snap(peakY);
  const by = snap(baseY);
  const snowDepth = snap((by - py) * 0.24);
  for (let y = py; y < by; y += GRID) {
    const dy = y - py;
    const lx = snap(peakX - dy * slopeLeft);
    const rx = snap(peakX + dy * slopeRight);
    const ridgeX = snap(
      peakX + dy * (slopeRight - slopeLeft) * 0.2 + Math.sin(dy * 0.05) * 6,
    );
    const inSnow = dy < snowDepth;
    ctx.fillStyle = inSnow ? snowColor : litColor;
    if (ridgeX > lx) ctx.fillRect(lx, y, ridgeX - lx, GRID);
    ctx.fillStyle = inSnow ? '#5c6e87' : shadeColor;
    if (rx > ridgeX) ctx.fillRect(ridgeX, y, rx - ridgeX, GRID);
    const drip = dy - snowDepth;
    if (drip >= 0 && drip < GRID * 5) {
      const period = GRID * 7;
      const cx = snap(peakX);
      const half = GRID * 3 - Math.floor(drip / 2 / GRID) * GRID;
      for (let k = Math.ceil((lx - cx) / period); cx + k * period < rx; k++) {
        const x0 = Math.max(lx, cx + k * period - half);
        const x1 = Math.min(rx, cx + k * period + half);
        ctx.fillStyle = cx + k * period < ridgeX ? snowColor : '#5c6e87';
        if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, GRID);
      }
    }
  }
};

const drawPixelTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  px: number,
  muted = true,
) => {
  const tx = Math.round(x);
  const fy = Math.round(floorY);
  ctx.fillStyle = muted ? '#312117' : '#5a3a22';
  ctx.fillRect(tx - px, fy - px * 2, px * 2, px * 2);
  for (let tier = 0; tier < 3; tier++) {
    for (let row = 0; row < 4; row++) {
      const half = px * Math.max(5 - tier - row, 0.5);
      ctx.fillStyle = muted
        ? row % 2
          ? '#162b20'
          : '#1e3a2b'
        : row % 2
          ? '#1f5c2e'
          : '#2f7a3a';
      ctx.fillRect(
        Math.round(tx - half),
        Math.round(fy - px * (3 + tier * 3 + row)),
        Math.round(half * 2),
        Math.ceil(px),
      );
    }
  }
  ctx.fillStyle = muted ? '#9e8234' : '#ffcf3a';
  ctx.fillRect(tx - px / 2, fy - px * 14, px, px * 2);
  ctx.fillRect(tx - px * 1.5, fy - px * 13.5, px * 3, px);
  ctx.save();
  if (muted) ctx.globalAlpha *= 0.6;
  ORNAMENTS.forEach(([dx, dy], i) => {
    ctx.fillStyle = muted
      ? i % 2 === 0
        ? '#8f4440'
        : '#a68b3d'
      : RAINBOW_COLORS[(i * 2) % RAINBOW_COLORS.length];
    ctx.fillRect(tx + dx * px, fy - px * (dy + 2), px, px);
  });
  ctx.restore();
};

const drawOakBarrel = (
  ctx: CanvasRenderingContext2D,
  x: number,
  bottomY: number,
) => {
  const bx = snap(x);
  const by = snap(bottomY);
  ctx.fillStyle = '#33231b';
  ctx.fillRect(bx, by - 40, 32, 40);
  ctx.fillStyle = '#3f2c22';
  ctx.fillRect(bx + 4, by - 44, 24, 44);
  // Subtle wood staves & iron hoops
  ctx.fillStyle = '#19110e';
  ctx.fillRect(bx + 12, by - 44, 4, 44);
  ctx.fillRect(bx + 20, by - 44, 4, 44);
  ctx.fillStyle = '#3c393c';
  ctx.fillRect(bx, by - 36, 32, 4);
  ctx.fillRect(bx, by - 12, 32, 4);
};

// =========================================================================
// 1. DISTINCT PIXEL-ART BACKGROUNDS (Weak/muted tones, unified 4px grid!)
// =========================================================================

// A. Spirit Tracks Winter Express (Juleekspressen) sky, moon, alpine peaks, viaduct & scrolling forest!
const drawTrainBackdrop = (ctx: CanvasRenderingContext2D, frame: number) => {
  // Layered twilight winter sky bands (weak cool slate tones)
  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, WORLD_W, 180);
  ctx.fillStyle = '#111a2e';
  ctx.fillRect(0, 180, WORLD_W, 150);
  ctx.fillStyle = '#17233b';
  ctx.fillRect(0, 330, WORLD_W, 140);
  ctx.fillStyle = '#1d2b45';
  ctx.fillRect(0, 470, WORLD_W, WORLD_H - 470);

  // Subtle pixel crescent moon + soft stepped moonlit halo
  const moonX = 1040;
  const moonY = 104;
  ctx.fillStyle = 'rgba(200, 218, 242, 0.06)';
  drawPixelDisc(ctx, moonX, moonY, 52, 'rgba(200, 218, 242, 0.06)');
  drawPixelDisc(ctx, moonX, moonY, 24, '#cbd8e8');
  drawPixelDisc(ctx, moonX + 10, moonY - 6, 20, '#0c1220');

  // Faint twinkling pixel stars
  for (let i = 0; i < 34; i++) {
    const sx =
      (((i * 197 + 41 - Math.floor(frame * 0.15)) % WORLD_W) + WORLD_W) %
      WORLD_W;
    const sy = snap((i * 83 + 20) % 230);
    const bright = (Math.floor(frame / 20) + i) % 7 === 0 ? 0.65 : 0.3;
    ctx.fillStyle = `rgba(220, 232, 248, ${bright})`;
    ctx.fillRect(snap(sx), sy, GRID, GRID);
  }

  // Far alpine mountain range (slow parallax, true sloped pixel peaks!)
  const farSpan = 480;
  const farShift = snap(Math.floor(frame * 0.7) % farSpan);
  for (let x = -farSpan; x < WORLD_W + farSpan; x += farSpan) {
    const base = x - farShift;
    drawPixelPeak(
      ctx,
      base + 120,
      224,
      520,
      0.95,
      0.85,
      '#1c283e',
      '#141d2e',
      '#627591',
    );
    drawPixelPeak(
      ctx,
      base + 340,
      268,
      520,
      0.85,
      1.0,
      '#1e2c44',
      '#151f33',
      '#5a6d88',
    );
  }

  // Midground snowy rolling ridge + distant stone viaduct bridge arches
  const midSpan = 360;
  const midShift = snap(Math.floor(frame * 2.2) % midSpan);
  ctx.fillStyle = '#182436';
  ctx.fillRect(0, 480, WORLD_W, 240);
  for (let x = -midSpan; x < WORLD_W + midSpan; x += midSpan) {
    const bx = x - midShift;
    drawPixelPeak(
      ctx,
      bx + 180,
      404,
      520,
      1.5,
      1.4,
      '#1b293b',
      '#152030',
      '#415269',
    );
  }

  // Fast-scrolling varied winter pine forest rushing past!
  const treeSpan = 260;
  const treeShift = snap(Math.floor(frame * 5.2) % treeSpan);
  for (let x = -treeSpan; x < WORLD_W + treeSpan; x += treeSpan) {
    const tx = x - treeShift;
    drawPixelTree(ctx, tx + 64, 608, 4.2, true);
    drawPixelTree(ctx, tx + 168, 612, 5, true);
    drawPixelTree(ctx, tx + 224, 604, 3.6, true);
  }

  // Wind-driven background snow flecks
  ctx.fillStyle = 'rgba(216, 227, 239, 0.36)';
  for (const f of FLAKES) {
    const y = (f.y + frame * f.speed * 0.03) % WORLD_H;
    const x =
      (((f.x - frame * (4 + f.drift * 4.5)) % WORLD_W) + WORLD_W) % WORLD_W;
    ctx.fillRect(snap(x), snap(y), f.size, f.size);
  }
};

// B. Floating Winter Sky Islands (Sveveøyer) above snowy Trondheim peaks
const drawSkyBackdrop = (
  ctx: CanvasRenderingContext2D,
  camX: number,
  frame: number,
) => {
  ctx.fillStyle = '#0e1424';
  ctx.fillRect(0, 0, WORLD_W, 200);
  ctx.fillStyle = '#141e34';
  ctx.fillRect(0, 200, WORLD_W, 180);
  ctx.fillStyle = '#1b2842';
  ctx.fillRect(0, 380, WORLD_W, 170);
  ctx.fillStyle = '#233250';
  ctx.fillRect(0, 550, WORLD_W, WORLD_H - 550);

  // Faint stars
  ctx.fillStyle = 'rgba(218, 230, 245, 0.36)';
  for (let i = 0; i < 30; i++) {
    ctx.fillRect(
      snap((i * 193 + 31) % WORLD_W),
      snap((i * 79 + 19) % 240),
      GRID,
      GRID,
    );
  }

  // Drifting pixel winter clouds (muted slate-blue)
  const parX = snap((camX - WORLD_W / 2) * 0.1);
  for (let i = 0; i < 4; i++) {
    const cx =
      ((((i * 360 + Math.floor(frame * 0.25) - parX) % (WORLD_W + 240)) +
        WORLD_W +
        240) %
        (WORLD_W + 240)) -
      120;
    const cy = 120 + (i % 3) * 76;
    ctx.fillStyle = 'rgba(130, 152, 184, 0.12)';
    ctx.fillRect(snap(cx), snap(cy), 116, 16);
    ctx.fillRect(snap(cx + 16), snap(cy - 12), 76, 12);
  }

  // Distant winter mountain range far below the floating island
  drawPixelPeak(
    ctx,
    220 - parX,
    410,
    720,
    1.0,
    0.9,
    '#19243a',
    '#131b2c',
    '#546680',
  );
  drawPixelPeak(
    ctx,
    620 - parX,
    370,
    720,
    1.1,
    1.0,
    '#1c2940',
    '#151f32',
    '#5b6f8a',
  );
  drawPixelPeak(
    ctx,
    1050 - parX,
    420,
    720,
    0.95,
    1.05,
    '#19243a',
    '#131b2c',
    '#546680',
  );

  ctx.fillStyle = 'rgba(216, 227, 239, 0.3)';
  for (const f of FLAKES) {
    const y = (f.y + frame * f.speed * 0.025) % WORLD_H;
    const x =
      (f.x + Math.sin(frame * 0.016 + f.drift * 4) * 18 + WORLD_W) % WORLD_W;
    ctx.fillRect(snap(x), snap(y), f.size, f.size);
  }
};

// C. Grand Hall (Storhallen) gothic winter banquet hall with tall frosted arches & muted banners
const drawGrandHallBackdrop = (
  ctx: CanvasRenderingContext2D,
  camX: number,
  frame: number,
) => {
  ctx.fillStyle = '#171317';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const parX = snap((camX - WORLD_W / 2) * 0.12);
  // Subtle large stone masonry blocks
  for (let row = 0; row * 32 < WORLD_H; row++) {
    const offset = row % 2 ? -32 : 0;
    for (let x = offset - (parX % 64) - 64; x < WORLD_W + 64; x += 64) {
      ctx.fillStyle =
        (row + Math.floor(x / 64)) % 2 === 0 ? '#231d23' : '#1f1a1f';
      ctx.fillRect(snap(x), row * 32, 60, 28);
    }
  }

  ctx.fillStyle = '#141014';
  ctx.fillRect(0, 672, WORLD_W, WORLD_H - 672);
  ctx.fillStyle = '#332a30';
  ctx.fillRect(0, 672, WORLD_W, GRID);

  // Tall gothic frosted winter windows + muted burgundy banners between pillars
  for (const wx of [220, 640, 1060]) {
    const x = snap(wx - parX - 48);
    ctx.fillStyle = '#332a30';
    ctx.fillRect(x - 8, 84, 112, 260);
    ctx.fillStyle = '#1f2f4a';
    ctx.fillRect(x, 100, 96, 236);
    ctx.fillRect(x + 12, 88, 72, 16);
    // Faint falling snow behind tall windowpanes
    ctx.fillStyle = 'rgba(204, 218, 236, 0.25)';
    for (let i = 0; i < 8; i++) {
      const fy = 104 + ((i * 31 + Math.floor(frame * 0.4)) % 220);
      ctx.fillRect(snap(x + 12 + ((i * 23) % 72)), snap(fy), GRID, GRID);
    }
    // Iron mullion grid
    ctx.fillStyle = '#1e181b';
    ctx.fillRect(x + 46, 88, GRID, 248);
    ctx.fillRect(x, 176, 96, GRID);
    ctx.fillRect(x, 256, 96, GRID);
  }

  // Tall muted pillars + dark crimson Abakus banners
  for (const px of [430, 850]) {
    const x = snap(px - parX);
    ctx.fillStyle = '#2b2329';
    ctx.fillRect(x - 24, 0, 48, WORLD_H);
    ctx.fillStyle = '#382e35';
    ctx.fillRect(x - 16, 0, 12, WORLD_H);
    // Muted tapestry banner (weak saturation so it stays in background!)
    ctx.fillStyle = '#5a2224';
    ctx.fillRect(x - 14, 120, 28, 120);
    ctx.fillStyle = '#6e4e22';
    ctx.fillRect(x - 16, 116, 32, 6);
    ctx.fillRect(x - 6, 164, 12, 24);
    ctx.fillStyle = '#5a2224';
    ctx.fillRect(x - 14, 240, 8, 12);
    ctx.fillRect(x + 6, 240, 8, 12);
    ctx.fillStyle = '#382e35';
    ctx.fillRect(x - 32, 0, 64, 20);
    ctx.fillRect(x - 32, 640, 64, 80);
  }
};

// D. Classic Bodegaen Cellar (Kamparena / Flat bane / Tvilling-tårn)
const drawBodegaBackdrop = (
  ctx: CanvasRenderingContext2D,
  camX: number,
  frame: number,
) => {
  ctx.fillStyle = '#14100e';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const parX = snap((camX - WORLD_W / 2) * 0.12);
  const rowH = 24;
  const brickW = 56;
  const shades = ['#211917', '#251c19', '#1d1614', '#281f1b', '#1f1816'];
  for (let row = 0; row * rowH < WORLD_H; row++) {
    const startX = (row % 2 ? -brickW / 2 : 0) - (parX % brickW) - brickW;
    let col = 0;
    for (let x = startX; x < WORLD_W + brickW; x += brickW) {
      ctx.fillStyle = shades[(row * 7 + col * 3 + (row % 3)) % shades.length];
      ctx.fillRect(snap(x), row * rowH, brickW - GRID, rowH - GRID);
      col++;
    }
  }

  // Arched frosted cellar windows + warm amber sconces
  for (const wx of [260, 640, 1020]) {
    const x = snap(wx - parX - 44);
    const y = 132;
    ctx.fillStyle = '#342823';
    ctx.fillRect(x - 8, y + 12, 104, 112);
    ctx.fillRect(x, y, 88, 16);
    ctx.fillStyle = '#1c2a42';
    ctx.fillRect(x, y + 16, 88, 100);
    ctx.fillRect(x + 8, y + 8, 72, 12);
    ctx.fillStyle = 'rgba(204, 218, 236, 0.25)';
    for (let i = 0; i < 6; i++) {
      const fy = y + 16 + ((i * 23 + Math.floor(frame * 0.4)) % 92);
      ctx.fillRect(snap(x + 8 + ((i * 29) % 72)), snap(fy), GRID, GRID);
    }
    ctx.fillStyle = '#1c1513';
    ctx.fillRect(x + 42, y + 8, GRID, 108);
    ctx.fillRect(x, y + 60, 88, GRID);
  }

  for (const sx of [450, 830]) {
    const x = snap(sx - parX);
    const y = 236;
    const flick = (Math.floor(frame / 12) + x) % 5 === 0 ? 0.05 : 0.08;
    const glow = `rgba(218, 152, 64, ${flick})`;
    drawPixelDisc(ctx, x, y, 84, glow);
    drawPixelDisc(ctx, x, y, 56, glow);
    drawPixelDisc(ctx, x, y, 28, glow);
    ctx.fillStyle = '#2a211d';
    ctx.fillRect(x - 4, y + 8, 12, 8);
    ctx.fillRect(x, y + 16, 4, 12);
    ctx.fillStyle = '#c48632';
    ctx.fillRect(x - 2, y - 4, 8, 12);
    ctx.fillStyle = '#e8c474';
    ctx.fillRect(x, y - 2, 4, 6);
  }

  // Flagstone floor for the barrels to stand on
  ctx.fillStyle = '#171210';
  ctx.fillRect(0, 660, WORLD_W, WORLD_H - 660);
  ctx.fillStyle = '#2b211d';
  ctx.fillRect(0, 660, WORLD_W, GRID);
  for (let x = -(parX % 96) - 96; x < WORLD_W + 96; x += 96) {
    ctx.fillStyle = '#1e1815';
    ctx.fillRect(snap(x), 668, 88, 20);
    ctx.fillRect(snap(x + 48), 692, 88, 28);
  }

  drawOakBarrel(ctx, 132 - parX, 660);
  drawOakBarrel(ctx, 168 - parX, 660);
  drawOakBarrel(ctx, 1110 - parX, 660);

  // Soft background snow flecks
  ctx.fillStyle = 'rgba(216, 227, 239, 0.26)';
  for (const f of FLAKES) {
    const y = (f.y + frame * f.speed * 0.022) % WORLD_H;
    const x =
      (f.x + Math.sin(frame * 0.018 + f.drift * 4) * 16 + WORLD_W) % WORLD_W;
    ctx.fillRect(snap(x), snap(y), f.size, f.size);
  }
};

const drawBackdrop = (
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  camX: number,
  frame: number,
) => {
  if (stage.isMovingTrain) {
    drawTrainBackdrop(ctx, frame);
  } else if (stage.id === 'moving_islands') {
    drawSkyBackdrop(ctx, camX, frame);
  } else if (stage.id === 'grand') {
    drawGrandHallBackdrop(ctx, camX, frame);
  } else {
    drawBodegaBackdrop(ctx, camX, frame);
  }
};

// =========================================================================
// 2. HAND-CRAFTED PIXEL-ART STAGES (Train, Sky Islands, Grand Hall, Bodegaen!)
// =========================================================================

// True circular pixel-art locomotive wheel with brass hub & animated spoke
const drawRoundTrainWheel = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  frame: number,
) => {
  drawPixelDisc(ctx, cx, cy, r, '#1b1f26');
  drawPixelDisc(ctx, cx, cy, r - GRID, '#3d4552');
  drawPixelDisc(ctx, cx, cy, r - GRID * 2, '#222730');
  const a = frame * 0.36;
  const sx = Math.cos(a) * (r - GRID * 1.5);
  const sy = Math.sin(a) * (r - GRID * 1.5);
  drawPixelLine(ctx, cx - sx, cy - sy, cx + sx, cy + sy, GRID, '#687385');
  drawPixelDisc(ctx, cx, cy, GRID, BRASS);
};

// Overhauled Spirit Tracks-style Winter Express (Juleekspressen)!
const drawTrainStage = (
  ctx: CanvasRenderingContext2D,
  platforms: Platform[],
  stage: StageDef,
  frame: number,
) => {
  const ledges = getStageLedges(stage, frame);

  // World-space open railway viaduct bridge + fast-scrolling sleepers + steel rails locked under wheels!
  const trackY = 608;
  // Open timber trestle cross-beams & scrolling viaduct piers over the winter gorge
  const pierSpan = 280;
  const pierShift = snap(Math.floor(frame * 14) % pierSpan);
  ctx.fillStyle = '#18202e';
  for (let x = -700 - pierSpan; x < 2100; x += pierSpan) {
    const px = x - pierShift;
    ctx.fillRect(px, trackY + 16, 20, 240);
    ctx.fillStyle = '#222d40';
    ctx.fillRect(px + 4, trackY + 16, 6, 240);
    ctx.fillStyle = '#18202e';
    // Diagonal trestle brace struts
    drawPixelLine(ctx, px - 24, trackY + 18, px, trackY + 56, GRID, '#1f293b');
    drawPixelLine(
      ctx,
      px + 44,
      trackY + 18,
      px + 20,
      trackY + 56,
      GRID,
      '#1f293b',
    );
  }
  // Horizontal steel/timber viaduct girder directly under sleepers
  ctx.fillStyle = '#253042';
  ctx.fillRect(-700, trackY + 12, 2700, 12);
  ctx.fillStyle = '#3c495e';
  ctx.fillRect(-700, trackY + 8, 2700, 6);
  ctx.fillStyle = '#8b9eb5';
  ctx.fillRect(-700, trackY + 4, 2700, GRID);
  // Fast-scrolling wooden sleepers
  const tieSpan = 36;
  const tieShift = snap(Math.floor(frame * 14) % tieSpan);
  ctx.fillStyle = '#3b291d';
  for (let x = -700 - tieSpan; x < 2000; x += tieSpan) {
    ctx.fillRect(x - tieShift, trackY + 4, 16, 10);
  }
  // Dual iron rails with subtle top glint
  ctx.fillStyle = '#626f82';
  ctx.fillRect(-700, trackY, 2700, GRID);
  ctx.fillStyle = '#9aa8bc';
  ctx.fillRect(-700, trackY, 2700, 2);

  // Brass coupling bar between middle car & detaching caboose (stretches/detaches visibly!)
  const car = platforms.find((p) => p.trainPart === 'car');
  const cab = platforms.find((p) => p.trainPart === 'caboose');
  const eng = platforms.find((p) => p.trainPart === 'engine');
  if (car && eng) {
    ctx.fillStyle = '#2a2f38';
    ctx.fillRect(
      snap(car.x + car.w - 4),
      564,
      snap(eng.x - (car.x + car.w) + 8),
      8,
    );
  }
  if (car && cab) {
    const gap = car.x - (cab.x + cab.w);
    if (gap < 48) {
      ctx.fillStyle = '#6e5828';
      ctx.fillRect(snap(cab.x + cab.w - 4), 564, snap(gap + 8), 6);
    }
  }

  for (const plat of platforms) {
    const px = snap(plat.x);
    const py = snap(plat.y);

    if (plat.trainPart === 'engine') {
      // Iconic classic steam locomotive!
      // 1) Raised engineer's cab on the left half of the engine
      ctx.fillStyle = '#4f1819';
      ctx.fillRect(px, py, 140, plat.h);
      ctx.fillStyle = '#692122';
      ctx.fillRect(px + 8, py + 12, 124, plat.h - 20);
      // Warm arched cab window
      ctx.fillStyle = '#1a1210';
      ctx.fillRect(px + 28, py + 18, 44, 28);
      ctx.fillStyle = '#cfa74e';
      ctx.fillRect(px + 32, py + 22, 36, 20);
      ctx.fillStyle = '#9e7a31';
      ctx.fillRect(px + 32, py + 32, 36, 10);

      // 2) Beveled iron boiler cylinder on the right half
      const bx = px + 140;
      const bw = plat.w - 176;
      ctx.fillStyle = '#343c4a';
      ctx.fillRect(bx, py + 12, bw, plat.h - 12);
      ctx.fillStyle = '#465062';
      ctx.fillRect(bx, py + 20, bw, 20);
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(bx, py + plat.h - 16, bw, 16);
      // Brass boiler bands & brass dome
      ctx.fillStyle = BRASS;
      ctx.fillRect(bx + 36, py + 12, 6, plat.h - 16);
      ctx.fillRect(bx + 108, py + 12, 6, plat.h - 16);
      ctx.fillRect(bx + 58, py + 2, 28, 12);
      ctx.fillStyle = BRASS_HI;
      ctx.fillRect(bx + 62, py + 2, 12, 4);

      // 3) Flared smokestack + round-pixel puffing steam clouds!
      const stackX = bx + bw - 36;
      ctx.fillStyle = '#1c2028';
      ctx.fillRect(stackX, py - 24, 22, 36);
      ctx.fillStyle = '#2c323e';
      ctx.fillRect(stackX - 4, py - 30, 30, 8);
      ctx.fillStyle = BRASS;
      ctx.fillRect(stackX - 4, py - 24, 30, 4);
      for (let i = 0; i < 6; i++) {
        const age = (frame * 2 + i * 18) % 108;
        const sx = stackX + 10 - age * 2.2;
        const sy = py - 36 - age * 0.65 - Math.sin(age * 0.08) * 6;
        const r = 8 + age * 0.14;
        const a = Math.max(0, 0.42 - age / 250);
        drawPixelDisc(ctx, sx, sy, r, `rgba(214, 226, 240, ${a.toFixed(2)})`);
      }

      // 4) Sloped iron cowcatcher & warm brass headlamp on nose
      const noseX = px + plat.w - 36;
      ctx.fillStyle = '#20242c';
      ctx.fillRect(noseX, py + 8, 36, plat.h - 8);
      // Stepped cowcatcher bars
      ctx.fillStyle = '#7a2a28';
      ctx.fillRect(noseX + 12, py + plat.h - 24, 28, 8);
      ctx.fillRect(noseX + 12, py + plat.h - 16, 40, 8);
      ctx.fillRect(noseX + 12, py + plat.h - 8, 52, 8);
      // Brass headlamp + soft stepped light beam
      ctx.fillStyle = BRASS_HI;
      ctx.fillRect(noseX + 28, py + 18, 12, 12);
      ctx.fillStyle = 'rgba(232, 200, 112, 0.09)';
      ctx.fillRect(noseX + 40, py + 12, 80, 28);
      ctx.fillRect(noseX + 120, py + 4, 80, 44);

      // 5) Crisp snow roof & brass trim on engine top
      ctx.fillStyle = SNOW_TOP;
      ctx.fillRect(px, py, plat.w, 6);
      ctx.fillStyle = SNOW_SHADE;
      ctx.fillRect(px, py + 6, plat.w, 2);
      ctx.fillStyle = BRASS;
      ctx.fillRect(px, py + 8, plat.w, 3);

      // 6) True circular spoked driving wheels + animated steel piston rod!
      const wy = py + plat.h + 2;
      drawRoundTrainWheel(ctx, px + 52, wy, 18, frame);
      drawRoundTrainWheel(ctx, px + 144, wy, 18, frame);
      drawRoundTrainWheel(ctx, px + 236, wy, 18, frame);
      drawRoundTrainWheel(ctx, px + 314, wy + 4, 12, frame);
      const rodA = frame * 0.36;
      const rx = snap(Math.cos(rodA) * 8);
      const ry = snap(Math.sin(rodA) * 8);
      ctx.fillStyle = '#8d99ab';
      ctx.fillRect(px + 52 + rx, wy + ry - 2, 188, GRID);
    } else if (plat.trainPart === 'car' || plat.trainPart === 'caboose') {
      // Detailed heritage timber passenger car / detaching caboose
      ctx.fillStyle = '#241714';
      ctx.fillRect(px, py, plat.w, plat.h);
      ctx.fillStyle = plat.trainPart === 'caboose' ? '#4f1e1c' : '#3d221c';
      ctx.fillRect(px + 6, py + 10, plat.w - 12, plat.h - 14);
      // Vertical timber plank grooves
      ctx.fillStyle = '#2a1814';
      for (let gx = px + 18; gx < px + plat.w - 16; gx += 16) {
        ctx.fillRect(gx, py + 12, 2, plat.h - 18);
      }
      // Warm recessed windows with dark sill & curtains
      for (let wx = px + 28; wx < px + plat.w - 48; wx += 58) {
        ctx.fillStyle = '#16100e';
        ctx.fillRect(wx - 2, py + 16, 36, 26);
        ctx.fillStyle = '#c49b47';
        ctx.fillRect(wx + 2, py + 20, 28, 18);
        ctx.fillStyle = '#997530';
        ctx.fillRect(wx + 2, py + 30, 28, 8);
        // Window mullion + muted red side curtain
        ctx.fillStyle = '#5c2120';
        ctx.fillRect(wx + 2, py + 20, 6, 18);
        ctx.fillStyle = '#1c1411';
        ctx.fillRect(wx + 15, py + 20, 2, 18);
      }
      // Roof timber support columns
      ctx.fillStyle = '#33221c';
      ctx.fillRect(px + 28, py - 106, 8, 106);
      ctx.fillRect(px + plat.w - 36, py - 106, 8, 106);
      // Muted pine garland across under-eaves
      ctx.fillStyle = '#1e3c2a';
      ctx.fillRect(px + 28, py - 104, plat.w - 56, 6);
      // Blinking rear caboose lantern
      if (plat.trainPart === 'caboose') {
        ctx.fillStyle = '#22262e';
        ctx.fillRect(px - 10, py + 12, 10, 18);
        ctx.fillStyle = frame % 30 < 18 ? '#d6332c' : '#571515';
        ctx.fillRect(px - 8, py + 16, 6, 10);
      }
      // Snow deck top & brass trim
      ctx.fillStyle = SNOW_TOP;
      ctx.fillRect(px, py, plat.w, 6);
      ctx.fillStyle = SNOW_SHADE;
      ctx.fillRect(px, py + 6, plat.w, 2);
      ctx.fillStyle = BRASS;
      ctx.fillRect(px, py + 8, plat.w, 3);
      // True circular bogie wheels resting right on trackY = 608!
      const wy = py + plat.h;
      drawRoundTrainWheel(ctx, px + 52, wy, 14, frame);
      drawRoundTrainWheel(ctx, px + 92, wy, 14, frame);
      drawRoundTrainWheel(ctx, px + plat.w - 92, wy, 14, frame);
      drawRoundTrainWheel(ctx, px + plat.w - 52, wy, 14, frame);
    } else {
      // Train roofs & overhead drifting signal platform
      ctx.fillStyle = '#291e1a';
      ctx.fillRect(px, py, plat.w, plat.h);
      ctx.fillStyle = SNOW_TOP;
      ctx.fillRect(px, py, plat.w, 4);
      ctx.fillStyle = plat.motion ? BRASS_HI : BRASS;
      ctx.fillRect(px, py + 4, plat.w, 3);
      ctx.fillRect(px, py, 4, plat.h);
      ctx.fillRect(px + plat.w - 4, py, 4, plat.h);
      // Tiny pixel icicles under roof eaves
      ctx.fillStyle = '#8ba3be';
      for (let ix = px + 16; ix < px + plat.w - 16; ix += 40) {
        ctx.fillRect(ix, py + plat.h, GRID, ix % 80 === 0 ? 8 : 4);
      }
    }
  }

  for (const ledge of ledges) {
    const lx = snap(ledge.side === -1 ? ledge.x : ledge.x - 14);
    ctx.fillStyle = BRASS;
    ctx.fillRect(lx, ledge.y, 14, 9);
    ctx.fillStyle = BRASS_HI;
    ctx.fillRect(lx + 3, ledge.y + 2, 8, 3);
  }
};

// Standard / Grand Hall / Sky Islands stage renderer
const drawStage = (
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  platforms: Platform[],
  frame: number,
) => {
  if (stage.isMovingTrain) {
    drawTrainStage(ctx, platforms, stage, frame);
    return;
  }

  const main = platforms[0];
  const isSky = stage.id === 'moving_islands';

  // Muted pixel Christmas trees behind deck corners
  ctx.save();
  ctx.globalAlpha = 0.72;
  drawPixelTree(ctx, main.x + 56, main.y, 4.5, true);
  drawPixelTree(ctx, main.x + main.w - 56, main.y, 4.5, true);
  ctx.restore();

  // Subtle pulley guide cables behind moving sky-island elevators so they feel anchored!
  if (isSky) {
    ctx.fillStyle = 'rgba(140, 158, 184, 0.22)';
    for (const pl of platforms) {
      if (!pl.motion) continue;
      if (pl.motion.axis === 'y') {
        const cx = snap(pl.x + pl.w / 2);
        ctx.fillRect(cx - 2, 260, GRID, main.y - 260);
      } else {
        ctx.fillRect(snap(main.x + 140), snap(pl.y + 6), main.w - 280, GRID);
      }
    }
  }

  // Stepped pixel underside (craggy floating rocky cone for Sky Islands; dark masonry for Bodegaen/Grand Hall)
  ctx.fillStyle = isSky ? '#232e3f' : '#181210';
  ctx.fillRect(main.x + 28, main.y + main.h, main.w - 56, 22);
  ctx.fillStyle = isSky ? '#1b2433' : '#130e0d';
  ctx.fillRect(main.x + 80, main.y + main.h + 22, main.w - 160, 20);
  ctx.fillStyle = isSky ? '#141c28' : '#0f0b0a';
  ctx.fillRect(main.x + 150, main.y + main.h + 42, main.w - 300, 16);
  if (isSky) {
    ctx.fillStyle = '#101722';
    ctx.fillRect(main.x + 230, main.y + main.h + 58, main.w - 460, 16);
    ctx.fillRect(main.x + 310, main.y + main.h + 74, main.w - 620, 12);
    // Dangling pixel icicles & stalactites under Floating Sky Island!
    ctx.fillStyle = '#7d95b3';
    for (let ix = main.x + 48; ix < main.x + main.w - 48; ix += 56) {
      const h = ix % 112 === 0 ? 18 : 10;
      const tierDrop =
        ix > main.x + 160 && ix < main.x + main.w - 160 ? 42 : 22;
      ctx.fillRect(snap(ix), main.y + main.h + tierDrop, GRID, h);
    }
  }

  // Main deck body
  ctx.fillStyle = isSky ? '#2a3547' : '#221815';
  ctx.fillRect(main.x, main.y, main.w, main.h);

  // Crisp pixel stone/brick blocks matching Abakua texel scale
  for (let row = 0; row < 3; row++) {
    const ry = main.y + 12 + row * 14;
    const offset = row % 2 === 0 ? 6 : 24;
    for (let bx = main.x + offset; bx < main.x + main.w - 14; bx += 36) {
      ctx.fillStyle = isSky
        ? row % 2 === 0
          ? '#354359'
          : '#2e3b4f'
        : row % 2 === 0
          ? '#2e221e'
          : '#271d19';
      ctx.fillRect(bx, ry, 32, 10);
    }
  }

  // Crisp 2-tone snow top lip + brass trim
  ctx.fillStyle = SNOW_TOP;
  ctx.fillRect(main.x, main.y, main.w, 6);
  ctx.fillStyle = SNOW_SHADE;
  ctx.fillRect(main.x, main.y + 6, main.w, 2);
  ctx.fillStyle = BRASS;
  ctx.fillRect(main.x, main.y + 8, main.w, 3);

  // Brass ledge grab caps
  for (const ledge of stage.ledges) {
    const lx = ledge.side === -1 ? ledge.x : ledge.x - 14;
    ctx.fillStyle = BRASS;
    ctx.fillRect(lx, ledge.y, 14, 9);
    ctx.fillStyle = BRASS_HI;
    ctx.fillRect(lx + 3, ledge.y + 2, 8, 3);
  }

  // Subtle pixel fairy lights tucked under deck lip
  const bulbCount = Math.max(17, Math.round(stage.mainWidth / 46));
  for (let i = 0; i < bulbCount; i++) {
    const t = (i + 0.5) / bulbCount;
    const bx = snap(stage.mainLeft + t * stage.mainWidth);
    const by = snap(stage.mainFloorY + stage.mainThickness - 2);
    const color = RAINBOW_COLORS[i % RAINBOW_COLORS.length];
    const bright = (Math.floor(frame / 22) + i) % 3 !== 0;
    ctx.fillStyle = color;
    ctx.globalAlpha = bright ? 0.68 : 0.25;
    ctx.fillRect(bx - 2, by, GRID, GRID);
  }
  ctx.globalAlpha = 1;

  // Pass-through platforms (wood + snow + bolted brass brackets)
  for (const plat of platforms) {
    if (plat.solid) continue;
    const px = snap(plat.x);
    const py = snap(plat.y);
    ctx.fillStyle = isSky ? '#344156' : '#2c201b';
    ctx.fillRect(px, py, plat.w, plat.h);
    ctx.fillStyle = SNOW_TOP;
    ctx.fillRect(px, py, plat.w, 4);
    ctx.fillStyle = plat.motion ? BRASS_HI : BRASS;
    ctx.fillRect(px, py + 4, plat.w, 3);
    ctx.fillRect(px, py, 5, plat.h);
    ctx.fillRect(px + plat.w - 5, py, 5, plat.h);
  }
};

const drawForeground = (
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  frame: number,
) => {
  if (stage.isMovingTrain) {
    // Fast-whizzing dark foreground railway telegraph pole every ~2.3s!
    const poleCycle = 140;
    const phase = frame % poleCycle;
    if (phase < 16) {
      const px = snap(WORLD_W - (phase / 16) * (WORLD_W + 64));
      ctx.fillStyle = 'rgba(8, 10, 16, 0.58)';
      ctx.fillRect(px, 0, 14, WORLD_H);
      ctx.fillRect(px - 18, 68, 50, 8);
    }
    ctx.fillStyle = 'rgba(226, 236, 246, 0.45)';
    for (const f of FG_FLAKES) {
      const y = (f.y + frame * f.speed * 0.05) % WORLD_H;
      const x =
        (((f.x - frame * (9 + f.drift * 6)) % WORLD_W) + WORLD_W) % WORLD_W;
      ctx.fillRect(snap(x), snap(y), GRID, GRID);
    }
    return;
  }

  ctx.fillStyle = 'rgba(226, 236, 246, 0.3)';
  for (const f of FG_FLAKES) {
    const y = (f.y + frame * f.speed * 0.04) % WORLD_H;
    const x =
      (f.x + Math.sin(frame * 0.02 + f.drift * 5) * 24 + WORLD_W) % WORLD_W;
    ctx.fillRect(snap(x), snap(y), GRID, GRID);
  }
};

const drawWeaponProp = (
  ctx: CanvasRenderingContext2D,
  kind: WeaponKind,
  px: number,
) => {
  switch (kind) {
    case 'red_pen':
      drawPixelProp(ctx, RED_PEN_BLADE_PIXELS, px, -1, 0);
      break;
    case 'mega_pizza':
      drawPixelProp(ctx, PIZZA_PIXELS, px * 1.4, -1, -2);
      break;
    case 'laptop':
      drawPixelProp(ctx, CAN_PIXELS, px * 1.15, 0, 2);
      break;
    case 'cane':
      drawPixelProp(ctx, CANE_PIXELS, px * 1.1, 0, 0);
      break;
    case 'camera':
      drawPixelProp(ctx, CAMERA_PIXELS, px * 1.1, -1, -1.5);
      break;
    case 'books':
      drawPixelProp(ctx, BOOK_STACK_PIXELS, px * 1.05, -1, 1.5);
      break;
    case 'shot_glass':
      drawPixelProp(ctx, SHOT_GLASS_PIXELS, px * 1.1, 0, 0);
      break;
    case 'shotgun':
      drawPixelProp(ctx, SHOTGUN_PIXELS, px * 1.15, -1, -0.5);
      break;
    case 'cocoa':
      drawPixelProp(ctx, COCOA_MUG_PIXELS, px * 1.1, 0, 0);
      break;
    case 'terminal':
      drawPixelProp(ctx, TERMINAL_PIXELS, px * 1.05, -1, -2);
      break;
    case 'gavel':
      drawPixelProp(ctx, GAVEL_PIXELS, px * 1.25, 0, 0);
      break;
    default:
      drawPixelProp(ctx, PEN_PIXELS, px, 0, 0);
      break;
  }
};

// =========================================================================
// 3. FLOWING, TAPERED PIXEL-ART COMBAT SMEARS & ANIMATED FIGHTER RENDERER
// =========================================================================
const drawAttackVisual = (ctx: CanvasRenderingContext2D, p: PlayerRuntime) => {
  if ((p.state !== 'attack' && p.state !== 'counter') || !p.move) return;
  const move = p.move;
  const isActive =
    p.stateFrame >= move.startup &&
    p.stateFrame < move.startup + move.active + 3;
  if (!isActive && !move.isCounter && !move.isSlam) return;

  const progress = Math.min(
    1,
    Math.max(0, (p.stateFrame - move.startup) / Math.max(1, move.active)),
  );
  const eased = easeOutCubic(progress);
  const hx = p.x + move.hitbox.x * p.facing;
  const hy = p.y - FIGHTER_H * 0.5 + move.hitbox.y;

  ctx.save();

  switch (move.visual) {
    case 'nair_sword': {
      const cy = p.y - FIGHTER_H * 0.5;
      const r = move.hitbox.r + 10;
      const head = eased * Math.PI * 2.2;
      drawFlowRibbon(
        ctx,
        p.x,
        cy,
        r,
        head - 2.3,
        head,
        9,
        '#2482eb',
        '#ff2a1f',
      );
      break;
    }
    case 'nair_spin': {
      const cy = p.y - FIGHTER_H * 0.5;
      const r = move.hitbox.r + 5;
      const head = eased * Math.PI * 2.5;
      drawFlowRibbon(
        ctx,
        p.x,
        cy,
        r,
        head - 1.9,
        head,
        7,
        move.color,
        '#ffffff',
      );
      break;
    }
    case 'sword_slash':
    case 'dancing_blade': {
      const isBig = Boolean(move.isSmash);
      const cy = p.y - FIGHTER_H * 0.5 - 4;
      const cx = p.x + p.facing * 12;
      const r = move.hitbox.r + (isBig ? 16 : 10);
      // Flowing sweep from overhead through follow-through!
      const swingSpan = 2.4;
      const head =
        p.facing > 0
          ? -1.45 + eased * swingSpan
          : Math.PI + 1.45 - eased * swingSpan;
      const tail =
        p.facing > 0
          ? Math.max(-1.45, head - 1.6)
          : Math.min(Math.PI + 1.45, head + 1.6);
      drawFlowRibbon(
        ctx,
        cx,
        cy,
        r,
        tail,
        head,
        isBig ? 13 : 9,
        '#2482eb',
        '#ff2a1f',
      );
      break;
    }
    case 'sword_up':
    case 'dolphin_slash': {
      const cy = p.y - FIGHTER_H * 0.5 - 12;
      const r = move.hitbox.r + 8;
      const head = Math.PI * 1.1 + eased * Math.PI * 0.85;
      const tail = Math.max(Math.PI * 1.05, head - 1.5);
      drawFlowRibbon(
        ctx,
        p.x,
        cy,
        r,
        tail,
        head,
        move.isSmash ? 12 : 9,
        '#2482eb',
        '#ff2a1f',
      );
      if (move.visual === 'dolphin_slash') {
        drawPixelLine(
          ctx,
          p.x + p.facing * 6,
          p.y - 6,
          p.x + p.facing * 14,
          p.y - 84,
          6,
          '#ffffff',
        );
      }
      break;
    }
    case 'sword_down':
    case 'sword_spike': {
      const cy = p.y - FIGHTER_H * 0.5;
      if (move.visual === 'sword_spike') {
        const head = 0.14 * Math.PI + eased * 0.72 * Math.PI;
        drawFlowRibbon(
          ctx,
          p.x,
          cy + 12,
          44,
          Math.max(0.14 * Math.PI, head - 1.3),
          head,
          9,
          '#2482eb',
          '#ff2a1f',
        );
      } else {
        const dirs = move.backHitbox ? [-1, 1] : [p.facing];
        ctx.globalAlpha = Math.max(0.2, 0.9 - progress * 0.65);
        for (const d of dirs) {
          drawPixelLine(
            ctx,
            p.x + d * 14,
            cy + 16,
            p.x + d * (24 + eased * 54),
            cy + 14,
            6,
            '#2482eb',
          );
          drawPixelLine(
            ctx,
            p.x + d * 56,
            cy + 14,
            p.x + d * (58 + eased * 24),
            cy + 14,
            4,
            '#ff2a1f',
          );
        }
      }
      break;
    }
    case 'sword_thrust': {
      const cy = p.y - FIGHTER_H * 0.5 - 4;
      ctx.globalAlpha = Math.max(0.2, 0.92 - progress * 0.65);
      const reach = 28 + eased * 68;
      drawPixelLine(
        ctx,
        p.x + p.facing * 16,
        cy,
        p.x + p.facing * reach,
        cy,
        8,
        '#2482eb',
      );
      drawPixelLine(
        ctx,
        p.x + p.facing * Math.max(24, reach - 34),
        cy,
        p.x + p.facing * (reach + 6),
        cy,
        5,
        '#ff2a1f',
      );
      break;
    }
    case 'camera_flash': {
      ctx.globalAlpha = Math.max(0.14, 0.88 - progress * 0.78);
      const rad = move.hitbox.r * (0.45 + eased * 0.45);
      drawPixelArc(ctx, hx, hy, rad, 0, Math.PI * 2, 4, '#ffffff');
      drawPixelLine(
        ctx,
        hx - rad * 0.85,
        hy,
        hx + rad * 0.85,
        hy,
        4,
        '#ffcf3a',
      );
      drawPixelLine(
        ctx,
        hx,
        hy - rad * 0.85,
        hx,
        hy + rad * 0.85,
        4,
        '#ffcf3a',
      );
      break;
    }
    case 'self_buff':
    case 'steam_burst': {
      const cy = p.y - FIGHTER_H * 0.5;
      const rad = move.hitbox.r * (0.45 + eased * 0.48);
      ctx.globalAlpha = Math.max(0.15, 0.78 - progress * 0.65);
      drawPixelArc(ctx, p.x, cy, rad, 0, Math.PI * 2, 4, move.color);
      break;
    }
    case 'shotgun_blast': {
      const ox = p.x + p.facing * 24;
      const oy = p.y - FIGHTER_H * 0.54;
      ctx.globalAlpha = Math.max(0.1, 0.88 - progress * 0.85);
      drawPixelLine(ctx, ox, oy, ox + p.facing * 24, oy - 10, 4, '#ffcf3a');
      drawPixelLine(ctx, ox, oy, ox + p.facing * 28, oy, 4, '#ffffff');
      drawPixelLine(ctx, ox, oy, ox + p.facing * 24, oy + 10, 4, '#ffcf3a');
      break;
    }
    case 'jab': {
      ctx.globalAlpha = Math.max(0.15, 0.82 - progress * 0.7);
      drawPixelLine(
        ctx,
        p.x + p.facing * 18,
        hy,
        p.x + p.facing * (24 + eased * 32),
        hy,
        4,
        '#ffffff',
      );
      break;
    }
    case 'slash':
    case 'smash_side': {
      const isSmash = move.visual === 'smash_side';
      const cy = p.y - FIGHTER_H * 0.5 - 2;
      const cx = p.x + p.facing * 12;
      const r = move.hitbox.r + (isSmash ? 14 : 8);
      const head =
        p.facing > 0 ? -1.25 + eased * 2.25 : Math.PI + 1.25 - eased * 2.25;
      const tail =
        p.facing > 0
          ? Math.max(-1.25, head - 1.45)
          : Math.min(Math.PI + 1.25, head + 1.45);
      drawFlowRibbon(
        ctx,
        cx,
        cy,
        r,
        tail,
        head,
        isSmash ? 11 : 7,
        move.color,
        isSmash ? '#ffcf3a' : '#ffffff',
      );
      break;
    }
    case 'uppercut':
    case 'smash_up': {
      const isSmash = move.visual === 'smash_up';
      const cy = p.y - FIGHTER_H * 0.5 - 12;
      const r = move.hitbox.r + (isSmash ? 8 : 0);
      const head = Math.PI * 1.12 + eased * Math.PI * 0.78;
      drawFlowRibbon(
        ctx,
        p.x,
        cy,
        r,
        Math.max(Math.PI * 1.12, head - 1.4),
        head,
        isSmash ? 10 : 7,
        move.color,
        isSmash ? '#ffcf3a' : '#ffffff',
      );
      break;
    }
    case 'sweep': {
      ctx.globalAlpha = Math.max(0.18, 0.85 - progress * 0.68);
      drawPixelLine(
        ctx,
        p.x + p.facing * 12,
        p.y - 6,
        p.x + p.facing * (24 + eased * 42),
        p.y - 6,
        5,
        move.color,
      );
      break;
    }
    case 'smash_down': {
      ctx.globalAlpha = Math.max(0.18, 0.9 - progress * 0.72);
      const reach = Math.round(22 + eased * 54);
      for (const dir of [-1, 1]) {
        drawPixelLine(
          ctx,
          p.x + dir * 12,
          p.y - 8,
          p.x + dir * reach,
          p.y - 12,
          6,
          move.color,
        );
      }
      break;
    }
    case 'spike': {
      ctx.globalAlpha = Math.max(0.18, 0.9 - progress * 0.68);
      drawPixelLine(ctx, hx - 14, hy - 8, hx, hy + 14, 4, '#ffcf3a');
      drawPixelLine(ctx, hx + 14, hy - 8, hx, hy + 14, 4, '#ffcf3a');
      break;
    }
    case 'dash_fire':
    case 'dash_rush': {
      ctx.globalAlpha = 0.78;
      for (const dy of [-14, 0, 14]) {
        drawPixelLine(
          ctx,
          p.x - p.facing * 12,
          hy + dy,
          p.x - p.facing * 60,
          hy + dy,
          4,
          move.color,
        );
      }
      break;
    }
    case 'up_flame':
    case 'up_heli': {
      ctx.globalAlpha = 0.85;
      const spin = p.stateFrame * 0.6;
      if (move.visual === 'up_heli') {
        for (const offset of [0, Math.PI]) {
          const ox = p.x + Math.cos(spin + offset) * 40;
          const oy = p.y - FIGHTER_H * 0.5 + Math.sin(spin + offset) * 10;
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(spin + offset);
          drawPixelProp(ctx, PIZZA_PIXELS, 4, -2, -2);
          ctx.restore();
        }
      } else {
        for (const dx of [-10, 0, 10]) {
          drawPixelLine(
            ctx,
            p.x + dx,
            p.y - 6,
            p.x + dx,
            p.y + 32,
            4,
            move.color,
          );
        }
      }
      break;
    }
    case 'counter': {
      if (
        p.stateFrame >= move.startup &&
        p.stateFrame < move.startup + move.active
      ) {
        const cy = p.y - FIGHTER_H * 0.5;
        drawPixelArc(ctx, p.x, cy, 34, 0, Math.PI * 2, 4, move.color);
      }
      break;
    }
    case 'slam': {
      if (p.stateFrame >= move.startup) {
        ctx.globalAlpha = 0.78;
        for (const dx of [-16, 0, 16]) {
          drawPixelLine(
            ctx,
            p.x + dx,
            p.y - 44,
            p.x + dx,
            p.y - 8,
            4,
            '#ffcf3a',
          );
        }
      }
      break;
    }
    default:
      break;
  }

  ctx.restore();
};

const drawPlayer = (
  ctx: CanvasRenderingContext2D,
  p: PlayerRuntime,
  world: SmashWorld,
  platforms: Platform[],
  frame: number,
) => {
  if (p.stocks <= 0 || p.x < -4000) return;

  if (p.state === 'respawn') {
    ctx.fillStyle = '#e8eef5';
    ctx.fillRect(snap(p.x - 32), snap(p.y), 64, 6);
    ctx.fillStyle = p.slotColor;
    ctx.fillRect(snap(p.x - 24), snap(p.y + 6), 48, 4);
  }

  // Contact shadow tracking live moving platforms & train cars
  if (p.grounded || p.y < MAIN_FLOOR_Y + 40) {
    for (const plat of platforms) {
      if (p.x >= plat.x && p.x <= plat.x + plat.w && p.y <= plat.y + 6) {
        const height = plat.y - p.y;
        if (height >= -2 && height < 220) {
          const scale = Math.max(0.35, 1 - Math.max(0, height) / 220);
          const sw = snap(44 * scale);
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.44 * scale).toFixed(2)})`;
          ctx.fillRect(snap(p.x - sw / 2), snap(plat.y), sw, 6);
          break;
        }
      }
    }
  }

  // Flowing pixel-art smears behind/around fighter
  drawAttackVisual(ctx, p);

  // ---- Fluid Kinetic Abakua Animation (smooth shear, anticipation, snap-lunge, follow-through!) ----
  ctx.save();

  let ox = 0;
  let oy = 0;
  let scaleX = p.squashX;
  let scaleY = p.squashY;
  let skewX = 0;

  const isVictoryWinner = world.phase === 'finished' && world.winner === p.slot;

  if (isVictoryWinner) {
    oy = -Math.round(Math.abs(Math.sin(frame * 0.16)) * 12);
    scaleY *= 1 + Math.sin(frame * 0.32) * 0.06;
  } else if (world.hitstopFrames > 0 && p.state === 'hitstun') {
    ox = frame % 2 === 0 ? -3 : 3;
    oy = frame % 3 === 0 ? -2 : 2;
  } else if (p.state === 'idle') {
    const breath = Math.sin(p.animTime * 0.9);
    scaleY *= 1 + breath * 0.028;
    scaleX *= 1 - breath * 0.022;
  } else if (p.state === 'run') {
    // Fluid lean + rhythmic springy stride
    const stride = Math.sin(p.animTime * 1.45);
    oy = -Math.round(Math.abs(stride) * 5.5);
    skewX = -p.facing * 0.14;
    scaleX *= 1 + Math.abs(stride) * 0.05;
    scaleY *= 1 - Math.abs(stride) * 0.04;
  } else if (p.state === 'crouch') {
    scaleX *= 1.18;
    scaleY *= 0.72;
  } else if (p.state === 'wavedash') {
    const slideDir = Math.sign(p.vx || p.facing);
    scaleX *= 1.18;
    scaleY *= 0.8;
    skewX = -slideDir * 0.24;
  } else if (p.state === 'jumpsquat') {
    scaleX *= 1.2;
    scaleY *= 0.76;
  } else if (p.state === 'air') {
    // Expressive air stretch when rising, gentle horizontal spread when falling
    const velRatio = Math.max(-1, Math.min(1, p.vy / 650));
    scaleY *= 1 - velRatio * 0.08;
    scaleX *= 1 + velRatio * 0.06;
    skewX = -Math.max(-0.18, Math.min(0.18, p.vx / 1800));
  } else if (p.state === 'ledge') {
    oy = Math.round(Math.sin(frame * 0.14) * 2);
  } else if (p.state === 'smashcharge' || p.state === 'powercharge') {
    const ratio =
      p.state === 'powercharge'
        ? p.powerChargeFrames / 55
        : p.smashChargeFrames / 60;
    ox = -p.facing * Math.round(5 + ratio * 5) + (frame % 2 === 0 ? 2 : -2);
    scaleX *= 1.08 + ratio * 0.08;
    scaleY *= 0.9 - ratio * 0.06;
    skewX = p.facing * (0.14 + ratio * 0.12);
  } else if (p.state === 'stunned') {
    ox = frame % 4 < 2 ? -2 : 2;
    skewX = Math.sin(frame * 0.3) * 0.1;
  } else if (p.state === 'grab') {
    const reaching = p.stateFrame >= 4 && p.stateFrame <= 11;
    ox = p.facing * (reaching ? 11 : 3);
    skewX = -p.facing * (reaching ? 0.18 : 0.06);
  } else if (p.state === 'attack' && p.move) {
    const mv = p.move;
    const f = p.stateFrame;
    if (f < mv.startup) {
      // Smooth coiled anticipation pullback!
      const t = easeOutCubic(f / Math.max(1, mv.startup));
      ox = -p.facing * Math.round(t * (mv.isSmash ? 8 : 5));
      skewX = p.facing * t * (mv.isSmash ? 0.2 : 0.14);
      scaleX *= 1 - t * 0.08;
      scaleY *= 1 + t * 0.07;
    } else if (f < mv.startup + mv.active) {
      // Explosive snap-through lunge!
      const t = easeOutCubic((f - mv.startup) / Math.max(1, mv.active));
      const boost = mv.isSmash ? 14 : 9;
      ox = p.facing * Math.round(boost * (1 - t * 0.25));
      skewX = -p.facing * (mv.isSmash ? 0.26 : 0.18) * (1 - t * 0.35);
      scaleX *= 1 + (mv.isSmash ? 0.16 : 0.1) * (1 - t * 0.4);
      scaleY *= 1 - (mv.isSmash ? 0.1 : 0.06) * (1 - t * 0.4);
    } else {
      // Smooth follow-through settle back to neutral!
      const recT = (f - mv.startup - mv.active) / Math.max(1, mv.recovery);
      const decay = 1 - easeOutCubic(recT);
      ox = p.facing * Math.round(6 * decay);
      skewX = -p.facing * 0.1 * decay;
    }
  }

  ctx.translate(Math.round(p.x + ox), Math.round(p.y + oy));

  if (p.invulnFrames > 0) {
    ctx.globalAlpha =
      p.state === 'spotdodge' || p.state === 'roll' || p.state === 'airdodge'
        ? 0.5
        : frame % 6 < 3
          ? 0.55
          : 1;
  }

  let flipAngle =
    p.doubleJumpFlipFrames > 0
      ? p.facing * ((18 - p.doubleJumpFlipFrames) / 18) * Math.PI * 2
      : p.spinAngle;

  if (
    p.state === 'attack' &&
    p.move &&
    (p.move.visual === 'nair_spin' || p.move.visual === 'nair_sword') &&
    p.stateFrame >= p.move.startup
  ) {
    const t = (p.stateFrame - p.move.startup) / Math.max(1, p.move.active);
    flipAngle = p.facing * Math.min(1, t) * Math.PI * 2;
  }

  if (flipAngle !== 0) {
    ctx.translate(0, -FIGHTER_H * 0.5);
    ctx.rotate(flipAngle);
    ctx.translate(0, FIGHTER_H * 0.5);
  } else {
    if (skewX !== 0) {
      ctx.transform(1, 0, skewX, 1, 0, 0);
    }
    if (p.tilt !== 0) {
      ctx.rotate(p.tilt);
    }
  }

  ctx.scale(scaleX, scaleY);

  // Reserve ARMS_UP strictly for meaningful raised-arm moments (no awkward hand-wagging!)
  const armsUp =
    isVictoryWinner ||
    p.state === 'ledge' ||
    p.state === 'grab' ||
    (p.state === 'attack' &&
      Boolean(
        p.move &&
          (p.move.visual === 'self_buff' ||
            p.move.visual === 'uppercut' ||
            p.move.visual === 'smash_up' ||
            p.move.visual === 'sword_up' ||
            p.move.visual === 'dolphin_slash'),
      ));

  const deadEyes = p.state === 'shieldbreak' || p.state === 'stunned';
  const chargePulse =
    (p.state === 'smashcharge' || p.state === 'powercharge') && frame % 12 < 3
      ? p.state === 'powercharge'
        ? p.def.moves.powerNeutral.color
        : '#ffcf3a'
      : undefined;
  const flash = p.flashFrames > 0 ? p.flashColor : chargePulse;

  // Subtle motion-blur afterimage behind fast strikes & wavedashes!
  if (
    !flash &&
    p.invulnFrames === 0 &&
    (p.state === 'wavedash' ||
      (p.state === 'attack' &&
        p.move &&
        p.stateFrame >= p.move.startup &&
        p.stateFrame < p.move.startup + p.move.active &&
        (p.move.isSmash || Boolean(p.move.velocity))))
  ) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.translate(-p.facing * 10, 0);
    drawAbakuaFighter(ctx, p.def.org, FIGHTER_PX, p.facing, p.altPaletteIndex, {
      armsUp,
      flash: p.def.light,
    });
    ctx.restore();
  }

  // Subtle 1-texel dark drop silhouette behind fighter for crisp figure-ground contrast
  if (p.invulnFrames === 0 && !flash) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.translate(3, 3);
    drawAbakuaFighter(ctx, p.def.org, FIGHTER_PX, p.facing, p.altPaletteIndex, {
      armsUp,
      flash: '#050404',
    });
    ctx.restore();
  }

  drawAbakuaFighter(ctx, p.def.org, FIGHTER_PX, p.facing, p.altPaletteIndex, {
    armsUp,
    dead: deadEyes,
    blind: p.blindFrames > 0,
    flash,
  });

  // Sweeping animated Bodegaen weapon prop (smoothly arcs from cocked windup through follow-through!)
  const showProp =
    p.state === 'smashcharge' ||
    p.state === 'powercharge' ||
    (p.state === 'attack' &&
      p.move &&
      (p.move.isSmash ||
        p.move.visual.startsWith('sword') ||
        p.move.visual === 'dancing_blade' ||
        p.move.visual === 'dolphin_slash' ||
        p.move.visual === 'nair_sword' ||
        p.move.visual === 'self_buff' ||
        p.move.visual === 'camera_flash' ||
        p.move.visual === 'shotgun_blast'));

  if (showProp) {
    ctx.save();
    ctx.scale(p.facing, 1);
    if (
      (p.state === 'powercharge' ||
        (p.state === 'attack' && p.move?.id === 'powerNeutral')) &&
      p.def.id === 'backup'
    ) {
      ctx.translate(14, -52);
      drawPixelProp(ctx, FLOPPY_PIXELS, FIGHTER_PX, 0, 0);
    } else if (
      (p.state === 'powercharge' ||
        (p.state === 'attack' && p.move?.id === 'powerNeutral')) &&
      p.def.id === 'webkom'
    ) {
      ctx.translate(16, -24);
      drawPixelProp(ctx, CAN_PIXELS, FIGHTER_PX * 1.1, 0, 0);
    } else {
      let swingRot = 0.1;
      let wx = 18;
      let wy = -28;
      if (p.state === 'smashcharge' || p.state === 'powercharge') {
        swingRot = -1.45;
        wx = 10;
        wy = -34;
      } else if (p.state === 'attack' && p.move) {
        const f = p.stateFrame;
        if (f < p.move.startup) {
          const t = easeOutCubic(f / Math.max(1, p.move.startup));
          swingRot = -0.3 - t * 1.25;
          wx = 12;
          wy = -34;
        } else {
          const t = easeOutCubic(
            (f - p.move.startup) / Math.max(1, p.move.active + 2),
          );
          if (
            p.move.visual === 'sword_up' ||
            p.move.visual === 'dolphin_slash' ||
            p.move.visual === 'smash_up'
          ) {
            swingRot = -2.4 + t * 1.9;
            wx = 10;
            wy = -40;
          } else if (p.move.visual === 'sword_spike') {
            swingRot = 0.4 + t * 1.8;
            wx = 14;
            wy = -14;
          } else if (p.move.visual === 'sword_thrust') {
            swingRot = 0;
            wx = 18 + Math.round(t * 14);
            wy = -28;
          } else {
            swingRot = -1.55 + t * 2.55;
            wx = 18 + Math.round(Math.sin(t * Math.PI) * 8);
            wy = -28;
          }
        }
      }
      ctx.translate(wx, wy);
      ctx.rotate(swingRot);
      drawWeaponProp(ctx, p.def.weapon, FIGHTER_PX);
    }
    ctx.restore();
  }

  if (p.state === 'freefall') {
    ctx.globalAlpha = 0.4;
    drawAbakuaFighter(ctx, p.def.org, FIGHTER_PX, p.facing, p.altPaletteIndex, {
      flash: '#0f1423',
    });
  }

  ctx.restore();

  // ---- Status Pixel Icons ----
  if (p.burnFrames > 0) {
    const bob = Math.sin(frame * 0.3) * 3;
    drawBodegaIcon(ctx, 'burn', p.x + 22, p.y - FIGHTER_H + 10 + bob, 20);
  }
  if (p.overclockFrames > 0) {
    const bob = Math.sin(frame * 0.25) * 3;
    drawBodegaIcon(ctx, 'hotfix', p.x - 22, p.y - FIGHTER_H + 10 + bob, 20);
  }
  if (p.state === 'stunned' || p.state === 'shieldbreak') {
    const cy = p.y - FIGHTER_H - 10;
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.16 + (i * Math.PI * 2) / 3;
      const sx = snap(p.x + Math.cos(a) * 20);
      const sy = snap(cy + Math.sin(a) * 5);
      ctx.fillStyle = p.state === 'stunned' ? '#ffffff' : '#ffcf3a';
      ctx.fillRect(sx - 2, sy - 2, 6, 6);
    }
  }

  // ---- Crisp Pixel Shield Bubble ----
  if (p.state === 'shield') {
    const ratio = Math.max(0.28, p.shieldHp / p.shieldMax);
    const r = 38 * (0.45 + 0.55 * ratio);
    const cy = p.y - FIGHTER_H * 0.5;
    const isParryWindow = p.shieldUpFrames <= 7;

    ctx.save();
    drawPixelDisc(
      ctx,
      p.x,
      cy,
      r,
      isParryWindow ? 'rgba(255, 230, 110, 0.28)' : `${p.def.color}2e`,
    );
    drawPixelArc(
      ctx,
      p.x,
      cy,
      r,
      0,
      Math.PI * 2,
      isParryWindow ? 6 : 4,
      isParryWindow ? '#ffcf3a' : p.def.light,
    );
    if (ratio < 0.45) {
      drawPixelLine(
        ctx,
        p.x - r * 0.35,
        cy - r * 0.45,
        p.x - r * 0.1,
        cy + r * 0.2,
        3,
        '#ffffff',
      );
    }
    ctx.restore();
  }

  // ---- Crisp Pixel Player Tag + Rigge-Rune 4 Shotgun Shells ----
  ctx.save();
  const tagY = Math.round(p.y - FIGHTER_H - 22);
  const tagText =
    p.playerName.length > 9 ? `${p.playerName.slice(0, 8)}…` : p.playerName;
  ctx.font = 'bold 10px monospace';
  const tw = Math.max(26, Math.ceil(ctx.measureText(tagText).width) + 10);
  const hw = Math.round(tw / 2);
  ctx.fillStyle = p.slotColor;
  ctx.fillRect(Math.round(p.x - hw), tagY - 12, tw, 15);
  ctx.fillRect(Math.round(p.x - 3), tagY + 3, 6, 4);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(tagText, Math.round(p.x), tagY - 1);

  if (p.maxAmmo > 0) {
    const startX = Math.round(p.x - (p.maxAmmo * 7 - 3) / 2);
    const sy = tagY - 23;
    for (let i = 0; i < p.maxAmmo; i++) {
      const sx = startX + i * 7;
      const loaded = i < p.ammo;
      ctx.fillStyle = loaded ? '#c81917' : '#2a2220';
      ctx.fillRect(sx, sy, 4, 6);
      ctx.fillStyle = loaded ? '#ffcf3a' : '#4a403d';
      ctx.fillRect(sx, sy + 6, 4, 2);
    }
  }
  ctx.restore();
};

const drawProjectiles = (
  ctx: CanvasRenderingContext2D,
  projectiles: Projectile[],
) => {
  for (const pr of projectiles) {
    ctx.save();
    ctx.translate(Math.round(pr.x), Math.round(pr.y));
    ctx.rotate(pr.rotation);

    switch (pr.kind) {
      case 'can':
        drawPixelProp(ctx, CAN_PIXELS, PX, -1, 2);
        break;
      case 'pizza':
        drawPixelProp(ctx, PIZZA_PIXELS, PX * 1.2, -2, -2);
        break;
      case 'floppy':
        drawPixelProp(ctx, FLOPPY_PIXELS, PX, -2, -2);
        break;
      case 'book':
        drawPixelProp(ctx, BOOK_STACK_PIXELS, PX, -2, 1.5);
        break;
      case 'terminal':
        drawPixelProp(ctx, TERMINAL_PIXELS, PX, -1.5, -2);
        break;
      case 'gavel':
        drawPixelProp(ctx, GAVEL_PIXELS, PX, -4, 0);
        break;
      case 'cocoa':
        drawPixelProp(ctx, COCOA_MUG_PIXELS, PX * 1.1, -1.5, 0);
        break;
      case 'glass':
        drawPixelProp(ctx, SHOT_GLASS_PIXELS, PX * 1.1, -1, 0);
        break;
      case 'flash':
      case 'bullet':
      case 'pellet': {
        const w = snap(pr.radius * 2);
        const h = snap(pr.radius);
        ctx.fillStyle = pr.kind === 'flash' ? '#ffffff' : pr.color;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(
          -w / 4,
          -h / 4,
          Math.max(GRID, w / 2),
          Math.max(GRID, h / 2),
        );
        break;
      }
      default:
        drawPixelProp(ctx, PEN_PIXELS, PX, -2, 0);
        break;
    }
    ctx.restore();
  }
};

const drawKillSparks = (ctx: CanvasRenderingContext2D, world: SmashWorld) => {
  for (const ks of world.killSparks) {
    const t = ks.life / ks.maxLife;
    ctx.save();
    if (t > 0.55) {
      ctx.fillStyle = `rgba(18, 2, 6, ${((t - 0.55) * 1.1).toFixed(2)})`;
      ctx.fillRect(
        world.camera.x - WORLD_W,
        world.camera.y - WORLD_H,
        WORLD_W * 2,
        WORLD_H * 2,
      );
    }

    ctx.globalAlpha = Math.min(1, t * 1.6);
    const bolts = 7;
    for (let i = 0; i < bolts; i++) {
      const baseA = ks.angle + (i - 3) * 0.42;
      const len = (170 + (i % 2) * 115) * (1.2 - t * 0.35);
      const x1 = ks.x + Math.cos(baseA + 0.08) * len * 0.45;
      const y1 = ks.y + Math.sin(baseA + 0.08) * len * 0.45;
      const x2 = ks.x + Math.cos(baseA - 0.07) * len * 0.72;
      const y2 = ks.y + Math.sin(baseA - 0.07) * len * 0.72;
      const x3 = ks.x + Math.cos(baseA) * len;
      const y3 = ks.y + Math.sin(baseA) * len;
      const col = i % 2 === 0 ? '#ff2a1f' : '#ffcf3a';
      const w = i === 3 ? 10 * t : 6 * t;
      drawPixelLine(ctx, ks.x, ks.y, x1, y1, w, col);
      drawPixelLine(ctx, x1, y1, x2, y2, w, col);
      drawPixelLine(ctx, x2, y2, x3, y3, Math.max(GRID, w * 0.7), col);
    }

    const core = snap(22 * t);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(snap(ks.x - core), snap(ks.y - core), core * 2, core * 2);
    ctx.restore();
  }
};

const drawParticlesAndEffects = (
  ctx: CanvasRenderingContext2D,
  world: SmashWorld,
) => {
  for (const b of world.koBeams) {
    const t = b.life / b.maxLife;
    ctx.save();
    ctx.globalAlpha = t * 0.85;
    const reach = 540 * (1.15 - t * 0.35);
    for (let d = 0; d < reach; d += GRID * 3) {
      const half = snap((14 + d * 0.13) * t);
      const cx = b.x + Math.cos(b.angle) * d;
      const cy = b.y + Math.sin(b.angle) * d;
      const core = d < reach * 0.5;
      ctx.fillStyle = b.color;
      ctx.fillRect(snap(cx - half), snap(cy - half), half * 2, half * 2);
      if (core) {
        const c = Math.max(GRID, snap(half * 0.4));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(snap(cx - c), snap(cy - c), c * 2, c * 2);
      }
    }
    ctx.restore();
  }

  for (const pt of world.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (pt.shape === 'ghost' && pt.org && pt.facing) {
      ctx.globalAlpha = alpha * 0.35;
      ctx.translate(Math.round(pt.x), Math.round(pt.y));
      drawAbakuaFighter(
        ctx,
        pt.org,
        FIGHTER_PX,
        pt.facing,
        pt.altPaletteIndex ?? 0,
        { flash: pt.color },
      );
    } else if (pt.shape === 'ring') {
      drawPixelArc(ctx, pt.x, pt.y, pt.size, 0, Math.PI * 2, 4, pt.color);
    } else {
      const sz = Math.max(GRID, snap(pt.size * (0.45 + alpha * 0.55)));
      ctx.fillStyle = pt.color;
      ctx.fillRect(snap(pt.x - sz / 2), snap(pt.y - sz / 2), sz, sz);
    }
    ctx.restore();
  }

  for (const c of world.callouts) {
    const t = c.life / c.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 2);
    ctx.font = `900 ${Math.round(18 * c.scale)}px 'Courier New', monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0a080c';
    ctx.strokeText(c.text, Math.round(c.x), Math.round(c.y));
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
    ctx.restore();
  }
};

const drawOffscreenIndicators = (
  ctx: CanvasRenderingContext2D,
  world: SmashWorld,
) => {
  const { x: camX, y: camY, zoom } = world.camera;
  const halfW = WORLD_W / (2 * zoom);
  const halfH = WORLD_H / (2 * zoom);

  for (const p of world.players) {
    if (p.stocks <= 0 || p.x < -4000) continue;
    const screenX = (p.x - camX) * zoom + WORLD_W / 2;
    const screenY = (p.y - FIGHTER_H * 0.5 - camY) * zoom + WORLD_H / 2;

    const isOff =
      p.x < camX - halfW + 10 ||
      p.x > camX + halfW - 10 ||
      p.y - FIGHTER_H < camY - halfH + 10 ||
      p.y > camY + halfH - 10;

    if (!isOff) continue;

    const bx = Math.round(Math.max(46, Math.min(WORLD_W - 46, screenX)));
    const by = Math.round(Math.max(46, Math.min(WORLD_H - 46, screenY)));
    const angle = Math.atan2(screenY - by, screenX - bx);

    ctx.save();
    ctx.translate(bx, by);
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = p.slotColor;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(26 + i * GRID, -(3 - i) * GRID, GRID, (7 - i * 2) * GRID);
    }
    ctx.restore();

    ctx.fillStyle = '#151010';
    ctx.fillRect(-26, -26, 52, 52);
    ctx.strokeStyle = p.slotColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(-26, -26, 52, 52);

    ctx.save();
    ctx.translate(0, 14);
    drawAbakuaFighter(ctx, p.def.org, 2, p.facing, p.altPaletteIndex);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(p.damage)}%`, 0, 23);
    ctx.restore();
  }
};

const drawAnnouncement = (ctx: CanvasRenderingContext2D, world: SmashWorld) => {
  if (!world.lastAnnouncement || world.announcementTimer <= 0) return;

  const isBig =
    world.lastAnnouncement === 'KJØR!' ||
    world.lastAnnouncement === 'FERDIG!' ||
    world.lastAnnouncement === 'KO!';

  ctx.save();
  ctx.translate(WORLD_W / 2, WORLD_H * 0.34);
  const pop = Math.min(
    1,
    (60 - Math.min(60, world.announcementTimer)) * 0.1 + 0.85,
  );
  ctx.scale(pop, pop);

  ctx.font = `900 ${isBig ? 82 : 92}px 'Courier New', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#0b0807';
  ctx.strokeText(world.lastAnnouncement, 0, 0);

  ctx.fillStyle =
    world.lastAnnouncement === 'FERDIG!'
      ? '#ffcf3a'
      : world.lastAnnouncement === 'KO!'
        ? '#e21617'
        : '#f2f2f2';
  ctx.fillText(world.lastAnnouncement, 0, 0);
  ctx.restore();
};

export const renderWorld = (
  ctx: CanvasRenderingContext2D,
  world: SmashWorld,
) => {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);

  const stage = STAGES[world.mapId];
  const platforms = getStagePlatforms(stage, world.frame);
  drawBackdrop(ctx, stage, world.camera.x, world.frame);

  ctx.save();
  ctx.translate(
    WORLD_W / 2 + world.camera.shakeX,
    WORLD_H / 2 + world.camera.shakeY,
  );
  ctx.scale(world.camera.zoom, world.camera.zoom);
  ctx.translate(-world.camera.x, -world.camera.y);

  drawStage(ctx, stage, platforms, world.frame);
  drawKillSparks(ctx, world);
  drawProjectiles(ctx, world.projectiles);
  for (const pl of world.players) {
    drawPlayer(ctx, pl, world, platforms, world.frame);
  }
  drawParticlesAndEffects(ctx, world);

  ctx.restore();

  drawForeground(ctx, stage, world.frame);
  drawOffscreenIndicators(ctx, world);
  drawAnnouncement(ctx, world);
};

export const renderStagePreview = (
  ctx: CanvasRenderingContext2D,
  mapId: MapId,
) => {
  const world = createMatchWorld([], 'cpu', 'easy', 1, mapId);
  world.countdownFrames = 0;
  world.lastAnnouncement = '';
  world.camera.zoom = STAGES[mapId].minZoom + 0.1;
  world.camera.y = STAGES[mapId].mainFloorY - 130;
  renderWorld(ctx, world);
};

// Live animated pixel-art splash banner for the Bodega-bråk landing screen!
export const renderSplashBanner = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: number,
) => {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  // Muted twilight winter sky, crescent moon, stars & alpine peaks behind the Bodegaen deck
  ctx.fillStyle = '#0d1322';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#141e33';
  ctx.fillRect(0, Math.round(height * 0.45), width, height);

  // Crisp pixel stars & crescent moon
  ctx.fillStyle = 'rgba(206, 220, 240, 0.45)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(
      snap((i * 113 + 29) % width),
      snap(12 + ((i * 37) % 72)),
      3,
      3,
    );
  }
  drawPixelDisc(ctx, width - 92, 42, 16, 'rgba(214, 228, 244, 0.12)');
  drawPixelDisc(ctx, width - 92, 42, 10, '#dde7f5');
  drawPixelDisc(ctx, width - 86, 39, 9, '#0d1322');

  drawPixelPeak(
    ctx,
    width * 0.2,
    48,
    height,
    1.1,
    1.0,
    '#1a263c',
    '#131c2e',
    '#566985',
  );
  drawPixelPeak(
    ctx,
    width * 0.56,
    32,
    height,
    1.0,
    1.15,
    '#1e2c44',
    '#162033',
    '#617491',
  );
  drawPixelPeak(
    ctx,
    width * 0.86,
    56,
    height,
    1.0,
    0.9,
    '#1a263c',
    '#131c2e',
    '#566985',
  );

  const deckY = height - 42;
  drawPixelTree(ctx, 76, deckY, 3.5, true);
  drawPixelTree(ctx, width - 76, deckY, 3.5, true);

  // Snow-topped Bodegaen brick stage deck
  ctx.fillStyle = '#241916';
  ctx.fillRect(36, deckY, width - 72, 42);
  ctx.fillStyle = '#2f221d';
  for (let bx = 44; bx < width - 56; bx += 36) {
    ctx.fillRect(bx, deckY + 14, 30, 10);
  }
  ctx.fillStyle = SNOW_TOP;
  ctx.fillRect(36, deckY, width - 72, 6);
  ctx.fillStyle = BRASS;
  ctx.fillRect(36, deckY + 6, width - 72, 3);

  const cycle = (frame % 96) / 96;
  const rush = Math.max(0, Math.sin(cycle * Math.PI * 2)) ** 2;
  const hit = cycle > 0.2 && cycle < 0.36;
  const swing = Math.min(1, Math.max(0, (cycle - 0.12) / 0.16));
  const bob = (speed: number, phase: number) =>
    Math.abs(Math.sin(frame * speed + phase));
  const cast: {
    org: FighterId;
    x: number;
    lift: number;
    dir: 1 | -1;
    skew: number;
    weapon?: WeaponKind;
    rot?: number;
  }[] = [
    {
      org: 'hs',
      x: width * 0.2,
      lift: bob(0.07, 0) * 6,
      dir: 1,
      skew: -0.06,
      weapon: 'gavel',
      rot: -0.9 + Math.sin(frame * 0.07) * 0.35,
    },
    {
      org: 'arrkom',
      x: width * 0.3,
      lift: bob(0.09, 1) * 4,
      dir: 1,
      skew: -0.04,
      weapon: 'shotgun',
      rot: Math.sin(frame * 0.09) * 0.06,
    },
    {
      org: 'bedkom',
      x: width * 0.7,
      lift: bob(0.08, 2) * 4,
      dir: -1,
      skew: 0.05,
      weapon: 'mega_pizza',
      rot: -0.3 + Math.sin(frame * 0.08) * 0.25,
    },
    {
      org: 'koskom',
      x: width * 0.81,
      lift: 24 + Math.sin(frame * 0.06) * 10,
      dir: -1,
      skew: 0.06,
      weapon: 'cocoa',
      rot: 0.1,
    },
    {
      org: 'webkom',
      x: width * 0.58 - rush * 36 + (hit ? 10 : 0),
      lift: rush * 14,
      dir: -1,
      skew: hit ? -0.16 : 0.12,
      weapon: 'laptop',
      rot: -0.4,
    },
    {
      org: 'readme',
      x: width * 0.42 + rush * 36,
      lift: rush * 10,
      dir: 1,
      skew: -0.1 - rush * 0.08,
      weapon: 'red_pen',
      rot: -1.3 + swing * 2.2 * (cycle < 0.5 ? 1 : 0),
    },
  ];

  for (const f of cast) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    const shadow = snap(36 - f.lift * 0.5);
    ctx.fillRect(snap(f.x - shadow / 2), deckY, shadow, GRID);
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(deckY - f.lift));
    ctx.transform(1, 0, f.skew, 1, 0, 0);
    drawAbakuaFighter(ctx, f.org, PX, f.dir, 0);
    if (f.weapon) {
      ctx.scale(f.dir, 1);
      ctx.translate(18, -26);
      ctx.rotate(f.rot ?? 0);
      drawWeaponProp(ctx, f.weapon, PX);
    }
    ctx.restore();
  }

  if (hit) {
    const t = (cycle - 0.2) / 0.16;
    const cx = width * 0.5 + 8;
    const cy = deckY - 40;
    drawFlowRibbon(
      ctx,
      cx - 26,
      cy,
      38,
      -1.3,
      -1.3 + t * 2.3,
      9,
      '#2482eb',
      '#ff2a1f',
    );
    ctx.fillStyle = '#ffcf3a';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.3;
      const d = 14 + t * 44;
      const sz = t < 0.6 ? GRID * 2 : GRID;
      ctx.fillRect(
        snap(cx + Math.cos(a) * d),
        snap(cy + Math.sin(a) * d),
        sz,
        sz,
      );
    }
  }

  // Gentle falling snow across splash banner
  ctx.fillStyle = 'rgba(226, 236, 246, 0.45)';
  for (let i = 0; i < 20; i++) {
    const sx = (i * 97 + frame * 0.7) % width;
    const sy = (i * 53 + frame * 0.9) % height;
    ctx.fillRect(snap(sx), snap(sy), 3, 3);
  }
};
