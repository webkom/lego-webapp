import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import { APPROACH_MS, INTRO_MS, WINDUP_MS } from './fight';
import { ORGS, RAINBOW_COLORS } from './roster';
import {
  ARMS_UP,
  BARREL,
  BOOK_COLORS,
  BOOK_STACK_PIXELS,
  CAMERA_PIXELS,
  CAN_PIXELS,
  COUNTERS,
  FLOPPY_PIXELS,
  GOLD,
  ICONS,
  ICON_COLORS,
  OUTFITS,
  PEN_PIXELS,
  PIZZA_PIXELS,
  PROJECTILES,
  SCRIBBLE,
  SHOTGUN_PIXELS,
  SPECIALS,
  TERMINAL_PIXELS,
} from './sprites';
import type { Blow, Fight } from './fight';
import type { Pixels } from './sprites';

export const WALK_IN_MS = 1800;

const RECOIL_MS = 380;
const FALL_MS = 600;
const FLASH_MS = 110;
const DASH_MS = 250;
const SPECIAL_FLASH_MS = 450;
const CAST_MS = 450;
const WALK_MS = 300;
const SCRIBBLE_MS = 350;
const SCRIBBLE_FADE_MS = 1400;
const SIP_MS = 500;
const SHAKE_MS = 260;
const HEAL_GLOW_MS = 700;
const BURN_ICON_MS = 1100;
const MUZZLE_MS = 135;
const PAUSE_FADE_MS = 200;
const HAGLE_FLASH_MS = 160;
const PROC_FLASH_MS = 450;
const SHRED_MAX = 6;
const HAGLE_SHOTS = 5;
const FLOAT_S = 0.9;
const FLOAT_RISE = 28;
const MESH = 10;
const FONT = "'Courier New', monospace";
const SNOW = '#e8eef5';
const HIT_FLASH = '#ffffff';
const CRIT_FLASH = '#ff2a1f';
const HEAL_AURA = '#17c964';
const SHIELD_AURA = '#8fd3ff';
const FLAKES = 40;
const BULB_SPACING = 28;
const ORNAMENTS = [
  [-2, 3],
  [1, 5],
  [-1, 7],
  [2, 4],
  [0, 9],
];
const BRICK_SHADES = ['#1d1613', '#191311', '#22191a', '#151010', '#241a16'];
const GLOW_OFFSETS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const ARCS: Partial<Record<string, number>> = {
  book: 6,
  pen: 4,
  bullet: 0,
  cocoa: 9,
  glass: 8,
};
const PROCS = new Set(['pensum', 'hodeskudd', 'tredjestykke']);

const paletteOf = (org: string) => {
  const { color, dark, light, rainbow } = ORGS[org];
  const palette: Record<string, string> = {
    ...ABAKU_PALETTE,
    R: color,
    D: dark,
    S: light,
  };
  if (rainbow) {
    for (let i = 0; i < 12; i++) {
      palette[`R${i + 3}`] = RAINBOW_COLORS[Math.floor(i / 2)];
    }
  }
  return palette;
};

const PALETTES = Object.fromEntries(
  Object.keys(ORGS).map((org) => [org, paletteOf(org)]),
);

type Pose = {
  armsUp?: boolean;
  dead?: boolean;
  blind?: boolean;
  flash?: string;
};

export const drawFighter = (
  ctx: CanvasRenderingContext2D,
  org: string,
  px: number,
  dir: number,
  pose: Pose = {},
) => {
  const palette = PALETTES[org];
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
  for (const [c, r, w, h, color] of OUTFITS[org]) {
    dot(dir > 0 ? c : 16 - c - w, r, w, h, color);
  }
  if (pose.blind) dot(1, 5, 14, 3, '#4a2c17');
};

const clamp01 = (f: number) => Math.min(Math.max(f, 0), 1);
const easeOut = (f: number) => 1 - (1 - f) ** 2;
const easeIn = (f: number) => f * f;
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const between = (min: number, max: number) => min + Math.random() * (max - min);

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
};

type FloatText = {
  x: number;
  y: number;
  text: string;
  color?: string;
  size: number;
  age: number;
};

type Acting = {
  blow: Blow;
  since: number;
};

type Point = {
  x: number;
  y: number;
};

const drawPixels = (
  ctx: CanvasRenderingContext2D,
  pixels: Pixels,
  px: number,
  dir: number,
  ox = 0,
  oy = 0,
) => {
  for (const [c, r, w, h, color] of pixels) {
    ctx.fillStyle = color;
    ctx.fillRect(
      (dir > 0 ? c + ox : -ox - c - w) * px,
      (r + oy) * px,
      w * px,
      h * px,
    );
  }
};

const drawIcon = (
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
        cx - size / 2 + c * p,
        cy - size / 2 + r * p,
        p + 0.5,
        p + 0.5,
      );
    }
  });
};

const drawShotGlass = (ctx: CanvasRenderingContext2D, px: number) => {
  const cup = (top: number, bottom: number, half: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-half * px, top * px);
    ctx.lineTo(half * px, top * px);
    ctx.lineTo((half - 0.35) * px, bottom * px);
    ctx.lineTo(-(half - 0.35) * px, bottom * px);
    ctx.closePath();
    ctx.fill();
  };
  cup(-1.8, 1.4, 1.4, 'rgba(223, 232, 238, 0.85)');
  cup(-0.8, 0.9, 1.15, '#f67a0b');
  ctx.fillStyle = '#dfe8ee';
  ctx.fillRect(-px, px * 0.9, px * 2, px * 0.6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillRect(-px * 0.9, -px * 1.5, px * 0.3, px * 2);
};

const walkUp = (acting?: Acting) => {
  const special = acting?.blow.special;
  if (!acting || (special !== 'rodpenn' && special !== 'vedtak')) return 0;
  const back = (acting.blow.pauseMs ?? 0) - WALK_MS;
  if (acting.since < WALK_MS) return easeOut(acting.since / WALK_MS);
  if (acting.since < back) return 1;
  return clamp01(1 - (acting.since - back) / WALK_MS);
};

const gavelAngle = (since: number, pause: number) => {
  const strike = 1.35;
  if (since < WALK_MS) return lerp(0, -0.9, since / WALK_MS);
  if (since < CAST_MS) {
    return lerp(-0.9, strike, easeIn((since - WALK_MS) / (CAST_MS - WALK_MS)));
  }
  if (since < pause - WALK_MS) return strike;
  return lerp(strike, 0, clamp01((since - pause + WALK_MS) / WALK_MS));
};

const drawProp = (
  ctx: CanvasRenderingContext2D,
  { blow, since }: Acting,
  dir: number,
  px: number,
) => {
  const pause = blow.pauseMs ?? 0;
  const hold = (pixels: Pixels, x: number, y: number, rot = 0) => {
    ctx.save();
    ctx.translate(dir * x * px, y * px);
    ctx.rotate(dir * rot);
    drawPixels(ctx, pixels, px, dir);
    ctx.restore();
  };
  switch (blow.special) {
    case 'pizzapause':
      hold(PIZZA_PIXELS, 3, -9.5);
      break;
    case 'backup':
      if (since >= pause) break;
      hold(FLOPPY_PIXELS, 6, -16);
      ctx.fillStyle = '#0a0808';
      ctx.fillRect(-px * 5, -px * 20, px * 10, px * 1.6);
      ctx.fillStyle = HEAL_AURA;
      ctx.fillRect(
        -px * 4.7,
        -px * 19.7,
        px * 9.4 * clamp01(since / (pause * 0.7)),
        px,
      );
      break;
    case 'hotfix':
      if (since < pause) hold(CAN_PIXELS, 4, -7, -clamp01(since / 400) * 1.2);
      break;
    case 'blits':
      if (since >= pause * 0.6) break;
      hold(CAMERA_PIXELS, 4, -12.5);
      if (since >= 150) break;
      ctx.globalAlpha = 1 - since / 150;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * px * 8.5, -px * 11, px * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case 'lynkurs':
      hold(BOOK_STACK_PIXELS, 5, -5);
      break;
    case 'rodpenn':
      if (since < WALK_MS || since > WALK_MS + SCRIBBLE_MS) {
        hold(PEN_PIXELS, 6, -8);
      }
      break;
    case 'overforing':
      hold(TERMINAL_PIXELS, 6, -10);
      break;
    case 'vedtak':
      ctx.save();
      ctx.translate(dir * px * 5, -px * 9);
      ctx.rotate(dir * gavelAngle(since, pause));
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(-px * 0.5, -px * 12, px, px * 12);
      ctx.fillStyle = '#8a5a32';
      ctx.fillRect(-px * 3, -px * 15, px * 6, px * 3.5);
      ctx.fillStyle = GOLD;
      ctx.fillRect(-px * 2.2, -px * 15, px * 0.8, px * 3.5);
      ctx.fillRect(px * 1.4, -px * 15, px * 0.8, px * 3.5);
      ctx.restore();
  }
};

const pelletY = (blow: Blow, i: number, hit: boolean) =>
  Math.sin(blow.atMs * 0.37 + i * 2.1) * (hit ? 4 : 12);

const paintTree = (
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  px: number,
) => {
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - px, floorY - px * 2, px * 2, px * 2);
  for (let tier = 0; tier < 3; tier++) {
    for (let row = 0; row < 4; row++) {
      const half = px * Math.max(5 - tier - row, 0.5);
      ctx.fillStyle = row % 2 ? '#1f5c2e' : '#2f7a3a';
      ctx.fillRect(x - half, floorY - px * (3 + tier * 3 + row), half * 2, px);
    }
  }
  ctx.fillStyle = '#ffcf3a';
  ctx.fillRect(x - px / 2, floorY - px * 14, px, px * 2);
  ctx.fillRect(x - px * 1.5, floorY - px * 13.5, px * 3, px);
  ORNAMENTS.forEach(([dx, dy], i) => {
    ctx.fillStyle = RAINBOW_COLORS[(i * 2) % RAINBOW_COLORS.length];
    ctx.fillRect(x + dx * px, floorY - px * (dy + 2), px, px);
  });
};

export const paintWall = (
  width: number,
  height: number,
  floorY: number,
  px: number,
) => {
  const dpr = window.devicePixelRatio || 1;
  const wall = document.createElement('canvas');
  wall.width = width * dpr;
  wall.height = height * dpr;
  const ctx = wall.getContext('2d');
  if (!ctx) return wall;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#0b0807';
  ctx.fillRect(0, 0, width, height);
  const rowH = Math.max(14, height / 16);
  const brickW = rowH * 2.6;
  for (let row = 0; row * rowH < floorY; row++) {
    for (let x = row % 2 ? -brickW / 2 : 0; x < width; x += brickW) {
      ctx.fillStyle =
        BRICK_SHADES[Math.floor(Math.random() * BRICK_SHADES.length)];
      ctx.fillRect(x, row * rowH, brickW - 3, rowH - 3);
    }
  }
  ctx.fillStyle = '#1d1515';
  ctx.fillRect(0, floorY, width, height - floorY);
  paintTree(ctx, width * 0.09, floorY, px);
  paintTree(ctx, width * 0.91, floorY, px);
  ctx.fillStyle = SNOW;
  ctx.fillRect(0, floorY - 2, width, 4);
  for (const x of [0, width]) {
    ctx.beginPath();
    ctx.ellipse(x, floorY, width * 0.07, px * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return wall;
};

export const createPit = (
  canvas: HTMLCanvasElement,
  fight: Fight,
  orgs: [string, string],
  names: [string, string],
  abilities: [string, string],
) => {
  const never = () => [-Infinity, -Infinity];
  const ranged = fight.stats.map((stats) => stats.ranged);
  const maxHp = fight.stats.map((stats) => stats.maxHp);
  const hp = [...maxHp];
  const shownHp = [...maxHp];
  const shield = [0, 0];
  const grey = [0, 0];
  const shred = [0, 0];
  const count = [0, 0];
  const lungeAt = never();
  const recoilAt = never();
  const hitAt = never();
  const healAt = never();
  const burnAt = never();
  const procAt = never();
  const firingAt = never();
  const blastAt = never();
  const sipAt = never();
  const critHit = [false, false];
  const stunUntil = [0, 0];
  const blindUntil = [0, 0];
  const drunkUntil = [0, 0];
  const icons = [new Map<string, number>(), new Map<string, number>()];
  const casts: (Blow | undefined)[] = [undefined, undefined];
  const flakes = Array.from({ length: FLAKES }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: between(0.03, 0.08),
  }));
  let particles: Particle[] = [];
  let floats: FloatText[] = [];
  let impacts: { at: number; blow: Blow }[] = [];
  let pausing: Blow | undefined;
  let slamAt = -Infinity;
  let endedAt: number | undefined;
  let played = 0;
  let lastFrame = 0;
  let wall: HTMLCanvasElement | undefined;
  let size = { width: 0, height: 0, floorY: 0, px: 2, gap: 0, font: 16 };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = {
      width,
      height,
      floorY: height * 0.8,
      px: Math.max(2, Math.floor((height * 0.26) / 16)),
      gap: width * 0.14,
      font: Math.max(12, Math.min(16, width / 36)),
    };
    wall = paintWall(width, height, size.floorY, size.px);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const lightY = (x: number) =>
    size.height * 0.2 +
    Math.abs(Math.sin((x / size.width) * Math.PI * 4)) * size.height * 0.04;

  const standX = (side: number) =>
    size.width / 2 + (side === 0 ? -size.gap : size.gap);

  const chest = (side: number): Point => ({
    x: standX(side),
    y: size.floorY - size.px * 9,
  });

  const float = (side: number, text: string, color?: string, big = false) =>
    floats.push({
      x: standX(side) + between(-size.px * 5, size.px * 5),
      y: size.floorY - size.px * between(18, 23),
      text,
      color,
      size: big ? 1.4 : 1,
      age: 0,
    });

  const burst = (x: number, y: number, crit: boolean) => {
    for (let i = 0; i < (crit ? 22 : 10); i++) {
      const life = between(0.25, 0.6);
      particles.push({
        x,
        y,
        vx: between(-160, 160),
        vy: between(-220, -40),
        life,
        maxLife: life,
        size: between(1.5, crit ? 4 : 3),
        color: crit ? '#ffcf3a' : i % 2 ? '#f2f2f2' : '#8a7f72',
        gravity: 520,
      });
    }
  };

  const rise = (x: number, y: number, spread: number, color: string) => {
    for (let i = 0; i < 14; i++) {
      const life = between(0.5, 1);
      particles.push({
        x: x + between(-spread, spread),
        y: y - between(0, spread * 2),
        vx: 0,
        vy: between(-60, -20),
        life,
        maxLife: life,
        size: between(2, 4),
        color,
        gravity: 0,
      });
    }
  };

  const splash = (x: number, y: number, color: string) => {
    for (let i = 0; i < 18; i++) {
      const life = between(0.35, 0.7);
      particles.push({
        x,
        y,
        vx: between(-140, 140),
        vy: between(-200, -20),
        life,
        maxLife: life,
        size: between(2, 4.5),
        color,
        gravity: 520,
      });
    }
  };

  const coins = (from: Point, to: Point) => {
    const gravity = 500;
    for (let i = 0; i < 3; i++) {
      const life = between(0.45, 0.65);
      const bill = i === 1;
      particles.push({
        x: from.x + between(-size.px, size.px),
        y: from.y + between(-size.px, size.px),
        vx: (to.x - from.x) / life,
        vy: (to.y - from.y) / life - (gravity * life) / 2,
        life,
        maxLife: life,
        size: bill ? size.px * 1.6 : size.px,
        color: bill ? '#5cc98a' : '#ffcf3a',
        gravity,
      });
    }
  };

  const land = (blow: Blow, at: number) => {
    const { attacker, target } = blow;
    hp[target] = blow.hp;
    shield[target] = blow.shield;
    grey[target] = blow.grey;
    const damage = blow.physical + blow.magic + blow.true;
    if (blow.heal) float(target, `+${blow.heal}`, HEAL_AURA);
    if (damage <= 0) return;
    float(target, `-${damage}`, blow.crit ? '#ffcf3a' : '#f2f2f2', blow.crit);
    if (attacker === target) return;
    hitAt[target] = at;
    critHit[target] = blow.crit;
  };

  const startSpecial = (blow: Blow, special: string) => {
    const { attacker, target } = blow;
    const { floorY, px } = size;
    const dir = attacker === 0 ? 1 : -1;
    const own = chest(attacker);
    const ends = blow.atMs + (blow.pauseMs ?? 0) + (blow.durationMs ?? 0);
    casts[attacker] = blow;
    pausing = blow;
    if (blow.stunMs) {
      stunUntil[target] = blow.atMs + (blow.pauseMs ?? 0) + blow.stunMs;
    }
    if (blow.durationMs) icons[target].set(special, ends);
    if (blow.durationMs && special === 'kakao') blindUntil[target] = ends;
    if (blow.durationMs && special === 'shots') {
      drunkUntil[target] = ends;
      sipAt[target] = blow.atMs + CAST_MS;
    }
    if (!SPECIALS[special]?.impact) {
      land(blow, blow.atMs);
      if (special === 'backup') rise(own.x, floorY - px * 2, px * 6, HEAL_AURA);
      if (special === 'pizzapause') {
        rise(own.x, floorY - px * 2, px * 6, '#ffcf3a');
      }
      if (special === 'hotfix') splash(own.x, floorY - px * 8, '#ff7a1a');
      return;
    }
    impacts.push({ at: blow.atMs + CAST_MS, blow });
    if (special === 'vedtak') slamAt = blow.atMs + CAST_MS;
    if (special !== 'hagle') return;
    slamAt = blow.atMs;
    blastAt[attacker] = blow.atMs;
    for (const color of ['#6b6b6b', '#9a9a9a']) {
      rise(own.x + dir * px * (7 + BARREL), floorY - px * 6, px * 3, color);
    }
    for (let i = 0; i < 2; i++) {
      particles.push({
        x: own.x - dir * px * 2,
        y: floorY - px * 7,
        vx: -dir * between(60, 140),
        vy: between(-260, -160),
        life: 0.8,
        maxLife: 0.8,
        size: px * 0.9,
        color: '#c81917',
        gravity: 900,
      });
    }
  };

  const strike = (blow: Blow, at: number) => {
    const { floorY, px } = size;
    const foe = chest(1 - blow.attacker);
    const color = SPECIALS[blow.special ?? '']?.impact ?? HIT_FLASH;
    land(blow, at);
    if (blow.special === 'rodpenn') return;
    if (blow.special === 'hagle') {
      for (let i = 0; i < (blow.pellets ?? 0); i++) {
        burst(foe.x, foe.y + pelletY(blow, i, true) * px, blow.crit);
      }
      return;
    }
    if (blow.special !== 'vedtak') {
      splash(foe.x, floorY - px * 12, color);
      return;
    }
    burst(foe.x, floorY - px * 16, blow.crit);
    for (const edge of [-1, 1])
      splash(foe.x + edge * px * 8, floorY - px, color);
  };

  const play = (blow: Blow) => {
    const { attacker, target } = blow;
    const { floorY, px, gap } = size;
    const dir = attacker === 0 ? 1 : -1;
    const own = chest(attacker);
    const foe = chest(1 - attacker);
    const proc = PROCS.has(blow.passive ?? '') ? blow.passive : undefined;
    if (blow.count) count[attacker] = blow.count;
    if (blow.count && proc) procAt[attacker] = blow.atMs;
    if (blow.heal && blow.tick !== 'regen') {
      healAt[target] = blow.atMs;
      if (!blow.special) {
        rise(chest(target).x, floorY - px * 2, px * 5, HEAL_AURA);
      }
    }
    if (blow.passive === 'riggekassa' && !blow.miss) {
      shred[target] = Math.min(shred[target] + 1, SHRED_MAX);
    }
    if (blow.special) {
      startSpecial(blow, blow.special);
      return;
    }
    land(blow, blow.atMs);
    if (blow.tick === 'burn') {
      burnAt[target] = blow.atMs;
      rise(foe.x, floorY - px * 4, px * 4, '#ff7a1a');
    }
    if (blow.tick === 'kakao') rise(foe.x, floorY - px * 4, px * 4, '#7a4a2a');
    if (blow.tick === 'overforing' && target !== attacker) coins(foe, own);
    if (blow.tick === 'paparazzi') {
      splash(foe.x, floorY - px * 12, HIT_FLASH);
      float(target, 'blits');
    }
    if (blow.tick || attacker === target) return;
    if (blow.cancelled) {
      float(attacker, 'Avbrutt', '#bdbdbd');
      return;
    }
    if (!blow.book) lungeAt[attacker] = blow.atMs;
    if (blow.miss) {
      float(target, 'Bom', '#bdbdbd');
      return;
    }
    recoilAt[target] = blow.atMs;
    burst(foe.x, floorY - px * 10, blow.crit);
    if (orgs[attacker] === 'arrkom') {
      firingAt[attacker] = blow.atMs;
      rise(own.x + dir * (gap * 0.8 + px * 12), floorY - px * 7, px, '#8a8a8a');
    }
    if (blow.passive === 'bolt') splash(own.x, floorY - px * 14, HIT_FLASH);
    if (proc) float(target, proc);
  };

  const drawBar = (
    ctx: CanvasRenderingContext2D,
    side: number,
    x: number,
    w: number,
    h: number,
  ) => {
    const y = size.font;
    const flip = side === 1;
    const inner = w - 4;
    const fill = inner * clamp01(shownHp[side] / maxHp[side]);
    const stored = Math.min(inner * (grey[side] / maxHp[side]), inner - fill);
    const guard = Math.min(
      inner * (shield[side] / maxHp[side]),
      inner - fill - stored,
    );
    ctx.fillStyle = '#0a0808';
    ctx.fillRect(x, y, w, h);
    let from = flip ? x + w - 2 : x + 2;
    for (const [length, color] of [
      [fill, shownHp[side] / maxHp[side] > 0.175 ? '#c81917' : '#ff3b2f'],
      [stored, '#6b6b6b'],
      [guard, SHIELD_AURA],
    ] as const) {
      ctx.fillStyle = color;
      ctx.fillRect(flip ? from - length : from, y + 2, length, h - 4);
      from += flip ? -length : length;
    }
    ctx.strokeStyle = '#3a2a2a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.font = `700 ${size.font * 0.85}px ${FONT}`;
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#f2f2f2';
    ctx.fillText(`${names[side]} ${hp[side]}`, flip ? x + w : x, y + h + 4);
  };

  const drawProjectile = (
    ctx: CanvasRenderingContext2D,
    kind: string,
    attacker: number,
    f: number,
    seed: number,
  ) => {
    const { px } = size;
    const dir = attacker === 0 ? 1 : -1;
    const start = chest(attacker);
    const end = chest(1 - attacker);
    ctx.save();
    ctx.translate(
      lerp(start.x, end.x, f),
      start.y - Math.sin(Math.PI * f) * px * (ARCS[kind] ?? 3),
    );
    switch (kind) {
      case 'book':
        ctx.rotate(dir * f * Math.PI * 3);
        ctx.fillStyle = BOOK_COLORS[Math.floor(seed) % BOOK_COLORS.length];
        ctx.fillRect(-px * 2, -px * 1.5, px * 4, px * 3);
        ctx.fillStyle = '#f2f2f2';
        ctx.fillRect(-px * 1.5, -px * 1.5, px * 3.5, px * 0.6);
        break;
      case 'pen':
        ctx.rotate(dir * f * Math.PI * 4);
        ctx.fillStyle = '#c81917';
        ctx.fillRect(-px * 2.5, -px * 0.5, px * 4, px);
        ctx.fillStyle = '#f2f2f2';
        ctx.fillRect(px * 1.5, -px * 0.5, px, px);
        ctx.fillStyle = CRIT_FLASH;
        ctx.fillRect(px * 2.5, -px * 0.25, px * 0.6, px * 0.5);
        break;
      case 'bullet':
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#ffe08a';
        ctx.fillRect(dir > 0 ? -px * 6 : 0, -px * 0.25, px * 6, px * 0.5);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffcf3a';
        ctx.fillRect(-px * 0.75, -px * 0.5, px * 1.5, px);
        break;
      case 'cocoa':
        ctx.fillStyle = '#5a3a22';
        ctx.fillRect(-px * 1.5, -px * 1.5, px * 3, px * 3);
        ctx.fillStyle = '#c98a55';
        ctx.fillRect(-px, -px * 1.5, px * 2, px);
        ctx.fillStyle = 'rgba(242, 242, 242, 0.6)';
        ctx.fillRect(-px * 0.5, -px * 3, px * 0.6, px);
        break;
      case 'glass':
        ctx.rotate(dir * Math.sin(f * Math.PI) * 0.4);
        drawShotGlass(ctx, px);
        break;
      default:
        ctx.fillStyle = '#ffd696';
        ctx.fillRect(-px, -px / 2, px * 2, px);
    }
    ctx.restore();
  };

  const drawScribble = (
    ctx: CanvasRenderingContext2D,
    blow: Blow,
    since: number,
  ) => {
    const { floorY, px } = size;
    const x = standX(1 - blow.attacker);
    const marks = SCRIBBLE.map(([dx, dy]) => [x + dx * px, floorY - dy * px]);
    const shown = clamp01((since - WALK_MS) / SCRIBBLE_MS) * (marks.length - 1);
    const done = Math.floor(shown);
    const next = marks[Math.min(done + 1, marks.length - 1)];
    const tip = [
      lerp(marks[done][0], next[0], shown - done),
      lerp(marks[done][1], next[1], shown - done),
    ];
    ctx.globalAlpha = clamp01((SCRIBBLE_FADE_MS - since) / 400);
    ctx.strokeStyle = CRIT_FLASH;
    ctx.lineWidth = px * 0.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(marks[0][0], marks[0][1]);
    for (let i = 1; i <= done; i++) ctx.lineTo(marks[i][0], marks[i][1]);
    ctx.lineTo(tip[0], tip[1]);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (since < WALK_MS || shown >= marks.length - 1) return;
    ctx.save();
    ctx.translate(tip[0], tip[1]);
    ctx.rotate(blow.attacker === 0 ? -2.3 : -0.8);
    drawPixels(ctx, PEN_PIXELS, px, 1, -5.6, -0.5);
    ctx.restore();
  };

  const drawPellets = (
    ctx: CanvasRenderingContext2D,
    blow: Blow,
    since: number,
  ) => {
    const { width, floorY, px } = size;
    const dir = blow.attacker === 0 ? 1 : -1;
    const muzzleX = standX(blow.attacker) + dir * px * (7 + BARREL);
    const muzzleY = floorY - px * 6.6;
    const end = chest(1 - blow.attacker);
    const f = easeOut(since / CAST_MS);
    const tail = Math.max(f - 0.18, 0);
    for (let i = 0; i < HAGLE_SHOTS; i++) {
      const hit = i < (blow.pellets ?? 0);
      const toX = hit ? end.x : end.x + dir * width * 0.35;
      const toY = end.y + pelletY(blow, i, hit) * px;
      const x = lerp(muzzleX, toX, f);
      const y = lerp(muzzleY, toY, f);
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#ffe08a';
      ctx.lineWidth = px * 0.6;
      ctx.beginPath();
      ctx.moveTo(lerp(muzzleX, toX, tail), lerp(muzzleY, toY, tail));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = blow.crit && hit ? CRIT_FLASH : '#fff3c4';
      ctx.fillRect(x - px * 0.6, y - px * 0.6, px * 1.2, px * 1.2);
    }
  };

  const drawShotgun = (
    ctx: CanvasRenderingContext2D,
    side: number,
    dir: number,
    t: number,
    armsUp: boolean,
  ) => {
    const { px } = size;
    ctx.save();
    if (armsUp) {
      ctx.translate(dir * 7.5 * px, -9 * px);
      ctx.rotate((-dir * Math.PI) / 2);
      drawPixels(ctx, SHOTGUN_PIXELS, px, dir);
      ctx.restore();
      return;
    }
    ctx.translate(dir * 7 * px, -7 * px);
    drawPixels(ctx, SHOTGUN_PIXELS, px, dir);
    const mx = dir * BARREL * px;
    const my = px * 0.4;
    const blast = (t - blastAt[side]) / HAGLE_FLASH_MS;
    if (blast < 1) {
      const reach = px * 14 * (0.6 + 0.4 * (1 - blast));
      ctx.globalAlpha = 1 - blast;
      for (const [color, scale] of [
        ['#ff7a1a', 1],
        ['#ffcf3a', 0.65],
        ['#ffffff', 0.3],
      ] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + dir * reach * scale, my - px * 5 * scale);
        ctx.lineTo(mx + dir * reach * scale, my + px * 5 * scale);
        ctx.closePath();
        ctx.fill();
      }
    } else if (t - firingAt[side] < MUZZLE_MS) {
      for (const [color, radius] of [
        ['#ffcf3a', 1.6],
        ['#ffffff', 0.7],
      ] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(mx + dir * px, my, px * radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  const drawStatus = (
    ctx: CanvasRenderingContext2D,
    side: number,
    now: number,
    t: number,
  ) => {
    const { px } = size;
    const stunned = t < stunUntil[side];
    const status = [...icons[side]]
      .filter(([, until]) => t < until)
      .map(([icon]) => icon);
    if (t - burnAt[side] < BURN_ICON_MS) status.push('burn');
    if (shred[side]) status.push('shred');
    status.forEach((icon, i) =>
      drawIcon(
        ctx,
        icon,
        (i - (status.length - 1) / 2) * px * 4.5,
        -px * (stunned ? 22 : 20),
        px * 3.5,
      ),
    );
    ctx.fillStyle = '#bdbdbd';
    for (let i = 0; i < shred[side]; i++) {
      ctx.fillRect(
        (i - shred[side] / 2) * px * 1.2,
        -px * (stunned ? 19.5 : 17.5),
        px * 0.8,
        px * 0.8,
      );
    }
    const counter = COUNTERS[orgs[1 - side]];
    if (!counter) return;
    const proc = t - procAt[1 - side] < PROC_FLASH_MS;
    const lit = proc ? counter.every : count[1 - side] % counter.every;
    const pip = px * 1.6;
    const y = -px * (stunned ? 25.5 : 23.5);
    for (let i = 0; i < counter.every; i++) {
      const x = (i - (counter.every - 1) / 2) * px * 2.2 - pip / 2;
      ctx.fillStyle = '#0a0808';
      ctx.fillRect(x, y, pip, pip);
      if (i >= lit) continue;
      ctx.fillStyle =
        proc && Math.floor(now / 80) % 2 ? HIT_FLASH : counter.color;
      ctx.fillRect(x + px * 0.3, y + px * 0.3, pip - px * 0.6, pip - px * 0.6);
    }
  };

  const draw = (now: number, enteredMs: number, t: number) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const { width, height, floorY, px, gap, font } = size;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
    lastFrame = now;
    while (played < fight.script.length && fight.script[played].atMs <= t) {
      play(fight.script[played++]);
    }
    impacts = impacts.filter(({ at, blow }) => {
      if (at > t) return true;
      strike(blow, at);
      return false;
    });
    const winner = fight.winner();
    const over =
      winner !== undefined &&
      played === fight.script.length &&
      impacts.length === 0;
    if (over) endedAt ??= t;
    const endedMs = t - (endedAt ?? t);
    const shake = px * 2 * clamp01(1 - (t - slamAt) / SHAKE_MS);

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (t >= slamAt)
      ctx.translate(between(-shake, shake), between(-shake, shake));
    if (wall) ctx.drawImage(wall, 0, 0, width, height);

    const sway = Math.sin(now * 0.0021) * 0.04;
    ctx.fillStyle = 'rgba(255, 214, 150, 0.05)';
    ctx.beginPath();
    ctx.moveTo(width / 2 - 10, 18);
    ctx.lineTo(width / 2 + 10, 18);
    ctx.lineTo(width / 2 + width * (0.32 + sway), floorY);
    ctx.lineTo(width / 2 - width * (0.32 - sway), floorY);
    ctx.fill();
    ctx.fillStyle = '#ffd696';
    ctx.fillRect(width / 2 - 6, 8, 12, 10);

    ctx.strokeStyle = '#1c1715';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= width; x += BULB_SPACING / 2) {
      ctx.lineTo(x, lightY(x));
    }
    ctx.stroke();
    for (let x = BULB_SPACING / 2; x < width; x += BULB_SPACING) {
      const i = Math.round(x / BULB_SPACING);
      ctx.globalAlpha = Math.sin(now * 0.004 + i * 1.7) > -0.3 ? 1 : 0.35;
      ctx.fillStyle = RAINBOW_COLORS[i % RAINBOW_COLORS.length];
      ctx.fillRect(x - px / 2, lightY(x), px, px * 1.5);
    }
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = SNOW;
    flakes.forEach((flake, i) => {
      flake.y = (flake.y + flake.speed * dt) % 0.8;
      const drift = Math.sin(now * 0.001 + i) * 6;
      ctx.fillRect(flake.x * width + drift, flake.y * height, 2, 2);
    });
    ctx.globalAlpha = 1;

    for (let x = 0; x < width + 26; x += 26) {
      const r = 9 + ((x * 7) % 5);
      const bob = t > 0 ? Math.abs(Math.sin(now * 0.008 + x)) * 6 : 0;
      const y = height - r * 0.6 - bob;
      const headY = y - r * 1.4;
      ctx.fillStyle = '#070505';
      ctx.beginPath();
      ctx.arc(x, headY, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - r, y - r * 0.8, r * 2, r * 2);
      if ((x / 26) % 2) continue;
      ctx.fillStyle = '#c81917';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7, headY - r * 0.4);
      ctx.lineTo(x + r * 0.7, headY - r * 0.4);
      ctx.lineTo(x + r * 0.4, headY - r * 1.5);
      ctx.fill();
      ctx.fillStyle = SNOW;
      ctx.fillRect(x - r * 0.8, headY - r * 0.5, r * 1.6, r * 0.3);
      ctx.fillRect(x + r * 0.2, headY - r * 1.7, r * 0.4, r * 0.4);
    }

    const cageTop = height * 0.16;
    const cageInner = Math.min(gap + px * 19, width * 0.4);
    const cageDepth = Math.max(px * 5, width * 0.035);
    for (const sign of [-1, 1]) {
      const near = width / 2 + sign * cageInner;
      const left = Math.min(near, near + sign * cageDepth);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, cageTop, cageDepth, floorY - cageTop);
      ctx.clip();
      ctx.strokeStyle = 'rgba(200, 200, 200, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = cageTop - cageDepth; y < floorY; y += MESH) {
        ctx.moveTo(left, y);
        ctx.lineTo(left + cageDepth, y + cageDepth);
        ctx.moveTo(left, y + cageDepth);
        ctx.lineTo(left + cageDepth, y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(left - 2, cageTop, 4, floorY - cageTop);
      ctx.fillRect(left + cageDepth - 2, cageTop, 4, floorY - cageTop);
      ctx.fillRect(left - 2, cageTop - 2, cageDepth + 4, 4);
      ctx.fillRect(left - 2, floorY - 4, cageDepth + 4, 4);
    }

    const pauseLeft = pausing ? pausing.atMs + (pausing.pauseMs ?? 0) - t : 0;
    const pauseFade = pausing
      ? clamp01(
          Math.min(
            (t - pausing.atMs) / PAUSE_FADE_MS,
            pauseLeft / PAUSE_FADE_MS,
          ),
        )
      : 0;
    ctx.globalAlpha = 0.5 * pauseFade;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;

    const windups = [0, 1].map((side) =>
      winner === undefined
        ? clamp01(1 - (fight.swingAt(side) - t) / WINDUP_MS)
        : 0,
    );

    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1;
      const dead = over && side !== winner;
      const cast = casts[side];
      const castFor = (cast?.pauseMs ?? 0) + (cast?.durationMs ?? 0);
      const acting =
        cast && !dead && t - cast.atMs < castFor
          ? { blow: cast, since: t - cast.atMs }
          : undefined;
      const walkIn = clamp01(enteredMs / WALK_IN_MS);
      const back = !ranged[side] && ranged[1 - side] ? px * 12 : 0;
      const approach =
        orgs[side] === 'pr'
          ? clamp01((t - INTRO_MS + DASH_MS) / DASH_MS)
          : clamp01((t - INTRO_MS) / APPROACH_MS);
      const lunge = ranged[side]
        ? 0
        : Math.max(windups[side], 1 - (t - lungeAt[side]) / RECOIL_MS, 0);
      const recoil = clamp01(
        1 - (t - Math.max(recoilAt[side], blastAt[side])) / RECOIL_MS,
      );
      const walk = walkUp(acting);
      const off = width / 2 - dir * (width / 2 + px * 12);
      const x =
        lerp(off, standX(side) - dir * back * (1 - approach), easeOut(walkIn)) +
        dir *
          (gap * 0.8 * lunge - px * 4 * recoil + (2 * gap - px * 13) * walk);
      const walking =
        walkIn < 1 ||
        (back > 0 && approach > 0 && approach < 1) ||
        (walk > 0 && walk < 1);
      const bob = walking
        ? -Math.abs(Math.sin(now * 0.018)) * px * 1.5
        : Math.sin(now * 0.006 + side * 2) * px * 0.2;
      const drunk = !over && t < drunkUntil[side];
      const armsUp = over && !dead && Math.floor(now / 260) % 2 === 1;
      const healing = t - healAt[side] < HEAL_GLOW_MS;
      const aura = over
        ? undefined
        : healing
          ? HEAL_AURA
          : shield[side] > 0
            ? SHIELD_AURA
            : undefined;

      if (drunk && Math.random() < dt * 4) {
        particles.push({
          x: x + dir * px * 3,
          y: floorY - px * 12,
          vx: between(-10, 10),
          vy: between(-50, -30),
          life: 1,
          maxLife: 1,
          size: px * 0.8,
          color: 'rgba(242, 242, 242, 0.7)',
          gravity: 0,
        });
      }
      if (
        acting?.blow.special === 'hotfix' &&
        acting.since >= (acting.blow.pauseMs ?? 0) &&
        Math.random() < dt * 8
      ) {
        particles.push({
          x: x + between(-px * 5, px * 5),
          y: floorY - px * 15,
          vx: between(-30, 30),
          vy: between(-90, -40),
          life: 0.6,
          maxLife: 0.6,
          size: px * 0.7,
          color: SHIELD_AURA,
          gravity: 400,
        });
      }
      if (acting?.blow.special === 'pizzapause' && Math.random() < dt * 5) {
        particles.push({
          x: x + dir * px * 4,
          y: floorY - px * 7,
          vx: between(-20, 20),
          vy: between(-20, 0),
          life: 0.7,
          maxLife: 0.7,
          size: px * 0.6,
          color: Math.random() < 0.5 ? '#ffcf3a' : '#b5772f',
          gravity: 500,
        });
      }
      if (aura && Math.random() < dt * 12) {
        particles.push({
          x: x + between(-px * 7, px * 7),
          y: floorY - between(0, px * 16),
          vx: 0,
          vy: between(-70, -30),
          life: 0.6,
          maxLife: 0.6,
          size: between(px * 0.5, px),
          color: aura,
          gravity: 0,
        });
      }
      if (dead && orgs[side] === 'arrkom') {
        ctx.save();
        ctx.translate(standX(side) - dir * px * 5, floorY - px);
        drawPixels(ctx, SHOTGUN_PIXELS, px, dir);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(Math.round(x), floorY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(-px * 6, -2, px * 12, 4);
      if (dead) ctx.rotate(-dir * (Math.PI / 2) * clamp01(endedMs / FALL_MS));
      else if (drunk) ctx.rotate(Math.sin(now * 0.005 + side) * 0.1);
      ctx.translate(0, dead ? 0 : bob);
      if (aura) {
        ctx.globalAlpha = 0.55 + 0.3 * Math.sin(now * 0.008);
        for (const [ox, oy] of GLOW_OFFSETS) {
          ctx.save();
          ctx.translate(ox * 0.8 * px, oy * 0.8 * px);
          drawFighter(ctx, orgs[side], px, dir, { armsUp, flash: aura });
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      drawFighter(ctx, orgs[side], px, dir, {
        dead,
        armsUp,
        blind: !over && t < blindUntil[side],
        flash:
          t - hitAt[side] < FLASH_MS
            ? critHit[side]
              ? CRIT_FLASH
              : HIT_FLASH
            : undefined,
      });
      if (orgs[side] === 'arrkom' && !dead) {
        drawShotgun(ctx, side, dir, t, armsUp);
      }
      if (acting) drawProp(ctx, acting, dir, px);
      const sip = (t - sipAt[side]) / SIP_MS;
      if (!over && sip >= 0 && sip < 1) {
        ctx.save();
        ctx.translate(dir * px * 4, -px * 8);
        ctx.rotate(-dir * sip * 1.3);
        drawShotGlass(ctx, px * 0.7);
        ctx.restore();
      }
      if (!over && t < stunUntil[side]) {
        ctx.fillStyle = '#ffcf3a';
        for (let i = 0; i < 3; i++) {
          const angle = now * 0.006 + (i * Math.PI * 2) / 3;
          ctx.fillRect(
            Math.cos(angle) * px * 5 - px / 2,
            -px * 18 + Math.sin(angle) * px * 1.5,
            px,
            px,
          );
        }
      }
      if (!over) drawStatus(ctx, side, now, t);
      ctx.restore();
    }

    for (const side of [0, 1]) {
      const windup = windups[side];
      if (ranged[side] && windup > 0 && windup < 1) {
        drawProjectile(
          ctx,
          PROJECTILES[orgs[side]] ?? 'pellet',
          side,
          windup,
          fight.swingAt(side),
        );
      }
      const cast = casts[side];
      if (!cast) continue;
      const since = t - cast.atMs;
      const f = since / CAST_MS;
      if (cast.special === 'kakao' && f < 1) {
        drawProjectile(ctx, 'cocoa', side, f, cast.atMs);
      }
      if (cast.special === 'shots' && f < 1) {
        drawProjectile(ctx, 'glass', side, f, cast.atMs);
      }
      if (cast.special === 'hagle' && f < 1) drawPellets(ctx, cast, since);
      if (cast.special === 'rodpenn' && since < SCRIBBLE_FADE_MS) {
        drawScribble(ctx, cast, since);
      }
    }

    const blits = casts.find(
      (cast) => cast?.special === 'blits' && t - cast.atMs < SPECIAL_FLASH_MS,
    );
    if (blits) {
      ctx.globalAlpha = 0.85 * (1 - (t - blits.atMs) / SPECIAL_FLASH_MS);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    particles = particles.filter((p) => (p.life -= dt) > 0);
    for (const p of particles) {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = clamp01(p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    floats = floats.filter((f) => (f.age += dt) < FLOAT_S);
    for (const f of floats) {
      const y = f.y - f.age * FLOAT_RISE;
      ctx.globalAlpha = clamp01((FLOAT_S - f.age) * 2);
      if (!f.color) {
        drawIcon(ctx, f.text, f.x, y, font * 1.3);
        continue;
      }
      ctx.font = `900 ${font * f.size}px ${FONT}`;
      ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, y);
    }
    ctx.globalAlpha = 1;

    const named = SPECIALS[pausing?.special ?? ''];
    if (pausing && named && pauseFade > 0) {
      const pop = easeOut(clamp01((t - pausing.atMs) / PAUSE_FADE_MS));
      const x = standX(pausing.attacker);
      const y = floorY - px * 27;
      ctx.globalAlpha = 0.35 * pauseFade * (0.8 + 0.2 * Math.sin(now * 0.02));
      ctx.fillStyle = named.color;
      ctx.beginPath();
      ctx.arc(x, y, font * (1.6 + pop), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = pauseFade;
      drawIcon(ctx, pausing.special ?? '', x, y, font * (1.8 + 0.6 * pop));
      ctx.font = `900 ${font * 1.1}px ${FONT}`;
      ctx.strokeText(abilities[pausing.attacker], x, y - font * 3.3);
      ctx.fillStyle = named.color;
      ctx.fillText(abilities[pausing.attacker], x, y - font * 3.3);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    const barW = Math.min(width * 0.36, 260);
    const barH = Math.max(10, font * 0.75);
    for (const side of [0, 1]) {
      shownHp[side] += (hp[side] - shownHp[side]) * Math.min(dt * 8, 1);
      drawBar(ctx, side, side === 0 ? font : width - font - barW, barW, barH);
    }
    return over;
  };

  return { draw, dispose: () => observer.disconnect() };
};
