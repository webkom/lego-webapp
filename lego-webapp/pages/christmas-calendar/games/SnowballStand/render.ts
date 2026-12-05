import {
  BAND,
  COOLDOWN,
  HEARTS,
  HEIGHT,
  KOMBO,
  LEAVE,
  ROWS,
  WIDTH,
} from './game';
import {
  ABAKU_BACK,
  ABAKU_THROW,
  AWNING,
  BALLS,
  BANK,
  BOULDER,
  COUNTER,
  DOUBLE,
  HEART,
  HEART_LOST,
  ICE,
  ICE_BLOCK,
  ICE_CRACKED,
  ICE_FRAME,
  PENGUIN,
  PENGUIN_HIT,
  PENGUIN_SLIDE,
  POINTS,
  SPLAT,
  TARGET,
  TURNING,
  TURNING_PENGUIN,
} from './sprites';
import type { Ball, Entity, Level, Obstacle, Outcome, State } from './game';
import type { Sprite } from './sprites';

const TILE = 16;
const HUD = 12;
const FLOOR = 120;
const BANK_TOP = BAND / 2 - BANK.rows.length;
const RAIL = 4;
const POPUP_TOP = BANK_TOP + 2 - TILE;
const SLIDER_TOP = RAIL - TILE;
const ABAKU = { x: 72, y: 138 };
const HAND = { x: 86, y: 138 };
const THROW = 0.15;
const GRAVITY = 160;
const SHAKE = 0.25;
const SPLAT_LIFE = 1.6;
const POINTS_LIFE = 0.7;
const CEILING = HUD + AWNING.rows.length;
const BLINK = 0.8;
const FLAKES = 26;
const BAR = { x: 60, y: 3, width: 96, height: 6 };

const FRAME = '#2b3a4a';
const SHADE = '#86c6e8';
const SHADOW = '#7fa9c4';
const RAIL_COLORS = ['#5a7c98', '#3d5c7a'];
const PUFF_COLORS = ['#ffffff', '#dbe5ef'];
const ICE_COLORS = [ICE.palette.a, ICE_FRAME.palette.l, '#ffffff'];
const FROST = 0.45;
const BAR_COLORS = { edge: '#1a2028', empty: '#3a4656', low: '#e8524a' };

type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  colors: string[];
};
type Splat = { row: number; x: number; y: number; life: number };
type Popup = { points: number; x: number; y: number; life: number };
type Flake = { x: number; y: number; speed: number; sway: number };

const bake = ({ palette, rows }: Sprite) => {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!palette[ch]) return;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
};

const mirrored = ({ palette, rows }: Sprite): Sprite => ({
  palette,
  rows: rows.map((row) => [...row].reverse().join('')),
});

const columns = Array.from({ length: WIDTH / TILE }, (_, i) => i * TILE);

const paintBackdrop = () => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const ice = bake(ICE);
  const bank = bake(BANK);
  const awning = bake(AWNING);
  const counter = bake(COUNTER);
  const ball = bake(BALLS[1]);

  ctx.fillStyle = FRAME;
  ctx.fillRect(0, 0, WIDTH, HUD);
  ctx.fillStyle = SHADE;
  ctx.fillRect(0, HUD, WIDTH, AWNING.rows.length);

  ROWS.forEach(({ y }) => {
    columns.forEach((x) => {
      ctx.drawImage(ice, x, y - TILE);
      ctx.drawImage(ice, x, y);
      ctx.drawImage(bank, x, y + BANK_TOP);
    });
    RAIL_COLORS.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, y + RAIL + i, WIDTH, 1);
    });
  });

  columns.forEach((x) => {
    ctx.drawImage(awning, x, HUD);
    ctx.drawImage(ice, x, FLOOR + COUNTER.rows.length);
    ctx.drawImage(ice, x, FLOOR + COUNTER.rows.length + TILE);
    ctx.drawImage(ice, x, FLOOR + COUNTER.rows.length + TILE * 2);
    ctx.drawImage(counter, x, FLOOR);
  });

  ctx.fillStyle = SHADOW;
  ctx.fillRect(ABAKU.x + 2, ABAKU.y + TILE, 12, 1);
  ctx.fillRect(93, 154, 11, 1);
  ctx.drawImage(ball, 93, 149);
  ctx.drawImage(ball, 99, 149);
  ctx.drawImage(ball, 96, 145);
  return canvas;
};

export const createRenderer = (
  ctx: CanvasRenderingContext2D,
  reducedMotion: boolean,
) => {
  const backdrop = paintBackdrop();
  const art = {
    target: bake(TARGET),
    turning: bake(TURNING),
    turningPenguin: bake(TURNING_PENGUIN),
    iceBlock: bake(ICE_BLOCK),
    iceFrame: bake(ICE_FRAME),
    iceCracked: bake(ICE_CRACKED),
    penguin: bake(PENGUIN),
    penguinHit: bake(PENGUIN_HIT),
    slideRight: bake(PENGUIN_SLIDE),
    slideLeft: bake(mirrored(PENGUIN_SLIDE)),
    boulder: bake(BOULDER),
    abaku: bake(ABAKU_BACK),
    abakuThrow: bake(ABAKU_THROW),
    balls: BALLS.map(bake),
    splat: bake(SPLAT),
    heart: bake(HEART),
    heartLost: bake(HEART_LOST),
    double: bake(DOUBLE),
  };
  const points: Record<number, HTMLCanvasElement> = {
    10: bake(POINTS[10]),
    20: bake(POINTS[20]),
    40: bake(POINTS[40]),
  };

  const flakes: Flake[] = Array.from({ length: FLAKES }, () => ({
    x: Math.random() * WIDTH,
    y: HUD + Math.random() * (HEIGHT - HUD),
    speed: 8 + Math.random() * 10,
    sway: Math.random() * Math.PI * 2,
  }));
  let puffs: Puff[] = [];
  let splats: Splat[] = [];
  let popups: Popup[] = [];
  let seen = 0;
  let shake = 0;
  let blink = 0;

  ctx.imageSmoothingEnabled = false;

  const burst = (
    x: number,
    y: number,
    count: number,
    colors: string[] = PUFF_COLORS,
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * 40;
      puffs.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0.25 + Math.random() * 0.25,
        colors,
      });
    }
  };

  const react = ({ kind, row, x, points }: Outcome) => {
    const y = ROWS[row].y;
    if (kind === 'hit') {
      burst(x, y, 9);
      popups.push({ points, x, y: y - 14, life: POINTS_LIFE });
      return;
    }
    if (kind === 'crack') {
      burst(x, y, 12, ICE_COLORS);
      return;
    }
    if (kind === 'penguin') {
      burst(x, y, 12);
      shake = SHAKE;
      blink = BLINK;
      return;
    }
    burst(x, y, 5);
    if (kind === 'blocked') return;
    splats.push({
      row,
      x: x - 4,
      y: y - 10 + Math.floor(Math.random() * 6),
      life: SPLAT_LIFE,
    });
  };

  const advance = (dt: number) => {
    shake = Math.max(0, shake - dt);
    blink = Math.max(0, blink - dt);
    puffs.forEach((p) => {
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    splats.forEach((s) => {
      s.life -= dt;
    });
    popups.forEach((p) => {
      p.y -= 16 * dt;
      p.life -= dt;
    });
    flakes.forEach((f) => {
      f.sway += dt;
      f.y += f.speed * dt;
      f.x += Math.sin(f.sway) * 4 * dt;
      if (f.y < HEIGHT) return;
      f.y = HUD;
      f.x = Math.random() * WIDTH;
    });
    puffs = puffs.filter((p) => p.life > 0);
    splats = splats.filter((s) => s.life > 0);
    popups = popups.filter((p) => p.life > 0);
  };

  const look = (e: Entity) => {
    if (e.spin > 0 && e.kind === 'target') return art.turning;
    if (e.spin > 0) return art.turningPenguin;
    if (e.kind === 'target') return art.target;
    if (e.vx > 0) return art.slideRight;
    if (e.vx < 0) return art.slideLeft;
    return e.hit ? art.penguinHit : art.penguin;
  };

  const drawEntity = (e: Entity) => {
    const rising = e.vx === 0 && !e.hit ? e.age : Infinity;
    const turning =
      e.spin > 0 && !e.hit ? Math.min(e.turn, e.spin - e.turn) : Infinity;
    const shown = Math.min(rising, LEAVE + e.left, turning);
    const height = shown < 0.06 ? 5 : shown < 0.12 ? 11 : TILE;
    const x = Math.round(e.x) - TILE / 2;
    const y = ROWS[e.row].y + (e.vx === 0 ? POPUP_TOP : SLIDER_TOP);
    const top = y + TILE - height;
    ctx.drawImage(look(e), 0, 0, TILE, TILE, x, top, TILE, height);
    if (e.ice === 1 && !e.hit) {
      ctx.drawImage(art.iceCracked, 0, 0, TILE, TILE, x, top, TILE, height);
    }
    if (e.ice < 2) return;
    ctx.globalAlpha = FROST;
    ctx.drawImage(art.iceBlock, 0, 0, TILE, TILE, x, top, TILE, height);
    ctx.globalAlpha = 1;
    ctx.drawImage(art.iceFrame, 0, 0, TILE, TILE, x, top, TILE, height);
  };

  const drawSplat = (s: Splat) => {
    ctx.globalAlpha = s.life > 0.6 ? 1 : s.life > 0.3 ? 0.6 : 0.3;
    ctx.drawImage(art.splat, Math.round(s.x), s.y);
    ctx.globalAlpha = 1;
  };

  const drawObstacle = (o: Obstacle) => {
    const left = Math.round(o.x) - o.width / 2;
    const y = ROWS[o.row].y;
    for (let x = left; x < left + o.width; x += TILE) {
      ctx.drawImage(art.boulder, x, y);
      ctx.drawImage(art.boulder, x, y - TILE + 2);
    }
  };

  const drawRow = (state: State, row: number) => {
    const { y } = ROWS[row];
    const here = state.entities.filter((e) => e.row === row);
    splats.filter((s) => s.row === row).forEach(drawSplat);
    here.filter((e) => e.vx !== 0).forEach(drawEntity);
    here.filter((e) => e.vx === 0).forEach(drawEntity);
    ctx.drawImage(
      backdrop,
      0,
      y + BANK_TOP,
      WIDTH,
      BANK.rows.length,
      0,
      y + BANK_TOP,
      WIDTH,
      BANK.rows.length,
    );
    state.obstacles.filter((o) => o.row === row).forEach(drawObstacle);
  };

  const drawBall = (ball: Ball) => {
    const { y, flight } = ROWS[ball.row];
    const t = Math.min(1, ball.age / flight);
    const depth = (t * (ball.row + 1)) / ROWS.length;
    const sprite = art.balls[depth < 0.3 ? 0 : depth < 0.65 ? 1 : 2];
    const lift = Math.sin(Math.PI * t) * (8 + 6 * ball.row);
    ctx.drawImage(
      sprite,
      Math.round(HAND.x + (ball.x - HAND.x) * t - sprite.width / 2),
      Math.round(HAND.y + (y - HAND.y) * t - lift - sprite.height / 2),
    );
  };

  const drawPuff = (p: Puff, i: number) => {
    const size = p.life > 0.2 ? 2 : 1;
    ctx.fillStyle = p.colors[i % p.colors.length];
    ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
  };

  const drawPopup = (p: Popup) => {
    const sprite = points[p.points];
    const y = Math.max(CEILING, Math.round(p.y));
    ctx.drawImage(sprite, Math.round(p.x - sprite.width / 2), y);
  };

  const drawHud = (state: State, level: Level) => {
    ctx.fillStyle = FRAME;
    ctx.fillRect(0, 0, WIDTH, HUD);
    for (let i = 0; i < HEARTS; i++) {
      const fresh = i === state.hearts && Math.floor(blink * 10) % 2 === 1;
      const sprite = i < state.hearts || fresh ? art.heart : art.heartLost;
      ctx.drawImage(sprite, 4 + i * 9, 3);
    }
    if (state.streak >= KOMBO - 1) ctx.drawImage(art.double, 38, 4);
    const ratio = state.time / level.duration;
    ctx.fillStyle = BAR_COLORS.edge;
    ctx.fillRect(BAR.x, BAR.y, BAR.width, BAR.height);
    ctx.fillStyle = BAR_COLORS.empty;
    ctx.fillRect(BAR.x + 1, BAR.y + 1, BAR.width - 2, BAR.height - 2);
    const filled = Math.ceil((BAR.width - 2) * ratio);
    ctx.fillStyle = ratio > 0.25 ? ICE.palette.a : BAR_COLORS.low;
    ctx.fillRect(BAR.x + 1, BAR.y + 1, filled, BAR.height - 2);
    ctx.fillStyle = PUFF_COLORS[0];
    ctx.fillRect(BAR.x + 1, BAR.y + 1, filled, 1);
  };

  const draw = (state: State, level: Level, dt: number) => {
    state.outcomes.slice(seen).forEach(react);
    seen = state.outcomes.length;
    advance(dt);

    const shaking = shake > 0 && !reducedMotion;
    const dx = shaking ? Math.round(Math.random() * 4 - 2) : 0;
    const dy = shaking ? Math.round(Math.random() * 4 - 2) : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = FRAME;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.setTransform(1, 0, 0, 1, dx, dy);

    ctx.drawImage(backdrop, 0, 0);
    [2, 1, 0].forEach((row) => drawRow(state, row));
    const throwing = state.cooldown > COOLDOWN - THROW;
    ctx.drawImage(
      throwing ? art.abakuThrow : art.abaku,
      ABAKU.x,
      ABAKU.y - (throwing ? 1 : 0),
    );
    state.balls.forEach(drawBall);
    puffs.forEach(drawPuff);
    popups.forEach(drawPopup);
    ctx.fillStyle = PUFF_COLORS[0];
    flakes.forEach((f) => ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawHud(state, level);
  };

  return { draw };
};
