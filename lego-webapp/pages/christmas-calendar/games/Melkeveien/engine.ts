import { DEFAULT_UPGRADES } from './upgrades';
import type {
  BossKind,
  EnemyKind,
  GameEvent,
  GameWorld,
  InputState,
  PickupKind,
  PlatformKind,
  Upgrades,
} from './types';

export const WORLD_W = 580;
export const WORLD_H = 680;
export const MOBILE_WORLD_W = 360;
export const MOBILE_WORLD_H = 660;
export const GRAVITY = 1520;
export const BASE_JUMP_VY = -640;
export const PIXELS_PER_METER = 4;

type BossSpec = {
  kind: BossKind;
  name: string;
  baseHp: number;
  reward: number;
  color: string;
  minHeight: number;
  weight: number;
};

const BOSS_ROSTER: BossSpec[] = [
  {
    kind: 'tihlde',
    name: 'TIHLDE-pyton',
    baseHp: 10,
    reward: 24,
    color: '#2f6fd6',
    minHeight: 0,
    weight: 4,
  },
  {
    kind: 'online',
    name: 'Online-ugla',
    baseHp: 13,
    reward: 30,
    color: '#f9b759',
    minHeight: 0,
    weight: 4,
  },
  {
    kind: 'emil',
    name: 'EMIL-elgen',
    baseHp: 18,
    reward: 40,
    color: '#4ade80',
    minHeight: 2000,
    weight: 3,
  },
  {
    kind: 'mannhullet',
    name: 'Mannhullet-ubåten',
    baseHp: 19,
    reward: 44,
    color: '#eab308',
    minHeight: 2000,
    weight: 3,
  },
  {
    kind: 'nabla',
    name: 'Nabla-vokteren',
    baseHp: 24,
    reward: 56,
    color: '#a855f7',
    minHeight: 3400,
    weight: 2,
  },
  {
    kind: 'delta',
    name: 'Delta-prisme',
    baseHp: 25,
    reward: 60,
    color: '#f97316',
    minHeight: 3400,
    weight: 2,
  },
  {
    kind: 'omega',
    name: 'Omega-kongen',
    baseHp: 31,
    reward: 80,
    color: '#f2c94c',
    minHeight: 4800,
    weight: 1.5,
  },
];

/** Deterministic Mulberry32 step (used for seeded world generation & verification) */
const nextSeeded = (state: number): [number, number] => {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
};

const worldRand = (w: GameWorld): number => {
  const [next, val] = nextSeeded(w.worldRng);
  w.worldRng = next;
  return val;
};

const worldRange = (w: GameWorld, min: number, max: number): number =>
  min + worldRand(w) * (max - min);

const combatRand = (w: GameWorld): number => {
  const [next, val] = nextSeeded(w.combatRng);
  w.combatRng = next;
  return val;
};

const combatRange = (w: GameWorld, min: number, max: number): number =>
  min + combatRand(w) * (max - min);

const createRandomSeed = (): number => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] >>> 0 || 0x1a2b3c4d;
  }
  return ((Math.random() * 0xffffffff) ^ Date.now()) >>> 0 || 0x1a2b3c4d;
};

export const BOSS_KINDS: BossKind[] = [
  'tihlde',
  'online',
  'emil',
  'mannhullet',
  'nabla',
  'delta',
  'omega',
];

export const pickRandomBossSpec = (
  heightM: number,
  lastKind?: BossKind | null,
  rng: () => number = Math.random,
): BossSpec => {
  const unlocked = BOSS_ROSTER.filter((b) => heightM >= b.minHeight);
  const pool =
    unlocked.length > 1 && lastKind
      ? unlocked.filter((b) => b.kind !== lastKind)
      : unlocked;
  const total = pool.reduce((sum, b) => sum + b.weight, 0);
  let roll = rng() * total;
  for (const spec of pool) {
    roll -= spec.weight;
    if (roll <= 0) return spec;
  }
  return pool[0];
};

const BOSS_MILESTONES = [1200, 2500, 3800, 5000, 6800];

const nextBossThreshold = (index: number): number => {
  if (index < BOSS_MILESTONES.length) return BOSS_MILESTONES[index];
  return 6800 + (index - 4) * 1800;
};

/** Number of boss arenas that sit at or below `heightM` (used for leaderboard verification) */
export const bossesRequiredByHeight = (heightM: number): number => {
  let count = 0;
  while (heightM >= nextBossThreshold(count)) {
    count += 1;
    if (count > 50) break;
  }
  return count;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const emit = (w: GameWorld, ev: GameEvent) => {
  w.events.push(ev);
};

const spawnParticles = (
  w: GameWorld,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 160,
) => {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = speed * (0.35 + Math.random() * 0.75);
    const maxLife = 0.28 + Math.random() * 0.35;
    w.particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 30,
      size: 3 + Math.floor(Math.random() * 4),
      color,
      life: maxLife,
      maxLife,
    });
  }
};

const addFloat = (
  w: GameWorld,
  x: number,
  y: number,
  text: string,
  color = '#fef08a',
) => {
  w.floats.push({ x, y, text, color, life: 0.9 });
};

const fillMilkTank = (w: GameWorld, amount: number) => {
  if (w.player.milkWaveTimer > 0) return;
  const mult = 1 + (w.upgrades.shield - 1) * 0.3;
  w.player.milkTank = Math.min(100, w.player.milkTank + amount * mult);
};

const jumpVelocity = (u: Upgrades) => BASE_JUMP_VY * (1 + (u.jump - 1) * 0.085);

const generateRow = (w: GameWorld, y: number, allowHazard: boolean) => {
  const heightM = Math.max(0, Math.floor((w.startY - y) / PIXELS_PER_METER));
  const diff = Math.min(1, heightM / 5500);

  const pw = Math.round(78 - diff * 14);
  const px = worldRange(w, 14, w.width - pw - 14);

  let kind: PlatformKind = 'solid';
  const roll = worldRand(w);
  const trampChance = 0.08 + (w.upgrades.rocket - 1) * 0.015;
  const fragileChance = heightM > 60 ? 0.17 + diff * 0.08 : 0;
  const movingChance = heightM > 180 ? 0.14 + diff * 0.16 : 0;
  if (roll < trampChance) {
    kind = 'trampoline';
  } else if (roll < trampChance + fragileChance) {
    kind = 'fragile';
  } else if (roll < trampChance + fragileChance + movingChance) {
    kind = 'moving';
  }

  const vx =
    kind === 'moving' ? (worldRand(w) < 0.5 ? -1 : 1) * (62 + diff * 68) : 0;

  w.platforms.push({
    id: ++w.nextId,
    x: px,
    y,
    w: pw,
    h: 14,
    kind,
    vx,
    broken: false,
    bounceAnim: 0,
  });

  // If fragile, usually spawn a nearby solid helper so climb stays fair
  if (kind === 'fragile' && worldRand(w) < 0.72) {
    const sx =
      px > w.width / 2
        ? worldRange(w, 16, w.width / 2 - pw)
        : worldRange(w, w.width / 2, w.width - pw - 16);
    w.platforms.push({
      id: ++w.nextId,
      x: sx,
      y: y + worldRange(w, -12, 12),
      w: pw,
      h: 14,
      kind: 'solid',
      vx: 0,
      broken: false,
      bounceAnim: 0,
    });
  }

  // Abakuler beads & milky powerups! (Avoid spawning rockets right before a boss approach)
  const itemRoll = worldRand(w);
  const nearBoss = heightM > w.nextBossHeight - 200;
  const rocketChance = 0.025 + (w.upgrades.rocket - 1) * 0.01;
  if (!nearBoss && itemRoll < rocketChance && heightM > 120) {
    w.pickups.push({
      id: ++w.nextId,
      x: px + pw / 2,
      y: y - 22,
      kind: 'rocket',
      bob: worldRand(w) * 6,
      collected: false,
    });
  } else if (itemRoll < rocketChance + 0.025 && heightM > 180) {
    w.pickups.push({
      id: ++w.nextId,
      x: px + pw / 2,
      y: y - 22,
      kind: 'cape',
      bob: worldRand(w) * 6,
      collected: false,
    });
  } else if (itemRoll < rocketChance + 0.048 && heightM > 240) {
    const pKind: PickupKind = worldRand(w) < 0.55 ? 'shield' : 'magnet';
    w.pickups.push({
      id: ++w.nextId,
      x: px + pw / 2,
      y: y - 22,
      kind: pKind,
      bob: worldRand(w) * 6,
      collected: false,
    });
  } else if (worldRand(w) < 0.34 + (w.upgrades.magnet - 1) * 0.05) {
    // 1 or 3-arc of gleaming red Abakuler!
    if (worldRand(w) < 0.35) {
      for (let i = -1; i <= 1; i++) {
        w.pickups.push({
          id: ++w.nextId,
          x: Math.max(24, Math.min(w.width - 24, px + pw / 2 + i * 26)),
          y: y - 28 - (i === 0 ? 12 : 0),
          kind: 'bead',
          bob: i * 0.8,
          collected: false,
        });
      }
    } else {
      w.pickups.push({
        id: ++w.nextId,
        x: px + pw / 2,
        y: y - 24,
        kind: 'bead',
        bob: worldRand(w) * 6,
        collected: false,
      });
    }
  }

  // Regular enemies along the climb!
  if (allowHazard && heightM > 140 && worldRand(w) < 0.1 + diff * 0.11) {
    const er = worldRand(w);
    let eKind: EnemyKind = 'thilde';
    if (heightM >= 2000 && er < 0.28) eKind = 'thrower';
    else if (heightM > 900 && er < 0.46) eKind = 'iceguard';
    else if (heightM > 450 && er < 0.68) eKind = 'ufo';
    else if (er < 0.84) eKind = 'flyer';

    const maxHp = eKind === 'iceguard' || eKind === 'thrower' ? 2 : 1;
    const canShoot =
      eKind === 'thrower' || (eKind === 'ufo' && heightM >= 2600);
    const ex = worldRange(w, 36, w.width - 76);
    const ey = y - 42;
    w.enemies.push({
      id: ++w.nextId,
      x: ex,
      y: ey,
      w: 38,
      h: 36,
      vx:
        eKind === 'thilde' || eKind === 'thrower'
          ? (worldRand(w) < 0.5 ? -1 : 1) * (eKind === 'thrower' ? 36 : 45)
          : (worldRand(w) < 0.5 ? -1 : 1) * (72 + diff * 45),
      baseY: ey,
      kind: eKind,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      phase: worldRand(w) * Math.PI * 2,
      attackTimer: eKind === 'thrower' ? 1.5 : 1.9,
      canShoot,
    });
  }
};

/** Generates seeded climb rows up to `targetY`, pausing cleanly at the next boss perch */
const advanceWorldGeneration = (w: GameWorld, targetY: number) => {
  if (w.boss) return;
  const nextArenaFloorY = w.startY - w.nextBossHeight * PIXELS_PER_METER;
  const nextPerchY = nextArenaFloorY + 210;
  while (!w.boss && w.nextPlatformY > targetY) {
    if (w.nextPlatformY <= nextPerchY + 62) {
      prepareBossApproach(w);
      break;
    }
    generateRow(w, w.nextPlatformY, true);
    w.nextPlatformY -= worldRange(w, 54, 78);
  }
};

export const createWorld = (
  upgrades: Upgrades = DEFAULT_UPGRADES,
  phase: 'menu' | 'playing' = 'playing',
  width = WORLD_W,
  height = WORLD_H,
  seed?: number,
  showTutorial = false,
): GameWorld => {
  const worldSeed = (seed ?? createRandomSeed()) >>> 0 || 0x1a2b3c4d;
  const startY = height - 92;
  const w: GameWorld = {
    seed: worldSeed,
    worldRng: worldSeed,
    combatRng: (worldSeed ^ 0x9e3779b9) >>> 0 || 0x5d6e7f8a,
    phase,
    dyingTimer: 0,
    width,
    height,
    cameraY: 0,
    maxHeight: 0,
    startY,
    nextPlatformY: startY - 62,
    nextBossHeight: nextBossThreshold(0),
    bossIndex: 0,
    lastBossKind: null,
    runAbakuler: 0,
    runBosses: 0,
    runBossesTotal: 0,
    runBossKinds: [],
    runDuration: 0,
    runJumps: 0,
    runShots: 0,
    runMilestones: [],
    runPlatformProofs: [],
    combo: 0,
    comboTimer: 0,
    wonThisRun: false,
    justWonBanner: 0,
    bossBannerTimer: 0,
    bossBannerText: '',
    bossSkyBlend: 0,
    tutorialStep: showTutorial && phase === 'playing' ? 0 : 3,
    tutorialTimer: 0,
    tutorialSteerTime: 0,
    shakeTimer: 0,
    time: 0,
    nextId: 1,
    upgrades: { ...upgrades },
    player: {
      x: width / 2 - 22,
      y: startY - 46,
      vx: 0,
      vy: jumpVelocity(upgrades),
      w: 44,
      h: 44,
      facing: 1,
      rocketTimer: 0,
      capeTimer: 0,
      magnetTimer: 0,
      shieldCharges: Math.max(0, upgrades.shield - 1),
      invulnTimer: phase === 'playing' ? 0.4 : 0,
      milkTank: 0,
      milkWaveTimer: 0,
      shootCooldown: 0,
      flipSpin: 0,
      dizzySpin: 0,
      knockedByHit: false,
      shootAnim: 0,
    },
    platforms: [],
    pickups: [],
    enemies: [],
    shots: [],
    boss: null,
    hazards: [],
    particles: [],
    floats: [],
    ripples: [],
    events: [],
  };

  // Wide safe starting floor across the arena width
  const floorCount = width < 480 ? 4 : 5;
  const slotW = (width - 24) / floorCount;
  for (let i = 0; i < floorCount; i++) {
    w.platforms.push({
      id: ++w.nextId,
      x: Math.round(12 + i * slotW + 4),
      y: startY,
      w: Math.round(slotW - 8),
      h: 14,
      kind: i === floorCount - 2 ? 'trampoline' : 'solid',
      vx: 0,
      broken: false,
      bounceAnim: 0,
    });
  }

  // Pre-populate upward sky deterministically from seed
  advanceWorldGeneration(w, -height * 1.4);

  return w;
};

export const addTapRipple = (w: GameWorld, x: number, y: number) => {
  w.ripples.push({ x, y, life: 0.28 });
};

/** Fires Abakua's Milk Attack (respecting Melke-kanon upgrade levels 1..5!) */
export const fireMilkShot = (
  w: GameWorld,
  aimX: number | null = null,
): boolean => {
  const p = w.player;
  if (w.phase !== 'playing' || p.shootCooldown > 0) return false;

  const lv = w.upgrades.milk;
  const cd = [0.8, 0.7, 0.62, 0.68, 0.58][Math.min(4, lv - 1)];
  const dmg = 1;
  const mega = lv === 3 || lv >= 5;
  const radius = mega ? 7.5 : lv >= 2 ? 6 : 5.5;
  const speed = 760;

  const cx = p.x + p.w / 2;
  const cy = p.y + 4;

  // Base aim vector (mostly straight up, tilted smoothly toward tap/click X!)
  let baseVx = 0;
  if (aimX !== null) {
    const dx = aimX - cx;
    baseVx = Math.max(-240, Math.min(240, dx * 1.35));
    p.facing = dx < -10 ? -1 : dx > 10 ? 1 : p.facing;
  }

  const pushShot = (yOff = 0) => {
    w.shots.push({
      id: ++w.nextId,
      x: cx,
      y: cy + yOff,
      vx: baseVx,
      vy: -speed,
      damage: dmg,
      radius,
      mega,
    });
  };

  if (lv <= 3) {
    pushShot(0);
  } else {
    // Lv 4 & Lv 5: Two straight shots firing out of the exact same place (no spread)
    pushShot(-26);
    pushShot(4);
  }

  p.shootCooldown = cd;
  p.shootAnim = 0.14;
  w.runShots += 1;
  emit(w, 'milk');
  spawnParticles(w, cx, cy, '#ffffff', 4, 90);
  return true;
};

/** Unleashes a frothy Helmelk-bølge attack when Abakua's Melketank reaches 100%! */
export const triggerMilkWave = (w: GameWorld): boolean => {
  const p = w.player;
  if (w.phase !== 'playing' || p.milkTank < 100 || p.milkWaveTimer > 0) {
    return false;
  }
  p.milkTank = 0;
  p.milkWaveTimer = 1.0;
  p.invulnTimer = Math.max(p.invulnTimer, 1.1);
  w.shakeTimer = 0.2;

  // Fire a focused 5-drop milk burst (pure attack — projectiles only clear hazards on collision)
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI * 0.8 + (i / 4) * (Math.PI * 0.6);
    w.shots.push({
      id: ++w.nextId,
      x: cx,
      y: cy,
      vx: Math.cos(ang) * 420,
      vy: Math.sin(ang) * 620 - 120,
      damage: 1,
      radius: 7,
      mega: true,
    });
  }
  w.runShots += 1;
  spawnParticles(w, cx, cy, '#ffffff', 16, 220);
  spawnParticles(w, cx, cy, '#bae6fd', 10, 170);
  addFloat(w, cx, cy - 16, 'HELMELK-BØLGE!', '#ffffff');
  emit(w, 'milk_wave');
  return true;
};

/** Pre-builds the boss perch ledge, natural stair-steps up, and the open boss arena ahead! */
const prepareBossApproach = (w: GameWorld) => {
  const spec = pickRandomBossSpec(w.nextBossHeight, w.lastBossKind, () =>
    worldRand(w),
  );
  w.lastBossKind = spec.kind;
  const scaleTier = Math.floor(w.bossIndex / 3);
  const heightHpBonus = Math.min(
    0.75,
    (Math.max(0, w.nextBossHeight - 1200) / 8800) * 0.75,
  );
  const hp = Math.round(spec.baseHp * (1 + heightHpBonus));
  const title = spec.name;
  // Height-based boss attack tier (1 = base move, 2 = +2nd attack, 3 = +3rd attack)
  const altitudeAboveUnlock = w.nextBossHeight - Math.max(1200, spec.minHeight);
  const tier: 1 | 2 | 3 =
    altitudeAboveUnlock >= 2600 ? 3 : altitudeAboveUnlock >= 1200 ? 2 : 1;

  const arenaFloorY = w.startY - w.nextBossHeight * PIXELS_PER_METER;
  const arenaTopY = arenaFloorY - (w.height - 56);
  const perchY = arenaFloorY + 210;
  const perchLeft = worldRand(w) < 0.5;
  const perchW = 116;
  const perchX = perchLeft ? 16 : w.width - 16 - perchW;
  const bossX = perchX + (perchW - 96) / 2;
  const bossY = perchY - 76;

  // Guaranteed solid approach step right below the perch so the player always has a clean climb
  const bridgeW = 94;
  const bridgeX = perchLeft
    ? Math.round(w.width * 0.58 - bridgeW / 2)
    : Math.round(w.width * 0.42 - bridgeW / 2);
  w.platforms.push({
    id: ++w.nextId,
    x: bridgeX,
    y: perchY + 64,
    w: bridgeW,
    h: 14,
    kind: 'solid',
    vx: 0,
    broken: false,
    bounceAnim: 0,
  });

  // The ledge where the boss waits for you!
  w.platforms.push({
    id: ++w.nextId,
    x: perchX,
    y: perchY,
    w: perchW,
    h: 14,
    kind: 'solid',
    vx: 0,
    broken: false,
    bounceAnim: 0,
  });

  // Companion viewing ledge on the opposite side so you can look over at the boss waiting
  const oppW = 86;
  const oppX = perchLeft ? w.width - 24 - oppW : 24;
  w.platforms.push({
    id: ++w.nextId,
    x: oppX,
    y: perchY + 10,
    w: oppW,
    h: 14,
    kind: 'solid',
    vx: 0,
    broken: false,
    bounceAnim: 0,
  });

  // Two clean stepping ledges guiding the player naturally up onto the boss arena deck
  const step1W = 90;
  const step1X = perchLeft
    ? Math.round(w.width * 0.46 - step1W / 2)
    : Math.round(w.width * 0.54 - step1W / 2);
  const step2W = 90;
  const step2X = perchLeft
    ? Math.round(w.width * 0.28 - step2W / 2)
    : Math.round(w.width * 0.72 - step2W / 2);

  for (const [sx, sy, sw] of [
    [step1X, arenaFloorY + 140, step1W],
    [step2X, arenaFloorY + 70, step2W],
  ]) {
    w.platforms.push({
      id: ++w.nextId,
      x: sx,
      y: sy,
      w: sw,
      h: 14,
      kind: 'solid',
      vx: 0,
      broken: false,
      bounceAnim: 0,
    });
    w.pickups.push({
      id: ++w.nextId,
      x: sx + sw / 2,
      y: sy - 24,
      kind: 'bead',
      bob: worldRand(w) * 6,
      collected: false,
    });
  }

  // Seamless full-width Boss Arena Deck + 1 gentle moving mid-platform
  w.platforms.push({
    id: ++w.nextId,
    x: -16,
    y: arenaFloorY,
    w: w.width + 32,
    h: 16,
    kind: 'solid',
    vx: 0,
    broken: false,
    bounceAnim: 0,
  });
  w.platforms.push({
    id: ++w.nextId,
    x: Math.round(w.width / 2 - 46),
    y: arenaFloorY - 104,
    w: 92,
    h: 14,
    kind: 'moving',
    vx: 64,
    broken: false,
    bounceAnim: 0,
  });

  w.boss = {
    kind: spec.kind,
    name: title,
    state: 'perched',
    x: bossX,
    y: bossY,
    w: 96,
    h: 76,
    vx: 118 + w.bossIndex * 16,
    hp,
    maxHp: hp,
    attackTimer: 1.2,
    hitFlash: 0,
    phase: 0,
    enterProgress: 0,
    enraged: false,
    supplyTimer: 4.5,
    swoopTimer: 0,
    level: w.bossIndex + 1,
    tier,
    attackCycle: 0,
    perchX: bossX,
    perchY: bossY,
    leadStartX: bossX,
    leadStartY: bossY,
    leadProgress: 0,
    arenaFloorY,
    arenaTopY,
    reward: spec.reward + scaleTier * 18,
  };

  w.nextPlatformY = arenaFloorY - 68;
};

/** Deterministic climb-out ledge ladder placed above a defeated boss arena */
const spawnClimbOutLedges = (
  w: GameWorld,
  arenaFloorY: number,
  withEffects: boolean,
) => {
  const stepGap = 72;
  const climbLedges = 9;
  const pw = 86;
  const lanes = [0.22, 0.72, 0.34, 0.66, 0.24, 0.74, 0.45, 0.22, 0.72];
  for (let i = 0; i < climbLedges; i++) {
    const ly = arenaFloorY - 68 - i * stepGap;
    const lx = Math.max(
      16,
      Math.min(w.width - pw - 16, Math.round(w.width * lanes[i] - pw / 2)),
    );
    w.platforms.push({
      id: ++w.nextId,
      x: lx,
      y: ly,
      w: pw,
      h: 14,
      kind: 'solid',
      vx: 0,
      broken: false,
      bounceAnim: 0,
      spawnAnim: withEffects ? 1 : 0,
    });
    if (withEffects) {
      spawnParticles(w, lx + pw / 2, ly + 6, '#e0f2fe', 7, 110);
      if (i < 6) {
        w.pickups.push({
          id: ++w.nextId,
          x: lx + pw / 2,
          y: ly - 24,
          kind: 'bead',
          bob: i * 0.6,
          collected: false,
        });
      }
    }
  }
  w.nextPlatformY = arenaFloorY - 68 - climbLedges * stepGap;
};

/**
 * Deterministically reconstructs the static platform coordinates and boss
 * sequence for a given (seed, upgrades, viewport) up to `maxHeight`.
 * Used to verify that leaderboard runs genuinely interacted with their seeded world.
 */
export const generateSeededWorldLayout = (
  seed: number,
  upgrades: Upgrades,
  isMobile: boolean,
  maxHeight: number,
): { staticPlatforms: Set<string>; bossKinds: BossKind[] } => {
  const width = isMobile ? MOBILE_WORLD_W : WORLD_W;
  const height = isMobile ? MOBILE_WORLD_H : WORLD_H;
  const w = createWorld(upgrades, 'playing', width, height, seed);
  const targetY = w.startY - (maxHeight + 180) * PIXELS_PER_METER;
  const bossKinds: BossKind[] = [];

  for (let guard = 0; guard < 40 && w.nextPlatformY > targetY; guard++) {
    advanceWorldGeneration(w, targetY);
    if (w.boss) {
      bossKinds.push(w.boss.kind);
      const { arenaFloorY } = w.boss;
      w.bossIndex += 1;
      w.nextBossHeight = nextBossThreshold(w.bossIndex);
      w.boss = null;
      spawnClimbOutLedges(w, arenaFloorY, false);
    }
  }

  const staticPlatforms = new Set<string>();
  for (const pl of w.platforms) {
    if (pl.vx !== 0 || pl.x < 0 || pl.w > 220) continue;
    const dy = Math.round(w.startY - pl.y);
    if (dy >= 0 && dy <= 65535) {
      staticPlatforms.add(`${Math.round(pl.x)},${dy}`);
    }
  }

  return { staticPlatforms, bossKinds };
};

const defeatBoss = (w: GameWorld) => {
  const b = w.boss;
  if (!b) return;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const { arenaFloorY, arenaTopY } = b;

  w.runBosses += 1;
  w.runBossesTotal += 1;
  w.runBossKinds.push(b.kind);
  w.runAbakuler += b.reward;
  w.bossIndex += 1;
  w.nextBossHeight = nextBossThreshold(w.bossIndex);
  w.boss = null;
  w.hazards = [];
  w.shakeTimer = 0.4;

  spawnParticles(w, cx, cy, '#f2c94c', 34, 340);
  spawnParticles(w, cx, cy, '#d1201b', 22, 260);
  spawnParticles(w, cx, cy, '#ffffff', 18, 220);
  addFloat(w, cx, cy, `SEIER! +${b.reward} ABAKULER`, '#f2c94c');
  emit(w, 'boss_defeat');

  // Defeating your first boss completes Slot 22 while the climb continues infinitely!
  if (!w.wonThisRun) {
    w.wonThisRun = true;
    w.justWonBanner = 3.4;
    emit(w, 'win');
  }

  // Brief celebratory grace (no forced rocket launch — new ledges appear so you climb out naturally!)
  w.player.invulnTimer = Math.max(w.player.invulnTimer, 1.5);

  // Materialize a natural climb-out ladder of ledges inside & above the arena!
  spawnClimbOutLedges(w, arenaFloorY, true);

  // Continue normal sky generation above the climb-out ledges
  advanceWorldGeneration(w, arenaTopY - w.height * 1.4);
};

const startDying = (w: GameWorld, byHit: boolean) => {
  if (w.phase !== 'playing') return;
  const p = w.player;
  w.phase = 'dying';
  w.dyingTimer = byHit ? 1.1 : 0.65;
  p.knockedByHit = byHit;
  p.rocketTimer = 0;
  p.capeTimer = 0;
  p.milkWaveTimer = 0;
  w.shakeTimer = byHit ? 0.35 : 0.15;

  if (byHit) {
    // Classic Doodle Jump bonk-pop + dizzy spin tumble off the screen!
    p.vy = -380;
    p.vx = p.x + p.w / 2 < w.width / 2 ? 125 : -125;
    spawnParticles(w, p.x + p.w / 2, p.y + p.h / 2, '#f2c94c', 14, 210);
    spawnParticles(w, p.x + p.w / 2, p.y + p.h / 2, '#d1201b', 10, 170);
    addFloat(w, p.x + p.w / 2, p.y - 6, 'BONK!', '#f2c94c');
    emit(w, 'hurt');
    emit(w, 'fall');
  } else {
    p.vy = Math.max(p.vy, 380);
    emit(w, 'fall');
  }
};

const hurtPlayer = (w: GameWorld) => {
  const p = w.player;
  if (p.invulnTimer > 0 || p.rocketTimer > 0 || p.milkWaveTimer > 0) return;

  if (p.shieldCharges > 0) {
    p.shieldCharges -= 1;
    p.invulnTimer = 1.4;
    p.vy = Math.min(p.vy, -520);
    w.shakeTimer = 0.25;
    spawnParticles(w, p.x + p.w / 2, p.y + p.h / 2, '#ffffff', 16, 200);
    addFloat(w, p.x + p.w / 2, p.y, 'BOBLE!', '#bae6fd');
    emit(w, 'hurt');
    return;
  }

  // Classic Doodle Jump rule: 1 unprotected hit (enemy or boss) triggers dizzy fall!
  startDying(w, true);
};

const TOUCH_STEER_GAIN = 1.7;
const TOUCH_STEER_LEAD = 180;

export const steerByDrag = (w: GameWorld, input: InputState, dx: number) => {
  const center = w.player.x + w.player.w / 2;
  const target = (input.pointerSteerX ?? center) + dx * TOUCH_STEER_GAIN;
  input.pointerSteerX = Math.max(
    center - TOUCH_STEER_LEAD,
    Math.min(center + TOUCH_STEER_LEAD, target),
  );
};

export const stepWorld = (w: GameWorld, input: InputState, rawDt: number) => {
  w.events = [];
  const dt = Math.min(0.04, Math.max(0.001, rawDt));
  w.time += dt;

  if (w.shakeTimer > 0) w.shakeTimer = Math.max(0, w.shakeTimer - dt);
  if (w.bossBannerTimer > 0)
    w.bossBannerTimer = Math.max(0, w.bossBannerTimer - dt);
  if (w.justWonBanner > 0) w.justWonBanner = Math.max(0, w.justWonBanner - dt);

  // Update particles & floating texts even on gameover
  for (const pt of w.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 420 * dt;
    pt.life -= dt;
  }
  w.particles = w.particles.filter((pt) => pt.life > 0);
  for (const fl of w.floats) {
    fl.y -= 42 * dt;
    fl.life -= dt;
  }
  w.floats = w.floats.filter((fl) => fl.life > 0);
  for (const rp of w.ripples) {
    rp.life -= dt;
  }
  w.ripples = w.ripples.filter((rp) => rp.life > 0);

  if (w.comboTimer > 0) {
    w.comboTimer = Math.max(0, w.comboTimer - dt);
    if (w.comboTimer === 0) w.combo = 0;
  }

  if (w.phase === 'menu') {
    // Gentle idle bounce on the title screen so the world feels alive!
    const p = w.player;
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    if (p.y + p.h >= w.startY) {
      p.y = w.startY - p.h;
      p.vy = BASE_JUMP_VY * 0.85;
    }
    return;
  }

  if (w.phase === 'dying') {
    const p = w.player;
    w.dyingTimer -= dt;
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.dizzySpin += dt * (p.knockedByHit ? 11 : 7);

    // Classic Doodle Jump downward camera follow while falling off!
    if (!p.knockedByHit) {
      w.cameraY += Math.min(540, p.vy) * dt * 0.65;
    }

    // Little dizzy star trails while tumbling
    if (p.knockedByHit && Math.random() < 0.4) {
      spawnParticles(w, p.x + p.w / 2, p.y + 6, '#f2c94c', 1, 70);
    }

    const offBottom = p.y > w.cameraY + w.height + 64;
    if (w.dyingTimer <= 0 || (p.knockedByHit && offBottom)) {
      w.phase = 'gameover';
      emit(w, 'gameover');
    }
    return;
  }

  if (w.phase !== 'playing') return;

  w.runDuration += dt;
  const p = w.player;
  const u = w.upgrades;

  // Interactive first-run tutorial progression (never affects seeded world RNG)
  if (w.tutorialStep < 3) {
    w.tutorialTimer += dt;
    if (w.tutorialStep === 0) {
      if (Math.abs(p.vx) > 65) w.tutorialSteerTime += dt;
      if (w.tutorialSteerTime >= 0.35 || w.maxHeight >= 90) {
        w.tutorialStep = 1;
        w.tutorialTimer = 0;
      }
    } else if (w.tutorialStep === 1) {
      if (w.runShots > 0 || w.maxHeight >= 190) {
        w.tutorialStep = 2;
        w.tutorialTimer = 0;
      }
    } else if (w.tutorialStep === 2) {
      if (w.tutorialTimer >= 4.5 || p.milkWaveTimer > 0 || w.maxHeight >= 320) {
        w.tutorialStep = 3;
      }
    }
  }

  if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);
  if (p.shootAnim > 0) p.shootAnim = Math.max(0, p.shootAnim - dt);
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  if (p.flipSpin > 0) p.flipSpin = Math.max(0, p.flipSpin - dt * 2.2);

  // Horizontal steering (Keyboard, Swipe/Drag pointer, or Mobile Tilt!)
  const maxSpeed = 350 + (u.jump - 1) * 24;
  if (input.pointerSteerX !== null) {
    const center = p.x + p.w / 2;
    const diff = input.pointerSteerX - center;
    p.vx = Math.max(-maxSpeed * 1.25, Math.min(maxSpeed * 1.25, diff * 11));
    if (Math.abs(diff) > 4) p.facing = diff < 0 ? -1 : 1;
  } else {
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    if (dir === 0 && Math.abs(input.tiltX) > 0.06) {
      dir = Math.max(-1, Math.min(1, input.tiltX));
    }
    if (dir !== 0) {
      p.vx += (dir * maxSpeed - p.vx) * Math.min(1, dt * 16);
      p.facing = dir < 0 ? -1 : 1;
    } else {
      p.vx *= Math.pow(0.001, dt);
    }
  }

  // Active Helmelk-bølge frothy milk volley (pure attack, does not send Abakua flying!)
  if (p.milkWaveTimer > 0) {
    p.milkWaveTimer = Math.max(0, p.milkWaveTimer - dt);
    if (p.shootCooldown <= 0) {
      fireMilkShot(w, null);
      p.shootCooldown = 0.45;
    }
    if (Math.random() < 0.5) {
      spawnParticles(w, p.x + p.w / 2, p.y + p.h / 2, '#ffffff', 2, 110);
    }
  }

  // Smooth boss sky atmosphere blend
  if (w.boss?.state === 'fighting') {
    w.bossSkyBlend = Math.min(1, w.bossSkyBlend + dt * 2.2);
  } else if (w.boss?.state === 'leading') {
    w.bossSkyBlend = Math.min(0.35, w.bossSkyBlend + dt * 1.1);
  } else {
    w.bossSkyBlend = Math.max(0, w.bossSkyBlend - dt * 1.6);
  }

  // Milk-Carton Rocket boost or Propeller soar!
  const inBossFight = w.boss?.state === 'fighting';
  if (p.rocketTimer > 0) {
    p.rocketTimer = Math.max(0, p.rocketTimer - dt);
    p.vy = inBossFight ? -480 : -1120;
    spawnParticles(w, p.x + p.w / 2, p.y + p.h, '#ffffff', 2, 120);
    spawnParticles(w, p.x + p.w / 2, p.y + p.h, '#bae6fd', 1, 90);
  } else if (p.capeTimer > 0) {
    p.capeTimer = Math.max(0, p.capeTimer - dt);
    // Initial propeller soar, then smooth hover-glide when descending
    if (p.capeTimer > 1.4 && !inBossFight) {
      p.vy = -760;
    } else {
      p.vy += GRAVITY * dt;
      if (p.vy > 210) p.vy = 210;
    }
  } else {
    p.vy += GRAVITY * dt;
  }

  // Shooting (Tap/Click/Space/Up OR Auto-Melk!)
  if (input.shoot || input.autoShoot) {
    fireMilkShot(w, input.aimX);
  }

  const prevBottom = p.y + p.h;
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Classic Doodle Jump horizontal wrap-around!
  const lap = w.width + p.w;
  if (p.x + p.w < 0) {
    p.x = w.width;
    if (input.pointerSteerX !== null) input.pointerSteerX += lap;
  } else if (p.x > w.width) {
    p.x = -p.w;
    if (input.pointerSteerX !== null) input.pointerSteerX -= lap;
  }

  // Keep player inside vertical boss arena ceiling during active boss fight
  if (w.boss?.state === 'fighting' && p.y < w.boss.arenaTopY + 18) {
    p.y = w.boss.arenaTopY + 18;
    if (p.vy < 0) p.vy = 40;
  }

  // Move platforms & check auto-bounce when falling!
  for (const pl of w.platforms) {
    if (pl.bounceAnim > 0) pl.bounceAnim = Math.max(0, pl.bounceAnim - dt * 5);
    if (pl.spawnAnim && pl.spawnAnim > 0) {
      pl.spawnAnim = Math.max(0, pl.spawnAnim - dt * 3.2);
    }
    if (pl.vx !== 0) {
      pl.x += pl.vx * dt;
      if (pl.x < 8) {
        pl.x = 8;
        pl.vx = Math.abs(pl.vx);
      } else if (pl.x + pl.w > w.width - 8) {
        pl.x = w.width - 8 - pl.w;
        pl.vx = -Math.abs(pl.vx);
      }
    }
    if (pl.broken || p.vy <= 0) continue;
    const newBottom = p.y + p.h;
    const withinX = p.x + p.w - 8 > pl.x && p.x + 8 < pl.x + pl.w;
    const crossedTop = prevBottom <= pl.y + 8 && newBottom >= pl.y;
    if (withinX && crossedTop) {
      p.y = pl.y - p.h;
      pl.bounceAnim = 1;
      w.runJumps += 1;
      if (pl.vx === 0 && pl.x >= 0 && pl.w <= 220) {
        const dy = Math.round(w.startY - pl.y);
        if (dy >= 40 && dy <= 65000) {
          const lastDy =
            w.runPlatformProofs[w.runPlatformProofs.length - 1]?.dy ?? -999;
          if (dy >= lastDy + 180) {
            w.runPlatformProofs.push({ x: Math.round(pl.x), dy });
            if (w.runPlatformProofs.length > 6) {
              w.runPlatformProofs.splice(1, 1);
            }
          }
        }
      }
      if (pl.kind === 'trampoline') {
        const boost = 1.68 + (u.rocket - 1) * 0.08;
        p.vy = jumpVelocity(u) * boost;
        p.flipSpin = 1;
        emit(w, 'trampoline');
        spawnParticles(w, p.x + p.w / 2, pl.y, '#f2c94c', 10, 160);
      } else {
        p.vy = jumpVelocity(u);
        emit(w, 'jump');
        spawnParticles(w, p.x + p.w / 2, pl.y, '#e0f2fe', 5, 90);
        if (pl.kind === 'fragile') {
          pl.broken = true;
          emit(w, 'crack');
          spawnParticles(w, pl.x + pl.w * 0.3, pl.y + 4, '#d6b47c', 7, 165);
          spawnParticles(w, pl.x + pl.w * 0.7, pl.y + 6, '#7a4a21', 7, 155);
        }
      }
      break;
    }
  }

  // Camera tracks player upward (smoothly pans & locks to arena once boss fight starts!)
  if (w.boss?.state === 'fighting') {
    const camDiff = w.boss.arenaTopY - w.cameraY;
    if (Math.abs(camDiff) < 0.5) {
      w.cameraY = w.boss.arenaTopY;
    } else {
      w.cameraY += camDiff * Math.min(1, dt * 6.5);
    }
  } else {
    const rawTarget = p.y - w.height * 0.42;
    const targetCam = w.boss
      ? Math.max(w.boss.arenaTopY, rawTarget)
      : rawTarget;
    if (targetCam < w.cameraY) {
      w.cameraY = targetCam;
    }
    const curHeight = Math.max(
      0,
      Math.floor((w.startY - (p.y + p.h)) / PIXELS_PER_METER),
    );
    if (curHeight > w.maxHeight) {
      w.maxHeight = curHeight;
      while (
        w.runMilestones.length < 24 &&
        w.maxHeight >= (w.runMilestones.length + 1) * 500
      ) {
        w.runMilestones.push(Math.round(w.runDuration * 10) / 10);
      }
    }

    // Generate sky ahead — building the boss perch & arena directly in the climb
    if (!w.boss) {
      advanceWorldGeneration(w, w.cameraY - w.height * 1.2);
    }
  }

  // Collect Pickups (Abakuler, Milk Rockets, Propeller, Shields, Magnets!)
  const pCx = p.x + p.w / 2;
  const pCy = p.y + p.h / 2;
  const magnetRadius =
    p.magnetTimer > 0 ? 230 : u.magnet > 1 ? 42 + (u.magnet - 1) * 34 : 0;

  for (const pk of w.pickups) {
    if (pk.collected) continue;
    pk.bob += dt * 4;
    const dx = pCx - pk.x;
    const dy = pCy - pk.y;
    const dist = Math.hypot(dx, dy);

    if (
      pk.kind === 'bead' &&
      magnetRadius > 0 &&
      dist < magnetRadius &&
      dist > 1
    ) {
      const pull = (p.magnetTimer > 0 ? 480 : 260) * dt;
      pk.x += (dx / dist) * pull;
      pk.y += (dy / dist) * pull;
    }

    if (dist < 32) {
      pk.collected = true;
      if (pk.kind === 'bead') {
        const val = u.magnet >= 4 && combatRand(w) < 0.5 ? 2 : 1;
        w.runAbakuler += val;
        fillMilkTank(w, 6);
        emit(w, 'bead');
        spawnParticles(w, pk.x, pk.y, '#d1201b', 6, 120);
        if (val > 1) addFloat(w, pk.x, pk.y, '+2', '#f2c94c');
      } else if (pk.kind === 'rocket') {
        p.rocketTimer = 1.25 + (u.rocket - 1) * 0.33;
        p.invulnTimer = Math.max(p.invulnTimer, p.rocketTimer + 0.5);
        addFloat(w, pk.x, pk.y, 'MELKERAKETT!', '#ffffff');
        emit(w, 'rocket');
      } else if (pk.kind === 'cape') {
        p.capeTimer = 3.2 + (u.rocket - 1) * 0.7;
        addFloat(w, pk.x, pk.y, 'PROPELL!', '#f2c94c');
        emit(w, 'cape');
      } else if (pk.kind === 'shield') {
        p.shieldCharges = Math.min(3, p.shieldCharges + 1);
        addFloat(w, pk.x, pk.y, '+1 BOBLE!', '#bae6fd');
        emit(w, 'shield');
      } else if (pk.kind === 'magnet') {
        p.magnetTimer = 7 + (u.magnet - 1) * 2.5;
        addFloat(w, pk.x, pk.y, 'MAGNET!', '#f2c94c');
        emit(w, 'magnet');
      }
    }
  }

  // Update Milk Shots & collisions with Enemies / Boss!
  for (const s of w.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  const deadShots = new Set<number>();

  // Regular Enemies update & collisions
  for (const e of w.enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.phase += dt * 3.5;
    e.x += e.vx * dt;
    if (e.x < 10) {
      e.x = 10;
      e.vx = Math.abs(e.vx);
    } else if (e.x + e.w > w.width - 10) {
      e.x = w.width - 10 - e.w;
      e.vx = -Math.abs(e.vx);
    }
    if (e.kind === 'flyer' || e.kind === 'ufo') {
      e.y = e.baseY + Math.sin(e.phase) * 16;
    }

    // High-altitude ranged enemies (2000m+ Frost Snowman, 2600m+ UFO) fire slowly when on screen
    if (
      e.canShoot &&
      !w.boss &&
      e.y > w.cameraY + 12 &&
      e.y < p.y - 20 &&
      e.y < w.cameraY + w.height - 80
    ) {
      e.attackTimer -= dt;
      if (e.attackTimer <= 0) {
        const ecx = e.x + e.w / 2;
        const ecy = e.y + e.h - 4;
        if (e.kind === 'thrower') {
          const aimVx = Math.max(-110, Math.min(110, (pCx - ecx) * 0.45));
          w.hazards.push({
            id: ++w.nextId,
            kind: 'snowball',
            x: ecx,
            y: ecy,
            vx: aimVx,
            vy: -40,
            r: 9,
            color: '#bae6fd',
            gravity: 260,
            destructible: true,
          });
          spawnParticles(w, ecx, ecy, '#e0f2fe', 4, 80);
          e.attackTimer = combatRange(w, 2.7, 3.4);
        } else {
          w.hazards.push({
            id: ++w.nextId,
            kind: 'spark',
            x: ecx,
            y: ecy,
            vx: 0,
            vy: 165,
            r: 8,
            color: '#4ade80',
            destructible: true,
          });
          spawnParticles(w, ecx, ecy, '#4ade80', 4, 75);
          e.attackTimer = combatRange(w, 3.1, 3.8);
        }
      }
    }

    // Milk shots hitting enemy
    for (const s of w.shots) {
      if (deadShots.has(s.id)) continue;
      if (
        s.x + s.radius > e.x &&
        s.x - s.radius < e.x + e.w &&
        s.y + s.radius > e.y &&
        s.y - s.radius < e.y + e.h
      ) {
        deadShots.add(s.id);
        e.hp -= s.damage;
        e.hitFlash = 0.12;
        spawnParticles(w, s.x, s.y, '#ffffff', 6, 130);
        if (e.hp <= 0) {
          w.combo = Math.min(6, w.combo + 1);
          w.comboTimer = 3.6;
          const baseDrop =
            e.kind === 'iceguard' || e.kind === 'thrower' ? 4 : 2;
          const drop = baseDrop + (w.combo > 1 ? w.combo - 1 : 0);
          w.runAbakuler += drop;
          fillMilkTank(w, 16 + (w.combo > 1 ? 4 : 0));
          emit(w, 'enemy_pop');
          spawnParticles(w, e.x + e.w / 2, e.y + e.h / 2, '#2f6fd6', 12, 180);
          addFloat(
            w,
            e.x + e.w / 2,
            e.y,
            w.combo > 1 ? `x${w.combo}! +${drop}` : `+${drop}`,
            '#f2c94c',
          );
        }
        break;
      }
    }
    if (e.hp <= 0) continue;

    // Player vs Enemy (Stomp from above, rocket smash, or hurt!)
    const overlaps =
      p.x + p.w - 6 > e.x &&
      p.x + 6 < e.x + e.w &&
      p.y + p.h - 4 > e.y &&
      p.y + 4 < e.y + e.h;

    if (overlaps) {
      const stomping = p.vy > 0 && prevBottom <= e.y + e.h * 0.55;
      if (stomping || p.rocketTimer > 0 || p.milkWaveTimer > 0) {
        e.hp = 0;
        if (stomping && p.rocketTimer <= 0) {
          p.vy = jumpVelocity(u) * 1.18;
        }
        w.combo = Math.min(6, w.combo + 1);
        w.comboTimer = 3.6;
        const drop = 3 + (w.combo > 1 ? w.combo - 1 : 0);
        w.runAbakuler += drop;
        fillMilkTank(w, 18 + (w.combo > 1 ? 4 : 0));
        emit(w, 'enemy_pop');
        spawnParticles(w, e.x + e.w / 2, e.y + e.h / 2, '#f2c94c', 12, 180);
        addFloat(
          w,
          e.x + e.w / 2,
          e.y,
          w.combo > 1 ? `TRAMP x${w.combo}! +${drop}` : `TRAMP! +${drop}`,
          '#f2c94c',
        );
      } else {
        hurtPlayer(w);
      }
    }
  }
  w.enemies = w.enemies.filter(
    (e) => e.hp > 0 && e.y < w.cameraY + w.height + 80,
  );

  // NTNU Linjeforening Boss Lifecycle: perched on ledge -> leading you up -> fighting in arena!
  if (w.boss) {
    const b = w.boss;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

    if (b.state === 'perched') {
      // Waiting naturally on its side ledge, gently breathing as you climb into view
      b.y = b.perchY + Math.sin(w.time * 3.5) * 2;

      // Did Abakua shoot toward the perched boss? Startle it into leading you up!
      let shotStartled = false;
      for (const s of w.shots) {
        if (deadShots.has(s.id)) continue;
        if (
          s.x + s.radius > b.x &&
          s.x - s.radius < b.x + b.w &&
          s.y + s.radius > b.y &&
          s.y - s.radius < b.y + b.h
        ) {
          deadShots.add(s.id);
          spawnParticles(w, s.x, s.y, '#ffffff', 6, 120);
          shotStartled = true;
          break;
        }
      }

      if (
        p.y < b.perchY + 190 ||
        p.y + p.h <= b.arenaFloorY + 6 ||
        shotStartled
      ) {
        b.state = 'leading';
        b.leadStartX = b.x;
        b.leadStartY = b.y;
        b.leadProgress = 0;
        // Keep the climb into the arena clean of stray regular enemies & hazards
        w.enemies = w.enemies.filter((e) => e.y > b.perchY + 80);
        w.hazards = [];
        emit(w, 'boss_warn');
        addFloat(w, b.x + b.w / 2, b.y - 8, '!', '#f2c94c');
        spawnParticles(w, b.x + b.w / 2, b.y + b.h, '#e0f2fe', 10, 140);
      }
    } else if (b.state === 'leading') {
      // Boss hops/flies up from the perch ledge to hover above the boss arena deck, waiting for you!
      b.leadProgress = Math.min(1, b.leadProgress + dt * 1.25);
      const ease = 1 - Math.pow(1 - b.leadProgress, 3);
      const waitX = w.width / 2 - b.w / 2;
      const waitY = b.arenaFloorY - 185;
      if (b.leadProgress < 1) {
        b.x = b.leadStartX + (waitX - b.leadStartX) * ease;
        b.y =
          b.leadStartY +
          (waitY - b.leadStartY) * ease -
          Math.sin(b.leadProgress * Math.PI) * 32;
        if (Math.random() < 0.45) {
          spawnParticles(w, b.x + b.w / 2, b.y + b.h - 10, '#fef08a', 1, 60);
        }
      } else {
        b.x = waitX + Math.sin(w.time * 2.2) * 26;
        b.y = waitY + Math.sin(w.time * 3.5) * 8;
      }

      // If player rode a rocket up to the arena deck, ease out of the rocket cleanly into the fight
      if (p.rocketTimer > 0 && p.y <= b.arenaFloorY - 20) {
        p.rocketTimer = 0;
        p.vy = Math.max(p.vy, -340);
      }

      // Once Abakua jumps up onto the boss arena deck, the battle begins naturally!
      if (p.y + p.h <= b.arenaFloorY + 6) {
        b.state = 'fighting';
        b.leadStartY = b.y;
        b.enterProgress = 0;
        b.attackTimer = 1.15;
        w.enemies = [];
        p.invulnTimer = Math.max(p.invulnTimer, 0.7);
        w.bossBannerText = `BOSS: ${b.name}!`;
        w.bossBannerTimer = 2.0;
        w.shakeTimer = 0.22;
      }
    } else {
      // Active boss battle!
      b.enterProgress = Math.min(1, b.enterProgress + dt * 1.6);

      // Enrage at <= 50% HP!
      if (!b.enraged && b.hp <= b.maxHp * 0.5) {
        b.enraged = true;
        b.vx *= 1.32;
        w.shakeTimer = 0.25;
        addFloat(w, b.x + b.w / 2, b.y, 'RASENDE!', '#ef4444');
        spawnParticles(w, b.x + b.w / 2, b.y + b.h / 2, '#ef4444', 14, 210);
      }

      b.phase += dt * (b.enraged ? 3.2 : 2.3);
      b.x += b.vx * dt;
      if (b.x < 16) {
        b.x = 16;
        b.vx = Math.abs(b.vx);
      } else if (b.x + b.w > w.width - 16) {
        b.x = w.width - 16 - b.w;
        b.vx = -Math.abs(b.vx);
      }
      const targetY =
        (b.kind === 'delta' || b.kind === 'online') && b.swoopTimer > 0
          ? b.arenaTopY + 86 + Math.sin(b.swoopTimer * Math.PI) * 230
          : b.arenaTopY + 86 + Math.sin(b.phase) * 18;
      if (b.swoopTimer > 0)
        b.swoopTimer = Math.max(0, b.swoopTimer - dt * 0.75);
      if (b.enraged && Math.random() < 0.28) {
        spawnParticles(
          w,
          b.x + rand(12, b.w - 12),
          b.y + rand(8, b.h - 8),
          '#f2c94c',
          1,
          75,
        );
      }
      const ease = 1 - Math.pow(1 - b.enterProgress, 3);
      b.y = b.leadStartY + (targetY - b.leadStartY) * ease;

      // Periodic Boss Arena supply drop (Abakule or Krem-boble!) so Melketank stays interactive
      b.supplyTimer -= dt;
      if (b.supplyTimer <= 0) {
        b.supplyTimer = 5.2;
        const supplyKind: PickupKind =
          p.shieldCharges === 0 && combatRand(w) < 0.28 ? 'shield' : 'bead';
        w.pickups.push({
          id: ++w.nextId,
          x: combatRange(w, 64, w.width - 64),
          y: b.arenaTopY + w.height - 195,
          kind: supplyKind,
          bob: combatRand(w) * 6,
          collected: false,
        });
      }

      // Boss attacks tailored to each NTNU Linjeforening (once settled at battle height!)
      if (b.enterProgress >= 0.9) {
        b.attackTimer -= dt;
      }
      if (b.attackTimer <= 0 && b.enterProgress >= 0.9) {
        const bx = b.x + b.w / 2;
        const by = b.y + b.h - 6;
        const specColor =
          BOSS_ROSTER.find((r) => r.kind === b.kind)?.color ?? '#ef4444';
        const cdMult = b.enraged ? 0.78 : 1;
        const move = b.attackCycle % b.tier;
        b.attackCycle += 1;

        if (b.kind === 'tihlde') {
          if (move === 0) {
            // Tier 1: Drop-down sparking Bombs that explode into shrapnel
            const drops = b.enraged ? [-28, 28] : [0];
            for (const ox of drops) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'bomb',
                x: bx + ox,
                y: by,
                vx: ox * 1.4 + (pCx - bx) * 0.25,
                vy: -40,
                r: 13,
                color: specColor,
                gravity: 420,
                destructible: true,
              });
            }
            b.attackTimer = 1.55 * cdMult;
          } else if (move === 1) {
            // Tier 2: Aimed 3-way blue venom fang volley
            const aimVx = Math.max(-180, Math.min(180, (pCx - bx) * 0.85));
            for (const spread of [-95, 0, 95]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'shard',
                x: bx,
                y: by,
                vx: aimVx + spread,
                vy: 260,
                r: 11,
                color: '#38bdf8',
              });
            }
            b.attackTimer = 1.4 * cdMult;
          } else {
            // Tier 3: Python Coil Sweep — twin curving boomerangs + center bomb
            for (const dir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'boomerang',
                x: bx,
                y: by,
                vx: dir * 195,
                vy: 165,
                r: 13,
                color: '#2563eb',
                spin: 0,
              });
            }
            w.hazards.push({
              id: ++w.nextId,
              kind: 'bomb',
              x: bx,
              y: by,
              vx: (pCx - bx) * 0.2,
              vy: -30,
              r: 13,
              color: specColor,
              gravity: 420,
              destructible: true,
            });
            b.attackTimer = 1.65 * cdMult;
          }
        } else if (b.kind === 'online') {
          if (move === 0) {
            // Tier 1: Spinning bouncing steel saw-grinder
            const dir = pCx >= bx ? 1 : -1;
            w.hazards.push({
              id: ++w.nextId,
              kind: 'grinder',
              x: bx,
              y: by,
              vx: dir * (b.enraged ? 150 : 115),
              vy: 120,
              r: 15,
              color: '#d1201b',
              gravity: 340,
              spin: 0,
              bounces: 1,
            });
            b.attackTimer = 1.4 * cdMult;
          } else if (move === 1) {
            // Tier 2: Owl Dive Swoop + golden wing feathers!
            b.swoopTimer = 1;
            addFloat(w, bx, by - 12, 'STUP!', '#f9b759');
            for (const vx of [-110, 110]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'shard',
                x: bx,
                y: by,
                vx,
                vy: 230,
                r: 11,
                color: '#f9b759',
              });
            }
            b.attackTimer = 1.55 * cdMult;
          } else {
            // Tier 3: Twin opposing grinders + aimed golden shard
            for (const dir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'grinder',
                x: bx + dir * 16,
                y: by,
                vx: dir * 125,
                vy: 110,
                r: 15,
                color: '#f9b759',
                gravity: 340,
                spin: 0,
                bounces: b.enraged ? 2 : 1,
              });
            }
            w.hazards.push({
              id: ++w.nextId,
              kind: 'shard',
              x: bx,
              y: by,
              vx: Math.max(-160, Math.min(160, (pCx - bx) * 0.9)),
              vy: 270,
              r: 11,
              color: '#f9b759',
            });
            b.attackTimer = 1.65 * cdMult;
          }
        } else if (b.kind === 'emil') {
          if (move === 0) {
            // Tier 1: Telegraphed vertical High-Voltage Lightning Column
            const strikeX = Math.max(36, Math.min(w.width - 36, pCx));
            w.hazards.push({
              id: ++w.nextId,
              kind: 'lightning_warn',
              x: strikeX,
              y: b.arenaTopY + w.height / 2,
              vx: 0,
              vy: 0,
              r: 18,
              color: '#facc15',
              timer: b.enraged ? 0.56 : 0.72,
            });
            b.attackTimer = 1.65 * cdMult;
          } else if (move === 1) {
            // Tier 2: Antler Spark Barrage — arcing high-voltage sparks
            for (const [vx, vy] of [
              [-150, -60],
              [0, 120],
              [150, -60],
            ]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'spark',
                x: bx,
                y: by,
                vx,
                vy,
                r: 8,
                color: '#facc15',
                gravity: 360,
              });
            }
            b.attackTimer = 1.35 * cdMult;
          } else {
            // Tier 3: Double Storm — two flanking lightning columns!
            const leftX = Math.max(38, pCx - 76);
            const rightX = Math.min(w.width - 38, pCx + 76);
            for (const sx of [leftX, rightX]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'lightning_warn',
                x: sx,
                y: b.arenaTopY + w.height / 2,
                vx: 0,
                vy: 0,
                r: 18,
                color: '#facc15',
                timer: 0.74,
              });
            }
            b.attackTimer = 1.75 * cdMult;
          }
        } else if (b.kind === 'mannhullet') {
          if (move === 0) {
            // Tier 1: Drifting shootable Sea-Mines
            const count = b.enraged ? 2 : 1;
            for (let i = 0; i < count; i++) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'mine',
                x: combatRange(w, 44, w.width - 44),
                y: by,
                vx: (combatRand(w) - 0.5) * 45,
                vy: 68,
                r: 14,
                color: '#eab308',
                timer: 5.5,
                destructible: true,
              });
            }
            b.attackTimer = 1.5 * cdMult;
          } else if (move === 1) {
            // Tier 2: Twin Torpedo Salvo aimed toward Abakua
            const aimVx = Math.max(-160, Math.min(160, (pCx - bx) * 0.75));
            for (const ox of [-20, 20]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'shard',
                x: bx + ox,
                y: by,
                vx: aimVx,
                vy: 280,
                r: 11,
                color: '#38bdf8',
              });
            }
            b.attackTimer = 1.35 * cdMult;
          } else {
            // Tier 3: Depth Charge bomb + 2 flanking sea-mines
            w.hazards.push({
              id: ++w.nextId,
              kind: 'bomb',
              x: bx,
              y: by,
              vx: (pCx - bx) * 0.25,
              vy: -30,
              r: 13,
              color: '#eab308',
              gravity: 400,
              destructible: true,
            });
            for (const dir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'mine',
                x: Math.max(40, Math.min(w.width - 40, bx + dir * 72)),
                y: by,
                vx: dir * 24,
                vy: 64,
                r: 14,
                color: '#eab308',
                timer: 5.0,
                destructible: true,
              });
            }
            b.attackTimer = 1.7 * cdMult;
          }
        } else if (b.kind === 'nabla') {
          if (move === 0) {
            // Tier 1: Parabolic curving purple ∇ Boomerangs
            for (const dir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'boomerang',
                x: bx,
                y: by,
                vx: dir * 210,
                vy: 170,
                r: 13,
                color: '#a855f7',
                spin: 0,
              });
            }
            b.attackTimer = 1.55 * cdMult;
          } else if (move === 1) {
            // Tier 2: Arcane Vertical Beam on Abakua's column
            const strikeX = Math.max(36, Math.min(w.width - 36, pCx));
            w.hazards.push({
              id: ++w.nextId,
              kind: 'lightning_warn',
              x: strikeX,
              y: b.arenaTopY + w.height / 2,
              vx: 0,
              vy: 0,
              r: 18,
              color: '#a855f7',
              timer: 0.68,
            });
            b.attackTimer = 1.5 * cdMult;
          } else {
            // Tier 3: Vortex Barrage — boomerangs + 3-way violet shards
            for (const dir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'boomerang',
                x: bx,
                y: by,
                vx: dir * 195,
                vy: 160,
                r: 13,
                color: '#a855f7',
                spin: 0,
              });
            }
            for (const vx of [-95, 0, 95]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'shard',
                x: bx,
                y: by,
                vx,
                vy: 255,
                r: 11,
                color: '#a855f7',
              });
            }
            b.attackTimer = 1.7 * cdMult;
          }
        } else if (b.kind === 'delta') {
          if (move === 0) {
            // Tier 1: Fiery Δ Shards or Dive-Bomb Swoop
            if (b.swoopTimer <= 0 && combatRand(w) < 0.42) {
              b.swoopTimer = 1;
              addFloat(w, bx, by - 12, 'STUP!', '#f97316');
              b.attackTimer = 1.5 * cdMult;
            } else {
              for (const [ox, vx, vy] of [
                [0, 0, 290],
                [-24, -75, 240],
                [24, 75, 240],
              ]) {
                w.hazards.push({
                  id: ++w.nextId,
                  kind: 'shard',
                  x: bx + ox,
                  y: by,
                  vx,
                  vy,
                  r: 11,
                  color: '#f97316',
                });
              }
              b.attackTimer = 1.25 * cdMult;
            }
          } else if (move === 1) {
            // Tier 2: Solar Bomb that bursts into 4 fiery sparks
            w.hazards.push({
              id: ++w.nextId,
              kind: 'bomb',
              x: bx,
              y: by,
              vx: (pCx - bx) * 0.3,
              vy: -50,
              r: 13,
              color: '#f97316',
              gravity: 420,
              destructible: true,
            });
            b.attackTimer = 1.45 * cdMult;
          } else {
            // Tier 3: Prism Crossfire — Swoop + 5-way radial fiery spark burst
            b.swoopTimer = 1;
            addFloat(w, bx, by - 12, 'SOLSTORM!', '#f97316');
            for (const [vx, vy] of [
              [-170, 90],
              [-85, 190],
              [0, 230],
              [85, 190],
              [170, 90],
            ]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'spark',
                x: bx,
                y: by,
                vx,
                vy,
                r: 8,
                color: '#f97316',
                gravity: 220,
              });
            }
            b.attackTimer = 1.65 * cdMult;
          }
        } else {
          // Omega-kongen
          const dir = pCx >= bx ? 1 : -1;
          if (move === 0) {
            // Tier 1: Golden Meatgrinder + Drop Bomb
            w.hazards.push({
              id: ++w.nextId,
              kind: 'grinder',
              x: bx - 18,
              y: by,
              vx: dir * 135,
              vy: 100,
              r: 15,
              color: '#f2c94c',
              gravity: 330,
              spin: 0,
              bounces: 2,
            });
            w.hazards.push({
              id: ++w.nextId,
              kind: 'bomb',
              x: bx + 18,
              y: by,
              vx: -dir * 70,
              vy: -50,
              r: 13,
              color: '#f2c94c',
              gravity: 400,
              destructible: true,
            });
            b.attackTimer = 1.65 * cdMult;
          } else if (move === 1) {
            // Tier 2: Royal Lightning + twin boomerangs
            w.hazards.push({
              id: ++w.nextId,
              kind: 'lightning_warn',
              x: Math.max(36, Math.min(w.width - 36, pCx)),
              y: b.arenaTopY + w.height / 2,
              vx: 0,
              vy: 0,
              r: 18,
              color: '#f2c94c',
              timer: 0.7,
            });
            for (const bDir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'boomerang',
                x: bx,
                y: by,
                vx: bDir * 190,
                vy: 165,
                r: 13,
                color: '#f2c94c',
                spin: 0,
              });
            }
            b.attackTimer = 1.7 * cdMult;
          } else {
            // Tier 3: King's Decree — dual opposite grinders + center lightning
            for (const gDir of [-1, 1]) {
              w.hazards.push({
                id: ++w.nextId,
                kind: 'grinder',
                x: bx + gDir * 20,
                y: by,
                vx: gDir * 130,
                vy: 110,
                r: 15,
                color: '#f2c94c',
                gravity: 330,
                spin: 0,
                bounces: 2,
              });
            }
            w.hazards.push({
              id: ++w.nextId,
              kind: 'lightning_warn',
              x: Math.max(36, Math.min(w.width - 36, pCx)),
              y: b.arenaTopY + w.height / 2,
              vx: 0,
              vy: 0,
              r: 18,
              color: '#f2c94c',
              timer: 0.75,
            });
            b.attackTimer = 1.85 * cdMult;
          }
        }
      }

      // Milk shots hitting Boss!
      for (const s of w.shots) {
        if (deadShots.has(s.id)) continue;
        if (
          s.x + s.radius > b.x + 6 &&
          s.x - s.radius < b.x + b.w - 6 &&
          s.y + s.radius > b.y + 6 &&
          s.y - s.radius < b.y + b.h - 6
        ) {
          deadShots.add(s.id);
          b.hp -= s.damage;
          b.hitFlash = 0.14;
          fillMilkTank(w, 5);
          emit(w, 'boss_hit');
          spawnParticles(w, s.x, s.y, '#ef4444', 5, 130);
          spawnParticles(w, s.x, s.y, '#ffffff', 4, 120);
          if (b.hp <= 0) {
            defeatBoss(w);
            break;
          }
        }
      }

      // Stomping Boss from above deals heavy bonus damage!
      if (w.boss) {
        const overlapsBoss =
          p.x + p.w - 6 > b.x + 8 &&
          p.x + 6 < b.x + b.w - 8 &&
          p.y + p.h > b.y + 8 &&
          p.y < b.y + b.h - 8;
        if (overlapsBoss) {
          if (p.vy > 0 && prevBottom <= b.y + 32) {
            p.vy = jumpVelocity(u) * 1.15;
            b.hp -= 3;
            b.hitFlash = 0.2;
            fillMilkTank(w, 15);
            emit(w, 'boss_hit');
            addFloat(w, b.x + b.w / 2, b.y, '-3 TRAMP!', '#f2c94c');
            if (b.hp <= 0) defeatBoss(w);
          } else {
            hurtPlayer(w);
          }
        }
      }
    }
  }

  // Boss Hazards update (Bombs, Meatgrinders, Lightning, Mines, Boomerangs!) & collisions
  const spawnedHazards: typeof w.hazards = [];
  const deadHazards = new Set<number>();

  for (const h of w.hazards) {
    if (h.kind === 'lightning_warn') {
      h.timer = (h.timer ?? 0.6) - dt;
      if (h.timer <= 0) {
        deadHazards.add(h.id);
        spawnedHazards.push({
          id: ++w.nextId,
          kind: 'lightning',
          x: h.x,
          y: h.y,
          vx: 0,
          vy: 0,
          r: 18,
          color: '#fef08a',
          timer: 0.26,
        });
        w.shakeTimer = 0.16;
        emit(w, 'boom');
      }
      continue;
    }

    if (h.kind === 'lightning') {
      h.timer = (h.timer ?? 0.2) - dt;
      if (Math.abs(pCx - h.x) < h.r + 12) {
        hurtPlayer(w);
      }
      if (h.timer <= 0) deadHazards.add(h.id);
      continue;
    }

    if (h.gravity) h.vy += h.gravity * dt;
    if (h.kind === 'boomerang') {
      // Curve back toward horizontal center like a physics boomerang!
      h.vx += (w.width / 2 - h.x) * 1.4 * dt;
      h.spin = (h.spin ?? 0) + dt * 14;
    }
    if (h.kind === 'grinder') {
      h.spin = (h.spin ?? 0) + dt * 16;
    }
    if (h.kind === 'mine') {
      h.timer = (h.timer ?? 5) - dt;
      if (h.timer <= 0) {
        deadHazards.add(h.id);
        spawnParticles(w, h.x, h.y, '#facc15', 8, 120);
        continue;
      }
    }

    h.x += h.vx * dt;
    h.y += h.vy * dt;

    if (h.x < h.r || h.x > w.width - h.r) {
      h.x = Math.max(h.r, Math.min(w.width - h.r, h.x));
      h.vx = -h.vx;
    }

    // Bombs explode into 4-way fire sparks upon reaching the lower boss floor!
    const floorLine = w.boss
      ? w.boss.arenaTopY + w.height - 62
      : w.cameraY + w.height - 62;
    // Spinning Meatgrinders bounce dramatically off the boss floor before tumbling away!
    if (h.kind === 'grinder' && h.y >= floorLine && (h.bounces ?? 0) > 0) {
      h.y = floorLine;
      h.vy = -305;
      h.bounces = (h.bounces ?? 1) - 1;
      spawnParticles(w, h.x, h.y + h.r, '#cbd5e1', 5, 110);
      emit(w, 'crack');
    }
    if (h.kind === 'bomb' && h.y >= floorLine) {
      deadHazards.add(h.id);
      w.shakeTimer = 0.2;
      emit(w, 'boom');
      spawnParticles(w, h.x, h.y, '#f97316', 16, 220);
      spawnParticles(w, h.x, h.y, '#fef08a', 10, 160);
      for (const [sx, sy] of [
        [-190, -180],
        [190, -180],
        [-115, -260],
        [115, -260],
      ]) {
        spawnedHazards.push({
          id: ++w.nextId,
          kind: 'spark',
          x: h.x,
          y: h.y - 6,
          vx: sx,
          vy: sy,
          r: 7,
          color: '#f97316',
          gravity: 480,
        });
      }
      continue;
    }

    // Milk shots can defuse Bombs & Sea-Mines mid-air!
    if (h.destructible) {
      for (const s of w.shots) {
        if (deadShots.has(s.id)) continue;
        if (Math.hypot(s.x - h.x, s.y - h.y) < s.radius + h.r + 3) {
          deadShots.add(s.id);
          deadHazards.add(h.id);
          spawnParticles(w, h.x, h.y, '#ffffff', 10, 150);
          addFloat(w, h.x, h.y, 'POFF!', '#ffffff');
          emit(w, 'enemy_pop');
          break;
        }
      }
      if (deadHazards.has(h.id)) continue;
    }

    const dist = Math.hypot(pCx - h.x, pCy - h.y);
    if (dist < h.r + 14) {
      deadHazards.add(h.id);
      hurtPlayer(w);
    }
  }

  w.hazards = [...w.hazards, ...spawnedHazards].filter(
    (h) =>
      !deadHazards.has(h.id) &&
      (h.kind === 'lightning' ||
        h.kind === 'lightning_warn' ||
        (h.y < w.cameraY + w.height + 40 && h.y > w.cameraY - 90)),
  );

  // Clean up expired milk shots, platforms & pickups below screen
  w.shots = w.shots.filter(
    (s) =>
      !deadShots.has(s.id) &&
      s.y > w.cameraY - 40 &&
      s.y < w.cameraY + w.height + 40 &&
      s.x > -30 &&
      s.x < w.width + 30,
  );
  w.platforms = w.platforms.filter(
    (pl) => !pl.broken && pl.y < w.cameraY + w.height + 50,
  );
  w.pickups = w.pickups.filter(
    (pk) => !pk.collected && pk.y < w.cameraY + w.height + 50,
  );

  // Fell off bottom of screen -> classic Doodle Jump falling tumble animation!
  if (w.phase === 'playing' && p.y > w.cameraY + w.height + 16) {
    startDying(w, false);
  }
};
