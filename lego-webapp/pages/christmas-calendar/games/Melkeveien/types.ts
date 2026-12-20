export type UpgradeId = 'milk' | 'rocket' | 'magnet' | 'shield' | 'jump';

export type Upgrades = Record<UpgradeId, number>;

export type SaveData = {
  abakuler: number;
  bestHeight: number;
  bossesBeaten: number;
  won: boolean;
  tutorialDone: boolean;
  upgrades: Upgrades;
};

export type PlatformKind = 'solid' | 'moving' | 'fragile' | 'trampoline';

export type Platform = {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  vx: number;
  broken: boolean;
  bounceAnim: number;
  spawnAnim?: number;
};

export type PickupKind = 'bead' | 'rocket' | 'cape' | 'shield' | 'magnet';

export type Pickup = {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  bob: number;
  collected: boolean;
};

export type EnemyKind = 'thilde' | 'flyer' | 'ufo' | 'iceguard' | 'thrower';

export type Enemy = {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  baseY: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  hitFlash: number;
  phase: number;
  attackTimer: number;
  canShoot: boolean;
};

export type MilkShot = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  mega: boolean;
};

export type BossKind =
  | 'tihlde'
  | 'online'
  | 'emil'
  | 'mannhullet'
  | 'nabla'
  | 'delta'
  | 'omega';

export type HazardKind =
  | 'bomb'
  | 'grinder'
  | 'lightning_warn'
  | 'lightning'
  | 'mine'
  | 'boomerang'
  | 'shard'
  | 'spark'
  | 'snowball';

export type BossHazard = {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  gravity?: number;
  spin?: number;
  timer?: number;
  destructible?: boolean;
  bounces?: number;
};

export type BossState = 'perched' | 'leading' | 'fighting';

export type Boss = {
  kind: BossKind;
  name: string;
  state: BossState;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  hitFlash: number;
  phase: number;
  enterProgress: number; // 0..1 transition into arena hover
  enraged: boolean;
  supplyTimer: number;
  swoopTimer: number;
  level: number;
  tier: 1 | 2 | 3;
  attackCycle: number;
  perchX: number;
  perchY: number;
  leadStartX: number;
  leadStartY: number;
  leadProgress: number;
  arenaFloorY: number;
  arenaTopY: number;
  reward: number;
};

export type TapRipple = {
  x: number;
  y: number;
  life: number;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
};

export type FloatText = {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
};

export type Player = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: -1 | 1;
  rocketTimer: number;
  capeTimer: number;
  magnetTimer: number;
  shieldCharges: number;
  invulnTimer: number;
  milkTank: number; // 0..100
  milkWaveTimer: number;
  shootCooldown: number;
  flipSpin: number;
  dizzySpin: number;
  knockedByHit: boolean;
  shootAnim: number;
};

export type GamePhase = 'menu' | 'playing' | 'dying' | 'gameover';

export type InputState = {
  left: boolean;
  right: boolean;
  shoot: boolean;
  autoShoot: boolean;
  aimX: number | null;
  pointerSteerX: number | null;
  tiltX: number; // -1..1
};

export type GameEvent =
  | 'jump'
  | 'crack'
  | 'trampoline'
  | 'milk'
  | 'enemy_pop'
  | 'bead'
  | 'rocket'
  | 'cape'
  | 'shield'
  | 'magnet'
  | 'milk_wave'
  | 'boss_warn'
  | 'boss_hit'
  | 'boss_defeat'
  | 'boom'
  | 'fall'
  | 'hurt'
  | 'gameover'
  | 'win';

export type GameWorld = {
  seed: number;
  worldRng: number;
  combatRng: number;
  phase: GamePhase;
  dyingTimer: number;
  width: number;
  height: number;
  cameraY: number;
  maxHeight: number; // in meters (0..infinite)
  startY: number;
  nextPlatformY: number;
  nextBossHeight: number;
  bossIndex: number;
  lastBossKind: BossKind | null;
  runAbakuler: number;
  runBosses: number;
  runBossesTotal: number;
  runBossKinds: BossKind[];
  runDuration: number;
  runJumps: number;
  runShots: number;
  runMilestones: number[];
  runPlatformProofs: { x: number; dy: number }[];
  combo: number;
  comboTimer: number;
  wonThisRun: boolean;
  justWonBanner: number;
  bossBannerTimer: number;
  bossBannerText: string;
  bossSkyBlend: number;
  tutorialStep: number; // 0: steer, 1: shoot, 2: milk bottle tip, 3: done
  tutorialTimer: number;
  tutorialSteerTime: number;
  shakeTimer: number;
  time: number;
  nextId: number;
  upgrades: Upgrades;
  player: Player;
  platforms: Platform[];
  pickups: Pickup[];
  enemies: Enemy[];
  shots: MilkShot[];
  boss: Boss | null;
  hazards: BossHazard[];
  particles: Particle[];
  floats: FloatText[];
  ripples: TapRipple[];
  events: GameEvent[];
};
