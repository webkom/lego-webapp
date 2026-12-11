import { useEffect, useRef } from 'react';
import { runLoop } from '../engine/loop';
import { mulberry } from '../engine/math';
import { drawTree } from '../engine/scenery';
import { paint } from '../engine/sprites';
import styles from './JuleRts.module.css';
import { FACTIONS, FACTION_IDS } from './factions';
import { LOGS, SPRITES } from './sprites';
import type { Sprite } from './sprites';

// Everything is placed around the middle of a scene with this height
const HEIGHT = 320;
const WIDTH = 1300;

const random = mulberry(24);
const scatter = (count: number) =>
  Array.from({ length: count }, () => ({
    x: (random() - 0.5) * WIDTH,
    y: random() * HEIGHT,
    size: random(),
  }));
const STARS = scatter(90);
const SNOW = scatter(120);
const TREES = scatter(46)
  .filter(({ x }) => Math.abs(x) > 110)
  .map((tree) => ({ ...tree, y: getGround(tree.x) + tree.size * 22 }))
  .sort((a, b) => a.y - b.y);

/** A soft hill, with the workshop on top */
function getGround(x: number) {
  return 232 - 18 * Math.cos(x / 230);
}

const drawSprite = (
  ctx: CanvasRenderingContext2D,
  { src, rows, palette }: Sprite,
  x: number,
  bottom: number,
  size: number,
) =>
  ctx.drawImage(
    paint(src, rows, palette),
    x - size / 2,
    bottom - size,
    size,
    size,
  );

const drawGlow = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  light: number,
) => {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgb(255 200 80 / ${light})`);
  glow.addColorStop(1, 'rgb(255 200 80 / 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
};

const drawScene = (canvas: HTMLCanvasElement, time: number) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Sharper than this costs a lot more drawing, and pixel art does not need it
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  // Setting the size clears the canvas, but also makes a new one every frame
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  const scale = canvas.height / HEIGHT;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, 0);
  ctx.imageSmoothingEnabled = false;

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#141d3a');
  sky.addColorStop(0.75, '#5a6fa5');
  ctx.fillStyle = sky;
  ctx.fillRect(-WIDTH, 0, WIDTH * 2, HEIGHT);
  ctx.fillStyle = '#fff';
  for (const { x, y, size } of STARS) {
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(time + size * 20);
    ctx.fillRect(x, y * 0.6, 2, 2);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#eef3f8';
  ctx.beginPath();
  ctx.moveTo(-WIDTH, HEIGHT);
  for (let x = -WIDTH; x <= WIDTH; x += 20) ctx.lineTo(x, getGround(x));
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.fill();
  for (const { x, y, size } of TREES) drawTree(ctx, x, y, 0.8 + size * 0.6);

  // Smoke from the chimney, and light from the windows
  for (let i = 0; i < 5; i++) {
    const age = (time * 0.2 + i / 5) % 1;
    ctx.fillStyle = `rgb(255 255 255 / ${0.4 * (1 - age)})`;
    ctx.beginPath();
    const x = 26 + Math.sin(age * 5) * 7;
    ctx.arc(x, 124 - age * 50, 4 + age * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSprite(ctx, SPRITES.abalan[0].base, 0, 232, 120);
  const light = 0.35 + 0.06 * Math.sin(time * 3);
  drawGlow(ctx, 0, 198, 90, light);

  FACTION_IDS.forEach((id, i) => {
    const icons = SPRITES[id][0];
    const direction = i < 2 ? -1 : 1;
    // The armies wait on each side of the forest
    FACTIONS[id].soldiers.forEach((kind, j) => {
      const x = direction * (250 + (i % 2) * 125 + j * 36);
      const hop = Math.max(0, Math.sin(time * 2 + i * 2 + j)) * 3;
      drawSprite(ctx, icons[kind], x, 272 + (j % 2) * 8 - hop, 34);
    });
    // The nisser fetch wood together
    const trip = (time * 0.05 + i * 0.3) % 1;
    const x = direction * (50 + 170 * (1 - Math.abs(trip * 2 - 1)));
    const bottom = 286 + (i % 2) * 16 - Math.abs(Math.sin(time * 6 + i)) * 3;
    drawSprite(ctx, icons.elf, x, bottom, 34);
    if (trip > 0.5) drawSprite(ctx, LOGS, x, bottom, 20);
  });

  ctx.fillStyle = '#fff';
  for (const { x, y, size } of SNOW) {
    const fallen = (y + time * (14 + size * 22)) % HEIGHT;
    const drift = Math.sin(time * 0.6 + size * 9) * 12;
    ctx.globalAlpha = 0.5 + size * 0.5;
    ctx.fillRect(x + drift, fallen, 2 + size * 2, 2 + size * 2);
  }
  ctx.globalAlpha = 1;
};

/** The forest on a quiet evening, before the battle */
const Scene = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawScene(canvas, 0);
      return;
    }
    // Only animates while it can be seen
    let stop: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      stop?.();
      stop = entry.isIntersecting
        ? runLoop((_, now) => drawScene(canvas, now))
        : undefined;
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.scene} />;
};

export default Scene;
