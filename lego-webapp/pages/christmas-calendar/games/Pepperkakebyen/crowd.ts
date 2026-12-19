import { rand } from '../engine/math';
import { GOLD, SPRITE_H, SPRITE_W, framesOf, icon } from './art';
import type { Design } from './figure';

export type Role = 'target' | 'lookalike' | 'extra' | 'me';

export type Walker = {
  id: number;
  design: Design;
  name: string;
  /** Who drew it, for the ones people made themselves */
  uid?: number;
  role: Role;
  x: number;
  y: number;
  tx: number;
  ty: number;
  speed: number;
  pause: number;
  step: number;
  /** Seconds left of a happy hop */
  hop: number;
  /** Seconds left of standing there looking wrongly accused */
  wrong: number;
  found: boolean;
  /** Where it was last drawn, so a tap finds what you actually saw */
  drawn: { x: number; y: number; frame: HTMLCanvasElement } | null;
};

export type Area = { left: number; right: number; top: number; bottom: number };

const HOP = 0.5;

const opaque = (frame: HTMLCanvasElement, x: number, y: number) => {
  if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return false;
  const ctx = frame.getContext('2d', { willReadFrequently: true });
  return (ctx?.getImageData(x, y, 1, 1).data[3] ?? 0) > 0;
};

export class Crowd {
  walkers: Walker[] = [];
  hovered: Walker | null = null;
  private next = 1;

  constructor(private area: Area) {}

  clear() {
    this.walkers = [];
    this.hovered = null;
  }

  private spot() {
    const { left, right, top, bottom } = this.area;
    return { x: rand(left, right), y: rand(top, bottom) };
  }

  add(
    design: Design,
    name: string,
    role: Role,
    speed: [number, number],
    uid?: number,
  ) {
    const start = this.spot();
    const goal = this.spot();
    const walker: Walker = {
      id: this.next++,
      design,
      name,
      uid,
      role,
      x: start.x,
      y: start.y,
      tx: goal.x,
      ty: goal.y,
      speed: rand(speed[0], speed[1]),
      pause: rand(0, 1),
      step: Math.random() * 2,
      hop: 0,
      wrong: 0,
      found: false,
      drawn: null,
    };
    this.walkers.push(walker);
    return walker;
  }

  /** Mixes the list, so the ones added first are not always at the back */
  shuffle() {
    this.walkers.sort(() => Math.random() - 0.5);
  }

  update(dt: number) {
    this.walkers.forEach((w) => {
      w.hop = Math.max(0, w.hop - dt);
      w.wrong = Math.max(0, w.wrong - dt);
      if (w.found || w.wrong > 0 || w === this.hovered) return;
      if (w.pause > 0) {
        w.pause -= dt;
        return;
      }
      const dx = w.tx - w.x;
      const dy = w.ty - w.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) {
        const goal = this.spot();
        w.tx = goal.x;
        w.ty = goal.y;
        if (Math.random() < 0.4) w.pause = rand(0.3, 1.4);
        return;
      }
      const move = Math.min(d, w.speed * dt);
      w.x += (dx / d) * move;
      w.y += (dy / d) * move;
      w.step += (dt * w.speed) / 5;
    });
  }

  private frameOf(w: Walker, frames: HTMLCanvasElement[]) {
    const standing =
      w.found || w.wrong > 0 || w.pause > 0 || w === this.hovered;
    if (standing) return frames[0];
    return frames[Math.floor(w.step) % 2 === 0 ? 1 : 2];
  }

  draw(ctx: CanvasRenderingContext2D, now: number) {
    const shadow = icon('shadow');
    [...this.walkers]
      .sort((a, b) => a.y - b.y)
      .forEach((w) => {
        const outline = w.found
          ? GOLD
          : w === this.hovered
            ? '#ffffff'
            : undefined;
        const frame = this.frameOf(w, framesOf(w.design, outline));
        const lift =
          w.hop > 0 ? Math.round(Math.sin((1 - w.hop / HOP) * Math.PI) * 5) : 0;
        const jitter = w.wrong > 0.4 ? (Math.floor(now * 30) % 2 ? 1 : -1) : 0;
        const x = Math.round(w.x - SPRITE_W / 2) + jitter;
        const y = Math.round(w.y - SPRITE_H) - lift;
        ctx.drawImage(
          shadow,
          Math.round(w.x - shadow.width / 2),
          Math.round(w.y - 2),
        );
        ctx.drawImage(frame, x, y);
        w.drawn = { x, y, frame };

        const bob = Math.round(Math.sin(now * 5) * 1);
        if (w.found) {
          const star = icon('star');
          ctx.drawImage(star, Math.round(w.x - star.width / 2), y - 9 + bob);
        } else if (w.wrong > 0) {
          const cross = icon('cross');
          ctx.drawImage(cross, Math.round(w.x - cross.width / 2), y - 9);
        } else if (w.role === 'me') {
          const arrow = icon('arrow');
          ctx.drawImage(arrow, Math.round(w.x - arrow.width / 2), y - 8 + bob);
        }
      });
  }

  /** The one under the point, or for fingers the nearest one within slop */
  at(px: number, py: number, slop: number) {
    const front = [...this.walkers]
      .filter((w) => w.drawn)
      .sort((a, b) => b.y - a.y);
    const hit = front.find((w) => {
      const { x, y, frame } = w.drawn!;
      return opaque(frame, Math.floor(px - x), Math.floor(py - y));
    });
    if (hit || slop <= 0) return hit ?? null;
    let best: Walker | null = null;
    let bestDistance = slop;
    front.forEach((w) => {
      const { x, y } = w.drawn!;
      const dx = Math.max(x + 1 - px, 0, px - (x + SPRITE_W - 1));
      const dy = Math.max(y + 1 - py, 0, py - (y + SPRITE_H - 1));
      const d = Math.hypot(dx, dy);
      if (d < bestDistance) {
        best = w;
        bestDistance = d;
      }
    });
    return best;
  }
}
