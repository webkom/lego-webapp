import { clamp } from './math';
import type { Vec } from './math';

export type View = {
  ctx: CanvasRenderingContext2D;
  scale: number;
  cx: number;
  cy: number;
};

/** Clears the canvas and points the camera, without showing the outside of the world */
export const startFrame = (
  canvas: HTMLCanvasElement,
  viewW: number,
  center: Vec,
  world: { w: number; h: number },
): View => {
  const ctx = canvas.getContext('2d')!;
  const scale = canvas.width / viewW;
  const viewH = canvas.height / scale;
  const cx = clamp(center.x, viewW / 2, world.w - viewW / 2);
  const cy = clamp(center.y, viewH / 2, world.h - viewH / 2);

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
  return { ctx, scale, cx, cy };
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
