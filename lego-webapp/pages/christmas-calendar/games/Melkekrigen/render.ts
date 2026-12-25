import { ORGS } from '../Bodegaen/roster';
import { OUTFITS } from '../Bodegaen/sprites';
import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { startFrame } from '../engine/camera';
import { clamp, mulberry } from '../engine/math';
import { drawTree } from '../engine/scenery';
import { abakuPalette, paint } from '../engine/sprites';
import { WONDER_H, WONDER_W, barnSprite, castleSprite } from './buildings';
import { emblemSprite } from './emblem';
import {
  ABAKUA,
  ABAKUA_UID,
  COWS,
  COW_IDS,
  MAP_SIZE,
  NPCS,
  carryOf,
  dist,
  herdSize,
} from './rules';
import { aliveIn } from './sim';
import { landAt, landPicture } from './terrain';
import { STATUE, drawWonder, lookOf } from './wonderArt';
import type { Cow, Leader } from './rules';
import type { Place, World } from './world';
import type { View } from '../engine/camera';
import type { Vec } from '../engine/math';

export const UNIT = 32;
export const WORLD = { w: MAP_SIZE * UNIT, h: MAP_SIZE * UNIT };

const PATCHES: [number, number][] = [
  [5, 3],
  [6, 3],
  [5, 4],
  [6, 4],
  [7, 4],
  [10, 11],
  [11, 11],
  [10, 12],
  [11, 12],
  [4, 11],
  [4, 12],
  [5, 13],
];
const COW_ROWS = ABAKU_ROWS.map((row, y) =>
  [...row]
    .map((ch, x) =>
      ch === 'R' && PATCHES.some(([px, py]) => px === x && py === y) ? 'P' : ch,
    )
    .map((ch, x) => (y === 7 && (x === 4 || x === 11) ? 'K' : ch))
    .join(''),
);

/** The four kinds of cows, those who build Melkeunderverket and those Abakua sends */
export type Outfit = Cow | 'worker' | 'warrior';

const COATS: Record<Outfit, [string, string]> = {
  speider: ['#c98f56', '#f3e3cf'],
  raider: ['#f4f1ea', '#2f2b2b'],
  strong: ['#565b68', '#7d8494'],
  guard: ['#5b4038', '#d9c4ae'],
  worker: ['#e8d3b0', '#9a6238'],
  warrior: ['#8a2420', '#5f1513'],
};

/** Which rows are mask, headband, helmet and breastplate */
const GEAR: Partial<Record<Outfit, number[]>> = {
  raider: [5, 6, 7],
  strong: [4],
  guard: [3, 4, 11, 12, 13],
};

/** Drawn on top of the cow */
const ITEMS: Record<Outfit, string[]> = {
  speider: [
    '.....GGGGGG.....',
    '....GGGGGGGG....',
    '....gggggggg....',
    'GGGGGGGGGGGGGGGG',
    '.gggggggggggggg.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...rrrrrrrrrr...',
    '....rOOrrOOr....',
    '.....OOOOOO.....',
    '.....OBOOBO.....',
    '................',
  ],
  raider: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '..............C.',
    '.............CMC',
    '.............CMC',
    '............bbbb',
    '............bBBB',
    '............bBBB',
    '...bb.....bbbyyB',
    '....bb...bb.bBBB',
    '.....b...b..bBBB',
    '.............bbb',
    '................',
  ],
  strong: [
    '..............L.',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '.............LLl',
    '............YYYY',
    '..............b.',
    '..............b.',
    '..............Y.',
    '................',
    '................',
    '................',
  ],
  guard: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    'LLLLLLL.........',
    'LBBYBBL.........',
    'LBYYYBL.........',
    'LBBYBBL.........',
    '.LBBBL..........',
    '..LLL...........',
  ],
  warrior: [
    '......rrrr......',
    '......rrrr......',
    '....YYYYYYYYYL.L',
    '..YYYYYYYYYYYLbL',
    '..yyyyyyyyyyyLbL',
    '.............LbL',
    '..............b.',
    '..............b.',
    '..............b.',
    '..............b.',
    '..............b.',
    '..pppppppppppbp.',
    '..pppYYYYYYpppb.',
    '.ppp........ppb.',
    '.pp...........b.',
    '................',
  ],
  worker: [
    '......YYYY......',
    '....YYyYYyYY....',
    '...YYYyYYyYYY...',
    '...YYYyYYyYYY...',
    '..yyyyyyyyyyyy..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...OOLOOOOLOO...',
    '...OOLOOOOLOO...',
    '..OLLLLLLLLLLO..',
    '................',
    '................',
  ],
};
const ITEM_COLORS: Record<Outfit, Record<string, string>> = {
  speider: {
    G: '#4f7a3a',
    g: '#35562a',
    r: '#c0392b',
    O: '#25313d',
    B: '#8cc0e2',
  },
  raider: {
    b: '#6d4426',
    B: '#a8703c',
    y: '#f2c230',
    C: '#8fa3b8',
    M: '#ffffff',
  },
  strong: { L: '#c3d1de', l: '#75879a', Y: '#e0a92a', b: '#6d4426' },
  guard: { L: '#dfe7ee', B: '#2f62a8', Y: '#f2c230' },
  warrior: {
    Y: '#f2c230',
    y: '#b5851a',
    r: '#e0413a',
    p: '#5b3a9e',
    L: '#8fa1b3',
    b: '#4a2c17',
  },
  worker: { Y: '#f7c52b', y: '#c9921a', O: '#ee7a22', L: '#f4f1b0' },
};

const cowRows = (cow: Outfit) =>
  COW_ROWS.map((row, y) =>
    GEAR[cow]?.includes(y) ? row.replace(/[RPD]/g, 'M') : row,
  );

const GEAR_COLOR: Partial<Record<Outfit, string>> = {
  raider: '#2f2b2b',
  strong: '#c0392b',
  guard: '#9fb0c0',
};

const dressed = new Map<Outfit, HTMLCanvasElement>();
export const cowSprite = (cow: Outfit) => {
  const known = dressed.get(cow);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const body = paint(`melkekrigen-${cow}`, cowRows(cow), {
    ...abakuPalette(COATS[cow][0]),
    P: COATS[cow][1],
    M: GEAR_COLOR[cow] ?? '',
    W: cow === 'raider' ? '#d5dce4' : '#f2f2f2',
  });
  ctx.drawImage(body, 0, 0);
  ctx.drawImage(
    paint(`melkekrigen-${cow}-item`, ITEMS[cow], ITEM_COLORS[cow]),
    0,
    0,
  );
  dressed.set(cow, canvas);
  return canvas;
};

const random = mulberry(77);
const TREES = Array.from({ length: 550 }, () => ({
  x: random() * MAP_SIZE,
  y: random() * MAP_SIZE,
  s: 0.45 + random() * 0.35,
}))
  .filter(
    (t) =>
      !NPCS.some((n) => dist(t, n) < 2.5) &&
      ['snow', 'grass'].includes(landAt(t).ground),
  )
  .sort((a, b) => a.y - b.y);
const DRIFTS = Array.from({ length: 1150 }, () => ({
  x: random() * WORLD.w,
  y: random() * WORLD.h,
  w: 10 + random() * 26,
})).filter((d) => landAt({ x: d.x / UNIT, y: d.y / UNIT }).ground === 'snow');

const BARROW = [
  '...MMMM.....',
  '..MMMMMM....',
  '.MMMMMMMM...',
  '.MMMMMMMM...',
  'TTTTTTTTTTHH',
  '.TTTTTTTTH..',
  '..TTTTTTH...',
  '.WW...L.L...',
  'WKKW..L.L...',
  'WKKW..L.L...',
  '.WW.........',
];
const HEAP = 4;

/** The more milk, the higher the heap */
export const barrowSprite = (milk: number) => {
  const heap = milk ? 1 + [700, 2000, 5500].filter((n) => milk > n).length : 0;
  const rows = BARROW.map((row, y) =>
    y < HEAP - heap ? row.replaceAll('M', '.') : row,
  );
  return paint(`melkekrigen-barrow-${heap}`, rows, {
    M: '#ffffff',
    T: '#3f7d4c',
    H: '#6d4c41',
    L: '#5d6d7e',
    W: '#3a2a22',
    K: '#aab4be',
  });
};

const SETTLER = [
  '...........YYYYYY.....',
  '..........YYYYYYYY....',
  '........W.YYYYYYYY.W..',
  '.B......WHCCCCCCCCHW..',
  '..B.....YYYYYYYYYYYY..',
  '.CCB....RRRRRRRRRRRR..',
  'CCOCB..DRRRRRRRRRRRRD.',
  'COCCCB.DRWWWRRRRWWWRD.',
  'CCCCC.B.RWKWRRRRWKWR..',
  '.CCC...BRWWWRRRRWWWR..',
  '........RRRRSSSSRRRR..',
  '........RRRSKSSKSRRR..',
  '........RRRSSSSSSRRR..',
  '........DRRRRRRRRRRD..',
  '.........DRRRRRRRRD...',
  '........RRRRRRRRRRRR..',
  '.........RRRR..RRRR...',
  '.........DDD....DDD...',
];
const ABAKUA_RED = '#d1201b';
const abakuaSprite = () =>
  paint('melkekrigen-abakua', COW_ROWS, {
    ...abakuPalette(ABAKUA_RED),
    P: ABAKUA_RED,
  });
const ROUNDS: Vec[] = [
  { x: -3, y: 2.2 },
  { x: 0, y: 3 },
  { x: 3, y: 2.2 },
  { x: 3.2, y: 0 },
  { x: 0, y: 2.4 },
  { x: -3.2, y: 0 },
];
const STEP_SECONDS = 4;

/** Walks from one spot to the next around the farm, with a short stop at each */
const abakuaAt = (seconds: number) => {
  const step = Math.floor(seconds / STEP_SECONDS);
  const part = clamp(((seconds % STEP_SECONDS) / STEP_SECONDS) * 1.5, 0, 1);
  const from = ROUNDS[step % ROUNDS.length];
  const to = ROUNDS[(step + 1) % ROUNDS.length];
  return {
    x: ABAKUA.x + from.x + (to.x - from.x) * part,
    y: ABAKUA.y + from.y + (to.y - from.y) * part,
    walking: part < 1,
  };
};

const GENERAL_SIZE = 20;
const GENERAL_DETAIL = 5;
const generals = new Map<Leader, HTMLCanvasElement>();

/** The generals need more room, for hats and what they carry */
export const leaderSprite = (leader: Leader) => {
  if (leader === 'abakua') return abakuaSprite();
  const known = generals.get(leader);
  if (known) return known;
  const { color } = ORGS[leader];
  const canvas = document.createElement('canvas');
  canvas.width = GENERAL_SIZE * GENERAL_DETAIL;
  canvas.height = GENERAL_SIZE * GENERAL_DETAIL;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(GENERAL_DETAIL, GENERAL_DETAIL);
  ctx.translate(2, 4);
  const body = paint(`melkekrigen-${leader}`, COW_ROWS, {
    ...abakuPalette(color),
    P: color,
  });
  ctx.drawImage(body, 0, 0);
  OUTFITS[leader].forEach(([x, y, w, h, fill]) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  });
  generals.set(leader, canvas);
  return canvas;
};
/** Drawn this much bigger, so that the cow itself is as big as Abakua */
export const leaderScale = (leader: Leader) =>
  leader === 'abakua' ? 1 : GENERAL_SIZE / 16;

export const settlerSprite = () =>
  paint('melkekrigen-settler', SETTLER, {
    ...abakuPalette('#d9a066'),
    Y: '#e6b655',
    C: '#c0392b',
    O: '#ffffff',
    B: '#6d4c41',
  });

/** Abakua sends too many to draw them all */
const COWS_PER_COW = 40;
const COW_SCALE: Record<Cow, number> = {
  speider: 0.8,
  raider: 1,
  strong: 1.25,
  guard: 1.25,
};

const PEAK = [
  '......S......',
  '.....SSS.....',
  '.....SSs.....',
  '....SSSss....',
  '....SRSsD....',
  '...SRRRDsD...',
  '...RRRRDDD...',
  '..RRRRRDDDD..',
  '.RRRRRRDDDDD.',
  '.RRRRRRRDDDD.',
  'RRRRRRRRDDDDD',
];
const PAIL = [
  '...HHHHHH...',
  '..H......H..',
  '.H........H.',
  '.H........H.',
  'LWWWWWWWWWWL',
  'YWWWWWWWWWWD',
  'YYLLYYYYYYDD',
  '.YLYYYYYYDD.',
  '.YLYYYYYYDD.',
  '.OOOOOOOOOO.',
  '..LYYYYYDD..',
  '..LYYYYYDD..',
  '..YYYYYDDD..',
];
export const pailSprite = () =>
  paint('melkekrigen-pail', PAIL, {
    H: '#b8860b',
    W: '#ffffff',
    Y: '#f2c230',
    L: '#ffe58a',
    D: '#cf9a1c',
    O: '#b8860b',
  });
const TUFT = ['G.G.G', '.GGG.', '..G..'];
const STONES = ['.BB..', 'BBBb.', 'BbbbB'];
const DUNE = ['..OOOO..', 'OO....OO'];
const COLORS = {
  S: '#ffffff',
  s: '#d3dde7',
  R: '#8793a0',
  D: '#66727f',
  G: '#4c8a3c',
  B: '#a88d5f',
  b: '#8f7650',
  O: '#b08c52',
};
const PEAKS = Array.from({ length: 1150 }, () => ({
  x: random() * MAP_SIZE,
  y: random() * MAP_SIZE,
  size: 58 + random() * 50,
}))
  .filter((p) => landAt(p).ground === 'mountain')
  .sort((a, b) => a.y - b.y);
const DETAILS = Array.from({ length: 2300 }, () => {
  const spot = { x: random() * MAP_SIZE, y: random() * MAP_SIZE };
  const { ground } = landAt(spot);
  const name =
    ground === 'grass'
      ? 'tuft'
      : ground === 'sand'
        ? random() < 0.3
          ? 'stones'
          : 'dune'
        : null;
  return { ...spot, name };
}).filter((d) => d.name);
const DETAIL_ROWS = { tuft: TUFT, stones: STONES, dune: DUNE };

export type Camera = { x: number; y: number; units: number };

/** Which farms the map shows, besides my own */
export type Only = 'mates' | 'wonders' | null;

const shows = (only: Only, place: Place) =>
  !only ||
  place.owner === 'me' ||
  (only === 'mates' ? place.mate : place.wonder !== undefined);

export type Scene = {
  world: World;
  places: Place[];
  only: Only;
  selected: string | null;
  spot: Vec | null;
  spotFree: boolean;
  camera: Camera;
};

const BARN_SIZE = 58;
/** Around the farms that belong to players */
export const RING = {
  me: '#c0392b',
  player: '#6a3fb5',
  mate: '#2f9e2f',
  wonder: '#0b8f8f',
};

export const mapDpr = () => Math.min(2, window.devicePixelRatio || 1);

const TREE_DETAIL = 3;
let treeArt: HTMLCanvasElement | null = null;
const treeSprite = () => {
  if (treeArt) return treeArt;
  treeArt = document.createElement('canvas');
  treeArt.width = 52 * TREE_DETAIL;
  treeArt.height = 58 * TREE_DETAIL;
  const ctx = treeArt.getContext('2d')!;
  ctx.scale(TREE_DETAIL, TREE_DETAIL);
  drawTree(ctx, 26, 51, 1);
  return treeArt;
};

/** What nobody has built on. Farms never move, so it only changes when there are more of them */
let free = { places: -1, trees: TREES, details: DETAILS };
const freeLand = (places: Place[]) => {
  if (free.places !== places.length) {
    const farms = places.filter((p) => p.owner !== 'npc');
    free = {
      places: places.length,
      trees: TREES.filter((t) => !farms.some((p) => dist(p, t) < 1.6)),
      details: DETAILS.filter((d) => !places.some((p) => dist(p, d) < 1.2)),
    };
  }
  return free;
};

const land = { key: '', canvas: null as HTMLCanvasElement | null };

/** The ground with everything that stands still, drawn again only when the camera moves */
const landLayer = (canvas: HTMLCanvasElement, scene: Scene) => {
  const { camera, places } = scene;
  const key = [
    canvas.width,
    canvas.height,
    camera.x,
    camera.y,
    camera.units,
    places.length,
  ].join();
  land.canvas ??= document.createElement('canvas');
  if (land.key === key) return land.canvas;
  land.key = key;
  if (
    land.canvas.width !== canvas.width ||
    land.canvas.height !== canvas.height
  ) {
    land.canvas.width = canvas.width;
    land.canvas.height = canvas.height;
  }
  const { ctx, scale, cx, cy } = startFrame(
    land.canvas,
    camera.units * UNIT,
    { x: camera.x * UNIT, y: camera.y * UNIT },
    WORLD,
  );
  const halfW = canvas.width / scale / 2;
  const halfH = canvas.height / scale / 2;
  const visible = (x: number, y: number, margin = 80) =>
    Math.abs(x - cx) < halfW + margin && Math.abs(y - cy) < halfH + margin;
  ctx.fillStyle = '#eaf0f6';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(landPicture(MAP_SIZE), 0, 0, WORLD.w, WORLD.h);
  ctx.fillStyle = 'rgba(160, 185, 208, 0.3)';
  const far = camera.units > 90;
  DRIFTS.forEach((d) => {
    if (!far && visible(d.x, d.y)) ctx.fillRect(d.x, d.y, d.w, 3);
  });
  const { trees, details } = freeLand(places);
  details.forEach((d) => {
    if (camera.units > 70 || !d.name) return;
    const x = d.x * UNIT;
    const y = d.y * UNIT;
    if (!visible(x, y)) return;
    const art = paint(`melkekrigen-${d.name}`, DETAIL_ROWS[d.name], COLORS);
    ctx.drawImage(art, x, y, art.width * 3, art.height * 3);
  });
  PEAKS.forEach((p) => {
    const x = p.x * UNIT;
    const y = p.y * UNIT;
    if (!visible(x, y, 140)) return;
    const art = paint('melkekrigen-peak', PEAK, COLORS);
    ctx.drawImage(art, x - p.size / 2, y - p.size * 0.7, p.size, p.size * 0.85);
  });
  const tree = treeSprite();
  ctx.imageSmoothingEnabled = true;
  trees.forEach((t, i) => {
    const x = t.x * UNIT;
    const y = t.y * UNIT;
    if ((far && i % 3) || !visible(x, y)) return;
    ctx.drawImage(tree, x - 26 * t.s, y - 51 * t.s, 52 * t.s, 58 * t.s);
  });
  return land.canvas;
};

export const renderMap = (canvas: HTMLCanvasElement, scene: Scene): View => {
  const { world, places, camera } = scene;
  const view = startFrame(
    canvas,
    camera.units * UNIT,
    { x: camera.x * UNIT, y: camera.y * UNIT },
    WORLD,
  );
  const { ctx, scale } = view;
  const halfW = canvas.width / scale / 2;
  const halfH = canvas.height / scale / 2;
  const visible = (x: number, y: number, margin = 80) =>
    Math.abs(x - view.cx) < halfW + margin &&
    Math.abs(y - view.cy) < halfH + margin;
  const px = mapDpr() / scale;

  const far = camera.units > 90;
  const ground = landLayer(canvas, scene);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(ground, 0, 0);
  ctx.restore();

  const { now } = world;
  const { abakuaRaids } = world;
  const walking = [
    ...world.raids,
    ...world.mateRaids,
    ...world.incoming.filter((r) => r.uid !== ABAKUA_UID),
    ...abakuaRaids,
  ].map((raid) => ({
    raid,
    own: raid.uid === world.uid,
    enemy: raid.kind === 'raid' && raid.uid !== world.uid,
    back: Boolean(raid.result),
    home: raid.result?.home ?? 0,
  }));
  walking.forEach(({ raid, own, enemy }) => {
    ctx.strokeStyle = own ? '#c0392b' : enemy ? '#e08a00' : RING.wonder;
    ctx.lineWidth = 2 * px;
    ctx.setLineDash([6 * px, 6 * px]);
    ctx.beginPath();
    ctx.moveTo(raid.fx * UNIT, raid.fy * UNIT);
    ctx.lineTo(raid.tx * UNIT, raid.ty * UNIT);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  const labels: (() => void)[] = [];
  const mineLast = places
    .filter((p) => p.id === scene.selected || shows(scene.only, p))
    .sort((a, b) => Number(a.owner === 'me') - Number(b.owner === 'me'));
  mineLast.forEach((place) => {
    const x = place.x * UNIT;
    const y = place.y * UNIT;
    if (!visible(x, y)) return;
    const abakua = place.id === ABAKUA.id;
    const size = Math.max(
      abakua ? BARN_SIZE * 2.4 : BARN_SIZE,
      (abakua ? 40 : far ? (place.owner === 'npc' ? 14 : 20) : 28) * px,
    );
    if (place.owner !== 'npc') {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.9, 0, Math.PI * 2);
      const ring = RING[place.mate ? 'mate' : place.owner];
      ctx.fillStyle = ring;
      ctx.strokeStyle = ring;
      ctx.lineWidth = 3 * px;
      ctx.globalAlpha = 0.22;
      ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (place.wonder !== undefined) {
      ctx.strokeStyle = RING.wonder;
      ctx.lineWidth = 5 * px;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.9 + 8 * px, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pail = world.hasPail(place.id);
    if (pail) {
      const glow = size * (1.25 + Math.sin(performance.now() / 350) * 0.08);
      const light = ctx.createRadialGradient(x, y, size * 0.3, x, y, glow);
      light.addColorStop(0, 'rgba(255, 205, 40, 0.95)');
      light.addColorStop(1, 'rgba(255, 205, 40, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(x - glow, y - glow, glow * 2, glow * 2);
    }
    if (place.id === scene.selected) {
      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 2 * px;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y + size * 0.4,
        size * 0.75,
        size * 0.26,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    if (place.wonder !== undefined) {
      const wide = size * 1.3;
      const tall = (wide * WONDER_H) / WONDER_W;
      const scale = wide / WONDER_W;
      ctx.save();
      ctx.translate(x - wide / 2, y + size * 0.5 - tall);
      ctx.scale(scale, scale);
      ctx.translate(-STATUE.x, -STATUE.y);
      drawWonder(
        ctx,
        lookOf(world.wonderAt(place.id), now),
        performance.now() / 1000,
        true,
      );
      ctx.restore();
    } else {
      const art = abakua
        ? castleSprite()
        : barnSprite(place.color, place.level);
      ctx.drawImage(
        art,
        x - size / 2,
        y - size / 2,
        size,
        (size * art.height) / art.width,
      );
    }
    if (place.owner === 'me') {
      const pole = size * (place.wonder === undefined ? 0.34 : 0.68);
      ctx.fillStyle = '#25313d';
      ctx.fillRect(x + pole, y - size * 0.45, 1.5 * px, size * 0.5);
      ctx.fillStyle = '#e21617';
      ctx.fillRect(x + pole, y - size * 0.45, 10 * px, 7 * px);
    }
    if (pail) {
      const big = Math.max(size * 0.5, 18 * px);
      ctx.drawImage(
        pailSprite(),
        x - size * 0.4 - big / 2,
        y + size * 0.1,
        big,
        big * 1.08,
      );
    }
    if (place.alliance) {
      const wide = Math.max(size * 0.42, (far ? 12 : 16) * px);
      ctx.drawImage(
        emblemSprite(place.alliance.emblem),
        x - size * 0.95 - wide / 2,
        y - size * 0.85,
        wide,
        wide * 1.125,
      );
    }
    const important =
      abakua ||
      pail ||
      place.wonder !== undefined ||
      place.id === scene.selected;
    if (place.owner === 'npc' && camera.units > 45 && !important) return;
    if (place.owner === 'player' && far && !important) return;
    labels.push(() => {
      ctx.font = `600 ${12 * px}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3 * px;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = place.owner === 'me' ? '#8f2a20' : '#25313d';
      const top = y + size / 2 + 18 * px;
      ctx.strokeText(place.name, x, top);
      ctx.fillText(place.name, x, top);
      const more = [
        place.player,
        place.alliance?.name,
        place.wonder !== undefined && `Underverk nivå ${place.wonder}`,
      ].filter(Boolean) as string[];
      ctx.font = `${11 * px}px sans-serif`;
      more.forEach((text, i) => {
        ctx.strokeText(text, x, top + 13 * px * (i + 1));
        ctx.fillText(text, x, top + 13 * px * (i + 1));
      });
    });
  });

  const beat = performance.now() / 130;
  const drawHop = (
    image: HTMLCanvasElement,
    x: number,
    y: number,
    size: number,
    phase = 0,
  ) => {
    const hop = Math.abs(Math.sin(beat + phase)) * size * 0.14;
    ctx.drawImage(image, x - size / 2, y - size / 2 - hop, size, size);
    return hop;
  };
  if (camera.units <= 45 && !abakuaRaids.some((r) => r.leader === 'abakua')) {
    const { x, y, walking: moves } = abakuaAt(performance.now() / 1000);
    const size = 40;
    const hop = moves ? Math.abs(Math.sin(beat)) * 6 : 0;
    ctx.fillStyle = 'rgba(40, 60, 40, 0.25)';
    ctx.fillRect(x * UNIT - 14, y * UNIT + size / 2 - 3, 28, 5);
    ctx.drawImage(
      abakuaSprite(),
      x * UNIT - size / 2,
      y * UNIT - size / 2 - hop,
      size,
      size,
    );
  }
  walking.forEach(({ raid, enemy, back, home }) => {
    const total = raid.arrive - raid.sent;
    const part = back
      ? clamp((home - now) / total, 0, 1)
      : clamp((now - raid.sent) / total, 0, 1);
    const x = (raid.fx + (raid.tx - raid.fx) * part) * UNIT;
    const y = (raid.fy + (raid.ty - raid.fy) * part) * UNIT;
    if (!visible(x, y, 200)) return;
    const size = Math.max(24, 18 * px);
    const turn = back ? -1 : 1;
    const toRight = (raid.tx - raid.fx) * turn > 0;

    if (raid.kind === 'settle') {
      const art = settlerSprite();
      const pixel = size / 16;
      const hop = Math.abs(Math.sin(beat)) * size * 0.14;
      ctx.save();
      ctx.translate(x, y - hop);
      if (!toRight) ctx.scale(-1, 1);
      ctx.drawImage(
        art,
        -14 * pixel,
        -10 * pixel,
        art.width * pixel,
        art.height * pixel,
      );
      ctx.restore();
      return;
    }

    if (raid.kind === 'milk' && !herdSize(raid.cows)) {
      const barrow = barrowSprite(back ? 0 : (raid.milk ?? 0));
      ctx.save();
      ctx.translate(x, y);
      if (toRight) ctx.scale(-1, 1);
      const helper = paint('melkekrigen-helper', COW_ROWS, {
        ...abakuPalette('#b5b1a8'),
        P: '#b5b1a8',
      });
      drawHop(helper, size * 0.75, -size * 0.1, size);
      ctx.drawImage(
        barrow,
        -size * 1.15,
        -size * 0.75,
        size * 1.7,
        size * 1.56,
      );
      ctx.restore();
      return;
    }

    const { leader } = raid;
    if (enemy && !leader) {
      drawHop(cowSprite('raider'), x, y, size);
      return;
    }

    const cows = COW_IDS.flatMap((cow) =>
      Array.from(
        { length: Math.ceil(aliveIn(raid)[cow] / (leader ? COWS_PER_COW : 1)) },
        () => cow,
      ),
    ).reverse();
    const across = Math.ceil(Math.sqrt(cows.length));
    const gap = Math.min(size * 0.95, Math.max(220, 50 * px) / across);
    const way = Math.max(
      0.01,
      dist({ x: raid.fx, y: raid.fy }, { x: raid.tx, y: raid.ty }),
    );
    const dx = ((raid.tx - raid.fx) / way) * turn;
    const dy = ((raid.ty - raid.fy) / way) * turn;
    let load = back ? 0 : (raid.milk ?? 0);
    const more = Math.max(1, load / (carryOf(raid.cows) || 1));
    cows
      .map((cow, i) => {
        const row = Math.floor(i / across);
        const inRow = Math.min(across, cows.length - row * across);
        const side = ((i % across) - (inRow - 1) / 2) * gap;
        const milk = Math.min(load, COWS[cow].carry * more);
        load -= milk;
        return {
          cow,
          i,
          milk,
          x: x - dx * row * gap - dy * side + Math.sin(i * 7.3) * gap * 0.35,
          y: y - dy * row * gap + dx * side + Math.cos(i * 4.1) * gap * 0.35,
        };
      })
      .sort((a, b) => a.y - b.y)
      .forEach((c) => {
        const cowSize = size * COW_SCALE[c.cow];
        const art = cowSprite(leader ? 'warrior' : c.cow);
        const hop = drawHop(art, c.x, c.y, cowSize, c.i * 1.7);
        if (!c.milk) return;
        const top = c.y - cowSize / 2 - hop;
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(
          c.x - size * 0.2,
          top - size * 0.2,
          size * 0.4,
          size * 0.3,
        );
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(
          c.x - size * 0.2,
          top - size * 0.26,
          size * 0.4,
          size * 0.1,
        );
      });
    if (leader) {
      drawHop(
        leaderSprite(leader),
        x + dx * size * 2,
        y + dy * size * 2,
        size * 2.2 * leaderScale(leader),
      );
    }
  });
  labels.forEach((draw) => draw());

  if (scene.spot) {
    ctx.strokeStyle = scene.spotFree ? '#2e7d32' : '#c0392b';
    ctx.lineWidth = 3 * px;
    ctx.strokeRect(scene.spot.x * UNIT - 24, scene.spot.y * UNIT - 24, 48, 48);
  }
  return view;
};
