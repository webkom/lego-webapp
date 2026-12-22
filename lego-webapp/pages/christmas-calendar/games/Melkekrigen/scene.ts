import { runLoop } from '../engine/loop';

export const DETAIL = 3;

const MIN_FRAME = 0.012;
const MEASURE_EVERY_MS = 250;

/** Like runLoop, but rests while the canvas is out of sight and never goes above 60 frames */
export const runScene = (
  canvas: HTMLCanvasElement,
  onFrame: (dt: number, now: number) => void,
) => {
  let visible = true;
  let waited = 0;
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
  });
  observer.observe(canvas);
  const stop = runLoop((dt, now) => {
    waited += dt;
    if (!visible || waited < MIN_FRAME) return;
    onFrame(Math.min(0.05, waited), now);
    waited = 0;
  });
  return () => {
    stop();
    observer.disconnect();
  };
};

const sizes = new WeakMap<HTMLCanvasElement, { at: number; ratio: number }>();

/** Sizes the canvas to its element, in small scene pixels that are drawn at a higher detail so text stays readable */
export const startScene = (
  canvas: HTMLCanvasElement,
  minW: number,
  minH: number,
) => {
  const at = performance.now();
  let size = sizes.get(canvas);
  if (!size || at - size.at > MEASURE_EVERY_MS) {
    size = {
      at,
      ratio: canvas.clientWidth / Math.max(1, canvas.clientHeight),
    };
    sizes.set(canvas, size);
  }
  const { ratio } = size;
  const h = Math.round(Math.max(minH, minW / Math.max(0.1, ratio)));
  const w = Math.max(1, Math.round(h * ratio));
  if (canvas.width !== w * DETAIL || canvas.height !== h * DETAIL) {
    canvas.width = w * DETAIL;
    canvas.height = h * DETAIL;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return { ctx, w, h };
};

type Layer = { key: string; canvas: HTMLCanvasElement };

/** Keeps a drawing, and only draws it again when the key changes */
export const createLayer = (w: number, h: number) => {
  const layer: Layer = { key: '', canvas: document.createElement('canvas') };
  return (key: string, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (layer.key !== key) {
      layer.key = key;
      layer.canvas.width = w * DETAIL;
      layer.canvas.height = h * DETAIL;
      const ctx = layer.canvas.getContext('2d')!;
      ctx.scale(DETAIL, DETAIL);
      ctx.imageSmoothingEnabled = false;
      draw(ctx);
    }
    return layer.canvas;
  };
};

const urls = new WeakMap<HTMLCanvasElement, string>();

/** The sprite as an image address, made once */
export const urlOf = (sprite: HTMLCanvasElement) => {
  const known = urls.get(sprite);
  if (known) return known;
  const url = sprite.toDataURL();
  urls.set(sprite, url);
  return url;
};

export const drawFir = (
  ctx: CanvasRenderingContext2D,
  x: number,
  bottom: number,
  size: number,
) => {
  for (let i = 0; i < size; i++) {
    const half = Math.floor((i % 6) + i / 3);
    ctx.fillStyle = i % 6 < 2 ? '#dfe9f5' : '#1d4a42';
    ctx.fillRect(x - half, bottom - size + i, half * 2 + 1, 1);
  }
};

export const say = (
  ctx: CanvasRenderingContext2D,
  text: string,
  wantedX: number,
  y: number,
  color = '#ffffff',
) => {
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'left';
  const w = Math.ceil(ctx.measureText(text).width) + 6;
  const right = ctx.canvas.width / DETAIL - w - 2;
  const x = Math.max(2, Math.min(right, wantedX));
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 11);
  ctx.fillRect(Math.min(x + w - 5, wantedX + 4), y + 11, 3, 3);
  ctx.fillStyle = '#1a2036';
  ctx.fillText(text, x + 3, y + 8.5);
};

export const bucket = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  ctx.fillStyle = '#8fa3b8';
  ctx.fillRect(x, y, 7, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y - 1, 7, 2);
};
