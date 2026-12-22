import { FIGHTERS } from './fighters';
import {
  FIGHTER_H,
  FIGHTER_W,
  MAIN_FLOOR_Y,
  RESPAWN_POINT,
  SLOT_COLORS,
  BRIDGE_CRACK_FRAMES,
  BRIDGE_DOWN_FRAMES,
  BRIDGE_HP,
  STAGES,
  SHOT_FLIGHT,
  SWIM_LIMIT,
  getCannonShots,
  landLevel,
  stormLevel,
  STAGE_CENTER_X,
  WORLD_H,
  WORLD_W,
  getSpawnPoints,
  getStageLedges,
  getStagePlatforms,
} from './stage';
import type { MapId, StageDef } from './stage';
import type {
  Difficulty,
  Direction,
  FighterId,
  FighterState,
  GameMode,
  HudSnapshot,
  InputFrame,
  MatchPlayerConfig,
  MoveKey,
  MoveSpec,
  PlayerRuntime,
  Projectile,
  SmashDir,
  SmashWorld,
  SoundEvent,
} from './types';

export const DT = 1 / 60;
export const DEFAULT_STOCKS = 3;
const JUMP_SQUAT_FRAMES = 4;
const PARRY_WINDOW_FRAMES = 7;
const SHIELD_MAX = 100;
const SHIELD_DRAIN_PER_FRAME = 0.16;
const SHIELD_REGEN_PER_FRAME = 0.24;
const SPOT_DODGE_FRAMES = 20;
const ROLL_FRAMES = 24;
const AIR_DODGE_FRAMES = 24;
const GRAB_STARTUP = 5;
const GRAB_ACTIVE = 5;
const GRAB_RECOVERY = 15;
const GRAB_RANGE = 56;
const MAX_SMASH_CHARGE = 60;
const THIN_PLATFORM = 20;
const BOW_CURRENT = 130;
const WAKE_CURRENT = 45;
const STORM_WIND = 55;

export const EMPTY_INPUT: InputFrame = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  normal: false,
  power: false,
  smash: false,
  shield: false,
  grab: false,
  tilt: false,
  stickUp: false,
};

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

// Deterministic Mulberry32 PRNG for synchronized online gameplay rolls (e.g. Rigge-Rune pellets)
const nextRand = (world: SmashWorld) => {
  world.rngState = (world.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(
    world.rngState ^ (world.rngState >>> 15),
    1 | world.rngState,
  );
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const approach = (cur: number, target: number, delta: number) => {
  if (cur < target) return Math.min(cur + delta, target);
  if (cur > target) return Math.max(cur - delta, target);
  return cur;
};

const emitSound = (world: SmashWorld, ev: SoundEvent) => {
  world.events.push(ev);
};

const addCallout = (
  world: SmashWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
) => {
  world.callouts.push({
    x,
    y,
    text,
    color,
    life: 44,
    maxLife: 44,
    scale,
  });
};

const spawnSparks = (
  world: SmashWorld,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 260,
  shape: 'spark' | 'circle' | 'square' | 'star' = 'spark',
) => {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const spd = speed * (0.45 + Math.random() * 0.75);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      size: 4 + Math.random() * 5,
      color,
      life: 16 + Math.floor(Math.random() * 14),
      maxLife: 30,
      gravity: shape === 'circle' ? 120 : 280,
      shape,
      rotation: angle,
    });
  }
};

const spawnRing = (
  world: SmashWorld,
  x: number,
  y: number,
  color: string,
  size = 18,
  grow = 5.5,
  life = 16,
) => {
  world.particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    size,
    grow,
    color,
    life,
    maxLife: life,
    gravity: 0,
    shape: 'ring',
  });
};

const spawnGhost = (world: SmashWorld, p: PlayerRuntime) => {
  world.particles.push({
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    size: 1,
    color: p.def.light,
    life: 11,
    maxLife: 11,
    gravity: 0,
    shape: 'ghost',
    org: p.def.id,
    altPaletteIndex: p.altPaletteIndex,
    facing: p.facing,
  });
};

export const spawnGuestHitEffect = (
  world: SmashWorld,
  p: PlayerRuntime,
  damage: number,
  blocked: boolean,
) => {
  const y = p.y - FIGHTER_H * 0.5;
  const color = blocked ? '#8fd3ff' : damage >= 13 ? '#ffcf3a' : '#ffffff';
  const heavy = !blocked && damage >= 13;
  spawnRing(world, p.x, y, color, heavy ? 14 : 10, heavy ? 7.8 : 4.8, 14);
  spawnSparks(world, p.x, y, color, heavy ? 18 : 8, heavy ? 370 : 230);
};

const createPlayer = (
  slot: number,
  cfg: MatchPlayerConfig,
  spawn: { x: number; y: number; facing: 1 | -1 },
  stocks: number,
  altPaletteIndex: number,
): PlayerRuntime => {
  const def = FIGHTERS[cfg.fighterId];
  return {
    slot,
    uid: cfg.id,
    playerName: cfg.name,
    slotColor: SLOT_COLORS[slot % SLOT_COLORS.length],
    altPaletteIndex,
    def,
    isCpu: cfg.isCpu,
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    facing: spawn.facing,
    grounded: true,
    onPlatform: false,
    ridingPlatformId: null,
    coyoteFrames: 0,
    jumpsLeft: def.stats.extraJumps ?? 1,
    airDodgeUsed: false,
    fastFalling: false,
    dropThroughTimer: 0,

    damage: 0,
    stocks,
    shieldHp: SHIELD_MAX,
    shieldMax: SHIELD_MAX,
    shieldCooldown: 0,
    shieldUpFrames: 0,

    state: 'idle',
    stateFrame: 0,
    stateDuration: 0,

    smashDir: 'side',
    smashChargeFrames: 0,
    smashChargeMult: 1,
    smashHoldKey: 'smash',
    powerChargeFrames: 0,

    burnFrames: 0,
    burnTickTimer: 0,
    stunFrames: 0,
    stunImmuneFrames: 0,
    blindFrames: 0,
    overclockFrames: 0,
    ammo: cfg.fighterId === 'arrkom' ? 4 : 0,
    maxAmmo: cfg.fighterId === 'arrkom' ? 4 : 0,
    ammoReloadTimer: 0,

    move: null,
    moveHitTargets: new Set(),
    moveLastHitFrame: -999,
    moveStartedInAir: false,
    comboStep: 0,
    comboWindow: 0,
    danceStep: 0,
    danceWindow: 0,
    counterTriggered: false,
    slamLanded: false,

    grabTarget: null,
    grabbedBy: null,
    grabTimer: 0,
    pummelCooldown: 0,

    ledgeSide: null,
    ledgeCooldown: 0,
    ledgeGrabs: 0,
    swimFrames: 0,
    trackHits: 0,
    hasSuper: false,

    hitstunFrames: 0,
    invulnFrames: 0,
    parryStunFrames: 0,
    flashFrames: 0,
    flashColor: '#ffffff',
    squashX: 1,
    squashY: 1,
    tilt: 0,
    spinAngle: 0,
    doubleJumpFlipFrames: 0,
    animTime: slot * 1.7,
    respawnFrames: 0,
    lastMoveLabel: '',
    lastMoveTimer: 0,
    hitShakeFrames: 0,
    rollDir: 1,
    airDodgeVx: 0,
    airDodgeVy: 0,

    prevInput: { ...EMPTY_INPUT },
    jumpTapUpConsumed: false,
    jumpHeldForSquat: false,
    bufferedAction: null,
    bufferFrames: 0,

    kos: 0,
    parries: 0,
    maxPercentDealt: 0,
    grabsLanded: 0,
  };
};

export const createMatchWorld = (
  playerConfigs: MatchPlayerConfig[],
  mode: GameMode,
  difficulty: Difficulty,
  stocks = DEFAULT_STOCKS,
  mapId: MapId = 'battlefield',
  seed = 1337,
  orbsOn = false,
): SmashWorld => {
  const stage = STAGES[mapId];
  const spawns = getSpawnPoints(stage, playerConfigs.length);
  const seenFighters = new Map<FighterId, number>();
  return {
    phase: 'countdown',
    mode,
    difficulty,
    mapId,
    maxStocks: stocks,
    frame: 0,
    countdownFrames: 105,
    hitstopFrames: 0,
    slowMoFrames: 0,
    winner: null,
    players: playerConfigs.map((cfg, i) => {
      const altIndex = seenFighters.get(cfg.fighterId) ?? 0;
      seenFighters.set(cfg.fighterId, altIndex + 1);
      return createPlayer(i, cfg, spawns[i], stocks, altIndex);
    }),
    projectiles: [],
    particles: [],
    callouts: [],
    koBeams: [],
    killSparks: [],
    camera: {
      x: STAGE_CENTER_X,
      y: MAIN_FLOOR_Y - 115,
      zoom: 1,
      shake: 0,
      shakeX: 0,
      shakeY: 0,
    },
    orbsOn,
    orb: null,
    orbTimer: 900,
    bridgeHp: BRIDGE_HP,
    bridgeTimer: 0,
    nextProjectileId: 1,
    rngState: seed | 0,
    events: [],
    lastAnnouncement: '3',
    announcementTimer: 35,
  };
};

export const createWorld = (
  p1Id: FighterId,
  p2Id: FighterId,
  mode: GameMode,
  difficulty: Difficulty,
  stocks = DEFAULT_STOCKS,
  mapId: MapId = 'battlefield',
  orbsOn = false,
): SmashWorld =>
  createMatchWorld(
    [
      { id: 1, name: 'P1', fighterId: p1Id, isCpu: false },
      { id: -1, name: 'Bot', fighterId: p2Id, isCpu: mode === 'cpu' },
    ],
    mode,
    difficulty,
    stocks,
    mapId,
    Date.now(),
    orbsOn,
  );

const justPressed = (
  cur: InputFrame,
  prev: InputFrame,
  key: keyof InputFrame,
) => cur[key] && !prev[key];

const resolveDirection = (input: InputFrame): Direction => {
  if (input.up) return 'up';
  if (input.down) return 'down';
  if (input.left || input.right) return 'side';
  return 'neutral';
};

const resolveSmashDir = (input: InputFrame): SmashDir => {
  if (input.up) return 'up';
  if (input.down) return 'down';
  return 'side';
};

const moveKeyFor = (kind: 'normal' | 'power', dir: Direction): MoveKey => {
  const cap = dir[0].toUpperCase() + dir.slice(1);
  return `${kind}${cap}` as MoveKey;
};

const smashKeyFor = (dir: SmashDir): MoveKey => {
  if (dir === 'up') return 'smashUp';
  if (dir === 'down') return 'smashDown';
  return 'smashSide';
};

export const getEffectiveMove = (move: MoveSpec, inAir: boolean): MoveSpec => {
  if (inAir && move.airOverride) {
    return {
      ...move,
      ...move.airOverride,
    };
  }
  return move;
};

const startSmashCharge = (
  world: SmashWorld,
  p: PlayerRuntime,
  dir: SmashDir,
  holdKey: 'normal' | 'smash',
  input: InputFrame,
) => {
  if (dir === 'side') {
    if (input.left && !input.right) p.facing = -1;
    else if (input.right && !input.left) p.facing = 1;
  }
  p.state = 'smashcharge';
  p.stateFrame = 0;
  p.smashDir = dir;
  p.smashChargeFrames = 0;
  p.smashChargeMult = 1;
  p.smashHoldKey = holdKey;
  p.move = null;
  p.vx *= 0.35;
  p.lastMoveLabel = `Lader ${p.def.moves[smashKeyFor(dir)].name}`;
  p.lastMoveTimer = 45;
  emitSound(world, 'smash_charge');
  spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 34, -1.6, 14);
};

const releaseSmashAttack = (world: SmashWorld, p: PlayerRuntime) => {
  const baseMove = p.def.moves[smashKeyFor(p.smashDir)];
  const chargeRatio = p.smashChargeFrames / MAX_SMASH_CHARGE;
  const dmgMult = 1 + chargeRatio * 0.48;
  const kbMult = 1 + chargeRatio * 0.35;
  const chargedMove: MoveSpec = {
    ...baseMove,
    damage: Math.round(baseMove.damage * dmgMult),
    baseKb: Math.round(baseMove.baseKb * (1 + chargeRatio * 0.2)),
    kbGrowth: baseMove.kbGrowth * kbMult,
    shieldDamage: Math.round(baseMove.shieldDamage * (1 + chargeRatio * 0.4)),
    hitstop: baseMove.hitstop + Math.round(chargeRatio * 4),
  };

  p.state = 'attack';
  p.stateFrame = 0;
  p.stateDuration =
    chargedMove.startup + chargedMove.active + chargedMove.recovery;
  p.move = chargedMove;
  p.moveHitTargets.clear();
  p.moveLastHitFrame = -999;
  p.moveStartedInAir = false;
  p.smashChargeMult = dmgMult;
  p.lastMoveLabel = chargeRatio > 0.7 ? `MAX ${baseMove.name}` : baseMove.name;
  p.lastMoveTimer = 85;
  p.squashX = 1.28;
  p.squashY = 0.78;

  emitSound(world, 'smash_release');
  spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 16, 8.5, 16);
  spawnSparks(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 10, 280, 'spark');
};

const startPowerCharge = (world: SmashWorld, p: PlayerRuntime) => {
  p.state = 'powercharge';
  p.stateFrame = 0;
  p.powerChargeFrames = 0;
  p.move = p.def.moves.powerNeutral;
  p.vx *= p.move.rooted ? 0 : 0.4;
  p.lastMoveLabel = `Lader ${p.def.moves.powerNeutral.name}`;
  p.lastMoveTimer = 45;
  emitSound(world, 'smash_charge');
  spawnRing(
    world,
    p.x,
    p.y - FIGHTER_H * 0.5,
    p.def.moves.powerNeutral.color,
    30,
    -1.4,
    12,
  );
};

const releaseChargedPower = (world: SmashWorld, p: PlayerRuntime) => {
  const baseMove = p.def.moves.powerNeutral;
  const spec = baseMove.chargeablePower;
  const maxF = spec?.maxFrames ?? 55;
  const ratio = Math.min(1, p.powerChargeFrames / maxF);
  const dmgMult = 1 + ratio * ((spec?.maxDmgMult ?? 1.55) - 1);
  const kbMult = 1 + ratio * ((spec?.maxKbMult ?? 1.35) - 1);
  const shieldMult = 1 + ratio * ((spec?.maxShieldMult ?? 1.45) - 1);

  const chargedMove: MoveSpec = {
    ...baseMove,
    chargeablePower: undefined,
    startup: Math.max(4, Math.round(baseMove.startup * (1 - ratio * 0.35))),
    damage: Math.round(baseMove.damage * dmgMult),
    baseKb: Math.round(baseMove.baseKb * (1 + ratio * 0.2)),
    kbGrowth: baseMove.kbGrowth * kbMult,
    shieldDamage: Math.round(baseMove.shieldDamage * shieldMult),
    hitstop: baseMove.hitstop + Math.round(ratio * 4),
    superArmor: baseMove.superArmor || ratio >= 0.75,
    stunFrames: baseMove.stunFrames
      ? Math.round(baseMove.stunFrames * (1 + ratio * 0.85))
      : undefined,
    selfHeal: baseMove.selfHeal
      ? Math.round(baseMove.selfHeal * (1 + ratio * 1.6))
      : undefined,
    selfShieldRestore: baseMove.selfShieldRestore
      ? Math.round(baseMove.selfShieldRestore * (1 + ratio * 0.8))
      : undefined,
    selfOverclockFrames: baseMove.selfOverclockFrames
      ? Math.round(baseMove.selfOverclockFrames * (1 + ratio * 1.0))
      : undefined,
    projectile: baseMove.projectile
      ? {
          ...baseMove.projectile,
          speed: Math.round(baseMove.projectile.speed * (1 + ratio * 0.28)),
          radius: Math.round(baseMove.projectile.radius * (1 + ratio * 0.25)),
        }
      : undefined,
  };

  p.state = 'attack';
  p.stateFrame = 0;
  p.stateDuration =
    chargedMove.startup + chargedMove.active + chargedMove.recovery;
  p.move = chargedMove;
  p.moveHitTargets.clear();
  p.moveLastHitFrame = -999;
  p.moveStartedInAir = !p.grounded;
  p.powerChargeFrames = 0;
  p.lastMoveLabel = ratio > 0.7 ? `LADET ${baseMove.name}` : baseMove.name;
  p.lastMoveTimer = 80;
  p.squashX = 1.24;
  p.squashY = 0.8;

  emitSound(world, 'smash_release');
  spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, chargedMove.color, 14, 7.5, 14);
  spawnSparks(
    world,
    p.x,
    p.y - FIGHTER_H * 0.5,
    chargedMove.color,
    8,
    240,
    'spark',
  );
};

type DanceHit = Pick<
  MoveSpec,
  | 'name'
  | 'startup'
  | 'recovery'
  | 'damage'
  | 'baseKb'
  | 'kbGrowth'
  | 'angleDeg'
  | 'hitbox'
>;

const danceHit = (
  name: string,
  damage: number,
  baseKb: number,
  kbGrowth: number,
  angleDeg: number,
  hitbox: MoveSpec['hitbox'],
  startup = 4,
  recovery = 11,
): DanceHit => ({
  name,
  startup,
  recovery,
  damage,
  baseKb,
  kbGrowth,
  angleDeg,
  hitbox,
});

// Forward launches away, up launches upwards, down trades knockback for damage
const DANCE_CHAIN: Record<'side' | 'up' | 'down', DanceHit>[] = [
  {
    side: danceHit('Dansepenn 2', 5, 165, 0.48, 52, { x: 52, y: -10, r: 38 }),
    up: danceHit('Dansepenn 2 opp', 4, 180, 0.5, 72, { x: 46, y: -22, r: 40 }),
    down: danceHit('Dansepenn 2 ned', 7, 140, 0.3, 48, { x: 52, y: 6, r: 38 }),
  },
  {
    side: danceHit('Dansepenn 3', 6, 185, 0.54, 46, { x: 56, y: -6, r: 40 }),
    up: danceHit('Dansepenn 3 opp', 5, 215, 0.58, 76, { x: 48, y: -26, r: 42 }),
    down: danceHit('Dansepenn 3 ned', 8, 145, 0.3, 44, { x: 54, y: 8, r: 40 }),
  },
  {
    side: danceHit(
      'Dansepenn finale',
      10,
      350,
      1.38,
      30,
      { x: 60, y: -4, r: 44 },
      5,
      17,
    ),
    up: danceHit(
      'Dansepenn finale opp',
      9,
      340,
      1.28,
      86,
      { x: 44, y: -32, r: 48 },
      5,
      17,
    ),
    down: danceHit(
      'Dansepenn finale ned',
      17,
      230,
      0.7,
      36,
      { x: 58, y: 8, r: 44 },
      6,
      20,
    ),
  },
];

const startMove = (
  world: SmashWorld,
  p: PlayerRuntime,
  kind: 'normal' | 'power',
  input: InputFrame,
) => {
  const dir = resolveDirection(input);
  if (dir === 'side') {
    if (input.left && !input.right) p.facing = -1;
    else if (input.right && !input.left) p.facing = 1;
  }

  // Mid-combo, the direction picks the next Dansepenn hit instead of another special
  const chaining = kind === 'power' && p.danceStep > 0 && p.danceWindow > 0;
  const key = chaining ? 'powerSide' : moveKeyFor(kind, dir);
  const baseMove = p.def.moves[key];
  const inAir = !p.grounded;
  let move = getEffectiveMove(baseMove, inAir);

  // Prod-Petter 3-hit Neutral Jab Combo!
  if (key === 'normalNeutral' && p.def.id === 'webkom' && p.grounded) {
    if (p.comboWindow > 0 && p.comboStep === 1) {
      p.comboStep = 2;
      move = {
        ...move,
        name: 'Tastaturslag II',
        startup: 3,
        active: 4,
        recovery: 9,
        damage: 4,
        baseKb: 165,
        hitbox: { x: 44, y: -6, r: 31 },
      };
    } else if (p.comboWindow > 0 && p.comboStep === 2) {
      p.comboStep = 0;
      move = {
        ...move,
        name: 'Send til produksjon!',
        startup: 5,
        active: 5,
        recovery: 14,
        damage: 9,
        baseKb: 270,
        kbGrowth: 1.05,
        angleDeg: 36,
        hitbox: { x: 52, y: -8, r: 37 },
        hitstop: 7,
        visual: 'slash',
      };
    } else {
      p.comboStep = 1;
    }
    p.comboWindow = 28;
  } else {
    p.comboStep = 0;
  }

  // Marth/Lucina Dancing Blade (4-hit chainable Side-Power for Korrektur-Kristin!)
  if (move.dancingBlade) {
    if (p.danceWindow > 0 && p.danceStep > 0) {
      const branch = input.up ? 'up' : input.down ? 'down' : 'side';
      const next = DANCE_CHAIN[p.danceStep - 1];
      const last = p.danceStep === DANCE_CHAIN.length;
      move = {
        ...move,
        ...next[branch],
        active: 5,
        velocity: {
          vx: 220 + p.danceStep * 14,
          vy: inAir ? -150 : 0,
          frame: 3,
        },
        visual:
          branch === 'up' ? 'sword_up' : last ? 'sword_slash' : move.visual,
        hitstop: last ? 10 : move.hitstop,
        tipper: last
          ? { minDist: 56, damageBonus: 3, kbMult: 1.18 }
          : move.tipper,
      };
      p.danceStep = last ? 0 : p.danceStep + 1;
    } else {
      p.danceStep = 1;
      move = {
        ...move,
        velocity: { vx: 200, vy: inAir ? -190 : 0, frame: 3 },
      };
    }
    p.danceWindow = 36;
  } else {
    p.danceStep = 0;
  }

  // Rigge-Rune dry-fire reload pump when pressing Neutral Power at 0 shells!
  if (
    key === 'powerNeutral' &&
    move.ammoCost &&
    p.maxAmmo > 0 &&
    p.ammo < move.ammoCost
  ) {
    move = {
      ...move,
      name: 'Lader hagle',
      startup: 16,
      active: 2,
      recovery: 8,
      damage: 0,
      projectile: undefined,
      chargeablePower: undefined,
      ammoCost: 0,
      hitbox: { x: 0, y: 0, r: 0 },
      visual: 'self_buff',
      color: '#ffcf3a',
    };
  }

  p.state = move.isCounter ? 'counter' : 'attack';
  p.stateFrame = 0;
  p.stateDuration = move.startup + move.active + move.recovery;
  p.move = move;
  p.moveHitTargets.clear();
  p.moveLastHitFrame = -999;
  p.moveStartedInAir = inAir;
  p.counterTriggered = false;
  p.slamLanded = false;
  p.fastFalling = false;
  p.lastMoveLabel = move.name;
  p.lastMoveTimer = 75;
  p.smashChargeMult = 1;

  if (move.startupInvuln) {
    p.invulnFrames = Math.max(p.invulnFrames, move.startupInvuln);
  }

  if (move.isRecovery) {
    if (input.left && !input.right) p.facing = -1;
    else if (input.right && !input.left) p.facing = 1;
  }

  if (move.velocity && (move.velocity.frame ?? 0) === 0) {
    if (move.velocity.vx !== undefined) p.vx = move.velocity.vx * p.facing;
    if (move.velocity.vy !== undefined) p.vy = move.velocity.vy;
  }

  if (move.isCounter) {
    spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, move.color, 16, 3.2, 16);
  }
};

const startSuper = (world: SmashWorld, p: PlayerRuntime, input: InputFrame) => {
  const move = p.def.moves.super;
  if (input.left !== input.right) p.facing = input.left ? -1 : 1;
  p.hasSuper = false;
  p.state = 'attack';
  p.stateFrame = 0;
  p.stateDuration = move.startup + move.active + move.recovery;
  p.move = move;
  p.moveHitTargets.clear();
  p.moveLastHitFrame = -999;
  p.moveStartedInAir = false;
  p.fastFalling = false;
  p.vx = 0;
  p.vy = Math.min(0, p.vy);
  p.invulnFrames = Math.max(p.invulnFrames, move.startupInvuln ?? 0);
  p.lastMoveLabel = move.name;
  p.lastMoveTimer = 75;
  emitSound(world, 'super');
};

const isCastingSuper = (p: PlayerRuntime) =>
  p.state === 'attack' &&
  p.move?.id === 'super' &&
  p.stateFrame < p.move.startup - 1;

// The match stands still while a super is cast, only the caster moves on
const stepSuperCast = (world: SmashWorld) => {
  const caster = world.players.find((p) => p.stocks > 0 && isCastingSuper(p));
  if (!caster?.move) return false;
  caster.stateFrame++;
  if (caster.stateFrame % 2 === 0) {
    const a = nextRand(world) * Math.PI * 2;
    const dist = 120 + nextRand(world) * 90;
    world.particles.push({
      x: caster.x + Math.cos(a) * dist,
      y: caster.y - FIGHTER_H * 0.5 + Math.sin(a) * dist,
      vx: -Math.cos(a) * dist * 4,
      vy: -Math.sin(a) * dist * 4,
      size: 7,
      color: caster.stateFrame % 4 ? '#ffd873' : caster.move.color,
      life: 14,
      maxLife: 14,
      gravity: 0,
      shape: 'star',
    });
  }
  return true;
};

const superImpact = (world: SmashWorld, p: PlayerRuntime, move: MoveSpec) => {
  const y = p.y - FIGHTER_H * 0.5;
  world.camera.shake = 30;
  emitSound(world, 'super_hit');
  spawnRing(world, p.x, y, '#ffffff', 30, 22, 18);
  spawnRing(world, p.x, y, move.color, 20, 16, 26);
  spawnSparks(world, p.x, y, move.color, 34, 780, 'square');
  spawnSparks(world, p.x, y, '#ffffff', 18, 560, 'star');
};

const hitOrb = (world: SmashWorld, p: PlayerRuntime, damage: number) => {
  const { orb } = world;
  if (!orb || orb.age < (orb.immuneUntil[p.slot] ?? 0)) return;
  orb.immuneUntil[p.slot] = orb.age + ORB_HIT_COOLDOWN;
  orb.hp -= Math.min(damage, ORB_MAX_DAMAGE);
  emitSound(world, 'orb');
  spawnSparks(world, orb.x, orb.y, '#eab03a', 10, 300, 'square');
  if (orb.hp > 0) return;
  p.hasSuper = true;
  world.orb = null;
  world.orbTimer = 1800;
  world.hitstopFrames = Math.max(world.hitstopFrames, 10);
  spawnRing(world, orb.x, orb.y, '#eab03a', 24, 12, 22);
  spawnSparks(world, orb.x, orb.y, '#ffffff', 22, 480, 'star');
  addCallout(
    world,
    p.x,
    p.y - 84,
    'SUPERKRAFT! TRYKK SPESIAL',
    '#eab03a',
    1.35,
  );
};

const ORB_HP = 70;
const ORB_MAX_DAMAGE = 14;
const ORB_HIT_COOLDOWN = 20;
const ORB_RADIUS = 30;
const ORB_LIFETIME = 1500;
const ORB_HIT_SLOT = -1;

const updateOrb = (world: SmashWorld) => {
  if (!world.orbsOn) return;
  const { orb } = world;
  if (!orb) {
    if (world.players.some((p) => p.hasSuper)) return;
    if (--world.orbTimer > 0) return;
    world.orb = {
      x: STAGE_CENTER_X,
      y: -400,
      hp: ORB_HP,
      age: 0,
      phase: nextRand(world) * 600,
      immuneUntil: {},
    };
    emitSound(world, 'orb');
    return;
  }
  orb.age++;
  if (orb.age > ORB_LIFETIME) {
    world.orb = null;
    world.orbTimer = 900;
    return;
  }
  const stage = STAGES[world.mapId];
  const t = orb.age + orb.phase;
  const away =
    Math.max(0, 1 - orb.age / 90, 1 - (ORB_LIFETIME - orb.age) / 90) * 600;
  orb.x = STAGE_CENTER_X + Math.sin(t * 0.011) * stage.mainWidth * 0.4;
  orb.y = stage.mainFloorY - 175 + Math.sin(t * 0.023) * 95 - away;
};

const startGrab = (p: PlayerRuntime, input: InputFrame) => {
  if (input.left && !input.right) p.facing = -1;
  else if (input.right && !input.left) p.facing = 1;
  p.state = 'grab';
  p.stateFrame = 0;
  p.stateDuration = GRAB_STARTUP + GRAB_ACTIVE + GRAB_RECOVERY;
  p.move = null;
  p.lastMoveLabel = 'Grep';
  p.lastMoveTimer = 50;
};

const releaseGrab = (world: SmashWorld, grabber: PlayerRuntime) => {
  if (grabber.grabTarget === null) return;
  const victim = world.players[grabber.grabTarget];
  victim.grabbedBy = null;
  if (victim.state === 'grabbed') {
    victim.state = victim.grounded ? 'idle' : 'air';
    victim.stateFrame = 0;
    victim.vx = grabber.facing * 160;
    victim.vy = -180;
  }
  grabber.grabTarget = null;
  if (grabber.state === 'holding') {
    grabber.state = 'idle';
    grabber.stateFrame = 0;
  }
};

const executeThrow = (
  world: SmashWorld,
  grabber: PlayerRuntime,
  dir: 'forward' | 'back' | 'up' | 'down',
) => {
  if (grabber.grabTarget === null) return;
  const victim = world.players[grabber.grabTarget];
  grabber.grabTarget = null;
  victim.grabbedBy = null;

  let damage = 10;
  let baseKb = 285;
  let kbGrowth = 1.05;
  let angleDeg = 35;
  let throwFacing = grabber.facing;
  let label = 'Kast framover';

  if (dir === 'back') {
    throwFacing = (grabber.facing * -1) as 1 | -1;
    grabber.facing = throwFacing;
    damage = 12;
    baseKb = 325;
    kbGrowth = 1.25;
    angleDeg = 34;
    label = 'Kast bakover';
  } else if (dir === 'up') {
    damage = 9;
    baseKb = 295;
    kbGrowth = 1.0;
    angleDeg = 84;
    label = 'Oppkast';
  } else if (dir === 'down') {
    damage = 10;
    baseKb = 260;
    kbGrowth = 0.72;
    angleDeg = 68;
    label = 'Bakkekast';
    spawnRing(world, victim.x, victim.y, '#ffcf3a', 14, 5, 14);
  }

  grabber.state = 'idle';
  grabber.stateFrame = 0;
  grabber.lastMoveLabel = label;
  grabber.lastMoveTimer = 60;
  emitSound(world, 'throw');

  applyHit(
    world,
    grabber,
    victim,
    {
      damage,
      baseKb,
      kbGrowth,
      angleDeg,
      shieldDamage: 0,
      hitstop: 6,
      color: grabber.def.light,
      facing: throwFacing,
      unblockable: true,
    },
    victim.x,
    victim.y - FIGHTER_H * 0.5,
    EMPTY_INPUT,
  );
};

type HitParams = {
  damage: number;
  baseKb: number;
  kbGrowth: number;
  angleDeg: number;
  shieldDamage: number;
  hitstop: number;
  color: string;
  facing: 1 | -1;
  isSpike?: boolean;
  isSmash?: boolean;
  isTipper?: boolean;
  healOnHit?: number;
  selfShieldRestore?: number;
  burnFrames?: number;
  stunFrames?: number;
  blindFrames?: number;
  executeBonus?: boolean;
  unblockable?: boolean;
};

const applyHit = (
  world: SmashWorld,
  attacker: PlayerRuntime,
  defender: PlayerRuntime,
  hit: HitParams,
  hitX: number,
  hitY: number,
  defenderInput: InputFrame,
) => {
  if (defender.invulnFrames > 0 || defender.state === 'respawn') return false;

  // Check Counter stance (Prod-Petter Down-Power!)
  if (
    !hit.unblockable &&
    defender.state === 'counter' &&
    defender.move &&
    defender.stateFrame >= defender.move.startup &&
    defender.stateFrame < defender.move.startup + defender.move.active &&
    !defender.counterTriggered
  ) {
    defender.counterTriggered = true;
    defender.invulnFrames = 18;
    defender.flashFrames = 14;
    defender.flashColor = '#17c964';
    world.hitstopFrames = Math.max(world.hitstopFrames, 12);
    world.camera.shake = Math.max(world.camera.shake, 14);
    emitSound(world, 'counter');
    spawnRing(
      world,
      defender.x,
      defender.y - FIGHTER_H * 0.5,
      '#17c964',
      20,
      9,
      20,
    );
    spawnSparks(
      world,
      defender.x,
      defender.y - FIGHTER_H * 0.5,
      '#17c964',
      18,
      390,
      'star',
    );
    addCallout(world, defender.x, defender.y - 78, 'KONTRING!', '#17c964', 1.3);

    const dx = attacker.x - defender.x;
    const dy = attacker.y - defender.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 185) {
      const counterFacing: 1 | -1 = dx >= 0 ? 1 : -1;
      defender.facing = counterFacing;
      applyHit(
        world,
        defender,
        attacker,
        {
          damage: Math.max(16, Math.round(hit.damage * 1.4)),
          baseKb: 380,
          kbGrowth: 1.5,
          angleDeg: 36,
          shieldDamage: 24,
          hitstop: 12,
          color: '#17c964',
          healOnHit: defender.move.healOnHit,
          facing: counterFacing,
          isSmash: true,
          unblockable: true,
        },
        (attacker.x + defender.x) / 2,
        defender.y - FIGHTER_H * 0.5,
        EMPTY_INPUT,
      );
    }
    return true;
  }

  // Check Shield / Block & Perfect Shield (Parry!)
  if (!hit.unblockable && defender.state === 'shield') {
    if (defender.shieldUpFrames <= PARRY_WINDOW_FRAMES) {
      defender.parries += 1;
      defender.state = 'idle';
      defender.stateFrame = 0;
      defender.invulnFrames = 10;
      defender.flashFrames = 12;
      defender.flashColor = '#ffcf3a';
      attacker.parryStunFrames = 20;
      world.hitstopFrames = Math.max(world.hitstopFrames, 10);
      world.camera.shake = Math.max(world.camera.shake, 8);
      emitSound(world, 'parry');
      spawnRing(
        world,
        defender.x,
        defender.y - FIGHTER_H * 0.5,
        '#ffcf3a',
        18,
        8,
        18,
      );
      spawnSparks(world, hitX, hitY, '#ffcf3a', 16, 330, 'star');
      addCallout(
        world,
        defender.x,
        defender.y - 76,
        'PERFEKT BLOKK!',
        '#ffcf3a',
        1.3,
      );
      return true;
    }

    defender.shieldHp = Math.max(0, defender.shieldHp - hit.shieldDamage);
    defender.vx = hit.facing * (130 + hit.damage * 12);
    defender.flashFrames = 4;
    defender.flashColor = '#8fd3ff';
    world.hitstopFrames = Math.max(
      world.hitstopFrames,
      Math.max(3, Math.floor(hit.hitstop * 0.6)),
    );
    emitSound(world, 'shield');
    spawnRing(world, hitX, hitY, '#8fd3ff', 10, 4.8, 12);
    spawnSparks(world, hitX, hitY, '#8fd3ff', 8, 210, 'spark');

    if (defender.shieldHp <= 0) {
      defender.state = 'shieldbreak';
      defender.stateFrame = 0;
      defender.stateDuration = 150;
      defender.vy = -520;
      defender.vx = hit.facing * 120;
      defender.grounded = false;
      defender.onPlatform = false;
      world.hitstopFrames = 14;
      world.camera.shake = 16;
      emitSound(world, 'shield_break');
      spawnRing(
        world,
        defender.x,
        defender.y - FIGHTER_H * 0.5,
        '#ff5247',
        24,
        10,
        24,
      );
      spawnSparks(
        world,
        defender.x,
        defender.y - FIGHTER_H * 0.5,
        '#8fd3ff',
        22,
        440,
        'square',
      );
      addCallout(
        world,
        defender.x,
        defender.y - 84,
        'SKJOLD KNUST!',
        '#ff5247',
        1.35,
      );
    }
    return true;
  }

  // Release any grab if interrupted
  if (defender.grabTarget !== null) {
    releaseGrab(world, defender);
  }
  if (defender.grabbedBy !== null) {
    releaseGrab(world, world.players[defender.grabbedBy]);
  }

  // Apply Damage (plus execute bonus, veteran aura, life-drain, shield restore, burn, blind!)
  const execFactor = hit.executeBonus ? Math.min(1, defender.damage / 120) : 0;
  const auraScale = attacker.def.stats.veteranAura
    ? 1 + Math.min(0.2, attacker.damage / 500)
    : 1;
  const totalDamage = Math.round(
    (hit.damage + Math.round(execFactor * 6)) * auraScale,
  );
  defender.damage = Math.min(999, defender.damage + totalDamage);
  damageBridge(world, defender, totalDamage);
  if (hit.healOnHit && attacker.damage > 0) {
    attacker.damage = Math.max(0, attacker.damage - hit.healOnHit);
    emitSound(world, 'heal');
    spawnRing(
      world,
      attacker.x,
      attacker.y - FIGHTER_H * 0.5,
      '#17c964',
      14,
      5.5,
      16,
    );
  }
  if (attacker.overclockFrames > 0) {
    const leach = Math.max(1, Math.round(totalDamage * 0.25));
    attacker.damage = Math.max(0, attacker.damage - leach);
  }
  if (hit.selfShieldRestore) {
    attacker.shieldHp = Math.min(
      attacker.shieldMax,
      attacker.shieldHp + hit.selfShieldRestore,
    );
  }
  if (hit.burnFrames && defender.overclockFrames <= 0) {
    defender.burnFrames = Math.max(defender.burnFrames, hit.burnFrames);
    defender.burnTickTimer = 28;
    spawnSparks(world, hitX, hitY, '#ff7a1a', 10, 220, 'square');
  }
  if (hit.blindFrames && defender.overclockFrames <= 0) {
    defender.blindFrames = Math.max(defender.blindFrames, hit.blindFrames);
  }
  attacker.maxPercentDealt = Math.max(
    attacker.maxPercentDealt,
    Math.round(defender.damage),
  );
  defender.hitShakeFrames = 16;
  defender.flashFrames = 7;
  defender.flashColor = '#ffffff';

  // Camera Flash / Paralysis STUN (Blitz-Benedikte Blits!)
  // Anti-stun-lock: cannot re-stun a stunned player or anyone on stun-immunity cooldown!
  if (
    hit.stunFrames &&
    defender.overclockFrames <= 0 &&
    defender.state !== 'stunned' &&
    defender.stunImmuneFrames <= 0
  ) {
    defender.state = 'stunned';
    defender.stateFrame = 0;
    defender.stunFrames = hit.stunFrames;
    defender.stunImmuneFrames = hit.stunFrames + 210;
    defender.move = null;
    defender.fastFalling = false;
    defender.vx *= 0.12;
    defender.vy = Math.min(0, defender.vy * 0.1);
    defender.squashX = 1.18;
    defender.squashY = 0.85;
    world.hitstopFrames = Math.max(world.hitstopFrames, 7);
    world.camera.shake = Math.max(world.camera.shake, 7);
    emitSound(world, 'stun');
    spawnRing(world, hitX, hitY, '#ffffff', 16, 9, 16);
    spawnSparks(world, hitX, hitY, '#ffcf3a', 14, 300, 'square');
    addCallout(world, defender.x, defender.y - 76, 'BLITSET!', '#ffffff', 1.2);
    return true;
  }

  // Super Armor check (Bedpres-Bjarne Side-Power & Side-Smash!)
  if (
    defender.state === 'attack' &&
    defender.move?.superArmor &&
    defender.stateFrame >= defender.move.startup &&
    defender.stateFrame < defender.move.startup + defender.move.active &&
    hit.damage < 16 &&
    !hit.isSmash
  ) {
    world.hitstopFrames = Math.max(world.hitstopFrames, 4);
    emitSound(world, 'hit_light');
    spawnSparks(world, hitX, hitY, '#00d9ef', 9, 240, 'spark');
    addCallout(world, defender.x, defender.y - 72, 'PANSER!', '#5fd0dd', 0.95);
    return true;
  }

  // Scaling knockback formula:
  // 0-50%: combos on stage. 60-85%: off-stage edgeguard/recovery range.
  // 100-130%+: heavy hits & charged attacks launch cleanly past the wide blast zones.
  const weightScale = 100 / defender.def.stats.weight;
  const pct = defender.damage;
  const percentTerm = pct + (pct * pct) / 260;
  const rawKb =
    (hit.baseKb * 0.85 +
      (totalDamage * 0.28 + 2.4) * hit.kbGrowth * percentTerm * 0.78) *
    (1 + execFactor * 0.2) *
    weightScale;
  const kb = clamp(rawKb, 110, 2400);

  // Directional Influence (DI): up to ±16° launch angle bend
  let launchAngleDeg = hit.angleDeg;
  const diX = (defenderInput.right ? 1 : 0) - (defenderInput.left ? 1 : 0);
  const diY = (defenderInput.down ? 1 : 0) - (defenderInput.up ? 1 : 0);
  if (diX !== 0 || diY !== 0) {
    const diShift = diX * hit.facing * -10 + diY * -8;
    launchAngleDeg += clamp(diShift, -16, 16);
  }

  const rad = (launchAngleDeg * Math.PI) / 180;
  let vx = Math.cos(rad) * kb * hit.facing;
  let vy = -Math.sin(rad) * kb;

  // Grounded meteor spike bounces opponent up cleanly
  if (hit.isSpike && defender.grounded && vy > 0) {
    vy = -Math.abs(vy) * 0.82;
    vx *= 0.65;
  }

  defender.vx = vx;
  defender.vy = vy;
  defender.grounded = false;
  defender.onPlatform = false;
  defender.ledgeSide = null;
  defender.fastFalling = false;
  defender.move = null;
  defender.state = 'hitstun';
  defender.stateFrame = 0;
  defender.hitstunFrames = clamp(Math.round(kb / 26), 11, 66);
  defender.stateDuration = defender.hitstunFrames;
  defender.squashX = 1.38;
  defender.squashY = 0.68;

  // Kill-Spark & Impact Juice (only on genuinely lethal launches)
  const isKillSpark = kb >= 1320 || (hit.isSmash && kb >= 1180);
  const heavy = hit.isSmash || kb >= 620 || hit.damage >= 13;

  world.hitstopFrames = Math.max(
    world.hitstopFrames,
    isKillSpark ? 15 : hit.hitstop + (kb > 760 ? 4 : 0),
  );
  world.camera.shake = Math.max(
    world.camera.shake,
    isKillSpark ? 22 : clamp(kb / 42, 4, 18),
  );

  if (isKillSpark) {
    const sparkAngle = Math.atan2(vy, vx);
    world.killSparks.push({
      x: hitX,
      y: hitY,
      angle: sparkAngle,
      life: 24,
      maxLife: 24,
    });
    world.slowMoFrames = Math.max(world.slowMoFrames, 10);
    emitSound(world, 'kill_spark');
    spawnRing(world, hitX, hitY, '#ff2a1f', 24, 14, 22);
    spawnRing(world, hitX, hitY, '#ffcf3a', 14, 10, 18);
    spawnSparks(world, hitX, hitY, '#ff2a1f', 24, 520, 'star');
    spawnSparks(world, hitX, hitY, '#ffcf3a', 18, 440, 'spark');
    addCallout(
      world,
      hitX,
      hitY - 34,
      hit.isSmash ? 'KRAFTSLAG!!' : 'KNALLTREFF!',
      '#ff2a1f',
      1.45,
    );
  } else if (hit.isSpike && !defender.grounded) {
    emitSound(world, 'spike');
    spawnRing(world, hitX, hitY, '#ff2a1f', 16, 9, 18);
    spawnSparks(world, hitX, hitY, '#ffcf3a', 18, 410, 'star');
    addCallout(world, hitX, hitY - 26, 'METEOR!', '#ff5247', 1.25);
  } else if (hit.isTipper) {
    emitSound(world, 'tipper');
    spawnRing(world, hitX, hitY, '#ff2a1f', 16, 9, 16);
    spawnSparks(world, hitX, hitY, '#ffffff', 14, 380, 'star');
    spawnSparks(world, hitX, hitY, '#ff2a1f', 12, 340, 'spark');
    addCallout(world, hitX, hitY - 28, 'SPISS!', '#ff2a1f', 1.2);
  } else if (hit.isSmash) {
    emitSound(world, 'smash_hit');
    spawnRing(world, hitX, hitY, '#ffcf3a', 18, 10, 18);
    spawnSparks(world, hitX, hitY, '#ffcf3a', 18, 430, 'star');
    spawnSparks(world, hitX, hitY, hit.color, 14, 350, 'spark');
    addCallout(world, hitX, hitY - 28, 'KRAFTSLAG!', '#ffcf3a', 1.25);
  } else if (heavy) {
    emitSound(world, 'hit_heavy');
    spawnRing(world, hitX, hitY, hit.color, 14, 7.8, 16);
    spawnSparks(world, hitX, hitY, '#ffcf3a', 14, 370, 'star');
    spawnSparks(world, hitX, hitY, hit.color, 10, 300, 'spark');
  } else {
    emitSound(world, 'hit_light');
    spawnRing(world, hitX, hitY, '#ffffff', 10, 4.8, 11);
    spawnSparks(world, hitX, hitY, hit.color, 8, 230, 'spark');
  }

  return true;
};

const spawnProjectile = (
  world: SmashWorld,
  p: PlayerRuntime,
  move: MoveSpec,
) => {
  const proj = move.projectile;
  if (!proj) return;

  let shotSpecs: { vx: number; vy: number; ox: number; oy: number }[] = [];
  if (proj.randomSpread) {
    const { minCount, maxCount, halfAngleDeg, down } = proj.randomSpread;
    const count =
      minCount + Math.floor(nextRand(world) * (maxCount - minCount + 1));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const jitter = (nextRand(world) - 0.5) * 6;
      const deg = t * halfAngleDeg + jitter;
      const rad = (deg * Math.PI) / 180;
      if (down) {
        shotSpecs.push({
          vx: Math.sin(rad) * proj.speed,
          vy: Math.cos(rad) * proj.speed,
          ox: 0,
          oy: 10,
        });
      } else {
        shotSpecs.push({
          vx: Math.cos(rad) * proj.speed * p.facing,
          vy: proj.vy - Math.sin(rad) * proj.speed,
          ox: p.facing * 26,
          oy: -FIGHTER_H * 0.56,
        });
      }
    }
  } else {
    const angles = proj.spreadAngles ?? [0];
    shotSpecs = angles.map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return {
        vx: Math.cos(rad) * proj.speed * p.facing,
        vy: proj.vy - Math.sin(rad) * proj.speed,
        ox: p.facing * 26,
        oy: -FIGHTER_H * 0.56,
      };
    });
  }

  for (const s of shotSpecs) {
    world.projectiles.push({
      id: world.nextProjectileId++,
      owner: p.slot,
      x: p.x + s.ox,
      y: p.y + s.oy,
      vx: s.vx,
      vy: s.vy,
      gravity: proj.gravity,
      radius: proj.radius,
      life: proj.life,
      maxLife: proj.life,
      damage: move.damage,
      baseKb: move.baseKb,
      kbGrowth: move.kbGrowth,
      angleDeg: move.angleDeg,
      shieldDamage: move.shieldDamage,
      hitstop: move.hitstop,
      burnFrames: move.burnFrames,
      blindFrames: move.blindFrames,
      kind: proj.kind,
      color: move.color,
      rotation: 0,
    });
  }
  emitSound(world, proj.kind === 'pellet' ? 'shotgun' : 'projectile');
  spawnSparks(
    world,
    p.x + p.facing * 28,
    p.y - FIGHTER_H * 0.56,
    move.color,
    6,
    150,
    'square',
  );
};

const checkHitboxCircle = (
  world: SmashWorld,
  p: PlayerRuntime,
  other: PlayerRuntime,
  move: MoveSpec,
  hb: { x: number; y: number; r: number },
  hitFacing: 1 | -1,
) => {
  const hx = p.x + hb.x * p.facing;
  const hy = p.y - FIGHTER_H * 0.5 + hb.y;
  const ox = other.x;
  const oy =
    other.y - (other.state === 'crouch' ? FIGHTER_H * 0.3 : FIGHTER_H * 0.5);
  const dist = Math.hypot(ox - hx, oy - hy);
  if (dist <= hb.r + FIGHTER_W * 0.54) {
    p.moveHitTargets.add(other.slot);
    p.moveLastHitFrame = p.stateFrame;
    const isLastMultiHit =
      !move.multiHitEvery ||
      p.stateFrame >= move.startup + move.active - move.multiHitEvery;

    // Marth-style Tipper sweetspot OR Captain Falcon close-range sweetspot!
    const distFromAttacker = Math.hypot(ox - p.x, oy - (p.y - FIGHTER_H * 0.5));
    const isTipper = Boolean(
      move.tipper && distFromAttacker >= move.tipper.minDist,
    );
    const isCloseSweet = Boolean(
      move.sweetspotClose && distFromAttacker <= move.sweetspotClose.maxDist,
    );
    const sweetDmg =
      (isTipper && move.tipper ? move.tipper.damageBonus : 0) +
      (isCloseSweet && move.sweetspotClose
        ? move.sweetspotClose.damageBonus
        : 0);
    const sweetKbMult =
      (isTipper && move.tipper ? move.tipper.kbMult : 1) *
      (isCloseSweet && move.sweetspotClose ? move.sweetspotClose.kbMult : 1);

    applyHit(
      world,
      p,
      other,
      {
        damage: move.damage + sweetDmg,
        baseKb:
          (isLastMultiHit ? move.baseKb : move.baseKb * 0.45) * sweetKbMult,
        kbGrowth: (isLastMultiHit ? move.kbGrowth : 0.25) * sweetKbMult,
        angleDeg: move.angleDeg,
        shieldDamage: move.shieldDamage,
        hitstop: move.hitstop + (isTipper || isCloseSweet ? 3 : 0),
        color: isTipper || isCloseSweet ? '#ff2a1f' : move.color,
        facing: hitFacing,
        isSpike:
          move.visual === 'spike' ||
          (move.visual === 'sword_spike' && isTipper),
        isSmash: move.isSmash,
        isTipper: isTipper || isCloseSweet,
        healOnHit: move.healOnHit,
        selfShieldRestore: move.selfShieldRestore,
        burnFrames: move.burnFrames,
        stunFrames: move.stunFrames,
        blindFrames: move.blindFrames,
        executeBonus: move.executeBonus,
        unblockable: move.isCommandGrab,
      },
      (hx + ox) / 2,
      (hy + oy) / 2,
      other.prevInput,
    );
    return true;
  }
  return false;
};

const updatePlayerState = (
  world: SmashWorld,
  p: PlayerRuntime,
  others: PlayerRuntime[],
  input: InputFrame,
) => {
  const s = p.def.stats;

  // Advance continuous animation timers
  p.animTime += DT * (p.state === 'run' ? 14 : 5);
  if (p.doubleJumpFlipFrames > 0) p.doubleJumpFlipFrames--;

  // Timers
  if (p.invulnFrames > 0) p.invulnFrames--;
  if (p.coyoteFrames > 0) p.coyoteFrames--;
  if (p.flashFrames > 0) p.flashFrames--;
  if (p.hitShakeFrames > 0) p.hitShakeFrames--;
  if (p.ledgeCooldown > 0) p.ledgeCooldown--;
  if (p.dropThroughTimer > 0) p.dropThroughTimer--;
  if (p.comboWindow > 0) p.comboWindow--;
  if (p.danceWindow > 0) p.danceWindow--;
  if (p.pummelCooldown > 0) p.pummelCooldown--;
  if (p.lastMoveTimer > 0) p.lastMoveTimer--;
  if (p.shieldCooldown > 0) p.shieldCooldown--;
  if (p.bufferFrames > 0) {
    p.bufferFrames--;
    if (p.bufferFrames === 0) p.bufferedAction = null;
  }

  // Smooth squash & stretch recovery
  p.squashX += (1 - p.squashX) * 0.2;
  p.squashY += (1 - p.squashY) * 0.2;

  if (p.blindFrames > 0) p.blindFrames--;
  if (p.stunImmuneFrames > 0) p.stunImmuneFrames--;
  // Rigge-Rune passive shotgun shell reload (1 shell every 90 frames = 1.5s)
  if (p.maxAmmo > 0 && p.ammo < p.maxAmmo) {
    p.ammoReloadTimer++;
    if (p.ammoReloadTimer >= 90) {
      p.ammoReloadTimer = 0;
      p.ammo = Math.min(p.maxAmmo, p.ammo + 1);
      spawnSparks(
        world,
        p.x,
        p.y - FIGHTER_H * 0.6,
        '#ffcf3a',
        4,
        100,
        'square',
      );
    }
  } else {
    p.ammoReloadTimer = 0;
  }
  if (p.overclockFrames > 0) {
    p.overclockFrames--;
    if (p.overclockFrames % 7 === 0) {
      world.particles.push({
        x: p.x + (Math.random() - 0.5) * 28,
        y: p.y - FIGHTER_H * (0.2 + Math.random() * 0.65),
        vx: (Math.random() - 0.5) * 40,
        vy: -55 - Math.random() * 40,
        size: 5,
        color: p.overclockFrames % 14 === 0 ? '#17c964' : '#ff7a1a',
        life: 14,
        maxLife: 14,
        gravity: 0,
        shape: 'square',
      });
    }
  }

  // Burn DoT (Kakao-Kari scalding cocoa!)
  if (p.burnFrames > 0) {
    p.burnFrames--;
    p.burnTickTimer--;
    if (p.burnFrames % 6 === 0) {
      world.particles.push({
        x: p.x + (Math.random() - 0.5) * 26,
        y: p.y - FIGHTER_H * (0.3 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 35,
        vy: -70 - Math.random() * 55,
        size: 5 + Math.random() * 3,
        color: p.burnFrames % 12 === 0 ? '#ffcf3a' : '#ff6b1a',
        life: 16,
        maxLife: 16,
        gravity: -40,
        shape: 'circle',
      });
    }
    if (p.burnTickTimer <= 0) {
      p.burnTickTimer = 30;
      p.damage = Math.min(999, p.damage + 1);
      p.flashFrames = 2;
      p.flashColor = '#ff8a1f';
    }
  }

  // Reset spin when safely grounded idle/crouch/run
  if (
    p.grounded &&
    (p.state === 'idle' || p.state === 'crouch' || p.state === 'run')
  ) {
    p.spinAngle = 0;
  }

  // Shield regeneration when not shielding
  if (p.state !== 'shield' && p.state !== 'shieldbreak') {
    p.shieldHp = Math.min(p.shieldMax, p.shieldHp + SHIELD_REGEN_PER_FRAME);
  }

  // Parry stun
  if (p.parryStunFrames > 0) {
    p.parryStunFrames--;
    p.vx = approach(p.vx, 0, s.traction * DT);
    return;
  }

  // Edge-triggered button checks
  const pressedJump =
    justPressed(input, p.prevInput, 'jump') ||
    (justPressed(input, p.prevInput, 'up') &&
      !p.jumpTapUpConsumed &&
      !input.tilt &&
      !input.stickUp);
  const tiltTap =
    input.tilt &&
    (['up', 'down', 'left', 'right'] as const).some((dir) =>
      justPressed(input, p.prevInput, dir),
    );
  const pressedNormal = justPressed(input, p.prevInput, 'normal') || tiltTap;
  const pressedPower = justPressed(input, p.prevInput, 'power');
  const pressedSmash = justPressed(input, p.prevInput, 'smash');
  const pressedShield = justPressed(input, p.prevInput, 'shield');
  const pressedGrab =
    justPressed(input, p.prevInput, 'grab') || (input.shield && pressedNormal);
  const pressedDown = justPressed(input, p.prevInput, 'down');
  const pressedLeft = justPressed(input, p.prevInput, 'left');
  const pressedRight = justPressed(input, p.prevInput, 'right');

  if (!input.up) p.jumpTapUpConsumed = false;

  // Input buffer
  if (pressedSmash) {
    p.bufferedAction = 'smash';
    p.bufferFrames = 6;
  } else if (pressedNormal) {
    p.bufferedAction = 'normal';
    p.bufferFrames = 6;
  } else if (pressedPower) {
    p.bufferedAction = 'power';
    p.bufferFrames = 6;
  } else if (pressedGrab) {
    p.bufferedAction = 'grab';
    p.bufferFrames = 6;
  } else if (pressedJump) {
    p.bufferedAction = 'jump';
    p.bufferFrames = 6;
  }

  // ---- RESPAWN PLATFORM STATE ----
  if (p.state === 'respawn') {
    p.respawnFrames--;
    p.vx = 0;
    p.vy = 0;
    p.x = respawnX(world, p.slot);
    p.y = RESPAWN_POINT.y;
    p.invulnFrames = 100;
    const wantsAct =
      p.respawnFrames <= 60 &&
      (input.left ||
        input.right ||
        input.down ||
        pressedJump ||
        pressedNormal ||
        pressedPower ||
        pressedSmash);
    if (p.respawnFrames <= 0 || wantsAct) {
      p.state = 'air';
      p.stateFrame = 0;
      p.invulnFrames = 90;
    }
    return;
  }

  // ---- GRABBED STATE ----
  if (p.state === 'grabbed') {
    p.stateFrame++;
    p.vx = 0;
    p.vy = 0;
    return;
  }

  // ---- HOLDING OPPONENT STATE ----
  if (p.state === 'holding') {
    p.stateFrame++;
    p.vx = approach(p.vx, 0, s.traction * DT);
    const victim = p.grabTarget !== null ? world.players[p.grabTarget] : null;
    if (!victim || victim.state !== 'grabbed') {
      p.state = 'idle';
      p.grabTarget = null;
      return;
    }
    victim.x = p.x + p.facing * 38;
    victim.y = p.y - 6;
    victim.facing = (p.facing * -1) as 1 | -1;

    p.grabTimer--;
    if (pressedNormal && p.pummelCooldown <= 0) {
      p.pummelCooldown = 14;
      victim.damage = Math.min(999, victim.damage + 3);
      victim.hitShakeFrames = 8;
      victim.flashFrames = 4;
      victim.flashColor = '#ffffff';
      p.squashX = 1.18;
      p.squashY = 0.88;
      emitSound(world, 'hit_light');
      spawnSparks(
        world,
        victim.x,
        victim.y - FIGHTER_H * 0.5,
        '#ffcf3a',
        6,
        170,
        'spark',
      );
      p.lastMoveLabel = 'Knestøt';
      p.lastMoveTimer = 40;
      return;
    }

    if (p.stateFrame >= 6) {
      if (input.up) {
        executeThrow(world, p, 'up');
        return;
      }
      if (input.down) {
        executeThrow(world, p, 'down');
        return;
      }
      if ((p.facing === 1 && input.right) || (p.facing === -1 && input.left)) {
        executeThrow(world, p, 'forward');
        return;
      }
      if ((p.facing === 1 && input.left) || (p.facing === -1 && input.right)) {
        executeThrow(world, p, 'back');
        return;
      }
      if (pressedPower || pressedGrab || pressedSmash) {
        executeThrow(world, p, 'forward');
        return;
      }
    }

    if (p.grabTimer <= 0) {
      releaseGrab(world, p);
      victim.invulnFrames = Math.max(victim.invulnFrames, 14);
      addCallout(world, victim.x, victim.y - 72, 'SLAPP FRI!', '#f2f2f2', 0.9);
    }
    return;
  }

  // ---- LEDGE HANG STATE ----
  if (p.state === 'ledge') {
    p.stateFrame++;
    const stage = STAGES[world.mapId];
    const ledge = getStageLedges(
      stage,
      getStagePlatforms(stage, world.frame, world.bridgeTimer),
    ).find((l) => l.side === p.ledgeSide && Math.abs(l.x - p.x) < 60);
    if (!ledge) {
      p.state = 'air';
      p.stateFrame = 0;
      p.ledgeSide = null;
      p.ledgeCooldown = 24;
      return;
    }
    p.x = ledge.x + (p.ledgeSide ?? -1) * 20;
    p.y = ledge.y + 34;
    p.vx = 0;
    p.vy = 0;
    p.facing = ((p.ledgeSide ?? -1) * -1) as 1 | -1;

    if (p.stateFrame >= 8) {
      const inward =
        (p.ledgeSide === -1 && input.right) ||
        (p.ledgeSide === 1 && input.left);
      const outward =
        (p.ledgeSide === -1 && input.left) ||
        (p.ledgeSide === 1 && input.right);

      if (pressedJump) {
        p.state = 'air';
        p.stateFrame = 0;
        p.ledgeSide = null;
        p.ledgeCooldown = 24;
        p.y = ledge.y - 6;
        p.vx = p.facing * 235;
        p.vy = s.jumpVel * 0.98;
        p.invulnFrames = 14;
        p.doubleJumpFlipFrames = 16;
        emitSound(world, 'jump');
        spawnRing(world, p.x, p.y, '#ffffff', 12, 3.8, 12);
        return;
      }
      if (pressedNormal || pressedPower || pressedSmash) {
        p.x = ledge.x - (p.ledgeSide ?? -1) * 32;
        p.y = ledge.y;
        p.grounded = true;
        p.ledgeSide = null;
        p.ledgeCooldown = 28;
        p.invulnFrames = 12;
        startMove(world, p, 'normal', {
          ...EMPTY_INPUT,
          [p.facing === 1 ? 'right' : 'left']: true,
        });
        return;
      }
      if (inward || justPressed(input, p.prevInput, 'up')) {
        p.x = ledge.x - (p.ledgeSide ?? -1) * 34;
        p.y = ledge.y;
        p.grounded = true;
        p.ledgeSide = null;
        p.ledgeCooldown = 24;
        p.invulnFrames = 14;
        p.state = 'idle';
        p.stateFrame = 0;
        p.squashX = 1.18;
        p.squashY = 0.85;
        return;
      }
      if (outward || pressedDown || p.stateFrame > 180) {
        p.state = 'air';
        p.stateFrame = 0;
        p.ledgeSide = null;
        p.ledgeCooldown = 32;
        p.vy = 60;
        return;
      }
    }
    return;
  }

  // ---- SHIELD BREAK DIZZY STATE ----
  if (p.state === 'shieldbreak') {
    p.stateFrame++;
    if (p.grounded) {
      p.vx = approach(p.vx, 0, s.traction * DT);
    }
    if (p.stateFrame >= p.stateDuration) {
      p.shieldHp = 65;
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- STUNNED / PARALYZED STATE (Blitz-Benedikte Blits!) ----
  if (p.state === 'stunned') {
    p.stateFrame++;
    p.stunFrames--;
    if (p.grounded) {
      p.vx = approach(p.vx, 0, s.traction * DT);
    } else {
      p.vx = approach(p.vx, 0, 320 * DT);
    }
    if (p.stunFrames <= 0) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- HITSTUN STATE ----
  if (p.state === 'hitstun') {
    p.stateFrame++;
    p.hitstunFrames--;
    const speed = Math.hypot(p.vx, p.vy);
    // Tumble spin & dramatic smoke + flame trail at high knockback!
    if (speed > 420) {
      p.spinAngle += (p.vx >= 0 ? 1 : -1) * 0.28;
      if (p.stateFrame % 2 === 0) {
        world.particles.push({
          x: p.x,
          y: p.y - FIGHTER_H * 0.5,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45,
          size: speed > 950 ? 12 + Math.random() * 6 : 8 + Math.random() * 5,
          color: speed > 950 ? '#ff6b35' : '#e6eef7',
          life: 18,
          maxLife: 18,
          gravity: -40,
          shape: 'circle',
        });
      }
    }
    if (p.hitstunFrames <= 0) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
      p.tilt = 0;
      p.spinAngle = 0;
    }
    return;
  }

  // ---- SMASH ATTACK CHARGE STATE ----
  if (p.state === 'smashcharge') {
    p.stateFrame++;
    p.smashChargeFrames = Math.min(MAX_SMASH_CHARGE, p.smashChargeFrames + 1);
    p.vx = approach(p.vx, 0, s.traction * DT);

    // Inward-pulling golden charge sparks!
    if (p.stateFrame % 3 === 0) {
      const a = Math.random() * Math.PI * 2;
      const dist = 48 + Math.random() * 20;
      world.particles.push({
        x: p.x + Math.cos(a) * dist,
        y: p.y - FIGHTER_H * 0.5 + Math.sin(a) * dist,
        vx: -Math.cos(a) * 180,
        vy: -Math.sin(a) * 180,
        size: 4 + (p.smashChargeFrames / MAX_SMASH_CHARGE) * 4,
        color: p.stateFrame % 6 === 0 ? '#ffcf3a' : p.def.light,
        life: 14,
        maxLife: 14,
        gravity: 0,
        shape: 'star',
      });
    }
    if (
      p.smashChargeFrames % 18 === 0 &&
      p.smashChargeFrames < MAX_SMASH_CHARGE
    ) {
      emitSound(world, 'smash_charge');
      spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 42, -2.1, 14);
    }

    const stillHolding =
      p.smashHoldKey === 'smash' ? input.smash : input.normal;

    if (
      !p.grounded ||
      !stillHolding ||
      p.smashChargeFrames >= MAX_SMASH_CHARGE
    ) {
      releaseSmashAttack(world, p);
    }
    return;
  }

  // ---- NEUTRAL POWER CHARGE STATE (e.g. Shield Breaker, Overclocked Can, Giant Gavel!) ----
  if (p.state === 'powercharge') {
    p.stateFrame++;
    const maxF = p.def.moves.powerNeutral.chargeablePower?.maxFrames ?? 55;
    p.powerChargeFrames = Math.min(maxF, p.powerChargeFrames + 1);
    if (p.move?.rooted) {
      p.vx = 0;
    } else if (p.grounded) {
      p.vx = approach(p.vx, 0, s.traction * DT);
    } else {
      const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveX !== 0) {
        p.vx = approach(p.vx, moveX * s.airSpeed * 0.6, s.airAccel * 0.5 * DT);
      }
    }

    if (p.stateFrame % 4 === 0) {
      const a = Math.random() * Math.PI * 2;
      const dist = 42 + Math.random() * 18;
      world.particles.push({
        x: p.x + Math.cos(a) * dist,
        y: p.y - FIGHTER_H * 0.5 + Math.sin(a) * dist,
        vx: -Math.cos(a) * 165,
        vy: -Math.sin(a) * 165,
        size: 3.5 + (p.powerChargeFrames / maxF) * 3.5,
        color: p.def.moves.powerNeutral.color,
        life: 13,
        maxLife: 13,
        gravity: 0,
        shape: 'star',
      });
    }
    if (p.powerChargeFrames % 18 === 0 && p.powerChargeFrames < maxF) {
      emitSound(world, 'smash_charge');
      spawnRing(
        world,
        p.x,
        p.y - FIGHTER_H * 0.5,
        p.def.moves.powerNeutral.color,
        36,
        -1.8,
        12,
      );
    }

    if (!input.power || p.powerChargeFrames >= maxF) {
      releaseChargedPower(world, p);
    }
    return;
  }

  // ---- SPOT DODGE ----
  if (p.state === 'spotdodge') {
    p.stateFrame++;
    p.vx = approach(p.vx, 0, s.traction * DT);
    if (p.stateFrame === 3) p.invulnFrames = 13;
    if (p.stateFrame % 4 === 0 && p.stateFrame < 15) spawnGhost(world, p);
    if (p.stateFrame >= SPOT_DODGE_FRAMES) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- ROLL DODGE ----
  if (p.state === 'roll') {
    p.stateFrame++;
    p.spinAngle = p.rollDir * (p.stateFrame / ROLL_FRAMES) * Math.PI * 2;
    if (p.stateFrame === 3) p.invulnFrames = 14;
    if (p.stateFrame >= 2 && p.stateFrame <= 15) {
      p.vx = p.rollDir * 440;
      if (p.stateFrame % 3 === 0) spawnGhost(world, p);
    } else {
      p.vx = approach(p.vx, 0, s.traction * 1.4 * DT);
    }
    if (p.stateFrame >= ROLL_FRAMES) {
      p.facing = (p.rollDir * -1) as 1 | -1;
      p.spinAngle = 0;
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- WAVEDASH / WAVELAND SLIDE STATE (Melee-style 10-frame frictionless slide!) ----
  if (p.state === 'wavedash') {
    p.stateFrame++;
    p.vx = approach(p.vx, 0, s.traction * 0.45 * DT);
    if (p.stateFrame % 3 === 0) {
      spawnSparks(world, p.x, p.y, '#e8eef5', 3, 95, 'square');
    }
    if (!p.grounded) {
      p.state = 'air';
      p.stateFrame = 0;
      return;
    }
    if (p.stateFrame >= p.stateDuration) {
      // Transition cleanly to idle/run WITHOUT killing slide velocity so sliding tilts/kraftslag/grabs work!
      p.state = 'idle';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- AIR DODGE (landing during diagonal air-dodge triggers Melee WAVEDASH / WAVELAND!) ----
  if (p.state === 'airdodge') {
    p.stateFrame++;
    p.spinAngle = p.facing * (p.stateFrame / AIR_DODGE_FRAMES) * Math.PI * 2;
    if (p.stateFrame === 2) p.invulnFrames = 14;
    if (p.stateFrame <= 12) {
      p.vx = p.airDodgeVx * (1 - p.stateFrame / 16);
      p.vy = p.airDodgeVy * (1 - p.stateFrame / 16);
      if (p.stateFrame % 3 === 0) spawnGhost(world, p);
    }
    if (p.grounded) {
      p.spinAngle = 0;
      p.airDodgeUsed = false;
      p.squashX = 1.26;
      p.squashY = 0.76;
      if (Math.abs(p.airDodgeVx) > 85) {
        // Wavedash / Waveland horizontal slide boost!
        const slideSign = Math.sign(p.airDodgeVx);
        const speedBoost = Math.max(470, Math.abs(p.airDodgeVx) * 1.18);
        p.vx = slideSign * speedBoost;
        p.state = 'wavedash';
        p.stateFrame = 0;
        p.stateDuration = 10;
        p.lastMoveLabel = 'Skliglid';
        p.lastMoveTimer = 42;
        emitSound(world, 'wavedash');
        spawnSparks(world, p.x, p.y, '#e8eef5', 8, 165, 'square');
        spawnRing(world, p.x, p.y - 6, '#e8eef5', 10, 4.5, 10);
      } else {
        p.state = 'idle';
        p.stateFrame = 0;
      }
      return;
    }
    if (p.stateFrame >= AIR_DODGE_FRAMES) {
      p.spinAngle = 0;
      p.state = 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- SHIELD / BLOCK STATE ----
  if (p.state === 'shield') {
    p.stateFrame++;
    p.shieldUpFrames++;
    p.shieldHp = Math.max(0, p.shieldHp - SHIELD_DRAIN_PER_FRAME);
    p.vx = approach(p.vx, 0, s.traction * DT);

    if (pressedNormal || justPressed(input, p.prevInput, 'grab')) {
      startGrab(p, input);
      return;
    }

    if (pressedDown) {
      p.state = 'spotdodge';
      p.stateFrame = 0;
      p.lastMoveLabel = 'Unnvikelse';
      p.lastMoveTimer = 45;
      emitSound(world, 'dodge');
      return;
    }

    if (pressedLeft || pressedRight) {
      p.rollDir = pressedLeft ? -1 : 1;
      p.state = 'roll';
      p.stateFrame = 0;
      p.lastMoveLabel = 'Rulling';
      p.lastMoveTimer = 45;
      emitSound(world, 'dodge');
      return;
    }

    if (pressedJump) {
      p.state = 'jumpsquat';
      p.stateFrame = 0;
      p.jumpHeldForSquat = input.jump || input.up;
      return;
    }

    if (p.shieldHp <= 0) {
      p.state = 'shieldbreak';
      p.stateFrame = 0;
      p.stateDuration = 150;
      p.vy = -520;
      p.grounded = false;
      emitSound(world, 'shield_break');
      addCallout(world, p.x, p.y - 84, 'SKJOLD KNUST!', '#ff5247', 1.35);
      return;
    }

    if (!input.shield || !p.grounded) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
      p.shieldCooldown = 6;
    }
    return;
  }

  // ---- GRAB ATTEMPT STATE ----
  if (p.state === 'grab') {
    p.stateFrame++;
    p.vx = approach(p.vx, 0, s.traction * DT);

    if (
      p.stateFrame >= GRAB_STARTUP &&
      p.stateFrame < GRAB_STARTUP + GRAB_ACTIVE
    ) {
      const gx = p.x + p.facing * 34;
      const gy = p.y - FIGHTER_H * 0.5;
      for (const other of others) {
        const dist = Math.hypot(other.x - gx, other.y - FIGHTER_H * 0.5 - gy);
        const grabbable =
          other.invulnFrames === 0 &&
          other.state !== 'respawn' &&
          other.state !== 'grabbed' &&
          other.state !== 'ledge';
        if (dist <= GRAB_RANGE && grabbable) {
          if (other.grabTarget !== null) releaseGrab(world, other);
          p.state = 'holding';
          p.stateFrame = 0;
          p.grabTarget = other.slot;
          p.grabTimer = Math.round(44 + other.damage * 0.45);
          p.grabsLanded += 1;
          other.state = 'grabbed';
          other.stateFrame = 0;
          other.grabbedBy = p.slot;
          other.move = null;
          emitSound(world, 'grab');
          spawnRing(
            world,
            other.x,
            other.y - FIGHTER_H * 0.5,
            '#ffcf3a',
            12,
            4.8,
            12,
          );
          addCallout(world, other.x, other.y - 74, 'GREPET!', '#ffcf3a', 1.0);
          return;
        }
      }
    }

    if (p.stateFrame >= p.stateDuration) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
    }
    return;
  }

  // ---- COUNTER STANCE (Prod-Petter Down-Power) ----
  if (p.state === 'counter') {
    p.stateFrame++;
    if (p.grounded) p.vx = approach(p.vx, 0, s.traction * DT);
    else p.vx = approach(p.vx, 0, 400 * DT);
    if (
      p.stateFrame >= p.stateDuration ||
      (p.counterTriggered && p.stateFrame > 18)
    ) {
      p.state = p.grounded ? 'idle' : 'air';
      p.stateFrame = 0;
      p.move = null;
    }
    return;
  }

  // ---- ACTIVE ATTACK STATE ----
  if (p.state === 'attack' && p.move) {
    const move = p.move;
    p.stateFrame++;

    // Hold-Power -> Chargeable Neutral Power (Shield Breaker, Gavel Slam, Charge Shot!)
    if (
      move.id === 'powerNeutral' &&
      move.chargeablePower &&
      p.stateFrame === Math.min(6, move.startup - 1) &&
      input.power
    ) {
      startPowerCharge(world, p);
      return;
    }

    // Hold-Normal -> Charged SMASH ATTACK transition!
    // If player held Normal through the startup of grounded Side/Up/Down Normal, enter Smash Charge.
    if (
      p.grounded &&
      !p.moveStartedInAir &&
      !move.isSmash &&
      p.stateFrame === move.startup &&
      input.normal &&
      !input.tilt &&
      (move.id === 'normalSide' ||
        move.id === 'normalUp' ||
        move.id === 'normalDown')
    ) {
      const sDir: SmashDir =
        move.id === 'normalUp'
          ? 'up'
          : move.id === 'normalDown'
            ? 'down'
            : 'side';
      startSmashCharge(world, p, sDir, 'normal', input);
      return;
    }

    // Distinct Recovery Mechanics!
    // 1. Teleport / Warp Recovery (Benedikte Blits-warp, Geir Backup-warp)
    if (move.teleportDist) {
      if (p.stateFrame < move.startup) {
        p.vx *= 0.7;
        p.vy *= 0.5;
        if (p.stateFrame === 2) {
          p.invulnFrames = Math.max(p.invulnFrames, move.startup + 4);
          spawnRing(
            world,
            p.x,
            p.y - FIGHTER_H * 0.5,
            move.color,
            18,
            -1.5,
            10,
          );
        }
      } else if (p.stateFrame === move.startup) {
        const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        const dirX = ax === 0 && ay === 0 ? 0 : ax;
        const dirY = ax === 0 && ay === 0 ? -1 : ay;
        const len = Math.hypot(dirX, dirY) || 1;
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          move.color,
          10,
          200,
          'square',
        );
        p.x += (dirX / len) * move.teleportDist;
        p.y += (dirY / len) * move.teleportDist;
        p.grounded = false;
        p.onPlatform = false;
        p.vx = (dirX / len) * 140;
        p.vy = Math.min(-140, (dirY / len) * 180);
        if (ax !== 0) p.facing = ax > 0 ? 1 : -1;
        emitSound(world, 'dodge');
        spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, move.color, 12, 7.5, 14);
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          '#ffffff',
          12,
          260,
          'square',
        );
      }
    }

    // 2. Aimable Fox-Fire Rocket Recovery (Prod-Petter Stack Overflow)
    if (move.aimableLaunchSpeed) {
      if (p.stateFrame < move.startup) {
        p.vx *= 0.75;
        p.vy *= 0.4;
        if (p.stateFrame % 3 === 0) {
          spawnSparks(
            world,
            p.x,
            p.y - FIGHTER_H * 0.5,
            '#ff7a1a',
            3,
            120,
            'square',
          );
        }
      } else if (p.stateFrame === move.startup) {
        const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        const dirX = ax === 0 && ay === 0 ? 0 : ax;
        const dirY = ax === 0 && ay === 0 ? -1 : ay;
        const len = Math.hypot(dirX, dirY) || 1;
        p.vx = (dirX / len) * move.aimableLaunchSpeed;
        p.vy = (dirY / len) * move.aimableLaunchSpeed;
        p.grounded = false;
        p.onPlatform = false;
        if (ax !== 0) p.facing = ax > 0 ? 1 : -1;
        emitSound(world, 'double_jump');
        spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#ff7a1a', 16, 7, 16);
      }
    }

    if (
      move.aimableLaunchSpeed &&
      p.stateFrame > move.startup &&
      p.stateFrame < move.startup + move.active
    ) {
      p.vy -= s.gravity * DT;
    }

    // 3. Sustained Steerable Hover / Helicopter / Steam Cloud (Bjarne, Kari)
    if (
      move.hoverLift &&
      p.stateFrame >= move.startup &&
      p.stateFrame < move.startup + move.active
    ) {
      p.grounded = false;
      p.onPlatform = false;
      p.vy = move.hoverLift.vy;
      const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      p.vx = approach(p.vx, steer * move.hoverLift.maxVx, 1650 * DT);
      if (steer !== 0) p.facing = steer > 0 ? 1 : -1;
      if (p.stateFrame === move.startup) {
        emitSound(world, 'double_jump');
      }
    }

    // 4. Two-Stage Surge Recovery (Berit Børsoppgang, Linnea Boktrapp)
    if (move.twoStageBoost && p.stateFrame === move.twoStageBoost.secondFrame) {
      const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (steer !== 0) p.facing = steer > 0 ? 1 : -1;
      p.vx = (steer !== 0 ? steer : p.facing) * move.twoStageBoost.vx2;
      p.vy = move.twoStageBoost.vy2;
      p.grounded = false;
      p.onPlatform = false;
      emitSound(world, 'double_jump');
      spawnRing(world, p.x, p.y, move.color, 12, 6, 14);
      spawnSparks(world, p.x, p.y, move.color, 8, 170, 'square');
    }

    // Trigger timed velocity bursts
    if (move.velocity && p.stateFrame === (move.velocity.frame ?? 0)) {
      if (move.velocity.vx !== undefined) p.vx = move.velocity.vx * p.facing;
      if (move.velocity.vy !== undefined) {
        p.vy = move.velocity.vy;
        if (move.velocity.vy < 0) {
          p.grounded = false;
          p.onPlatform = false;
        }
      }
      if (move.isRecovery) {
        emitSound(world, 'double_jump');
        spawnRing(world, p.x, p.y - 10, move.color, 16, 6.5, 16);
      }
    }

    // Dash trail ghosting for Force Push / Bedpres Rush / Smash Side
    if (
      (move.visual === 'dash_fire' ||
        move.visual === 'dash_rush' ||
        move.visual === 'smash_side') &&
      p.stateFrame >= move.startup &&
      p.stateFrame < move.startup + move.active &&
      p.stateFrame % 3 === 0
    ) {
      spawnGhost(world, p);
    }

    // Recovery steering
    if (move.isRecovery && p.stateFrame >= move.startup) {
      const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (steer !== 0) {
        p.vx = clamp(p.vx + steer * 26, -340, 340);
      }
      if (p.stateFrame % 2 === 0) {
        spawnSparks(world, p.x, p.y - 8, move.color, 3, 130, 'circle');
      }
    }

    // Bjarne-bomba (Down-Power Slam!)
    if (move.isSlam) {
      if (p.stateFrame < move.startup) {
        p.spinAngle = p.facing * (p.stateFrame / move.startup) * Math.PI;
      } else {
        p.spinAngle = Math.PI;
      }
      if (p.stateFrame === move.startup) {
        p.vy = 960;
        p.vx = 0;
        p.dropThroughTimer = 14;
      }
      if (
        p.stateFrame > move.startup &&
        !p.slamLanded &&
        p.grounded &&
        !p.onPlatform
      ) {
        p.slamLanded = true;
        p.spinAngle = 0;
        p.squashX = 1.45;
        p.squashY = 0.62;
        p.stateFrame = Math.max(p.stateFrame, move.startup + move.active - 4);
        world.camera.shake = Math.max(world.camera.shake, 16);
        emitSound(world, 'smash_hit');
        spawnRing(world, p.x, p.y, '#ffcf3a', 20, 11, 20);
        spawnSparks(world, p.x, p.y, '#ffcf3a', 20, 420, 'square');
      }
    }

    // Spawn projectile or activate self-utility ability on startup!
    if (p.stateFrame === move.startup) {
      if (move.id === 'super') superImpact(world, p, move);
      // Rigge-Rune manual pump reload when out of ammo
      if (move.name === 'Lader hagle' && p.maxAmmo > 0) {
        p.ammo = Math.min(p.maxAmmo, p.ammo + 2);
        p.ammoReloadTimer = 0;
        emitSound(world, 'grab');
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          '#ffcf3a',
          8,
          150,
          'square',
        );
        addCallout(world, p.x, p.y - 74, 'LADER!', '#ffcf3a', 1.0);
      } else if (move.projectile) {
        if (move.ammoCost && p.maxAmmo > 0) {
          if (p.ammo >= move.ammoCost) {
            p.ammo -= move.ammoCost;
            p.ammoReloadTimer = 0;
            spawnProjectile(world, p, move);
          } else {
            // Out of shells on Rekyl-hopp -> weaker emergency dry hop
            if (move.isRecovery) {
              p.vy = Math.max(p.vy, -640);
            }
            addCallout(world, p.x, p.y - 72, 'TOM!', '#ff5247', 0.9);
          }
        } else {
          spawnProjectile(world, p, move);
        }
      }
      if (move.selfHeal && p.damage > 0) {
        const healed = Math.min(p.damage, move.selfHeal);
        p.damage = Math.max(0, p.damage - healed);
        emitSound(world, 'heal');
        spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#17c964', 14, 5.5, 16);
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          '#17c964',
          10,
          190,
          'square',
        );
        addCallout(
          world,
          p.x,
          p.y - 74,
          `-${Math.round(healed)}%`,
          '#17c964',
          1.05,
        );
      }
      if (move.selfOverclockFrames) {
        p.overclockFrames = Math.max(
          p.overclockFrames,
          move.selfOverclockFrames,
        );
        p.burnFrames = 0;
        p.blindFrames = 0;
        p.stunFrames = 0;
        emitSound(world, 'heal');
        spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#17c964', 16, 7, 16);
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          '#ff7a1a',
          12,
          240,
          'square',
        );
        addCallout(world, p.x, p.y - 76, 'HASTERETTELSE!', '#17c964', 1.15);
      }
    }

    // Friction / Air drift & Smash SHFFL fast-fall during aerial attacks
    if (move.rooted) {
      p.vx = 0;
    } else if (p.grounded && !move.velocity && !move.isSlam) {
      p.vx = approach(p.vx, 0, s.traction * DT);
    } else if (!p.grounded && !move.isRecovery && !move.isSlam) {
      if (!move.velocity) {
        const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (moveX !== 0) {
          p.vx = approach(p.vx, moveX * s.airSpeed, s.airAccel * 0.7 * DT);
        }
      }
      if (input.down && p.vy >= 0 && !p.fastFalling) {
        p.fastFalling = true;
        p.vy = Math.max(p.vy, s.fastFall);
        spawnSparks(
          world,
          p.x,
          p.y - FIGHTER_H * 0.5,
          '#ffcf3a',
          4,
          100,
          'star',
        );
      }
    }

    // Landing cancel for standard aerials
    if (p.moveStartedInAir && p.grounded && !move.isSlam && !move.isRecovery) {
      p.state = 'idle';
      p.stateFrame = 0;
      p.move = null;
      p.spinAngle = 0;
      p.squashX = 1.24;
      p.squashY = 0.78;
      return;
    }

    // Multi-hit reset
    if (
      move.multiHitEvery &&
      p.stateFrame >= move.startup &&
      p.stateFrame < move.startup + move.active &&
      p.stateFrame - p.moveLastHitFrame >= move.multiHitEvery
    ) {
      p.moveHitTargets.clear();
    }

    // Fox-style Reflector Shine! Reverses incoming projectiles at 1.4x speed & damage
    if (
      move.isReflector &&
      p.stateFrame >= move.startup &&
      p.stateFrame < move.startup + move.active
    ) {
      for (const proj of world.projectiles) {
        if (proj.owner === p.slot) continue;
        const dist = Math.hypot(proj.x - p.x, proj.y - (p.y - FIGHTER_H * 0.5));
        if (dist <= move.hitbox.r + proj.radius + 14) {
          proj.owner = p.slot;
          proj.vx = -proj.vx * 1.4;
          proj.vy = Math.min(proj.vy, -40);
          proj.damage = Math.round(proj.damage * 1.4);
          proj.baseKb = Math.round(proj.baseKb * 1.25);
          proj.life = Math.max(proj.life, 45);
          proj.color = move.color;
          emitSound(world, 'reflect');
          spawnRing(world, proj.x, proj.y, move.color, 10, 6, 12);
          addCallout(world, p.x, p.y - 74, 'REFLEKS!', move.color, 1.05);
        }
      }
    }

    // Active Hitbox Check (supports multi-player targets & dual front+back hitboxes!)
    // Note: recovery moves with a projectile (like Rigge-Rune recoil blast) still have melee hitboxes if r > 0, or rely on projectile if projectile-only
    if (
      (!move.projectile || move.isRecovery) &&
      move.damage > 0 &&
      p.stateFrame >= move.startup &&
      p.stateFrame < move.startup + move.active
    ) {
      if (
        world.orb &&
        others.length > 0 &&
        !p.moveHitTargets.has(ORB_HIT_SLOT)
      ) {
        const { x, y } = world.orb;
        const reached = [move.hitbox, move.backHitbox].some(
          (hb) =>
            hb &&
            Math.hypot(
              p.x + hb.x * p.facing - x,
              p.y - FIGHTER_H * 0.5 + hb.y - y,
            ) <=
              hb.r + ORB_RADIUS,
        );
        if (reached) {
          p.moveHitTargets.add(ORB_HIT_SLOT);
          hitOrb(world, p, move.damage);
        }
      }
      for (const other of others) {
        if (p.moveHitTargets.has(other.slot)) continue;
        const hitFront = checkHitboxCircle(
          world,
          p,
          other,
          move,
          move.hitbox,
          p.facing,
        );
        if (!hitFront && move.backHitbox) {
          checkHitboxCircle(
            world,
            p,
            other,
            move,
            move.backHitbox,
            (p.facing * -1) as 1 | -1,
          );
        }
      }
    }

    // Dancing Blade chain cancel (Marth/Lucina Side-B!)
    if (
      move.dancingBlade &&
      p.danceStep > 0 &&
      p.stateFrame >= move.startup + move.active &&
      (pressedPower || p.bufferedAction === 'power')
    ) {
      p.bufferedAction = null;
      startMove(world, p, 'power', {
        ...input,
        left: p.facing === -1,
        right: p.facing === 1,
        up: input.up,
        down: input.down,
      });
      return;
    }

    // Jab combo early cancel
    if (
      move.id === 'normalNeutral' &&
      p.def.id === 'webkom' &&
      p.comboStep > 0 &&
      p.stateFrame >= move.startup + move.active + 2 &&
      (pressedNormal || p.bufferedAction === 'normal')
    ) {
      p.bufferedAction = null;
      startMove(world, p, 'normal', {
        ...input,
        up: false,
        down: false,
        left: false,
        right: false,
      });
      return;
    }

    if (p.stateFrame >= p.stateDuration) {
      const wasRecovery = move.isRecovery;
      p.move = null;
      p.spinAngle = 0;
      p.stateFrame = 0;
      p.state = p.grounded ? 'idle' : wasRecovery ? 'freefall' : 'air';
    }
    return;
  }

  // ---- FREEFALL (exact Smash midair Down fast-fall!) ----
  if (p.state === 'freefall') {
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveX !== 0) {
      p.vx = approach(p.vx, moveX * s.airSpeed * 0.85, s.airAccel * 0.75 * DT);
    }
    if (input.down && p.vy >= 0 && !p.fastFalling) {
      p.fastFalling = true;
      p.vy = Math.max(p.vy, s.fastFall);
      spawnSparks(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 4, 100, 'star');
    }
    if (p.grounded) {
      p.state = 'idle';
      p.stateFrame = 0;
      p.squashX = 1.26;
      p.squashY = 0.76;
    }
    return;
  }

  // ---- JUMP SQUAT ----
  if (p.state === 'jumpsquat') {
    p.stateFrame++;
    if (input.jump || input.up) p.jumpHeldForSquat = true;
    else p.jumpHeldForSquat = false;

    // Buffer Melee Wavedash if player presses Shield + side/down during jumpsquat!
    if (pressedShield && (input.down || input.left || input.right)) {
      p.bufferedAction = 'wavedash';
      p.bufferFrames = 6;
    }

    if (input.up && (pressedSmash || p.bufferedAction === 'smash')) {
      p.bufferedAction = null;
      p.jumpTapUpConsumed = true;
      startSmashCharge(world, p, 'up', 'smash', input);
      return;
    }
    if (input.up && (pressedNormal || p.bufferedAction === 'normal')) {
      p.bufferedAction = null;
      p.jumpTapUpConsumed = true;
      startMove(world, p, 'normal', input);
      return;
    }
    if (input.up && (pressedPower || p.bufferedAction === 'power')) {
      p.bufferedAction = null;
      p.jumpTapUpConsumed = true;
      startMove(world, p, 'power', input);
      return;
    }

    if (p.stateFrame >= JUMP_SQUAT_FRAMES) {
      p.grounded = false;
      p.onPlatform = false;
      p.ridingPlatformId = null;

      // Instant frame-1 Melee Wavedash when buffered during jumpsquat!
      if (p.bufferedAction === 'wavedash') {
        p.bufferedAction = null;
        const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const dirX = dx !== 0 ? dx : p.facing;
        p.airDodgeUsed = true;
        p.state = 'airdodge';
        p.stateFrame = 0;
        p.airDodgeVx = dirX * 520;
        p.airDodgeVy = 460;
        p.vx = p.airDodgeVx;
        p.vy = p.airDodgeVy;
        p.y -= 2;
        emitSound(world, 'dodge');
        return;
      }

      p.vy = p.jumpHeldForSquat ? s.jumpVel : s.shortHopVel;
      p.state = 'air';
      p.stateFrame = 0;
      p.squashX = 0.74;
      p.squashY = 1.32;
      emitSound(world, 'jump');
      spawnSparks(world, p.x, p.y, '#e8eef5', 6, 135, 'square');
    }
    return;
  }

  // ---- IDLE / RUN / AIR ----
  if (p.grounded && (pressedGrab || p.bufferedAction === 'grab')) {
    p.bufferedAction = null;
    startGrab(p, input);
    return;
  }

  // Dedicated Smash Attack button (grounded → Smash Charge; airborne → strong aerial!)
  if (pressedSmash || p.bufferedAction === 'smash') {
    p.bufferedAction = null;
    if (input.up) p.jumpTapUpConsumed = true;
    if (p.grounded) {
      startSmashCharge(world, p, resolveSmashDir(input), 'smash', input);
    } else {
      startMove(world, p, 'normal', input);
    }
    return;
  }

  if (pressedNormal || p.bufferedAction === 'normal') {
    p.bufferedAction = null;
    if (input.up) p.jumpTapUpConsumed = true;
    startMove(world, p, 'normal', input);
    return;
  }
  if (pressedPower || p.bufferedAction === 'power') {
    p.bufferedAction = null;
    if (input.up) p.jumpTapUpConsumed = true;
    if (p.hasSuper && !input.up) {
      startSuper(world, p, input);
    } else {
      startMove(world, p, 'power', input);
    }
    return;
  }

  // Ground Shield & Dodge
  if (p.grounded && input.shield && p.shieldCooldown <= 0 && p.shieldHp > 8) {
    if (pressedDown) {
      p.state = 'spotdodge';
      p.stateFrame = 0;
      p.lastMoveLabel = 'Unnvikelse';
      p.lastMoveTimer = 45;
      emitSound(world, 'dodge');
      return;
    }
    if (pressedLeft || pressedRight) {
      p.rollDir = pressedLeft ? -1 : 1;
      p.state = 'roll';
      p.stateFrame = 0;
      p.lastMoveLabel = 'Rulling';
      p.lastMoveTimer = 45;
      emitSound(world, 'dodge');
      return;
    }
    p.state = 'shield';
    p.stateFrame = 0;
    p.shieldUpFrames = 0;
    return;
  }

  // Air Dodge
  if (!p.grounded && pressedShield && !p.airDodgeUsed) {
    p.airDodgeUsed = true;
    p.state = 'airdodge';
    p.stateFrame = 0;
    p.fastFalling = false;
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      p.airDodgeVx = (dx / len) * 470;
      p.airDodgeVy = (dy / len) * 430;
    } else {
      p.airDodgeVx = p.vx * 0.25;
      p.airDodgeVy = -40;
    }
    p.lastMoveLabel = 'Unnvikelse i lufta';
    p.lastMoveTimer = 45;
    emitSound(world, 'dodge');
    spawnRing(world, p.x, p.y - FIGHTER_H * 0.5, '#ffffff', 12, 5, 12);
    return;
  }

  // Drop through pass-through platform
  if (p.grounded && p.onPlatform && input.down && !input.tilt) {
    p.dropThroughTimer = 14;
    p.grounded = false;
    p.onPlatform = false;
    p.y += 4;
    p.vy = 110;
    p.state = 'air';
    p.stateFrame = 0;
    return;
  }

  // Jump & Double Jump (with 3-frame coyote jump grace window + front-flip animation!)
  if (pressedJump || p.bufferedAction === 'jump') {
    p.bufferedAction = null;
    if (p.grounded || p.coyoteFrames > 0) {
      p.coyoteFrames = 0;
      p.state = 'jumpsquat';
      p.stateFrame = 0;
      p.jumpHeldForSquat = input.jump || input.up;
      p.squashX = 1.28;
      p.squashY = 0.76;
      return;
    }
    if (p.jumpsLeft > 0) {
      p.jumpsLeft--;
      p.vy = s.doubleJumpVel;
      p.fastFalling = false;
      p.doubleJumpFlipFrames = 18;
      const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveX !== 0) {
        p.vx = moveX * s.airSpeed;
        p.facing = moveX as 1 | -1;
      }
      p.squashX = 0.78;
      p.squashY = 1.26;
      emitSound(world, 'double_jump');
      spawnRing(world, p.x, p.y, '#ffffff', 10, 5.5, 14);
      return;
    }
  }

  // Horizontal Movement & Ground Crouch / Exact Smash Midair Fast-Fall!
  const speedMult = p.overclockFrames > 0 ? 1.18 : 1;
  const moveX =
    input.tilt && p.grounded ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (p.grounded) {
    if (input.down && !p.onPlatform && !input.tilt) {
      // Crouch / duck low on solid ground!
      p.vx = approach(p.vx, 0, s.traction * 1.4 * DT);
      p.state = 'crouch';
      p.tilt = 0;
      if (moveX !== 0) p.facing = moveX as 1 | -1;
    } else if (moveX !== 0) {
      // Skid dust when reversing full-speed run!
      if (Math.sign(p.vx) === -moveX && Math.abs(p.vx) > 220) {
        spawnSparks(world, p.x, p.y, '#e8eef5', 4, 110, 'square');
      }
      p.facing = moveX as 1 | -1;
      p.vx = approach(
        p.vx,
        moveX * s.runSpeed * speedMult,
        s.traction * 1.65 * DT,
      );
      p.state = 'run';
      p.tilt = moveX * 0.14;
      if (world.frame % 8 === 0) {
        spawnSparks(world, p.x - moveX * 16, p.y, '#d9e3ee', 2, 75, 'square');
      }
    } else {
      p.vx = approach(p.vx, 0, s.traction * DT);
      p.state = 'idle';
      p.tilt = 0;
    }
  } else {
    p.state = 'air';
    if (moveX !== 0) {
      p.vx = approach(p.vx, moveX * s.airSpeed * speedMult, s.airAccel * DT);
    } else {
      p.vx = approach(p.vx, 0, 260 * DT);
    }
    // Exact Smash fast-fall: holding or tapping Down at/after apex snaps cleanly to fastFall speed!
    if (input.down && p.vy >= 0 && !p.fastFalling) {
      p.fastFalling = true;
      p.vy = Math.max(p.vy, s.fastFall);
      spawnSparks(world, p.x, p.y - FIGHTER_H * 0.5, '#ffcf3a', 5, 110, 'star');
    }
    p.tilt = clamp(p.vx / 1200, -0.18, 0.18);
  }
};

const stopsAtEdge = (p: PlayerRuntime) =>
  p.state === 'roll' ||
  p.state === 'shield' ||
  p.state === 'grab' ||
  (p.state === 'attack' &&
    Boolean(p.move && (!p.move.velocity || p.move.isSmash)));

const swim = (
  world: SmashWorld,
  p: PlayerRuntime,
  stage: StageDef,
  waterY: number,
  prevY: number,
) => {
  if (prevY <= waterY) {
    emitSound(world, 'splash');
    spawnSparks(world, p.x, waterY, '#a9c4dc', 14, 260, 'square');
  }
  p.swimFrames++;
  const current = p.x > stage.mainRight ? BOW_CURRENT : WAKE_CURRENT;
  p.x -= current * (1 - landLevel(world.frame)) * DT;
  p.vx *= 0.95;
  // Float at the surface unless jumping out
  if (p.vy > -250) p.vy += ((waterY + 8 - p.y) * 6 - p.vy) * 0.2;
  p.fastFalling = true;
  p.airDodgeUsed = false;
  p.jumpsLeft = Math.max(p.jumpsLeft, 1);
  if (
    p.state === 'freefall' ||
    (p.state === 'attack' && p.move?.isSlam && p.stateFrame > 10)
  ) {
    p.state = 'air';
    p.stateFrame = 0;
    p.move = null;
    p.spinAngle = 0;
  }
};

const integratePhysics = (
  world: SmashWorld,
  p: PlayerRuntime,
  input: InputFrame,
) => {
  if (p.state === 'respawn' || p.state === 'grabbed' || p.state === 'ledge') {
    return;
  }

  const stage = STAGES[world.mapId];
  const platforms = getStagePlatforms(stage, world.frame, world.bridgeTimer);
  const ledges = getStageLedges(stage, platforms);

  // Carry grounded fighter smoothly with any moving platform or train car!
  if (p.grounded && p.ridingPlatformId) {
    const riding = platforms.find((pl) => pl.id === p.ridingPlatformId);
    if (riding) {
      p.x += (riding.vx ?? 0) * DT;
      p.y += (riding.vy ?? 0) * DT;
    }
  }

  const s = p.def.stats;
  const prevY = p.y;

  if (!p.grounded && !(p.state === 'airdodge' && p.stateFrame <= 10)) {
    const gravScale = p.state === 'hitstun' ? 0.82 : 1;
    p.vy += s.gravity * gravScale * DT;
    const cap = p.fastFalling ? s.fastFall : s.maxFall;
    if (p.state !== 'hitstun' && !(p.state === 'attack' && p.move?.isSlam)) {
      if (p.vy > cap) p.vy = cap;
    }
  }

  // Light hitstun air drag so high-% launches carry cleanly into blast zones!
  if (p.state === 'hitstun') {
    p.vx = p.grounded ? approach(p.vx, 0, s.traction * 0.5 * DT) : p.vx * 0.992;
  }

  p.x += p.vx * DT;
  p.y += p.vy * DT;

  if (p.grounded && stopsAtEdge(p)) {
    const under = platforms.find((pl) => pl.id === p.ridingPlatformId);
    const continues = platforms.some(
      (pl) => Math.abs(pl.y - p.y) < 3 && p.x >= pl.x && p.x <= pl.x + pl.w,
    );
    if (under && !continues) p.x = clamp(p.x, under.x, under.x + under.w);
  }

  // Stage Collision (supports static, moving elevators/shuttles, and multi-car trains!)
  let landed = false;
  let landedPlatform = false;
  let landedId: string | null = null;

  for (const plat of platforms) {
    const withinX =
      p.x + FIGHTER_W * 0.35 > plat.x &&
      p.x - FIGHTER_W * 0.35 < plat.x + plat.w;
    if (!withinX) continue;

    // Allow wavelanding onto pass-through platforms when air-dodging diagonally down!
    const allowPassThrough =
      !plat.solid &&
      (p.dropThroughTimer > 0 ||
        (input.down && !p.grounded && p.state !== 'airdodge'));
    if (allowPassThrough) {
      continue;
    }

    const snapTol = Math.abs(plat.vy ?? 0) * DT + 12;
    if (p.vy >= 0 && prevY <= plat.y + snapTol && p.y >= plat.y - 2) {
      if (p.state === 'hitstun' && p.vy > 360) {
        p.y = plat.y;
        p.vy = -p.vy * 0.48;
        p.vx *= 0.84;
        spawnSparks(world, p.x, plat.y, '#e8eef5', 10, 220, 'square');
        emitSound(world, 'hit_light');
        break;
      }

      p.y = plat.y;
      p.vy = 0;
      landed = true;
      landedPlatform = !plat.solid;
      landedId = plat.id;
      break;
    }

    if (plat.solid && plat.h > THIN_PLATFORM) {
      if (
        p.vy < 0 &&
        prevY - FIGHTER_H >= plat.y + plat.h - 10 &&
        p.y - FIGHTER_H < plat.y + plat.h
      ) {
        p.y = plat.y + plat.h + FIGHTER_H;
        p.vy = Math.abs(p.vy) * 0.35;
      }
    }
  }

  // Solid side walls for all solid stage blocks / train cars
  for (const plat of platforms) {
    if (!plat.solid || plat.h <= THIN_PLATFORM) continue;
    if (p.y > plat.y + 12 && p.y - FIGHTER_H < plat.y + plat.h) {
      const midX = plat.x + plat.w / 2;
      if (
        p.x + FIGHTER_W * 0.4 > plat.x &&
        p.x < midX &&
        p.vx > (plat.vx ?? 0)
      ) {
        p.x = plat.x - FIGHTER_W * 0.4;
        p.vx = p.state === 'hitstun' ? -p.vx * 0.55 : 0;
      } else if (
        p.x - FIGHTER_W * 0.4 < plat.x + plat.w &&
        p.x > midX &&
        p.vx < (plat.vx ?? 0)
      ) {
        p.x = plat.x + plat.w + FIGHTER_W * 0.4;
        p.vx = p.state === 'hitstun' ? -p.vx * 0.55 : 0;
      }
    }
  }

  if (!landed && stage.waterY) {
    p.x -= STORM_WIND * stormLevel(world.frame) * DT;
  }
  if (!landed && stage.tracksY) p.y = Math.min(p.y, stage.tracksY);
  if (!landed && stage.waterY && p.y > stage.waterY) {
    swim(world, p, stage, stage.waterY, prevY);
  }

  if (landed) {
    if (!p.grounded) {
      p.squashX = 1.24;
      p.squashY = 0.78;
      p.doubleJumpFlipFrames = 0;
      spawnSparks(world, p.x, p.y, '#e8eef5', 5, 100, 'square');
    }
    p.grounded = true;
    p.onPlatform = landedPlatform;
    p.ridingPlatformId = landedId;
    p.coyoteFrames = 0;
    p.ledgeGrabs = 0;
    p.swimFrames = 0;
    p.trackHits = 0;
    p.jumpsLeft = p.def.stats.extraJumps ?? 1;
    p.airDodgeUsed = false;
    p.fastFalling = false;
  } else {
    if (p.grounded && p.vy >= 0 && p.state !== 'jumpsquat') {
      p.coyoteFrames = 4;
    }
    p.grounded = false;
    p.onPlatform = false;
    p.ridingPlatformId = null;
  }

  // Ledge Grab Check
  const canGrabLedge =
    !p.grounded &&
    p.ledgeCooldown === 0 &&
    !input.down &&
    p.vy >= -80 &&
    (p.state === 'air' ||
      p.state === 'freefall' ||
      (p.state === 'attack' && p.move?.isRecovery && p.stateFrame > 10));

  if (canGrabLedge) {
    for (const ledge of ledges) {
      const dx = p.x - ledge.x;
      const dy = p.y - FIGHTER_H * 0.45 - ledge.y;
      const onOuterSide =
        ledge.side === -1 ? dx <= 16 && dx >= -48 : dx >= -16 && dx <= 48;
      if (onOuterSide && Math.abs(dy) <= 44) {
        p.state = 'ledge';
        p.stateFrame = 0;
        p.ledgeSide = ledge.side;
        p.move = null;
        p.spinAngle = 0;
        p.doubleJumpFlipFrames = 0;
        p.jumpsLeft = p.def.stats.extraJumps ?? 1;
        p.airDodgeUsed = false;
        p.fastFalling = false;
        p.invulnFrames = p.ledgeGrabs === 0 ? 42 : 0;
        p.ledgeGrabs++;
        p.swimFrames = 0;
        p.trackHits = 0;
        p.vx = 0;
        p.vy = 0;
        spawnRing(world, ledge.x, ledge.y, '#ffcf3a', 8, 3.8, 12);
        emitSound(world, 'grab');
        break;
      }
    }
  }
};

const respawnX = (world: SmashWorld, slot: number) => {
  const offset = ((slot % 4) - 1.5) * 64;
  if (world.bridgeTimer > 0) return (slot % 2 ? 1050 : 230) + offset;
  return RESPAWN_POINT.x + offset;
};

const finishIfDecided = (world: SmashWorld) => {
  const alive = world.players.filter((pl) => pl.stocks > 0);
  if (alive.length > 1) return false;
  const victor = alive[0];
  if (victor) victor.kos += 1;
  world.phase = 'finished';
  world.winner = victor ? victor.slot : null;
  world.lastAnnouncement = 'FERDIG!';
  world.announcementTimer = 180;
  world.slowMoFrames = 26;
  emitSound(world, 'win');
  return true;
};

export const eliminatePlayer = (world: SmashWorld, uid: number) => {
  const p = world.players.find((pl) => pl.uid === uid);
  if (!p || p.stocks <= 0) return;
  if (p.grabTarget !== null) releaseGrab(world, p);
  if (p.grabbedBy !== null) releaseGrab(world, world.players[p.grabbedBy]);
  p.stocks = 0;
  p.x = -9999;
  p.y = -9999;
  if (world.phase !== 'finished') finishIfDecided(world);
};

const bounceOffTracks = (world: SmashWorld, p: PlayerRuntime) => {
  const damage = p.invulnFrames > 0 ? 0 : Math.min(40, 8 + p.trackHits * 6);
  if (damage > 0) p.trackHits++;
  hazardHit(world, p, damage);
  p.vy = -Math.min(1500, 720 + p.damage * 3.5);
  p.vx = -Math.min(1100, 260 + p.damage * 3);
};

const CANNON_RADIUS = 80;

const updateCannons = (world: SmashWorld) => {
  const stage = STAGES[world.mapId];
  if (stage.id !== 'ship') return;
  for (const shot of getCannonShots(world.frame)) {
    if (shot.age !== SHOT_FLIGHT) continue;
    const y = shot.x < 390 ? 492 : stage.mainFloorY;
    emitSound(world, 'smash_hit');
    world.camera.shake = Math.max(world.camera.shake, 10);
    spawnSparks(world, shot.x, y, '#ff7a1a', 20, 420, 'square');
    spawnRing(world, shot.x, y - 10, '#ffcf3a', 18, 9, 16);
    for (const p of world.players) {
      if (p.stocks <= 0 || p.invulnFrames > 0 || p.state === 'respawn')
        continue;
      const dx = p.x - shot.x;
      if (Math.hypot(dx, p.y - FIGHTER_H * 0.5 - y) > CANNON_RADIUS) continue;
      if (p.state === 'shield') {
        p.shieldHp = Math.max(1, p.shieldHp - 25);
        continue;
      }
      if (p.grabbedBy !== null) releaseGrab(world, world.players[p.grabbedBy]);
      hazardHit(world, p, 13);
      p.vy = -(420 + p.damage * 4);
      p.vx = (dx < 0 ? -1 : 1) * (180 + p.damage * 3);
    }
  }
};

const hazardHit = (world: SmashWorld, p: PlayerRuntime, damage: number) => {
  if (p.grabTarget !== null) releaseGrab(world, p);
  if (damage > 0) {
    p.damage = Math.min(999, p.damage + damage);
    p.flashFrames = 7;
    p.flashColor = '#ffffff';
    p.hitShakeFrames = 16;
  }
  p.grounded = false;
  p.onPlatform = false;
  p.ledgeSide = null;
  p.state = 'hitstun';
  p.stateFrame = 0;
  p.hitstunFrames = Math.min(46, 18 + Math.round(p.damage / 6));
  p.stateDuration = p.hitstunFrames;
  p.move = null;
  p.fastFalling = false;
  p.jumpsLeft = p.def.stats.extraJumps ?? 1;
  p.airDodgeUsed = false;
  p.squashX = 1.38;
  p.squashY = 0.68;
  world.hitstopFrames = Math.max(world.hitstopFrames, 4);
  world.camera.shake = Math.max(world.camera.shake, 9);
  emitSound(world, 'hit_heavy');
  spawnSparks(world, p.x, p.y, '#ffcf3a', 16, 420, 'spark');
};

const applyStageHazards = (world: SmashWorld, p: PlayerRuntime) => {
  if (p.stocks <= 0 || p.state === 'respawn' || p.state === 'grabbed') return;
  const stage = STAGES[world.mapId];
  if (stage.tracksY && p.y >= stage.tracksY) bounceOffTracks(world, p);
  if (!stage.waterY || p.y <= stage.waterY || p.grounded) return;

  const bow = stage.mainRight;
  const sailing = landLevel(world.frame) < 0.95;
  const text =
    sailing && p.x > bow - 30 && p.x < bow + 38
      ? 'OVERKJØRT!'
      : p.swimFrames >= SWIM_LIMIT
        ? 'DRUKNET!'
        : null;
  if (text) {
    addCallout(world, p.x, stage.waterY - 50, text, '#ff5247', 1.35);
    loseStock(world, p);
  } else if (p.swimFrames === Math.round(SWIM_LIMIT * 0.55)) {
    addCallout(world, p.x, stage.waterY - 60, 'DRUKNER!', '#ffcf3a', 1.1);
  }
};

const damageBridge = (world: SmashWorld, p: PlayerRuntime, damage: number) => {
  const bridge = STAGES[world.mapId].platforms.find((pl) => pl.id === 'bridge');
  if (!bridge || world.bridgeTimer > 0) return;
  const onBridge =
    p.x > bridge.x &&
    p.x < bridge.x + bridge.w &&
    Math.abs(p.y - bridge.y) < 90;
  if (!onBridge) return;
  world.bridgeHp -= damage;
  if (world.bridgeHp <= 0) {
    world.bridgeTimer = BRIDGE_CRACK_FRAMES + BRIDGE_DOWN_FRAMES;
  }
};

const updateBridge = (world: SmashWorld) => {
  if (world.bridgeTimer <= 0) return;
  world.bridgeTimer--;
  if (world.bridgeTimer > BRIDGE_DOWN_FRAMES) {
    world.camera.shake = Math.max(world.camera.shake, 4);
  } else if (world.bridgeTimer === BRIDGE_DOWN_FRAMES) {
    world.camera.shake = 14;
    emitSound(world, 'shield_break');
  } else if (world.bridgeTimer === 0) {
    world.bridgeHp = BRIDGE_HP;
  }
};

const checkBlastZones = (world: SmashWorld, p: PlayerRuntime) => {
  if (p.state === 'respawn' || p.stocks <= 0) return;

  const { blast } = STAGES[world.mapId];
  const outLeft = p.x < blast.left;
  const outRight = p.x > blast.right;
  const outTop = p.y < blast.top && p.state === 'hitstun';
  const outBottom = p.y > blast.bottom;

  if (outLeft || outRight || outTop || outBottom) loseStock(world, p);
};

const loseStock = (world: SmashWorld, p: PlayerRuntime) => {
  if (p.grabTarget !== null) releaseGrab(world, p);
  if (p.grabbedBy !== null) releaseGrab(world, world.players[p.grabbedBy]);

  const beamX = clamp(p.x, 40, WORLD_W - 40);
  const beamY = clamp(p.y, 40, WORLD_H - 40);
  const angle = Math.atan2(MAIN_FLOOR_Y - 100 - beamY, STAGE_CENTER_X - beamX);
  world.koBeams.push({
    x: beamX,
    y: beamY,
    angle,
    color: p.def.color,
    life: 32,
    maxLife: 32,
  });
  spawnSparks(world, beamX, beamY, p.def.color, 30, 560, 'star');
  spawnSparks(world, beamX, beamY, '#ffcf3a', 20, 440, 'spark');
  world.hitstopFrames = 9;
  world.camera.shake = 24;
  emitSound(world, 'ko');

  p.stocks = Math.max(0, p.stocks - 1);

  if (p.stocks <= 0) {
    p.x = -9999;
    p.y = -9999;
    if (!finishIfDecided(world)) {
      world.lastAnnouncement = 'UTE!';
      world.announcementTimer = 50;
    }
    return;
  }

  // Credit nearest alive opponent in 2P, or keep going in FFA
  const otherAlive = world.players.filter(
    (pl) => pl.slot !== p.slot && pl.stocks > 0,
  );
  if (otherAlive.length === 1) {
    otherAlive[0].kos += 1;
  }

  p.damage = 0;
  p.ledgeGrabs = 0;
  p.swimFrames = 0;
  p.trackHits = 0;
  p.hasSuper = false;
  p.burnFrames = 0;
  p.burnTickTimer = 0;
  p.stunFrames = 0;
  p.stunImmuneFrames = 0;
  p.blindFrames = 0;
  p.overclockFrames = 0;
  p.ammo = p.maxAmmo;
  p.ammoReloadTimer = 0;
  p.shieldHp = p.shieldMax;
  p.state = 'respawn';
  p.stateFrame = 0;
  p.respawnFrames = 90;
  p.x = respawnX(world, p.slot);
  p.y = RESPAWN_POINT.y;
  p.vx = 0;
  p.vy = 0;
  p.spinAngle = 0;
  p.grounded = false;
  p.onPlatform = false;
  p.jumpsLeft = p.def.stats.extraJumps ?? 1;
  p.airDodgeUsed = false;
  p.move = null;
  p.hitstunFrames = 0;
  p.invulnFrames = 110;
  world.lastAnnouncement = 'KO!';
  world.announcementTimer = 52;
};

const updateProjectiles = (world: SmashWorld) => {
  const stage = STAGES[world.mapId];
  const remaining: Projectile[] = [];
  for (const proj of world.projectiles) {
    proj.life--;
    proj.vy += proj.gravity * DT;
    proj.x += proj.vx * DT;
    proj.y += proj.vy * DT;
    proj.rotation += (proj.vx >= 0 ? 1 : -1) * 0.28;

    if (
      proj.life <= 0 ||
      proj.x < stage.blast.left ||
      proj.x > stage.blast.right ||
      proj.y > stage.blast.bottom
    ) {
      continue;
    }

    const mainPlat = stage.platforms[0];
    if (
      proj.kind === 'pizza' &&
      proj.vy > 0 &&
      proj.x > mainPlat.x &&
      proj.x < mainPlat.x + mainPlat.w &&
      proj.y + proj.radius >= mainPlat.y &&
      proj.y < mainPlat.y + 24
    ) {
      proj.y = mainPlat.y - proj.radius;
      proj.vy = -Math.abs(proj.vy) * 0.55;
      proj.vx *= 0.85;
      spawnSparks(world, proj.x, mainPlat.y, '#ffcf3a', 5, 130, 'circle');
    }

    const owner = world.players[proj.owner];
    let hitAnyone = false;
    if (
      world.orb &&
      Math.hypot(world.orb.x - proj.x, world.orb.y - proj.y) <
        proj.radius + ORB_RADIUS
    ) {
      hitOrb(world, owner, proj.damage);
      continue;
    }
    for (const target of world.players) {
      if (
        target.slot === proj.owner ||
        target.stocks <= 0 ||
        target.x < -4000 ||
        target.invulnFrames > 0 ||
        target.state === 'respawn'
      ) {
        continue;
      }
      const targetCenterY =
        target.y -
        (target.state === 'crouch' ? FIGHTER_H * 0.28 : FIGHTER_H * 0.5);
      const targetRad =
        target.state === 'crouch' ? FIGHTER_W * 0.42 : FIGHTER_W * 0.52;
      const dist = Math.hypot(target.x - proj.x, targetCenterY - proj.y);
      if (dist <= proj.radius + targetRad) {
        const hitFacing: 1 | -1 = proj.vx >= 0 ? 1 : -1;
        applyHit(
          world,
          owner,
          target,
          {
            damage: proj.damage,
            baseKb: proj.baseKb,
            kbGrowth: proj.kbGrowth,
            angleDeg: proj.angleDeg,
            shieldDamage: proj.shieldDamage,
            hitstop: proj.hitstop,
            burnFrames: proj.burnFrames,
            blindFrames: proj.blindFrames,
            color: proj.color,
            facing: hitFacing,
          },
          proj.x,
          proj.y,
          target.prevInput,
        );
        spawnSparks(world, proj.x, proj.y, proj.color, 9, 240, 'square');
        hitAnyone = true;
        break;
      }
    }

    if (!hitAnyone) remaining.push(proj);
  }
  world.projectiles = remaining;
};

const updateEffects = (world: SmashWorld) => {
  world.particles = world.particles.filter((pt) => {
    pt.life--;
    pt.vy += pt.gravity * DT;
    pt.x += pt.vx * DT;
    pt.y += pt.vy * DT;
    if (pt.grow) pt.size = Math.max(1, pt.size + pt.grow);
    return pt.life > 0;
  });

  world.callouts = world.callouts.filter((c) => {
    c.life--;
    c.y -= 0.75;
    return c.life > 0;
  });

  world.koBeams = world.koBeams.filter((b) => {
    b.life--;
    return b.life > 0;
  });

  world.killSparks = world.killSparks.filter((k) => {
    k.life--;
    return k.life > 0;
  });
};

const updateCamera = (world: SmashWorld) => {
  const stage = STAGES[world.mapId];
  const active = world.players.filter((p) => p.stocks > 0 && p.x > -4000);
  if (active.length === 0) return;

  const caster = active.find(isCastingSuper);
  const striking = active.some(
    (p) =>
      p.state === 'attack' &&
      p.move?.id === 'super' &&
      p.stateFrame < p.move.startup + 12,
  );

  let minX = active[0].x;
  let maxX = active[0].x;
  let minY = active[0].y - FIGHTER_H * 0.5;
  let maxY = active[0].y - FIGHTER_H * 0.5;
  for (const p of active) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y - FIGHTER_H * 0.5);
    maxY = Math.max(maxY, p.y - FIGHTER_H * 0.5);
  }

  let targetX = clamp(
    (minX + maxX) / 2,
    STAGE_CENTER_X - 190,
    STAGE_CENTER_X + 190,
  );
  let targetY = clamp(
    (minY + maxY) / 2 - 20,
    stage.mainFloorY - 230,
    stage.mainFloorY - 40,
  );
  const spreadX = Math.max(maxX - targetX, targetX - minX) * 2 + 340;
  const spreadY = Math.max(maxY - targetY, targetY - minY) * 2 + 240;
  const zoomX = WORLD_W / spreadX;
  const zoomY = WORLD_H / spreadY;
  // Dramatic zoom punch during kill spark (large maps zoom out smoothly to stage.minZoom)
  const killZoomBoost = world.killSparks.length > 0 ? 0.14 : 0;
  let targetZoom = clamp(
    Math.min(zoomX, zoomY) + killZoomBoost,
    stage.minZoom,
    1.16,
  );
  if (caster) {
    targetX = caster.x;
    targetY = caster.y - 60;
    targetZoom = 1.75;
  }
  const pace = caster || striking ? 0.2 : 0;

  world.camera.x += (targetX - world.camera.x) * Math.max(0.11, pace);
  world.camera.y += (targetY - world.camera.y) * Math.max(0.11, pace);
  world.camera.zoom += (targetZoom - world.camera.zoom) * Math.max(0.09, pace);

  if (world.camera.shake > 0.2) {
    world.camera.shakeX = (Math.random() - 0.5) * 2 * world.camera.shake;
    world.camera.shakeY = (Math.random() - 0.5) * 2 * world.camera.shake;
    world.camera.shake *= 0.82;
  } else {
    world.camera.shake = 0;
    world.camera.shakeX = 0;
    world.camera.shakeY = 0;
  }
};

const BUFFERABLE = ['smash', 'normal', 'power', 'grab', 'jump'] as const;

// prevInput is frozen while the world is paused, so taps must be buffered here or they vanish
const bufferPausedInputs = (world: SmashWorld, inputs: InputFrame[]) => {
  world.players.forEach((p, i) => {
    const input = inputs[i];
    if (!input) return;
    const action = BUFFERABLE.find((key) =>
      justPressed(input, p.prevInput, key),
    );
    if (!action) return;
    p.bufferedAction = action;
    p.bufferFrames = 6;
  });
};

const deadReckon = (p: PlayerRuntime) => {
  p.x += p.vx * DT;
  p.y += p.vy * DT;
  p.stateFrame++;
  p.animTime += DT * (p.state === 'run' ? 14 : 5);
  if (p.doubleJumpFlipFrames > 0) p.doubleJumpFlipFrames--;
  if (p.invulnFrames > 0) p.invulnFrames--;
  if (p.flashFrames > 0) p.flashFrames--;
};

const PREDICTED_STATES = new Set<FighterState>([
  'idle',
  'crouch',
  'run',
  'jumpsquat',
  'air',
  'freefall',
  'smashcharge',
  'powercharge',
  'attack',
  'counter',
  'shield',
  'spotdodge',
  'roll',
  'airdodge',
  'wavedash',
  'grab',
]);

export const isPredictedState = (state: FighterState) =>
  PREDICTED_STATES.has(state);

// Guest prediction: only the local fighter is simulated, and hits and KOs are left to the host
export const stepPredicted = (
  world: SmashWorld,
  uid: number,
  input: InputFrame,
) => {
  world.events = [];
  world.frame++;
  if (
    world.phase === 'playing' &&
    world.hitstopFrames <= 0 &&
    !stepSuperCast(world)
  ) {
    for (const p of world.players) {
      if (p.stocks <= 0 || p.x < -4000) continue;
      if (p.uid === uid && isPredictedState(p.state)) {
        updatePlayerState(world, p, [], input);
        integratePhysics(world, p, input);
        p.prevInput = { ...input };
      } else {
        deadReckon(p);
        if (p.uid === uid) p.prevInput = { ...input };
      }
    }
    world.projectiles = world.projectiles.map((pr) => ({
      ...pr,
      x: pr.x + pr.vx * DT,
      y: pr.y + pr.vy * DT,
    }));
  }
  if (world.hitstopFrames > 0) world.hitstopFrames--;
  updateEffects(world);
  updateCamera(world);
};

export const stepWorld = (world: SmashWorld, inputs: InputFrame[]) => {
  world.events = [];
  world.frame++;

  if (world.announcementTimer > 0) {
    world.announcementTimer--;
    if (world.announcementTimer === 0 && world.phase !== 'finished') {
      world.lastAnnouncement = '';
    }
  }

  if (world.phase === 'countdown') {
    world.countdownFrames--;
    if (world.countdownFrames === 104) {
      world.lastAnnouncement = '3';
      world.announcementTimer = 34;
      emitSound(world, 'tick');
    } else if (world.countdownFrames === 70) {
      world.lastAnnouncement = '2';
      world.announcementTimer = 34;
      emitSound(world, 'tick');
    } else if (world.countdownFrames === 35) {
      world.lastAnnouncement = '1';
      world.announcementTimer = 34;
      emitSound(world, 'tick');
    } else if (world.countdownFrames <= 0) {
      world.phase = 'playing';
      world.lastAnnouncement = 'KJØR!';
      world.announcementTimer = 42;
      emitSound(world, 'go');
    }
    updateEffects(world);
    updateCamera(world);
    return;
  }

  if (world.phase === 'playing') updateCannons(world);

  if (world.hitstopFrames > 0) {
    world.hitstopFrames--;
    bufferPausedInputs(world, inputs);
    world.killSparks = world.killSparks.filter((k) => {
      k.life--;
      return k.life > 0;
    });
    updateCamera(world);
    return;
  }

  if (world.phase === 'playing' && stepSuperCast(world)) {
    bufferPausedInputs(world, inputs);
    updateEffects(world);
    updateCamera(world);
    return;
  }

  if (world.slowMoFrames > 0) {
    world.slowMoFrames--;
    if (world.slowMoFrames % 2 === 1) {
      bufferPausedInputs(world, inputs);
      updateCamera(world);
      return;
    }
  }

  if (world.phase === 'finished') {
    updateEffects(world);
    updateCamera(world);
    return;
  }

  for (let i = 0; i < world.players.length; i++) {
    const p = world.players[i];
    if (p.stocks <= 0 || p.x < -4000) continue;
    const others = world.players.filter(
      (o) => o.slot !== p.slot && o.stocks > 0 && o.x > -4000,
    );
    updatePlayerState(world, p, others, inputs[i] ?? EMPTY_INPUT);
  }

  updateBridge(world);
  updateOrb(world);

  // Pairwise soft body separation
  for (let i = 0; i < world.players.length; i++) {
    const a = world.players[i];
    if (
      a.stocks <= 0 ||
      a.state === 'grabbed' ||
      a.state === 'respawn' ||
      a.state === 'roll'
    ) {
      continue;
    }
    for (let j = i + 1; j < world.players.length; j++) {
      const b = world.players[j];
      if (
        b.stocks <= 0 ||
        b.state === 'grabbed' ||
        b.state === 'respawn' ||
        b.state === 'roll'
      ) {
        continue;
      }
      if (Math.abs(a.y - b.y) < FIGHTER_H * 0.75) {
        const dx = b.x - a.x;
        const minSep = FIGHTER_W * 0.72;
        if (Math.abs(dx) < minSep) {
          const sign = dx >= 0 ? 1 : -1;
          const push = ((minSep - Math.abs(dx)) / 2) * sign;
          a.x -= push * 0.4;
          b.x += push * 0.4;
        }
      }
    }
  }

  for (let i = 0; i < world.players.length; i++) {
    const p = world.players[i];
    if (p.stocks <= 0 || p.x < -4000) continue;
    integratePhysics(world, p, inputs[i] ?? EMPTY_INPUT);
  }

  updateProjectiles(world);

  for (const p of world.players) {
    checkBlastZones(world, p);
    if (world.phase === 'playing') applyStageHazards(world, p);
    if (world.phase !== 'playing') break;
  }

  for (let i = 0; i < world.players.length; i++) {
    world.players[i].prevInput = { ...(inputs[i] ?? EMPTY_INPUT) };
  }

  updateEffects(world);
  updateCamera(world);
};

export const getHudSnapshot = (
  world: SmashWorld,
  maxStocks = world.maxStocks,
): HudSnapshot => ({
  phase: world.phase,
  winner: world.winner,
  announcement: world.lastAnnouncement,
  players: world.players.map((p) => ({
    slot: p.slot,
    uid: p.uid,
    playerName: p.playerName,
    slotColor: p.slotColor,
    altPaletteIndex: p.altPaletteIndex,
    id: p.def.id,
    name: p.def.name,
    orgLabel: p.def.orgLabel,
    color: p.def.color,
    damage: Math.round(p.damage),
    stocks: p.stocks,
    maxStocks,
    shieldRatio: p.shieldHp / p.shieldMax,
    smashChargeRatio:
      p.state === 'smashcharge' ? p.smashChargeFrames / MAX_SMASH_CHARGE : 0,
    state: p.state,
    hitShake: p.hitShakeFrames > 0,
    hasSuper: p.hasSuper,
    lastMoveLabel: p.lastMoveTimer > 0 ? p.lastMoveLabel : '',
    kos: p.kos,
    parries: p.parries,
    grabsLanded: p.grabsLanded,
    isCpu: p.isCpu,
  })),
});
