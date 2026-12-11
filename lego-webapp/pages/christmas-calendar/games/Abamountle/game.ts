import { HULLS, rotator } from './geometry';
import {
  GLASS_FLOOR,
  glassRadius,
  makeGlass,
  pieceHalfSize,
  sampleCount,
} from './glass';
import type { Vec3 } from './geometry';
import type { Glass, GlassKind } from './glass';

export const WIDTH = 280;
export const HEIGHT = 240;

export const PASS_AVERAGE = 85;

// Position-based dynamics: integrate, push pieces apart a few times, then
// derive velocity from how far each piece actually moved. Corrections stick,
// so piles stack instead of slowly sinking into each other.
const GRAVITY = 14;
const SUBSTEPS = 4;
const SOLVER_ITERATIONS = 8;
const MAX_SPEED = 9;
// Per-second damping of sliding/spin while touching something
const CONTACT_FRICTION = 14;
const CONTACT_SPIN_DAMPING = 10;
// Pieces that stay this slow for SLEEP_TIME freeze and act as solid ground
const SLEEP_SPEED = 0.18;
const SLEEP_TIME = 0.3;
// Pair candidates are gathered once per substep with this much slack
const NEIGHBOR_SLACK = 1.35;
// Spawn spread grows with the count so big drops don't pile up mid-air
const SPAWN_BASE = 1.4;
const SPAWN_PER_ITEM = 0.014;
const SNAP_RATE = 9;

export type ShapeKind = 'lego' | 'ball' | 'beer' | 'duck' | 'gift';

export type ItemColor = {
  color: string;
  light: string;
  dark: string;
  accent?: string;
};

export type RoundConfig = {
  shape: ShapeKind;
  unit: string;
  glassTint: string;
  glass: GlassKind;
  duration: number;
  colScale: number;
  // Collider squash along y (>1 = flatter), e.g. for flat LEGO bricks
  colSquash?: number;
  // Share of space the settled pieces fill; lower = smaller pieces
  packing?: number;
  palette: ItemColor[];
};

// Resting pieces ease toward these rotation steps so they lie flat
const SNAP_STEPS: Partial<Record<ShapeKind, { x: number; z: number }>> = {
  lego: { x: Math.PI, z: Math.PI },
  gift: { x: Math.PI / 2, z: Math.PI / 2 },
  beer: { x: Math.PI / 2, z: Math.PI },
  // Rubber ducks always come to rest upright
  duck: { x: Math.PI * 2, z: Math.PI * 2 },
};

const nearestStep = (angle: number, step: number) =>
  Math.round(angle / step) * step;

export const ROUNDS: RoundConfig[] = [
  {
    shape: 'lego',
    unit: 'klosser',
    glass: 'jar',
    glassTint: 'rgba(191, 232, 250, 0.10)',
    duration: 18,
    colScale: 1.16,
    colSquash: 1.7,
    palette: [
      { color: '#d1201b', light: '#e8524a', dark: '#8e0f0c' },
      { color: '#c01c17', light: '#df453e', dark: '#7b0d0a' },
      { color: '#a81612', light: '#d13b35', dark: '#660a08' },
      { color: '#f2f2f2', light: '#ffffff', dark: '#bdbdbd' },
      { color: '#c8d4e0', light: '#e6eef6', dark: '#8a9bae' },
    ],
  },
  {
    shape: 'ball',
    unit: 'kuler',
    glass: 'fishbowl',
    glassTint: 'rgba(210, 236, 255, 0.12)',
    duration: 18,
    colScale: 1.03,
    palette: [
      { color: '#d1201b', light: '#e8524a', dark: '#8e0f0c' },
      { color: '#c81d18', light: '#e24a42', dark: '#860d0a' },
      { color: '#d92520', light: '#ee5a52', dark: '#941210' },
    ],
  },
  {
    shape: 'beer',
    unit: 'pils',
    glass: 'tumbler',
    glassTint: 'rgba(255, 224, 150, 0.11)',
    duration: 18,
    colScale: 1.08,
    palette: [
      {
        color: '#e8a517',
        light: '#ffcf54',
        dark: '#a56e08',
        accent: '#f8f8f8',
      },
      {
        color: '#efb300',
        light: '#ffd966',
        dark: '#a57800',
        accent: '#f8f8f8',
      },
      {
        color: '#d47a16',
        light: '#f59c38',
        dark: '#8f4c08',
        accent: '#f8f8f8',
      },
      {
        color: '#f0c43c',
        light: '#ffe17d',
        dark: '#b38918',
        accent: '#f8f8f8',
      },
    ],
  },
  {
    shape: 'duck',
    unit: 'ender',
    glass: 'vase',
    glassTint: 'rgba(191, 232, 250, 0.10)',
    duration: 18,
    colScale: 0.88,
    palette: [
      {
        color: '#f5c400',
        light: '#ffe066',
        dark: '#b38900',
        accent: '#f0962a',
      },
      {
        color: '#f5c400',
        light: '#ffe066',
        dark: '#b38900',
        accent: '#f0962a',
      },
      {
        color: '#f5c400',
        light: '#ffe066',
        dark: '#b38900',
        accent: '#f0962a',
      },
      {
        color: '#d1201b',
        light: '#e8524a',
        dark: '#8e0f0c',
        accent: '#f0962a',
      },
      {
        color: '#f2f2f2',
        light: '#ffffff',
        dark: '#bdbdbd',
        accent: '#f0962a',
      },
    ],
  },
  {
    shape: 'gift',
    unit: 'pakker',
    // Big boxes can't fill the bowl's curved bottom, so they pack loosely
    packing: 0.42,
    glass: 'bowl',
    glassTint: 'rgba(255, 236, 180, 0.10)',
    duration: 16,
    colScale: 1.16,
    palette: [
      {
        color: '#d1201b',
        light: '#e8524a',
        dark: '#8e0f0c',
        accent: '#ffd069',
      },
      {
        color: '#1f7a3a',
        light: '#39b147',
        dark: '#114d23',
        accent: '#ffd069',
      },
      {
        color: '#f2f2f2',
        light: '#ffffff',
        dark: '#bdbdbd',
        accent: '#d1201b',
      },
      {
        color: '#2482eb',
        light: '#5fa4f9',
        dark: '#004895',
        accent: '#ffd069',
      },
      {
        color: '#efb300',
        light: '#ffd069',
        dark: '#a57800',
        accent: '#d1201b',
      },
    ],
  },
];

export type Item = {
  id: number;
  shape: ShapeKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  halfSize: number;
  colRadius: number;
  colSquash: number;
  hull: Vec3[] | null;
  color: string;
  light: string;
  dark: string;
  accent?: string;
  spawned: boolean;
  spawnAt: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  touching: boolean;
  stillTime: number;
  asleep: boolean;
};

export type Phase = 'ready' | 'playing' | 'reveal';

export type RoundResult = {
  roundIndex: number;
  actual: number;
  guess: number | null;
  accuracy: number;
  timedOut: boolean;
};

export const accuracyComment = (result: RoundResult): string => {
  if (result.timedOut && result.guess === null) return 'Tiden gikk ut';
  if (result.guess === result.actual) return 'Helt riktig!';
  if (result.accuracy >= 90) return 'Nesten perfekt!';
  if (result.accuracy >= 75) return 'Bra gjett!';
  if (result.accuracy >= 50) return 'Et stykke unna';
  return 'Langt unna';
};

export type State = {
  phase: Phase;
  roundIndex: number;
  targetCount: number;
  glass: Glass;
  items: Item[];
  timeLeft: number;
  duration: number;
  yaw: number;
  yawVel: number;
  hasDragged: boolean;
  revealProgress: number;
  lastResult: RoundResult | null;
  results: RoundResult[];
  elapsed: number;
};

const randomRange = (min: number, max: number) =>
  min + Math.random() * (max - min);

const createItem = (
  id: number,
  total: number,
  config: RoundConfig,
  glass: Glass,
  halfSize: number,
): Item => {
  const angle = Math.random() * Math.PI * 2;
  const maxSpawnR = glass.neckRadius * 0.62 - halfSize;
  const r = Math.sqrt(Math.random()) * Math.max(0.15, maxSpawnR);
  const tone = config.palette[id % config.palette.length];

  return {
    id,
    shape: config.shape,
    x: Math.cos(angle) * r,
    y: glass.height + randomRange(1.0, 1.8),
    z: Math.sin(angle) * r,
    vx: randomRange(-0.45, 0.45),
    vy: -2.2,
    vz: randomRange(-0.45, 0.45),
    rx: randomRange(0, Math.PI * 2),
    ry: randomRange(0, Math.PI * 2),
    rz: randomRange(0, Math.PI * 2),
    vrx: randomRange(-3.2, 3.2),
    vry: randomRange(-3.2, 3.2),
    vrz: randomRange(-3.2, 3.2),
    halfSize,
    colRadius: halfSize * config.colScale,
    colSquash: config.colSquash ?? 1,
    hull: HULLS[config.shape],
    color: tone.color,
    light: tone.light,
    dark: tone.dark,
    accent: tone.accent,
    spawned: false,
    spawnAt: (id / Math.max(1, total)) * (SPAWN_BASE + total * SPAWN_PER_ITEM),
    prevX: 0,
    prevY: 0,
    prevZ: 0,
    touching: false,
    stillTime: 0,
    asleep: false,
  };
};

export type Game = {
  state: State;
  start: () => void;
  step: (dt: number, dragging: boolean, reducedMotion: boolean) => void;
  submit: (guess: number | null, timedOut?: boolean) => RoundResult;
  rotateBy: (deltaYaw: number) => void;
  fling: (vel: number) => void;
};

export const createGame = (
  roundIndex: number,
  previousResults: RoundResult[] = [],
): Game => {
  const config = ROUNDS[roundIndex];
  const glass = makeGlass(config.glass);
  const targetCount = sampleCount();
  const halfSize = pieceHalfSize(
    glass,
    targetCount,
    config.colScale,
    config.colSquash ?? 1,
    config.packing,
  );

  const items = Array.from({ length: targetCount }, (_, i) =>
    createItem(i, targetCount, config, glass, halfSize),
  );
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmpColor = items[i].color;
    const tmpLight = items[i].light;
    const tmpDark = items[i].dark;
    const tmpAccent = items[i].accent;
    items[i].color = items[j].color;
    items[i].light = items[j].light;
    items[i].dark = items[j].dark;
    items[i].accent = items[j].accent;
    items[j].color = tmpColor;
    items[j].light = tmpLight;
    items[j].dark = tmpDark;
    items[j].accent = tmpAccent;
  }

  const state: State = {
    phase: 'ready',
    roundIndex,
    targetCount,
    glass,
    items,
    timeLeft: config.duration,
    duration: config.duration,
    yaw: 0.35,
    yawVel: 0,
    hasDragged: false,
    revealProgress: 0,
    lastResult: null,
    results: previousResults,
    elapsed: 0,
  };

  type Pair = { a: Item; b: Item; nx: number; ny: number; nz: number };

  const squashOf = (a: Item, b: Item) => (a.colSquash + b.colSquash) * 0.5;

  // Candidate pairs from a uniform grid, so 200 pieces don't cost 20 000
  // pair checks per solver iteration
  const findPairs = (active: Item[]): Pair[] => {
    const cell = active[0].colRadius * 2 * NEIGHBOR_SLACK;
    const key = (ix: number, iy: number, iz: number) =>
      ((ix + 64) * 128 + (iy + 64)) * 128 + (iz + 64);
    const grid = new Map<number, Item[]>();
    for (const c of active) {
      const k = key(
        Math.floor(c.x / cell),
        Math.floor(c.y / cell),
        Math.floor(c.z / cell),
      );
      const bucket = grid.get(k);
      if (bucket) bucket.push(c);
      else grid.set(k, [c]);
    }

    const pairs: Pair[] = [];
    for (const a of active) {
      const ix = Math.floor(a.x / cell);
      const iy = Math.floor(a.y / cell);
      const iz = Math.floor(a.z / cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const bucket = grid.get(key(ix + dx, iy + dy, iz + dz));
            if (!bucket) continue;
            for (const b of bucket) {
              if (b.id <= a.id || (a.asleep && b.asleep)) continue;
              const reach = (a.colRadius + b.colRadius) * NEIGHBOR_SLACK;
              const ddx = b.x - a.x;
              const ddy = b.y - a.y;
              const ddz = b.z - a.z;
              if (ddx * ddx + ddy * ddy + ddz * ddz < reach * reach) {
                pairs.push({ a, b, nx: 0, ny: 0, nz: 0 });
              }
            }
          }
        }
      }
    }
    return pairs;
  };

  // Push two pieces apart along their (y-squashed) center line. Sleeping
  // pieces don't move, so everything above them gets pushed out instead.
  const separate = (pair: Pair) => {
    const { a, b } = pair;
    const squash = squashOf(a, b);
    let dx = b.x - a.x;
    let dy = (b.y - a.y) * squash;
    let dz = b.z - a.z;
    let distSq = dx * dx + dy * dy + dz * dz;
    const minDist = a.colRadius + b.colRadius;
    if (distSq >= minDist * minDist) return;

    if (distSq < 1e-8) {
      dx = 0.01;
      dy = 0.02;
      dz = 0.01;
      distSq = dx * dx + dy * dy + dz * dz;
    }
    const dist = Math.sqrt(distSq);
    pair.nx = dx / dist;
    pair.ny = dy / dist;
    pair.nz = dz / dist;

    const wa = a.asleep ? 0 : 1;
    const wb = b.asleep ? 0 : 1;
    const depth = (minDist - dist) / (wa + wb);
    a.x -= pair.nx * depth * wa;
    a.y -= (pair.ny * depth * wa) / squash;
    a.z -= pair.nz * depth * wa;
    b.x += pair.nx * depth * wb;
    b.y += (pair.ny * depth * wb) / squash;
    b.z += pair.nz * depth * wb;
    a.touching = true;
    b.touching = true;
  };

  // Keep every hull point above the glass floor and inside the glass wall,
  // so no corner, stud or handle pokes through the glass. `hull` is the
  // piece's hull already rotated for this substep (null = sphere).
  const contain = (c: Item, hull: Vec3[] | null) => {
    let lowest = -c.halfSize;
    if (hull) {
      lowest = Infinity;
      for (const p of hull) lowest = Math.min(lowest, p.y);
    }
    const minY = GLASS_FLOOR - lowest;
    if (c.y < minY) {
      c.y = minY;
      c.touching = true;
    }

    const points = hull ?? [{ x: 0, y: 0, z: 0 }];
    const inset = hull ? 0 : c.halfSize;
    for (const p of points) {
      const px = c.x + p.x;
      const pz = c.z + p.z;
      const r = Math.hypot(px, pz);
      const depth = r - (glassRadius(glass, c.y + p.y) - inset);
      if (depth > 0 && r > 1e-5) {
        c.x -= (px / r) * depth;
        c.z -= (pz / r) * depth;
        c.touching = true;
      }
    }
  };

  const snapError = (c: Item) => {
    const snap = SNAP_STEPS[c.shape];
    if (!snap) return 0;
    return Math.max(
      Math.abs(nearestStep(c.rx, snap.x) - c.rx),
      Math.abs(nearestStep(c.rz, snap.z) - c.rz),
    );
  };

  const stepPhysics = (h: number) => {
    const active: Item[] = [];
    const awake: Item[] = [];
    for (const c of state.items) {
      if (!c.spawned) continue;
      active.push(c);
      if (c.asleep) continue;
      awake.push(c);

      c.prevX = c.x;
      c.prevY = c.y;
      c.prevZ = c.z;
      c.vy -= GRAVITY * h;
      c.x += c.vx * h;
      c.y += c.vy * h;
      c.z += c.vz * h;
      c.rx += c.vrx * h;
      c.ry += c.vry * h;
      c.rz += c.vrz * h;
      c.touching = false;
    }
    if (awake.length === 0) return;

    // Orientation is fixed during the solve, so rotate each hull once
    const hulls = new Map<Item, Vec3[] | null>();
    for (const c of awake) {
      const rotate = rotator(c.rx, c.ry, c.rz);
      hulls.set(c, c.hull ? c.hull.map((v) => rotate(v, c.halfSize)) : null);
    }

    const pairs = findPairs(active);
    for (let iteration = 0; iteration < SOLVER_ITERATIONS; iteration++) {
      for (const pair of pairs) separate(pair);
      for (const c of awake) contain(c, hulls.get(c) ?? null);
    }

    for (const c of awake) {
      c.vx = (c.x - c.prevX) / h;
      c.vy = (c.y - c.prevY) / h;
      c.vz = (c.z - c.prevZ) / h;
      const speed = Math.hypot(c.vx, c.vy, c.vz);
      if (speed > MAX_SPEED) {
        const k = MAX_SPEED / speed;
        c.vx *= k;
        c.vy *= k;
        c.vz *= k;
      }
    }

    // Friction: damp the sliding part of each contact's relative velocity
    const friction = 1 - Math.exp(-CONTACT_FRICTION * h);
    for (const { a, b, nx, ny, nz } of pairs) {
      if (nx === 0 && ny === 0 && nz === 0) continue;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const rvz = b.vz - a.vz;
      const relN = rvx * nx + rvy * ny + rvz * nz;
      const tx = (rvx - relN * nx) * friction;
      const ty = (rvy - relN * ny) * friction;
      const tz = (rvz - relN * nz) * friction;
      const wa = a.asleep ? 0 : 1;
      const wb = b.asleep ? 0 : 1;
      const share = 1 / Math.max(1, wa + wb);
      a.vx += tx * wa * share;
      a.vy += ty * wa * share;
      a.vz += tz * wa * share;
      b.vx -= tx * wb * share;
      b.vy -= ty * wb * share;
      b.vz -= tz * wb * share;
    }

    const spinDamp = Math.exp(-CONTACT_SPIN_DAMPING * h);
    const airSpinDamp = Math.exp(-1.2 * h);
    const snapAmount = 1 - Math.exp(-SNAP_RATE * h);
    for (const c of awake) {
      if (!c.touching) {
        c.vrx *= airSpinDamp;
        c.vry *= airSpinDamp;
        c.vrz *= airSpinDamp;
        c.stillTime = 0;
        continue;
      }

      // Floor/wall friction on whatever isn't resolved by pair friction
      c.vx *= 1 - friction * 0.5;
      c.vz *= 1 - friction * 0.5;
      c.vrx *= spinDamp;
      c.vry *= spinDamp;
      c.vrz *= spinDamp;

      const speed = Math.hypot(c.vx, c.vy, c.vz);
      const snap = SNAP_STEPS[c.shape];
      if (snap && speed < SLEEP_SPEED * 2) {
        c.rx += (nearestStep(c.rx, snap.x) - c.rx) * snapAmount;
        c.rz += (nearestStep(c.rz, snap.z) - c.rz) * snapAmount;
      }

      if (speed < SLEEP_SPEED && snapError(c) < 0.03) {
        c.stillTime += h;
        if (c.stillTime >= SLEEP_TIME) {
          c.asleep = true;
          c.vx = c.vy = c.vz = 0;
          c.vrx = c.vry = c.vrz = 0;
        }
      } else {
        c.stillTime = 0;
      }
    }
  };

  const spawnDue = () => {
    for (const c of state.items) {
      if (!c.spawned && state.elapsed >= c.spawnAt) {
        c.spawned = true;
      }
    }
  };

  const start = () => {
    if (state.phase !== 'ready') return;
    state.phase = 'playing';
    state.elapsed = 0;
  };

  const step = (dt: number, dragging: boolean, reducedMotion: boolean) => {
    if (!dragging) {
      state.yaw += state.yawVel * dt;
      state.yawVel *= Math.exp(-6 * dt);
      if (!reducedMotion && Math.abs(state.yawVel) < 0.05) {
        state.yaw += 0.12 * dt;
      }
    }

    if (state.phase === 'playing') {
      state.elapsed += dt;
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      spawnDue();

      const subDt = dt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        stepPhysics(subDt);
      }
    } else if (state.phase === 'reveal') {
      state.elapsed += dt;
      // Late drops keep falling in and settling during the reveal
      spawnDue();
      const subDt = dt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        stepPhysics(subDt);
      }
      state.revealProgress = Math.min(1, state.revealProgress + dt / 1.1);
    }
  };

  const submit = (guess: number | null, timedOut = false): RoundResult => {
    if (state.lastResult) return state.lastResult;

    // Submitted early: drop the rest in quick succession rather than all at
    // once in the same spot
    let next = state.elapsed;
    for (const c of state.items) {
      if (c.spawned) continue;
      c.spawnAt = next;
      next += 0.012;
    }

    const accuracy =
      guess === null
        ? 0
        : Math.max(
            0,
            Math.round(
              100 -
                (Math.abs(guess - state.targetCount) / state.targetCount) * 100,
            ),
          );

    const result: RoundResult = {
      roundIndex: state.roundIndex,
      actual: state.targetCount,
      guess,
      accuracy,
      timedOut,
    };

    state.phase = 'reveal';
    state.revealProgress = 0;
    state.lastResult = result;
    state.results = [...state.results, result];
    return result;
  };

  const rotateBy = (deltaYaw: number) => {
    state.yaw += deltaYaw;
    state.hasDragged = true;
  };

  const fling = (vel: number) => {
    state.yawVel = Math.max(-6, Math.min(6, vel));
  };

  return { state, start, step, submit, rotateBy, fling };
};
