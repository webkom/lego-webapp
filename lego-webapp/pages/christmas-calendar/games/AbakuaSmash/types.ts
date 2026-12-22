import type { MapId } from './stage';

export type FighterId =
  | 'webkom'
  | 'bedkom'
  | 'readme'
  | 'backup'
  | 'pr'
  | 'fagkom'
  | 'labamba'
  | 'arrkom'
  | 'koskom'
  | 'bankkom'
  | 'hs';

export type WeaponKind =
  | 'laptop'
  | 'mega_pizza'
  | 'red_pen'
  | 'cane'
  | 'camera'
  | 'books'
  | 'shot_glass'
  | 'shotgun'
  | 'cocoa'
  | 'terminal'
  | 'gavel';

export type ProjectileKind =
  | 'can'
  | 'pizza'
  | 'floppy'
  | 'flash'
  | 'book'
  | 'bullet'
  | 'glass'
  | 'pellet'
  | 'cocoa'
  | 'terminal'
  | 'gavel';

export type Direction = 'neutral' | 'side' | 'up' | 'down';
export type AttackKind = 'normal' | 'power';
export type SmashDir = 'side' | 'up' | 'down';
export type MoveKey =
  | 'normalNeutral'
  | 'normalSide'
  | 'normalUp'
  | 'normalDown'
  | 'powerNeutral'
  | 'powerSide'
  | 'powerUp'
  | 'powerDown'
  | 'smashSide'
  | 'smashUp'
  | 'smashDown'
  | 'super';

export type GameMode = 'cpu' | 'online';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type MatchPhase = 'countdown' | 'playing' | 'finished';

export type MatchPlayerConfig = {
  id: number; // uid or negative for CPU
  name: string;
  fighterId: FighterId;
  isCpu: boolean;
};

export type LobbySettings = {
  maxPlayers: number; // 2..8 (default 4)
  stocks: number; // 1..5 (default 3)
  mapId: MapId;
  orbs: boolean;
};

export type FighterState =
  | 'idle'
  | 'crouch'
  | 'run'
  | 'jumpsquat'
  | 'air'
  | 'smashcharge'
  | 'powercharge'
  | 'attack'
  | 'shield'
  | 'spotdodge'
  | 'roll'
  | 'airdodge'
  | 'wavedash'
  | 'grab'
  | 'holding'
  | 'grabbed'
  | 'hitstun'
  | 'stunned'
  | 'shieldbreak'
  | 'ledge'
  | 'freefall'
  | 'respawn'
  | 'counter';

export type MoveVisual =
  | 'jab'
  | 'nair_spin'
  | 'nair_sword'
  | 'slash'
  | 'uppercut'
  | 'sweep'
  | 'spike'
  | 'smash_side'
  | 'smash_up'
  | 'smash_down'
  | 'sword_slash'
  | 'sword_up'
  | 'sword_down'
  | 'sword_thrust'
  | 'sword_spike'
  | 'dolphin_slash'
  | 'dancing_blade'
  | 'projectile_can'
  | 'projectile_pizza'
  | 'projectile_throw'
  | 'shotgun_blast'
  | 'camera_flash'
  | 'steam_burst'
  | 'self_buff'
  | 'dash_fire'
  | 'dash_rush'
  | 'up_flame'
  | 'up_heli'
  | 'counter'
  | 'slam';

export type MoveSpec = {
  id: MoveKey;
  name: string;
  description: string;
  startup: number; // frames at 60fps
  active: number;
  recovery: number;
  damage: number;
  baseKb: number;
  kbGrowth: number;
  angleDeg: number; // launch angle in degrees (facing right; flipped when facing left)
  hitbox: {
    x: number; // offset from fighter center (flipped by facing)
    y: number; // offset from fighter center (negative = up)
    r: number; // radius
  };
  backHitbox?: {
    x: number;
    y: number;
    r: number;
  };
  shieldDamage: number;
  hitstop: number;
  visual: MoveVisual;
  color: string;
  multiHitEvery?: number;
  velocity?: { vx?: number; vy?: number; frame?: number };
  projectile?: {
    speed: number;
    vy: number;
    gravity: number;
    radius: number;
    life: number;
    kind: ProjectileKind;
    spreadAngles?: number[];
    randomSpread?: {
      minCount: number;
      maxCount: number;
      halfAngleDeg: number;
      down?: boolean;
    };
  };
  tipper?: {
    minDist: number;
    damageBonus: number;
    kbMult: number;
  };
  sweetspotClose?: {
    maxDist: number;
    damageBonus: number;
    kbMult: number;
  };
  chargeablePower?: {
    maxFrames: number;
    maxDmgMult: number;
    maxKbMult: number;
    maxShieldMult?: number;
  };
  burnFrames?: number; // inflicts burning damage over time (Kakao-Kari!)
  stunFrames?: number; // paralyzes opponent in place (Blitz-Benedikte!)
  blindFrames?: number; // cocoa splash across eyes (Kakao-Kari!)
  selfHeal?: number; // restores % damage to user (Pizzapause, Backup)
  selfShieldRestore?: number; // restores shield HP on hit/use (Budsjett-Berit)
  selfOverclockFrames?: number; // grants speed + lifesteal buff (Prod-Petter Hotfix!)
  executeBonus?: boolean; // scales bonus damage/KB with target's high % (Sverre!)
  ammoCost?: number; // consumes shotgun shells (Rigge-Rune!)
  dancingBlade?: boolean;
  startupInvuln?: number;
  rooted?: boolean;
  healOnHit?: number;
  isSmash?: boolean;
  isRecovery?: boolean;
  isCounter?: boolean;
  isReflector?: boolean; // frame-3 Fox Shine reflector!
  isCommandGrab?: boolean; // unblockable lunge grab (Bowser/Ganon style)!
  isSlam?: boolean;
  superArmor?: boolean;
  teleportDist?: number; // 8-way warp recovery (Benedikte, Geir)
  aimableLaunchSpeed?: number; // brief hover then 8-way rocket blast (Petter)
  hoverLift?: { vy: number; maxVx: number }; // sustained steerable ascent (Bjarne, Kari)
  twoStageBoost?: { secondFrame: number; vx2: number; vy2: number }; // 2-step surge (Berit, Linnea)
  airOverride?: Partial<
    Pick<
      MoveSpec,
      | 'damage'
      | 'baseKb'
      | 'kbGrowth'
      | 'angleDeg'
      | 'hitbox'
      | 'backHitbox'
      | 'visual'
      | 'hitstop'
      | 'name'
      | 'startup'
      | 'active'
      | 'recovery'
      | 'multiHitEvery'
      | 'tipper'
      | 'sweetspotClose'
    >
  >;
};

export type FighterDef = {
  id: FighterId;
  name: string;
  org: FighterId;
  orgLabel: string;
  archetype: string;
  tagline: string;
  weapon: WeaponKind;
  rainbow?: boolean;
  color: string;
  dark: string;
  light: string;
  stats: {
    weight: number; // 100 = baseline; higher = harder to launch
    runSpeed: number; // px/s
    airSpeed: number; // px/s
    airAccel: number;
    jumpVel: number; // px/s (negative = up)
    shortHopVel: number;
    doubleJumpVel: number;
    gravity: number;
    maxFall: number;
    fastFall: number;
    traction: number;
    extraJumps?: number; // default 1 (Kari=3 Kirby/Puff, Benedikte=2 ninja)
    veteranAura?: boolean; // Lucario-style higher damage & KB when at high % (Geir!)
  };
  ratings: {
    speed: number; // 1-10
    power: number; // 1-10
    weight: number; // 1-10
    recovery: number; // 1-10
  };
  moves: Record<MoveKey, MoveSpec>;
};

export type InputFrame = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  normal: boolean;
  power: boolean;
  smash: boolean;
  shield: boolean;
  grab: boolean;
  tilt: boolean;
  stickUp: boolean; // up comes from the touch stick and must not jump
};

export type PlayerRuntime = {
  slot: number;
  uid: number;
  playerName: string;
  slotColor: string;
  altPaletteIndex: number;
  def: FighterDef;
  isCpu: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onPlatform: boolean;
  ridingPlatformId: string | null;
  coyoteFrames: number;
  jumpsLeft: number;
  airDodgeUsed: boolean;
  fastFalling: boolean;
  dropThroughTimer: number;

  damage: number;
  stocks: number;
  shieldHp: number;
  shieldMax: number;
  shieldCooldown: number;
  shieldUpFrames: number;

  state: FighterState;
  stateFrame: number;
  stateDuration: number;

  // Smash / Power charge state
  smashDir: SmashDir;
  smashChargeFrames: number; // 0..60
  smashChargeMult: number; // 1.0..1.48 applied to damage & kb
  smashHoldKey: 'normal' | 'smash';
  powerChargeFrames: number; // 0..maxFrames for chargeable Neutral Power

  // Burn DoT status (Kakao-Kari!)
  burnFrames: number;
  burnTickTimer: number;
  stunFrames: number;
  stunImmuneFrames: number;
  blindFrames: number;
  overclockFrames: number;
  ammo: number;
  maxAmmo: number;
  ammoReloadTimer: number;

  // Active move
  move: MoveSpec | null;
  moveHitTargets: Set<number>;
  moveLastHitFrame: number;
  moveStartedInAir: boolean;
  comboStep: number;
  comboWindow: number;
  danceStep: number;
  danceWindow: number;
  counterTriggered: boolean;
  slamLanded: boolean;

  // Grab / Hold
  grabTarget: number | null;
  grabbedBy: number | null;
  grabTimer: number;
  pummelCooldown: number;

  // Ledge
  ledgeSide: -1 | 1 | null;
  ledgeCooldown: number;
  ledgeGrabs: number;
  swimFrames: number;
  trackHits: number;
  hasSuper: boolean;

  // Hitstun / Invincibility / Animation polish
  hitstunFrames: number;
  invulnFrames: number;
  parryStunFrames: number;
  flashFrames: number;
  flashColor: string;
  squashX: number;
  squashY: number;
  tilt: number;
  spinAngle: number;
  doubleJumpFlipFrames: number;
  animTime: number;
  respawnFrames: number;
  lastMoveLabel: string;
  lastMoveTimer: number;
  hitShakeFrames: number;
  rollDir: 1 | -1;
  airDodgeVx: number;
  airDodgeVy: number;

  // Edge detection & buffering
  prevInput: InputFrame;
  jumpTapUpConsumed: boolean;
  jumpHeldForSquat: boolean;
  bufferedAction:
    | null
    | 'normal'
    | 'power'
    | 'smash'
    | 'grab'
    | 'jump'
    | 'wavedash';
  bufferFrames: number;

  // Match stats
  kos: number;
  parries: number;
  maxPercentDealt: number;
  grabsLanded: number;
};

export type Projectile = {
  id: number;
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  baseKb: number;
  kbGrowth: number;
  angleDeg: number;
  shieldDamage: number;
  hitstop: number;
  burnFrames?: number;
  blindFrames?: number;
  kind: ProjectileKind;
  color: string;
  rotation: number;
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
  gravity: number;
  shape: 'square' | 'circle' | 'ring' | 'spark' | 'star' | 'ghost' | 'line';
  alpha?: number;
  rotation?: number;
  grow?: number;
  org?: FighterId;
  altPaletteIndex?: number;
  facing?: 1 | -1;
};

export type FloatingCallout = {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
};

export type KoBeam = {
  x: number;
  y: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
};

export type KillSpark = {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
};

export type CameraState = {
  x: number;
  y: number;
  zoom: number;
  shake: number;
  shakeX: number;
  shakeY: number;
};

export type SoundEvent =
  | 'hit_light'
  | 'hit_heavy'
  | 'smash_hit'
  | 'tipper'
  | 'kill_spark'
  | 'smash_charge'
  | 'smash_release'
  | 'spike'
  | 'shield'
  | 'parry'
  | 'shield_break'
  | 'dodge'
  | 'wavedash'
  | 'grab'
  | 'throw'
  | 'jump'
  | 'double_jump'
  | 'projectile'
  | 'shotgun'
  | 'reflect'
  | 'heal'
  | 'stun'
  | 'counter'
  | 'ko'
  | 'splash'
  | 'orb'
  | 'super'
  | 'super_hit'
  | 'tick'
  | 'go'
  | 'win';

export type SuperOrb = {
  x: number;
  y: number;
  hp: number;
  age: number;
  phase: number;
  immuneUntil: Record<number, number>;
};

export type SmashWorld = {
  phase: MatchPhase;
  mode: GameMode;
  difficulty: Difficulty;
  mapId: MapId;
  maxStocks: number;
  frame: number;
  countdownFrames: number;
  hitstopFrames: number;
  slowMoFrames: number;
  winner: number | null;
  players: PlayerRuntime[];
  projectiles: Projectile[];
  particles: Particle[];
  callouts: FloatingCallout[];
  koBeams: KoBeam[];
  killSparks: KillSpark[];
  camera: CameraState;
  orbsOn: boolean;
  orb: SuperOrb | null;
  orbTimer: number;
  bridgeHp: number;
  bridgeTimer: number;
  nextProjectileId: number;
  rngState: number;
  events: SoundEvent[];
  lastAnnouncement: string;
  announcementTimer: number;
};

export type HudPlayerSnapshot = {
  slot: number;
  uid: number;
  playerName: string;
  slotColor: string;
  altPaletteIndex: number;
  id: FighterId;
  name: string;
  orgLabel: string;
  color: string;
  damage: number;
  stocks: number;
  maxStocks: number;
  shieldRatio: number;
  smashChargeRatio: number;
  state: FighterState;
  hitShake: boolean;
  hasSuper: boolean;
  lastMoveLabel: string;
  kos: number;
  parries: number;
  grabsLanded: number;
  isCpu: boolean;
};

export type HudSnapshot = {
  phase: MatchPhase;
  winner: number | null;
  players: HudPlayerSnapshot[];
  announcement: string;
};
