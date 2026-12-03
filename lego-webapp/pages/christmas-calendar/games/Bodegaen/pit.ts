import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import { APPROACH_MS, INTRO_MS, WINDUP_MS } from './fight';
import { ORGS, RAINBOW_COLORS } from './roster';
import type { Blow, Fight } from './fight';

export const WALK_IN_MS = 1800;

const RECOIL_MS = 380;
const FALL_MS = 600;
const FLASH_MS = 110;
const DASH_MS = 250;
const BLITS_FLASH_MS = 450;
const FLOAT_S = 0.9;
const FLOAT_RISE = 28;
const MESH = 10;
const FONT = 'Inter, sans-serif';
const GOLD = '#c9a227';
const SNOW = '#e8eef5';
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

const ARMS_UP = [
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

type Pixels = [number, number, number, number, string][];

const OUTFITS: Record<string, Pixels> = {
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
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const between = (min: number, max: number) => min + Math.random() * (max - min);

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
};

type FloatText = {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  age: number;
};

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

const paintWall = (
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
  const ranged = fight.stats.map((stats) => stats.ranged);
  const maxHp = fight.stats.map((stats) => stats.maxHp);
  const hp = [...maxHp];
  const shownHp = [...maxHp];
  const shield = [0, 0];
  const grey = [0, 0];
  const lungeAt = [-Infinity, -Infinity];
  const hitAt = [-Infinity, -Infinity];
  const critHit = [false, false];
  const stunUntil = [0, 0];
  const blindUntil = [0, 0];
  const drunkUntil = [0, 0];
  const flakes = Array.from({ length: FLAKES }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: between(0.03, 0.08),
  }));
  let particles: Particle[] = [];
  let floats: FloatText[] = [];
  let cast: Blow | undefined;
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

  const float = (side: number, text: string, color: string, big = false) =>
    floats.push({
      x: standX(side) + between(-size.px * 5, size.px * 5),
      y: size.floorY - size.px * between(18, 23),
      text,
      color,
      size: big ? 1.4 : 1,
      age: 0,
    });

  const burst = (side: number, crit: boolean) => {
    for (let i = 0; i < (crit ? 22 : 10); i++) {
      particles.push({
        x: standX(side),
        y: size.floorY - size.px * 10,
        vx: between(-160, 160),
        vy: between(-220, -40),
        life: between(0.25, 0.6),
        color: crit ? '#ffcf3a' : i % 2 ? '#f2f2f2' : '#8a7f72',
      });
    }
  };

  const play = (blow: Blow) => {
    const { attacker, target } = blow;
    hp[target] = blow.hp;
    shield[target] = blow.shield;
    grey[target] = blow.grey;
    const damage = blow.physical + blow.magic + blow.true;
    const swing = !blow.special && !blow.tick && !blow.book;
    if (blow.special) {
      cast = blow;
      const after = blow.atMs + (blow.pauseMs ?? 0);
      if (blow.stunMs) stunUntil[target] = after + blow.stunMs;
      if (blow.special === 'kakao') {
        blindUntil[target] = after + (blow.durationMs ?? 0);
      }
      if (blow.special === 'shots') {
        drunkUntil[target] = after + (blow.durationMs ?? 0);
      }
    }
    if (attacker !== target && swing) lungeAt[attacker] = blow.atMs;
    if (blow.cancelled) float(attacker, 'Avbrutt', '#bdbdbd');
    if (blow.miss) float(target, 'Bom', '#bdbdbd');
    if (blow.heal) float(target, `+${blow.heal}`, '#17c964');
    if (damage <= 0) return;
    float(target, `-${damage}`, blow.crit ? '#ffcf3a' : '#f2f2f2', blow.crit);
    if (attacker === target) return;
    hitAt[target] = blow.atMs;
    critHit[target] = blow.crit;
    burst(target, blow.crit);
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
      [fill, '#c81917'],
      [stored, '#6b6b6b'],
      [guard, '#8fd3ff'],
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

  const draw = (now: number, enteredMs: number, t: number) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height, floorY, px, gap, font } = size;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
    lastFrame = now;
    while (played < fight.script.length && fight.script[played].atMs <= t) {
      play(fight.script[played++]);
    }
    const winner = fight.winner();
    const over = winner !== undefined && played === fight.script.length;
    const endedMs = t - (fight.script.at(-1)?.atMs ?? 0);

    ctx.clearRect(0, 0, width, height);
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

    const pausing =
      cast && t < cast.atMs + (cast.pauseMs ?? 0) ? cast : undefined;
    if (pausing) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(0, 0, width, height);
    }

    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1;
      const dead = over && side !== winner;
      const walkIn = clamp01(enteredMs / WALK_IN_MS);
      const back = !ranged[side] && ranged[1 - side] ? px * 12 : 0;
      const approach =
        orgs[side] === 'pr'
          ? clamp01((t - INTRO_MS + DASH_MS) / DASH_MS)
          : clamp01((t - INTRO_MS) / APPROACH_MS);
      const windup = over
        ? 0
        : clamp01(1 - (fight.swingAt(side) - t) / WINDUP_MS);
      const lunge = ranged[side]
        ? 0
        : Math.max(windup, 1 - (t - lungeAt[side]) / RECOIL_MS, 0);
      const recoil = clamp01(1 - (t - hitAt[side]) / RECOIL_MS);
      const off = width / 2 - dir * (width / 2 + px * 12);
      const x =
        lerp(off, standX(side) - dir * back * (1 - approach), easeOut(walkIn)) +
        dir * (gap * 0.8 * lunge - px * 4 * recoil);
      const walking = walkIn < 1 || (back > 0 && approach > 0 && approach < 1);
      const bob = walking
        ? -Math.abs(Math.sin(now * 0.018)) * px * 1.5
        : Math.sin(now * 0.006 + side * 2) * px * 0.2;

      if (ranged[side] && windup > 0 && windup < 1) {
        ctx.fillStyle = ORGS[orgs[side]].light;
        ctx.fillRect(
          lerp(standX(side), standX(1 - side), windup) - px,
          floorY - px * 9 - Math.sin(Math.PI * windup) * px * 4,
          px * 2,
          px * 2,
        );
      }

      ctx.save();
      ctx.translate(Math.round(x), floorY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(-px * 6, -2, px * 12, 4);
      if (dead) ctx.rotate(-dir * (Math.PI / 2) * clamp01(endedMs / FALL_MS));
      else if (t < drunkUntil[side]) ctx.rotate(Math.sin(now * 0.005) * 0.1);
      ctx.translate(0, dead ? 0 : bob);
      drawFighter(ctx, orgs[side], px, dir, {
        dead,
        armsUp: over && !dead && Math.floor(now / 260) % 2 === 1,
        blind: !over && t < blindUntil[side],
        flash:
          t - hitAt[side] < FLASH_MS
            ? critHit[side]
              ? '#ff2a1f'
              : '#ffffff'
            : undefined,
      });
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
      ctx.restore();
    }

    if (cast?.special === 'blits' && t - cast.atMs < BLITS_FLASH_MS) {
      ctx.globalAlpha = 0.85 * (1 - (t - cast.atMs) / BLITS_FLASH_MS);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    particles = particles.filter((p) => (p.life -= dt) > 0);
    for (const p of particles) {
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = clamp01(p.life * 3);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    floats = floats.filter((f) => (f.age += dt) < FLOAT_S);
    for (const f of floats) {
      ctx.globalAlpha = clamp01((FLOAT_S - f.age) * 2);
      ctx.font = `900 ${font * f.size}px ${FONT}`;
      ctx.strokeText(f.text, f.x, f.y - f.age * FLOAT_RISE);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - f.age * FLOAT_RISE);
    }
    ctx.globalAlpha = 1;
    if (pausing) {
      const x = standX(pausing.attacker);
      ctx.font = `900 ${font * 1.2}px ${FONT}`;
      ctx.strokeText(abilities[pausing.attacker], x, floorY - px * 29);
      ctx.fillStyle = ORGS[orgs[pausing.attacker]].light;
      ctx.fillText(abilities[pausing.attacker], x, floorY - px * 29);
    }

    const barW = Math.min(width * 0.36, 260);
    const barH = Math.max(10, font * 0.75);
    for (const side of [0, 1]) {
      shownHp[side] += (hp[side] - shownHp[side]) * Math.min(dt * 8, 1);
      drawBar(ctx, side, side === 0 ? font : width - font - barW, barW, barH);
    }
  };

  return { draw, dispose: () => observer.disconnect() };
};
