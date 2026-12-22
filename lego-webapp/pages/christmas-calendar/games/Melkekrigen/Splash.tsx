import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef } from 'react';
import { clamp, mulberry } from '../engine/math';
import styles from './Melkekrigen.module.css';
import { barnSprite } from './buildings';
import { cowSprite } from './render';
import { bucket, drawFir, say, runScene, startScene } from './scene';
import type { Cow } from './rules';

const H = 188;
const GROUND = 134;
const LOOP = 13;
const HERD: Cow[] = ['speider', 'raider', 'raider', 'strong', 'raider'];

const random = mulberry(23);
const STARS = Array.from({ length: 70 }, () => [random(), random() * 80]);
const FLAKES = Array.from({ length: 70 }, () => ({
  x: random(),
  y: random(),
  speed: 7 + random() * 12,
}));
const TREES = Array.from({ length: 16 }, () => ({
  x: random(),
  size: 10 + Math.floor(random() * 9),
}));

const hill = (
  ctx: CanvasRenderingContext2D,
  w: number,
  color: string,
  top: number,
  wave: number,
) => {
  ctx.fillStyle = color;
  for (let x = 0; x < w; x += 2) {
    const y = Math.round(top + Math.sin(x / wave) * 6 + Math.sin(x / 19) * 2);
    ctx.fillRect(x, y, 2, H - y);
  }
};

const drawScene = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number,
) => {
  const t = now % LOOP;
  const sky = h - H;
  ctx.fillStyle = '#141c3a';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(0, sky);
  STARS.forEach(([x, y], i) => {
    if (Math.abs(x - 0.5) < 0.24) return;
    ctx.fillStyle = Math.sin(now * 2 + i) > -0.6 ? '#dfe6ff' : '#5d6896';
    ctx.fillRect(Math.floor(x * w), Math.floor(y), 1, 1);
  });
  ctx.fillStyle = '#f6f0d2';
  const moonY = sky > 20 ? 48 : 30;
  for (let y = -10; y <= 10; y++) {
    const half = Math.round(Math.sqrt(110 - y * y));
    ctx.fillRect(Math.round(w * 0.88) - half, moonY + y, half * 2, 1);
  }
  hill(ctx, w, '#2b3966', 92, 47);
  TREES.forEach((item) => drawFir(ctx, Math.floor(item.x * w), 112, item.size));
  hill(ctx, w, '#aebfdd', 112, 61);
  ctx.fillStyle = '#e6eef8';
  ctx.fillRect(0, GROUND - 6, w, H);

  const barn = Math.round(Math.min(66, w * 0.33));
  const barnH = Math.round((barn * 34) / 36);
  const home = 4;
  const goal = w - barn - 4;
  const raided = t > 4.6 && t < 6.4;
  const shake = raided ? Math.round(Math.sin(now * 45)) : 0;
  ctx.drawImage(barnSprite(0, 5), home, GROUND + 4 - barnH, barn, barnH);
  ctx.drawImage(
    barnSprite(1, 5),
    goal + shake,
    GROUND + 4 - barnH,
    barn,
    barnH,
  );

  if (raided) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 14; i++) {
      const age = (now * 1.6 + i / 14) % 1;
      const side = ((i * 7) % 13) - 6;
      ctx.fillRect(
        Math.round(goal + barn / 2 + side * age * 6),
        Math.round(GROUND - 20 - Math.sin(age * Math.PI) * (20 + (i % 4) * 6)),
        2,
        3,
      );
    }
  }

  const from = home + barn / 3;
  const to = goal + barn / 3;
  [...HERD].reverse().forEach((cow, order) => {
    const i = HERD.length - 1 - order;
    const size = cow === 'strong' ? 25 : 20;
    const out = clamp((t - 0.6 - i * 0.28) / 3.2, 0, 1);
    const back = clamp((t - 6.3 - i * 0.28) / 3.6, 0, 1);
    if (out === 0 || (out === 1 && back === 0) || back === 1) return;
    const x = Math.round(
      back ? to + (from - to) * back : from + (to - from) * out,
    );
    const hop = Math.abs(Math.sin(now * 9 + i)) * (back ? 6 : 3);
    const y = Math.round(GROUND + 5 - size + (i % 2) * 6 - hop);
    ctx.fillStyle = 'rgba(40, 60, 100, 0.25)';
    ctx.fillRect(x + 2, GROUND + 5 + (i % 2) * 6, size - 4, 2);
    ctx.drawImage(cowSprite(cow), x, y, size, size);
    if (back && cow !== 'speider') {
      bucket(ctx, x + size / 2 - 4, y - 4);
    }
  });

  if (t > 1.6 && t < 3.6) say(ctx, 'Hysj!', from + (to - from) * 0.42, 88);
  if (t > 7.2 && t < 10.4) {
    const chase = clamp((t - 7.2) / 3.2, 0, 1);
    const x = Math.round(to - Math.sin(chase * Math.PI) * w * 0.1);
    const y = GROUND - 14 - Math.round(Math.abs(Math.sin(now * 11)) * 5);
    ctx.drawImage(cowSprite('guard'), x, y, 26, 26);
    say(ctx, 'MØØ!', x - 4, y - 18);
  }

  ctx.restore();

  ctx.fillStyle = '#ffffff';
  FLAKES.forEach((f) => {
    const y = (f.y * h + now * f.speed) % h;
    const x = (f.x * w + Math.sin(now + f.y * 9) * 5 + w) % w;
    if (y < h * 0.45 && Math.abs(x - w / 2) < w * 0.24) return;
    ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  });
};

type Props = {
  ready: boolean;
  playing: boolean;
  online: boolean;
  /** What has happened since the last visit */
  news: string[];
  onStart: () => void;
};

const Splash = ({ ready, playing, online, news, onStart }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (now: number) => {
      const { ctx, w, h } = startScene(canvas, 150, H);
      drawScene(ctx, w, h, now);
    };
    if (still) {
      draw(8.2);
      return;
    }
    const start = performance.now() / 1000;
    return runScene(canvas, (_, now) => draw(now - start));
  }, []);

  return (
    <div className={styles.splash}>
      <canvas ref={canvasRef} className={styles.scene} aria-hidden="true" />
      <div className={styles.splashTop}>
        <h2 className={styles.splashTitle}>Melkekrigen</h2>
        {news.length ? (
          <div className={styles.splashText}>
            <strong>Siden sist</strong>
            {news.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        ) : (
          <p className={styles.splashText}>
            Bygg en gård, tren kuer og stjel melk fra andre spillere
          </p>
        )}
        {!online && (
          <p className={styles.splashText}>Logg inn for å spille mot andre</p>
        )}
      </div>
      <div className={styles.splashStart}>
        <Button dark size="large" disabled={!ready} onPress={onStart}>
          {!ready ? 'Kobler til…' : playing ? 'Fortsett' : 'Start gården'}
        </Button>
      </div>
    </div>
  );
};

export default Splash;
