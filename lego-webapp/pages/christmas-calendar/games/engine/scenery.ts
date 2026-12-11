import { mulberry } from './math';

const random = mulberry(1224);
/** As fractions of the world, so they cover it whatever its size */
const SNOW_DOTS = Array.from({ length: 500 }, () => ({
  x: random(),
  y: random(),
}));

export const drawSnow = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) => {
  ctx.fillStyle = '#eef3f8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#dbe5ef';
  SNOW_DOTS.forEach((d) => ctx.fillRect(d.x * w, d.y * h, 4, 2));
};

export const drawTree = (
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

export const drawBar = (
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
