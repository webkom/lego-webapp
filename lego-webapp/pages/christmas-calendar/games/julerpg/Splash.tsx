import { Play } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { runLoop } from '../engine/loop';
import { mulberry } from '../engine/math';
import { drawTree } from '../engine/scenery';
import styles from './JuleRpg.module.css';
import { DEFAULT_LOOKS } from './data';
import { previewSprite, vinterdragenSprite, weaponSprite } from './render';
import type { Cls } from './data';

const HEIGHT = 320;
const WIDTH = 1400;

const random = mulberry(1412);
const scatter = (count: number) =>
  Array.from({ length: count }, () => ({
    x: (random() - 0.5) * WIDTH,
    y: random() * HEIGHT,
    size: random(),
  }));
const STARS = scatter(120);
const SNOW = scatter(140);
const RIDGE_FAR = Array.from({ length: 36 }, (_, i) => ({
  x: -WIDTH / 2 + (i / 35) * WIDTH,
  y: 160 + random() * 40 - (i === 18 ? 30 : 0),
}));
const RIDGE_NEAR = Array.from({ length: 28 }, (_, i) => ({
  x: -WIDTH / 2 + (i / 27) * WIDTH,
  y: 190 + random() * 30,
}));

const ground = (x: number) => 252 - 22 * Math.cos(x / 260);
const TREES = scatter(60)
  .filter(({ x }) => Math.abs(x) > 150)
  .map((tree) => ({ ...tree, y: ground(tree.x) + tree.size * 26 }))
  .sort((a, b) => a.y - b.y);

const HEROES: { cls: Cls; color: string; x: number; hat: 'santa' | 'none' }[] =
  [
    { cls: 'tank', color: '#1e6fd9', x: -70, hat: 'none' },
    { cls: 'damage', color: '#d1201b', x: 0, hat: 'santa' },
    { cls: 'healer', color: '#3c9a3c', x: 70, hat: 'none' },
  ];

const drawRidge = (
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  fill: string,
  cap: string,
) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-WIDTH / 2, HEIGHT);
  points.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(WIDTH / 2, HEIGHT);
  ctx.fill();
  ctx.fillStyle = cap;
  points.forEach((p, i) => {
    const next = points[i + 1];
    if (!next || p.y > next.y + 10 || p.y > 175) return;
    ctx.beginPath();
    ctx.moveTo(p.x - 14, p.y + 14);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + 14, p.y + 14);
    ctx.fill();
  });
};

const drawCastle = (ctx: CanvasRenderingContext2D, time: number) => {
  const peak = RIDGE_FAR[18];
  const x = peak.x;
  const y = peak.y + 6;
  ctx.fillStyle = '#9fc4e8';
  ctx.fillRect(x - 22, y - 18, 44, 22);
  [-22, -6, 10].forEach((dx, i) => {
    const h = i === 1 ? 40 : 30;
    ctx.fillRect(x + dx, y - h, 12, h);
    ctx.beginPath();
    ctx.moveTo(x + dx - 2, y - h);
    ctx.lineTo(x + dx + 6, y - h - 12);
    ctx.lineTo(x + dx + 14, y - h);
    ctx.fill();
  });
  const flicker = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.fillStyle = `rgb(127 214 255 / ${flicker})`;
  [-18, -2, 14].forEach((dx) => ctx.fillRect(x + dx, y - 14, 4, 6));
  ctx.fillRect(x - 2, y - 30, 4, 6);
};

const drawAurora = (ctx: CanvasRenderingContext2D, time: number) => {
  const bands = ['95 224 192', '120 160 255', '200 120 255'];
  bands.forEach((rgb, k) => {
    for (let x = -WIDTH / 2; x < WIDTH / 2; x += 8) {
      const wave = Math.sin(x / 150 + time * 0.35 + k * 1.7);
      const y = 40 + k * 16 + wave * 20;
      const light = 0.1 + 0.08 * Math.sin(x / 60 - time * 0.8 + k);
      const band = ctx.createLinearGradient(0, y, 0, y + 70);
      band.addColorStop(0, `rgb(${rgb} / 0)`);
      band.addColorStop(0.4, `rgb(${rgb} / ${light})`);
      band.addColorStop(1, `rgb(${rgb} / 0)`);
      ctx.fillStyle = band;
      ctx.fillRect(x, y, 8, 70);
    }
  });
};

const drawScene = (canvas: HTMLCanvasElement, time: number) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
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
  sky.addColorStop(0, '#070b24');
  sky.addColorStop(0.55, '#1f2560');
  sky.addColorStop(0.85, '#5d4f99');
  ctx.fillStyle = sky;
  ctx.fillRect(-WIDTH, 0, WIDTH * 2, HEIGHT);

  ctx.fillStyle = '#fff';
  for (const { x, y, size } of STARS) {
    ctx.globalAlpha = 0.35 + 0.45 * Math.sin(time * 1.3 + size * 30);
    ctx.fillRect(x, y * 0.55, size > 0.8 ? 2 : 1, size > 0.8 ? 2 : 1);
  }
  ctx.globalAlpha = 1;

  const moon = ctx.createRadialGradient(250, 70, 0, 250, 70, 70);
  moon.addColorStop(0, 'rgb(255 246 210 / 0.35)');
  moon.addColorStop(1, 'rgb(255 246 210 / 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(180, 0, 140, 140);
  ctx.fillStyle = '#fdf6d8';
  ctx.beginPath();
  ctx.arc(250, 70, 16, 0, Math.PI * 2);
  ctx.fill();

  drawAurora(ctx, time);

  const lap = WIDTH + 400;
  const flight = (time * 70) % lap;
  const dragonX = WIDTH / 2 + 200 - flight;
  const dragonY = 92 + Math.sin(time * 1.4) * 14;
  const flap = Math.sin(time * 8) > 0 ? 1 : 0.8;
  ctx.globalAlpha = 0.85;
  ctx.drawImage(
    vinterdragenSprite(),
    dragonX - 28,
    dragonY - 28 * flap,
    56,
    56 * flap,
  );
  ctx.globalAlpha = 1;

  drawRidge(ctx, RIDGE_FAR, '#2a3470', '#cfe0ff');
  drawCastle(ctx, time);
  drawRidge(ctx, RIDGE_NEAR, '#3b4a8a', '#e3ecff');

  ctx.fillStyle = '#e9f0f8';
  ctx.beginPath();
  ctx.moveTo(-WIDTH, HEIGHT);
  for (let x = -WIDTH; x <= WIDTH; x += 20) ctx.lineTo(x, ground(x));
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.fill();
  for (const { x, y, size } of TREES) drawTree(ctx, x, y, 0.8 + size * 0.7);

  const fire = ctx.createRadialGradient(0, 226, 0, 0, 226, 110);
  fire.addColorStop(0, `rgb(255 190 90 / ${0.32 + 0.05 * Math.sin(time * 9)})`);
  fire.addColorStop(1, 'rgb(255 190 90 / 0)');
  ctx.fillStyle = fire;
  ctx.fillRect(-110, 116, 220, 220);

  HEROES.forEach(({ cls, color, x, hat }, i) => {
    const hop = Math.max(0, Math.sin(time * 2.2 + i * 1.9)) * 4;
    const bottom = ground(x) + 8 - hop;
    const sprite = previewSprite({ ...DEFAULT_LOOKS, color, hat });
    ctx.drawImage(sprite, x - 28, bottom - 56, 56, 56);
    const weapon = weaponSprite(cls, 'legendary');
    const w = weapon.width * 3;
    const h = weapon.height * 3;
    ctx.save();
    ctx.translate(x + 26, bottom - 20);
    ctx.rotate(-0.5 + Math.sin(time * 2 + i) * 0.08);
    ctx.drawImage(weapon, -w / 2, -h / 2, w, h);
    ctx.restore();
  });

  ctx.fillStyle = '#fff';
  for (const { x, y, size } of SNOW) {
    const fallen = (y + time * (14 + size * 24)) % HEIGHT;
    const drift = Math.sin(time * 0.6 + size * 9) * 12;
    ctx.globalAlpha = 0.45 + size * 0.5;
    ctx.fillRect(x + drift, fallen, 1.5 + size * 2, 1.5 + size * 2);
  }
  ctx.globalAlpha = 1;
};

const Scene = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawScene(canvas, 0);
      return;
    }
    return runLoop((_, now) => drawScene(canvas, now));
  }, []);
  return <canvas ref={canvasRef} className={styles.splashScene} />;
};

export const Splash = ({
  status,
  disabled,
  onPlay,
}: {
  status: string;
  disabled: boolean;
  onPlay: () => void;
}) => (
  <div className={styles.splash}>
    <Scene />
    <div className={styles.splashOverlay}>
      <h2 className={styles.logo}>
        <span className={styles.logoMain}>AbaQuest</span>
        <span className={styles.logoSub}>Online</span>
      </h2>
      <div className={styles.splashPlay}>
        <button
          type="button"
          className={styles.playButton}
          disabled={disabled}
          onClick={onPlay}
        >
          <Play size={22} fill="currentColor" /> Spill
        </button>
        <span className={styles.splashStatus}>{status}</span>
      </div>
    </div>
  </div>
);
