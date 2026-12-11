import { ORGS } from '../Bodegaen/roster';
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

export const PASS_AVERAGE = 80;

const GRAVITY = 14;
const SUBSTEPS = 4;
const RELAX_PASSES = 3;
// Spawn spread grows with the count so big drops don't pile up mid-air
const SPAWN_BASE = 1.4;
const SPAWN_PER_ITEM = 0.014;
const SNAP_RATE = 9;

export type ShapeKind = 'lego' | 'abakule' | 'beer' | 'medal' | 'gift';

export type ItemColor = {
  color: string;
  light: string;
  dark: string;
  accent?: string;
};

export type RoundConfig = {
  name: string;
  hint: string;
  shape: ShapeKind;
  unit: string;
  startLabel: string;
  glassLabel: string;
  glassTint: string;
  glass: GlassKind;
  duration: number;
  colScale: number;
  // Collider squash along y (>1 = flatter), e.g. for flat LEGO bricks
  colSquash?: number;
  palette: ItemColor[];
};

// Resting pieces ease toward these rotation steps so they lie flat
const SNAP_STEPS: Partial<
  Record<ShapeKind, { x: number; z: number; xOffset?: number }>
> = {
  lego: { x: Math.PI, z: Math.PI },
  gift: { x: Math.PI / 2, z: Math.PI / 2 },
  // Flat in its x/y plane, so it lies down when rx = ±π/2
  medal: { x: Math.PI, z: Math.PI, xOffset: Math.PI / 2 },
  beer: { x: Math.PI / 2, z: Math.PI },
};

const nearestStep = (angle: number, step: number, offset = 0) =>
  offset + Math.round((angle - offset) / step) * step;

const COMMITTEE_PALETTE: ItemColor[] = Object.values(ORGS).map(
  ({ color, light, dark }) => ({ color, light, dark }),
);

export const ROUNDS: RoundConfig[] = [
  {
    name: 'LEGO-klosser fra Webkom',
    hint: 'Webkom har tømt LEGO-kassa i glasset! Dra for å snu glasset og gjett hvor mange klosser som faller oppi.',
    shape: 'lego',
    unit: 'klosser',
    startLabel: 'Slipp klossene!',
    glassLabel: 'ABAKUS',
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
    name: 'Abakuler til juletreet',
    hint: 'Røde abakuler og julekuler ruller ned i glasset! Kuler pakker tettere enn klosser – hvor mange er det?',
    shape: 'abakule',
    unit: 'abakuler',
    startLabel: 'Slipp abakulene!',
    glassLabel: 'ABAKULER',
    glass: 'fishbowl',
    glassTint: 'rgba(210, 236, 255, 0.12)',
    duration: 18,
    colScale: 1.03,
    palette: [
      {
        color: '#d1201b',
        light: '#e8524a',
        dark: '#8e0f0c',
        accent: '#ffd069',
      },
      {
        color: '#c01c17',
        light: '#df453e',
        dark: '#7b0d0a',
        accent: '#ffd069',
      },
      {
        color: '#e22922',
        light: '#ff7068',
        dark: '#9b1310',
        accent: '#ffd069',
      },
      {
        color: '#a81612',
        light: '#d13b35',
        dark: '#660a08',
        accent: '#ffd069',
      },
      {
        color: '#efb300',
        light: '#ffd069',
        dark: '#a57800',
        accent: '#ffd069',
      },
      {
        color: '#f2f2f2',
        light: '#ffffff',
        dark: '#bdbdbd',
        accent: '#ffd069',
      },
    ],
  },
  {
    name: 'Pils på LaBamba',
    hint: 'LaBamba fyller opp til julebord! Hvor mange pils har havnet i glasset?',
    shape: 'beer',
    unit: 'pils',
    startLabel: 'Hell oppi pilsen!',
    glassLabel: 'LABAMBA',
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
    name: 'Komitédaljer på Kontoret',
    hint: 'Komiteene har delt ut daljer for innsatsen i år. Hvor mange havnet i vasen på Kontoret?',
    shape: 'medal',
    unit: 'daljer',
    startLabel: 'Slipp daljene!',
    glassLabel: 'KONTORET',
    glass: 'vase',
    glassTint: 'rgba(191, 232, 250, 0.10)',
    duration: 18,
    colScale: 0.8,
    colSquash: 4,
    palette: COMMITTEE_PALETTE,
  },
  {
    name: 'Julepakke-innspurten',
    hint: 'Siste runde! Små julepakker i full fart. Få minst 80 % i snitt for å åpne luken!',
    shape: 'gift',
    unit: 'pakker',
    startLabel: 'Slipp pakkene!',
    glassLabel: 'GOD JUL',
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
};

export type Phase = 'ready' | 'playing' | 'reveal';

export type RoundResult = {
  roundIndex: number;
  actual: number;
  guess: number | null;
  accuracy: number;
  timedOut: boolean;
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
  };
};

export const accuracyComment = (result: RoundResult): string => {
  if (result.timedOut && result.guess === null) {
    return 'Tiden gikk ut før du fikk gjettet!';
  }
  if (result.guess === result.actual) {
    return 'Spot on! Rett inn i Bankkom!';
  }
  if (result.accuracy >= 92) {
    return 'Imponerende øyemål! Webkom er stolte.';
  }
  if (result.accuracy >= 80) {
    return 'Godt gjettet! Solid kontroll.';
  }
  if (result.accuracy >= 60) {
    return 'Ikke verst, men litt slingringsmonn.';
  }
  return 'Litt mye på LaBamba i kveld?';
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
  );

  // Shuffle palette assignment order so colors mix naturally across drops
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

  const pushOffWall = (c: Item, nx: number, nz: number, depth: number) => {
    c.x -= nx * depth;
    c.z -= nz * depth;
    const vRad = c.vx * nx + c.vz * nz;
    if (vRad > 0) {
      c.vx -= 1.2 * vRad * nx;
      c.vz -= 1.2 * vRad * nz;
      c.vx *= 0.85;
      c.vz *= 0.85;
    }
  };

  // Keep every hull point above the glass floor and inside the conical wall,
  // so no corner, stud or handle pokes through the glass.
  const contain = (c: Item) => {
    const rotate = rotator(c.rx, c.ry, c.rz);
    const pts = c.hull ? c.hull.map((v) => rotate(v, c.halfSize)) : null;

    let lowest = -c.halfSize;
    if (pts) {
      lowest = Infinity;
      for (const p of pts) lowest = Math.min(lowest, p.y);
    }
    const minY = GLASS_FLOOR - lowest;
    if (c.y < minY) {
      c.y = minY;
      if (c.vy < 0) c.vy = -c.vy * 0.18;
      c.vx *= 0.78;
      c.vz *= 0.78;
      c.vrx *= 0.78;
      c.vry *= 0.78;
      c.vrz *= 0.78;
    }

    if (!pts) {
      const rDist = Math.hypot(c.x, c.z);
      const depth = rDist - (glassRadius(glass, c.y) - c.halfSize);
      if (depth > 0 && rDist > 1e-5) {
        pushOffWall(c, c.x / rDist, c.z / rDist, depth);
      }
      return;
    }

    for (const p of pts) {
      const px = c.x + p.x;
      const pz = c.z + p.z;
      const r = Math.hypot(px, pz);
      const depth = r - glassRadius(glass, c.y + p.y);
      if (depth > 0 && r > 1e-5) {
        pushOffWall(c, px / r, pz / r, depth);
      }
    }
  };

  const stepPhysics = (subDt: number) => {
    const active: Item[] = [];
    for (const c of state.items) {
      if (!c.spawned) continue;
      active.push(c);
      c.vy -= GRAVITY * subDt;
      c.x += c.vx * subDt;
      c.y += c.vy * subDt;
      c.z += c.vz * subDt;
      c.rx += c.vrx * subDt;
      c.ry += c.vry * subDt;
      c.rz += c.vrz * subDt;
    }

    for (let pass = 0; pass < RELAX_PASSES; pass++) {
      // Pairwise item separation & impulse
      for (let i = 0; i < active.length; i++) {
        const a = active[i];
        for (let j = i + 1; j < active.length; j++) {
          const b = active[j];
          const squash = (a.colSquash + b.colSquash) * 0.5;
          let dx = b.x - a.x;
          let dy = (b.y - a.y) * squash;
          let dz = b.z - a.z;
          let distSq = dx * dx + dy * dy + dz * dz;
          const minDist = a.colRadius + b.colRadius;
          if (distSq >= minDist * minDist) continue;

          if (distSq < 1e-8) {
            dx = 0.01;
            dy = 0.02;
            dz = 0.01;
            distSq = dx * dx + dy * dy + dz * dz;
          }
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;

          a.x -= nx * overlap;
          a.y -= (ny * overlap) / squash;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.y += (ny * overlap) / squash;
          b.z += nz * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const rvz = b.vz - a.vz;
          const relN = rvx * nx + rvy * ny + rvz * nz;

          if (relN < 0) {
            const restitution = 0.14;
            const jImp = -(1 + restitution) * relN * 0.5;
            a.vx -= jImp * nx;
            a.vy -= jImp * ny;
            a.vz -= jImp * nz;
            b.vx += jImp * nx;
            b.vy += jImp * ny;
            b.vz += jImp * nz;

            // Tangential damping & subtle spin transfer on fast impacts
            const tx = rvx - relN * nx;
            const ty = rvy - relN * ny;
            const tz = rvz - relN * nz;
            a.vx += tx * 0.075;
            a.vy += ty * 0.075;
            a.vz += tz * 0.075;
            b.vx -= tx * 0.075;
            b.vy -= ty * 0.075;
            b.vz -= tz * 0.075;

            if (-relN > 0.8) {
              const spinBoost = Math.min(1.5, -relN * 0.2);
              a.vrx += tz * spinBoost;
              a.vrz -= tx * spinBoost;
              b.vrx -= tz * spinBoost;
              b.vrz += tx * spinBoost;
            }
          }
        }
      }

      for (const c of active) {
        contain(c);
      }
    }

    // Settle damping for resting items
    for (const c of active) {
      const speedSq = c.vx * c.vx + c.vy * c.vy + c.vz * c.vz;
      if (speedSq < 0.0625 && c.y < glass.height) {
        const damp = Math.exp(-8 * subDt);
        c.vx *= damp;
        c.vy *= damp;
        c.vz *= damp;
        c.vrx *= damp;
        c.vry *= damp;
        c.vrz *= damp;

        const snap = SNAP_STEPS[c.shape];
        if (snap) {
          const k = 1 - Math.exp(-SNAP_RATE * subDt);
          c.rx += (nearestStep(c.rx, snap.x, snap.xOffset) - c.rx) * k;
          c.rz += (nearestStep(c.rz, snap.z) - c.rz) * k;
          c.vrx *= damp;
          c.vrz *= damp;
        }
      } else {
        const angDamp = Math.exp(-1.2 * subDt);
        c.vrx *= angDamp;
        c.vry *= angDamp;
        c.vrz *= angDamp;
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

      for (const c of state.items) {
        if (!c.spawned && state.elapsed >= c.spawnAt) {
          c.spawned = true;
        }
      }

      const subDt = dt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        stepPhysics(subDt);
      }
    } else if (state.phase === 'reveal') {
      state.elapsed += dt;
      // Keep physics settling slightly so late drops still rest nicely
      const subDt = dt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        stepPhysics(subDt);
      }
      state.revealProgress = Math.min(1, state.revealProgress + dt / 1.1);
    }
  };

  const submit = (guess: number | null, timedOut = false): RoundResult => {
    if (state.lastResult) return state.lastResult;

    // Ensure all items are spawned if submitted early
    for (const c of state.items) {
      c.spawned = true;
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
