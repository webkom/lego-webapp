import { GOLD } from '../Bodegaen/sprites';
import type { Pixels } from '../Bodegaen/sprites';

export const GRID = 4;

const sprites = new Map<string, HTMLCanvasElement>();

export const drawCached = (
  ctx: CanvasRenderingContext2D,
  key: string,
  [x, y, w, h]: [number, number, number, number],
  scale: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) => {
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = w * scale;
    sprite.height = h * scale;
    const spriteCtx = sprite.getContext('2d');
    if (!spriteCtx) return;
    spriteCtx.scale(scale, scale);
    spriteCtx.translate(-x, -y);
    paint(spriteCtx);
    sprites.set(key, sprite);
  }
  ctx.drawImage(sprite, x, y, w, h);
};

export const GAVEL_PIXELS: Pixels = [
  [0, -0.5, 6, 1, '#6b4a2b'],
  [5, -2.8, 3, 5.5, '#8a5a32'],
  [5.6, -2.8, 1.8, 0.8, GOLD],
  [5.6, 1.9, 1.8, 0.8, GOLD],
];

export const COCOA_MUG_PIXELS: Pixels = [
  [0, -1.8, 3.4, 3.6, '#f2f2f2'],
  [0.4, -1.4, 2.6, 1, '#5a3a22'],
  [3.4, -0.8, 1, 2, '#f2f2f2'],
];

export const SHOT_GLASS_PIXELS: Pixels = [
  [0, -1.8, 2.6, 3.4, '#dfe8ee'],
  [0.3, -0.5, 2, 1.8, '#f67a0b'],
];

export const CANE_PIXELS: Pixels = [
  [0, -0.5, 8, 1, '#6b4a2b'],
  [7, -2, 1.2, 2, '#8a5a32'],
  [5.8, -2.2, 2.2, 0.9, '#8a5a32'],
];

export const RED_PEN_BLADE_PIXELS: Pixels = [
  [0, -0.5, 2, 1, '#2482eb'],
  [2, -1.6, 0.8, 3.2, '#ffcf3a'],
  [2.8, -0.6, 7.5, 1.2, '#f2f2f2'],
  [2.8, -0.25, 7.5, 0.5, '#c81917'],
  [10.3, -0.5, 1.6, 1, '#ff2a1f'],
];

export const snap = (n: number) => Math.round(n / GRID) * GRID;
export const easeOutCubic = (t: number) =>
  1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const drawPixelProp = (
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
export const drawPixelDisc = (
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
export const drawFlowRibbon = (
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

export const drawPixelArc = (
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

export const drawPixelLine = (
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

// The AbaSmash mark: a disc split by an off-centre cross
export const drawOrbMark = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  cell: number,
  color: string,
  light: string,
  gap: string | null,
) => {
  const n = Math.round(radius / cell);
  for (let gy = -n; gy <= n; gy++) {
    for (let gx = -n; gx <= n; gx++) {
      if (gx * gx + gy * gy > (n + 0.35) ** 2) continue;
      const u = gx / n;
      const v = gy / n;
      const cut = (u > -0.62 && u < -0.2) || (v > 0.12 && v < 0.38);
      const fill = cut ? gap : u + v < -0.35 ? light : color;
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(
        cx + gx * cell - cell / 2,
        cy + gy * cell - cell / 2,
        cell + 0.6,
        cell + 0.6,
      );
    }
  }
};
