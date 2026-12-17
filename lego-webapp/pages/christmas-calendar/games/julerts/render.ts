import { startFrame } from '../engine/camera';
import { around, distance } from '../engine/math';
import { drawBar, drawSnow, drawTree } from '../engine/scenery';
import { paint } from '../engine/sprites';
import { GRADES, STATS } from './data';
import { STORM_START, find, getSpots, isBuilding } from './game';
import { LEADERS } from './leaders';
import { HEIGHT, WIDTH } from './map';
import { GIFT, GOLD, LOGS, TYPE_SPRITES, getSprites } from './sprites';
import { FOG_COLUMNS, FOG_ROWS, isFree, isKnown } from './vision';
import type { BuildingKind } from './data';
import type { Entity, Game, SideState } from './game';
import type { Sprite } from './sprites';
import type { Vision } from './vision';
import type { View } from '../engine/camera';
import type { Vec } from '../engine/math';

const DRAG_THRESHOLD = 8;
const MARKER_MS = 400;
const PUFFS = 6;
const STARS = 10;
const STARS_SECONDS = 0.9;
const NEWS_SECONDS = 4;
// How dark hidden, explored and visible parts of the map are
const FOG_ALPHA = [255, 110, 0];

export type Drag = { from: Vec; to: Vec };

export type Controls = {
  /** The middle of the visible part of the map */
  camera: Vec;
  selected: number[];
  drag: Drag | null;
  marker: (Vec & { time: number }) | null;
  placing: BuildingKind | null;
  pointer: Vec | null;
};

export const isDrag = ({ from, to }: Drag) =>
  Math.hypot(to.x - from.x, to.y - from.y) > DRAG_THRESHOLD;

export const getZoom = (canvas: HTMLCanvasElement) =>
  canvas.clientWidth < 600 ? 0.9 : 1.25;

export const getMinimap = (canvas: HTMLCanvasElement) => {
  const width = Math.max(110, canvas.clientWidth * 0.17);
  const height = (width * HEIGHT) / WIDTH;
  return {
    x: canvas.clientWidth - width - 8,
    y: 8,
    width,
    height,
  };
};

const circle = (
  ctx: CanvasRenderingContext2D,
  { x, y }: Vec,
  rx: number,
  ry = rx,
) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
};

const sprite = (
  ctx: CanvasRenderingContext2D,
  { src, rows, palette }: Sprite,
  { x, y }: Vec,
  size: number,
) =>
  ctx.drawImage(
    paint(src, rows, palette),
    x - size / 2,
    y - size / 2,
    size,
    size,
  );

const drawEntity = (
  ctx: CanvasRenderingContext2D,
  e: Entity,
  owner: SideState,
  isSelected: boolean,
  isSlowed: boolean,
) => {
  const { radius, hp } = STATS[e.kind];
  const size = radius * 2.6;
  if (isSlowed) {
    circle(ctx, { x: e.x, y: e.y + radius }, radius * 1.3, radius * 0.6);
    ctx.fillStyle = '#3498db99';
    ctx.fill();
  }
  if (isSelected) {
    circle(ctx, { x: e.x, y: e.y + radius }, radius * 1.5, radius * 0.7);
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const art = getSprites(owner.leader, owner.color)[owner.grade][e.kind];
  if (e.complete) {
    sprite(ctx, art, e, size);
  } else {
    // The finished part rises from the ground, in front of a faint outline
    ctx.globalAlpha = 0.25;
    sprite(ctx, art, e, size);
    ctx.globalAlpha = 1;
    const hidden = 1 - e.hp / hp;
    const bitmap = paint(art.src, art.rows, art.palette);
    ctx.drawImage(
      bitmap,
      0,
      bitmap.height * hidden,
      bitmap.width,
      bitmap.height * (1 - hidden),
      e.x - size / 2,
      e.y - size / 2 + size * hidden,
      size,
      size * (1 - hidden),
    );
  }
  const { type } = STATS[e.kind];
  if (type) sprite(ctx, TYPE_SPRITES[type], { x: e.x + 11, y: e.y + 9 }, 13);
  if (e.load > 0) {
    const cargo = e.cargo === 'gold' ? GOLD : LOGS;
    sprite(ctx, cargo, { x: e.x, y: e.y + 7 }, 8 + Math.min(e.load, 14));
  }
  if ((e.complete && e.hp < hp) || e.kind === 'base') {
    const { color } = owner;
    drawBar(ctx, e.x, e.y - size / 2 - 5, radius * 2, e.hp / hp, color);
  }
};

/** A swinging hammer, and snow whirling up from the building */
const drawBuilder = (
  ctx: CanvasRenderingContext2D,
  elf: Entity,
  target: Entity,
  time: number,
) => {
  const { radius } = STATS[target.kind];
  if (distance(elf, target) > radius + 10) return;

  ctx.fillStyle = '#9db4c7';
  for (let i = 0; i < PUFFS; i++) {
    const age = (time * 1.2 + ((i * 0.618) % 1)) % 1;
    const x = target.x + (i / (PUFFS - 1) - 0.5) * radius * 2.4;
    ctx.globalAlpha = 0.8 * (1 - age);
    circle(ctx, { x, y: target.y + radius * (1 - age) }, 2 + age * 5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(elf.x + 8, elf.y + 4);
  ctx.rotate(Math.abs(Math.sin(time * 8)) * 1.5 - 0.5);
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(-1.5, -15, 3, 15);
  ctx.fillStyle = '#34495e';
  ctx.fillRect(-6, -19, 12, 6);
  ctx.restore();
};

/** Stars fly out of a building that was just finished */
const drawCompletion = (
  ctx: CanvasRenderingContext2D,
  building: Entity,
  age: number,
) => {
  const { radius } = STATS[building.kind];
  ctx.globalAlpha = 1 - age;
  ctx.fillStyle = '#f2b51d';
  for (let i = 0; i < STARS; i++) {
    const angle = (i / STARS) * Math.PI * 2;
    const at = around(building, angle, radius * (0.8 + age));
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(Math.PI / 4 + age * 3);
    ctx.fillRect(-3.5, -3.5, 7, 7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

const drawGrades = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  vision: Vision,
) => {
  const { clientWidth, clientHeight } = ctx.canvas;
  const write = (text: string, x: number, y: number, color: string) => {
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };

  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  const player = game.sides[vision.side];
  write(GRADES[player.grade].name, 12, 26, player.color);

  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  for (const state of game.sides) {
    const { name } = LEADERS[state.leader];
    const { color } = state;
    const { grade, advancedAt = -Infinity } = state;
    if (game.time - advancedAt > NEWS_SECONDS) continue;
    const { name: year, news = `har begynt i ${year}` } = GRADES[grade];
    const text = `${state === player ? 'Du' : name} ${news}!`;
    const y = clientHeight - (state === player ? 46 : 20);
    write(text, clientWidth / 2, y, color);
  }
};

let fogBitmap: HTMLCanvasElement | undefined;

/** One pixel per cell, so scaling it up gives the fog soft edges */
const drawFog = (ctx: CanvasRenderingContext2D, fog: Uint8Array) => {
  if (!fogBitmap) {
    fogBitmap = document.createElement('canvas');
    fogBitmap.width = FOG_COLUMNS;
    fogBitmap.height = FOG_ROWS;
  }
  const pixels = new ImageData(FOG_COLUMNS, FOG_ROWS);
  fog.forEach((cell, i) =>
    pixels.data.set([27, 40, 56, FOG_ALPHA[cell]], i * 4),
  );
  fogBitmap.getContext('2d')?.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fogBitmap, 0, 0, WIDTH, HEIGHT);
  ctx.imageSmoothingEnabled = false;
};

const drawMinimap = (view: View, game: Game, vision: Vision) => {
  const { ctx, scale, cx, cy } = view;
  const { canvas } = ctx;
  const { x, y, width } = getMinimap(canvas);
  const viewW = canvas.width / scale;
  const viewH = canvas.height / scale;
  const dot = (at: Vec, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(at.x - size / 2, at.y - size / 2, size, size);
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / WIDTH, width / WIDTH);
  ctx.fillStyle = '#ffffffe6';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const node of game.nodes) {
    dot(node, 35, node.resource === 'gold' ? '#e0a800' : '#1f7a3a');
  }
  for (const e of game.entities) {
    if (!isKnown(vision, e)) continue;
    const { color } = game.sides[e.side];
    dot(e, isBuilding(e) ? STATS[e.kind].radius * 3 : 35, color);
  }
  drawFog(ctx, vision.fog);
  // Gifts shine through the fog, so both sides know where to go
  for (const gift of game.gifts) dot(gift, 60, '#ff5fa2');
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#8b5a2b';
  ctx.strokeRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#f2c94c';
  ctx.strokeRect(cx - viewW / 2, cy - viewH / 2, viewW, viewH);
  ctx.restore();
};

export const draw = (
  canvas: HTMLCanvasElement,
  game: Game,
  vision: Vision,
  { camera, selected, drag, marker, placing, pointer }: Controls,
) => {
  // Sharper than this costs a lot more drawing, and pixel art does not need it
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const viewW = canvas.clientWidth / getZoom(canvas);
  const view = startFrame(canvas, viewW, camera, { w: WIDTH, h: HEIGHT });
  const { ctx } = view;

  drawSnow(ctx, WIDTH, HEIGHT);
  ctx.fillStyle = '#b9e2f5';
  for (const ice of game.ice) {
    circle(ctx, ice, ice.radius);
    ctx.fill();
  }
  for (const node of game.nodes) {
    if (node.resource === 'gold') sprite(ctx, GOLD, node, 40);
    else drawTree(ctx, node.x, node.y + 17, 0.8);
  }
  for (const gift of game.gifts) sprite(ctx, GIFT, gift, 30);

  // Buildings first, then whatever is further down the screen on top
  const entities = game.entities
    .filter((e) => isKnown(vision, e))
    .sort((a, b) => Number(isBuilding(b)) - Number(isBuilding(a)) || a.y - b.y);
  for (const e of entities) {
    const isSlowed = !isBuilding(e) && game.time < (e.slowedUntil ?? 0);
    const isSelected = selected.includes(e.id);
    drawEntity(ctx, e, game.sides[e.side], isSelected, isSlowed);
  }
  for (const e of entities) {
    const site =
      e.order?.type === 'build' && find(game.entities, e.order.target);
    if (site) drawBuilder(ctx, e, site, game.time);
    const age = (game.time - (e.completedAt ?? -Infinity)) / STARS_SECONDS;
    if (age < 1) drawCompletion(ctx, e, age);
  }

  for (const { from, to, age, heals } of game.shots) {
    const x = from.x + (to.x - from.x) * age;
    const y = from.y + (to.y - from.y) * age;
    circle(ctx, { x, y }, 4);
    ctx.fillStyle = heals ? '#7ed957' : '#fff';
    ctx.fill();
    ctx.strokeStyle = '#7f9bb3';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawFog(ctx, vision.fog);

  const markerAge = marker ? (performance.now() - marker.time) / MARKER_MS : 1;
  if (marker && markerAge < 1) {
    circle(ctx, marker, 14 * (1 - markerAge));
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (placing && pointer) {
    const { radius } = STATS[placing];
    const { leader, grade, color } = game.sides[vision.side];
    for (const spot of getSpots(placing, drag?.from ?? pointer, pointer)) {
      circle(ctx, spot, radius + 8);
      ctx.fillStyle = isFree(game, vision, placing, spot)
        ? '#27ae6066'
        : '#c0392b66';
      ctx.fill();
      ctx.globalAlpha = 0.7;
      const art = getSprites(leader, color)[grade][placing];
      sprite(ctx, art, spot, radius * 2.6);
      ctx.globalAlpha = 1;
    }
  } else if (drag && isDrag(drag)) {
    const { from, to } = drag;
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 2;
    ctx.strokeRect(from.x, from.y, to.x - from.x, to.y - from.y);
  }

  // The rest stays in place when the camera moves
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (game.time > STORM_START) {
    ctx.fillStyle = '#ffffffcc';
    for (let i = 0; i < 150; i++) {
      const x = (i * 97 + game.time * 160) % canvas.clientWidth;
      const y =
        (i * 61 + game.time * (90 + (i % 5) * 20)) % canvas.clientHeight;
      circle(ctx, { x, y }, 3);
      ctx.fill();
    }
  }
  drawGrades(ctx, game, vision);
  drawMinimap(view, game, vision);
  return view;
};
