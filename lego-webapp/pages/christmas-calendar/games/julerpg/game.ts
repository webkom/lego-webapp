import { clamp, dist, rand } from '../engine/math';
import {
  activate,
  attack,
  canEquip,
  critChance,
  haste,
  damageTaken,
  equip,
  forMyClass,
  gearScore,
  grantXp,
  maxHp,
  mods,
  pvpBonus,
  unequip,
} from './character';
import {
  ARENA,
  ARMOR_SLOTS,
  AUCTION_HOUSE,
  AUCTION_RADIUS,
  BACK_CRIT_CHANCE,
  BACK_CRIT_MULT,
  BAM_TYPES,
  BLOCK_SPEED,
  BOSS,
  CHARM_BREAK,
  CHARM_DROP_BOSS,
  CHARM_DROP_MOB,
  COVER_POSITIONS,
  DODGE_CD,
  DODGE_CHARGES,
  DODGE_WINDOW,
  DRAGONS,
  FAIL_STACK_BONUS,
  DRAGON_POSITIONS,
  GATES,
  INVENTORY_SIZE,
  GAME_VERSION,
  BANK_SIZE,
  ARENA_DEFS,
  ARENA_RADIUS,
  HONOR_PIECE,
  HONOR_WEAPON,
  makeArenaWeapon,
  gearLevel,
  isArenaKind,
  relevelCost,
  relevelItem,
  MAX_LISTINGS,
  MATERIAL_NAMES,
  MECHA,
  MECHA_HAZARDS,
  MAX_COMBO,
  MECHA_OBSTACLES,
  MECHA_BELTS,
  BAKERI,
  HJORT,
  HJORT_COLORS,
  HJORT_COLOR_NAMES,
  REDET,
  makeAuroraCharm,
  makeUrelgenCharm,
  MOB_TYPES,
  OVERWORLD,
  PERFECT_BLOCK_WINDOW,
  RAID_DEFS,
  HARD,
  PATH,
  pathOf,
  raidMaxPlayers,
  raidLevel,
  RARITY_NAMES,
  REGIONS,
  RESPAWN_DELAY,
  SEAL_POSITIONS,
  SKILLS,
  SPAWN,
  SPEED,
  TROLL,
  ULT_HITS,
  ULT_LEVEL,
  ULT_MIN_COMBO,
  VILLAGERS,
  isShopRole,
  TOWN_FOLK,
  folkPath,
  VINTERDRAGEN,
  applyUpgrade,
  ascendItem,
  canAscend,
  ASCEND_COST,
  BLOCK_DRAIN,
  BLOCK_ENERGY,
  BLOCK_HIT_COST,
  BLOCK_MIN_START,
  BLOCK_REGEN,
  BLOCK_REGEN_DELAY,
  blockStats,
  blockedDamage,
  canUpgrade,
  consumeMaterial,
  isBackAttack,
  isDragonRaid,
  isGear,
  isTown,
  isWalkable,
  makeCharm,
  makeLootBag,
  BAM_PVP_RADIUS,
  VILLMARK_FIRES,
  VILLMARK_ORES,
  VILLMARK_RACE,
  FIRE_R,
  ORE_R,
  RACE_R,
  makeSetItem,
  makeWeapon,
  CLASS_WEAPON,
  MAX_LEVEL,
  makeUpgradeScroll,
  makeVendorStock,
  upgradeMaterials,
  rerollCost,
  canReroll,
  rerollItem,
  mobGold,
  mobStats,
  regionById,
  xpNext,
  mobXp,
  cleanName,
  newId,
  mobSpawns,
  neighbours,
  regionAt,
  raidXp,
  rollBossLoot,
  rollMobLoot,
  setForLevel,
  shieldPower,
  upgradeChance,
  upgradeCost,
  vendorBuyPrice,
  vendorSellPrice,
} from './data';
import {
  RESET_COST_PER_LEVEL,
  TALENT_LEVELS,
  canPick,
  pickedSkill,
  pickedUlt,
  talentById,
  talentConds,
  talentProcs,
  usesCombo,
} from './talents';
import type { Character, Listing } from './character';
import type {
  Accessory,
  Face,
  Hat,
  Looks,
  BamDef,
  DragonKind,
  Item,
  Cls,
  MobKind,
  RaidKind,
  Rarity,
  RegionId,
  ArenaKind,
  ArmorSlot,
  BaseSkill,
  DuelMode,
  SkillKey,
  Slot,
} from './data';
import type { CoreIcon } from './pixelIcons';
import type { Cond, Mod, Mods, Trigger } from './talents';
import type { Vec } from '../engine/math';
import type { Relay, RelayMessage } from '../engine/relay';

export const WORLD = 'world';
const regionRoom = (id: RegionId) => `w-${id}`;
const partyRoom = (id: string) => `p-${id}`;
const PRESENCE_EVERY = 0.1;
const PARTY_PRESENCE_EVERY = 0.5;
const BOSS_SYNC_EVERY = 0.08;
const RUSH_MAX = 1.5;
export const SHARE_R = 110;
const STALE_AFTER = 4;
const PVP_SCALE = 0.6;
const BAG_TTL = 90;
const PVP_GOLD_LOSS = 0.2;
const HEAL_CRIT_MULT = 1.6;
const DRAGON_LEASH = 190;
const SOLO_BONUS = 1.25;
const HEALER_DAMAGE = 0.66;
const TANK_DAMAGE = 1.15;
const PARRY_WINDOW = 0.35;
export const CLASS_CHANGE_COST_PER_LEVEL = 150;
/** Share of Bakhold's cooldown that always has to pass, however many crits land */
const JEGER_FLOOR = 0.6;
const RENAME_BASE_COST = 1000;
const BOLT_SPEED = 520;
const BOLT_TIME = 0.95;
const BOLT_BURST_R = 60;
const BOLT_BURST_DMG = 0.3;
const BOLT_BURST_HEAL = 0.15;
const EXPOSE_BONUS = 0.05;
const EXPOSE_TIME = 8;
const FROSTBITE_BONUS = 0.25;
const SHRED_STEP = 0.03;
const SHRED_MAX = 5;
const SHRED_TIME = 20;
const QUEUE_BEAT = 3;
const QUEUE_STALE = 8;
const QUEUE_PATIENCE = 45;
const DUEL_COUNTDOWN = 3;
const ONLINE_BEAT = 10;
const PVP_REWARD_GOLD = 15;
const PVP_REWARD_XP = 8;
const DUEL_TIME_LIMIT = 180;
const DUEL_RANGE = 800;
const DUEL_INVITE_TTL = 30;
const ELO_START = 1000;
const ELO_K = 32;
const SCROLL_DROP = 0.4;
const FIRE_BONUS = 0.05;
const FIRE_TIME = 600;
const REST_TIME = 5;
const MINE_TIME = 3;
const ORE_COOLDOWN = 180;
const RACE_REWARD = 5000;
const FLEE_R = 450;

/** One id from [id, weight] pairs, more weight meaning more likely */
const pickByWeight = (entries: [number, number][]) => {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * total;
  for (const [id, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return id;
  }
  return entries.at(-1)?.[0] ?? null;
};
const DP_DURATION = 5;
const DP_RADIUS = 300;
const UTFALL_WINDOW = 0.4;
const FROST_HEAL = 1;
export const STORHUGG_WINDUP = 0.6;
export const SMOKE_TIME = 2.2;
export const AVALANCHE_REACH = 450;
export const AVALANCHE_TIME = 0.95;
const SMOKE_R = 150;
const DP_REDUCTION = 0.75;
const TANK_DODGE_COST = 35;
const RAID_LEVEL_SLACK = 10;
/** Seconds a world boss waits with nobody nearby before it resets */
const BAM_RESET_AFTER = 5;
/** Extra damage a blocking tank takes per ally sheltering behind them */
const BLOCK_COVER_COST = 0.15;
const BLESS_DURATION = 10;
const BLESS_RADIUS = 300;
const BLESS_BONUS = 1.15;
const BLESS_HASTE = 15;
const BLESS_CRIT = 5;
const BLESS_CRIT_DMG = 0.1;
/** Hidden aura: teammates of a living healer deal a little more damage */
const HEALER_AURA = 0.03;
/** Blocked hits charge the tank's shield; Skjoldstøt releases it */
const CHARGE_MAX = 5;
const CHARGE_STEP = 0.5;
const CHARGE_TIME = 12;
const THRALL_DURATION = 15;
const THRALL_SPEED = 160;
const THRALL_RADIUS = 250;
/** Standing in a Lysånd: less damage, and Ekspert cover hits become survivable without a tank */
const THRALL_DR = 0.15;
const THRALL_COVER = 0.5;
const COMBO_DECAY_AFTER = 6;
const MOB_RESPAWN = 35;
const MOB_CHASE = 0.9;
const BAM_CHASE = 0.95;
const RUSH_SPEED = 900;
const BAM_WINDUP = 0.8;

const inWild = (x: number, y: number) => !isTown(x, y);

const SLOTS: Slot[] = ['weapon', 'head', 'chest', 'legs', 'feet', 'charm'];

/** Another player's item, checked before it is shown */
const inspectItem = (value: unknown): Item | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Item;
  if (
    typeof v.name !== 'string' ||
    !['weapon', 'armor', 'charm'].includes(v.type)
  )
    return null;
  return {
    ...v,
    name: v.name.slice(0, 60),
    rarity: v.rarity in RARITY_NAMES ? v.rarity : 'common',
    level: num(v.level, 1),
    upgrade: num(v.upgrade),
    atk: num(v.atk),
    def: num(v.def),
    hp: num(v.hp),
    crit: num(v.crit),
    haste: num(v.haste),
    block: num(v.block),
  };
};

type Member = {
  id: number;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  dead: boolean;
  hp: number;
  maxHp: number;
};

export type PlayerView = {
  id: number;
  name: string;
  cls: Cls;
  color: string;
  acc: Accessory;
  hat?: Hat;
  face?: Face;
  trim?: string;
  elo?: number;
  ar3?: number;
  ar5?: number;
  lvl: number;
  x: number;
  y: number;
  ang: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  dodge: boolean;
  block: boolean;
  bless?: boolean;
  dp?: number;
  thrall?: { x: number; y: number } | null;
  gear: Record<Slot, Rarity | null>;
  weaponUpgrade?: number;
  shieldPower?: number;
  reach?: number;
  zone?: string;
  atk?: number;
  sk?: string;
  frost?: boolean;
  stun?: boolean;
  heat?: number;
  gl?: number;
  bl?: number;
};

export type Remote = PlayerView & {
  tx: number;
  ty: number;
  vx?: number;
  vy?: number;
  seen: number;
  zone: string;
};

export type Enemy = {
  id: string;
  kind: MobKind | 'boss';
  lvl: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  ang: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  respawnAt: number;
  stunnedUntil: number;
  busyUntil: number;
  nextAttack: number;
  home: Vec;
  threat: Map<number, number>;
  taunt: { uid: number; until: number } | null;
  region?: RegionId;
  variant?:
    | 'core'
    | 'mecha-bot'
    | 'turret'
    | 'dragon'
    | 'seal'
    | 'goblin'
    | 'iceblock'
    | 'crystal'
    | 'cub';
  element?: Element;
  /** Lysbrudd crystal colour, an index into HJORT_COLORS */
  crystal?: number;
  dragon?: DragonKind;
  gate?: string;
  bam?: BamDef;
  displayName?: string;
  scale?: number;
  engagedUntil?: number;
  /** When a world boss last lost everyone around it */
  aloneSince?: number;
  origin?: Vec;
  rush?: { x: number; y: number; at: number };
  nextLunge?: number;
  /** Hard mode already scaled this add's health */
  hm?: boolean;
  /** World boss damage per player since the fight began, for the DPS meter */
  damage?: Record<number, number>;
  engagedAt?: number;
  /** When a fleeing world creature appeared */
  spawnedAt?: number;
  steer?: number;
  exposedUntil?: number;
  exposeBonus?: number;
  /** Forfrysning: its own bonus, on top of Svekket, plus stacking Knust rustning */
  frostbiteUntil?: number;
  frostbite?: number;
  shred?: number;
  shredUntil?: number;
  weak?: { until: number; power: number };
  slowUntil?: number;
  vx?: number;
  vy?: number;
  px?: number;
  py?: number;
};

type Boss = Enemy & {
  invuln: boolean;
  staggeredUntil: number;
  mechanicsDone: number[];
  mechanic: { pads: Vec[]; until: number } | null;
  enraged: boolean;
  nextAdds: number;
  lastPattern: string | null;
  nextSwing: number;
};

export type Telegraph = {
  id: string;
  shape: 'circle' | 'cone' | 'ring' | 'line' | 'square' | 'arc' | 'wave';
  x: number;
  y: number;
  r: number;
  r2: number;
  w: number;
  ang: number;
  arc: number;
  start: number;
  end: number;
  dmg: number;
  src: string;
  follow?: number;
  followEnd?: boolean;
  toxic?: boolean;
  slow?: number;
  slowFactor?: number;
  bleed?: boolean;
  /** Rolling and parrying don't help; get out or block */
  unavoidable?: boolean;
  /** Hard mode: damage as a share of max health */
  pct?: number;
  noBlock?: boolean;
  /** Survived behind a blocking tank or inside a Lysånd */
  cover?: boolean;
};

type Projectile = {
  onHit?: (e: Enemy) => void;
  look?: 'knife' | 'icicle';
  split?: boolean;
  pierce?: boolean;
  hits?: string[];
  heals?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  until: number;
  mult: number;
};

export type Fx = {
  kind: string;
  x: number;
  y: number;
  at: number;
  v?: number;
  a?: number;
  r?: number;
  arc?: number;
  color?: string;
  /** A second point, like where a leap started or a beam came from */
  tx?: number;
  ty?: number;
  /** A path as flat x, y pairs */
  pts?: number[];
  /** Seconds the effect lasts, when not the usual 1.2 */
  dur?: number;
};

/** Skill effects other players in the room also get to see */
const SHARED_FX = new Set([
  'kampform',
  'warcry',
  'leap',
  'adrenaline',
  'stance',
  'flurry',
  'execute',
  'shadowstep',
  'shieldthrow',
  'banner',
  'stoneskin',
  'lance',
  'hook',
  'dome',
  'quakewave',
  'rage',
  'rally',
  'healbeam',
  'curse',
  'icedome',
  'snowzone',
  'frostmark',
  'lightrain',
  'icefall',
  'deepfreeze',
]);

export type QueueKind = RaidKind | ArenaKind;

export type LeaderboardMode =
  | 'elo'
  | 'time'
  | 'dps'
  | 'arena3'
  | 'arena5'
  | 'race';
export type LeaderboardEntry = {
  mode: LeaderboardMode;
  kind?: RaidKind;
  hard?: boolean;
  value: number;
  name: string;
  uid: number;
  at: number;
};

export type Duel = {
  id: string;
  mode: DuelMode;
  teams: [number[], number[]];
  names: Record<number, string>;
  /** The first enemy, which is the only one in a 1v1 */
  opponent: { id: number; name: string };
  host: boolean;
  startsAt: number;
  endAt: number;
  state: 'countdown' | 'fight' | 'over';
};

export type TerrainZone = {
  x: number;
  y: number;
  r: number;
  until: number;
  kind: 'steam' | 'rubble' | 'ice' | 'flour';
};

export type FimbulState = {
  phase: 'dragons' | 'merge';
  mergeUntil: number;
  meter: number;
  pair: number;
  firstDeath: number;
  heartUntil: number;
  nextBreath: number;
  breathUntil: number;
  nextMechanic: number;
  covers: { x: number; y: number }[];
  tethers: { a: number; b: number; until: number }[];
  ember: { x: number; y: number; carrier: number | null; until: number } | null;
  runes: { x: number; y: number }[];
  runesUntil: number;
  ice: { target: number; x: number; y: number; until: number } | null;
  killed: DragonKind[];
  finalStorm: boolean;
};

export type TrollRock = {
  target: number;
  x: number;
  y: number;
  ang: number;
  lockAt: number;
  landAt: number;
  hit: number[];
};

export const mechaLaserAng = (
  laser: { start: number; ang: number; dir: number },
  now: number,
) => laser.ang + laser.dir * 0.3 * Math.max(0, now - laser.start);

export const trollRockPos = (rock: TrollRock, now: number) => {
  const t = Math.max(0, now - rock.landAt) * TROLL.rockSpeed;
  return {
    x: rock.x + Math.cos(rock.ang) * t,
    y: rock.y + Math.sin(rock.ang) * t,
  };
};

export type BakeriState = {
  stage: number;
  shield: number;
  shieldUntil: number;
  vulnUntil: number;
  nextBuster: number;
  nextAdds: number;
  nextFlour: number;
  flourMark: { target: number; until: number } | null;
  storm: number;
  offer: { target: number; until: number } | null;
  nextOffer: number;
  nextPulse: number;
  pulses: number;
  nextHeat: number;
  nextPuddles: number;
  puddles: { x: number; y: number; start: number; hit: number[] }[];
  nextSlices: number;
  slices: {
    colors: Record<number, number>;
    base: number;
    pulse: number;
    nextPulse: number;
  } | null;
};

export const OFFER_R = 220;
export const PUDDLE_R = 260;
export const PUDDLE_TIME = 6;

export const puddleRadius = (start: number, now: number) =>
  Math.max(0, Math.min(1, (now - start) / PUDDLE_TIME)) * PUDDLE_R;

export type HmDebuffKind = 'glod' | 'frost' | 'snylter' | 'hevn' | 'merke';

export type DebuffView = {
  key: string;
  icon?: CoreIcon;
  color: string;
  label: string;
  tip: string;
  stacks?: number;
  left?: number;
};

const DEBUFF_INFO: Record<
  HmDebuffKind,
  { icon: CoreIcon; color: string; label: string; tip: string }
> = {
  glod: {
    icon: 'glod',
    color: '#ff7043',
    label: 'Glød',
    tip: 'Trekker temperaturen opp hvert sekund. Stå i den blå kloa for å bytte til Frost.',
  },
  frost: {
    icon: 'frost',
    color: '#7fd8ff',
    label: 'Frost',
    tip: 'Trekker temperaturen ned hvert sekund. Stå i den oransje kloa for å bytte til Glød.',
  },
  snylter: {
    icon: 'snylter',
    color: '#69f0ae',
    label: 'Snylter',
    tip: 'Tre stakker gir stor skade til den går ut, også etter død. Ikke vær nærmest bossen når den er rasende, eller fjernest når den er rolig.',
  },
  hevn: {
    icon: 'hevn',
    color: '#f4f7fb',
    label: 'Hevn',
    tip: 'Dør du, kommer det to unger som angriper gruppa.',
  },
  merke: {
    icon: 'merke',
    color: '#e53935',
    label: 'Merket',
    tip: 'Du er målet for neste angrep. Følg ropet og flytt deg.',
  },
};

const BOND_TIPS: Record<HmBond['kind'], string> = {
  stein: 'Gå sammen med {name} før tiden går ut, ellers dør begge.',
  lenke: 'Gå langt fra {name} til lenken brister, ellers fryses begge.',
  lys: 'Stå sammen med {name} når Nordlys slutter, ellers dør begge.',
  sukker: 'Gå sammen med {name} før tiden går ut, ellers dør begge.',
};

/** Times are fight seconds (since raid.started), so the state syncs as is */
export type HmDebuff = { k: HmDebuffKind; s?: number; u: number };

export type HmBond = {
  a: number;
  b: number;
  at: number;
  kind: 'stein' | 'lenke' | 'lys' | 'sukker';
  /** Together: must stand close when it resolves. Apart: must break by distance */
  near: boolean;
};

export type Element = 'glod' | 'frost';

/** Tindeørnen in Det forbannede redet; times are fight seconds */
export type RedetState = {
  temp: number;
  edgeAt: number;
  rageUntil: number;
  nextRage: number;
  hardened: number;
  wrathUntil: number;
  cub: Element | null;
  wing: {
    at: number;
    x: number;
    y: number;
    inner: Element;
    same: boolean;
  } | null;
  claws: { at: number; x: number; y: number; ang: number } | null;
  hevn: boolean;
  empowered: boolean;
  phase: 'fight' | 'weak' | 'collapse';
  collapseAt: number;
};

export type HmState = {
  room: 'mini' | 'path' | 'main';
  wave: number;
  redet?: RedetState;
  pauseUntil: number;
  floor: number;
  floorsDone: string[];
  goal: string;
  goalUntil: number;
  /** Deadline for the current goal; failing it wipes the group */
  wipeAt: number;
  berserk: number;
  next: Record<string, number>;
  debuffs: Record<number, HmDebuff[]>;
  bonds: HmBond[];
  zones: { x: number; y: number; r: number; at: number; kind: string }[];
  lines: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    w: number;
    at: number;
    kind: string;
  }[];
  grid: { safe: number[]; at: number } | null;
  owl: { at: number; until: number } | null;
  crystals: Record<string, number>;
};

export type HmEffect =
  | {
      k: 'pct';
      pct: number;
      x?: number;
      y?: number;
      noBlock?: boolean;
      unavoidable?: boolean;
    }
  | { k: 'bleed'; s: number; tick: number; time: number }
  | { k: 'kill' }
  /** Straight share of max health, past armour and blocks */
  | { k: 'hp'; frac: number }
  | { k: 'push'; x: number; y: number; d: number }
  | { k: 'pull'; x: number; y: number }
  | { k: 'stun'; time: number }
  | { k: 'free' }
  | { k: 'still' }
  | { k: 'gaze'; x: number; y: number }
  | { k: 'room'; room: 'path' | 'main' };

/** Fight second the Raseri clock starts; Det forbannede redet only starts it at 30 % */
export const rageFrom = (raid: Raid) =>
  raid.kind === 'redet' ? raid.hm?.next.rageFrom : (raid.hm?.next.main ?? 0);

/** Health marks where a hard mode boss stops until the mechanic there is solved */
const HM_LOCKS: Partial<Record<RaidKind, number[]>> = {
  mecha: [0.7, 0.4],
  troll: [0.75, 0.5, 0.25],
  hjort: [0.66, 0.33],
  redet: [0.79, 0.6, 0.15],
  bakeri: [0.5],
};

/** Wall radius after each shrink in hard mode */
const HM_SHRINK = [440, 360, 300];
const BOND_NEAR = 150;
const BOND_BREAK = 450;
const SPARK_R = 150;
const LYSBRUDD_HP = 360_000;
const ICE_PRISON_HP = 480_000;
const GRID = 4;
const LEDGE_R = 420;
const PILLAR_R = 45;
const ROCK_W = 80;
const ROCK_WINDUP = 1.2;
const OVERLOAD_R = 220;
/** Seconds between Bakeri rooms before the next boss wakes */
const ROOM_PAUSE = 6;
const SOAK_R = 80;
const PATH_PAUSE = 5;
const CUB_HP = 1_000_000;
/** Debuffs that last until something replaces them */
const FOREVER = 1e9;
const CLAW_ARC = (80 * Math.PI) / 180;
const CLAW_SIDES: { side: number; element: Element }[] = [
  { side: -Math.PI / 3, element: 'frost' },
  { side: Math.PI / 3, element: 'glod' },
];

/** Steinvokteren's rockfall grid over the arena */
export const gridCells = () => {
  const size = (ARENA.r * 2) / GRID;
  return Array.from({ length: GRID * GRID }, (_, i) => ({
    x: ARENA.x - ARENA.r + size * ((i % GRID) + 0.5),
    y: ARENA.y - ARENA.r + size * (Math.floor(i / GRID) + 0.5),
    r: size / 2,
  }));
};

export type Raid = {
  id: string;
  kind: RaidKind;
  hard: boolean;
  hm?: HmState;
  members: number[];
  host: number;
  state: 'countdown' | 'fight' | 'won' | 'wiped';
  countdownUntil: number;
  started: number;
  endAt: number;
  boss: Boss;
  adds: Enemy[];
  rewarded: boolean;
  arenaR: number;
  shrinksDone: number[];
  toxicZones: { x: number; y: number; r: number }[];
  terrain: TerrainZone[];
  damage: Record<number, number>;
  fimbul?: FimbulState;
  troll?: {
    nextSlam: number;
    nextBoulders: number;
    nextSummon: number;
    nextSteal: number;
    nextConduit: number;
    burrow: {
      target: number;
      x: number;
      y: number;
      lockAt: number;
      until: number;
      locked: boolean;
    } | null;
    nextBurrow: number;
    steal: { target: number; x: number; y: number; until: number } | null;
    stolenUntil: number;
    greed: number;
    nextRocks: number;
    nextGoblins: number;
    rocks: TrollRock[];
    conduit: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      until: number;
    } | null;
  };
  mecha?: {
    nextTurrets: number;
    turretsUntil: number;
    checksDone: number[];
    coresUntil: number;
    split: boolean;
    splitUntil: number;
    firstBotDeath: number;
    laser: { start: number; until: number; ang: number; dir: number } | null;
  };
  share: { target: number; until: number; dmg: number } | null;
  bakeri?: BakeriState;
  hjort?: HjortState;
};

export type HjortState = {
  /** The last two colours each player took; taking one of them again is deadly */
  colors: Record<number, number[]>;
  lockout: Record<number, number>;
  stacks: number;
  nextCycle: number;
  channelUntil: number;
};

export type Bag = {
  id: string;
  owner: number;
  x: number;
  y: number;
  gold: number;
  item: Item | null;
  expires: number;
};

export type Toast = {
  text: string;
  rarity: Rarity | null;
  kind?: 'success' | 'fail';
  until: number;
};
export type Popup = {
  text: string;
  kind: 'block' | 'perfect';
  until: number;
};

export type PartyMember = { id: number; name: string; cls: Cls };
export type Party = { id: string; leader: number; members: PartyMember[] };
export type Invite = { from: number; name: string; partyId: string };

export const PARTY_SIZE = 20;

export const partyGroups = <T>(members: T[]) =>
  members.length > 6
    ? Array.from({ length: Math.ceil(members.length / 5) }, (_, i) =>
        members.slice(i * 5, i * 5 + 5),
      )
    : [members];

export type ChatChannel = 'world' | 'party';
export type ChatLine = {
  from: number;
  name: string;
  text: string;
  time?: number;
  ch?: ChatChannel;
};
export type ChatMessage = {
  id: string;
  ch: ChatChannel;
  from: number;
  name: string;
  text: string;
  at: number;
  time?: number;
};

const CHAT_MAX = 200;
const CHAT_HISTORY = 50;
const CHAT_COOLDOWN = 0.6;

const angleDiff = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;
const rad = (deg: number) => (deg * Math.PI) / 180;
const pickArmorSlot = () =>
  ARMOR_SLOTS[Math.floor(Math.random() * ARMOR_SLOTS.length)];
const num = (v: unknown, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export const inCone = (
  px: number,
  py: number,
  ox: number,
  oy: number,
  ang: number,
  range: number,
  arc: number,
) => {
  const d = dist(px, py, ox, oy);
  if (d > range) return false;
  return (
    d < 1 || Math.abs(angleDiff(Math.atan2(py - oy, px - ox), ang)) <= arc / 2
  );
};

const segmentDist = (
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) => {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t =
    len === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / len, 0, 1);
  return dist(px, py, ax + t * dx, ay + t * dy);
};

/** The middle of a wave telegraph, from its start out to `grow` of its length */
export const wavePoints = (t: Telegraph, grow = 1) => {
  const c = Math.cos(t.ang);
  const s = Math.sin(t.ang);
  return Array.from({ length: 25 }, (_, i) => {
    const k = (i / 24) * grow;
    const along = k * t.r;
    const across = t.r2 * Math.sin(k * Math.PI * 3);
    return { x: t.x + c * along - s * across, y: t.y + s * along + c * across };
  });
};

export const insideTelegraph = (t: Telegraph, x: number, y: number) => {
  if (t.shape === 'circle') return dist(x, y, t.x, t.y) <= t.r;
  if (t.shape === 'arc')
    return (
      dist(x, y, t.x, t.y) >= t.r2 && inCone(x, y, t.x, t.y, t.ang, t.r, t.arc)
    );
  if (t.shape === 'wave') {
    const points = wavePoints(t);
    return points
      .slice(1)
      .some(
        (p, i) =>
          segmentDist(x, y, points[i].x, points[i].y, p.x, p.y) <= t.w / 2,
      );
  }
  if (t.shape === 'square')
    return Math.abs(x - t.x) <= t.r && Math.abs(y - t.y) <= t.r;
  if (t.shape === 'ring') {
    const d = dist(x, y, t.x, t.y);
    return d >= t.r2 && d <= t.r;
  }
  if (t.shape === 'line') {
    const dx = x - t.x;
    const dy = y - t.y;
    const along = dx * Math.cos(t.ang) + dy * Math.sin(t.ang);
    const across = -dx * Math.sin(t.ang) + dy * Math.cos(t.ang);
    return along >= 0 && along <= t.r && Math.abs(across) <= t.w / 2;
  }
  return inCone(x, y, t.x, t.y, t.ang, t.r, t.arc);
};

const makeEnemy = (
  kind: MobKind | 'boss',
  x: number,
  y: number,
  hp: number,
  lvl = 20,
  region?: RegionId,
): Enemy => ({
  id: newId(),
  kind,
  lvl,
  x,
  y,
  tx: x,
  ty: y,
  ang: 0,
  hp,
  maxHp: hp,
  dead: false,
  respawnAt: 0,
  stunnedUntil: 0,
  busyUntil: 0,
  nextAttack: 0,
  home: { x, y },
  threat: new Map(),
  taunt: null,
  region,
});

const bossState = (
  kind: RaidKind,
  now: number,
): Pick<Raid, 'fimbul' | 'troll' | 'mecha' | 'bakeri' | 'hjort'> => ({
  fimbul: isDragonRaid(kind)
    ? {
        phase: 'dragons',
        mergeUntil: 0,
        meter: 0,
        pair: 0,
        firstDeath: 0,
        heartUntil: 0,
        nextBreath: 0,
        breathUntil: 0,
        nextMechanic: now + 12,
        covers: [],
        tethers: [],
        ember: null,
        runes: [],
        runesUntil: 0,
        ice: null,
        killed: [],
        finalStorm: false,
      }
    : undefined,
  troll:
    kind === 'troll'
      ? {
          nextSlam: now + 5,
          nextBoulders: now + 8,
          nextSummon: now + 16,
          nextSteal: now + 22,
          nextConduit: now + 18,
          burrow: null,
          nextBurrow: now + 40,
          steal: null,
          stolenUntil: 0,
          greed: 0,
          nextRocks: now + 25,
          nextGoblins: now + 15,
          rocks: [],
          conduit: null,
        }
      : undefined,
  mecha:
    kind === 'mecha'
      ? {
          nextTurrets: now + 14,
          turretsUntil: 0,
          checksDone: [],
          coresUntil: 0,
          split: false,
          splitUntil: 0,
          firstBotDeath: 0,
          laser: null,
        }
      : undefined,
  bakeri:
    kind === 'bakeri'
      ? {
          stage: 0,
          shield: 0,
          shieldUntil: 0,
          vulnUntil: 0,
          nextBuster: now + 10,
          nextAdds: now + 16,
          nextFlour: now + 20,
          flourMark: null,
          storm: 0,
          offer: null,
          nextOffer: 0,
          nextPulse: 0,
          pulses: 0,
          nextHeat: 0,
          nextPuddles: 0,
          puddles: [],
          nextSlices: 0,
          slices: null,
        }
      : undefined,
  hjort:
    kind === 'hjort'
      ? {
          colors: {},
          lockout: {},
          stacks: 0,
          nextCycle: now + 8 + 15,
          channelUntil: 0,
        }
      : undefined,
});

const makeHm = (): HmState => ({
  room: 'mini',
  wave: 0,
  pauseUntil: 0,
  floor: 0,
  floorsDone: [],
  goal: '',
  goalUntil: 0,
  wipeAt: 0,
  berserk: 0,
  next: {},
  debuffs: {},
  bonds: [],
  zones: [],
  lines: [],
  grid: null,
  owl: null,
  crystals: {},
});

const makeBoss = (kind: RaidKind, hard = false, mini = false): Boss => {
  const def = RAID_DEFS[kind];
  const spec = mini ? def.hard?.mini : undefined;
  const hp = spec?.hp ?? (hard && def.hard ? def.hard.hp : def.hp);
  return {
    ...makeEnemy(
      'boss',
      ARENA.x,
      ARENA.y - 150,
      hp,
      raidLevel(kind, hard) - (spec ? 2 : 0),
    ),
    id: 'boss',
    displayName: spec?.name ?? def.name,
    invuln: false,
    staggeredUntil: 0,
    mechanicsDone: [],
    mechanic: null,
    enraged: false,
    nextAdds: 0,
    lastPattern: null,
    nextSwing: 0,
  };
};

export class Game {
  readonly uid: number;
  name: string;
  readonly c: Character;
  private relay: Relay;

  x = SPAWN.x;
  y = SPAWN.y;
  ang = 0;
  hp: number;
  dead = false;
  respawnAt = 0;
  dash: { vx: number; vy: number; until: number } | null = null;
  dodgeWindow = 0;
  dodgeAt = 0;
  private clock = 0;
  /** Everyone heard from on the world room lately, by uid */
  private online = new Map<
    number,
    { at: number; name: string; cls: Cls; lvl: number; gl: number }
  >();
  private nextHere = 0;
  private onlineSince = 0;
  ping: number | null = null;
  private nextPing = 0;
  procs = new Map<string, { mods: Mods; until: number }>();
  shield = { hp: 0, until: 0 };
  private ticks: {
    next: number;
    every: number;
    until: number;
    run: (now: number) => void;
  }[] = [];
  private nextCrit = false;
  private noBlockUntil = 0;
  private rootUntil = 0;
  private stoneUntil = 0;
  blockEnergy = BLOCK_ENERGY;
  private blockRestAt = 0;
  weakUntil = 0;
  frostUntil = 0;
  stunUntil = 0;
  heat = 0;
  bleedStacks = 0;
  bleedUntil = 0;
  private nextBleed = 0;
  private bleedTick = HJORT.bleedTick;
  private nextHmTick = 0;
  fireUntil = 0;
  restStart = 0;
  mining: { i: number; x: number; y: number; start: number } | null = null;
  private oreReady = new Map<number, number>();
  race: { next: number; started: number } | null = null;
  private reflectAt = new Map<number, number>();
  private nextTempTick = 0;
  private nextTail = 0;
  private hevnSeen = new Set<number>();
  private lastPerfectAt = -1;
  /** Someone is running a newer version of the game */
  outdated = false;

  /** Another player's outfit, asked for with inspect() */
  inspected: {
    uid: number;
    name: string;
    cls: Cls;
    lvl: number;
    gl: number;
    equipment: Record<Slot, Item | null> | null;
    askedAt: number;
  } | null = null;

  inspect(uid: number) {
    const known = this.onlinePlayers.find((p) => p.id === uid);
    this.inspected = {
      uid,
      name: known?.name ?? 'Spiller',
      cls: known?.cls ?? 'damage',
      lvl: known?.lvl ?? 1,
      gl: known?.gl ?? 0,
      equipment: null,
      askedAt: Date.now(),
    };
    this.send(WORLD, { t: 'inspect', to: uid });
  }

  /** Kutteserie's many small cuts only count half for Jeger */
  private critResetScale = 1;
  /** Jeger can't bring Bakhold back sooner than this */
  private jegerFloor = 0;
  private nextFrostTick = 0;
  private laserHitAt = new Map<number, number>();
  slowUntil = 0;
  slowFactor = 1;
  iframesUntil = 0;
  blessUntil = 0;
  charge = 0;
  chargeUntil = 0;
  blessPower = BLESS_BONUS - 1;
  blessArmor = 0;
  ultBuffUntil = 0;
  private secondWindAt = 0;
  dpUntil = 0;
  parryUntil = 0;
  combo = 0;
  private comboAt = 0;
  chain = 0;
  chainAt = 0;
  ultCast: {
    at: number;
    ang: number;
    mult: number;
    full: boolean;
    hit: number;
    echoes: number;
    echoAt: number;
  } | null = null;
  private dots: {
    id: string;
    until: number;
    next: number;
    mult: number;
    crit?: boolean;
  }[] = [];
  /** Only Bakhold and Skyggedans get the bonus for hitting from behind */
  private backstabbing = false;
  thrall: {
    x: number;
    y: number;
    until: number;
    nextHeal: number;
    nextShot: number;
    zone: string;
  } | null = null;
  lastHurt = 0;
  private nextHazard = 0;
  private nextPoison = 0;
  cds: Partial<Record<SkillKey, number>> = {};
  attacks = 0;
  lastSkill: SkillKey | 'spin' | 'storhugg' | 'kampform' = 'primary';

  move: Vec = { x: 0, y: 0 };
  velX = 0;
  velY = 0;
  aim: Vec = { x: SPAWN.x + 1, y: SPAWN.y };
  block = false;
  blockStartedAt = 0;
  holdPrimary = false;
  keyboardAim = false;
  popup: Popup | null = null;
  areaPopup: { text: string; until: number } | null = null;
  private lastRegion: RegionId = regionAt(SPAWN.x, SPAWN.y).id;

  zone = WORLD;
  remotes = new Map<number, Remote>();
  mobs: Enemy[] = [];
  tutorial: { step: number; moved: number; dummy: Enemy | null } | null = null;
  bams: Enemy[] = [];
  tele: Telegraph[] = [];
  proj: Projectile[] = [];
  fx: Fx[] = [];
  raid: Raid | null = null;
  duel: Duel | null = null;
  duelInvites: { from: number; name: string; until: number }[] = [];
  private pendingDuel: { to: number; until: number } | null = null;
  leaderboard = new Map<string, LeaderboardEntry>();
  seenRegions = new Set<RegionId>(['town']);
  party: Party | null = null;
  invites: Invite[] = [];
  myQueue: { kind: QueueKind; since: number; hard: boolean } | null = null;
  queuers = new Map<
    number,
    {
      kind: QueueKind;
      members: number[];
      since: number;
      seen: number;
      hard: boolean;
    }
  >();
  private nextQueueBeat = 0;
  private nextMatchCheck = 0;
  market = new Map<number, { name: string; listings: Listing[] }>();
  private vendorStocks = new Map<string, Item[]>();
  private vendorLevels = new Map<string, number>();
  pendingBuy: string | null = null;
  log: { text: string; at: number; time: number }[] = [];
  chat: ChatMessage[] = [];
  bubbles = new Map<number, { text: string; until: number }>();
  private nextChat = 0;
  toasts: Toast[] = [];
  bags = new Map<string, Bag>();
  disconnectedSince = performance.now() / 1000;
  private grabbing = new Map<string, number>();
  private scheduled: { at: number; run: () => void }[] = [];
  shout: { text: string; until: number } | null = null;
  connected = false;

  private nextPresence = 0;
  private nextPartyPresence = 0;
  private rooms = new Set<string>();
  private nextBossSync = 0;
  private nextBamSync = 0;
  private saveTimer: number | undefined;
  private deleted = false;

  constructor(
    uid: number,
    name: string,
    character: Character,
    relay: Relay,
    chatHistory: ChatLine[] = [],
    leaderboard: LeaderboardEntry[] = [],
  ) {
    this.uid = uid;
    this.name = cleanName(character.name) || name;
    this.c = character;
    this.relay = relay;
    leaderboard.forEach((entry) => this.recordLeaderboard(entry));
    this.seenRegions = new Set(character.seenRegions ?? ['town']);
    this.seenRegions.add(this.region.id);
    if (!isWalkable(this.x, this.y)) {
      this.x = SPAWN.x;
      this.y = SPAWN.y;
    }
    this.hp = maxHp(character);
    if (!character.tutorialDone) {
      this.tutorial = { step: 0, moved: 0, dummy: null };
      const camp = regionById('start');
      this.x = camp.x + camp.w / 2;
      this.y = camp.y + camp.h / 2;
    }
    GATES.forEach((gate) => {
      if (character.gates?.includes(gate.id)) return;
      const guardian = makeEnemy(
        gate.kind,
        gate.spawn.x,
        gate.spawn.y,
        gate.hp,
        gate.level,
        gate.region,
      );
      guardian.gate = gate.id;
      guardian.displayName = gate.guardianName;
      this.mobs.push(guardian);
    });
    REGIONS.forEach((region) => {
      mobSpawns(region.id).forEach((spawn) => {
        const mob = makeEnemy(
          spawn.kind,
          spawn.x,
          spawn.y,
          mobStats(spawn.kind, spawn.lvl).hp,
          spawn.lvl,
          region.id,
        );
        mob.origin = { x: spawn.x, y: spawn.y };
        this.mobs.push(mob);
      });
    });
    BAM_TYPES.forEach((def) => {
      const spot = def.lairs[Math.floor(Math.random() * def.lairs.length)];
      const bam = makeEnemy(
        'soldat',
        spot.x,
        spot.y,
        def.hp,
        def.level,
        def.region,
      );
      bam.id = `bam:${def.id}`;
      bam.bam = def;
      bam.displayName = def.name;
      if (def.flee) {
        bam.dead = true;
        bam.respawnAt = performance.now() / 1000 + def.respawn * rand(0.2, 1);
      }
      this.bams.push(bam);
    });
    relay.onMessage = (message) => this.receive(message);
    relay.onStatus = (connected) => {
      this.connected = connected;
      if (connected) this.announce();
      else this.disconnectedSince = performance.now() / 1000;
    };
    this.chat = chatHistory.map((line) => ({
      ...line,
      id: newId(),
      ch: line.ch ?? 'world',
      at: 0,
    }));
    relay.join(WORLD);
    relay.join(this.pingRoom);
    this.connected = relay.connected;
    if (this.connected) this.announce();
  }

  // Leaderboard ---------------------------------------------------------------

  private lbKey(
    entry: Pick<LeaderboardEntry, 'mode' | 'kind' | 'uid' | 'hard'>,
  ) {
    return `${entry.mode}:${entry.kind ?? '-'}${entry.hard ? '-hm' : ''}:${entry.uid}`;
  }

  private recordLeaderboard(entry: LeaderboardEntry) {
    const key = this.lbKey(entry);
    const old = this.leaderboard.get(key);
    const better =
      !old ||
      entry.mode === 'elo' ||
      (entry.mode === 'time' || entry.mode === 'race'
        ? entry.value < old.value
        : entry.value > old.value);
    if (!better) return false;
    this.leaderboard.set(key, entry);
    return true;
  }

  leaderboardTop(mode: LeaderboardMode, kind?: RaidKind, hard = false) {
    return [...this.leaderboard.values()]
      .filter(
        (entry) =>
          entry.mode === mode &&
          entry.kind === kind &&
          Boolean(entry.hard) === hard,
      )
      .sort((a, b) =>
        mode === 'time' || mode === 'race'
          ? a.value - b.value
          : b.value - a.value,
      );
  }

  personalBest(kind: RaidKind, mode: 'time' | 'dps', hard = false) {
    return this.leaderboard.get(this.lbKey({ mode, kind, uid: this.uid, hard }))
      ?.value;
  }

  get duelElo() {
    return this.c.elo ?? ELO_START;
  }

  private publishLeaderboard(entry: LeaderboardEntry) {
    if (!this.recordLeaderboard(entry)) return;
    this.relay.push(
      `lb-${entry.mode}${entry.kind ? `-${entry.kind}` : ''}${entry.hard ? '-hm' : ''}`,
      entry,
    );
    this.send(WORLD, { t: 'lb', entry });
  }

  private announce() {
    this.onlineSince = performance.now() / 1000;
    this.persist();
    this.send(WORLD, { t: 'ah_hello' });
    this.sendListings();
    this.shareParty();
  }

  destroy() {
    window.clearTimeout(this.saveTimer);
    if (!this.deleted) this.persist();
  }

  // Persistence and log ----------------------------------------------------

  private persist() {
    if (this.deleted) return;
    this.relay.set(this.c);
  }

  save() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.persist(), 500);
  }

  say(text: string, now = performance.now() / 1000) {
    this.log = [...this.log.slice(-49), { text, at: now, time: Date.now() }];
  }

  gain(item: Item, now: number, force = false) {
    if (!force && this.c.inventory.length >= INVENTORY_SIZE) {
      this.say(`Ryggsekken er full, ${item.name} ble liggende.`, now);
      return;
    }
    this.c.inventory.push(item);
    this.toasts = [
      ...this.toasts.slice(-2),
      {
        text: `Du fikk: ${item.name} · ${RARITY_NAMES[item.rarity]}`,
        rarity: item.rarity,
        until: now + 4,
      },
    ];
    this.say(`Du fikk ${item.name}!`, now);
  }

  private toastGold(gold: number, now: number) {
    this.toasts = [
      ...this.toasts.slice(-2),
      { text: `+${gold} gull`, rarity: null, until: now + 3 },
    ];
  }

  get maxHp() {
    return maxHp(this.c);
  }

  get region() {
    return regionAt(this.x, this.y);
  }

  hasSeen(regionId: RegionId) {
    return this.seenRegions.has(regionId);
  }

  isGateOpen(gateId: string) {
    return this.c.gates?.includes(gateId) ?? false;
  }

  private canWalk(x: number, y: number) {
    if (
      this.c.level < HJORT.unlockLevel &&
      !this.raid &&
      !this.duel &&
      regionAt(x, y).id === 'skumring'
    ) {
      const now = performance.now() / 1000;
      if (!this.areaPopup || this.areaPopup.until < now)
        this.areaPopup = {
          text: `Du må være nivå ${HJORT.unlockLevel} for å gå inn her`,
          until: now + 2.5,
        };
      return false;
    }
    return isWalkable(x, y);
  }

  get currentBam() {
    if (this.raid || this.duel) return null;
    return this.bams.find((bam) => bam.region === this.region.id) ?? null;
  }

  talk: { i: number; line: string; at: number; until: number } | null = null;
  private folkLag = new Map<number, number>();
  private folkTalks = 0;

  /** A town walker's spot; they stop and face you while you talk */
  folkAt(i: number) {
    const wall = Date.now() / 1000;
    const lag = this.folkLag.get(i) ?? 0;
    const talking = this.talk?.i === i && wall < this.talk.until;
    const spot = folkPath(i, (talking ? this.talk!.at : wall) - lag);
    if (!talking) return spot;
    return { ...spot, ang: Math.atan2(this.y - spot.y, this.x - spot.x) };
  }

  get nearbyFolk() {
    if (this.raid || this.duel || !isTown(this.x, this.y)) return null;
    const i = TOWN_FOLK.findIndex((_, n) => {
      const at = this.folkAt(n);
      return dist(this.x, this.y, at.x, at.y) < 80;
    });
    return i < 0 ? null : { i, name: TOWN_FOLK[i].name };
  }

  talkTo(i: number) {
    const folk = TOWN_FOLK[i];
    const wall = Date.now() / 1000;
    this.endTalk(wall);
    const line = folk.lines[this.folkTalks++ % folk.lines.length];
    this.talk = { i, line, at: wall, until: wall + 4 };
    this.say(`${folk.name}: ${line}`);
  }

  private endTalk(wall: number) {
    const talk = this.talk;
    if (!talk) return;
    const held = Math.min(wall, talk.until) - talk.at;
    this.folkLag.set(talk.i, (this.folkLag.get(talk.i) ?? 0) + held);
    this.talk = null;
  }

  get nearbyVillager() {
    if (this.raid || this.duel) return null;
    return (
      VILLAGERS.find(
        (villager) => dist(this.x, this.y, villager.x, villager.y) < 110,
      ) ?? null
    );
  }

  get nearbyAuction() {
    return (
      !this.raid &&
      !this.duel &&
      dist(this.x, this.y, AUCTION_HOUSE.x, AUCTION_HOUSE.y) < AUCTION_RADIUS
    );
  }

  private bamHostId(def: BamDef) {
    const ids = [
      ...(this.region.id === def.region ? [this.uid] : []),
      ...[...this.remotes.values()]
        .filter(
          (remote) =>
            remote.zone === WORLD &&
            regionAt(remote.x, remote.y).id === def.region,
        )
        .map((remote) => remote.id),
    ];
    return ids.length > 0 ? Math.min(...ids) : null;
  }

  protectedByBam(x: number, y: number) {
    const now = performance.now() / 1000;
    return this.bams.some(
      (bam) =>
        bam.bam &&
        !bam.dead &&
        (bam.engagedUntil ?? 0) > now &&
        dist(x, y, bam.x, bam.y) <= bam.bam.radius,
    );
  }

  setBlock(down: boolean, now: number) {
    if (down && now < this.noBlockUntil) return;
    if (down && !this.block) {
      if (this.blockEnergy < BLOCK_MIN_START) return;
      this.blockStartedAt = now;
    }
    this.block = down;
  }

  private stepBlockEnergy(dt: number, now: number) {
    if (this.block) {
      this.blockEnergy -= BLOCK_DRAIN * dt;
      this.blockRestAt = now + BLOCK_REGEN_DELAY;
      if (this.blockEnergy <= 0) {
        this.blockEnergy = 0;
        this.block = false;
        this.say('Tom for blokk-energi!', now);
      }
    } else if (now >= this.blockRestAt) {
      this.blockEnergy = Math.min(
        BLOCK_ENERGY,
        this.blockEnergy + BLOCK_REGEN * dt,
      );
    }
  }

  private myBlockStats(attackerLevel: number) {
    return blockStats(
      shieldPower(this.c.equipment.weapon) * (1 + this.mod('blockPower')),
      this.c.level,
      attackerLevel,
      this.maxHp,
    );
  }

  get inRaid() {
    return this.raid !== null;
  }

  ready(skill: SkillKey, now: number) {
    return now >= (this.cds[skill] ?? 0);
  }

  // Character actions --------------------------------------------------------

  equip(itemId: string) {
    if (equip(this.c, itemId)) {
      this.hp = Math.min(this.hp, this.maxHp);
      this.save();
    }
  }

  upgrade(item: Item, now = performance.now() / 1000, guaranteed = false) {
    if (!canUpgrade(item)) return null;
    const cost = upgradeCost(item);
    if (this.c.gold < cost) {
      this.say('Du har ikke nok gull.', now);
      return null;
    }
    const material = upgradeMaterials(item);
    let inventory = this.c.inventory;
    if (!guaranteed && material) {
      const next = consumeMaterial(inventory, material.kind, material.amount);
      if (!next) {
        this.say(
          `Du mangler ${material.amount} ${MATERIAL_NAMES[material.kind]}.`,
          now,
        );
        return null;
      }
      inventory = next;
    }
    let scrollIndex = -1;
    if (guaranteed) {
      scrollIndex = inventory.findIndex((entry) => entry.type === 'scroll');
      if (scrollIndex < 0) {
        this.say('Du har ingen Smedens skriftrull.', now);
        return null;
      }
    }
    if (guaranteed && item.rarity === 'divine') return null;
    const chance = guaranteed ? 100 : upgradeChance(item);
    const success = guaranteed || Math.random() * 100 < chance;
    this.c.gold -= cost;
    this.c.inventory = inventory;
    if (scrollIndex >= 0) {
      const scroll = this.c.inventory[scrollIndex];
      if ((scroll.amount ?? 1) > 1)
        this.c.inventory[scrollIndex] = {
          ...scroll,
          amount: (scroll.amount ?? 1) - 1,
        };
      else this.c.inventory.splice(scrollIndex, 1);
    }
    if (success) {
      applyUpgrade(item);
      item.fails = 0;
      this.say(`${item.name} ble +${item.upgrade}!`, now);
    } else {
      item.fails = (item.fails ?? 0) + 1;
      this.say(
        `${item.name} feilet (${chance}%). Neste forsøk får +${FAIL_STACK_BONUS * item.fails}%.`,
        now,
      );
    }
    this.save();
    return success;
  }

  ascend(item: Item, now = performance.now() / 1000) {
    if (!canAscend(item) || this.c.gold < ASCEND_COST.gold) return false;
    let inventory: Item[] | null = this.c.inventory;
    for (const kind of ['tindehjerte', 'himmelsplint'] as const) {
      inventory =
        inventory && consumeMaterial(inventory, kind, ASCEND_COST[kind]);
    }
    if (!inventory) {
      this.say('Du mangler materialer.', now);
      return false;
    }
    this.c.inventory = inventory;
    this.c.gold -= ASCEND_COST.gold;
    ascendItem(item);
    this.say(`${item.name} er opphøyd til Guddommelig!`, now);
    this.save();
    return true;
  }

  reroll(item: Item, now = performance.now() / 1000) {
    if (!canReroll(item)) return false;
    const cost = rerollCost(item);
    if (this.c.gold < cost) {
      this.say('Du har ikke nok gull.', now);
      return false;
    }
    this.c.gold -= cost;
    rerollItem(item);
    this.say(`Du rullet statsene på ${item.name} på nytt.`, now);
    this.save();
    return true;
  }

  discard(itemId: string) {
    const item = this.c.inventory.find((i) => i.id === itemId);
    if (!item) return;
    this.c.inventory = this.c.inventory.filter((i) => i.id !== itemId);
    this.say(`Du kastet ${item.name}.`);
    this.save();
  }

  unequip(slot: Exclude<Slot, 'weapon'>) {
    if (unequip(this.c, slot)) {
      this.hp = Math.min(this.hp, this.maxHp);
      this.save();
    } else {
      this.say('Ryggsekken er full.');
    }
  }

  customize(looks: Looks) {
    Object.assign(this.c, looks);
    this.save();
  }

  refreshVendor(villagerId?: string) {
    const villagers = villagerId
      ? VILLAGERS.filter((villager) => villager.id === villagerId)
      : VILLAGERS;
    villagers.forEach((villager) => {
      if (!isShopRole(villager.role)) return;
      const stock = this.vendorStocks.get(villager.id);
      if (
        this.vendorLevels.get(villager.id) === this.c.level &&
        stock?.length
      ) {
        return;
      }
      this.vendorStocks.set(
        villager.id,
        makeVendorStock(this.c.level, this.c.cls, villager.role),
      );
      this.vendorLevels.set(villager.id, this.c.level);
    });
  }

  getVendorStock(villagerId: string) {
    this.refreshVendor(villagerId);
    return this.vendorStocks.get(villagerId) ?? [];
  }

  buyVendor(villagerId: string, itemId: string) {
    const stock = this.getVendorStock(villagerId);
    const item = stock.find((i) => i.id === itemId);
    if (!item) return;
    if (item.level > this.c.level) {
      this.say('Du er for lav level for denne varen.');
      return;
    }
    const price = vendorBuyPrice(item);
    if (this.c.gold < price) {
      this.say('Du har ikke nok gull.');
      return;
    }
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.');
      return;
    }
    this.c.gold -= price;
    this.c.inventory.push(item);
    this.vendorStocks.set(
      villagerId,
      stock.filter((i) => i.id !== itemId),
    );
    this.say(`Du kjøpte ${item.name} for ${price} gull.`);
    this.save();
  }

  sellUnusable() {
    const junk = this.c.inventory.filter(
      (item) => isGear(item) && !canEquip(this.c, item),
    );
    if (!junk.length) return;
    const total = junk.reduce((sum, item) => sum + vendorSellPrice(item), 0);
    const ids = new Set(junk.map((item) => item.id));
    this.c.gold += total;
    this.c.inventory = this.c.inventory.filter((item) => !ids.has(item.id));
    this.toastGold(total, performance.now() / 1000);
    this.say(
      `Du solgte ${junk.length} ubrukelige gjenstander for ${total} gull.`,
    );
    this.save();
  }

  sellVendor(itemId: string) {
    const item = this.c.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const price = vendorSellPrice(item);
    this.c.gold += price;
    this.c.inventory = this.c.inventory.filter((i) => i.id !== itemId);
    this.toastGold(price, performance.now() / 1000);
    this.say(`Du solgte ${item.name} for ${price} gull.`);
    this.save();
  }

  sellAllVendor() {
    const junk = this.c.inventory.filter(isGear);
    if (junk.length === 0) return;
    const total = junk.reduce((sum, item) => sum + vendorSellPrice(item), 0);
    this.c.gold += total;
    this.c.inventory = this.c.inventory.filter((item) => !isGear(item));
    this.toastGold(total, performance.now() / 1000);
    this.say(`Du solgte ${junk.length} gjenstander for ${total} gull.`);
    this.save();
  }

  // Auction house -------------------------------------------------------------

  private sendListings() {
    this.send(WORLD, { t: 'ah_have', listings: this.c.listings });
  }

  listItem(itemId: string, price: number) {
    const item = this.c.inventory.find((i) => i.id === itemId);
    if (!item || !Number.isInteger(price) || price < 1 || price > 99999) return;
    if (this.c.listings.length >= MAX_LISTINGS) {
      this.say(`Du kan ha maks ${MAX_LISTINGS} ting ute samtidig.`);
      return;
    }
    this.c.inventory = this.c.inventory.filter((i) => i.id !== itemId);
    this.c.listings.push({ id: newId(), item, price });
    this.save();
    this.sendListings();
  }

  cancelListing(listingId: string) {
    const listing = this.c.listings.find((l) => l.id === listingId);
    if (!listing) return;
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.');
      return;
    }
    this.c.listings = this.c.listings.filter((l) => l.id !== listingId);
    this.c.inventory.push(listing.item);
    this.save();
    this.sendListings();
  }

  buy(sellerId: number, listingId: string) {
    const listing = this.market
      .get(sellerId)
      ?.listings.find((l) => l.id === listingId);
    if (!listing || this.pendingBuy) return;
    if (this.c.gold < listing.price) {
      this.say('Du har ikke nok gull.');
      return;
    }
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.');
      return;
    }
    this.pendingBuy = listingId;
    window.setTimeout(() => {
      if (this.pendingBuy === listingId) this.pendingBuy = null;
    }, 4000);
    this.send(WORLD, { t: 'ah_buy', to: sellerId, id: listingId });
  }

  private onBuyRequest(from: number, fromName: string, listingId: string) {
    const listing = this.c.listings.find((l) => l.id === listingId);
    if (!listing) return;
    this.c.listings = this.c.listings.filter((l) => l.id !== listingId);
    this.c.gold += listing.price;
    this.save();
    this.say(
      `${fromName} kjøpte ${listing.item.name} for ${listing.price} gull!`,
    );
    this.send(WORLD, { t: 'ah_sold', buyer: from, listing });
    this.sendListings();
  }

  private onSold(from: number, listing: Listing) {
    const seller = this.market.get(from);
    if (seller)
      seller.listings = seller.listings.filter((l) => l.id !== listing.id);
    if (this.pendingBuy !== listing.id) return;
    this.pendingBuy = null;
    this.c.gold = Math.max(0, this.c.gold - listing.price);
    this.gain(listing.item, performance.now() / 1000, true);
    this.save();
  }

  // Party -----------------------------------------------------------------

  private get me(): PartyMember {
    return { id: this.uid, name: this.name, cls: this.c.cls };
  }

  private shareParty() {
    if (this.party && this.party.leader === this.uid) {
      this.send(WORLD, { t: 'party', party: this.party });
    }
  }

  invite(uid: number) {
    if (this.party && this.party.leader !== this.uid) {
      this.say('Bare gruppelederen kan invitere.');
      return;
    }
    if (this.party && this.party.members.length >= PARTY_SIZE) {
      this.say('Gruppen er full.');
      return;
    }
    if (!this.party) {
      this.party = {
        id: `party-${newId()}`,
        leader: this.uid,
        members: [this.me],
      };
    }
    this.send(WORLD, { t: 'invite', to: uid, party: this.party.id });
    this.say(
      `Invitasjon sendt til ${this.remotes.get(uid)?.name ?? 'spilleren'}.`,
    );
  }

  acceptInvite(invite: Invite) {
    this.invites = this.invites.filter((i) => i !== invite);
    if (this.party) return;
    this.send(WORLD, {
      t: 'party_join',
      to: invite.from,
      party: invite.partyId,
      cls: this.c.cls,
    });
  }

  declineInvite(invite: Invite) {
    this.invites = this.invites.filter((i) => i !== invite);
    this.send(WORLD, { t: 'invite_no', to: invite.from });
  }

  leaveParty() {
    const party = this.party;
    if (!party) return;
    this.party = null;
    const rest = party.members.filter((m) => m.id !== this.uid);
    if (party.leader !== this.uid) {
      this.send(WORLD, { t: 'party_leave', to: party.leader });
    } else if (rest.length) {
      this.send(WORLD, {
        t: 'party',
        party: { ...party, leader: rest[0].id, members: rest },
      });
    }
    this.say('Du forlot gruppen.');
  }

  private removeFromParty(uid: number) {
    const party = this.party;
    if (!party || !party.members.some((m) => m.id === uid)) return;
    const rest = party.members.filter((m) => m.id !== uid);
    if (uid === party.leader) {
      this.party =
        rest.length > 1
          ? { ...party, leader: rest[0].id, members: rest }
          : null;
    } else {
      this.party = rest.length > 1 ? { ...party, members: rest } : null;
    }
    this.shareParty();
  }

  get raidGroup() {
    return this.party
      ? this.party.members
          .map((m) => m.id)
          .filter(
            (id) => id === this.uid || this.remotes.get(id)?.zone === WORLD,
          )
      : [this.uid];
  }

  /** Most players one group may bring: a raid's size, or one arena team */
  queueCap(kind: QueueKind, hard = false) {
    return isArenaKind(kind)
      ? ARENA_DEFS[kind].size
      : raidMaxPlayers(kind, hard);
  }

  queueName(kind: QueueKind) {
    return isArenaKind(kind) ? ARENA_DEFS[kind].name : RAID_DEFS[kind].name;
  }

  /** Players a full match needs: both arena teams, or a full raid */
  queueTotal(kind: QueueKind, hard = false) {
    return isArenaKind(kind)
      ? this.queueCap(kind) * 2
      : this.queueCap(kind, hard);
  }

  /** Up to 10 levels below the recommended range may join, so nobody gets carried from level 1 */
  raidMinLevel(kind: QueueKind, hard = false) {
    if (isArenaKind(kind)) return 1;
    const def = RAID_DEFS[kind];
    if (def.minLevel) return def.minLevel;
    if (hard) return HARD.level;
    return Math.max(1, def.recommended[0] - RAID_LEVEL_SLACK);
  }

  groupMeetsLevel(kind: QueueKind, hard = false) {
    const min = this.raidMinLevel(kind, hard);
    return this.raidGroup.every(
      (id) =>
        (id === this.uid ? this.c.level : (this.remotes.get(id)?.lvl ?? 0)) >=
        min,
    );
  }

  /** Hard mode's item level gate: everyone in the group needs this gear score */
  raidMinGear(kind: QueueKind, hard = false) {
    return !isArenaKind(kind) && hard
      ? (RAID_DEFS[kind].hard?.minGear ?? 0)
      : 0;
  }

  groupMeetsGear(kind: QueueKind, hard = false) {
    const min = this.raidMinGear(kind, hard);
    return this.raidGroup.every(
      (id) =>
        (id === this.uid
          ? gearScore(this.c)
          : (this.remotes.get(id)?.gl ?? 0)) >= min,
    );
  }

  canStartRaid(kind: QueueKind, hard = false) {
    return (
      this.groupMeetsLevel(kind, hard) &&
      !this.raid &&
      !this.duel &&
      !this.tutorial &&
      (!this.party || this.party.leader === this.uid) &&
      this.raidGroup.length <= this.queueCap(kind, hard)
    );
  }

  canQueue(kind: QueueKind, hard = false) {
    return this.groupMeetsLevel(kind, hard) && this.groupMeetsGear(kind, hard);
  }

  joinQueue(kind: QueueKind, hard = false) {
    if (!this.canStartRaid(kind, hard) || !this.canQueue(kind, hard)) return;
    this.myQueue = { kind, since: Date.now() / 1000, hard };
    this.nextQueueBeat = 0;
    this.nextMatchCheck = performance.now() / 1000 + 1;
  }

  leaveQueue() {
    if (!this.myQueue) return;
    this.myQueue = null;
    this.send(WORLD, { t: 'unqueue' });
  }

  private queueEntries(kind: QueueKind, hard = false) {
    const entries = [...this.queuers]
      .filter(([, entry]) => entry.kind === kind && entry.hard === hard)
      .map(([uid, entry]) => ({ uid, ...entry }));
    if (this.myQueue?.kind === kind && this.myQueue.hard === hard) {
      entries.push({
        uid: this.uid,
        kind,
        members: this.raidGroup,
        since: this.myQueue.since,
        seen: 0,
        hard,
      });
    }
    return entries.sort((a, b) => a.since - b.since);
  }

  queueCount(kind: QueueKind, hard = false) {
    return this.queueEntries(kind, hard).reduce(
      (n, e) => n + e.members.length,
      0,
    );
  }

  private stepQueue(now: number) {
    this.queuers.forEach((entry, uid) => {
      if (now - entry.seen > QUEUE_STALE) this.queuers.delete(uid);
    });
    const queue = this.myQueue;
    if (!queue) return;
    if (
      this.raid ||
      this.duel ||
      (this.party && this.party.leader !== this.uid)
    ) {
      this.myQueue = null;
      return;
    }
    if (now >= this.nextQueueBeat) {
      this.nextQueueBeat = now + QUEUE_BEAT;
      this.send(WORLD, {
        t: 'queue',
        kind: queue.kind,
        since: queue.since,
        members: this.raidGroup,
        hard: queue.hard,
      });
    }
    if (now < this.nextMatchCheck) return;
    this.nextMatchCheck = now + 1;
    const entries = this.queueEntries(queue.kind, queue.hard);
    if (Math.min(...entries.map((e) => e.uid)) !== this.uid) return;
    if (isArenaKind(queue.kind)) {
      this.matchArena(queue.kind, entries, now);
      return;
    }
    const max = raidMaxPlayers(queue.kind, queue.hard);
    const members: number[] = [];
    entries.forEach((entry) => {
      if (members.length + entry.members.length <= max)
        members.push(...entry.members);
    });
    const waited = Date.now() / 1000 - entries[0].since;
    const enough = Math.max(2, Math.ceil(max / 2));
    if (
      members.length >= max ||
      (members.length >= enough && waited >= QUEUE_PATIENCE)
    ) {
      const raidId = `raid-${newId()}`;
      this.send(WORLD, {
        t: 'match',
        raid: raidId,
        members,
        kind: queue.kind,
        hard: queue.hard,
      });
      this.onMatch(raidId, members, now, queue.kind, queue.hard);
    }
  }

  /** Splits whole groups into two even teams; shrinks to 2v2 after waiting */
  private matchArena(
    kind: ArenaKind,
    entries: { uid: number; members: number[]; since: number }[],
    now: number,
  ) {
    const size = ARENA_DEFS[kind].size;
    const waited = Date.now() / 1000 - entries[0].since;
    const groups = [...entries].sort(
      (a, b) => b.members.length - a.members.length || a.since - b.since,
    );
    const pack = (cap: number) => {
      const teams: [number[], number[]] = [[], []];
      groups.forEach((group) => {
        const order = teams[0].length <= teams[1].length ? [0, 1] : [1, 0];
        const t = order.find(
          (i) => teams[i].length + group.members.length <= cap,
        );
        if (t !== undefined) teams[t].push(...group.members);
      });
      return teams;
    };
    const smallest = waited >= QUEUE_PATIENCE ? 2 : size;
    for (let cap = size; cap >= smallest; cap--) {
      const teams = pack(cap);
      if (teams[0].length !== cap || teams[1].length !== cap) continue;
      const id = `arena-${newId()}`;
      const mode = ARENA_DEFS[kind].mode;
      this.send(WORLD, { t: 'arena_match', id, teams, mode });
      const members = teams.flat();
      [...this.queuers].forEach(([uid, entry]) => {
        if (entry.members.some((m) => members.includes(m)))
          this.queuers.delete(uid);
      });
      this.onDuel(id, teams, mode, now);
      return;
    }
  }

  // Arena shop ------------------------------------------------------------------

  get arenaPieces() {
    return [...Object.values(this.c.equipment), ...this.c.inventory].filter(
      (item): item is Item => !!item && item.set === 'arena',
    );
  }

  private arenaStock = new Map<string, Item>();

  /** The exact piece the shop sells for a slot at your current item level */
  arenaOffer(slot: ArmorSlot | 'weapon') {
    const key = `${slot}:${gearLevel(this.c.level)}`;
    let item = this.arenaStock.get(key);
    if (!item) {
      item =
        slot === 'weapon'
          ? makeArenaWeapon(CLASS_WEAPON[this.c.cls], this.c.level)
          : makeSetItem('arena', slot, this.c.level);
      this.arenaStock.set(key, item);
    }
    return item;
  }

  arenaPrice(slot: ArmorSlot | 'weapon') {
    return slot === 'weapon' ? HONOR_WEAPON : HONOR_PIECE;
  }

  buyArenaPiece(slot: ArmorSlot | 'weapon') {
    const now = performance.now() / 1000;
    const price = this.arenaPrice(slot);
    if ((this.c.honor ?? 0) < price) return;
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.', now);
      return;
    }
    const item = this.arenaOffer(slot);
    this.arenaStock.delete(`${slot}:${gearLevel(this.c.level)}`);
    this.c.honor = (this.c.honor ?? 0) - price;
    this.gain(item, now, true);
    this.say(`Du kjøpte ${item.name}.`, now);
    this.save();
  }

  canRelevel(item: Item) {
    return item.level < gearLevel(this.c.level);
  }

  relevelArenaPiece(id: string) {
    const item = this.arenaPieces.find((piece) => piece.id === id);
    if (!item || !this.canRelevel(item)) return;
    const cost = relevelCost(item, gearLevel(this.c.level));
    if ((this.c.honor ?? 0) < cost) return;
    this.c.honor = (this.c.honor ?? 0) - cost;
    relevelItem(item, this.c.level);
    this.hp = Math.min(this.hp, this.maxHp);
    this.say(`${item.name} er nå nivå ${item.level}.`);
    this.save();
  }

  // Duels --------------------------------------------------------------------

  get duelTarget() {
    if (this.raid || this.duel) return null;
    return (
      [...this.remotes.values()]
        .filter(
          (remote) =>
            remote.zone === WORLD &&
            !remote.dead &&
            dist(remote.x, remote.y, this.x, this.y) < DUEL_RANGE,
        )
        .sort(
          (a, b) =>
            dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y),
        )[0] ?? null
    );
  }

  challengeDuel(uid: number) {
    if (this.raid || this.duel || this.myQueue) return;
    const target = this.remotes.get(uid);
    if (!target || target.zone !== WORLD || target.dead) return;
    this.pendingDuel = {
      to: uid,
      until: performance.now() / 1000 + DUEL_INVITE_TTL,
    };
    this.send(WORLD, { t: 'duel_invite', to: uid });
    this.say(`Utfordret ${target.name} til duell.`);
  }

  challengeNearest() {
    const target = this.duelTarget;
    if (!target) {
      this.say('Ingen spiller i nærheten å utfordre.');
      return;
    }
    this.challengeDuel(target.id);
  }

  acceptDuel(invite: { from: number }) {
    this.duelInvites = this.duelInvites.filter((entry) => entry !== invite);
    if (this.raid || this.duel || this.myQueue) return;
    const now = performance.now() / 1000;
    const id = `duel-${newId()}`;
    const teams: [number[], number[]] = [
      [Math.min(this.uid, invite.from)],
      [Math.max(this.uid, invite.from)],
    ];
    this.send(WORLD, { t: 'duel_start', id, teams, mode: '1v1' });
    this.onDuel(id, teams, '1v1', now);
  }

  declineDuel(invite: { from: number }) {
    this.duelInvites = this.duelInvites.filter((entry) => entry !== invite);
    this.send(WORLD, { t: 'duel_decline', to: invite.from });
  }

  private teamIndex(id: number) {
    return this.duel?.teams[0].includes(id) ? 0 : 1;
  }

  /** Whether a player fights on your side right now */
  isAlly(id: number) {
    if (id === this.uid || this.raid) return true;
    if (this.duel)
      return this.duel.teams[this.teamIndex(this.uid)].includes(id);
    return !!this.party?.members.some((m) => m.id === id);
  }

  get allies() {
    return this.raidPlayers.filter((p) => this.isAlly(p.id));
  }

  get healerNearby() {
    return [...this.remotes.values()].some(
      (r) =>
        r.cls === 'healer' &&
        !r.dead &&
        r.zone === this.zone &&
        this.isAlly(r.id),
    );
  }

  /** Team members still standing: you, or remotes that are here and fresh */
  aliveIn(team: number[], now: number) {
    return team.filter((id) => {
      if (id === this.uid) return !this.dead;
      const remote = this.remotes.get(id);
      return (
        !!remote &&
        remote.zone === this.zone &&
        !remote.dead &&
        now - remote.seen <= STALE_AFTER
      );
    });
  }

  private onDuel(
    id: string,
    teams: [number[], number[]],
    mode: DuelMode,
    now: number,
  ) {
    const members = teams.flat();
    if (this.raid || this.duel || !members.includes(this.uid)) return;
    if (this.myQueue) this.leaveQueue();
    this.pendingDuel = null;
    this.duelInvites = [];
    this.send(WORLD, { t: 'away' });
    this.relay.join(id);
    this.zone = id;
    const mine = teams[0].includes(this.uid) ? 0 : 1;
    const names: Record<number, string> = {};
    members.forEach((m) => {
      names[m] =
        m === this.uid ? this.name : (this.remotes.get(m)?.name ?? 'spilleren');
    });
    const first = teams[1 - mine][0];
    this.duel = {
      id,
      mode,
      teams,
      names,
      opponent: { id: first, name: names[first] },
      host: Math.min(...members) === this.uid,
      startsAt: now + DUEL_COUNTDOWN,
      endAt: now + DUEL_TIME_LIMIT,
      state: 'countdown',
    };
    const team = [...teams[mine]].sort((a, b) => a - b);
    const side = mine === 0 ? -1 : 1;
    this.x = ARENA.x + side * (mode === '1v1' ? 220 : ARENA_RADIUS[mode] - 110);
    this.y = ARENA.y + (team.indexOf(this.uid) - (team.length - 1) / 2) * 70;
    this.hp = this.maxHp;
    this.dead = false;
    this.slowUntil = 0;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    this.areaPopup = null;
    this.say(
      mode === '1v1'
        ? `Duell mot ${names[first]}!`
        : `${this.duelName(mode)}: du er på ${mine === 0 ? 'rødt' : 'blått'} lag!`,
      now,
    );
  }

  duelName(mode: DuelMode) {
    return mode === '1v1' ? 'Duell' : `${mode}-arena`;
  }

  forfeitDuel() {
    const duel = this.duel;
    if (!duel) return;
    const now = performance.now() / 1000;
    if (duel.mode === '1v1') {
      this.finishDuel(false, now);
      return;
    }
    duel.state = 'over';
    this.settleRating(duel, false);
    this.send(this.zone, { t: 'away' });
    this.say(`Du forlot ${this.duelName(duel.mode)}.`, now);
    this.leaveDuel();
  }

  private ratingKey(mode: DuelMode) {
    return mode === '1v1' ? 'elo' : mode === '3v3' ? 'arena3' : 'arena5';
  }

  rating(mode: DuelMode) {
    return this.c[this.ratingKey(mode)] ?? ELO_START;
  }

  private ratingOf(id: number, mode: DuelMode) {
    const key = this.ratingKey(mode);
    const remote = this.remotes.get(id);
    const seen =
      key === 'elo'
        ? remote?.elo
        : key === 'arena3'
          ? remote?.ar3
          : remote?.ar5;
    return (
      seen ??
      this.leaderboard.get(this.lbKey({ mode: key, uid: id }))?.value ??
      ELO_START
    );
  }

  /** Elo against the enemy team's average rating */
  private settleRating(duel: Duel, won: boolean, forcedDelta?: number) {
    const key = this.ratingKey(duel.mode);
    const enemies = duel.teams[1 - this.teamIndex(this.uid)];
    const theirs =
      enemies.reduce((sum, id) => sum + this.ratingOf(id, duel.mode), 0) /
      Math.max(1, enemies.length);
    const mine = this.rating(duel.mode);
    const expected = 1 / (1 + Math.pow(10, (theirs - mine) / 400));
    const delta =
      forcedDelta ?? Math.round(ELO_K * (won ? 1 - expected : expected));
    const value = Math.max(0, won ? mine + delta : mine - delta);
    this.c[key] = value;
    this.save();
    this.publishLeaderboard({
      mode: key,
      value,
      name: this.name,
      uid: this.uid,
      at: Date.now(),
    });
    return delta;
  }

  /** Gold, XP and ærestegn for a finished duel or arena match */
  /** Paid at the enemy team's average level, so beating low levels pays little */
  private pvpReward(duel: Duel, result: 'win' | 'draw' | 'loss', now: number) {
    const mode = duel.mode;
    const share = result === 'win' ? 1 : result === 'draw' ? 0.5 : 1 / 3;
    const enemies = duel.teams[1 - this.teamIndex(this.uid)];
    const theirs =
      enemies.reduce(
        (sum, id) => sum + (this.remotes.get(id)?.lvl ?? this.c.level),
        0,
      ) / Math.max(1, enemies.length);
    const level = Math.max(1, Math.round(Math.min(this.c.level, theirs)));
    const gold = Math.round(mobGold(level)[1] * PVP_REWARD_GOLD * share);
    const xp = Math.round(mobXp(level, level) * PVP_REWARD_XP * share);
    const honor =
      mode === '1v1'
        ? result === 'win'
          ? 1
          : 0
        : result === 'win'
          ? 3
          : result === 'draw'
            ? 1
            : 0;
    this.c.gold += gold;
    this.toastGold(gold, now);
    if (grantXp(this.c, xp)) {
      this.hp = this.maxHp;
      this.say(`Nivå ${this.c.level}!`, now);
    }
    if (honor) this.c.honor = (this.c.honor ?? 0) + honor;
    this.say(
      `+${gold} gull, +${xp} XP${honor ? `, +${honor} ærestegn` : ''}`,
      now,
    );
    this.save();
  }

  private finishDuel(
    won: boolean,
    now: number,
    notify = true,
    forcedDelta?: number,
  ) {
    const duel = this.duel;
    if (!duel || duel.state === 'over') return;
    duel.state = 'over';
    const delta = this.settleRating(duel, won, forcedDelta);
    if (notify && duel.mode === '1v1') {
      this.send(this.zone, {
        t: 'duel_end',
        to: duel.opponent.id,
        won: !won,
        delta,
      });
    }
    const what =
      duel.mode === '1v1'
        ? `duellen mot ${duel.opponent.name}`
        : this.duelName(duel.mode);
    const unit = duel.mode === '1v1' ? 'Elo' : 'rating';
    this.say(
      won
        ? `Du vant ${what}! +${delta} ${unit}`
        : `Du tapte ${what}. -${delta} ${unit}`,
      now,
    );
    this.pvpReward(duel, won ? 'win' : 'loss', now);
    this.leaveDuel();
  }

  private duelDraw(now: number, notify = true) {
    const duel = this.duel;
    if (!duel || duel.state === 'over') return;
    duel.state = 'over';
    if (notify && duel.mode === '1v1') {
      this.send(this.zone, {
        t: 'duel_end',
        to: duel.opponent.id,
        draw: true,
      });
    }
    this.say(`${this.duelName(duel.mode)} endte uavgjort.`, now);
    this.pvpReward(duel, 'draw', now);
    this.leaveDuel();
  }

  private leaveDuel() {
    const duel = this.duel;
    if (!duel) return;
    this.relay.leave(duel.id);
    this.duel = null;
    this.zone = WORLD;
    this.x = SPAWN.x;
    this.y = SPAWN.y;
    this.lastRegion = this.region.id;
    this.areaPopup = null;
    this.hp = this.maxHp;
    this.dead = false;
    this.slowUntil = 0;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    this.ticks = [];
    this.procs.clear();
    this.shield = { hp: 0, until: 0 };
    this.cleanse();
    [...this.remotes.values()]
      .filter((remote) => remote.zone !== WORLD)
      .forEach((remote) => this.remotes.delete(remote.id));
    this.announce();
  }

  private stepDuel(now: number) {
    this.duelInvites = this.duelInvites.filter((invite) => now < invite.until);
    if (this.pendingDuel && now > this.pendingDuel.until)
      this.pendingDuel = null;
    const duel = this.duel;
    if (!duel) return;
    if (duel.state === 'countdown' && now >= duel.startsAt) {
      duel.state = 'fight';
      this.say(
        duel.mode === '1v1' ? 'Duellen starter!' : 'Kampen starter!',
        now,
      );
    }
    if (duel.mode !== '1v1') {
      this.stepTeamDuel(duel, now);
      return;
    }
    const opponent = this.remotes.get(duel.opponent.id);
    if (
      now > duel.startsAt + DUEL_COUNTDOWN &&
      (!opponent || now - opponent.seen > STALE_AFTER)
    ) {
      this.finishDuel(true, now, false);
      return;
    }
    if (now >= duel.endAt) this.duelDraw(now);
  }

  /** The lowest uid still here decides how a team match ends */
  private stepTeamDuel(duel: Duel, now: number) {
    if (duel.state !== 'fight' || now < duel.startsAt + DUEL_COUNTDOWN) return;
    if (now >= duel.endAt + 6) {
      this.duelDraw(now, false);
      return;
    }
    const present = duel.teams.flat().filter((id) => {
      if (id === this.uid) return true;
      const remote = this.remotes.get(id);
      return (
        !!remote &&
        remote.zone === this.zone &&
        now - remote.seen <= STALE_AFTER
      );
    });
    if (Math.min(...present) !== this.uid) return;
    const alive = duel.teams.map((team) => this.aliveIn(team, now));
    const health = (team: number[]) =>
      team.reduce((sum, id) => {
        if (id === this.uid) return sum + this.hp / this.maxHp;
        const remote = this.remotes.get(id);
        return sum + (remote ? remote.hp / Math.max(1, remote.maxHp) : 0);
      }, 0);
    let winner: number | null = null;
    if (!alive[0].length || !alive[1].length) {
      winner = alive[0].length ? 0 : alive[1].length ? 1 : -1;
    } else if (now >= duel.endAt) {
      if (alive[0].length !== alive[1].length) {
        winner = alive[0].length > alive[1].length ? 0 : 1;
      } else {
        const hp = alive.map(health);
        winner = Math.abs(hp[0] - hp[1]) < 0.01 ? -1 : hp[0] > hp[1] ? 0 : 1;
      }
    }
    if (winner === null) return;
    this.send(this.zone, { t: 'duel_end', team: true, winner });
    if (winner < 0) this.duelDraw(now, false);
    else this.finishDuel(this.teamIndex(this.uid) === winner, now, false);
  }

  startRaid(now: number, kind: RaidKind = 'abakua', hard = false) {
    hard = hard || Boolean(RAID_DEFS[kind].hardOnly);
    if (!this.canStartRaid(kind, hard)) return;
    const members = this.raidGroup;
    const raidId = `raid-${newId()}`;
    if (members.length > 1) {
      this.send(WORLD, { t: 'match', raid: raidId, members, kind, hard });
    }
    this.onMatch(raidId, members, now, kind, hard);
  }

  private onMatch(
    raidId: string,
    members: number[],
    now: number,
    kind: RaidKind = 'abakua',
    hard = false,
  ) {
    if (!members.includes(this.uid) || this.raid) return;
    hard = Boolean(RAID_DEFS[kind].hard) && hard;
    if (members.length > raidMaxPlayers(kind, hard)) return;
    if (this.myQueue) this.leaveQueue();
    this.send(WORLD, { t: 'away' });
    this.relay.join(raidId);
    this.zone = raidId;
    const slot = [...members].sort((a, b) => a - b).indexOf(this.uid);
    const rowWidth = Math.min(900, 60 * members.length);
    const spacing = rowWidth / Math.max(1, members.length - 1);
    this.x = ARENA.x - rowWidth / 2 + slot * spacing;
    this.y = ARENA.y + 330;
    this.hp = this.maxHp;
    this.dead = false;
    this.slowUntil = 0;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    this.raid = {
      id: raidId,
      kind,
      hard,
      hm: hard ? makeHm() : undefined,
      members,
      host: Math.min(...members),
      state: 'countdown',
      countdownUntil: now + 8,
      started: 0,
      endAt: 0,
      boss: makeBoss(kind, hard, hard),
      adds: [],
      rewarded: false,
      arenaR: ARENA.r,
      shrinksDone: [],
      toxicZones: [],
      terrain: [],
      damage: {},
      share: null,
      ...bossState(kind, now),
    };
    if (kind === 'bakeri') this.raid.boss.displayName = BAKERI.bosses[0];
    if (isDragonRaid(kind) && !hard) this.startDragons(this.raid, now);
    if (kind === 'redet') this.raid.arenaR = LEDGE_R;
    if (kind === 'bakeri' && this.raid.hm) this.raid.hm.room = 'main';
    this.areaPopup = null;
    this.say(
      hard
        ? `${this.raid.boss.displayName} vokter inngangen…`
        : isDragonRaid(kind)
          ? 'Fire drager våkner! Del dere og håndter mekanikken!'
          : kind === 'mecha'
            ? 'Mecha-Abakua aktiveres… Del dere og følg instruksene!'
            : kind === 'troll'
              ? 'Trollkongen våkner i hulen…'
              : kind === 'bakeri'
                ? 'Det lukter pepperkaker…'
                : kind === 'hjort'
                  ? 'Nordlyset danser over hallen…'
                  : 'Gruppen er klar! Ond Abakua venter…',
      now,
    );
  }

  /** After a wipe the group lands together outside, by the Raidmester */
  leaveRaid(outside = false) {
    if (!this.raid) return;
    const group = this.raidPlayers.map((p) => p.id).sort((a, b) => a - b);
    this.scheduled = [];
    this.ticks = [];
    this.procs.clear();
    this.shield = { hp: 0, until: 0 };
    this.cleanse();
    this.bleedStacks = 0;
    this.bleedUntil = 0;
    this.relay.leave(this.raid.id);
    this.raid = null;
    this.zone = WORLD;
    const master = VILLAGERS.find((v) => v.role === 'raids');
    const slot = group.indexOf(this.uid) - (group.length - 1) / 2;
    this.x = outside && master ? master.x + slot * 40 : SPAWN.x;
    this.y = outside && master ? master.y + 80 : SPAWN.y;
    if (outside)
      this.say('Gruppen ble slått ut. Dere er tilbake hos Raidmesteren.');
    this.lastRegion = this.region.id;
    this.areaPopup = null;
    this.hp = this.maxHp;
    this.dead = false;
    this.slowUntil = 0;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    [...this.remotes.values()]
      .filter((r) => r.zone !== WORLD)
      .forEach((r) => this.remotes.delete(r.id));
    this.announce();
  }

  // Networking ----------------------------------------------------------------

  sendChat(ch: ChatChannel, text: string) {
    const now = performance.now() / 1000;
    const clean = text.trim().slice(0, CHAT_MAX);
    if (!clean || now < this.nextChat) return;
    if (import.meta.env.DEV && clean.startsWith('/test')) {
      this.testSetup(Number(clean.split(' ')[1]) || 40, now);
      return;
    }
    if (ch === 'party' && !this.party) {
      this.say('Du er ikke i en gruppe.', now);
      return;
    }
    this.nextChat = now + CHAT_COOLDOWN;
    if (ch === 'world')
      this.relay.push('chat', { text: clean, nick: this.name, at: Date.now() });
    this.send(WORLD, {
      t: 'chat',
      ch,
      text: clean,
      party: this.party?.id,
    });
    this.addChat(ch, this.uid, this.name, clean, now);
  }

  private testSetup(level: number, now: number) {
    const lvl = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
    this.c.level = lvl;
    this.c.xp = 0;
    this.c.gold = Math.max(this.c.gold, 50000);
    this.c.equipment.weapon = makeWeapon(CLASS_WEAPON[this.c.cls], 'epic', lvl);
    ARMOR_SLOTS.forEach((slot) => {
      this.c.equipment[slot] = makeSetItem(setForLevel(lvl), slot, lvl);
    });
    this.hp = this.maxHp;
    this.save();
    this.say(`Testoppsett: nivå ${lvl}, episk våpen og settrustning.`, now);
  }

  private addChat(
    ch: ChatChannel,
    from: number,
    name: string,
    text: string,
    now: number,
  ) {
    this.chat = [
      ...this.chat.slice(-(CHAT_HISTORY - 1)),
      { id: newId(), ch, from, name, text, at: now, time: Date.now() },
    ];
    this.bubbles.set(from, { text, until: now + 5 });
  }

  private send(room: string, data: RelayMessage['data']) {
    this.relay.send(room, { ...data, nick: this.name });
  }

  /** Deletes the active character; another one of the player's characters takes its place */
  deleteCharacter() {
    this.deleted = true;
    window.clearTimeout(this.saveTimer);
    const others = this.c.alts ?? [];
    const next = others.length
      ? activate(
          [
            {
              ...others[0],
              gold: this.c.gold,
              honor: this.c.honor,
              bank: this.c.bank,
            },
            ...others.slice(1),
          ],
          0,
        )
      : null;
    this.relay.set(next);
    return next;
  }

  /** Null until a full heartbeat round has passed, so the count isn't a guess */
  get onlineCount() {
    const now = performance.now() / 1000;
    if (!this.connected || now - this.onlineSince < ONLINE_BEAT * 1.2)
      return null;
    this.online.forEach(({ at }, uid) => {
      if (now - at > ONLINE_BEAT * 2.5) this.online.delete(uid);
    });
    return this.online.size + (this.online.has(this.uid) ? 0 : 1);
  }

  /** Everyone online anywhere, from the heartbeat every player sends */
  get onlinePlayers() {
    const now = performance.now() / 1000;
    return [...this.online.entries()]
      .filter(([uid, p]) => uid !== this.uid && now - p.at < ONLINE_BEAT * 2.5)
      .map(([id, p]) => ({ id, ...p, ...this.remotes.get(id) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private get pingRoom() {
    return `ping-${this.uid}`;
  }

  /** Leaves everything so other players stop seeing you right away */
  goodbye() {
    this.leaveRaid();
    this.send(WORLD, { t: 'bye' });
    this.relay.leaveAll();
  }

  private receive({ room, from, name: account, data }: RelayMessage) {
    const now = performance.now() / 1000;
    if (data.t === 'ping') {
      if (room === this.pingRoom && from === this.uid)
        this.ping = (now - num(data.at)) * 1000;
      return;
    }
    const name = cleanName(data.nick) || account;
    if (data.t === 'chat' && room === WORLD) {
      const ch: ChatChannel = data.ch === 'party' ? 'party' : 'world';
      const text = String(data.text ?? '').slice(0, CHAT_MAX);
      const party = this.party;
      const inMyParty =
        party !== null &&
        party.id === data.party &&
        party.members.some((m) => m.id === from);
      if (text && (ch === 'world' || inMyParty))
        this.addChat(ch, from, name, text, now);
      return;
    }
    switch (data.t) {
      case 'bless':
        if (
          room === this.zone &&
          Array.isArray(data.to) &&
          data.to.includes(this.uid) &&
          !this.dead
        ) {
          this.blessUntil = Math.max(this.blessUntil, now + num(data.dur));
          this.blessPower = num(data.power, BLESS_BONUS - 1);
          this.blessArmor = num(data.armor);
          if (data.untargetable !== true) {
            this.fx.push({
              kind: 'bless',
              x: this.x,
              y: this.y,
              at: now,
              r: 40,
            });
          }
        }
        break;
      case 'avalanche':
        if (room === this.zone && from !== this.uid) {
          this.fx.push({
            kind: 'avalanche',
            x: num(data.x),
            y: num(data.y),
            at: now,
            a: num(data.a),
          });
        }
        break;
      case 'fx': {
        const fx = data.fx as Partial<Fx> | undefined;
        if (
          room !== this.zone ||
          from === this.uid ||
          !fx ||
          typeof fx.kind !== 'string' ||
          !SHARED_FX.has(fx.kind)
        )
          break;
        const opt = (value: unknown) =>
          typeof value === 'number' && Number.isFinite(value)
            ? value
            : undefined;
        this.fx.push({
          kind: fx.kind,
          x: num(fx.x),
          y: num(fx.y),
          at: now,
          a: opt(fx.a),
          r: opt(fx.r),
          arc: opt(fx.arc),
          tx: opt(fx.tx),
          ty: opt(fx.ty),
          dur: Math.min(10, opt(fx.dur) ?? 1.2),
          pts: Array.isArray(fx.pts)
            ? fx.pts.filter((n) => typeof n === 'number').slice(0, 16)
            : undefined,
        });
        break;
      }
      case 'smoke':
        if (room === this.zone && from !== this.uid) {
          this.fx.push({
            kind: 'smoke',
            x: num(data.x),
            y: num(data.y),
            at: now,
            r: SMOKE_R,
          });
        }
        break;
      case 'p': {
        const view = data.v as PlayerView;
        const existing = this.remotes.get(from);
        const zone =
          typeof view.zone === 'string'
            ? view.zone
            : room === WORLD || room.startsWith('w-')
              ? WORLD
              : room;
        this.remotes.set(from, {
          ...view,
          id: from,
          name,
          x: existing?.zone === zone ? existing.x : num(view.x),
          y: existing?.zone === zone ? existing.y : num(view.y),
          tx: num(view.x),
          ty: num(view.y),
          ...(existing?.zone === zone
            ? (() => {
                const elapsed = Math.max(0.05, now - existing.seen);
                return {
                  vx: clamp((num(view.x) - existing.tx) / elapsed, -900, 900),
                  vy: clamp((num(view.y) - existing.ty) / elapsed, -900, 900),
                };
              })()
            : {}),
          seen: now,
          zone,
        });
        break;
      }
      case 'queue':
        if (
          typeof data.kind === 'string' &&
          (data.kind in RAID_DEFS || isArenaKind(data.kind))
        ) {
          this.queuers.set(from, {
            kind: data.kind as QueueKind,
            hard: Boolean(data.hard),
            members: Array.isArray(data.members)
              ? (data.members as unknown[]).filter(
                  (m): m is number => typeof m === 'number',
                )
              : [from],
            since: num(data.since, Date.now() / 1000),
            seen: now,
          });
        }
        break;
      case 'unqueue':
        this.queuers.delete(from);
        break;
      case 'expose':
      case 'weak':
      case 'frostbite': {
        if (from === this.uid || !Array.isArray(data.ids)) break;
        const ids = data.ids as string[];
        const until = now + Math.min(20, num(data.for));
        const power = Math.min(0.5, num(data.power, EXPOSE_BONUS));
        [...this.enemies, ...this.bams]
          .filter((e) => ids.includes(e.id))
          .forEach((e) =>
            this.markEnemy(
              e,
              data.t as 'expose' | 'weak' | 'frostbite',
              until,
              power,
            ),
          );
        break;
      }
      case 'buff':
        if (
          room === this.zone &&
          Array.isArray(data.to) &&
          data.to.includes(this.uid) &&
          data.mods &&
          typeof data.mods === 'object'
        ) {
          const extra: Mods = {};
          (['dmg', 'dr', 'haste', 'speed', 'regen'] as const).forEach((key) => {
            const value = (data.mods as Record<string, unknown>)[key];
            if (typeof value === 'number') {
              const cap = key === 'haste' ? 50 : 0.5;
              extra[key] = clamp(value, -cap, cap);
            }
          });
          const time = Math.min(15, num(data.for));
          this.applyBuff(
            `buff:${from}:${String(data.k)}`,
            extra,
            time,
            now,
            Math.min(
              this.maxHp,
              this.maxHp * Math.min(0.5, num(data.shield)) + num(data.shieldHp),
            ),
            data.untargetable === true && time <= 2,
          );
          this.fx.push({ kind: 'bless', x: this.x, y: this.y, at: now, r: 40 });
        }
        break;
      case 'here':
        if (num(data.v) > GAME_VERSION) this.outdated = true;
        if (room === WORLD)
          this.online.set(from, {
            at: now,
            name: cleanName(data.nick) || 'Spiller',
            cls: (['damage', 'tank', 'healer'] as Cls[]).includes(
              data.cls as Cls,
            )
              ? (data.cls as Cls)
              : 'damage',
            lvl: num(data.lvl, 1),
            gl: num(data.gl),
          });
        break;
      case 'away':
      case 'bye':
        if (data.t === 'bye') this.online.delete(from);
        this.queuers.delete(from);
        if (room === WORLD) {
          if (data.t === 'bye') {
            this.removeFromParty(from);
            this.invites = this.invites.filter((i) => i.from !== from);
            this.market.delete(from);
            [...this.bags.values()]
              .filter((bag) => bag.owner === from)
              .forEach((bag) => this.bags.delete(bag.id));
          }
        }
        if (this.remotes.get(from)?.zone === room) this.remotes.delete(from);
        break;
      case 'ah_hello':
        this.sendListings();
        this.shareParty();
        this.bags.forEach((bag) => {
          if (bag.owner === this.uid) {
            this.send(WORLD, { t: 'bag', bag, ttl: bag.expires - now });
          }
        });
        break;
      case 'pvp': {
        const inDuel =
          this.duel !== null &&
          room === this.duel.id &&
          this.duel.teams.flat().includes(from) &&
          !this.isAlly(from) &&
          this.duel.state === 'fight';
        if (
          data.to === this.uid &&
          (inDuel ||
            (!this.raid &&
              !this.duel &&
              inWild(this.x, this.y) &&
              !this.protectedByBam(this.x, this.y)))
        ) {
          const attacker = this.remotes.get(from);
          this.hurtMe(
            num(data.v),
            attacker?.x ?? this.x,
            attacker?.y ?? this.y,
            now,
            false,
            { id: from, name },
            attacker?.lvl ?? this.c.level,
          );
        }
        break;
      }
      case 'killed':
        if (data.to === this.uid) this.say(`Du slo ut ${name}!`, now);
        break;
      case 'duel_invite':
        if (data.to !== this.uid || this.raid || this.duel) {
          this.send(WORLD, { t: 'duel_decline', to: from });
          break;
        }
        if (!this.duelInvites.some((invite) => invite.from === from)) {
          this.duelInvites = [
            ...this.duelInvites,
            { from, name, until: now + DUEL_INVITE_TTL },
          ];
        }
        break;
      case 'duel_decline':
        if (data.to === this.uid) {
          this.pendingDuel = null;
          this.say(`${name} takket nei til duell.`, now);
        }
        break;
      case 'duel_start':
        if (Array.isArray(data.teams)) {
          this.onDuel(
            String(data.id),
            data.teams as [number[], number[]],
            '1v1',
            now,
          );
        }
        break;
      case 'arena_match': {
        const mode = data.mode === '5v5' ? '5v5' : '3v3';
        if (Array.isArray(data.teams) && data.teams.length === 2) {
          const members = (data.teams as number[][]).flat();
          [...this.queuers].forEach(([uid, entry]) => {
            if (entry.members.some((m) => members.includes(m)))
              this.queuers.delete(uid);
          });
          this.onDuel(
            String(data.id),
            data.teams as [number[], number[]],
            mode,
            now,
          );
        }
        break;
      }
      case 'duel_end':
        if (data.team === true) {
          if (!this.duel || room !== this.duel.id) break;
          const winner = num(data.winner, -1);
          if (winner < 0) this.duelDraw(now, false);
          else this.finishDuel(this.teamIndex(this.uid) === winner, now, false);
          break;
        }
        if (data.to !== this.uid) break;
        if (data.draw) {
          this.duelDraw(now, false);
        } else {
          this.finishDuel(
            Boolean(data.won),
            now,
            false,
            typeof data.delta === 'number' ? data.delta : undefined,
          );
        }
        break;
      case 'lb': {
        const entry = data.entry as LeaderboardEntry | undefined;
        if (
          entry &&
          typeof entry.uid === 'number' &&
          ['elo', 'time', 'dps', 'arena3', 'arena5', 'race'].includes(
            entry.mode,
          )
        )
          this.recordLeaderboard(entry);
        break;
      }
      case 'bag': {
        const bag = data.bag as Bag;
        this.bags.set(bag.id, {
          ...bag,
          owner: from,
          expires: now + num(data.ttl),
        });
        break;
      }
      case 'bag_gone':
        this.bags.delete(String(data.id));
        break;
      case 'grab': {
        const bag = this.bags.get(String(data.id));
        if (data.to === this.uid && bag && bag.owner === this.uid) {
          this.bags.delete(bag.id);
          this.send(WORLD, { t: 'bag_taken', id: bag.id, by: from });
        }
        break;
      }
      case 'bag_taken': {
        const bag = this.bags.get(String(data.id));
        this.bags.delete(String(data.id));
        if (bag && data.by === this.uid) this.claimBag(bag, now);
        break;
      }
      case 'ah_have':
        this.market.set(from, {
          name,
          listings: Array.isArray(data.listings)
            ? (data.listings as Listing[])
            : [],
        });
        break;
      case 'ah_buy':
        if (data.to === this.uid)
          this.onBuyRequest(from, name, String(data.id));
        break;
      case 'ah_sold':
        if (data.buyer === this.uid) this.onSold(from, data.listing as Listing);
        else {
          const seller = this.market.get(from);
          const sold = data.listing as Listing;
          if (seller)
            seller.listings = seller.listings.filter((l) => l.id !== sold.id);
        }
        break;
      case 'inspect':
        if (data.to === this.uid)
          this.send(WORLD, {
            t: 'outfit',
            to: from,
            cls: this.c.cls,
            lvl: this.c.level,
            gl: gearScore(this.c),
            equipment: this.c.equipment,
          });
        break;
      case 'outfit':
        if (data.to === this.uid && this.inspected?.uid === from) {
          const equipment =
            data.equipment && typeof data.equipment === 'object'
              ? (data.equipment as Record<string, unknown>)
              : {};
          this.inspected = {
            ...this.inspected,
            name,
            cls: (['damage', 'tank', 'healer'] as Cls[]).includes(
              data.cls as Cls,
            )
              ? (data.cls as Cls)
              : this.inspected.cls,
            lvl: num(data.lvl, 1),
            gl: num(data.gl),
            equipment: Object.fromEntries(
              SLOTS.map((slot) => [slot, inspectItem(equipment[slot])]),
            ) as Record<Slot, Item | null>,
          };
        }
        break;
      case 'invite':
        if (data.to !== this.uid) break;
        if (this.party) {
          this.send(WORLD, { t: 'invite_no', to: from, busy: true });
        } else if (!this.invites.some((i) => i.from === from)) {
          this.invites = [
            ...this.invites,
            { from, name, partyId: String(data.party) },
          ];
        }
        break;
      case 'invite_no':
        if (data.to === this.uid) {
          this.say(
            data.busy
              ? `${name} er allerede i en gruppe.`
              : `${name} takket nei.`,
            now,
          );
        }
        break;
      case 'party_join': {
        const party = this.party;
        if (data.to !== this.uid || !party || party.leader !== this.uid) break;
        if (party.id !== data.party || party.members.length >= PARTY_SIZE)
          break;
        if (!party.members.some((m) => m.id === from)) {
          this.party = {
            ...party,
            members: [
              ...party.members,
              { id: from, name, cls: data.cls as Cls },
            ],
          };
          this.say(`${name} ble med i gruppen.`, now);
          this.shareParty();
        }
        break;
      }
      case 'party_leave':
        if (data.to === this.uid) {
          this.removeFromParty(from);
          this.say(`${name} forlot gruppen.`, now);
        }
        break;
      case 'party': {
        const party = data.party as Party;
        if (party.members.some((m) => m.id === this.uid)) {
          this.party = party.members.length > 1 ? party : null;
        } else if (this.party?.id === party.id) {
          this.party = null;
          this.say('Du er ikke lenger i gruppen.', now);
        }
        break;
      }
      case 'match':
        if (Array.isArray(data.members)) {
          const members = data.members as number[];
          [...this.queuers].forEach(([uid, entry]) => {
            if (entry.members.some((m) => members.includes(m)))
              this.queuers.delete(uid);
          });
          this.onMatch(
            String(data.raid),
            members,
            now,
            typeof data.kind === 'string' && data.kind in RAID_DEFS
              ? (data.kind as RaidKind)
              : 'abakua',
            Boolean(data.hard),
          );
        }
        break;
      case 'bam_state': {
        if (from === this.uid) break;
        const bam = this.bams.find((b) => b.id === String(data.id));
        if (!bam) break;
        bam.x = num(data.x, bam.x);
        bam.y = num(data.y, bam.y);
        bam.tx = bam.x;
        bam.ty = bam.y;
        bam.ang = num(data.ang, bam.ang);
        bam.hp = num(data.hp, bam.hp);
        bam.maxHp = num(data.maxHp, bam.maxHp);
        if (bam.bam?.flee && bam.dead && !data.dead)
          this.say(`${bam.bam.name} er sett i Villmarka!`, now);
        bam.dead = Boolean(data.dead);
        bam.respawnAt = now + num(data.respawnIn);
        bam.engagedUntil = now + num(data.engagedIn);
        bam.damage =
          data.damage && typeof data.damage === 'object'
            ? (data.damage as Record<number, number>)
            : undefined;
        bam.engagedAt = bam.damage ? now - num(data.fight) : undefined;
        break;
      }
      case 'bam_hit': {
        if (from === this.uid) break;
        const bam = this.bams.find((b) => b.id === String(data.id));
        if (!bam?.bam || bam.dead) break;
        if (this.bamHostId(bam.bam) !== this.uid) break;
        bam.hp -= num(data.v);
        this.bamDamage(bam, from, num(data.v), now);
        bam.threat.set(from, (bam.threat.get(from) ?? 0) + num(data.v));
        bam.engagedUntil = now + 5;
        if (bam.hp <= 0) this.killBam(bam, now);
        break;
      }
      case 'bam_tele':
        if (from === this.uid) break;
        this.tele.push({
          ...(data.tele as Telegraph),
          start: now + num(data.delay),
          end: now + num(data.delay) + num(data.windup),
        });
        break;
      case 'bam_died': {
        if (from === this.uid) break;
        const bam = this.bams.find((b) => b.id === String(data.id));
        if (!bam?.bam) break;
        bam.dead = true;
        bam.hp = 0;
        bam.respawnAt = now + num(data.respawnIn);
        bam.engagedUntil = 0;
        const contributors = Array.isArray(data.contributors)
          ? (data.contributors as number[])
          : [];
        if (contributors.includes(this.uid))
          this.rewardBam(
            bam.bam,
            now,
            typeof data.scrollFor === 'number' ? data.scrollFor : null,
            typeof data.charmFor === 'number' ? data.charmFor : null,
          );
        break;
      }
      default:
        if (this.raid && room === this.raid.id)
          this.receiveRaid(from, data, now);
        else if (
          this.duel &&
          room === this.duel.id &&
          this.isAlly(from) &&
          (data.t === 'heal' || data.t === 'revive')
        )
          this.receiveHelp(data, now);
    }
  }

  /** Heals and revives from allies, in raids and team arenas */
  private receiveHelp(data: RelayMessage['data'], now: number) {
    if (data.t === 'heal' && data.to === this.uid && !this.dead) {
      this.hp = Math.min(this.maxHp, this.hp + num(data.v));
      this.cleanse();
      this.fx.push({
        kind: data.crit === true ? 'healcrit' : 'heal',
        x: this.x,
        y: this.y - 30,
        at: now,
        v: num(data.v),
      });
    }
    if (data.t === 'revive' && data.to === this.uid && this.dead) {
      this.dead = false;
      this.hp = this.maxHp * Math.min(1, num(data.hp, 0.5));
      this.slowUntil = 0;
      this.say('Du ble gjenopplivet!', now);
    }
  }

  private receiveRaid(from: number, data: RelayMessage['data'], now: number) {
    const raid = this.raid!;
    const isHost = raid.host === this.uid;
    switch (data.t) {
      case 'b':
        if (from === raid.host && !isHost) this.applyBossSync(raid, data, now);
        break;
      case 'tele':
        this.tele.push({
          ...(data.tele as Telegraph),
          start: now + num(data.delay),
          end: now + num(data.delay) + num(data.windup),
        });
        break;
      case 'hit':
        if (isHost)
          this.applyRaidHit(
            String(data.id),
            num(data.v),
            num(data.threat),
            from,
            now,
          );
        break;
      case 'stun': {
        const goblin = raid.adds.find(
          (add) => add.id === String(data.id) && add.variant === 'goblin',
        );
        if (isHost && goblin) this.stunGoblin(goblin, now);
        break;
      }
      case 'taunt':
        if (isHost) {
          [raid.boss, ...raid.adds].forEach((e) => {
            e.taunt = { uid: from, until: now + 6 };
            e.threat.set(from, Math.max(0, ...e.threat.values()) + 100);
          });
        }
        break;
      case 'heal':
      case 'revive':
        this.receiveHelp(data, now);
        break;
      case 'hurt':
        if (data.to === this.uid && data.lethal) {
          this.auroraDeath(now);
        } else if (data.to === this.uid) {
          const from =
            data.from && typeof data.from === 'object'
              ? (data.from as Vec)
              : null;
          this.hurtMe(
            num(data.v),
            from ? num(from.x) : this.x,
            from ? num(from.y) : this.y,
            now,
            !from,
          );
        }
        break;
      case 'frost':
        if (data.to === this.uid && !this.dead) this.frostUntil = now + 30;
        break;
      case 'pstun':
        if (data.to === this.uid && !this.dead) {
          this.stunUntil = now + num(data.duration);
        }
        break;
      case 'heatburst':
        this.heatBurst(now);
        break;
      case 'steal':
        if (data.to === this.uid) {
          this.weakUntil = now + num(data.duration);
          this.fx.push({
            kind: 'steal',
            x: this.x,
            y: this.y - 30,
            at: now,
            v: Math.round(num(data.duration)),
          });
        }
        break;
      case 'pull':
        this.pulled(num(data.x), num(data.y), now);
        break;
      case 'hm': {
        const to = data.to;
        if (to === 'all' || (Array.isArray(to) && to.includes(this.uid)))
          this.applyHmEffect(data.e as HmEffect, now);
        break;
      }
      case 'blast':
        this.hurtMe(
          num(data.dmg),
          raid.boss.x,
          raid.boss.y,
          now,
          true,
          undefined,
          raid.boss.lvl,
        );
        break;
      case 'shout':
        this.shout = { text: String(data.text), until: now + 3.5 };
        break;
      case 'end':
        if (this.raid && typeof data.time === 'number') {
          this.raid.started = now - Math.max(0, data.time);
        }
        if (this.raid && data.damage && typeof data.damage === 'object') {
          this.raid.damage = data.damage as Record<number, number>;
        }
        this.endRaid(data.result === 'won' ? 'won' : 'wiped', now);
        break;
    }
  }

  private applyBossSync(raid: Raid, data: RelayMessage['data'], now: number) {
    if (raid.hm && data.hm && typeof data.hm === 'object') {
      const hm = data.hm as HmState;
      if (raid.hm.room !== 'main' && hm.room === 'main' && !raid.bakeri)
        this.swapToMain(raid, now);
      raid.hm = hm;
    }
    const b = raid.boss;
    b.tx = num(data.x, b.x);
    b.ty = num(data.y, b.y);
    b.ang = num(data.ang, b.ang);
    b.hp = num(data.hp, b.hp);
    b.maxHp = num(data.mh, b.maxHp);
    b.dead = Boolean(data.dead);
    b.invuln = Boolean(data.invuln);
    b.enraged = Boolean(data.enraged);
    b.staggeredUntil = now + num(data.stag);
    b.mechanicsDone = Array.isArray(data.done)
      ? (data.done as number[])
      : b.mechanicsDone;
    b.mechanic = Array.isArray(data.pads)
      ? { pads: data.pads as Vec[], until: now + num(data.padsIn) }
      : null;
    if (raid.state === 'countdown' && data.state === 'fight') {
      raid.state = 'fight';
      raid.started = now - num(data.time);
    }
    raid.countdownUntil = now + num(data.cd);
    raid.arenaR = num(data.ar, raid.arenaR);
    raid.shrinksDone = Array.isArray(data.sd)
      ? (data.sd as number[])
      : raid.shrinksDone;
    if (data.mecha && typeof data.mecha === 'object' && raid.mecha) {
      const state = data.mecha as Record<string, unknown>;
      raid.mecha.nextTurrets = now + num(state.nextTurrets);
      raid.mecha.turretsUntil = now + num(state.turretsUntil);
      raid.mecha.coresUntil = now + num(state.coresUntil);
      raid.mecha.split = Boolean(state.split);
      raid.mecha.splitUntil = now + num(state.splitUntil);
      raid.mecha.laser =
        state.laser && typeof state.laser === 'object'
          ? (() => {
              const laser = state.laser as NonNullable<
                NonNullable<Raid['mecha']>['laser']
              >;
              return {
                ...laser,
                start: now + num(laser.start),
                until: now + num(laser.until),
              };
            })()
          : null;
      raid.mecha.checksDone = Array.isArray(state.checksDone)
        ? (state.checksDone as number[])
        : raid.mecha.checksDone;
    }
    if (data.fimbul && typeof data.fimbul === 'object' && raid.fimbul) {
      const state = data.fimbul as Record<string, unknown>;
      raid.fimbul.phase = state.phase === 'merge' ? 'merge' : 'dragons';
      raid.fimbul.meter = num(state.meter);
      raid.fimbul.pair = num(state.pair);
      raid.fimbul.heartUntil = now + num(state.heartIn);
      raid.fimbul.nextBreath = now + num(state.nextBreathIn);
      raid.fimbul.breathUntil = now + num(state.breathIn);
      raid.fimbul.nextMechanic = now + num(state.nextMechanicIn);
      raid.fimbul.covers = Array.isArray(state.covers)
        ? (state.covers as FimbulState['covers'])
        : [];
      raid.fimbul.tethers = Array.isArray(state.tethers)
        ? (state.tethers as FimbulState['tethers']).map((tether) => ({
            ...tether,
            until: now + num(tether.until),
          }))
        : [];
      raid.fimbul.ember =
        state.ember && typeof state.ember === 'object'
          ? {
              ...(state.ember as NonNullable<FimbulState['ember']>),
              until: now + num((state.ember as { until?: unknown }).until),
            }
          : null;
      raid.fimbul.runes = Array.isArray(state.runes)
        ? (state.runes as FimbulState['runes'])
        : [];
      raid.fimbul.runesUntil = now + num(state.runesIn);
      raid.fimbul.ice =
        state.ice && typeof state.ice === 'object'
          ? {
              ...(state.ice as NonNullable<FimbulState['ice']>),
              until: now + num((state.ice as { until?: unknown }).until),
            }
          : null;
      raid.fimbul.killed = Array.isArray(state.killed)
        ? (state.killed as DragonKind[])
        : [];
      raid.fimbul.finalStorm = Boolean(state.finalStorm);
    }
    if (data.hjort && typeof data.hjort === 'object' && raid.hjort) {
      const state = data.hjort as Record<string, unknown>;
      const record = <T>(value: unknown) =>
        value && typeof value === 'object' ? (value as Record<number, T>) : {};
      raid.hjort.colors = record<number[]>(state.colors);
      raid.hjort.lockout = Object.fromEntries(
        Object.entries(record<number>(state.lockout)).map(([id, left]) => [
          id,
          now + num(left),
        ]),
      );
      raid.hjort.stacks = num(state.stacks);
      raid.hjort.nextCycle = now + num(state.cycleIn);
      raid.hjort.channelUntil = num(state.channelIn)
        ? now + num(state.channelIn)
        : 0;
    }
    if (data.troll && typeof data.troll === 'object' && raid.troll) {
      const state = data.troll as Record<string, unknown>;
      raid.troll.burrow =
        state.burrow && typeof state.burrow === 'object'
          ? (() => {
              const burrow = state.burrow as NonNullable<
                NonNullable<Raid['troll']>['burrow']
              >;
              return {
                ...burrow,
                lockAt: now + num(burrow.lockAt),
                until: now + num(burrow.until),
              };
            })()
          : null;
      raid.troll.steal =
        state.steal && typeof state.steal === 'object'
          ? {
              ...(state.steal as {
                target: number;
                x: number;
                y: number;
                until: number;
              }),
              until: now + num((state.steal as { until?: unknown }).until),
            }
          : null;
      raid.troll.stolenUntil = now + num(state.stolenIn);
      raid.troll.greed = num(state.greed);
      raid.troll.rocks = Array.isArray(state.rocks)
        ? (state.rocks as TrollRock[]).map((rock) => ({
            ...rock,
            lockAt: now + num(rock.lockAt),
            landAt: now + num(rock.landAt),
          }))
        : [];
      raid.troll.conduit =
        state.conduit && typeof state.conduit === 'object'
          ? {
              ...(state.conduit as {
                x1: number;
                y1: number;
                x2: number;
                y2: number;
                until: number;
              }),
              until: now + num((state.conduit as { until?: unknown }).until),
            }
          : null;
    }
    raid.share =
      data.share && typeof data.share === 'object'
        ? {
            ...(data.share as NonNullable<Raid['share']>),
            until: now + num((data.share as { until?: unknown }).until),
          }
        : null;
    if (data.bakeri && typeof data.bakeri === 'object' && raid.bakeri) {
      const state = data.bakeri as Record<string, unknown>;
      const at = (v: unknown) => now + num(v);
      raid.bakeri.stage = num(state.stage);
      raid.bakeri.shield = num(state.shield);
      raid.bakeri.shieldUntil = at(state.shieldIn);
      raid.bakeri.vulnUntil = at(state.vulnIn);
      const offer = state.offer as BakeriState['offer'];
      raid.bakeri.offer = offer ? { ...offer, until: at(offer.until) } : null;
      const mark = state.flourMark as BakeriState['flourMark'];
      raid.bakeri.flourMark = mark ? { ...mark, until: at(mark.until) } : null;
      raid.bakeri.puddles = Array.isArray(state.puddles)
        ? (state.puddles as BakeriState['puddles']).map((puddle) => ({
            ...puddle,
            start: at(puddle.start),
            hit: [],
          }))
        : [];
      const slices = state.slices as BakeriState['slices'];
      raid.bakeri.slices = slices
        ? { ...slices, nextPulse: at(slices.nextPulse) }
        : null;
      b.displayName = BAKERI.bosses[raid.bakeri.stage];
    }
    raid.toxicZones = Array.isArray(data.toxicZones)
      ? (data.toxicZones as Raid['toxicZones'])
      : raid.toxicZones;
    raid.terrain = Array.isArray(data.terrain)
      ? (data.terrain as TerrainZone[]).map((zone) => ({
          ...zone,
          until: now + num(zone.until),
        }))
      : raid.terrain;
    if (data.damage && typeof data.damage === 'object') {
      raid.damage = data.damage as Record<number, number>;
    }
    const adds = Array.isArray(data.adds) ? (data.adds as Enemy[]) : [];
    raid.adds = adds.map((a) => {
      const old = raid.adds.find((o) => o.id === a.id);
      return {
        ...makeEnemy(
          a.kind && a.kind !== 'boss' ? a.kind : 'soldat',
          old?.x ?? a.x,
          old?.y ?? a.y,
          a.maxHp,
          a.lvl,
        ),
        id: a.id,
        hp: a.hp,
        tx: a.x,
        ty: a.y,
        ang: a.ang,
        variant: a.variant,
        dragon: a.dragon,
        crystal: a.crystal,
        element: a.element,
        displayName: a.displayName,
        stunnedUntil: now + num((a as { stun?: unknown }).stun),
        exposedUntil: old?.exposedUntil,
      };
    });
  }

  private bossSync(raid: Raid, now: number) {
    const b = raid.boss;
    this.send(raid.id, {
      t: 'b',
      x: Math.round(b.x),
      y: Math.round(b.y),
      ang: Math.round(b.ang * 100) / 100,
      hp: Math.round(b.hp),
      mh: b.maxHp,
      dead: b.dead,
      state: raid.state,
      cd: Math.max(0, raid.countdownUntil - now),
      time: raid.state === 'fight' ? now - raid.started : 0,
      invuln: b.invuln,
      enraged: b.enraged,
      stag: Math.max(0, b.staggeredUntil - now),
      done: b.mechanicsDone,
      pads: b.mechanic?.pads ?? null,
      padsIn: b.mechanic ? b.mechanic.until - now : 0,
      ar: raid.arenaR,
      sd: raid.shrinksDone,
      toxicZones: raid.toxicZones,
      share: raid.share
        ? { ...raid.share, until: Math.max(0, raid.share.until - now) }
        : null,
      hjort: raid.hjort
        ? {
            colors: raid.hjort.colors,
            lockout: Object.fromEntries(
              Object.entries(raid.hjort.lockout).map(([id, until]) => [
                id,
                Math.max(0, until - now),
              ]),
            ),
            stacks: raid.hjort.stacks,
            cycleIn: Math.max(0, raid.hjort.nextCycle - now),
            channelIn: raid.hjort.channelUntil
              ? Math.max(0.01, raid.hjort.channelUntil - now)
              : 0,
          }
        : null,
      bakeri: raid.bakeri
        ? {
            stage: raid.bakeri.stage,
            shield: Math.round(raid.bakeri.shield),
            shieldIn: Math.max(0, raid.bakeri.shieldUntil - now),
            vulnIn: Math.max(0, raid.bakeri.vulnUntil - now),
            offer: raid.bakeri.offer
              ? { ...raid.bakeri.offer, until: raid.bakeri.offer.until - now }
              : null,
            flourMark: raid.bakeri.flourMark
              ? {
                  ...raid.bakeri.flourMark,
                  until: raid.bakeri.flourMark.until - now,
                }
              : null,
            puddles: raid.bakeri.puddles.map((puddle) => ({
              x: puddle.x,
              y: puddle.y,
              start: puddle.start - now,
            })),
            slices: raid.bakeri.slices
              ? {
                  ...raid.bakeri.slices,
                  nextPulse: raid.bakeri.slices.nextPulse - now,
                }
              : null,
          }
        : null,
      terrain: raid.terrain.map((zone) => ({
        ...zone,
        until: Math.max(0, zone.until - now),
      })),
      damage: raid.damage,
      hm: raid.hm ?? null,
      mecha: raid.mecha
        ? {
            nextTurrets: Math.max(0, raid.mecha.nextTurrets - now),
            turretsUntil: Math.max(0, raid.mecha.turretsUntil - now),
            coresUntil: Math.max(0, raid.mecha.coresUntil - now),
            split: raid.mecha.split,
            splitUntil: Math.max(0, raid.mecha.splitUntil - now),
            laser: raid.mecha.laser
              ? {
                  ...raid.mecha.laser,
                  start: raid.mecha.laser.start - now,
                  until: raid.mecha.laser.until - now,
                }
              : null,
            checksDone: raid.mecha.checksDone,
          }
        : null,
      fimbul: raid.fimbul
        ? {
            phase: raid.fimbul.phase,
            meter: raid.fimbul.meter,
            pair: raid.fimbul.pair,
            heartIn: Math.max(0, raid.fimbul.heartUntil - now),
            nextBreathIn: Math.max(0, raid.fimbul.nextBreath - now),
            breathIn: Math.max(0, raid.fimbul.breathUntil - now),
            nextMechanicIn: Math.max(0, raid.fimbul.nextMechanic - now),
            covers: raid.fimbul.covers,
            tethers: raid.fimbul.tethers.map((tether) => ({
              ...tether,
              until: Math.max(0, tether.until - now),
            })),
            ember: raid.fimbul.ember
              ? {
                  ...raid.fimbul.ember,
                  until: Math.max(0, raid.fimbul.ember.until - now),
                }
              : null,
            runes: raid.fimbul.runes,
            runesIn: Math.max(0, raid.fimbul.runesUntil - now),
            ice: raid.fimbul.ice
              ? {
                  ...raid.fimbul.ice,
                  until: Math.max(0, raid.fimbul.ice.until - now),
                }
              : null,
            killed: raid.fimbul.killed,
            finalStorm: raid.fimbul.finalStorm,
          }
        : null,
      troll: raid.troll
        ? {
            burrow: raid.troll.burrow
              ? {
                  ...raid.troll.burrow,
                  lockAt: raid.troll.burrow.lockAt - now,
                  until: raid.troll.burrow.until - now,
                }
              : null,
            steal: raid.troll.steal
              ? {
                  ...raid.troll.steal,
                  until: Math.max(0, raid.troll.steal.until - now),
                }
              : null,
            stolenIn: Math.max(0, raid.troll.stolenUntil - now),
            greed: raid.troll.greed,
            rocks: raid.troll.rocks.map((rock) => ({
              ...rock,
              lockAt: rock.lockAt - now,
              landAt: rock.landAt - now,
            })),
            conduit: raid.troll.conduit
              ? {
                  ...raid.troll.conduit,
                  until: Math.max(0, raid.troll.conduit.until - now),
                }
              : null,
          }
        : null,
      adds: raid.adds
        .filter((a) => !a.dead)
        .map((a) => ({
          id: a.id,
          kind: a.kind === 'boss' ? undefined : a.kind,
          x: Math.round(a.x),
          y: Math.round(a.y),
          ang: a.ang,
          hp: Math.round(a.hp),
          maxHp: a.maxHp,
          lvl: a.lvl,
          variant: a.variant,
          dragon: a.dragon,
          crystal: a.crystal,
          element: a.element,
          displayName: a.displayName,
          stun: Math.max(0, a.stunnedUntil - now),
        })),
    });
  }

  // Only nearby areas and your party are sent to you, so the world scales with players
  private syncRooms() {
    const wanted = new Set<string>();
    if (!this.raid && !this.duel) {
      const here = this.region.id;
      [here, ...neighbours(here)].forEach((id) => wanted.add(regionRoom(id)));
    }
    if (this.party) wanted.add(partyRoom(this.party.id));
    this.rooms.forEach((room) => {
      if (!wanted.has(room)) {
        this.relay.leave(room);
        this.rooms.delete(room);
      }
    });
    wanted.forEach((room) => {
      if (!this.rooms.has(room)) {
        this.relay.join(room);
        this.rooms.add(room);
      }
    });
  }

  private presence(now: number) {
    const view: Omit<PlayerView, 'id' | 'name'> = {
      cls: this.c.cls,
      color: this.c.color,
      acc: this.c.accessory,
      hat: this.c.hat,
      face: this.c.face,
      trim: this.c.trim,
      elo: Math.round(this.duelElo),
      ar3: Math.round(this.rating('3v3')),
      ar5: Math.round(this.rating('5v5')),
      lvl: this.c.level,
      x: Math.round(this.x),
      y: Math.round(this.y),
      ang: Math.round(this.ang * 100) / 100,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      dead: this.dead,
      dodge: now < this.iframesUntil,
      block: this.block,
      bless: now < this.blessUntil,
      dp: now < this.dpUntil ? this.dpReduction : 0,
      thrall: this.thrall && {
        x: Math.round(this.thrall.x),
        y: Math.round(this.thrall.y),
      },
      gear: Object.fromEntries(
        Object.entries(this.c.equipment).map(([slot, item]) => [
          slot,
          item?.rarity ?? null,
        ]),
      ) as Record<Slot, Rarity | null>,
      weaponUpgrade: this.c.equipment.weapon?.upgrade ?? 0,
      shieldPower: shieldPower(this.c.equipment.weapon),
      reach: this.mod('blockReach'),
      zone: this.zone,
      atk: this.attacks,
      sk: this.lastSkill,
      frost: now < this.frostUntil,
      stun: now < this.stunUntil,
      heat: this.heat,
      gl: gearScore(this.c),
      bl: now < this.bleedUntil ? this.bleedStacks : 0,
    };
    this.send(this.raid || this.duel ? this.zone : regionRoom(this.region.id), {
      t: 'p',
      v: view,
    });
    if (this.party && now >= this.nextPartyPresence) {
      this.nextPartyPresence = now + PARTY_PRESENCE_EVERY;
      this.send(partyRoom(this.party.id), { t: 'p', v: view });
    }
  }

  // Combat --------------------------------------------------------------------

  get enemies(): Enemy[] {
    if (this.duel) return [];
    if (this.raid) {
      const b = this.raid.boss;
      const hidden = b.dead || Boolean(this.raid.troll?.burrow);
      return [...(hidden ? [] : [b]), ...this.raid.adds.filter((a) => !a.dead)];
    }
    const region = this.region.id;
    return [
      ...this.mobs.filter((m) => !m.dead && m.region === region),
      ...this.bams.filter((b) => !b.dead && b.region === region),
    ];
  }

  private get selfMember(): Member {
    return {
      id: this.uid,
      x: this.x,
      y: this.y,
      vx: this.velX,
      vy: this.velY,
      dead: this.dead,
      hp: this.hp,
      maxHp: this.maxHp,
    };
  }

  private lead(target: Member, seconds: number) {
    return {
      x: target.x + (target.vx ?? 0) * seconds,
      y: target.y + (target.vy ?? 0) * seconds,
    };
  }

  private stepRush(e: Enemy, dt: number, now: number) {
    const rush = e.rush;
    if (!rush) return false;
    if (now < e.stunnedUntil) {
      e.rush = undefined;
      return false;
    }
    if (now < rush.at) return true;
    const d = dist(e.x, e.y, rush.x, rush.y);
    if (d < 12 || now > rush.at + RUSH_MAX) {
      e.rush = undefined;
      return false;
    }
    this.stepToward(e, rush.x, rush.y, RUSH_SPEED, dt);
    if (dist(e.x, e.y, rush.x, rush.y) > d - RUSH_SPEED * dt * 0.5) {
      e.rush = undefined;
    }
    return true;
  }

  private lunge(
    e: Enemy,
    target: Member,
    now: number,
    dmg: number,
    width: number,
    windup: number,
  ) {
    const spot = this.lead(target, windup);
    const ang = Math.atan2(spot.y - e.y, spot.x - e.x);
    const length = dist(e.x, e.y, spot.x, spot.y) + 30;
    e.ang = ang;
    this.addTelegraph('line', now, windup, dmg, e.id, {
      x: e.x,
      y: e.y,
      r: length,
      w: width,
      ang,
    });
    const rush = {
      x: e.x + Math.cos(ang) * (length - 20),
      y: e.y + Math.sin(ang) * (length - 20),
      at: now + windup,
    };
    if (this.raid) {
      const out = dist(rush.x, rush.y, ARENA.x, ARENA.y);
      const max = this.raid.arenaR - 40;
      if (out > max) {
        rush.x = ARENA.x + ((rush.x - ARENA.x) * max) / out;
        rush.y = ARENA.y + ((rush.y - ARENA.y) * max) / out;
      }
    }
    e.rush = rush;
  }

  get raidPlayers(): Member[] {
    const others = [...this.remotes.values()].filter(
      (r) => r.zone === this.zone,
    );
    return [this.selfMember, ...others];
  }

  private hurtMe(
    dmg: number,
    sx: number,
    sy: number,
    now: number,
    unavoidable = false,
    killer?: { id: number; name: string },
    attackerLevel = this.raid?.boss.lvl ?? this.c.level,
    ignoreMitigation = false,
    lethal = false,
    hard?: { pct: number; noBlock?: boolean; cover?: boolean },
  ) {
    if (this.dead) return;
    if (!unavoidable && now < this.iframesUntil) {
      this.fx.push({ kind: 'miss', x: this.x, y: this.y - 30, at: now });
      return;
    }
    if (!unavoidable && now < this.parryUntil) {
      this.parryUntil = 0;
      this.iframesUntil = now + 0.3;
      this.popup = { text: 'MOTANGREP!', kind: 'perfect', until: now + 1.3 };
      this.ang = Math.atan2(sy - this.y, sx - this.x);
      this.lastSkill = 'spin';
      this.attacks += 1;
      this.coneHit(
        this.ang,
        110,
        Math.PI * 2,
        2.5 * this.power('secondary'),
        now,
        false,
        true,
        this.mod('parryExpose')
          ? (e) => this.debuff([e], 'expose', EXPOSE_TIME, now)
          : undefined,
      );
      this.addCombo(3 + this.mod('parryCombo'), now);
      if (this.mod('parryHeal')) {
        this.hp = Math.min(
          this.maxHp,
          this.hp + this.maxHp * this.mod('parryHeal') * this.wounds,
        );
      }
      this.fire('parry', now);
      return;
    }
    let taken = dmg;
    if (!ignoreMitigation) {
      taken *= damageTaken(this.c, attackerLevel);
      const hm = this.raid?.hm;
      if (hm && !killer) {
        const wrath = hm.redet && this.ft(now) < hm.redet.wrathUntil ? 1.5 : 1;
        const rage = (1 + hm.berserk * HARD.berserkStep) * wrath;
        taken *= HARD.dmg * rage;
        if (hard) taken = Math.max(taken, this.maxHp * hard.pct * rage);
      }
      if (now < this.blessUntil) taken *= 1 - this.blessArmor;
      if (
        this.block &&
        !hard?.noBlock &&
        shieldPower(this.c.equipment.weapon) > 0 &&
        inCone(sx, sy, this.x, this.y, this.ang, 99999, rad(130))
      ) {
        const perfect = now - this.blockStartedAt <= PERFECT_BLOCK_WINDOW;
        taken = blockedDamage(taken, this.myBlockStats(attackerLevel), perfect);
        const covering = this.coveredAllies;
        taken *= 1 + BLOCK_COVER_COST * covering;
        if (now < this.stoneUntil) {
          this.blockEnergy = Math.min(
            BLOCK_ENERGY,
            this.blockEnergy + BLOCK_HIT_COST,
          );
        } else if (!perfect) {
          this.blockEnergy = Math.max(0, this.blockEnergy - BLOCK_HIT_COST);
        }
        const held = now < this.chargeUntil ? this.charge : 0;
        this.charge = Math.min(CHARGE_MAX, held + (perfect ? 2 : 1));
        this.chargeUntil = now + CHARGE_TIME;
        if (perfect) {
          this.lastPerfectAt = now;
          this.fire('perfectBlock', now);
          if (this.mod('perfectResetE')) this.cds.e = 0;
          if (this.mod('perfectStun')) {
            this.debuff(
              this.enemies.filter((e) => dist(e.x, e.y, sx, sy) < 60),
              'stun',
              1,
              now,
            );
          }
        }
        if (perfect && this.mod('perfectHeal')) {
          this.hp = Math.min(
            this.maxHp,
            this.hp + this.maxHp * this.mod('perfectHeal') * this.wounds,
          );
        }
        const thorns = this.mod('blockStrike');
        const attacker = thorns
          ? this.enemies.find((e) => dist(e.x, e.y, sx, sy) < 60)
          : undefined;
        if (attacker) this.strike(attacker, thorns, now);
        this.popup = {
          text: `${perfect ? 'PERFEKT BLOKK!' : 'BLOKK'}${covering ? ` ×${covering + 1}` : ''}${this.charge === CHARGE_MAX ? ' · FULLADET' : ''}`,
          kind: perfect ? 'perfect' : 'block',
          until: now + 1.3,
        };
      } else if (!hard?.noBlock) {
        const allyReduction = this.shieldedBy(sx, sy, attackerLevel);
        if (allyReduction > 0) {
          taken *= 1 - allyReduction;
          this.fx.push({
            kind: 'shielded',
            x: this.x,
            y: this.y - 46,
            at: now,
          });
        }
      }
      if (this.inThrall) {
        taken *= 1 - THRALL_DR;
        if (hard?.cover) taken *= THRALL_COVER;
      }
      const dp = this.protectedByDp(now);
      if (dp > 0) {
        taken *= 1 - dp;
        this.fx.push({ kind: 'shielded', x: this.x, y: this.y - 46, at: now });
      }
    }
    if (!ignoreMitigation) taken *= 1 - Math.min(0.8, this.mod('dr'));
    if (killer) taken *= 1 - pvpBonus(this.c);
    if (!lethal && now < this.shield.until && this.shield.hp > 0) {
      const absorbed = Math.min(this.shield.hp, taken);
      this.shield.hp -= absorbed;
      taken -= absorbed;
      this.fx.push({ kind: 'shielded', x: this.x, y: this.y - 46, at: now });
    }
    if (!lethal && this.protectedByDp(now) > 0)
      taken = Math.min(taken, this.hp - 1);
    this.hp -= Math.max(0, taken);
    this.lastHurt = now;
    const wind = this.mod('secondWind');
    if (
      wind &&
      this.hp > 0 &&
      this.hp < this.maxHp * 0.3 &&
      now >= this.secondWindAt
    ) {
      this.secondWindAt = now + 60;
      this.hp += this.maxHp * wind * this.wounds;
      this.fx.push({
        kind: 'heal',
        x: this.x,
        y: this.y - 30,
        at: now,
        v: Math.round(this.maxHp * wind * this.wounds),
      });
    }
    this.fx.push({
      kind: 'hurt',
      x: this.x,
      y: this.y - 30,
      at: now,
      v: Math.round(taken),
    });
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.dash = null;
      this.ticks = [];
      this.respawnAt = now + RESPAWN_DELAY;
      const charm = this.c.equipment.charm;
      if (charm && Math.random() < CHARM_BREAK) {
        this.c.equipment.charm = null;
        this.toasts = [
          ...this.toasts.slice(-2),
          {
            text: `Smykket ${charm.name} knuste!`,
            rarity: null,
            until: now + 5,
          },
        ];
        this.say(`Smykket ${charm.name} knuste da du falt.`, now);
        this.save();
      }
      if (this.duel?.mode === '1v1') this.finishDuel(false, now);
      else if (this.duel)
        this.say(
          'Du er slått ut! En helbreder på laget kan gjenopplive deg.',
          now,
        );
      else if (killer) this.pvpDeath(killer, now);
      else if (this.raid)
        this.say('Du ble slått ut! En helbreder kan gjenopplive deg.', now);
      else this.say('Du ble slått ut! Du våkner i Julebyen.', now);
    }
  }

  /** Raid allies standing in the cover behind your raised shield */
  private get coveredAllies() {
    if (!this.raid) return 0;
    const reach = 220 * (1 + this.mod('blockReach'));
    return [...this.remotes.values()].filter(
      (r) =>
        r.zone === this.zone &&
        !r.dead &&
        inCone(r.x, r.y, this.x, this.y, this.ang + Math.PI, reach, rad(100)),
    ).length;
  }

  get inThrall() {
    return [
      this.thrall?.zone === this.zone ? this.thrall : null,
      ...[...this.remotes.values()]
        .filter((r) => r.zone === this.zone && this.isAlly(r.id))
        .map((r) => r.thrall),
    ].some((t) => !!t && dist(t.x, t.y, this.x, this.y) < THRALL_RADIUS);
  }

  private shieldedBy(sx: number, sy: number, attackerLevel: number) {
    if (!this.raid) return 0;
    return [...this.remotes.values()].reduce((best, tank) => {
      if (
        tank.zone !== this.zone ||
        tank.cls !== 'tank' ||
        !tank.block ||
        tank.dead
      ) {
        return best;
      }
      const facesAttack = inCone(
        sx,
        sy,
        tank.x,
        tank.y,
        tank.ang,
        99999,
        rad(130),
      );
      const behindTank = inCone(
        this.x,
        this.y,
        tank.x,
        tank.y,
        tank.ang + Math.PI,
        220 * (1 + (tank.reach ?? 0)),
        rad(100),
      );
      if (!facesAttack || !behindTank) return best;
      const power = tank.shieldPower ?? 0;
      if (power <= 0) return best;
      const { reduction } = blockStats(power, tank.lvl, attackerLevel, 1);
      return Math.max(best, reduction);
    }, 0);
  }

  private pvpDeath(killer: { id: number; name: string }, now: number) {
    const gold = Math.floor(this.c.gold * PVP_GOLD_LOSS);
    const index = Math.floor(Math.random() * this.c.inventory.length);
    const item = this.c.inventory[index] ?? null;
    this.c.gold -= gold;
    if (item) this.c.inventory.splice(index, 1);
    this.save();
    this.send(WORLD, { t: 'killed', to: killer.id });
    const lost = [gold && `${gold} gull`, item?.name]
      .filter(Boolean)
      .join(' og ');
    this.say(
      lost
        ? `${killer.name} slo deg ut! Du mistet ${lost} i en sekk der du falt.`
        : `${killer.name} slo deg ut!`,
      now,
    );
    if (!gold && !item) return;
    const bag: Bag = {
      id: newId(),
      owner: this.uid,
      x: this.x,
      y: this.y,
      gold,
      item,
      expires: now + BAG_TTL,
    };
    this.bags.set(bag.id, bag);
    this.send(WORLD, { t: 'bag', bag, ttl: BAG_TTL });
  }

  private claimBag(bag: Bag, now: number) {
    if (bag.gold) {
      this.c.gold += bag.gold;
      this.toastGold(bag.gold, now);
    }
    if (bag.item) this.gain(bag.item, now, true);
    this.save();
  }

  private stepBags(now: number) {
    for (const bag of [...this.bags.values()]) {
      if (bag.owner === this.uid && now > bag.expires) {
        this.bags.delete(bag.id);
        this.send(WORLD, { t: 'bag_gone', id: bag.id });
        continue;
      }
      if (this.dead || this.raid || dist(bag.x, bag.y, this.x, this.y) > 30)
        continue;
      if (bag.owner === this.uid) {
        this.bags.delete(bag.id);
        this.send(WORLD, { t: 'bag_gone', id: bag.id });
        this.claimBag(bag, now);
      } else if (now > (this.grabbing.get(bag.id) ?? 0)) {
        this.grabbing.set(bag.id, now + 1);
        this.send(WORLD, { t: 'grab', id: bag.id, to: bag.owner });
      }
    }
  }

  get pvpTargets(): Remote[] {
    const duel = this.duel;
    if (duel) {
      if (duel.state !== 'fight') return [];
      const members = duel.teams.flat();
      return [...this.remotes.values()].filter(
        (r) =>
          r.zone === this.zone &&
          !r.dead &&
          members.includes(r.id) &&
          !this.isAlly(r.id),
      );
    }
    if (this.raid || this.tutorial || !inWild(this.x, this.y)) return [];
    if (this.protectedByBam(this.x, this.y)) return [];
    return [...this.remotes.values()].filter(
      (r) =>
        r.zone === WORLD &&
        !r.dead &&
        inWild(r.x, r.y) &&
        !this.protectedByBam(r.x, r.y),
    );
  }

  private strikePlayer(target: Remote, mult: number, now: number) {
    let dmg = mult * attack(this.c) * rand(0.9, 1.1) * PVP_SCALE;
    if (now < this.blessUntil) dmg *= 1 + this.blessPower;
    if (now < this.weakUntil) dmg *= 0.75;
    dmg *= (1 + this.mod('dmg')) * (1 + pvpBonus(this.c));
    const back = isBackAttack(this.x, this.y, target.x, target.y, target.ang);
    const crit =
      Math.random() * 100 < critChance(this.c) + (back ? BACK_CRIT_CHANCE : 0);
    if (crit) dmg *= back ? BACK_CRIT_MULT : 1.6;
    this.fx.push({
      kind: crit ? (back ? 'backcrit' : 'crit') : 'dmg',
      x: target.x,
      y: target.y - 40,
      at: now,
      v: Math.round(dmg),
    });
    this.send(this.duel ? this.zone : WORLD, {
      t: 'pvp',
      to: target.id,
      v: dmg,
    });
  }

  private strike(
    enemy: Enemy,
    mult: number,
    now: number,
    forceCrit = false,
    dot = false,
  ) {
    if (
      enemy.dead ||
      (this.raid && enemy === this.raid.boss && this.raid.boss.invuln)
    )
      return 0;
    if (enemy.variant === 'goblin') {
      if (this.c.cls !== 'damage') this.stunGoblin(enemy, now);
      return 0;
    }
    let dmg = mult * attack(this.c) * rand(0.9, 1.1);
    if (this.c.cls === 'healer') dmg *= HEALER_DAMAGE;
    if (this.c.cls === 'tank') dmg *= TANK_DAMAGE;
    if (!this.raid && this.c.cls !== 'damage') dmg *= SOLO_BONUS;
    if (now < this.blessUntil) dmg *= 1 + this.blessPower;
    if (this.healerNearby) dmg *= 1 + HEALER_AURA;
    if (now < this.ultBuffUntil) dmg *= 1 + this.mod('ultBuff');
    if (now < this.weakUntil) dmg *= 0.75;
    dmg *= 1 + this.mod('dmg');
    const rage = this.mod('rage');
    if (rage)
      dmg *= 1 + 0.02 * Math.floor((1 - this.hp / this.maxHp) * 10) * rage;
    const back =
      this.backstabbing &&
      isBackAttack(this.x, this.y, enemy.x, enemy.y, enemy.ang);
    const blessed = now < this.blessUntil;
    const crit =
      forceCrit ||
      (this.nextCrit && !dot) ||
      Math.random() * 100 <
        critChance(this.c, this.buff('crit')) +
          (back ? BACK_CRIT_CHANCE : 0) +
          (blessed ? BLESS_CRIT : 0);
    if (!dot) this.nextCrit = false;
    if (crit) {
      if (!dot) this.fire('crit', now);
      dmg *=
        (back ? BACK_CRIT_MULT : 1.6) +
        this.mod('critDmg') +
        (blessed ? BLESS_CRIT_DMG : 0);
      if (this.mod('critHeal') && !this.dead) {
        this.hp = Math.min(
          this.maxHp,
          this.hp + this.maxHp * this.mod('critHeal'),
        );
      }
      if (this.mod('critResetE') && !dot) {
        this.cds.e = Math.max(
          this.jegerFloor,
          (this.cds.e ?? 0) - this.mod('critResetE') * this.critResetScale,
        );
      }
      if (this.mod('bleed') && !dot) {
        const bleed = (mult * this.mod('bleed')) / 6;
        const old = this.dots.find((d) => d.crit && d.id === enemy.id);
        if (old) {
          old.until = now + 3;
          old.mult = Math.max(old.mult, bleed);
        } else {
          this.dots.push({
            id: enemy.id,
            until: now + 3,
            next: now + 0.5,
            mult: bleed,
            crit: true,
          });
        }
      }
    }
    if (this.mod('lifesteal') && !this.dead) {
      this.hp = Math.min(
        this.maxHp,
        this.hp + dmg * this.mod('lifesteal') * this.wounds,
      );
    }
    if (
      this.raid &&
      enemy === this.raid.boss &&
      now < this.raid.boss.staggeredUntil
    ) {
      dmg *= 1.5;
    }
    const exposed = now < (enemy.exposedUntil ?? 0);
    if (exposed) {
      dmg *= 1 + (enemy.exposeBonus ?? EXPOSE_BONUS) + this.mod('exposePower');
    }
    if (now < (enemy.frostbiteUntil ?? 0)) dmg *= 1 + (enemy.frostbite ?? 0);
    if (now < (enemy.shredUntil ?? 0))
      dmg *= 1 + SHRED_STEP * (enemy.shred ?? 0);
    if (now < enemy.stunnedUntil) dmg *= 1 + this.mod('stunnedDmg');
    if (this.mod('weakHeal') && this.weakOf(enemy, now)) {
      this.healWeakest(dmg * this.mod('weakHeal'), now);
    }
    if (exposed && this.mod('exposeSpread') && dmg >= enemy.hp) {
      this.debuff(
        this.enemies.filter(
          (e) => e !== enemy && dist(e.x, e.y, enemy.x, enemy.y) < 200,
        ),
        'expose',
        EXPOSE_TIME,
        now,
      );
    }
    const threat = dmg * (this.c.cls === 'tank' ? 3 : 1);
    this.fx.push({
      kind: crit ? (back ? 'backcrit' : 'crit') : 'dmg',
      x: enemy.x,
      y: enemy.y - 40,
      at: now,
      v: Math.round(dmg),
    });
    if (!this.raid) {
      if (enemy.bam) {
        enemy.engagedUntil = now + 5;
        const hit = enemy.bam.hits ? 1 : dmg;
        if (this.bamHostId(enemy.bam) === this.uid) {
          enemy.hp -= hit;
          this.bamDamage(enemy, this.uid, hit, now);
          enemy.threat.set(
            this.uid,
            (enemy.threat.get(this.uid) ?? 0) + threat,
          );
          if (enemy.hp <= 0) this.killBam(enemy, now);
        } else {
          this.send(regionRoom(enemy.bam.region), {
            t: 'bam_hit',
            id: enemy.id,
            v: hit,
          });
        }
      } else {
        enemy.hp -= dmg;
        enemy.threat.set(this.uid, (enemy.threat.get(this.uid) ?? 0) + threat);
        if (enemy.hp <= 0) this.killMob(enemy, now);
      }
    } else if (this.raid.host === this.uid) {
      this.applyRaidHit(enemy.id, dmg, threat, this.uid, now);
    } else {
      this.send(this.raid.id, { t: 'hit', id: enemy.id, v: dmg, threat });
    }
    return dmg;
  }

  // Villmarka ---------------------------------------------------------------

  private stepVillmark(now: number) {
    if (this.raid || this.duel || this.dead) {
      this.restStart = 0;
      this.mining = null;
      if (this.race && this.dead)
        this.endRace('Du døde, løpet er avbrutt.', now);
      return;
    }
    const inside = this.region.id === 'villmark';
    const fire =
      inside &&
      VILLMARK_FIRES.some((f) => dist(f.x, f.y, this.x, this.y) < FIRE_R);
    if (!fire || now - this.lastHurt < REST_TIME) this.restStart = 0;
    else if (!this.restStart) this.restStart = now;
    else if (this.restStart > 0 && now - this.restStart >= REST_TIME) {
      this.restStart = -1;
      this.hp = this.maxHp;
      this.fireUntil = now + FIRE_TIME;
      this.say('Du har varmet deg ved bålet. Bålvarme i 10 minutter!', now);
    }
    const mining = this.mining;
    if (mining) {
      if (
        dist(this.x, this.y, mining.x, mining.y) > 10 ||
        this.lastHurt > mining.start
      ) {
        this.mining = null;
        this.say('Hoggingen ble avbrutt.', now);
      } else if (now - mining.start >= MINE_TIME) {
        this.mining = null;
        this.oreReady.set(mining.i, now + ORE_COOLDOWN);
        const gold = Math.round(rand(3000, 6000));
        this.c.gold += gold;
        this.toastGold(gold, now);
        this.save();
      }
    }
    const race = this.race;
    if (!race) return;
    if (!inside) {
      this.endRace('Du forlot Villmarka, løpet er avbrutt.', now);
      return;
    }
    const goal = VILLMARK_RACE.checkpoints[race.next];
    if (dist(goal.x, goal.y, this.x, this.y) > RACE_R) return;
    race.next += 1;
    if (race.next < VILLMARK_RACE.checkpoints.length) {
      this.say(
        `Sjekkpunkt ${race.next}/${VILLMARK_RACE.checkpoints.length}!`,
        now,
      );
      return;
    }
    const time = Math.round((now - race.started) * 100) / 100;
    this.race = null;
    this.say(`Villmarksløpet fullført på ${time.toFixed(1)} s!`, now);
    this.publishLeaderboard({
      mode: 'race',
      value: time,
      name: this.name,
      uid: this.uid,
      at: Date.now(),
    });
    if (!this.c.raceDone) {
      this.c.raceDone = true;
      this.c.gold += RACE_REWARD;
      this.toastGold(RACE_REWARD, now);
    }
    this.save();
  }

  private endRace(text: string, now: number) {
    this.race = null;
    this.say(text, now);
  }

  /** A Stjernemalm rock within reach, and whether it can be mined yet */
  get nearbyOre() {
    if (this.raid || this.duel || this.region.id !== 'villmark') return null;
    const i = VILLMARK_ORES.findIndex(
      (o) => dist(o.x, o.y, this.x, this.y) < ORE_R,
    );
    if (i < 0) return null;
    const wait = (this.oreReady.get(i) ?? 0) - this.clock;
    return { i, wait: Math.max(0, wait) };
  }

  /** Seconds until each rock can be mined again, for drawing them dim */
  oreWait(i: number) {
    return Math.max(0, (this.oreReady.get(i) ?? 0) - this.clock);
  }

  mineOre(i: number) {
    if (this.mining || this.oreWait(i) > 0 || this.dead) return;
    this.mining = { i, x: this.x, y: this.y, start: this.clock };
  }

  get nearbyRaceStart() {
    const start = VILLMARK_RACE.start;
    return (
      !this.raid &&
      !this.duel &&
      !this.race &&
      this.region.id === 'villmark' &&
      dist(start.x, start.y, this.x, this.y) < RACE_R
    );
  }

  startRace() {
    if (!this.nearbyRaceStart) return;
    this.race = { next: 0, started: this.clock };
    this.say('Villmarksløpet har startet! Løp til sjekkpunkt 1.', this.clock);
  }

  get miningLeft() {
    return this.mining
      ? Math.max(0, MINE_TIME - (this.clock - this.mining.start))
      : 0;
  }

  get resting() {
    return this.restStart > 0
      ? Math.min(1, (this.clock - this.restStart) / REST_TIME)
      : 0;
  }

  markPatchSeen(version: number) {
    if ((this.c.patchSeen ?? 0) >= version) return;
    this.c.patchSeen = version;
    this.save();
  }

  /** Gullreinen runs from whoever comes close, and slips away after a while */
  private stepFleeing(bam: Enemy, def: BamDef, dt: number, now: number) {
    if (now - (bam.spawnedAt ?? now) > (def.lifetime ?? 120)) {
      Object.assign(bam, {
        dead: true,
        respawnAt: now + def.respawn,
        damage: undefined,
        engagedAt: undefined,
      });
      bam.threat.clear();
      return;
    }
    const chasers = [
      ...(this.region.id === def.region ? [this.selfMember] : []),
      ...[...this.remotes.values()].filter(
        (r) => r.zone === WORLD && regionAt(r.x, r.y).id === def.region,
      ),
    ]
      .filter((p) => !p.dead && dist(p.x, p.y, bam.x, bam.y) < FLEE_R)
      .sort(
        (a, b) => dist(a.x, a.y, bam.x, bam.y) - dist(b.x, b.y, bam.x, bam.y),
      );
    const near = chasers[0];
    if (near) {
      bam.engagedUntil = now + 3;
      const away = Math.atan2(bam.y - near.y, bam.x - near.x);
      const turn = [0, 0.6, -0.6, 1.3, -1.3, Math.PI / 2, -Math.PI / 2].find(
        (t) => {
          const x = bam.x + Math.cos(away + t) * 200;
          const y = bam.y + Math.sin(away + t) * 200;
          return isWalkable(x, y) && regionAt(x, y).id === def.region;
        },
      );
      const a = away + (turn ?? Math.PI);
      this.stepToward(
        bam,
        bam.x + Math.cos(a) * 200,
        bam.y + Math.sin(a) * 200,
        def.speed,
        dt,
      );
      return;
    }
    if (dist(bam.x, bam.y, bam.home.x, bam.home.y) < 30)
      bam.home = def.lairs[Math.floor(Math.random() * def.lairs.length)];
    this.stepToward(bam, bam.home.x, bam.home.y, def.speed * 0.4, dt);
  }

  private bamDamage(bam: Enemy, from: number, dmg: number, now: number) {
    bam.engagedAt ??= now;
    bam.damage ??= {};
    bam.damage[from] = (bam.damage[from] ?? 0) + dmg;
  }

  /** The world boss you are fighting, for the DPS meter */
  get bamFight() {
    if (this.raid || this.duel) return null;
    return (
      this.bams.find(
        (bam) =>
          !bam.bam?.hits &&
          bam.damage &&
          bam.engagedAt !== undefined &&
          dist(bam.x, bam.y, this.x, this.y) < BAM_PVP_RADIUS,
      ) ?? null
    );
  }

  private killBam(enemy: Enemy, now: number) {
    const def = enemy.bam!;
    enemy.dead = true;
    enemy.hp = 0;
    enemy.respawnAt = now + def.respawn;
    enemy.engagedUntil = 0;
    const threshold = Math.max(1, enemy.maxHp * 0.03);
    const weighted = [...enemy.threat.entries()].filter(
      ([id, damage]) => id === this.uid || damage >= threshold,
    );
    const contributors = weighted.map(([id]) => id);
    if (!contributors.includes(this.uid)) contributors.push(this.uid);
    const scrollFor =
      !def.hits && Math.random() < SCROLL_DROP ? pickByWeight(weighted) : null;
    const charmFor =
      def.id === 'urelgen'
        ? pickByWeight(
            Object.entries(enemy.damage ?? {})
              .map(([id, damage]): [number, number] => [Number(id), damage])
              .filter(([id]) => contributors.includes(id)),
          )
        : null;
    this.send(regionRoom(def.region), {
      t: 'bam_died',
      id: enemy.id,
      contributors,
      respawnIn: def.respawn,
      scrollFor,
      charmFor,
    });
    if (contributors.includes(this.uid))
      this.rewardBam(def, now, scrollFor, charmFor);
  }

  private rewardBam(
    def: BamDef,
    now: number,
    scrollFor: number | null = null,
    charmFor: number | null = null,
  ) {
    const first = !(this.c.bamKills[def.id] > 0);
    this.c.bamKills[def.id] = (this.c.bamKills[def.id] ?? 0) + 1;
    if (def.flee) {
      const gold = Math.round(rand(10000, 20000) * (1 + this.mod('gold')));
      this.c.gold += gold;
      this.toastGold(gold, now);
      this.say(
        `Du fikk en Gullsekk med ${gold.toLocaleString('nb-NO')} gull!`,
        now,
      );
      if (Math.random() < 0.3) this.gain(rollMobLoot(80), now, true);
      this.save();
      return;
    }
    const gold = Math.round(
      mobGold(def.level)[1] * 40 * (1 + this.mod('gold')),
    );
    this.c.gold += gold;
    this.toastGold(gold, now);
    // A BAM is worth ~6 normal mobs of its level, scaled by level difference.
    if (grantXp(this.c, mobXp(def.level, this.c.level) * 6)) {
      this.hp = this.maxHp;
      this.say(`Nivå ${this.c.level}!`, now);
    }
    const item =
      def.id === 'urelgen'
        ? makeUrelgenCharm(this.c.cls)
        : makeSetItem(setForLevel(def.level), pickArmorSlot(), def.level);
    if (
      def.id === 'urelgen'
        ? charmFor === this.uid
        : first || Math.random() < 0.35
    )
      this.gain(item, now, true);
    if (def.id !== 'urelgen' && Math.random() < 0.45)
      this.gain(rollMobLoot(def.level), now, true);
    if (scrollFor === this.uid) {
      const scroll = makeUpgradeScroll();
      this.gain(scroll, now, true);
      this.say(`Du fikk ${scroll.name}!`, now);
    }
    this.say(`${def.name} er beseiret!`, now);
    this.shout = { text: `${def.name} er beseiret!`, until: now + 5 };
    this.fx.push({
      kind: 'loot',
      x: this.x,
      y: this.y,
      at: now,
      color: item.rarity,
    });
    this.save();
  }

  private killMob(enemy: Enemy, now: number) {
    const spec = mobStats(enemy.kind as MobKind, enemy.lvl);
    enemy.dead = true;
    enemy.hp = 0;
    enemy.respawnAt = now + MOB_RESPAWN;
    enemy.threat.clear();
    if (enemy.gate) {
      enemy.respawnAt = Number.POSITIVE_INFINITY;
      this.c.gates ??= [];
      if (!this.c.gates.includes(enemy.gate)) {
        this.c.gates.push(enemy.gate);
        const gate = GATES.find((item) => item.id === enemy.gate);
        this.areaPopup = {
          text: `${gate?.guardianName ?? 'Vokteren'} er beseiret!`,
          until: now + 3,
        };
        this.save();
      }
    }
    const gold = Math.round(
      rand(spec.gold[0], spec.gold[1]) * (1 + this.mod('gold')),
    );
    this.c.gold += gold;
    if (grantXp(this.c, mobXp(enemy.lvl, this.c.level))) {
      this.hp = this.maxHp;
      this.say(`Nivå ${this.c.level}!`, now);
    }
    this.fx.push({
      kind: 'gold',
      x: enemy.x,
      y: enemy.y - 20,
      at: now,
      v: gold,
    });
    if (Math.random() < CHARM_DROP_MOB) this.gain(makeCharm(enemy.lvl), now);
    if (Math.random() < 0.35) {
      const item = rollMobLoot(enemy.lvl);
      this.gain(item, now);
      this.fx.push({
        kind: 'loot',
        x: enemy.x,
        y: enemy.y,
        at: now,
        color: item.rarity,
      });
    }
    this.save();
  }

  private applyRaidHit(
    id: string,
    dmg: number,
    threat: number,
    from: number,
    now: number,
  ) {
    const raid = this.raid;
    if (!raid || raid.state !== 'fight') return;
    const enemy = [raid.boss, ...raid.adds].find((e) => e.id === id && !e.dead);
    if (
      !enemy ||
      enemy.variant === 'goblin' ||
      (enemy === raid.boss && raid.boss.invuln)
    )
      return;
    if (this.stoneSkin(raid, enemy, from, now)) return;
    const oven = enemy === raid.boss ? raid.bakeri : undefined;
    const taken = this.hmFloor(
      raid,
      enemy,
      (oven && now < oven.vulnUntil ? dmg * 1.5 : dmg) *
        this.hmArmor(raid, enemy),
      now,
    );
    if (this.crystalHit(raid, enemy, from, taken)) return;
    if (enemy === raid.boss || enemy.variant === 'dragon')
      raid.damage[from] = (raid.damage[from] ?? 0) + taken;
    if (oven && oven.shield > 0) {
      oven.shield = Math.max(0, oven.shield - taken);
      return;
    }
    enemy.hp -= taken;
    enemy.threat.set(from, (enemy.threat.get(from) ?? 0) + threat);
    if (enemy.hp > 0) return;
    enemy.hp = 0;
    enemy.dead = true;
    if (enemy.variant === 'cub') this.cubDied(raid, enemy, now);
    if (raid.fimbul) {
      if (enemy.variant === 'dragon' && enemy.dragon) {
        if (!raid.fimbul.killed.includes(enemy.dragon)) {
          raid.fimbul.killed.push(enemy.dragon);
        }
        if (raid.hm) {
          this.raidShout('Stillfrost! Stå helt stille!', now);
          this.hmGoal(raid, 'Stå stille!', 3, now);
          this.hmEffect(raid, 'all', { k: 'still' }, now);
          if (raid.hm.floorsDone.at(-1)?.startsWith('dragon:'))
            raid.hm.floor = 0;
        }
        if (!raid.fimbul.firstDeath) {
          raid.fimbul.firstDeath = now;
          const window = this.twinWindow(raid);
          this.raidShout(
            `${enemy.displayName ?? 'Dragen'} falt! Drep de andre innen ${window} s!`,
            now,
          );
        } else {
          this.raidShout(`${enemy.displayName ?? 'Dragen'} er beseiret!`, now);
        }
      } else if (enemy.variant === 'seal') {
        raid.fimbul.heartUntil = now + 10;
        raid.boss.invuln = false;
        const remaining = raid.adds.filter(
          (add) => add.variant === 'seal' && !add.dead,
        ).length;
        this.raidShout(
          remaining
            ? 'Seglet brister! Angrip Vinterdragen nå!'
            : 'Alle seglene er brutt! Full skade!',
          now,
        );
      }
    }
    if (enemy === raid.boss) {
      if (raid.hm?.room === 'mini') {
        this.enterPath(raid, now);
        return;
      }
      if (raid.kind === 'mecha' && !raid.mecha?.split) {
        this.startMechaSplit(raid, now);
        return;
      }
      if (raid.bakeri && raid.bakeri.stage < BAKERI.bosses.length - 1) {
        if (raid.hm) this.enterPath(raid, now);
        else this.nextBakeriStage(raid, now);
        return;
      }
      this.send(raid.id, {
        t: 'end',
        result: 'won',
        time: raid.started ? now - raid.started : 0,
        damage: raid.damage,
      });
      this.endRaid('won', now);
    }
  }

  private endRaid(result: 'won' | 'wiped', now: number) {
    const raid = this.raid;
    if (!raid || raid.state === 'won' || raid.state === 'wiped') return;
    raid.state = result;
    raid.endAt = now + (result === 'wiped' ? 4 : 12);
    this.tele = [];
    this.scheduled = [];
    if (result === 'wiped') {
      this.shout = {
        text: `Gruppen ble utslettet av ${RAID_DEFS[raid.kind].name}…`,
        until: now + 5,
      };
      return;
    }
    const def = RAID_DEFS[raid.kind];
    raid.boss.dead = true;
    this.shout = { text: `${def.name} er beseiret! God jul!`, until: now + 6 };
    if (raid.rewarded) return;
    raid.rewarded = true;
    const time = raid.started ? now - raid.started : 0;
    const damage = raid.damage[this.uid] ?? 0;
    const at = Date.now();
    const hard = raid.hard || undefined;
    this.publishLeaderboard({
      mode: 'time',
      kind: raid.kind,
      hard,
      value: Math.round(time * 100) / 100,
      name: this.name,
      uid: this.uid,
      at,
    });
    this.publishLeaderboard({
      mode: 'dps',
      kind: raid.kind,
      hard,
      value: Math.round(damage / Math.max(1, time)),
      name: this.name,
      uid: this.uid,
      at,
    });
    const clearKey = raid.hard ? `${raid.kind}-hm` : raid.kind;
    const first = !(this.c.bossClears[clearKey] > 0);
    this.c.bossClears[clearKey] = (this.c.bossClears[clearKey] ?? 0) + 1;
    const loot = rollBossLoot(raid.kind, first, raid.hard);
    if (Math.random() < CHARM_DROP_BOSS) loot.push(makeCharm(def.level));
    if (raid.kind === 'hjort' && (first || Math.random() < 0.25))
      loot.push(makeAuroraCharm(this.c.cls));
    this.gain(makeLootBag(raid.kind, loot), now, true);
    const gold = Math.round(
      (raid.kind === 'dragon20'
        ? 100000
        : raid.kind === 'dragon6'
          ? 50000
          : raid.kind === 'mecha'
            ? 20000
            : raid.kind === 'troll'
              ? 25000
              : raid.kind === 'bakeri'
                ? 22000
                : raid.kind === 'hjort'
                  ? 40000
                  : raid.kind === 'redet'
                    ? 60000
                    : 5000) * (raid.hard ? 1.5 : 1),
    );
    const xp = raidXp(raid.kind, raid.members.length);
    this.c.gold += gold;
    this.toastGold(gold, now);
    if (grantXp(this.c, xp)) this.say(`Nivå ${this.c.level}!`, now);
    this.save();
  }

  openLootBag(id: string) {
    const index = this.c.inventory.findIndex(
      (item) => item.id === id && item.type === 'lootbag',
    );
    if (index < 0) return null;
    const contents = this.c.inventory[index].contents ?? [];
    this.c.inventory.splice(index, 1, ...contents);
    this.save();
    return contents;
  }

  skillInfo(skill: SkillKey, now: number) {
    const info = this.baseSkillInfo(skill, now);
    if (skill !== 'primary') return info;
    return {
      ...info,
      text: `${info.text} Angrip rett etter unnvik for et utfall.`,
    };
  }

  private baseSkillInfo(skill: SkillKey, now: number) {
    const atk = attack(this.c);
    const scale =
      this.c.cls === 'healer'
        ? HEALER_DAMAGE
        : this.c.cls === 'tank'
          ? TANK_DAMAGE
          : 1;
    const hit = (mult: number) => String(Math.round(atk * mult * scale));
    const heals = (mult: number) =>
      String(Math.round(atk * mult * (1 + this.mod('heal'))));
    const secs = (v: number) => `${v.toFixed(v < 10 ? 1 : 0)} s`;
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const cd: [string, string] = [
      'Ventetid',
      secs(skill === 'dodge' ? this.dodgeCooldown : this.cooldown(skill, now)),
    ];
    const info = (
      text: string,
      stats: [string, string][],
    ): { text: string; stats: [string, string][] } => ({ text, stats });
    if (skill === 'dodge')
      return info(
        `Rull dit du går og unngå all skade et øyeblikk. Du kan rulle to ganger på rad før den lades opp igjen.${this.c.cls === 'tank' ? ' Bruker blokk-energi.' : ''}`,
        [
          ['Usårbar', secs(0.35)],
          ['Andre rull innen', secs(DODGE_WINDOW)],
          ...(this.c.cls === 'tank'
            ? [['Energi', String(TANK_DODGE_COST)] as [string, string]]
            : []),
          cd,
        ],
      );
    const spinCycle = this.mod('spinEvery') ? 2 : 3;
    const talent = this.activeTalent(skill);
    switch (talent?.id ?? `${this.c.cls}:${skill}`) {
      case 'damage:primary':
        return info(
          `Hogg i en bue foran deg. Hvert ${spinCycle === 2 ? 'andre' : 'tredje'} hugg på rad blir Virvelvind rundt deg. Virvelvind gir combo når den treffer.`,
          [
            ['Skade', hit(this.power('primary'))],
            [
              'Virvelvind',
              hit(1.6 * this.power('spin') * this.power('primary')),
            ],
            cd,
          ],
        );
      case 'damage:secondary':
        return info(
          'Stå stille og parer. Blir du truffet i vinduet, tar du ingen skade og slår tilbake rundt deg. Avbryter Stormløp.',
          [
            ['Vindu', secs(PARRY_WINDOW + this.mod('parryWindow'))],
            ['Motslag', hit(2.5 * this.power('secondary'))],
            ['Combo', `+${3 + this.mod('parryCombo')}`],
            cd,
          ],
        );
      case 'damage:q':
        return info('Storm fremover og skad alt du passerer.', [
          ['Skade', hit(1.5 * this.power('q'))],
          ['Combo', '+1'],
          cd,
        ]);
      case 'damage:e':
        return info(
          'Hopp bak nærmeste fiende innen rekkevidde og stikk den i ryggen.',
          [['Skade', hit(2.2 * this.power('e'))], ['Combo', '+2'], cd],
        );
      case 'sverdstorm': {
        const full =
          (0.5 + 0.25 * this.maxCombo) *
          this.power('ult') *
          (1 + this.mod('ultFull'));
        return info(
          `Bruk all combo på en stor serie med hugg. Krever minst ${ULT_MIN_COMBO} combo, og full combo gir garantert kritisk treff.`,
          [
            [
              'Skade nå',
              this.combo >= ULT_MIN_COMBO
                ? hit((0.5 + 0.25 * this.combo) * this.power('ult'))
                : 'for lite combo',
            ],
            [`Ved ${this.maxCombo} combo`, hit(full)],
            cd,
          ],
        );
      }
      case 'tank:primary':
        return info(
          this.mod('tankSpin')
            ? 'Slå med skjoldet i en bred bue. Hvert tredje slag snurrer og lammer fiender rundt deg.'
            : 'Slå med skjoldet i en bred bue.',
          [['Skade', hit(1.1 * this.power('primary'))], cd],
        );
      case 'tank:secondary':
        return info(
          'Hold for å stoppe angrep forfra. Slag svakere enn terskelen stoppes helt, sterkere slag blir dempet. Blokker rett før treffet for en perfekt blokk. Bruker blokk-energi. I raids beskytter skjoldet også venner som står bak deg, men du tar mer skade for hver du dekker.',
          (() => {
            const even = this.myBlockStats(this.c.level);
            return [
              ['Blokk', String(shieldPower(this.c.equipment.weapon))],
              ['Terskel (samme nivå)', String(Math.round(even.threshold))],
              ['Demping', pct(even.reduction)],
              [
                'Perfekt blokk',
                `${secs(PERFECT_BLOCK_WINDOW)} · dobbel terskel`,
              ],
              ['Energi', `${Math.round(this.blockEnergy)}/${BLOCK_ENERGY}`],
              [
                'Dekker bak deg',
                `${Math.round(220 * (1 + this.mod('blockReach')))} unna`,
              ],
              ['Ekstra skade per venn', pct(BLOCK_COVER_COST)],
            ] as [string, string][];
          })(),
        );
      case 'tank:q':
        return info(
          'Tving alle fiender i nærheten til å angripe deg i 6 s, og skad dem som står helt inntil.',
          [['Skade', hit(0.8 * this.power('q'))], cd],
        );
      case 'tank:e':
        return info(
          'Støt skjoldet fremover uten å flytte deg, lam fiendene du treffer og svekk dem så de tar mer skade fra alle, også bosser. Hvert slag du blokkerer lader skjoldet (perfekt blokk lader dobbelt), og Skjoldstøt slipper ut ladningen. Fulladet gir det også en sjokkbølge rundt deg.',
          [
            ['Skade', hit(1.8 * this.power('e'))],
            [
              'Ladning',
              `${now < this.chargeUntil ? this.charge : 0}/${CHARGE_MAX} · +${pct(CHARGE_STEP)} skade per ladning`,
            ],
            ['Lammelse', secs(1.5)],
            ['Svekket', `+${pct(EXPOSE_BONUS)} skade i ${secs(EXPOSE_TIME)}`],
            cd,
          ],
        );
      case 'vern':
        return info(
          'Gruppen din rundt deg tar mye mindre skade og kan ikke falle under 1 liv mens det varer.',
          [
            ['Mindre skade', pct(this.dpReduction)],
            ['Varighet', secs(DP_DURATION + this.mod('dpTime'))],
            cd,
          ],
        );
      case 'healer:primary':
        return info(
          'Skyt en isbolt som eksploderer ved treff eller på slutten av rekkevidden. Eksplosjonen skader fiender og helbreder allierte rundt seg.',
          [
            ['Skade', hit(1.15 * this.power('primary'))],
            ['Eksplosjon', hit(1.15 * this.power('primary') * BOLT_BURST_DMG)],
            [
              'Helbreder',
              String(
                Math.round(atk * BOLT_BURST_HEAL * (1 + this.mod('heal'))),
              ),
            ],
            ...(this.mod('boltHeal')
              ? [
                  ['Helbreder', `${pct(this.mod('boltHeal'))} av skaden`] as [
                    string,
                    string,
                  ],
                ]
              : []),
            cd,
          ],
        );
      case 'healer:secondary':
        return info(
          'Helbred allierte rundt deg, og skad og frys fiendene i ringen.',
          [
            [
              'Helbreder',
              String(
                Math.round(
                  FROST_HEAL *
                    atk *
                    (1 + this.mod('frostHeal')) *
                    (1 + this.mod('heal')),
                ),
              ),
            ],
            ['Skade', hit(1.4 * this.power('secondary'))],
            cd,
          ],
        );
      case 'healer:q':
        return info(
          'Gi deg selv og allierte rundt deg mer skade, angrepshastighet og kritiske treff.',
          [
            ['Skade', `+${pct(BLESS_BONUS - 1 + this.mod('blessPower'))}`],
            ['Angrepshastighet', `+${BLESS_HASTE}%`],
            ['Kritisk sjanse', `+${BLESS_CRIT}%`],
            ['Kritisk skade', `+${pct(BLESS_CRIT_DMG)}`],
            ['Varighet', secs(BLESS_DURATION + this.mod('blessTime'))],
            cd,
          ],
        );
      case 'healer:e':
        return info('Reis opp en falt alliert ved siden av deg i en raid.', [
          ['Liv', this.mod('reviveFull') ? '100%' : '50%'],
          cd,
        ]);
      case 'lysand':
        return info(
          'Sett ut en lysånd som helbreder allierte rundt seg og skyter isbolter. Allierte i sirkelen tar 15 % mindre skade.',
          [
            [
              'Helbreder',
              `${Math.round(0.8 * atk * (1 + this.mod('thrallHeal')) * (1 + this.mod('heal')))} / s`,
            ],
            ['Skade', hit(0.6)],
            ['Varighet', secs(THRALL_DURATION + this.mod('thrallTime'))],
            cd,
          ],
        );
    }
    const text = talent?.text ?? '';
    switch (talent?.id) {
      case 'storhugg':
        return info(text, [
          [
            'Skade nå',
            this.combo >= ULT_MIN_COMBO
              ? hit(1 + 0.75 * this.combo)
              : 'for lite combo',
          ],
          [
            `Ved ${this.maxCombo} combo`,
            hit((1 + 0.75 * this.maxCombo) * (1 + this.mod('ultFull'))),
          ],
          cd,
        ]);
      case 'snoskred':
        return info(text, [
          ['Skade', hit(8 * (1 + this.mod('avalanche')))],
          ['Lammer', secs(1)],
          cd,
        ]);
      case 'kastekniv':
        return info(text, [
          ['Skade', hit(1.2)],
          ['Blødning', `${hit(0.9)} over 3 s`],
          cd,
        ]);
      case 'sprang':
        return info(text, [['Skade', hit(1.8)], cd]);
      case 'kutteserie':
        return info(text, [['Skade', `6 × ${hit(0.6)}`], cd]);
      case 'nadestot':
        return info(text, [['Skade', hit(4)], ['Under 30% liv', hit(8)], cd]);
      case 'skyggedans':
        return info(text, [['Skade', `3 × ${hit(1.6)}`], cd]);
      case 'skjoldkast':
        return info(text, [['Skade', `3 × ${hit(1.2)}`], cd]);
      case 'lansestot':
        return info(text, [['Skade', hit(2.2)], cd]);
      case 'krok':
        return info(text, [['Skade', hit(0.8)], cd]);
      case 'bakkeslag':
        return info(text, [['Skade', `3 × ${hit(1)}`], cd]);
      case 'istapp':
        return info(text, [['Skade', hit(3)], cd]);
      case 'snofall':
        return info(text, [['Skade', `8 × ${hit(0.5)}`], cd]);
      case 'isfall':
        return info(text, [['Skade', hit(6)], cd]);
      case 'helende-bolge':
        return info(text, [['Helbreder', heals(4)], cd]);
      case 'lysregn':
        return info(text, [['Helbreder', `5 × ${heals(1)}`], cd]);
    }
    return info(text, [cd]);
  }

  private mod(key: Mod) {
    const fire =
      (key === 'dmg' || key === 'speed') && this.clock < this.fireUntil
        ? FIRE_BONUS
        : 0;
    return (mods(this.c)[key] ?? 0) + this.buff(key) + fire;
  }

  /** The part of a mod that comes from short buffs and conditions */
  private buff(key: Mod) {
    let value = 0;
    this.procs.forEach((proc) => {
      if (this.clock < proc.until) value += proc.mods[key] ?? 0;
    });
    talentConds(this.c.cls, this.c.talents).forEach(([cond, extra]) => {
      if (extra[key] && this.holds(cond)) value += extra[key] ?? 0;
    });
    return value;
  }

  private holds(cond: Cond) {
    switch (cond) {
      case 'ulting':
        return this.ultCast !== null;
      case 'lowHp':
        return this.hp < this.maxHp * 0.35;
      case 'still':
        return !this.move.x && !this.move.y;
      case 'fullCombo':
        return this.combo >= this.maxCombo;
    }
  }

  private fire(trigger: Trigger, now: number) {
    talentProcs(this.c.cls, this.c.talents).forEach(([key, proc]) => {
      if (proc.on !== trigger) return;
      if (proc.team) {
        this.teamBuff(key, proc.mods ?? {}, proc.for, now, {
          shield: proc.shield,
        });
      } else {
        this.applyBuff(key, proc.mods ?? {}, proc.for, now);
      }
    });
  }

  private applyBuff(
    key: string,
    extra: Mods,
    time: number,
    now: number,
    shield = 0,
    untargetable = false,
  ) {
    if (this.dead) return;
    this.procs.set(key, { mods: extra, until: now + time });
    if (shield > 0) {
      this.shield = {
        hp: Math.max(now < this.shield.until ? this.shield.hp : 0, shield),
        until: now + time,
      };
    }
    if (untargetable)
      this.iframesUntil = Math.max(this.iframesUntil, now + time);
  }

  /** Buffs you and allies near a point. Shield is a share of each receiver's max HP */
  private teamBuff(
    key: string,
    extra: Mods,
    time: number,
    now: number,
    {
      shield = 0,
      shieldHp = 0,
      untargetable = false,
      x = this.x,
      y = this.y,
      radius = 300,
    }: {
      shield?: number;
      shieldHp?: number;
      untargetable?: boolean;
      x?: number;
      y?: number;
      radius?: number;
    } = {},
  ) {
    if (dist(this.x, this.y, x, y) < radius) {
      this.applyBuff(
        key,
        extra,
        time,
        now,
        this.maxHp * shield + shieldHp,
        untargetable,
      );
    }
    const allies = this.allies.filter(
      (p) =>
        !p.dead &&
        p.id !== this.uid &&
        dist(p.x, p.y, x, y) < radius &&
        this.isAlly(p.id),
    );
    if (!allies.length) return;
    this.send(this.zone, {
      t: 'buff',
      to: allies.map((p) => p.id),
      k: key,
      mods: extra,
      for: time,
      shield,
      shieldHp,
      untargetable,
    });
  }

  private debuff(
    targets: Enemy[],
    kind: 'expose' | 'weak' | 'frostbite' | 'slow' | 'stun',
    time: number,
    now: number,
    power = 0,
  ) {
    const until = now + time * (1 + this.mod('debuffTime'));
    if (kind === 'expose' || kind === 'weak' || kind === 'frostbite') {
      targets.forEach((e) => this.markEnemy(e, kind, until, power));
      if (targets.length) {
        this.shareMark(
          targets.map((e) => e.id),
          kind,
          until - now,
          power,
        );
      }
      return;
    }
    const small = targets.filter((e) => e.kind !== 'boss');
    if (kind === 'slow') {
      small.forEach((e) => (e.slowUntil = Math.max(e.slowUntil ?? 0, until)));
      return;
    }
    const stunUntil = now + (until - now) * (1 + this.mod('stunTime'));
    small.forEach(
      (e) => (e.stunnedUntil = Math.max(e.stunnedUntil, stunUntil)),
    );
    if (this.mod('stunExpose')) this.debuff(small, 'expose', EXPOSE_TIME, now);
  }

  private markEnemy(
    e: Enemy,
    kind: 'expose' | 'weak' | 'frostbite',
    until: number,
    power: number,
  ) {
    const now = this.clock;
    if (kind === 'frostbite') {
      e.frostbite = power || FROSTBITE_BONUS;
      e.frostbiteUntil = Math.max(e.frostbiteUntil ?? 0, until);
      const shredded = now < (e.shredUntil ?? 0) ? (e.shred ?? 0) : 0;
      e.shred = Math.min(SHRED_MAX, shredded + 1);
      e.shredUntil = now + SHRED_TIME;
      return;
    }
    if (kind === 'expose') {
      const bonus = power || EXPOSE_BONUS;
      const active = now < (e.exposedUntil ?? 0);
      e.exposeBonus = active ? Math.max(e.exposeBonus ?? 0, bonus) : bonus;
      e.exposedUntil = Math.max(e.exposedUntil ?? 0, until);
      return;
    }
    const strength = Math.max(power, this.mod('weakPower'));
    const active = e.weak && now < e.weak.until;
    e.weak = {
      until: Math.max(active ? e.weak!.until : 0, until),
      power: active ? Math.max(e.weak!.power, strength) : strength,
    };
  }

  private weakOf(e: Enemy, now: number) {
    return e.weak && now < e.weak.until ? e.weak.power : 0;
  }

  private stepTicks(now: number) {
    this.ticks = this.ticks.filter((tick) => {
      while (tick.next <= tick.until && now >= tick.next) {
        tick.run(tick.next);
        tick.next += tick.every;
      }
      return tick.next <= tick.until;
    });
  }

  private repeat(
    times: number,
    every: number,
    now: number,
    run: (now: number) => void,
    delay = 0,
  ) {
    this.ticks.push({
      next: now + delay,
      every,
      until: now + delay + every * (times - 1),
      run,
    });
  }

  private power(skill: SkillKey | 'spin' | 'dash') {
    return 1 + this.mod(`dmg:${skill}`);
  }

  get dodgeCooldown() {
    return DODGE_CD * (1 - this.mod('dodgeCd'));
  }

  dodgeCharges(now: number) {
    if (this.c.cls === 'tank' && this.blockEnergy < TANK_DODGE_COST) return 0;
    if (now < this.dodgeWindow) return 1;
    return now >= (this.cds.dodge ?? 0) ? DODGE_CHARGES : 0;
  }

  private stepDots(now: number) {
    this.dots = this.dots.filter((dot) => {
      if (now < dot.next) return true;
      const enemy = this.enemies.find((e) => e.id === dot.id);
      if (!enemy) return false;
      this.strike(enemy, dot.mult, now, false, true);
      dot.next += 0.5;
      return now < dot.until;
    });
  }

  get maxCombo() {
    return MAX_COMBO + this.mod('maxCombo');
  }

  private get dpReduction() {
    return DP_REDUCTION + this.mod('dpPower');
  }

  get talentPoints() {
    const unlocked = TALENT_LEVELS[this.c.cls].filter(
      (lvl) => this.c.level >= lvl,
    ).length;
    return Math.max(0, unlocked - (this.c.talents?.length ?? 0));
  }

  learnTalent(id: string) {
    const talent = talentById(this.c.cls, id);
    const picks = (this.c.talents ??= []);
    if (!talent || !canPick(this.c.cls, this.c.level, picks, talent)) return;
    picks.push(id);
    this.c.talents = [...picks];
    this.hp = Math.min(this.hp, this.maxHp);
    this.save();
  }

  get canReset() {
    return !!this.c.talents?.length && this.c.gold >= this.resetCost;
  }

  get resetCost() {
    return RESET_COST_PER_LEVEL * this.c.level;
  }

  get atBank() {
    return this.nearbyVillager?.role === 'bank';
  }

  /** Moves an item between the backpack and the bank, only while standing at the Bankier */
  moveBank(itemId: string, toBank: boolean) {
    if (!this.atBank) return;
    const bank = (this.c.bank ??= []);
    const from = toBank ? this.c.inventory : bank;
    const to = toBank ? bank : this.c.inventory;
    const index = from.findIndex((item) => item.id === itemId);
    if (index < 0) return;
    if (to.length >= (toBank ? BANK_SIZE : INVENTORY_SIZE)) {
      this.say(toBank ? 'Banken er full.' : 'Ryggsekken er full.');
      return;
    }
    to.push(...from.splice(index, 1));
    this.save();
  }

  /** The first rename is free, then each one costs twice the last */
  get renameCost() {
    const done = this.c.renames ?? 0;
    return done ? RENAME_BASE_COST * 2 ** (done - 1) : 0;
  }

  rename(value: string) {
    const name = cleanName(value);
    if (!name || name === this.name) return false;
    if (this.c.gold < this.renameCost) {
      this.say('Du har ikke nok gull.');
      return false;
    }
    this.c.gold -= this.renameCost;
    this.c.renames = (this.c.renames ?? 0) + 1;
    this.c.name = name;
    this.name = name;
    this.say(`Du heter nå ${name}.`);
    this.save();
    return true;
  }

  get classChangeCost() {
    return CLASS_CHANGE_COST_PER_LEVEL * this.c.level;
  }

  canChangeClass(cls: Cls) {
    return (
      cls !== this.c.cls &&
      !this.c.alts?.some((alt) => alt.cls === cls) &&
      !this.raid &&
      !this.duel &&
      this.c.gold >= this.classChangeCost &&
      this.c.inventory.length + 2 <= INVENTORY_SIZE
    );
  }

  /** Old weapon and charm go to the bag, and talents start over */
  changeClass(cls: Cls) {
    if (!this.canChangeClass(cls)) return;
    this.c.gold -= this.classChangeCost;
    const { weapon, charm } = this.c.equipment;
    if (weapon) this.c.inventory.push(weapon);
    this.c.cls = cls;
    this.c.equipment.weapon = makeWeapon(
      CLASS_WEAPON[cls],
      'common',
      this.c.level,
    );
    if (charm && !forMyClass(this.c, charm)) {
      this.c.inventory.push(charm);
      this.c.equipment.charm = null;
    }
    this.c.talents = [];
    this.combo = 0;
    this.hp = this.maxHp;
    this.save();
  }

  resetTalents() {
    if (!this.canReset) return;
    this.c.gold -= this.resetCost;
    this.c.talents = [];
    this.combo = 0;
    this.hp = Math.min(this.hp, this.maxHp);
    this.save();
  }

  cooldown(skill: Exclude<SkillKey, 'dodge'>, now: number) {
    const bonus = now < this.blessUntil ? BLESS_HASTE : 0;
    const base =
      this.activeTalent(skill)?.skill?.cd ??
      SKILLS[this.c.cls][skill as BaseSkill][1];
    return (
      (base * (1 - this.mod(`cd:${skill}`)) * (1 - this.mod('cdr'))) /
      (1 + (haste(this.c) + this.buff('haste') + bonus) / 100)
    );
  }

  /** The talent behind your R skill or a 1/2/3 skill */
  activeTalent(skill: SkillKey) {
    if (skill === 'ult') return pickedUlt(this.c.cls, this.c.talents);
    if (skill === 's1' || skill === 's2' || skill === 's3') {
      return pickedSkill(this.c.cls, this.c.talents ?? [], skill);
    }
    return undefined;
  }

  skillName(skill: SkillKey) {
    if (skill === 'dodge') return 'Unnvik';
    return (
      this.activeTalent(skill)?.name ??
      SKILLS[this.c.cls][skill as BaseSkill][0]
    );
  }

  get hasCombo() {
    return this.ultUnlocked && usesCombo(this.c.cls, this.c.talents);
  }

  get ultUnlocked() {
    return this.c.level >= ULT_LEVEL;
  }

  private addCombo(amount: number, now: number) {
    if (!this.hasCombo || amount <= 0) return;
    this.combo = Math.min(this.maxCombo, this.combo + amount);
    this.comboAt = now;
  }

  useSkill(skill: SkillKey, now: number) {
    if (
      this.dead ||
      now < this.stunUntil ||
      (this.raid && this.raid.state !== 'fight')
    )
      return;
    if (skill === 'ult' && !this.ultUnlocked) return;
    if (now < this.rootUntil) return;
    if (
      (skill === 's1' || skill === 's2' || skill === 's3') &&
      !this.activeTalent(skill)
    )
      return;
    if (this.ultCast) {
      if (skill !== 'dodge') return;
      this.ultCast = null;
    }
    if (skill === 'dodge') {
      const charges = this.dodgeCharges(now);
      if (charges < 1) return;
      const moving = this.move.x || this.move.y;
      const ang = moving ? Math.atan2(this.move.y, this.move.x) : this.ang;
      this.dodgeWindow = charges > 1 ? now + DODGE_WINDOW : 0;
      this.cds.dodge = Math.max(now, this.dodgeWindow) + this.dodgeCooldown;
      this.iframesUntil = now + 0.35;
      this.dodgeAt = now;
      if (this.c.cls === 'tank') {
        this.blockEnergy -= TANK_DODGE_COST;
        this.blockRestAt = now + BLOCK_REGEN_DELAY;
      }
      if (this.mod('dodgeParry')) this.cds.secondary = 0;
      this.fire('dodge', now);
      this.dash = {
        vx: Math.cos(ang) * 720,
        vy: Math.sin(ang) * 720,
        until: now + 0.25,
      };
      return;
    }
    if (!this.ready(skill, now)) return;
    const moving = this.move.x || this.move.y;
    const ang =
      this.c.cls === 'damage' && skill === 'q' && moving
        ? Math.atan2(this.move.y, this.move.x)
        : Math.atan2(this.aim.y - this.y, this.aim.x - this.x);
    this.ang = ang;
    const previous = this.lastSkill;
    this.lastSkill = skill;
    const used = this.cast(skill, ang, now);
    if (used === false) {
      this.lastSkill = previous;
      return;
    }
    this.attacks += 1;
    const cooldown = this.cooldown(skill, now);
    this.cds[skill] = now + cooldown;
    if (skill === 'e') this.jegerFloor = now + cooldown * JEGER_FLOOR;
    this.fire(`cast:${skill}`, now);
  }

  private stepTutorial(dt: number, now: number) {
    const t = this.tutorial;
    if (!t) return;
    if (t.step === 0) {
      t.moved += Math.hypot(this.velX, this.velY) * dt;
      if (t.moved > 250) t.step = 1;
    } else if (t.step === 1 && this.dash) {
      t.step = 2;
      const spot = [
        {
          x: this.x + Math.cos(this.ang) * 160,
          y: this.y + Math.sin(this.ang) * 160,
        },
        { x: this.x, y: this.y - 160 },
        { x: this.x, y: this.y + 160 },
      ].find((p) => isWalkable(p.x, p.y)) ?? { x: this.x, y: this.y };
      const dummy = makeEnemy(
        'snomann',
        spot.x,
        spot.y,
        mobStats('snomann', 1).hp,
        1,
        this.region.id,
      );
      dummy.displayName = 'Treningssnømann';
      dummy.busyUntil = Number.POSITIVE_INFINITY;
      dummy.nextAttack = Number.POSITIVE_INFINITY;
      t.dummy = dummy;
      this.mobs.push(dummy);
    } else if (t.step === 2 && t.dummy?.dead) {
      this.endTutorial(true, now);
    }
  }

  endTutorial(reward: boolean, now: number) {
    const dummy = this.tutorial?.dummy;
    this.mobs = this.mobs.filter((mob) => mob !== dummy);
    this.tutorial = null;
    this.c.tutorialDone = true;
    if (reward) {
      while (this.c.level < 3) {
        grantXp(this.c, xpNext(this.c.level) - this.c.xp);
      }
      this.hp = this.maxHp;
    }
    this.x = SPAWN.x;
    this.y = SPAWN.y;
    this.say(
      reward ? 'Nivå 3! Velkommen til Julebyen!' : 'Velkommen til Julebyen!',
      now,
    );
    this.save();
  }

  private shareExpose(ids: string[]) {
    this.shareMark(ids, 'expose', EXPOSE_TIME, EXPOSE_BONUS);
  }

  private shareMark(
    ids: string[],
    kind: 'expose' | 'weak' | 'frostbite',
    time: number,
    power: number,
  ) {
    const data = { t: kind, ids, for: time, power };
    if (this.raid) {
      this.send(this.raid.id, data);
      return;
    }
    const bam = this.bams.find((b) => ids.includes(b.id) && b.bam);
    if (bam?.bam) this.send(regionRoom(bam.bam.region), data);
  }

  private coneHit(
    ang: number,
    range: number,
    arc: number,
    mult: number,
    now: number,
    forceCrit = false,
    smear = true,
    onHit?: (e: Enemy) => void,
  ) {
    if (smear) {
      this.fx.push({
        kind: 'swing',
        x: this.x,
        y: this.y,
        at: now,
        a: ang,
        r: range,
        arc,
      });
    }
    const enemies = this.enemies.filter((e) =>
      inCone(e.x, e.y, this.x, this.y, ang, range + 20, arc),
    );
    enemies.forEach((e) => {
      this.strike(e, mult, now, forceCrit);
      onHit?.(e);
    });
    const players = this.pvpTargets.filter((r) =>
      inCone(r.x, r.y, this.x, this.y, ang, range + 20, arc),
    );
    players.forEach((r) => this.strikePlayer(r, mult, now));
    return enemies.length + players.length;
  }

  private dashHit(
    ang: number,
    length: number,
    mult: number,
    now: number,
    stun = 0,
    move = true,
  ) {
    const ex = this.x + Math.cos(ang) * length;
    const ey = this.y + Math.sin(ang) * length;
    const enemies = this.enemies.filter(
      (e) => segmentDist(e.x, e.y, this.x, this.y, ex, ey) < 50,
    );
    enemies.forEach((e) => {
      this.strike(e, mult, now);
      if (stun && e.kind !== 'boss') e.stunnedUntil = now + stun;
    });
    const players = this.pvpTargets.filter(
      (r) => segmentDist(r.x, r.y, this.x, this.y, ex, ey) < 50,
    );
    players.forEach((r) => this.strikePlayer(r, mult, now));
    if (!move) return enemies.length + players.length;
    this.dash = {
      vx: (Math.cos(ang) * length) / 0.2,
      vy: (Math.sin(ang) * length) / 0.2,
      until: now + 0.2,
    };
    this.iframesUntil = Math.max(this.iframesUntil, now + 0.2);
    return enemies.length + players.length;
  }

  private utfall(ang: number, now: number) {
    const power = this.power('dash');
    if (this.c.cls === 'damage') {
      if (this.coneHit(ang, 120, rad(45), 2 * power, now))
        this.addCombo(1 + this.mod('dashCombo'), now);
    } else if (this.c.cls === 'tank') {
      this.coneHit(ang, 90, rad(110), 1.6 * power, now);
      this.enemies
        .filter(
          (e) =>
            e.kind !== 'boss' &&
            inCone(e.x, e.y, this.x, this.y, ang, 110, rad(110)),
        )
        .forEach((e) => (e.stunnedUntil = Math.max(e.stunnedUntil, now + 0.5)));
    } else {
      [-0.25, 0, 0.25].forEach((spread) =>
        this.proj.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang + spread) * BOLT_SPEED,
          vy: Math.sin(ang + spread) * BOLT_SPEED,
          until: now + BOLT_TIME,
          mult: 0.9 * this.power('primary') * power,
          pierce: this.mod('pierce') > 0,
          heals: true,
        }),
      );
    }
  }

  private later(delay: number, now: number, run: (now: number) => void) {
    this.repeat(1, 1, now, run, delay);
  }

  private aimPoint(range: number) {
    const reach = Math.min(dist(this.aim.x, this.aim.y, this.x, this.y), range);
    const ang = Math.atan2(this.aim.y - this.y, this.aim.x - this.x);
    return {
      x: this.x + Math.cos(ang) * reach,
      y: this.y + Math.sin(ang) * reach,
    };
  }

  private near(x: number, y: number, range: number) {
    return this.enemies.filter((e) => dist(e.x, e.y, x, y) < range);
  }

  /** Taunts enemies in range and returns them */
  private taunt(range: number, time: number, now: number) {
    const hit = this.near(this.x, this.y, range);
    hit.forEach((e) => {
      e.taunt = { uid: this.uid, until: now + time };
      e.threat.set(this.uid, Math.max(0, ...e.threat.values()) + 100);
    });
    return hit;
  }

  private boltDebuffs(e: Enemy) {
    const now = this.clock;
    if (this.mod('boltSlow')) this.debuff([e], 'slow', 2, now);
    if (this.mod('boltWeak'))
      this.debuff([e], 'weak', 4, now, this.mod('boltWeak'));
  }

  private thrallDebuff(e: Enemy) {
    if (this.mod('thrallWeak'))
      this.debuff([e], 'weak', 4, this.clock, this.mod('thrallWeak'));
  }

  /** Frostring leftovers: ice that slows and a ring that heals */
  private frostAfter(radius: number, now: number) {
    const { x, y } = this;
    if (this.mod('frostIce')) {
      this.repeat(
        4,
        1,
        now,
        (at) => {
          this.fx.push({
            kind: 'impact',
            x,
            y,
            at,
            r: radius,
            color: '#d8f6ff',
          });
          this.debuff(this.near(x, y, radius), 'slow', 1.2, at);
        },
        1,
      );
    }
    if (this.mod('frostLinger')) {
      this.repeat(
        4,
        1,
        now,
        (at) => {
          this.fx.push({ kind: 'healzone', x, y, at, r: radius });
          this.allies
            .filter((p) => !p.dead && dist(p.x, p.y, x, y) < radius)
            .forEach((p) => this.healAlly(p.id, 0.5 * attack(this.c), at));
        },
        1,
      );
    }
  }

  /** Shows a skill effect here and for everyone else in the room */
  private showFx(fx: Fx) {
    this.fx.push(fx);
    this.send(this.zone, { t: 'fx', fx });
  }

  private castActive(key: string, ang: number, now: number): boolean | void {
    const atk = attack(this.c);
    const ahead = (range: number, arc: number) =>
      this.enemies.filter((e) =>
        inCone(e.x, e.y, this.x, this.y, ang, range + 20, arc),
      );
    switch (key) {
      case 'storhugg': {
        if (this.combo < ULT_MIN_COMBO) {
          this.say(`Storhugg trenger minst ${ULT_MIN_COMBO} combo.`, now);
          return false;
        }
        const full = this.combo >= this.maxCombo;
        const mult =
          (1 + 0.75 * this.combo) * (full ? 1 + this.mod('ultFull') : 1);
        this.combo = 0;
        this.lastSkill = 'storhugg';
        this.rootUntil = now + STORHUGG_WINDUP;
        this.later(STORHUGG_WINDUP, now, (at) => {
          if (this.dead) return;
          this.coneHit(ang, 160, rad(120), mult, at, true, false);
          this.fx.push({ kind: 'quake', x: this.x, y: this.y, at });
        });
        return;
      }
      case 'kampform':
        this.lastSkill = 'kampform';
        this.applyBuff(
          'kampform',
          { dmg: 0.25, crit: 20, critDmg: 0.15, haste: 25, cdr: 0.3 },
          10,
          now,
        );
        this.showFx({ kind: 'kampform', x: this.x, y: this.y, at: now });
        this.say('Kampform!', now);
        return;
      case 'snoskred': {
        const hit: string[] = [];
        const power = 8 * (1 + this.mod('avalanche'));
        const { x, y } = this;
        this.fx.push({ kind: 'avalanche', x, y, at: now, a: ang });
        this.send(this.zone, { t: 'avalanche', x, y, a: ang });
        this.repeat(3, 0.15, now, (at) => {
          const step = Math.round((at - now) / 0.15);
          const sx = x + Math.cos(ang) * step * 150;
          const sy = y + Math.sin(ang) * step * 150;
          const ex = sx + Math.cos(ang) * 150;
          const ey = sy + Math.sin(ang) * 150;
          const struck = this.enemies.filter(
            (e) =>
              !hit.includes(e.id) && segmentDist(e.x, e.y, sx, sy, ex, ey) < 70,
          );
          struck.forEach((e) => {
            hit.push(e.id);
            this.strike(e, power / 3, at);
            this.thrallDebuff(e);
          });
          this.debuff(struck, 'stun', 1, at);
        });
        return;
      }
      case 'kastekniv':
        this.proj.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang) * BOLT_SPEED * 1.2,
          vy: Math.sin(ang) * BOLT_SPEED * 1.2,
          until: now + BOLT_TIME,
          mult: 1.2,
          look: 'knife',
          onHit: (e) =>
            this.dots.push({
              id: e.id,
              until: this.clock + 3,
              next: this.clock + 0.5,
              mult: 0.15,
            }),
        });
        return;
      case 'kamprop':
        this.applyBuff('kamprop', { dmg: 0.2, haste: 20 }, 6, now);
        this.showFx({ kind: 'warcry', x: this.x, y: this.y, at: now });
        return;
      case 'sprang': {
        const to = this.aimPoint(250);
        const reach = dist(to.x, to.y, this.x, this.y);
        const from = { x: this.x, y: this.y };
        this.dash = {
          vx: (Math.cos(ang) * reach) / 0.25,
          vy: (Math.sin(ang) * reach) / 0.25,
          until: now + 0.25,
        };
        this.iframesUntil = Math.max(this.iframesUntil, now + 0.25);
        this.later(0.25, now, (at) => {
          this.lastSkill = 'spin';
          this.attacks += 1;
          this.showFx({
            kind: 'leap',
            x: this.x,
            y: this.y,
            at,
            tx: from.x,
            ty: from.y,
          });
          if (this.coneHit(this.ang, 95, Math.PI * 2, 1.8, at, false, false))
            this.addCombo(1, at);
        });
        return;
      }
      case 'roykbombe': {
        const { x, y } = this;
        this.nextCrit = true;
        this.fx.push({ kind: 'smoke', x, y, at: now, r: SMOKE_R });
        this.send(this.zone, { t: 'smoke', x, y });
        this.repeat(Math.ceil(SMOKE_TIME / 0.25), 0.25, now, (at) =>
          this.teamBuff(
            'roykbombe',
            {},
            Math.min(0.3, now + SMOKE_TIME - at),
            at,
            {
              untargetable: true,
              x,
              y,
              radius: SMOKE_R,
            },
          ),
        );
        return;
      }
      case 'adrenalin':
        if (!this.hasCombo) {
          this.say('Adrenalin virker bare med Sverdstorm eller Storhugg.', now);
          return false;
        }
        if (this.hp <= this.maxHp * 0.15) {
          this.say('Du har for lite liv til Adrenalin.', now);
          return false;
        }
        this.hp -= this.maxHp * 0.15;
        this.addCombo(5, now);
        this.showFx({ kind: 'adrenaline', x: this.x, y: this.y, at: now });
        return;
      case 'forsvarsstilling':
        this.applyBuff(
          'forsvarsstilling',
          { dr: 0.3, lifesteal: 0.05, speed: -0.2 },
          8,
          now,
        );
        this.showFx({ kind: 'stance', x: this.x, y: this.y, at: now });
        return;
      case 'kutteserie':
        this.applyBuff('kutteserie', { dr: 0.25 }, 1.5, now);
        this.repeat(6, 0.25, now, (at) => {
          this.attacks += 1;
          this.showFx({
            kind: 'flurry',
            x: this.x,
            y: this.y,
            at,
            a: this.ang,
          });
          this.critResetScale = 0.5;
          this.coneHit(this.ang, 85, rad(110), 0.6, at, false, false);
          this.critResetScale = 1;
        });
        return;
      case 'nadestot':
        this.showFx({ kind: 'execute', x: this.x, y: this.y, at: now, a: ang });
        ahead(110, rad(50)).forEach((e) =>
          this.strike(e, e.hp / e.maxHp < 0.3 ? 8 : 4, now),
        );
        return;
      case 'skyggedans': {
        const start = { x: this.x, y: this.y };
        const first = this.backstab(ang, now, 1.6);
        if (!first) return false;
        this.showFx({
          kind: 'shadowstep',
          x: this.x,
          y: this.y,
          at: now,
          tx: start.x,
          ty: start.y,
        });
        const hit = [first.id];
        this.repeat(
          2,
          0.3,
          now,
          (at) => {
            const before = { x: this.x, y: this.y };
            const next = this.backstab(this.ang, at, 1.6, hit);
            if (!next) return;
            hit.push(next.id);
            this.showFx({
              kind: 'shadowstep',
              x: this.x,
              y: this.y,
              at,
              tx: before.x,
              ty: before.y,
            });
          },
          0.3,
        );
        return;
      }
      case 'skjoldkast': {
        const hit: Enemy[] = [];
        let from = { x: this.x, y: this.y };
        for (let i = 0; i < 3; i++) {
          const next = this.near(from.x, from.y, i ? 250 : 400)
            .filter((e) => !hit.includes(e))
            .sort(
              (a, b) =>
                dist(a.x, a.y, from.x, from.y) - dist(b.x, b.y, from.x, from.y),
            )[0];
          if (!next) break;
          hit.push(next);
          from = next;
        }
        if (!hit.length) {
          this.say('Ingen fiende i nærheten.', now);
          return false;
        }
        this.showFx({
          kind: 'shieldthrow',
          x: this.x,
          y: this.y,
          at: now,
          pts: hit.flatMap((e) => [e.x, e.y]),
          dur: 0.15 * hit.length + 0.5,
        });
        hit.forEach((e, i) =>
          this.later(0.15 * (i + 1), now, (at) => {
            this.strike(e, 1.2, at);
            e.taunt = { uid: this.uid, until: at + 4 };
            e.threat.set(this.uid, Math.max(0, ...e.threat.values()) + 100);
          }),
        );
        return;
      }
      case 'kampfane': {
        const { x, y } = this;
        this.showFx({ kind: 'banner', x, y, at: now, r: 200, dur: 8 });
        this.repeat(8, 1, now, (at) =>
          this.teamBuff('kampfane', { dr: 0.15 }, 1.5, at, {
            x,
            y,
            radius: 200,
          }),
        );
        return;
      }
      case 'steinhud':
        this.applyBuff('steinhud', { dr: 0.4 }, 5, now);
        this.stoneUntil = now + 5;
        this.showFx({ kind: 'stoneskin', x: this.x, y: this.y, at: now });
        return;
      case 'lansestot': {
        const ex = this.x + Math.cos(ang) * 260;
        const ey = this.y + Math.sin(ang) * 260;
        this.showFx({ kind: 'lance', x: this.x, y: this.y, at: now, a: ang });
        const hit = this.enemies.filter(
          (e) => segmentDist(e.x, e.y, this.x, this.y, ex, ey) < 50,
        );
        hit.forEach((e) => this.strike(e, 2.2, now));
        this.debuff(hit, 'expose', EXPOSE_TIME, now);
        return;
      }
      case 'krok': {
        const hit = ahead(300, rad(70));
        this.showFx({ kind: 'hook', x: this.x, y: this.y, at: now, a: ang });
        hit.forEach((e) => {
          this.strike(e, 0.8, now);
          if (e.kind === 'boss') return;
          e.x = this.x + Math.cos(ang) * 60;
          e.y = this.y + Math.sin(ang) * 60;
        });
        this.debuff(hit, 'stun', 1, now);
        return;
      }
      case 'fellesskjold':
        this.teamBuff('fellesskjold', {}, 6, now, {
          shieldHp: this.maxHp * 0.15,
        });
        this.showFx({ kind: 'dome', x: this.x, y: this.y, at: now, r: 300 });
        return;
      case 'bakkeslag':
        this.repeat(3, 0.3, now, (at) => {
          const wave = Math.round((at - now) / 0.3);
          const outer = 140 + wave * 90;
          this.showFx({
            kind: 'quakewave',
            x: this.x,
            y: this.y,
            at,
            r: outer,
          });
          const hit = this.near(this.x, this.y, outer).filter(
            (e) => dist(e.x, e.y, this.x, this.y) >= outer - 120,
          );
          hit.forEach((e) => this.strike(e, 1, at));
          this.debuff(hit, 'stun', 1, at);
        });
        return;
      case 'raseri':
        this.applyBuff('raseri', { dmg: 0.3, haste: 20 }, 10, now);
        this.noBlockUntil = now + 10;
        this.block = false;
        this.showFx({ kind: 'rage', x: this.x, y: this.y, at: now });
        return;
      case 'samlingsrop':
        this.teamBuff('samlingsrop', { dmg: 0.2, dr: 0.2, haste: 10 }, 15, now);
        this.taunt(450, 8, now);
        this.showFx({ kind: 'rally', x: this.x, y: this.y, at: now, r: 300 });
        return;
      case 'helende-bolge': {
        const target = this.weakestAlly();
        if (!target) return false;
        this.healAlly(target.id, 4 * atk, now);
        this.showFx({
          kind: 'healbeam',
          x: target.x,
          y: target.y,
          at: now,
          tx: this.x,
          ty: this.y,
        });
        return;
      }
      case 'forbannelse': {
        const hit = ahead(220, rad(80));
        this.showFx({
          kind: 'curse',
          x: this.x,
          y: this.y,
          at: now,
          a: ang,
          r: 220,
          arc: rad(80),
        });
        this.debuff(hit, 'weak', 6, now, 0.2);
        this.debuff(hit, 'expose', 6, now);
        return;
      }
      case 'istapp':
        this.proj.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang) * BOLT_SPEED * 1.2,
          vy: Math.sin(ang) * BOLT_SPEED * 1.2,
          until: now + BOLT_TIME,
          mult: 3,
          pierce: true,
          look: 'icicle',
        });
        return;
      case 'isskjold-gruppe':
        this.teamBuff('isskjold', {}, 6, now, { shield: 0.2, radius: 250 });
        this.showFx({ kind: 'icedome', x: this.x, y: this.y, at: now, r: 250 });
        return;
      case 'snofall': {
        const { x, y } = this.aimPoint(350);
        this.showFx({ kind: 'snowzone', x, y, at: now, r: 110, dur: 4 });
        this.repeat(8, 0.5, now, (at) => {
          const hit = this.near(x, y, 110);
          hit.forEach((e) => this.strike(e, 0.5, at));
          this.debuff(hit, 'slow', 1, at);
        });
        return;
      }
      case 'forfrysning': {
        const spot = this.aimPoint(500);
        const target =
          this.near(spot.x, spot.y, 150)[0] ??
          this.near(this.x, this.y, 400).sort(
            (a, b) =>
              dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y),
          )[0];
        if (!target) {
          this.say('Ingen fiende i nærheten.', now);
          return false;
        }
        this.debuff([target], 'frostbite', 8, now, FROSTBITE_BONUS);
        this.showFx({
          kind: 'frostmark',
          x: target.x,
          y: target.y,
          at: now,
          dur: 1.6,
        });
        return;
      }
      case 'lysregn':
        this.cleanse();
        this.showFx({
          kind: 'lightrain',
          x: this.x,
          y: this.y,
          at: now,
          r: 350,
          dur: 5,
        });
        this.repeat(5, 1, now, (at) => {
          this.allies
            .filter((p) => !p.dead && dist(p.x, p.y, this.x, this.y) < 350)
            .forEach((p) => this.healAlly(p.id, atk, at));
        });
        return;
      case 'isfall': {
        const { x, y } = this.aimPoint(350);
        this.showFx({ kind: 'icefall', x, y, at: now, r: 120, dur: 1.6 });
        this.later(1, now, (at) => {
          const hit = this.near(x, y, 120);
          hit.forEach((e) => this.strike(e, 6, at));
          this.debuff(hit, 'stun', 1, at);
        });
        return;
      }
      case 'dypfrys':
        this.debuff(this.near(this.x, this.y, 400), 'stun', 2, now);
        this.teamBuff('dypfrys', { haste: 20 }, 6, now);
        this.showFx({
          kind: 'deepfreeze',
          x: this.x,
          y: this.y,
          at: now,
          r: 400,
        });
        return;
    }
  }

  private healAlly(id: number, amount: number, now: number) {
    const crit = Math.random() * 100 < critChance(this.c);
    const collapse = this.raid?.hm?.redet?.phase === 'collapse' ? 0.5 : 1;
    const value =
      amount * (1 + this.mod('heal')) * (crit ? HEAL_CRIT_MULT : 1) * collapse;
    const kind = crit ? 'healcrit' : 'heal';
    if (id === this.uid) {
      if (this.dead) return;
      this.hp = Math.min(this.maxHp, this.hp + value);
      if (this.c.cls === 'healer') this.cleanse();
      this.fx.push({
        kind,
        x: this.x,
        y: this.y - 30,
        at: now,
        v: Math.round(value),
      });
    } else if (this.raid || this.duel) {
      this.send(this.zone, { t: 'heal', to: id, v: value, crit });
      const ally = this.remotes.get(id);
      if (ally) {
        this.fx.push({
          kind,
          x: ally.x,
          y: ally.y - 30,
          at: now,
          v: Math.round(value),
        });
      }
    }
  }

  private cast(
    skill: Exclude<SkillKey, 'dodge'>,
    ang: number,
    now: number,
  ): boolean | void {
    const atk = attack(this.c);
    if (skill === 'primary' && now - this.dodgeAt < UTFALL_WINDOW) {
      this.dodgeAt = 0;
      return this.utfall(ang, now);
    }
    const key = this.activeTalent(skill)?.id ?? `${this.c.cls}:${skill}`;
    switch (key) {
      case 'damage:primary': {
        const cycle = this.mod('spinEvery') ? 2 : 3;
        this.chain = now - this.chainAt > 2 ? 1 : (this.chain % cycle) + 1;
        this.chainAt = now;
        const spin = this.chain === cycle;
        if (spin) this.lastSkill = 'spin';
        const hits = spin
          ? this.coneHit(
              ang,
              95,
              Math.PI * 2,
              1.6 * this.power('spin') * this.power('primary'),
              now,
            )
          : this.coneHit(ang, 75, rad(100), this.power('primary'), now);
        if (hits) {
          if (spin) {
            this.addCombo(1 + this.mod('spinCombo'), now);
            this.fire('spin', now);
          }
          const cdr = this.mod('huggCdr');
          if (cdr) {
            this.cds.secondary = (this.cds.secondary ?? 0) - cdr;
            this.cds.q = (this.cds.q ?? 0) - cdr;
          }
        }
        return;
      }
      case 'damage:secondary':
        this.parryUntil = now + PARRY_WINDOW + this.mod('parryWindow');
        this.dash = null;
        this.fx.push({ kind: 'parry', x: this.x, y: this.y, at: now });
        return;
      case 'damage:q':
        if (this.dashHit(ang, 220, 1.5 * this.power('q'), now))
          this.addCombo(1, now);
        return;
      case 'damage:e':
        if (!this.backstab(ang, now)) return false;
        if (this.mod('vanish'))
          this.iframesUntil = Math.max(this.iframesUntil, now + 0.3);
        return;
      case 'sverdstorm': {
        if (this.combo < ULT_MIN_COMBO) {
          this.say(`Sverdstorm trenger minst ${ULT_MIN_COMBO} combo.`, now);
          return false;
        }
        const full = this.combo >= this.maxCombo;
        this.ultCast = {
          at: now,
          ang,
          mult:
            (0.5 + 0.25 * this.combo) *
            this.power('ult') *
            (full ? 1 + this.mod('ultFull') : 1),
          full,
          hit: 0,
          echoes: this.mod('ultEcho'),
          echoAt: 0,
        };
        this.combo = 0;
        return;
      }
      case 'tank:primary': {
        this.chain = now - this.chainAt > 2 ? 1 : (this.chain % 3) + 1;
        this.chainAt = now;
        if (this.mod('tankSpin') && this.chain === 3) {
          this.lastSkill = 'spin';
          this.coneHit(ang, 95, Math.PI * 2, 1.8 * this.power('primary'), now);
          this.enemies
            .filter(
              (e) => e.kind !== 'boss' && dist(e.x, e.y, this.x, this.y) < 115,
            )
            .forEach(
              (e) => (e.stunnedUntil = Math.max(e.stunnedUntil, now + 0.5)),
            );
          return;
        }
        const slow = this.mod('primarySlow');
        this.coneHit(
          ang,
          75,
          rad(120),
          1.1 * this.power('primary'),
          now,
          false,
          true,
          slow ? (e) => this.debuff([e], 'slow', 2, now) : undefined,
        );
        return;
      }
      case 'tank:secondary':
        return false;
      case 'tank:q':
        this.fx.push({ kind: 'taunt', x: this.x, y: this.y, at: now, r: 160 });
        if (this.mod('tauntHeal')) {
          this.healAlly(this.uid, this.maxHp * this.mod('tauntHeal'), now);
        }
        if (this.raid) this.send(this.raid.id, { t: 'taunt' });
        this.taunt(450 + this.mod('tauntRange'), 6, now).forEach((e) => {
          const pull = this.mod('tauntPull');
          const d = dist(e.x, e.y, this.x, this.y);
          if (pull && e.kind !== 'boss' && d > 70) {
            const step = Math.min(pull, d - 60) / d;
            e.x += (this.x - e.x) * step;
            e.y += (this.y - e.y) * step;
          }
          if (dist(e.x, e.y, this.x, this.y) < 160) {
            this.strike(e, 0.8 * this.power('q'), now);
            if (this.mod('tauntStun')) this.debuff([e], 'stun', 1, now);
          }
        });
        return;
      case 'tank:e': {
        const hit = this.enemies.filter(
          (e) =>
            !e.dead &&
            segmentDist(
              e.x,
              e.y,
              this.x,
              this.y,
              this.x + Math.cos(ang) * 150,
              this.y + Math.sin(ang) * 150,
            ) < 50,
        );
        hit.forEach((e) => (e.exposedUntil = now + EXPOSE_TIME));
        const charged = now < this.chargeUntil ? this.charge : 0;
        this.charge = 0;
        this.dashHit(
          ang,
          150,
          1.8 * this.power('e') * (1 + CHARGE_STEP * charged),
          now,
          0,
          false,
        );
        if (charged === CHARGE_MAX) {
          this.popup = { text: 'MOTSTØT!', kind: 'perfect', until: now + 1.3 };
          this.fx.push({
            kind: 'impact',
            x: this.x,
            y: this.y,
            at: now,
            r: 140,
          });
          this.coneHit(ang, 140, Math.PI * 2, 1.5 * this.power('e'), now);
        }
        this.debuff(hit, 'stun', 1.5 + this.mod('eStun'), now);
        if (this.mod('eWeak'))
          this.debuff(hit, 'weak', 6, now, this.mod('eWeak'));
        if (hit.length) this.shareExpose(hit.map((e) => e.id));
        if (this.mod('eShock')) {
          this.later(0.2, now, (at) => {
            this.fx.push({ kind: 'impact', x: this.x, y: this.y, at, r: 110 });
            this.coneHit(this.ang, 110, Math.PI * 2, 1, at, false, false);
          });
        }
        return;
      }
      case 'vern':
        this.dpUntil = now + DP_DURATION + this.mod('dpTime');
        if (this.mod('dpHeal')) {
          const group = this.groupIds;
          this.allies
            .filter(
              (p) =>
                !p.dead &&
                group.includes(p.id) &&
                dist(p.x, p.y, this.x, this.y) < DP_RADIUS,
            )
            .forEach((p) =>
              this.healAlly(p.id, p.maxHp * this.mod('dpHeal'), now),
            );
        }
        this.fx.push({
          kind: 'dp',
          x: this.x,
          y: this.y,
          at: now,
          r: DP_RADIUS,
        });
        if (this.mod('dpPull')) {
          const pulled = this.enemies.filter(
            (e) =>
              e.kind !== 'boss' && dist(e.x, e.y, this.x, this.y) < DP_RADIUS,
          );
          pulled.forEach((e) => {
            const d = dist(e.x, e.y, this.x, this.y);
            if (d < 70) return;
            const step = Math.min(100, d - 60) / d;
            e.x += (this.x - e.x) * step;
            e.y += (this.y - e.y) * step;
          });
          this.debuff(pulled, 'slow', 4, now);
        }
        this.say('Guddommelig vern! Gruppen rundt deg tar mindre skade.', now);
        return;
      case 'healer:primary': {
        const speed = BOLT_SPEED * (1 + this.mod('boltSpeed'));
        this.proj.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          until: now + BOLT_TIME / (1 + this.mod('boltSpeed')),
          mult: 1.15 * this.power('primary'),
          pierce: this.mod('pierce') > 0,
          heals: true,
          onHit: (e) => this.boltDebuffs(e),
        });
        return;
      }
      case 'healer:secondary': {
        const frost = 160 + this.mod('frostRange');
        this.fx.push({
          kind: 'healzone',
          x: this.x,
          y: this.y,
          at: now,
          r: frost,
        });
        this.allies
          .filter((p) => !p.dead && dist(p.x, p.y, this.x, this.y) < frost)
          .forEach((p) =>
            this.healAlly(
              p.id,
              FROST_HEAL * atk * (1 + this.mod('frostHeal')),
              now,
            ),
          );
        this.fx.push({
          kind: 'impact',
          x: this.x,
          y: this.y,
          at: now,
          r: 70,
          color: '#9fd8f3',
        });
        const frozen = this.enemies.filter(
          (e) => dist(e.x, e.y, this.x, this.y) < frost,
        );
        frozen.forEach((e) =>
          this.strike(e, 1.4 * this.power('secondary'), now),
        );
        this.debuff(frozen, 'stun', 1 + this.mod('frostStun'), now);
        if (this.mod('frostExpose')) {
          this.debuff(frozen, 'expose', EXPOSE_TIME, now);
        }
        this.frostAfter(frost, now);
        this.pvpTargets
          .filter((r) => dist(r.x, r.y, this.x, this.y) < frost)
          .forEach((r) => this.strikePlayer(r, 1.4, now));
        return;
      }
      case 'healer:q':
        this.bless(
          this.x,
          this.y,
          BLESS_RADIUS + this.mod('blessRadius'),
          Math.max(
            BLESS_DURATION + this.mod('blessTime'),
            this.mod('blessUptime') * this.cooldown('q', now),
          ),
          now,
        );
        return;
      case 'healer:e': {
        const fallen = this.allies.find(
          (p) =>
            p.id !== this.uid && p.dead && dist(p.x, p.y, this.x, this.y) < 140,
        );
        if (!fallen || !(this.raid || this.duel)) {
          this.say('Ingen i nærheten å gjenopplive.', now);
          return false;
        }
        this.send(this.zone, {
          t: 'revive',
          to: fallen.id,
          hp: this.mod('reviveFull') ? 1 : 0.5,
        });
        this.fx.push({
          kind: 'healzone',
          x: fallen.x,
          y: fallen.y,
          at: now,
          r: 50,
        });
        return;
      }
      case 'lysand': {
        const reach = Math.min(
          dist(this.aim.x, this.aim.y, this.x, this.y),
          300,
        );
        this.thrall = {
          x: this.x + Math.cos(ang) * reach,
          y: this.y + Math.sin(ang) * reach,
          until: now + THRALL_DURATION + this.mod('thrallTime'),
          nextHeal: now + 0.3,
          nextShot: now + 0.6,
          zone: this.zone,
        };
        this.fx.push({
          kind: 'blink',
          x: this.thrall.x,
          y: this.thrall.y,
          at: now,
          color: '#69f0ae',
        });
        return;
      }
      default:
        return this.castActive(key, ang, now);
    }
  }

  private backstab(
    ang: number,
    now: number,
    mult = 2.2 * this.power('e'),
    skip: string[] = [],
  ): Enemy | false {
    const near = (e: Enemy) => dist(e.x, e.y, this.x, this.y) < 300;
    const byDistance = (a: Enemy, b: Enemy) =>
      dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y);
    const open = this.enemies.filter((e) => near(e) && !skip.includes(e.id));
    const target =
      open
        .filter((e) => inCone(e.x, e.y, this.x, this.y, ang, 300, rad(140)))
        .sort(byDistance)[0] ?? open.sort(byDistance)[0];
    if (!target) {
      if (!skip.length) this.say('Ingen fiende i nærheten.', now);
      return false;
    }
    const behind = {
      x: target.x - Math.cos(target.ang) * 48,
      y: target.y - Math.sin(target.ang) * 48,
    };
    this.fx.push({
      kind: 'blink',
      x: this.x,
      y: this.y,
      at: now,
      color: '#c792ea',
    });
    if (this.raid) {
      Object.assign(this, behind);
      this.clampToArena(this);
    } else if (this.canWalk(behind.x, behind.y)) {
      Object.assign(this, behind);
    }
    this.dash = null;
    this.ang = Math.atan2(target.y - this.y, target.x - this.x);
    this.aim = { x: target.x, y: target.y };
    this.iframesUntil = Math.max(this.iframesUntil, now + 0.15);
    this.fx.push({
      kind: 'blink',
      x: this.x,
      y: this.y,
      at: now,
      color: '#c792ea',
    });
    this.fx.push({
      kind: 'swing',
      x: this.x,
      y: this.y,
      at: now,
      a: this.ang,
      r: 70,
      arc: rad(80),
      dur: 0.3,
    });
    this.backstabbing = true;
    this.strike(target, mult, now);
    this.backstabbing = false;
    this.addCombo(2, now);
    return target;
  }

  private stepUlt(now: number) {
    const cast = this.ultCast;
    if (!cast) return;
    if (this.dead) {
      this.ultCast = null;
      return;
    }
    this.ang = cast.ang;
    while (
      cast.hit < ULT_HITS.length &&
      now - cast.at >= ULT_HITS[cast.hit][0]
    ) {
      const last = cast.hit === ULT_HITS.length - 1;
      this.coneHit(
        cast.ang,
        last ? 170 : 140,
        rad(last ? 170 : 140),
        cast.mult * ULT_HITS[cast.hit][1],
        now,
        cast.full,
        false,
      );
      if (last) {
        if (this.mod('ultBuff')) this.ultBuffUntil = now + 4;
        if (this.mod('ultResetE')) this.cds.e = 0;
        this.fx.push({
          kind: 'ultslash',
          x: this.x,
          y: this.y,
          at: now,
          a: cast.ang,
          r: 170,
        });
      }
      cast.hit += 1;
    }
    if (cast.hit < ULT_HITS.length) return;
    if (cast.echoes <= 0) {
      this.ultCast = null;
      return;
    }
    if (!cast.echoAt) cast.echoAt = now + 0.35;
    if (now < cast.echoAt) return;
    this.coneHit(
      cast.ang,
      170,
      rad(170),
      cast.mult * ULT_HITS[ULT_HITS.length - 1][1] * 0.6,
      now,
      cast.full,
      false,
    );
    this.fx.push({
      kind: 'ultslash',
      x: this.x,
      y: this.y,
      at: now,
      a: cast.ang,
      r: 170,
    });
    cast.echoes -= 1;
    cast.echoAt = now + 0.35;
  }

  private bless(
    x: number,
    y: number,
    radius: number,
    dur: number,
    now: number,
  ) {
    const power = BLESS_BONUS - 1 + this.mod('blessPower');
    const armor = this.mod('blessArmor');
    const allies = this.allies
      .filter(
        (p) =>
          !p.dead &&
          p.id !== this.uid &&
          dist(p.x, p.y, x, y) < radius &&
          this.isAlly(p.id),
      )
      .map((p) => p.id);
    if (this.mod('blessHeal') && dur > 2) {
      const amount = attack(this.c) * this.mod('blessHeal');
      if (dist(this.x, this.y, x, y) < radius)
        this.healAlly(this.uid, amount, now);
      allies.forEach((id) => this.healAlly(id, amount, now));
    }
    if (dist(this.x, this.y, x, y) < radius && !this.dead) {
      this.blessUntil = Math.max(this.blessUntil, now + dur);
      this.blessPower = power;
      this.blessArmor = armor;
    }
    if (allies.length) {
      this.send(this.zone, { t: 'bless', to: allies, dur, power, armor });
    }
    if (dur > 2) this.fx.push({ kind: 'bless', x, y, at: now, r: radius });
  }

  private stepThrall(dt: number, now: number) {
    const thrall = this.thrall;
    if (!thrall) return;
    if (now >= thrall.until || thrall.zone !== this.zone) {
      this.thrall = null;
      return;
    }
    const near = <T extends { x: number; y: number }>(list: T[]) =>
      list
        .filter((p) => dist(p.x, p.y, thrall.x, thrall.y) < 600)
        .sort(
          (a, b) =>
            dist(a.x, a.y, thrall.x, thrall.y) -
            dist(b.x, b.y, thrall.x, thrall.y),
        )[0];
    const hurt = near(
      this.allies.filter((p) => !p.dead && p.hp < p.maxHp * 0.8),
    );
    const foe = near(this.enemies);
    const [goal, keep] = hurt
      ? [hurt, THRALL_RADIUS * 0.4]
      : foe
        ? [foe, 260]
        : [{ x: this.x, y: this.y }, 160];
    const gap = dist(goal.x, goal.y, thrall.x, thrall.y);
    if (gap > keep) {
      const step = Math.min(gap - keep, THRALL_SPEED * dt);
      thrall.x += ((goal.x - thrall.x) / gap) * step;
      thrall.y += ((goal.y - thrall.y) / gap) * step;
    }
    const atk = attack(this.c);
    if (now >= thrall.nextHeal) {
      thrall.nextHeal = now + 1;
      this.fx.push({
        kind: 'healzone',
        x: thrall.x,
        y: thrall.y,
        at: now,
        r: 60,
      });
      this.allies
        .filter(
          (p) => !p.dead && dist(p.x, p.y, thrall.x, thrall.y) < THRALL_RADIUS,
        )
        .forEach((p) =>
          this.healAlly(p.id, 0.8 * atk * (1 + this.mod('thrallHeal')), now),
        );
      if (this.mod('thrallBless')) {
        this.bless(thrall.x, thrall.y, THRALL_RADIUS, 1.5, now);
      }
    }
    if (now >= thrall.nextShot) {
      thrall.nextShot = now + (this.mod('thrallShots') ? 0.75 : 1.5);
      const target = this.enemies
        .filter((e) => dist(e.x, e.y, thrall.x, thrall.y) < 400)
        .sort(
          (a, b) =>
            dist(a.x, a.y, thrall.x, thrall.y) -
            dist(b.x, b.y, thrall.x, thrall.y),
        )[0];
      if (target) {
        const a = Math.atan2(target.y - thrall.y, target.x - thrall.x);
        this.proj.push({
          x: thrall.x,
          y: thrall.y,
          vx: Math.cos(a) * 480,
          vy: Math.sin(a) * 480,
          until: now + 1,
          mult: 0.6,
          onHit: (e) => this.thrallDebuff(e),
        });
      }
    }
  }

  get groupIds() {
    if (!this.party) return [this.uid];
    const group = partyGroups(this.party.members).find((g) =>
      g.some((m) => m.id === this.uid),
    );
    return (group ?? []).map((m) => m.id);
  }

  private protectedByDp(now: number) {
    if (now < this.dpUntil) return this.dpReduction;
    const group = this.groupIds;
    const tank = [...this.remotes.values()].find(
      (r) =>
        r.dp &&
        group.includes(r.id) &&
        !r.dead &&
        r.zone === this.zone &&
        dist(r.x, r.y, this.x, this.y) < DP_RADIUS,
    );
    if (!tank) return 0;
    return typeof tank.dp === 'number' ? tank.dp : DP_REDUCTION;
  }

  // Simulation -----------------------------------------------------------------

  update(dt: number, now: number) {
    if (this.talk && Date.now() / 1000 >= this.talk.until) {
      this.endTalk(Date.now() / 1000);
    }
    this.clock = now;
    if (now >= this.nextHere && this.relay.connected) {
      this.nextHere = now + ONLINE_BEAT;
      this.send(WORLD, {
        t: 'here',
        v: GAME_VERSION,
        cls: this.c.cls,
        lvl: this.c.level,
        gl: gearScore(this.c),
      });
    }
    if (now >= this.nextPing && this.relay.connected) {
      this.nextPing = now + 2;
      this.relay.send(this.pingRoom, { t: 'ping', at: now });
    }
    this.stepTicks(now);
    for (const e of this.enemies) {
      if (e.px !== undefined && dt > 0) {
        e.vx = (e.x - e.px) / dt;
        e.vy = (e.y - (e.py ?? e.y)) / dt;
      }
      e.px = e.x;
      e.py = e.y;
    }
    if (this.block && this.keyboardAim) this.autoAim('secondary');
    this.stepBlockEnergy(dt, now);
    this.stepQueue(now);
    this.stepDuel(now);
    if (this.holdPrimary) {
      if (this.keyboardAim) this.autoAim('primary');
      this.useSkill('primary', now);
    }
    this.stepSelf(dt, now);
    this.stepTutorial(dt, now);
    this.stepUlt(now);
    this.stepDots(now);
    this.stepBleed(now);
    this.stepHmSelf(now);
    this.stepVillmark(now);
    this.stepThrall(dt, now);
    if (this.combo > 0 && now - this.comboAt > COMBO_DECAY_AFTER) {
      this.combo -= 1;
      this.comboAt = now - COMBO_DECAY_AFTER + 1;
    }
    if (!this.raid && !this.duel) {
      const region = this.region;
      if (region.id !== this.lastRegion) {
        this.lastRegion = region.id;
        if (!this.seenRegions.has(region.id)) {
          this.seenRegions.add(region.id);
          this.c.seenRegions = [...this.seenRegions];
          this.save();
        }
        this.areaPopup = {
          text: `${region.name}${region.levels ? ` · Nivå ${region.levels[0]}–${region.levels[1]}` : ' · Trygg sone'}`,
          until: now + 2.8,
        };
      }
    }
    this.stepProjectiles(dt, now);
    this.resolveTelegraphs(now);
    this.stepRemotes(dt, now);
    if (this.raid) {
      this.stepRaid(dt, now);
      if (this.raid?.kind === 'mecha' && this.raid.state === 'fight')
        this.stepMechaHazards(now);
    } else if (this.duel) {
      // Duel players only fight each other; no world simulation.
    } else {
      const region = this.region.id;
      this.stepMobs(
        this.mobs.filter((mob) => mob.region === region),
        dt,
        now,
        false,
      );
      this.stepBams(dt, now);
      this.syncBams(now);
    }
    if (!this.raid && !this.duel) this.stepBags(now);
    this.fx = this.fx.filter(
      (f) => now - f.at < (f.dur ?? (f.kind === 'smoke' ? SMOKE_TIME : 1.2)),
    );
    this.toasts = this.toasts.filter((t) => now < t.until);
    if (this.popup && now > this.popup.until) this.popup = null;
    if (this.areaPopup && now > this.areaPopup.until) this.areaPopup = null;
    if (this.shout && now > this.shout.until) this.shout = null;
    this.syncRooms();
    if (now >= this.nextPresence) {
      this.nextPresence = now + PRESENCE_EVERY;
      this.presence(now);
    }
  }

  private stepSelf(dt: number, now: number) {
    if (this.dead) {
      if (!this.raid && !this.duel && now >= this.respawnAt) {
        this.dead = false;
        this.hp = this.maxHp;
        this.slowUntil = 0;
        this.x = SPAWN.x;
        this.y = SPAWN.y;
      }
      return;
    }
    let vx: number;
    let vy: number;
    if (
      now < this.parryUntil ||
      this.ultCast ||
      now < this.stunUntil ||
      now < this.rootUntil
    ) {
      vx = 0;
      vy = 0;
    } else if (this.dash && now < this.dash.until) {
      vx = this.dash.vx;
      vy = this.dash.vy;
    } else {
      this.dash = null;
      const baseSpeed =
        (this.block ? BLOCK_SPEED * (1 + this.mod('blockSpeed')) : SPEED) *
        (1 + this.mod('speed'));
      const speed =
        baseSpeed *
        (now < this.slowUntil ? this.slowFactor : 1) *
        (now < this.frostUntil ? 0.6 : 1);
      const len = Math.hypot(this.move.x, this.move.y);
      const scale = len > 1 ? 1 / len : 1;
      vx = this.move.x * scale * speed;
      vy = this.move.y * scale * speed;
      const onIce = this.raid?.terrain.some(
        (zone) =>
          zone.kind === 'ice' && dist(this.x, this.y, zone.x, zone.y) < zone.r,
      );
      if (onIce) {
        const grip = Math.min(1, dt * 1.6);
        vx = this.velX + (vx - this.velX) * grip;
        vy = this.velY + (vy - this.velY) * grip;
      }
      this.ang = Math.atan2(this.aim.y - this.y, this.aim.x - this.x);
    }
    this.velX = vx;
    this.velY = vy;
    if (this.raid?.kind === 'mecha') {
      MECHA_BELTS.forEach((belt) => {
        if (
          this.x > belt.x &&
          this.x < belt.x + belt.w &&
          this.y > belt.y &&
          this.y < belt.y + belt.h
        ) {
          vx += belt.dx;
          vy += belt.dy;
        }
      });
    }
    if (now < this.frostUntil && now >= this.nextFrostTick) {
      this.nextFrostTick = now + 1;
      this.hurtMe(
        this.maxHp * 0.04,
        this.x,
        this.y,
        now,
        true,
        undefined,
        undefined,
        true,
      );
    }
    const nextX = this.x + vx * dt;
    const nextY = this.y + vy * dt;
    if (this.raid || this.duel) {
      this.x = nextX;
      this.y = nextY;
      this.clampToArena(this);
      if (this.raid?.kind === 'mecha') this.resolveMechaObstacles();
      this.raid?.terrain.forEach((zone) => {
        if (zone.kind !== 'rubble') return;
        const d = dist(this.x, this.y, zone.x, zone.y);
        const min = zone.r + 14;
        if (d < min && d > 0) {
          this.x = zone.x + ((this.x - zone.x) * min) / d;
          this.y = zone.y + ((this.y - zone.y) * min) / d;
        }
      });
    } else {
      if (this.canWalk(nextX, nextY)) {
        this.x = nextX;
        this.y = nextY;
      } else if (this.canWalk(nextX, this.y)) this.x = nextX;
      else if (this.canWalk(this.x, nextY)) this.y = nextY;
      else this.slide(vx * dt, vy * dt);
      if (now - this.lastHurt > 5 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.03 * dt);
      }
    }
    const regen = this.mod('regen');
    if (regen && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * regen * dt);
    }
  }

  private slide(dx: number, dy: number) {
    const ang = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy);
    for (const turn of [0.5, 1, 1.4, 1.57])
      for (const dir of [1, -1]) {
        const a = ang + turn * dir;
        const step = len * Math.max(0.4, Math.cos(turn));
        const nx = this.x + Math.cos(a) * step;
        const ny = this.y + Math.sin(a) * step;
        if (this.canWalk(nx, ny)) {
          this.x = nx;
          this.y = ny;
          return;
        }
      }
  }

  private resolveMechaObstacles() {
    MECHA_OBSTACLES.forEach((obstacle) => {
      const d = dist(this.x, this.y, obstacle.x, obstacle.y);
      const min = obstacle.r + 14;
      if (d < min && d > 0) {
        this.x = obstacle.x + ((this.x - obstacle.x) * min) / d;
        this.y = obstacle.y + ((this.y - obstacle.y) * min) / d;
      }
    });
  }

  private stepMechaHazards(now: number) {
    if (this.dead) return;
    if (now >= this.nextHazard) {
      const hazard = [
        ...MECHA_HAZARDS,
        ...(this.raid?.terrain.filter((zone) => zone.kind === 'steam') ?? []),
      ].find((h) => dist(this.x, this.y, h.x, h.y) < h.r);
      if (hazard) {
        this.nextHazard = now + 1;
        this.hurtMe(
          this.maxHp * 0.05,
          hazard.x,
          hazard.y,
          now,
          true,
          undefined,
          MECHA.level,
          true,
        );
      }
    }
    if (now >= this.nextPoison) {
      const toxic = this.raid?.toxicZones.find(
        (zone) => dist(this.x, this.y, zone.x, zone.y) < zone.r,
      );
      if (toxic) {
        this.nextPoison = now + 1;
        // Poison drains a flat 8% max HP per second, ignoring armor.
        this.hurtMe(
          this.maxHp * 0.08,
          toxic.x,
          toxic.y,
          now,
          true,
          undefined,
          MECHA.level,
          true,
        );
      }
    }
  }

  private stepProjectiles(dt: number, now: number) {
    const spawned: Projectile[] = [];
    this.proj = this.proj.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const hit = this.enemies.find(
        (e) =>
          dist(e.x, e.y, p.x, p.y) <
            (e.kind === 'boss' ? 70 : 28 * (e.scale ?? 1)) &&
          !p.hits?.includes(e.id),
      );
      if (hit) {
        const dmg = this.strike(hit, p.mult, now);
        p.onHit?.(hit);
        const share = p.heals ? this.mod('boltHeal') : 0;
        if (share && dmg > 0) this.healWeakest(dmg * share, now);
        const split = p.heals && !p.split ? this.mod('boltSplit') : 0;
        if (split) {
          const count = split * 2;
          const base = Math.atan2(p.vy, p.vx);
          for (let k = 0; k < count; k++) {
            const a = base + (k - (count - 1) / 2) * 0.5;
            spawned.push({
              x: hit.x,
              y: hit.y,
              vx: Math.cos(a) * 420,
              vy: Math.sin(a) * 420,
              until: now + 0.5,
              mult: p.mult * 0.4,
              split: true,
              hits: [hit.id],
            });
          }
        }
        if (p.heals)
          this.boltBurst(p.x, p.y, p.mult, now, hit.id, !p.hits?.length);
        if (!p.pierce) return false;
        p.hits = [...(p.hits ?? []), hit.id];
      }
      const player = this.pvpTargets.find((r) => dist(r.x, r.y, p.x, p.y) < 24);
      if (player) {
        this.strikePlayer(player, p.mult, now);
        return false;
      }
      if (now < p.until) return true;
      if (p.heals) this.boltBurst(p.x, p.y, p.mult, now);
      return false;
    });
    this.proj.push(...spawned);
  }

  private weakestAlly(range = 400) {
    return this.allies
      .filter((m) => !m.dead && dist(m.x, m.y, this.x, this.y) < range)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }

  private healWeakest(amount: number, now: number) {
    const weakest = this.weakestAlly();
    if (weakest) this.healAlly(weakest.id, amount, now);
  }

  private boltBurst(
    x: number,
    y: number,
    mult: number,
    now: number,
    skip?: string,
    heals = true,
  ) {
    this.fx.push({
      kind: 'impact',
      x,
      y,
      at: now,
      r: BOLT_BURST_R,
      color: '#9fd8f3',
    });
    this.enemies
      .filter((e) => e.id !== skip && dist(e.x, e.y, x, y) < BOLT_BURST_R)
      .forEach((e) => this.strike(e, mult * BOLT_BURST_DMG, now));
    if (!heals) return;
    this.allies
      .filter((m) => !m.dead && dist(m.x, m.y, x, y) < BOLT_BURST_R)
      .forEach((m) =>
        this.healAlly(
          m.id,
          attack(this.c) * BOLT_BURST_HEAL * (m.id === this.uid ? 0.34 : 1),
          now,
        ),
      );
  }

  private resolveTelegraphs(now: number) {
    this.tele = this.tele.filter((t) => {
      if (t.follow !== undefined && (now < t.start || t.followEnd)) {
        const target = this.raidPlayers.find((p) => p.id === t.follow);
        if (target) {
          t.x = target.x;
          t.y = target.y;
        }
      }
      if (now < t.end) return true;
      const src = [
        ...this.mobs,
        ...this.bams,
        ...(this.raid ? [this.raid.boss, ...this.raid.adds] : []),
      ].find((e) => e.id === t.src);
      if (
        src &&
        !src.dead &&
        (!src.bam || this.region.id === src.bam.region) &&
        t.dmg > 0 &&
        insideTelegraph(t, this.x, this.y)
      ) {
        const before = this.hp;
        const weak = 1 - this.weakOf(src, now);
        const raidHit =
          this.raid?.hm &&
          (src === this.raid.boss || this.raid.adds.includes(src));
        this.hurtMe(
          t.dmg * weak,
          src.x,
          src.y,
          now,
          t.unavoidable ?? false,
          undefined,
          src.lvl,
          false,
          false,
          raidHit
            ? {
                pct: (t.pct ?? HARD.hit) * weak,
                noBlock: t.noBlock,
                cover: t.cover,
              }
            : undefined,
        );
        if (
          this.hp < before &&
          src === this.raid?.boss &&
          this.raid.bakeri?.stage === 2
        )
          this.heat += 1;
        if (t.bleed && this.hp < before && this.lastPerfectAt !== now) {
          this.addBleed(
            1,
            HJORT.bleedTick,
            HJORT.bleedTime,
            now,
            this.raid?.hard ? 8 : HJORT.bleedMax,
          );
        }
        this.fx.push({
          kind: 'impact',
          x: this.x,
          y: this.y - 24,
          at: now,
          r: 18,
          color:
            this.bams.find((bam) => bam.id === t.src)?.bam?.color ?? '#ff7043',
        });
        if (t.slow) {
          this.slowUntil = now + t.slow;
          this.slowFactor = t.slowFactor ?? 0.6;
          this.fx.push({
            kind: 'slow',
            x: this.x,
            y: this.y - 40,
            at: now,
            v: Math.round((1 - this.slowFactor) * 100),
          });
        }
      }
      if (t.toxic && this.raid?.host === this.uid) {
        this.raid.toxicZones.push({ x: t.x, y: t.y, r: t.r * 0.9 });
      }
      return false;
    });
  }

  private stepRemotes(dt: number, now: number) {
    const follow = Math.min(1, dt * 12);
    for (const [uid, r] of this.remotes) {
      if (now - r.seen > STALE_AFTER) {
        this.remotes.delete(uid);
        continue;
      }
      r.x += (r.tx - r.x) * follow;
      r.y += (r.ty - r.y) * follow;
    }
  }

  private addTelegraph(
    shape: Telegraph['shape'],
    now: number,
    windup: number,
    dmg: number,
    src: string,
    geo: {
      x: number;
      y: number;
      r: number;
      r2?: number;
      ang?: number;
      arc?: number;
      w?: number;
    },
    delay = 0,
    options: {
      follow?: number;
      followEnd?: boolean;
      toxic?: boolean;
      slow?: number;
      slowFactor?: number;
      bleed?: boolean;
      unavoidable?: boolean;
      pct?: number;
      noBlock?: boolean;
      cover?: boolean;
    } = {},
  ) {
    const dragonRaid = this.raid && isDragonRaid(this.raid.kind);
    const dragonScale = dragonRaid
      ? this.raid!.kind === 'dragon20'
        ? VINTERDRAGEN.dmgScale20
        : VINTERDRAGEN.dmgScale6
      : 1;
    const bossScale =
      this.raid?.kind === 'mecha'
        ? MECHA.dmgScale
        : this.raid?.kind === 'troll'
          ? TROLL.dmgScale
          : this.raid?.kind === 'bakeri'
            ? BAKERI.dmgScale
            : this.raid?.kind === 'hjort'
              ? HJORT.dmgScale * this.hjortMult(this.raid)
              : dragonRaid
                ? dragonScale
                : BOSS.dmgScale;
    const stolenBuff =
      this.raid?.kind === 'troll' &&
      this.raid.troll &&
      this.raid.troll.stolenUntil > now
        ? 1.25
        : 1;
    const greed = this.raid?.kind === 'troll' ? this.greedMult(this.raid) : 1;
    const tele: Telegraph = {
      id: newId(),
      shape,
      start: now + delay,
      end: now + delay + windup,
      dmg:
        src === 'boss'
          ? dmg * bossScale * stolenBuff * greed
          : src.startsWith('dragon:')
            ? dmg * dragonScale
            : dmg,
      src,
      follow: options.follow,
      followEnd: options.followEnd,
      toxic: options.toxic,
      slow: options.slow,
      slowFactor: options.slowFactor,
      bleed: options.bleed,
      unavoidable: options.unavoidable,
      pct: options.pct,
      noBlock: options.noBlock,
      cover: options.cover,
      r2: 0,
      ang: 0,
      arc: 0,
      w: 0,
      ...geo,
    };
    this.tele.push(tele);
    if (src.startsWith('bam:')) {
      const bam = this.bams.find((b) => b.id === src)?.bam;
      if (bam) {
        this.send(regionRoom(bam.region), {
          t: 'bam_tele',
          tele,
          windup,
          delay,
        });
      }
    } else if (this.raid && this.raid.host === this.uid) {
      this.send(this.raid.id, { t: 'tele', tele, windup, delay });
    }
  }

  private pulled(x: number, y: number, now: number) {
    if (this.dead) return;
    const length = Math.min(Math.max(0, dist(x, y, this.x, this.y) - 90), 260);
    if (length < 5) return;
    const ang = Math.atan2(y - this.y, x - this.x);
    this.dash = {
      vx: (Math.cos(ang) * length) / 0.35,
      vy: (Math.sin(ang) * length) / 0.35,
      until: now + 0.35,
    };
  }

  private schedule(at: number, run: () => void) {
    this.scheduled.push({ at, run });
  }

  private clampToArena(e: { x: number; y: number }, margin = 0) {
    if (this.raid?.hm?.room === 'path') {
      const w = PATH.w / 2 - Math.max(20, margin);
      const h = PATH.h / 2 - Math.max(20, margin);
      e.x = clamp(e.x, ARENA.x - w, ARENA.x + w);
      e.y = clamp(e.y, ARENA.y - h, ARENA.y + h);
      return;
    }
    const wall = e === this && this.raid?.hm ? ARENA.r : this.raid?.arenaR;
    const r =
      (wall ?? (this.duel ? ARENA_RADIUS[this.duel.mode] : ARENA.r)) - margin;
    const d = dist(e.x, e.y, ARENA.x, ARENA.y);
    if (d > r) {
      e.x = ARENA.x + ((e.x - ARENA.x) * r) / d;
      e.y = ARENA.y + ((e.y - ARENA.y) * r) / d;
    }
  }

  private pickTarget(e: Enemy, now: number, aggro: number, players: Member[]) {
    const alive = players.filter((p) => !p.dead);
    if (e.taunt && now < e.taunt.until) {
      const taunter = alive.find((p) => p.id === e.taunt!.uid);
      if (taunter) return taunter;
    }
    const known = alive.filter((p) => e.threat.has(p.id));
    if (known.length) {
      return known.reduce((a, b) =>
        e.threat.get(a.id)! >= e.threat.get(b.id)! ? a : b,
      );
    }
    const near = alive.filter(
      (p) =>
        dist(p.x, p.y, e.x, e.y) < aggro &&
        (this.raid !== null || inWild(p.x, p.y)),
    );
    return near.sort(
      (a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y),
    )[0];
  }

  private stepToward(
    e: Enemy,
    tx: number,
    ty: number,
    speed: number,
    dt: number,
  ) {
    const d = dist(e.x, e.y, tx, ty);
    if (d < 1) return;
    e.ang = Math.atan2(ty - e.y, tx - e.x);
    const slowed = this.clock < (e.slowUntil ?? 0) ? 0.5 : 1;
    const step = Math.min(d, speed * slowed * dt);
    const tryStep = (ang: number) => {
      const nx = e.x + Math.cos(ang) * step;
      const ny = e.y + Math.sin(ang) * step;
      if (!this.raid && !isWalkable(nx, ny)) return false;
      e.x = nx;
      e.y = ny;
      return true;
    };
    if (tryStep(e.ang)) {
      e.steer = 0;
      return;
    }
    const side = e.steer || (Math.random() < 0.5 ? 1 : -1);
    for (const dir of [side, -side])
      for (const turn of [0.5, 1, 1.5, 2])
        if (tryStep(e.ang + turn * dir)) {
          e.steer = dir;
          return;
        }
  }

  private stepBams(dt: number, now: number) {
    for (const bam of this.bams) {
      if (!bam.bam) continue;
      const def = bam.bam;
      if (this.bamHostId(def) !== this.uid) continue;
      if (bam.dead) {
        if (now >= bam.respawnAt) {
          const spot = def.lairs[Math.floor(Math.random() * def.lairs.length)];
          Object.assign(bam, {
            x: spot.x,
            y: spot.y,
            home: spot,
            hp: def.hp,
            maxHp: def.hp,
            dead: false,
            engagedUntil: 0,
            nextAttack: now + 2,
            damage: undefined,
            engagedAt: undefined,
            spawnedAt: now,
          });
          if (def.flee) this.say(`${def.name} er sett i Villmarka!`, now);
          bam.threat.clear();
        }
        continue;
      }
      if (def.flee) {
        this.stepFleeing(bam, def, dt, now);
        continue;
      }
      if (this.stepRush(bam, dt, now)) continue;
      if (now < bam.busyUntil) continue;
      const players: Member[] = [
        ...(this.region.id === def.region ? [this.selfMember] : []),
        ...[...this.remotes.values()]
          .filter(
            (remote) =>
              remote.zone === WORLD &&
              regionAt(remote.x, remote.y).id === def.region,
          )
          .map((remote) => ({
            id: remote.id,
            x: remote.x,
            y: remote.y,
            vx: remote.vx,
            vy: remote.vy,
            dead: remote.dead,
            hp: remote.hp,
            maxHp: remote.maxHp,
          })),
      ];
      const target = this.pickTarget(bam, now, 900, players);
      if (!target) {
        bam.engagedUntil = 0;
        bam.aloneSince ??= now;
        if (
          now - bam.aloneSince > BAM_RESET_AFTER &&
          (bam.hp < bam.maxHp || bam.x !== bam.home.x || bam.y !== bam.home.y)
        ) {
          Object.assign(bam, {
            x: bam.home.x,
            y: bam.home.y,
            hp: bam.maxHp,
            nextAttack: now + 2,
            damage: undefined,
            engagedAt: undefined,
          });
          bam.threat.clear();
          continue;
        }
        if (dist(bam.x, bam.y, bam.home.x, bam.home.y) > 10)
          this.stepToward(bam, bam.home.x, bam.home.y, def.speed, dt);
        else if (bam.hp < bam.maxHp)
          bam.hp = Math.min(bam.maxHp, bam.hp + bam.maxHp * 0.05 * dt);
        continue;
      }
      bam.aloneSince = undefined;
      const d = dist(bam.x, bam.y, target.x, target.y);
      if (d < 900) bam.engagedUntil = Math.max(bam.engagedUntil ?? 0, now + 3);
      const enraged = bam.hp < bam.maxHp * 0.3;
      if (d > 220 && d < 700 && now >= (bam.nextLunge ?? 0)) {
        this.lunge(bam, target, now, def.dmg * 0.9, 110, 0.6);
        bam.nextLunge = now + (enraged ? 4 : 7);
      } else if (d > 120) {
        const chase = Math.max(def.speed, SPEED * BAM_CHASE);
        this.stepToward(bam, target.x, target.y, chase, dt);
      } else if (now >= bam.nextAttack) {
        this.bamAttack(bam, target, now);
        const pace = enraged ? 0.65 : 1;
        bam.busyUntil = now + (def.id === 'nordlysjotnen' ? 1.6 : 1.2) * pace;
        bam.nextAttack =
          now +
          (def.id === 'pepperkakekonge'
            ? 2.4
            : def.id === 'isdrage'
              ? 2.6
              : def.id === 'nordlysjotnen'
                ? 2.9
                : 2.1) *
            pace;
      }
    }
  }

  private bamAttack(bam: Enemy, target: Member, now: number) {
    const def = bam.bam!;
    const dmg = def.dmg * (bam.hp < bam.maxHp * 0.3 ? 1.3 : 1);
    const aim = this.lead(target, 0.5);
    const ang = Math.atan2(aim.y - bam.y, aim.x - bam.x);
    bam.ang = ang;
    bam.engagedUntil = now + 8;
    if (def.id === 'frostbjorn') {
      this.addTelegraph('line', now, 0.9 * BAM_WINDUP, dmg, bam.id, {
        x: bam.x,
        y: bam.y,
        r: 460,
        w: 90,
        ang,
      });
      [0, 1, 2].forEach((i) => {
        const a = ang + (i - 1) * 0.45;
        this.addTelegraph(
          'square',
          now,
          BAM_WINDUP,
          dmg * 0.7,
          bam.id,
          {
            x: bam.x + Math.cos(a) * 260,
            y: bam.y + Math.sin(a) * 260,
            r: 48,
          },
          0.35 + i * 0.12,
        );
      });
      return;
    }
    if (def.id === 'pepperkakekonge') {
      const spots = [
        aim,
        ...Array.from({ length: 5 }, () => ({
          x: aim.x + rand(-260, 260),
          y: aim.y + rand(-220, 220),
        })),
      ];
      spots.forEach((spot, i) =>
        this.addTelegraph(
          'square',
          now,
          1.1 * BAM_WINDUP,
          dmg * 0.8,
          bam.id,
          { x: spot.x, y: spot.y, r: 56 },
          i * 0.12,
        ),
      );
      return;
    }
    if (def.id === 'isdrage') {
      this.addTelegraph('cone', now, BAM_WINDUP, dmg, bam.id, {
        x: bam.x,
        y: bam.y,
        r: 300,
        ang,
        arc: rad(80),
      });
      this.addTelegraph(
        'ring',
        now,
        1.3 * BAM_WINDUP,
        dmg * 0.8,
        bam.id,
        { x: bam.x, y: bam.y, r: 360, r2: 130 },
        0.45,
      );
      return;
    }
    this.addTelegraph('line', now, BAM_WINDUP, dmg * 0.9, bam.id, {
      x: aim.x,
      y: aim.y,
      r: 620,
      w: 72,
      ang: ang + Math.PI / 3,
    });
    this.addTelegraph('line', now, BAM_WINDUP, dmg * 0.9, bam.id, {
      x: aim.x,
      y: aim.y,
      r: 620,
      w: 72,
      ang: ang - Math.PI / 3,
    });
    this.addTelegraph(
      'ring',
      now,
      1.4 * BAM_WINDUP,
      dmg * 0.7,
      bam.id,
      { x: bam.x, y: bam.y, r: 420, r2: 170 },
      0.5,
    );
  }

  private syncBams(now: number) {
    if (now < this.nextBamSync) return;
    this.nextBamSync = now + 0.15;
    this.bams.forEach((bam) => {
      if (!bam.bam || this.bamHostId(bam.bam!) !== this.uid) return;
      this.send(regionRoom(bam.bam.region), {
        t: 'bam_state',
        id: bam.id,
        x: Math.round(bam.x),
        y: Math.round(bam.y),
        ang: bam.ang,
        hp: Math.round(bam.hp),
        maxHp: bam.maxHp,
        dead: bam.dead,
        respawnIn: Math.max(0, bam.respawnAt - now),
        engagedIn: Math.max(0, (bam.engagedUntil ?? 0) - now),
        damage: bam.damage ?? null,
        fight: bam.engagedAt ? now - bam.engagedAt : 0,
      });
    });
  }

  private vetteAttack(e: Enemy, target: Member, now: number) {
    const damage = mobStats('lysvette', e.lvl).dmg;
    const ang = Math.atan2(target.y - e.y, target.x - e.x);
    e.ang = ang;
    const at = { x: e.x, y: e.y };
    const far = dist(e.x, e.y, target.x, target.y) > 230;
    const pattern = far
      ? Math.random() < 0.5
        ? 1
        : 3
      : Math.floor(Math.random() * 4);
    if (pattern === 0) {
      this.addTelegraph('arc', now, 0.9, damage, e.id, {
        ...at,
        r: 240,
        r2: 70,
        ang,
        arc: rad(130),
      });
    } else if (pattern === 1) {
      this.addTelegraph('wave', now, 1, damage * 0.9, e.id, {
        ...at,
        r: 460,
        r2: 45,
        w: 56,
        ang,
      });
    } else if (pattern === 2) {
      this.addTelegraph('ring', now, 1.1, damage, e.id, {
        ...at,
        r: 230,
        r2: 110,
      });
    } else {
      const turn = Math.random() < 0.5 ? 1 : -1;
      [0, 1, 2].forEach((i) =>
        this.addTelegraph(
          'arc',
          now,
          0.8,
          damage * 0.8,
          e.id,
          {
            ...at,
            r: 180 + i * 80,
            r2: 120 + i * 80,
            ang: ang + turn * (i - 1) * 0.45,
            arc: rad(80),
          },
          i * 0.25,
        ),
      );
    }
    e.busyUntil = now + 0.7;
    e.nextAttack = now + rand(2.2, 3);
  }

  private mobRangedAttack(e: Enemy, target: Member, now: number) {
    if (e.kind === 'lysvette') {
      this.vetteAttack(e, target, now);
      return;
    }
    const damage = mobStats(e.kind as MobKind, e.lvl).dmg;
    const aim = this.lead(target, 0.6);
    const ang = Math.atan2(aim.y - e.y, aim.x - e.x);
    const radius = e.lvl >= 55 ? 130 : e.lvl >= 35 ? 95 : 72;
    const magic =
      e.kind === 'mekadrone' || e.kind === 'nordlys' || e.kind === 'isnisse';
    if (magic && e.lvl >= 50) {
      this.addTelegraph(
        'circle',
        now,
        0.9,
        damage * 0.9,
        e.id,
        { x: aim.x, y: aim.y, r: radius * 0.65 },
        0,
        { follow: target.id, followEnd: true, slow: 1.5, slowFactor: 0.55 },
      );
      return;
    }
    if (e.kind === 'frostvarg') {
      this.addTelegraph(
        'line',
        now,
        0.8,
        damage,
        e.id,
        { x: e.x, y: e.y, r: 520, w: e.lvl >= 50 ? 82 : 58, ang },
        0,
        { slow: 2.5, slowFactor: 0.55 },
      );
    } else if (e.kind === 'julegolem' || e.kind === 'troll') {
      this.addTelegraph(
        'circle',
        now,
        0.95,
        damage * 1.1,
        e.id,
        { x: aim.x, y: aim.y, r: radius },
        0,
        { slow: 1.5, slowFactor: 0.7 },
      );
    } else if (magic) {
      this.addTelegraph(
        'circle',
        now,
        0.8,
        damage * 0.85,
        e.id,
        { x: aim.x, y: aim.y, r: radius * 0.8 },
        0,
        { slow: 2.5, slowFactor: 0.6 },
      );
    } else {
      this.addTelegraph('circle', now, 0.85, damage * 0.85, e.id, {
        x: aim.x,
        y: aim.y,
        r: radius * 0.7,
      });
    }
  }

  private stepMobs(mobs: Enemy[], dt: number, now: number, inRaid: boolean) {
    const players = inRaid ? this.raidPlayers : [this.selfMember];
    for (const e of mobs) {
      const spec = MOB_TYPES[e.kind as MobKind];
      if (e.dead) {
        if (e.origin && now >= e.respawnAt) {
          const maxHp = mobStats(e.kind as MobKind, e.lvl).hp;
          Object.assign(e, {
            x: e.origin.x,
            y: e.origin.y,
            home: { ...e.origin },
            maxHp,
            hp: maxHp,
            dead: false,
            taunt: null,
          });
          e.threat.clear();
        }
        continue;
      }
      if (this.stepRush(e, dt, now)) continue;
      if (now < e.stunnedUntil || now < e.busyUntil) continue;
      const target = this.pickTarget(e, now, 130, players);
      const anchored = !inRaid && e.region !== undefined;
      const strayed = anchored && dist(e.x, e.y, e.home.x, e.home.y) > 700;
      if (!target || strayed || (anchored && isTown(target.x, target.y))) {
        e.threat.clear();
        e.taunt = null;
        if (dist(e.x, e.y, e.home.x, e.home.y) > 10) {
          this.stepToward(e, e.home.x, e.home.y, spec.speed, dt);
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.2 * dt);
        } else if (Math.random() < 0.01) {
          const origin = e.origin;
          if (origin) {
            const spot = {
              x: origin.x + rand(-110, 110),
              y: origin.y + rand(-110, 110),
            };
            if (isWalkable(spot.x, spot.y)) e.home = spot;
          } else {
            e.home = {
              x: clamp(e.x + rand(-80, 80), 40, OVERWORLD.w - 40),
              y: clamp(e.y + rand(-80, 80), 40, OVERWORLD.h - 40),
            };
          }
        }
        continue;
      }
      const d = dist(e.x, e.y, target.x, target.y);
      const damage = mobStats(e.kind as MobKind, e.lvl).dmg;
      if (e.kind === 'lysvette' && d > 150 && now >= (e.nextLunge ?? 0)) {
        e.nextLunge = now + 6;
        const ang = Math.atan2(e.y - target.y, e.x - target.x);
        const spot = {
          x: target.x + Math.cos(ang) * 60,
          y: target.y + Math.sin(ang) * 60,
        };
        if (inRaid || isWalkable(spot.x, spot.y)) {
          this.fx.push({
            kind: 'blink',
            x: e.x,
            y: e.y,
            at: now,
            color: '#b77bff',
          });
          Object.assign(e, spot);
          this.fx.push({ kind: 'blink', ...spot, at: now, color: '#5fe0a0' });
          e.nextAttack = Math.max(e.nextAttack, now + 0.5);
        }
      } else if (d > 140 && d < 340 && now >= (e.nextLunge ?? 0)) {
        this.lunge(e, target, now, damage * 0.8, 60, 0.45);
        e.nextLunge = now + rand(5, 8);
        e.nextAttack = Math.max(e.nextAttack, now + 1.2);
      } else if (d > 55) {
        const chase = Math.max(spec.speed, SPEED * MOB_CHASE);
        this.stepToward(e, target.x, target.y, chase, dt);
        if (now >= e.nextAttack && d < 560) {
          e.ang = Math.atan2(target.y - e.y, target.x - e.x);
          this.mobRangedAttack(e, target, now);
          e.busyUntil = now + 0.4;
          e.nextAttack = now + (d > 260 ? 2.2 : 2.6);
        }
      } else if (now >= e.nextAttack && e.kind === 'lysvette') {
        this.vetteAttack(e, target, now);
      } else if (now >= e.nextAttack) {
        e.ang = Math.atan2(target.y - e.y, target.x - e.x);
        this.addTelegraph(
          'circle',
          now,
          0.6,
          damage,
          e.id,
          {
            x: e.x + Math.cos(e.ang) * 35,
            y: e.y + Math.sin(e.ang) * 35,
            r: 60,
          },
          0,
          { slow: 1.2, slowFactor: 0.7 },
        );
        e.busyUntil = now + 0.6;
        e.nextAttack = now + 1.8;
      }
    }
  }

  // Raid ---------------------------------------------------------------------

  private presentMembers(raid: Raid, now: number) {
    return raid.members.filter((uid) => {
      if (uid === this.uid) return true;
      const r = this.remotes.get(uid);
      return r !== undefined && r.zone === raid.id && now - r.seen < 3;
    });
  }

  private stepRaid(dt: number, now: number) {
    const raid = this.raid!;
    const present = this.presentMembers(raid, now);
    const host = Math.min(...present);
    if (host !== raid.host) {
      raid.host = host;
      if (host === this.uid) {
        raid.boss.x = raid.boss.tx;
        raid.boss.y = raid.boss.ty;
        raid.boss.busyUntil = 0;
        raid.boss.nextAttack = now + 1;
      }
    }
    if (raid.state === 'won' || raid.state === 'wiped') {
      if (now >= raid.endAt) this.leaveRaid(raid.state === 'wiped');
      return;
    }
    if (raid.host !== this.uid) {
      const follow = Math.min(1, dt * 10);
      [raid.boss, ...raid.adds].forEach((e) => {
        e.x += (e.tx - e.x) * follow;
        e.y += (e.ty - e.y) * follow;
      });
      return;
    }
    if (raid.state === 'countdown') {
      if (now >= raid.countdownUntil) {
        raid.state = 'fight';
        raid.started = now;
        raid.boss.nextAttack = now + 2;
        if (isDragonRaid(raid.kind)) {
          this.raidShout(
            'Fire drager! Håndter mekanikken og hold Vinterkraften lav!',
            now,
          );
        }
      }
    } else {
      const everyone = this.raidPlayers.filter((p) => present.includes(p.id));
      if (everyone.every((p) => p.dead)) {
        this.send(raid.id, { t: 'end', result: 'wiped' });
        this.endRaid('wiped', now);
        return;
      }
      const due = this.scheduled.filter((s) => now >= s.at);
      this.scheduled = this.scheduled.filter((s) => now < s.at);
      due.forEach((s) => s.run());
      const boss = raid.boss;
      const swing = boss.nextSwing;
      const fighters: { e: Enemy; attack: number }[] = raid.hm
        ? [boss, ...raid.adds.filter((a) => a.variant === 'dragon')].map(
            (e) => ({ e, attack: e.nextAttack }),
          )
        : [];
      if (!raid.hm || this.stepHm(raid, now)) {
        if (raid.kind === 'mecha') this.stepMecha(raid, dt, now);
        else if (isDragonRaid(raid.kind)) this.stepDragonRaid(raid, dt, now);
        else if (raid.kind === 'troll') this.stepTroll(raid, dt, now);
        else if (raid.kind === 'bakeri') this.stepBakeri(raid, dt, now);
        else if (raid.kind === 'hjort') this.stepHjort(raid, dt, now);
        else if (raid.kind === 'redet') this.stepRedet(raid, dt, now);
        else this.stepBoss(raid, dt, now);
        if (raid.hm) this.stepHmMain(raid, dt, now);
      } else if (raid.hm.room === 'mini') {
        this.stepMini(raid, dt, now);
      } else if (raid.hm.room === 'path') {
        this.stepPath(raid, now);
      }
      fighters.forEach(({ e, attack }) => {
        if (e.nextAttack > attack && e.nextAttack > now)
          e.nextAttack = now + (e.nextAttack - now) / HARD.haste;
      });
      if (raid.hm && boss.nextSwing > swing && boss.nextSwing > now)
        boss.nextSwing = now + (boss.nextSwing - now) / HARD.haste;
      this.stepShare(raid, now);
      this.stepMobs(
        raid.adds.filter(
          (a) =>
            a.variant !== 'dragon' &&
            a.variant !== 'seal' &&
            a.variant !== 'goblin' &&
            a.variant !== 'iceblock' &&
            a.variant !== 'crystal',
        ),
        dt,
        now,
        true,
      );
      [raid.boss, ...raid.adds].forEach((e) => this.clampToArena(e, 30));
      raid.adds = raid.adds.filter((a) => !a.dead);
      raid.terrain = raid.terrain.filter((zone) => now < zone.until);
    }
    if (now >= this.nextBossSync) {
      this.nextBossSync = now + BOSS_SYNC_EVERY;
      this.bossSync(raid, now);
    }
  }

  // Hard mode ----------------------------------------------------------------

  /** Seconds into the fight; hard mode state keeps its times in these */
  private ft(now: number) {
    return this.raid?.started ? now - this.raid.started : 0;
  }

  /** Runs the shared hard mode rules; true when the main boss may act */
  private stepHm(raid: Raid, now: number) {
    const hm = raid.hm!;
    const ft = this.ft(now);
    Object.entries(hm.debuffs).forEach(([id, list]) => {
      const left = list.filter((d) => d.u > ft);
      if (left.length) hm.debuffs[Number(id)] = left;
      else delete hm.debuffs[Number(id)];
    });
    hm.bonds = hm.bonds.filter((bond) => bond.at > ft - 1);
    hm.zones = hm.zones.filter((zone) => zone.at > ft - 1);
    hm.lines = hm.lines.filter((line) => line.at > ft - 1);
    if (hm.goal && ft >= hm.goalUntil) hm.goal = '';
    raid.adds.forEach((add) => {
      if (
        add.hm ||
        ['dragon', 'seal', 'goblin', 'turret', 'core'].includes(
          add.variant ?? '',
        )
      )
        return;
      add.hm = true;
      add.maxHp *= HARD.addHp;
      add.hp *= HARD.addHp;
    });
    if (hm.wipeAt && ft >= hm.wipeAt) {
      hm.wipeAt = 0;
      this.hmEffect(raid, 'all', { k: 'kill' }, now);
      return false;
    }
    if (hm.room !== 'main' || ft < hm.pauseUntil) return false;
    const from = rageFrom(raid);
    const over =
      from === undefined
        ? 0
        : ft - from - (RAID_DEFS[raid.kind].hard?.timeLimit ?? 0);
    const stacks = over > 0 ? Math.floor(over / HARD.berserkEvery) + 1 : 0;
    if (stacks > hm.berserk) {
      hm.berserk = stacks;
      this.raidShout(
        'Raseri! Bossen gjør mer og mer skade, avslutt fort!',
        now,
      );
    }
    return true;
  }

  /** Shows a big goal in the middle of everyone's screen */
  private hmGoal(raid: Raid, text: string, seconds: number, now: number) {
    const hm = raid.hm!;
    hm.goal = text;
    hm.goalUntil = this.ft(now) + seconds;
  }

  private hmDebuff(
    raid: Raid,
    id: number,
    k: HmDebuffKind,
    seconds: number,
    now: number,
    stacks?: number,
  ) {
    const hm = raid.hm!;
    const list = (hm.debuffs[id] ?? []).filter((d) => d.k !== k);
    list.push({ k, u: this.ft(now) + seconds, s: stacks });
    hm.debuffs[id] = list;
  }

  /** What a player carries right now, for their bar, party frames and rings */
  playerDebuffs(id: number, now: number): DebuffView[] {
    const raid = this.raid;
    const out: DebuffView[] = [];
    if (id === this.uid && now < this.fireUntil)
      out.push({
        key: 'balvarme',
        icon: 'glod',
        color: '#ff9f43',
        label: 'Bålvarme',
        tip: '+5 % skade og +5 % fart fra et bål i Villmarka.',
        left: this.fireUntil - now,
      });
    if (id === this.uid && this.c.cls === 'tank' && now < this.chargeUntil)
      out.push({
        key: 'ladning',
        color: '#f2c94c',
        label: 'Oppladet skjold',
        tip: `Skjoldstøt gjør +${Math.round(CHARGE_STEP * this.charge * 100)} % skade${this.charge === CHARGE_MAX ? ' og sender ut en sjokkbølge' : ''}.`,
        stacks: this.charge,
        left: this.chargeUntil - now,
      });
    if (!raid) return out;
    const ft = this.ft(now);
    const hjort = raid.hjort;
    if (hjort) {
      if ((hjort.lockout[id] ?? 0) > now) {
        out.push({
          key: 'lock',
          color: '#7a7f8c',
          label: 'Låst',
          tip: 'Du kan ikke ta en farge nå.',
          left: hjort.lockout[id] - now,
        });
      } else {
        (hjort.colors[id] ?? []).forEach((color, i) =>
          out.push({
            key: `farge${i}`,
            color: HJORT_COLORS[color],
            label: HJORT_COLOR_NAMES[color],
            tip: 'Du har tatt denne fargen. Tar du den igjen, dør du.',
          }),
        );
      }
    }
    const bleed =
      id === this.uid
        ? now < this.bleedUntil
          ? this.bleedStacks
          : 0
        : (this.remotes.get(id)?.bl ?? 0);
    if (bleed > 0)
      out.push({
        key: 'blodning',
        icon: 'blodning',
        color: '#e53935',
        label: 'Blødning',
        tip: 'Mister liv hvert sekund til den går ut, og egen helbredelse som livstyveri virker dårligere. Healer: hel denne spilleren.',
        stacks: bleed,
        left: id === this.uid ? this.bleedUntil - now : undefined,
      });
    const hm = raid.hm;
    if (!hm) return out;
    (hm.debuffs[id] ?? []).forEach((d) =>
      out.push({
        key: d.k,
        ...DEBUFF_INFO[d.k],
        stacks: d.s,
        left: d.u < FOREVER / 2 ? d.u - ft : undefined,
      }),
    );
    hm.bonds
      .filter((bond) => bond.a === id || bond.b === id)
      .forEach((bond) => {
        const other = bond.a === id ? bond.b : bond.a;
        out.push({
          key: `band${other}`,
          icon: 'band',
          color: bond.near ? '#f2c94c' : '#9fd8f3',
          label: bond.near ? 'Bundet' : 'Lenket',
          tip: BOND_TIPS[bond.kind].replace('{name}', this.memberName(other)),
          left: bond.at - ft,
        });
      });
    return out;
  }

  memberName(id: number) {
    return id === this.uid
      ? 'deg'
      : (this.party?.members.find((m) => m.id === id)?.name ??
          this.remotes.get(id)?.name ??
          'en spiller');
  }

  hmDebuffOf(id: number, k: HmDebuffKind) {
    return this.raid?.hm?.debuffs[id]?.find((d) => d.k === k) ?? null;
  }

  private clearHmDebuff(raid: Raid, id: number, k: HmDebuffKind) {
    const hm = raid.hm!;
    hm.debuffs[id] = (hm.debuffs[id] ?? []).filter((d) => d.k !== k);
  }

  private hmEffect(raid: Raid, to: number[] | 'all', e: HmEffect, now: number) {
    this.send(raid.id, { t: 'hm', to, e });
    if (to === 'all' || to.includes(this.uid)) this.applyHmEffect(e, now);
  }

  private applyHmEffect(e: HmEffect, now: number) {
    const raid = this.raid;
    if (!raid) return;
    if (e.k === 'room') {
      this.enterRoom(e.room, now);
      return;
    }
    if (this.dead) return;
    if (e.k === 'pct') {
      this.hurtMe(
        0,
        e.x ?? this.x,
        e.y ?? this.y,
        now,
        Boolean(e.unavoidable),
        undefined,
        raid.boss.lvl,
        false,
        false,
        { pct: e.pct, noBlock: e.noBlock },
      );
    } else if (e.k === 'bleed') {
      this.addBleed(e.s, e.tick, e.time, now);
    } else if (e.k === 'kill') {
      this.hurtMe(
        this.maxHp * 10,
        this.x,
        this.y,
        now,
        true,
        undefined,
        undefined,
        true,
        true,
      );
    } else if (e.k === 'push') {
      const ang = Math.atan2(this.y - e.y, this.x - e.x);
      this.dash = {
        vx: (Math.cos(ang) * e.d) / 0.35,
        vy: (Math.sin(ang) * e.d) / 0.35,
        until: now + 0.35,
      };
    } else if (e.k === 'pull') {
      this.pulled(e.x, e.y, now);
    } else if (e.k === 'stun') {
      this.stunUntil = Math.max(this.stunUntil, now + e.time);
    } else if (e.k === 'hp') {
      this.hurtMe(
        this.maxHp * e.frac,
        this.x,
        this.y,
        now,
        true,
        undefined,
        undefined,
        true,
      );
    } else if (e.k === 'still') {
      let from = { x: this.x, y: this.y };
      this.later(2.7, now, () => {
        from = { x: this.x, y: this.y };
      });
      this.later(3, now, (at) => {
        if (this.dead || dist(this.x, this.y, from.x, from.y) < 4) return;
        this.stunUntil = Math.max(this.stunUntil, at + 4);
        this.popup = { text: 'FROSSET!', kind: 'block', until: at + 1.5 };
        this.hurtMe(
          0,
          this.x,
          this.y,
          at,
          true,
          undefined,
          raid.boss.lvl,
          false,
          false,
          {
            pct: 0.4,
            noBlock: true,
          },
        );
      });
    } else if (e.k === 'free') {
      this.stunUntil = 0;
    } else if (e.k === 'gaze') {
      const toward = Math.atan2(e.y - this.y, e.x - this.x);
      const diff = Math.abs(
        ((((toward - this.ang + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) %
          (2 * Math.PI)) -
          Math.PI,
      );
      if (diff > Math.PI / 2) return;
      this.stunUntil = Math.max(this.stunUntil, now + 2);
      this.hurtMe(
        0,
        e.x,
        e.y,
        now,
        true,
        undefined,
        raid.boss.lvl,
        false,
        false,
        {
          pct: 0.5,
          noBlock: true,
        },
      );
    }
  }

  /** Full health and a fresh start at the door of the next room */
  private enterRoom(room: 'path' | 'main', now: number) {
    const raid = this.raid;
    if (!raid) return;
    const slot = [...raid.members].sort((a, b) => a - b).indexOf(this.uid);
    if (room === 'path') {
      const rows = Math.max(1, raid.members.length - 1);
      this.x = ARENA.x - PATH.w / 2 + 70;
      this.y = ARENA.y - PATH.h / 2 + 50 + (slot * (PATH.h - 100)) / rows;
    } else {
      const rowWidth = Math.min(900, 60 * raid.members.length);
      const spacing = rowWidth / Math.max(1, raid.members.length - 1);
      this.x = ARENA.x - rowWidth / 2 + slot * spacing;
      this.y = ARENA.y + 330;
    }
    this.dash = null;
    this.tele = [];
    this.proj = [];
    this.cleanse();
    this.bleedStacks = 0;
    this.bleedUntil = 0;
    this.cds = {};
    if (this.dead) {
      this.dead = false;
      this.respawnAt = 0;
    }
    this.hp = this.maxHp;
    this.fx.push({
      kind: 'blink',
      x: this.x,
      y: this.y,
      at: now,
      color: '#ffe27a',
    });
  }

  /** The miniboss fell: open the door and wake the main boss */
  private enterMainRoom(raid: Raid, now: number) {
    const hm = raid.hm!;
    const ft = this.ft(now);
    this.swapToMain(raid, now);
    hm.pauseUntil = ft + HARD.pause;
    hm.next = { main: ft + HARD.pause };
    this.hmGoal(raid, 'Porten åpnes!', HARD.pause, now);
    this.raidShout(`${raid.boss.displayName} våkner!`, now);
    this.hmEffect(raid, 'all', { k: 'room', room: 'main' }, now);
    if (isDragonRaid(raid.kind)) this.startDragons(raid, now + HARD.pause);
    if (raid.kind === 'redet') this.startRedet(raid, now);
  }

  /** The miniboss fell: through the door into the corridor of adds */
  private enterPath(raid: Raid, now: number) {
    const hm = raid.hm!;
    hm.room = 'path';
    hm.wave = 0;
    hm.pauseUntil = this.ft(now) + PATH_PAUSE;
    Object.assign(hm, {
      bonds: [],
      zones: [],
      lines: [],
      grid: null,
      owl: null,
    });
    raid.adds = [];
    raid.terrain = [];
    raid.arenaR = ARENA.r;
    this.tele = [];
    this.scheduled = [];
    this.hmGoal(
      raid,
      pathOf(raid.kind, raid.bakeri?.stage)?.name ?? 'Gangen',
      PATH_PAUSE,
      now,
    );
    this.hmEffect(raid, 'all', { k: 'room', room: 'path' }, now);
  }

  /** Three waves in the corridor; when the last one dies the boss room opens */
  private stepPath(raid: Raid, now: number) {
    const hm = raid.hm!;
    if (this.ft(now) < hm.pauseUntil) return;
    if (raid.adds.some((add) => !add.dead)) return;
    const waves = pathOf(raid.kind, raid.bakeri?.stage)?.waves ?? [];
    const wave = waves[hm.wave];
    if (!wave) {
      if (raid.bakeri) this.nextBakeriStage(raid, now);
      else this.enterMainRoom(raid, now);
      return;
    }
    hm.wave += 1;
    const level = raidLevel(raid.kind, true) - 4;
    const total = wave.reduce((n, group) => n + group.count, 0);
    let i = 0;
    wave.forEach(({ kind, count, name }) => {
      for (let k = 0; k < count; k++, i++) {
        const add = makeEnemy(
          kind,
          ARENA.x + PATH.w / 2 - 60 - (i % 2) * 70,
          ARENA.y - PATH.h / 2 + 40 + ((i + 0.5) * (PATH.h - 80)) / total,
          mobStats(kind, level).hp,
          level,
        );
        if (name) add.displayName = name;
        raid.adds.push(add);
      }
    });
    this.hmGoal(raid, `Bølge ${hm.wave}/${waves.length}`, 3, now);
  }

  /** Every client swaps the miniboss for the main boss and its state */
  private swapToMain(raid: Raid, now: number) {
    const hm = raid.hm!;
    hm.room = 'main';
    Object.assign(hm, {
      floor: 0,
      floorsDone: [],
      wipeAt: 0,
      debuffs: {},
      bonds: [],
      zones: [],
      lines: [],
      grid: null,
      owl: null,
      crystals: {},
    });
    raid.adds = [];
    raid.terrain = [];
    raid.toxicZones = [];
    raid.share = null;
    raid.arenaR = ARENA.r;
    raid.shrinksDone = [];
    this.tele = [];
    this.scheduled = [];
    const boss = makeBoss(raid.kind, true);
    boss.nextAttack = now + HARD.pause + 2;
    boss.invuln = true;
    raid.boss = boss;
    this.schedule(now + HARD.pause, () => {
      boss.invuln = false;
    });
    Object.assign(raid, bossState(raid.kind, now + HARD.pause));
  }

  /** Locks the boss at fixed health marks until the mechanic there is solved */
  private hmFloor(raid: Raid, enemy: Enemy, taken: number, now: number) {
    const hm = raid.hm;
    if (!hm || hm.room !== 'main') return taken;
    const marks =
      enemy === raid.boss
        ? (HM_LOCKS[raid.kind] ?? [])
        : enemy.variant === 'dragon' && !raid.fimbul?.firstDeath
          ? [0.3]
          : [];
    const key = (mark: number) => `${enemy.id}:${mark}`;
    if (hm.floor > 0 && hm.floorsDone.at(-1)?.startsWith(`${enemy.id}:`)) {
      return Math.min(taken, Math.max(0, enemy.hp - enemy.maxHp * hm.floor));
    }
    const mark = marks.find(
      (m) =>
        !hm.floorsDone.includes(key(m)) && enemy.hp - taken <= enemy.maxHp * m,
    );
    if (mark === undefined) return taken;
    hm.floorsDone.push(key(mark));
    hm.floor = mark;
    this.hmLock(raid, enemy, mark, now);
    return Math.max(0, enemy.hp - enemy.maxHp * mark);
  }

  /** True once every `every` seconds, first after `first` */
  private hmTimer(
    raid: Raid,
    key: string,
    every: number,
    now: number,
    first = every,
  ) {
    const hm = raid.hm!;
    const ft = this.ft(now);
    hm.next[key] ??= ft + first;
    if (ft < hm.next[key]) return false;
    hm.next[key] = ft + every;
    return true;
  }

  private alivePlayers() {
    return this.raidPlayers.filter((p) => !p.dead);
  }

  private randomPlayers(count: number) {
    return [...this.alivePlayers()]
      .sort(() => Math.random() - 0.5)
      .slice(0, count);
  }

  /** A hit over the whole arena that only those behind a blocking tank survive */
  private hmCover(raid: Raid, name: string, now: number, windup = 3) {
    const b = raid.boss;
    this.raidShout(`${name} Stå bak tanken eller i Lysånden!`, now);
    this.hmGoal(raid, 'Stå bak tanken eller i Lysånden!', windup, now);
    b.busyUntil = now + windup + 0.5;
    this.addTelegraph(
      'circle',
      now,
      windup,
      1,
      b.id,
      { x: ARENA.x, y: ARENA.y, r: ARENA.r + 200 },
      0,
      { pct: HARD.cover, unavoidable: true, cover: true },
    );
  }

  /** Everyone bleeds; the healer has to keep the group up */
  private hmBleed(
    raid: Raid,
    stacks: number,
    tick: number,
    time: number,
    now: number,
  ) {
    this.hmEffect(raid, 'all', { k: 'bleed', s: stacks, tick, time }, now);
  }

  /** Pulls the wall in; outside it you lose a third of your health per second */
  private hmShrink(raid: Raid, now: number) {
    const hm = raid.hm!;
    const step = hm.next.shrinks ?? 0;
    const radius = HM_SHRINK[step];
    if (radius === undefined) return;
    hm.next.shrinks = step + 1;
    this.addTelegraph('ring', now, 3, 1, raid.boss.id, {
      x: ARENA.x,
      y: ARENA.y,
      r: raid.arenaR + 40,
      r2: radius,
    });
    this.raidShout('Veggen rykker inn! Kom deg innenfor den røde kanten!', now);
    this.schedule(now + 3, () => {
      raid.arenaR = radius;
    });
  }

  /** Bonds between two players: together ones must meet, apart ones must break */
  private stepBonds(raid: Raid, now: number) {
    const hm = raid.hm!;
    const ft = this.ft(now);
    const players = new Map(this.raidPlayers.map((p) => [p.id, p]));
    hm.bonds = hm.bonds.filter((bond) => {
      const a = players.get(bond.a);
      const b = players.get(bond.b);
      if (!a || !b || a.dead || b.dead) return false;
      const d = dist(a.x, a.y, b.x, b.y);
      if (!bond.near && d >= BOND_BREAK) return false;
      if (ft < bond.at) return true;
      if (bond.near && d <= BOND_NEAR) return false;
      const both = [bond.a, bond.b];
      if (bond.near) {
        this.hmEffect(raid, both, { k: 'kill' }, now);
      } else {
        this.hmEffect(raid, both, { k: 'stun', time: 3 }, now);
        this.hmEffect(
          raid,
          both,
          { k: 'pct', pct: 0.5, noBlock: true, unavoidable: true },
          now,
        );
      }
      return false;
    });
  }

  /** The miniboss in the first room: a plain melee swing and two mechanics */
  private stepMini(raid: Raid, dt: number, now: number) {
    const b = raid.boss;
    if (b.dead) return;
    this.stepBonds(raid, now);
    if (raid.kind === 'mecha') this.stepVaktrobot(raid, now);
    else if (raid.kind === 'troll') this.stepSteinvokter(raid, now);
    else if (raid.kind === 'hjort') this.stepUgle(raid, now);
    else if (isDragonRaid(raid.kind)) this.stepFrostorm(raid, now);
    else if (raid.kind === 'redet') this.stepVokter(raid, now);
    this.hmMelee(b, dt, now);
  }

  private hmMelee(b: Boss, dt: number, now: number) {
    if (now < b.busyUntil || now < b.staggeredUntil) return;
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    if (!target) return;
    const d = dist(b.x, b.y, target.x, target.y);
    b.ang = Math.atan2(target.y - b.y, target.x - b.x);
    if (d > 150) {
      this.stepToward(b, target.x, target.y, 115, dt);
      return;
    }
    if (now < b.nextAttack) return;
    this.addTelegraph('cone', now, 0.9, 1, b.id, {
      x: b.x,
      y: b.y,
      r: 230,
      ang: b.ang,
      arc: rad(100),
    });
    b.busyUntil = now + 1;
    b.nextAttack = now + 2.2;
  }

  private stepVaktrobot(raid: Raid, now: number) {
    const b = raid.boss;
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'spark', 20, now, 8)) {
      this.raidShout('Overspenning! Spre dere fra hverandre!', now);
      this.alivePlayers().forEach((p) =>
        this.addTelegraph(
          'circle',
          now,
          2.5,
          0,
          b.id,
          { x: p.x, y: p.y, r: SPARK_R / 2 },
          0,
          { follow: p.id, followEnd: true },
        ),
      );
      this.schedule(now + 2.5, () => {
        const alive = this.alivePlayers();
        const hit = alive
          .filter((p) =>
            alive.some((o) => o !== p && dist(p.x, p.y, o.x, o.y) < SPARK_R),
          )
          .map((p) => p.id);
        if (hit.length)
          this.hmEffect(
            raid,
            hit,
            { k: 'pct', pct: 0.5, noBlock: true, unavoidable: true },
            this.clock,
          );
      });
      return;
    }
    if (this.hmTimer(raid, 'magnet', 25, now, 15)) {
      this.raidShout('Magnetfelt! Løp ut av sirkelen når draget slutter!', now);
      b.busyUntil = now + 4.5;
      [0, 1.3, 2.6].forEach((t) =>
        this.schedule(now + t, () =>
          this.hmEffect(raid, 'all', { k: 'pull', x: b.x, y: b.y }, this.clock),
        ),
      );
      this.addTelegraph(
        'circle',
        now,
        4,
        1,
        b.id,
        { x: b.x, y: b.y, r: 280 },
        0,
        { pct: 0.9, unavoidable: true },
      );
    }
  }

  private stepSteinvokter(raid: Raid, now: number) {
    const b = raid.boss;
    const hm = raid.hm!;
    const ft = this.ft(now);
    if (hm.grid && ft > hm.grid.at + 0.5) hm.grid = null;
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'skin', 22, now, 10)) {
      this.raidShout(
        'Steinhud! Slutt å slå vokteren til skjoldet er borte!',
        now,
      );
      hm.next.skinFrom = ft + 1;
      hm.next.skinUntil = ft + 6;
      return;
    }
    if (this.hmTimer(raid, 'ras', 18, now, 6)) this.rasGrid(raid, 'Ras!', now);
  }

  /** Squares fall everywhere except a few lit safe ones */
  private rasGrid(raid: Raid, name: string, now: number) {
    const hm = raid.hm!;
    const b = raid.boss;
    this.raidShout(`${name} Stå i de lyse rutene!`, now);
    const safe = Array.from({ length: GRID * GRID }, (_, i) => i)
      .sort(() => Math.random() - 0.5)
      .slice(0, 5);
    hm.grid = { safe, at: this.ft(now) + 3 };
    gridCells().forEach((cell, i) => {
      if (safe.includes(i)) return;
      this.addTelegraph(
        'square',
        now,
        3,
        1,
        b.id,
        { x: cell.x, y: cell.y, r: cell.r },
        0,
        { pct: 0.8, noBlock: true, unavoidable: true },
      );
    });
    b.busyUntil = now + 1;
  }

  /** Soak circles: each needs someone standing in it when it lands */
  private soakTowers(raid: Raid, name: string, count: number, now: number) {
    const hm = raid.hm!;
    const at = this.ft(now) + 3.5;
    const towers = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + Math.random();
      return {
        x: ARENA.x + Math.cos(a) * 280,
        y: ARENA.y + Math.sin(a) * 280,
        r: SOAK_R,
        at,
        kind: 'soak',
      };
    });
    hm.zones.push(...towers);
    this.raidShout(`${name} Én spiller i hver sirkel!`, now);
    this.hmGoal(raid, 'Én spiller i hver sirkel!', 3.5, now);
    this.schedule(now + 3.5, () => {
      const alive = this.alivePlayers();
      const missed = towers.filter(
        (t) => !alive.some((p) => dist(p.x, p.y, t.x, t.y) <= t.r),
      ).length;
      if (missed)
        this.hmEffect(raid, 'all', { k: 'hp', frac: 0.4 * missed }, this.clock);
      hm.floor = 0;
    });
  }

  private stepBakeriHm(raid: Raid, now: number) {
    const state = raid.bakeri;
    const b = raid.boss;
    const hm = raid.hm!;
    const ft = this.ft(now);
    if (!state || b.dead) return;
    if (hm.next.sugarLock && !hm.bonds.some((bond) => bond.kind === 'sukker')) {
      delete hm.next.sugarLock;
      hm.floor = 0;
    }
    if (hm.grid && ft > hm.grid.at + 0.5) {
      hm.grid = null;
      hm.floor = 0;
    }
    if (now < b.busyUntil) return;
    if (state.stage === 1 && this.hmTimer(raid, 'sugar', 30, now, 15)) {
      this.sugarBond(raid, now);
      return;
    }
    if (this.hmTimer(raid, 'cover', 40, now, 25))
      this.hmCover(
        raid,
        ['Kjevlebølge!', 'Glasurstorm!', 'Ovnsdrønn!'][state.stage],
        now,
      );
  }

  private sugarBond(raid: Raid, now: number) {
    const [a, c] = this.randomPlayers(2);
    if (!a || !c) return false;
    raid.hm!.bonds.push({
      a: a.id,
      b: c.id,
      at: this.ft(now) + 7,
      kind: 'sukker',
      near: true,
    });
    this.raidShout('Sukkerbånd! De bundne må gå sammen!', now);
    return true;
  }

  private bakeriLock(raid: Raid, now: number) {
    const hm = raid.hm!;
    const stage = raid.bakeri?.stage ?? 0;
    if (stage === 0) {
      this.soakTowers(raid, 'Kakeformer!', 3, now);
    } else if (stage === 1) {
      if (this.sugarBond(raid, now)) hm.next.sugarLock = 1;
      else hm.floor = 0;
    } else {
      this.rasGrid(raid, 'Glødende brett!', now);
    }
  }

  /** Steinhud: while it shines, hits on the guardian bounce back */
  private stoneSkin(raid: Raid, enemy: Enemy, from: number, now: number) {
    const hm = raid.hm;
    if (
      !hm ||
      hm.room !== 'mini' ||
      raid.kind !== 'troll' ||
      enemy !== raid.boss
    )
      return false;
    const ft = this.ft(now);
    if (ft < (hm.next.skinFrom ?? 0) || ft > (hm.next.skinUntil ?? 0))
      return false;
    if (now >= (this.reflectAt.get(from) ?? 0)) {
      this.reflectAt.set(from, now + 0.4);
      this.hmEffect(
        raid,
        [from],
        { k: 'pct', pct: 0.15, noBlock: true, unavoidable: true },
        now,
      );
    }
    return true;
  }

  private stepUgle(raid: Raid, now: number) {
    const b = raid.boss;
    const hm = raid.hm!;
    const ft = this.ft(now);
    if (hm.owl && ft > hm.owl.until) hm.owl = null;
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'gaze', 20, now, 9)) {
      this.raidShout('Uglesyn! Snu deg bort fra uglen!', now);
      hm.owl = { at: ft + 2.5, until: ft + 3.5 };
      b.busyUntil = now + 3;
      this.schedule(now + 2.5, () =>
        this.hmEffect(raid, 'all', { k: 'gaze', x: b.x, y: b.y }, this.clock),
      );
      return;
    }
    if (this.hmTimer(raid, 'feathers', 30, now, 16)) {
      this.raidShout('Fjærregn! Løp ut av sirkelen som følger deg!', now);
      this.hmGoal(raid, 'Løp ut av sirkelen din!', 3, now);
      this.alivePlayers().forEach((p) =>
        this.addTelegraph(
          'circle',
          now,
          0.8,
          1,
          b.id,
          { x: p.x, y: p.y, r: 110 },
          2.2,
          { follow: p.id, pct: 0.6, unavoidable: true },
        ),
      );
    }
  }

  private stepFrostorm(raid: Raid, now: number) {
    const b = raid.boss;
    const hm = raid.hm!;
    const ft = this.ft(now);
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'chain', 24, now, 10)) {
      const [a, c] = this.randomPlayers(2);
      if (a && c) {
        hm.bonds.push({
          a: a.id,
          b: c.id,
          at: ft + 6,
          kind: 'lenke',
          near: false,
        });
        this.raidShout('Islenke! De lenkede må gå langt fra hverandre!', now);
        return;
      }
    }
    if (this.hmTimer(raid, 'crack', 15, now, 6)) {
      this.raidShout('Isbrudd! Gå ut av linjene!', now);
      for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI;
        const off = rand(-220, 220);
        const reach = ARENA.r + 40;
        this.addTelegraph(
          'line',
          now,
          2.5,
          1,
          b.id,
          {
            x: ARENA.x - Math.sin(ang) * off - Math.cos(ang) * reach,
            y: ARENA.y + Math.cos(ang) * off - Math.sin(ang) * reach,
            r: reach * 2,
            w: 90,
            ang,
          },
          0,
          { pct: 0.7, noBlock: true, unavoidable: true },
        );
      }
      b.busyUntil = now + 0.8;
    }
  }

  /** Hard mode extras on top of each main boss's own fight */
  private stepHmMain(raid: Raid, dt: number, now: number) {
    this.stepBonds(raid, now);
    if (raid.kind === 'mecha') this.stepMechaHm(raid, now);
    else if (raid.kind === 'troll') this.stepTrollHm(raid, now);
    else if (raid.kind === 'hjort') this.stepHjortHm(raid, now);
    else if (isDragonRaid(raid.kind)) this.stepDragonHm(raid, now);
    else if (raid.kind === 'bakeri') this.stepBakeriHm(raid, now);
  }

  /** A health lock was hit: start the mechanic that has to be solved there */
  private hmLock(raid: Raid, enemy: Enemy, mark: number, now: number) {
    if (raid.kind === 'troll') {
      this.startRockThrow(raid, now);
    } else if (raid.kind === 'hjort') {
      this.startLysbrudd(raid, now);
    } else if (isDragonRaid(raid.kind) && enemy.variant === 'dragon') {
      if (!raid.hm?.next.prisoner) this.startIcePrison(raid, now);
    } else if (raid.kind === 'mecha') {
      this.hmGoal(raid, 'Knus alle reaktorkjernene!', 6, now);
    } else if (raid.kind === 'redet') {
      if (mark <= 0.15) this.startCollapse(raid, now);
      else this.startCubs(raid, now);
    } else if (raid.kind === 'bakeri') {
      this.bakeriLock(raid, now);
    }
  }

  private stepMechaHm(raid: Raid, now: number) {
    const state = raid.mecha;
    const b = raid.boss;
    if (
      !state ||
      state.turretsUntil ||
      state.coresUntil ||
      state.split ||
      b.dead
    )
      return;
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'wave', 40, now, 25))
      this.hmCover(raid, 'Støtbølge!', now);
  }

  private stepTrollHm(raid: Raid, now: number) {
    const troll = raid.troll;
    const b = raid.boss;
    const hm = raid.hm!;
    if (!troll || b.dead) return;
    if (this.stepRockThrow(raid, now)) return;
    if (troll.burrow || now < b.busyUntil) return;
    if (this.hmTimer(raid, 'dom', 30, now, 15)) {
      const target = this.pickTarget(b, now, 9999, this.raidPlayers);
      if (!target) return;
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.raidShout(
        'Kongens dom! Tank: blokk. Alle andre: ut av kjeglen!',
        now,
      );
      this.hmDebuff(raid, target.id, 'merke', 3, now);
      this.addTelegraph(
        'cone',
        now,
        3,
        1,
        b.id,
        { x: b.x, y: b.y, r: 650, ang: b.ang, arc: rad(70) },
        0,
        { pct: HARD.oneshot, unavoidable: true },
      );
      b.busyUntil = now + 3.3;
      return;
    }
    if (troll.rocks.length === 0 && this.hmTimer(raid, 'band', 35, now, 20)) {
      const [a, c] = this.randomPlayers(2);
      if (a && c) {
        hm.bonds.push({
          a: a.id,
          b: c.id,
          at: this.ft(now) + 6,
          kind: 'stein',
          near: true,
        });
        this.raidShout('Steinbånd! De bundne må gå sammen!', now);
      }
      return;
    }
    if (this.hmTimer(raid, 'roar', 45, now, 35))
      this.hmCover(raid, 'Fjellbrøl!', now);
  }

  private stepHjortHm(raid: Raid, now: number) {
    const hjort = raid.hjort;
    const b = raid.boss;
    const hm = raid.hm!;
    const ft = this.ft(now);
    if (!hjort || b.dead) return;
    const channel = Math.round(hjort.channelUntil * 10);
    if (hjort.channelUntil > now && hm.next.bro !== channel) {
      hm.next.bro = channel;
      const byColor = new Map<number, number[]>();
      this.alivePlayers().forEach((p) => {
        const color = hjort.colors[p.id]?.at(-1);
        if (color === undefined) return;
        byColor.set(color, [...(byColor.get(color) ?? []), p.id]);
      });
      byColor.forEach((ids) => {
        for (let i = 0; i + 1 < ids.length; i += 2)
          hm.bonds.push({
            a: ids[i],
            b: ids[i + 1],
            at: ft + (hjort.channelUntil - now),
            kind: 'lys',
            near: true,
          });
      });
    }
    const crystals = raid.adds.some(
      (add) => add.variant === 'crystal' && !add.dead,
    );
    if (hm.next.lysbrudd && !crystals) {
      delete hm.next.lysbrudd;
      hm.wipeAt = 0;
      hm.floor = 0;
      this.hmGoal(raid, 'Krystallene er knust!', 3, now);
    }
    if (hjort.channelUntil || now < b.busyUntil) return;
    if (this.hmTimer(raid, 'storm', 35, now, 18)) {
      this.raidShout('Gevirstorm! Hold avstand til hjorten!', now);
      b.busyUntil = now + 6.5;
      for (let i = 0; i < 6; i++)
        this.addTelegraph(
          'circle',
          now,
          0.9 + i,
          1,
          b.id,
          { x: b.x, y: b.y, r: 230 },
          0,
          { pct: 0.2, bleed: true, unavoidable: true },
        );
      return;
    }
    if (this.hmTimer(raid, 'charge', 40, now, 28))
      this.hmCover(raid, 'Gevirstøt!', now);
  }

  /** Steinkast: the marked player baits the rock into the Bærestein and rolls */
  private startRockThrow(raid: Raid, now: number) {
    const hm = raid.hm!;
    const [target] = this.randomPlayers(1);
    if (!target) {
      hm.floor = 0;
      return;
    }
    if (!hm.zones.some((zone) => zone.kind === 'pillar')) {
      const a = Math.random() * Math.PI * 2;
      const d = rand(200, raid.arenaR - 120);
      hm.zones.push({
        x: ARENA.x + Math.cos(a) * d,
        y: ARENA.y + Math.sin(a) * d,
        r: PILLAR_R,
        at: FOREVER,
        kind: 'pillar',
      });
    }
    const ft = this.ft(now);
    hm.next.rockAt = ft + 5;
    hm.next.rockTarget = target.id;
    delete hm.next.rockAgain;
    this.hmDebuff(raid, target.id, 'merke', 5, now);
    this.raidShout('Steinkast! Merket: stå foran Bæresteinen og rull!', now);
    this.hmGoal(raid, 'Få steinen til å treffe Bæresteinen, og rull!', 5, now);
  }

  private stepRockThrow(raid: Raid, now: number) {
    const hm = raid.hm!;
    const b = raid.boss;
    const ft = this.ft(now);
    if (hm.next.rockAgain && ft >= hm.next.rockAgain) {
      this.startRockThrow(raid, now);
      return true;
    }
    const at = hm.next.rockAt;
    if (!at) return false;
    if (!hm.next.rockAimed && ft >= at - ROCK_WINDUP) {
      const target = this.raidPlayers.find((p) => p.id === hm.next.rockTarget);
      const tx = target?.x ?? ARENA.x;
      const ty = target?.y ?? ARENA.y;
      b.ang = Math.atan2(ty - b.y, tx - b.x);
      hm.next.rockAimed = 1;
      hm.next.rockX = b.x;
      hm.next.rockY = b.y;
      hm.next.rockAng = b.ang;
      b.busyUntil = now + ROCK_WINDUP + 0.4;
      this.addTelegraph(
        'line',
        now,
        ROCK_WINDUP,
        1,
        b.id,
        { x: b.x, y: b.y, r: ARENA.r * 2, w: ROCK_W, ang: b.ang },
        0,
        { pct: HARD.oneshot, noBlock: true },
      );
      return true;
    }
    if (ft < at) return true;
    const pillar = hm.zones.find((zone) => zone.kind === 'pillar');
    const x = hm.next.rockX ?? b.x;
    const y = hm.next.rockY ?? b.y;
    const ang = hm.next.rockAng ?? b.ang;
    ['rockAt', 'rockAimed', 'rockTarget', 'rockX', 'rockY', 'rockAng'].forEach(
      (key) => delete hm.next[key],
    );
    const hit =
      pillar &&
      segmentDist(
        pillar.x,
        pillar.y,
        x,
        y,
        x + Math.cos(ang) * ARENA.r * 2,
        y + Math.sin(ang) * ARENA.r * 2,
      ) <=
        pillar.r + ROCK_W / 2;
    if (hit) {
      hm.zones = hm.zones.filter((zone) => zone !== pillar);
      b.staggeredUntil = now + 8;
      b.busyUntil = now + 8;
      hm.next.exposedUntil = ft + 8;
      hm.floor = 0;
      this.hmGoal(raid, 'Taket raser! Trollkongen er lammet!', 4, now);
    } else {
      this.hmEffect(raid, 'all', { k: 'hp', frac: 0.5 }, now);
      this.hmGoal(raid, 'Bom! Han kaster igjen.', 4, now);
      hm.next.rockAgain = ft + 6;
    }
    return true;
  }

  /** Overbelastning: two marked players blow up everyone near them */
  private overload(raid: Raid, now: number) {
    const marked = this.randomPlayers(2);
    if (!marked.length) return;
    this.raidShout('Overbelastning! Merkede: løp bort fra gruppa!', now);
    this.hmGoal(raid, 'Merkede: løp bort fra gruppa!', 5, now);
    marked.forEach((p) => {
      this.hmDebuff(raid, p.id, 'merke', 5, now);
      this.addTelegraph(
        'circle',
        now,
        5,
        0,
        raid.boss.id,
        { x: p.x, y: p.y, r: OVERLOAD_R },
        0,
        { follow: p.id, followEnd: true },
      );
    });
    this.schedule(now + 5, () => {
      const alive = this.alivePlayers();
      const ids = marked.map((m) => m.id);
      const hit = alive
        .filter(
          (p) =>
            !ids.includes(p.id) &&
            marked.some((m) => {
              const pos = alive.find((a) => a.id === m.id);
              return pos && dist(p.x, p.y, pos.x, pos.y) <= OVERLOAD_R;
            }),
        )
        .map((p) => p.id);
      if (hit.length)
        this.hmEffect(
          raid,
          hit,
          { k: 'pct', pct: 0.8, noBlock: true, unavoidable: true },
          this.clock,
        );
    });
  }

  /** Lysbrudd: three crystals, each only breakable by players of its colour */
  private startLysbrudd(raid: Raid, now: number) {
    const hm = raid.hm!;
    raid.adds = raid.adds.filter((add) => add.variant !== 'crystal');
    HJORT_COLORS.forEach((_, i) => {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const crystal = makeEnemy(
        'boss',
        ARENA.x + Math.cos(a) * 320,
        ARENA.y + Math.sin(a) * 320,
        LYSBRUDD_HP,
        raid.boss.lvl,
      );
      crystal.variant = 'crystal';
      crystal.crystal = i;
      crystal.hm = true;
      crystal.displayName = `${HJORT_COLOR_NAMES[i]} krystall`;
      crystal.busyUntil = now + 999;
      crystal.nextAttack = now + 999;
      raid.adds.push(crystal);
    });
    hm.wipeAt = this.ft(now) + 20;
    hm.next.lysbrudd = 1;
    this.raidShout('Lysbrudd! Slå bare krystallen i din farge!', now);
    this.hmGoal(raid, 'Slå krystallen i din farge!', 6, now);
  }

  /** Wrong colour heals the crystal instead */
  private crystalHit(raid: Raid, enemy: Enemy, from: number, taken: number) {
    if (enemy.variant !== 'crystal') return false;
    const color = raid.hjort?.colors[from]?.at(-1);
    if (color === undefined || color === enemy.crystal) return false;
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + taken);
    return true;
  }

  private stepDragonHm(raid: Raid, now: number) {
    const f = raid.fimbul;
    const hm = raid.hm!;
    if (!f) return;
    this.stepIcePrison(raid, now);
    if (
      f.phase === 'dragons' &&
      !hm.next.prisoner &&
      this.hmTimer(raid, 'prison', 30, now, 20)
    )
      this.startIcePrison(raid, now);
  }

  private startIcePrison(raid: Raid, now: number) {
    const hm = raid.hm!;
    const [target] = this.randomPlayers(1);
    if (!target) return;
    const ft = this.ft(now);
    hm.next.prisoner = target.id;
    hm.next.prisonAt = ft + 3;
    hm.next.prisonUntil = ft + 11;
    this.hmDebuff(raid, target.id, 'merke', 3, now);
    this.raidShout('Isfengsel! Knus isen rundt den merkede!', now);
  }

  private stepIcePrison(raid: Raid, now: number) {
    const hm = raid.hm!;
    const id = hm.next.prisoner;
    if (!id) return;
    const ft = this.ft(now);
    const end = () => {
      delete hm.next.prisoner;
      delete hm.next.prisonAt;
      delete hm.next.prisonUntil;
      delete hm.next.prisonSpawned;
      raid.adds = raid.adds.filter((add) => add.variant !== 'iceblock');
      if (hm.floorsDone.at(-1)?.startsWith('dragon:')) hm.floor = 0;
    };
    const block = raid.adds.find((add) => add.variant === 'iceblock');
    if (!hm.next.prisonSpawned) {
      if (ft < (hm.next.prisonAt ?? 0)) return;
      const p = this.raidPlayers.find((m) => m.id === id);
      if (!p || p.dead) return end();
      const ice = makeEnemy('boss', p.x, p.y, ICE_PRISON_HP, raid.boss.lvl);
      ice.variant = 'iceblock';
      ice.hm = true;
      ice.displayName = 'Isfengsel';
      ice.busyUntil = now + 999;
      ice.nextAttack = now + 999;
      raid.adds.push(ice);
      hm.next.prisonSpawned = 1;
      this.hmEffect(raid, [id], { k: 'stun', time: 8 }, now);
      this.hmGoal(raid, 'Knus isen!', 8, now);
      return;
    }
    if (!block || block.dead) {
      this.hmEffect(raid, [id], { k: 'free' }, now);
      return end();
    }
    if (ft >= (hm.next.prisonUntil ?? 0)) {
      this.hmEffect(raid, [id], { k: 'kill' }, now);
      end();
    }
  }

  // Det forbannede redet --------------------------------------------------------

  private stepVokter(raid: Raid, now: number) {
    const b = raid.boss;
    if (now < b.busyUntil) return;
    if (this.hmTimer(raid, 'gust', 18, now, 8)) {
      this.raidShout('Vindkast! Stå nær midten!', now);
      this.hmGoal(raid, 'Stå nær midten!', 2, now);
      b.busyUntil = now + 2.2;
      this.schedule(now + 2, () =>
        this.hmEffect(
          raid,
          'all',
          { k: 'push', x: ARENA.x, y: ARENA.y, d: 330 },
          this.clock,
        ),
      );
      return;
    }
    if (this.hmTimer(raid, 'arrows', 12, now, 5)) {
      this.raidShout('Fjærpiler! Gå ut av linjene!', now);
      for (let i = 0; i < 4; i++)
        this.addTelegraph(
          'line',
          now,
          1.5,
          1,
          b.id,
          {
            x: b.x,
            y: b.y,
            r: ARENA.r * 2,
            w: 70,
            ang: Math.random() * Math.PI * 2,
          },
          0,
          { pct: 0.5, unavoidable: true },
        );
      b.busyUntil = now + 1;
    }
  }

  elementOf(id: number): Element | null {
    const list = this.raid?.hm?.debuffs[id];
    return (
      (list?.find((d) => d.k === 'glod' || d.k === 'frost')?.k as Element) ??
      null
    );
  }

  private setElement(raid: Raid, id: number, element: Element, now: number) {
    this.clearHmDebuff(raid, id, element === 'glod' ? 'frost' : 'glod');
    this.hmDebuff(raid, id, element, FOREVER, now);
  }

  private startRedet(raid: Raid, now: number) {
    const hm = raid.hm!;
    const ft = this.ft(now) + HARD.pause;
    hm.redet = {
      temp: 50,
      edgeAt: 0,
      rageUntil: 0,
      nextRage: ft + 45,
      hardened: 2,
      wrathUntil: 0,
      cub: null,
      wing: null,
      claws: null,
      hevn: false,
      empowered: false,
      phase: 'fight',
      collapseAt: 0,
    };
    [...raid.members]
      .sort((a, b) => a - b)
      .forEach((id, i) =>
        this.setElement(raid, id, i % 2 ? 'frost' : 'glod', now),
      );
  }

  /** Herdet blunts every hit; the collapse takes almost nothing */
  private hmArmor(raid: Raid, enemy: Enemy) {
    if (
      raid.troll &&
      enemy === raid.boss &&
      this.ft(this.clock) < (raid.hm?.next.exposedUntil ?? 0)
    )
      return 1.5;
    const r = raid.hm?.redet;
    if (!r || enemy !== raid.boss) return 1;
    if (r.phase === 'collapse') return 0.05;
    return 1 - 0.25 * r.hardened;
  }

  private stepRedet(raid: Raid, dt: number, now: number) {
    const hm = raid.hm!;
    const r = hm.redet;
    const b = raid.boss;
    if (!r || b.dead) return;
    const ft = this.ft(now);
    if (r.phase === 'collapse') {
      this.stepCollapse(raid, dt, now);
      return;
    }
    if (now >= this.nextTempTick) {
      this.nextTempTick = now + 1;
      this.alivePlayers().forEach((p) => {
        const element = this.elementOf(p.id);
        if (element) r.temp += element === 'glod' ? 1 : -1;
      });
      r.temp = clamp(r.temp, 0, 100);
    }
    if (r.temp <= 0 || r.temp >= 100) {
      if (!r.edgeAt) {
        r.edgeAt = ft + 4;
        this.hmGoal(
          raid,
          r.temp >= 100
            ? 'For varmt! Flere må få Frost!'
            : 'For kaldt! Flere må få Glød!',
          4,
          now,
        );
      } else if (ft >= r.edgeAt) {
        r.edgeAt = 0;
        this.raidShout(r.temp >= 100 ? 'Overoppheting!' : 'Nedfrysing!', now);
        this.hmEffect(raid, 'all', { k: 'kill' }, now);
        return;
      }
    } else r.edgeAt = 0;
    if (ft >= r.nextRage) {
      r.rageUntil = ft + 30;
      r.nextRage = ft + 60;
      this.raidShout('Ørnen raser! Snylter går nå til den nærmeste!', now);
    }
    b.enraged = ft < r.rageUntil;
    this.stepHevn(raid);
    const frac = b.hp / b.maxHp;
    if (!r.hevn && frac <= 0.85) {
      r.hevn = true;
      this.raidShout('Hevn! Ikke dø, da kommer det unger!', now);
      this.alivePlayers().forEach((p) =>
        this.hmDebuff(raid, p.id, 'hevn', FOREVER, now),
      );
    }
    if (hm.next.rageFrom === undefined && frac <= 0.3) {
      hm.next.rageFrom = ft;
      this.hmGoal(raid, 'Ørnen blir sterkere om 7 minutter!', 4, now);
    }
    if (!r.empowered && frac <= 0.5) {
      r.empowered = true;
      this.hmGoal(raid, 'Glødregn og Isring dreper nå!', 4, now);
    }
    if (r.phase === 'fight' && frac <= 0.199) {
      r.phase = 'weak';
      this.hmGoal(raid, 'Ørnen er svekket! Hold temperaturen!', 4, now);
    }
    if (now < b.busyUntil || now < b.staggeredUntil) return;
    if (r.phase === 'fight' && !r.cub) {
      if (frac <= 0.83 && ft >= (hm.next.wing ?? 0)) {
        hm.next.wing = ft + 90;
        this.redetWing(raid, now);
        return;
      }
      const hot = r.temp >= 65 && r.temp <= 70;
      const cold = r.temp >= 30 && r.temp <= 35;
      if ((hot || cold) && ft >= (hm.next.hot ?? 0)) {
        hm.next.hot = ft + 30;
        this.raidShout(
          hot
            ? 'Varmere! Alle har Glød, del dere på klørne!'
            : 'Kaldere! Alle har Frost, del dere på klørne!',
          now,
        );
        this.alivePlayers().forEach((p) =>
          this.setElement(raid, p.id, hot ? 'glod' : 'frost', now),
        );
        b.busyUntil = now + 2.5;
        this.schedule(now + 2.5, () => this.redetClaws(raid, this.clock, true));
        return;
      }
      if (this.hmTimer(raid, 'storm', 50, now, 30)) {
        this.hmCover(raid, 'Vingestorm!', now);
        return;
      }
      if (this.hmTimer(raid, 'dive', 25, now, 15)) {
        this.redetDive(raid, now);
        return;
      }
      if (this.hmTimer(raid, 'elements', 18, now, 10)) {
        hm.next.fire = hm.next.fire ? 0 : 1;
        if (hm.next.fire) this.redetFireRain(raid, now);
        else this.redetIceRing(raid, now);
        return;
      }
      if (this.redetTail(raid, now)) return;
    }
    if (this.hmTimer(raid, 'claws', 14, now, 6)) {
      this.redetClaws(raid, now, r.phase === 'weak');
      return;
    }
    this.hmMelee(b, dt, now);
  }

  /** Dobbelklo: the blue claw gives Frost, the orange one Glød */
  private redetClaws(raid: Raid, now: number, forced: boolean) {
    const b = raid.boss;
    const r = raid.hm?.redet;
    if (!r || b.dead) return;
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    if (target) b.ang = Math.atan2(target.y - b.y, target.x - b.x);
    const ang = b.ang;
    const windup = 1.4;
    r.claws = { at: this.ft(now) + windup, x: b.x, y: b.y, ang };
    CLAW_SIDES.forEach(({ side }) =>
      this.addTelegraph(
        'cone',
        now,
        windup,
        1,
        b.id,
        { x: b.x, y: b.y, r: REDET.claw, ang: ang + side, arc: CLAW_ARC },
        0,
        { pct: HARD.hit },
      ),
    );
    b.busyUntil = now + windup + 0.4;
    this.raidShout('Dobbelklo! Blå klo gir Frost, oransje gir Glød!', now);
    const x = b.x;
    const y = b.y;
    this.schedule(now + windup, () => {
      const at = this.clock;
      this.alivePlayers().forEach((p) => {
        const claw = CLAW_SIDES.find(({ side }) =>
          inCone(p.x, p.y, x, y, ang + side, REDET.claw, CLAW_ARC),
        );
        if (claw) this.setElement(raid, p.id, claw.element, at);
      });
      if (!forced && Math.random() < 0.5) {
        const alive = this.alivePlayers().sort(
          (a, c) => dist(a.x, a.y, x, y) - dist(c.x, c.y, x, y),
        );
        const victim = b.enraged ? alive[0] : alive.at(-1);
        if (victim) {
          const stacks = Math.min(
            3,
            (this.hmDebuffOf(victim.id, 'snylter')?.s ?? 0) + 1,
          );
          this.hmDebuff(raid, victim.id, 'snylter', 180, at, stacks);
        }
      }
      if (raid.hm?.redet) raid.hm.redet.claws = null;
    });
  }

  /** Vingeslag: inner and outer colours; calm means match, angry means opposite */
  private redetWing(raid: Raid, now: number) {
    const b = raid.boss;
    const r = raid.hm!.redet!;
    const inner: Element = Math.random() < 0.5 ? 'glod' : 'frost';
    const same = !b.enraged;
    const text = same
      ? 'Frykt! Stå i samme farge!'
      : 'Vrede! Stå i motsatt farge!';
    r.wing = { at: this.ft(now) + 4, x: b.x, y: b.y, inner, same };
    this.raidShout(text, now);
    this.hmGoal(raid, text, 4, now);
    b.busyUntil = now + 4.5;
    const { x, y } = b;
    this.schedule(now + 4, () => {
      const doomed = this.alivePlayers()
        .filter((p) => {
          const zone =
            dist(p.x, p.y, x, y) <= REDET.wing
              ? inner
              : inner === 'glod'
                ? 'frost'
                : 'glod';
          const element = this.elementOf(p.id);
          return same ? zone !== element : zone === element;
        })
        .map((p) => p.id);
      if (doomed.length) this.hmEffect(raid, doomed, { k: 'kill' }, this.clock);
      if (raid.hm?.redet) raid.hm.redet.wing = null;
    });
  }

  private redetTail(raid: Raid, now: number) {
    const b = raid.boss;
    if (now < (this.nextTail ?? 0)) return false;
    const behind = this.alivePlayers().some(
      (p) =>
        dist(p.x, p.y, b.x, b.y) < 300 &&
        inCone(p.x, p.y, b.x, b.y, b.ang + Math.PI, 300, rad(120)),
    );
    if (!behind) return false;
    this.nextTail = now + 8;
    const calm = !b.enraged;
    const { x, y } = b;
    const ang = b.ang + Math.PI;
    this.raidShout('Halesveip! Ikke stå bak ørnen!', now);
    this.addTelegraph(
      'cone',
      now,
      1,
      1,
      b.id,
      { x, y, r: 300, ang, arc: rad(120) },
      0,
      { pct: calm ? 0.6 : 0.2, unavoidable: true },
    );
    b.busyUntil = now + 1.3;
    this.schedule(now + 1, () => {
      const hit = this.alivePlayers()
        .filter((p) => inCone(p.x, p.y, x, y, ang, 300, rad(120)))
        .map((p) => p.id);
      if (!hit.length) return;
      this.hmEffect(
        raid,
        hit,
        calm ? { k: 'push', x, y, d: 380 } : { k: 'stun', time: 1.5 },
        this.clock,
      );
    });
    return true;
  }

  /** Stup: a leap onto someone, always followed by a Dobbelklo */
  private redetDive(raid: Raid, now: number) {
    const b = raid.boss;
    const top = this.pickTarget(b, now, 9999, this.raidPlayers);
    const options = this.alivePlayers().filter((p) => p.id !== top?.id);
    const target = options[Math.floor(Math.random() * options.length)] ?? top;
    if (!target) return;
    const { x, y } = target;
    this.raidShout('Stup! Merket: flytt deg og rull!', now);
    this.hmDebuff(raid, target.id, 'merke', 1.5, now);
    this.addTelegraph('circle', now, 1.5, 1, b.id, { x, y, r: 180 }, 0, {
      pct: 0.5,
    });
    b.busyUntil = now + 2.2;
    this.schedule(now + 1.5, () => {
      b.x = x;
      b.y = y;
    });
    this.schedule(now + 1.8, () => this.redetClaws(raid, this.clock, true));
  }

  private redetFireRain(raid: Raid, now: number) {
    const b = raid.boss;
    const r = raid.hm!.redet!;
    const spots = [
      { x: b.x, y: b.y },
      ...Array.from({ length: 6 }, (_, i) => ({
        x: b.x + Math.cos((i / 6) * Math.PI * 2) * 220,
        y: b.y + Math.sin((i / 6) * Math.PI * 2) * 220,
      })),
    ];
    this.raidShout('Glødregn! Gå ut av sirklene, de gir Glød!', now);
    spots.forEach((spot) =>
      this.addTelegraph('circle', now, 1.6, 1, b.id, { ...spot, r: 110 }, 0, {
        pct: r.empowered ? HARD.oneshot : HARD.hit,
      }),
    );
    b.busyUntil = now + 1.8;
    this.schedule(now + 1.6, () => {
      const hit = this.alivePlayers().filter((p) =>
        spots.some((spot) => dist(p.x, p.y, spot.x, spot.y) <= 110),
      );
      hit.forEach((p) => this.setElement(raid, p.id, 'glod', this.clock));
      if (hit.length)
        this.hmEffect(
          raid,
          hit.map((p) => p.id),
          { k: 'stun', time: 1 },
          this.clock,
        );
    });
  }

  private redetIceRing(raid: Raid, now: number) {
    const b = raid.boss;
    const r = raid.hm!.redet!;
    const { x, y } = b;
    this.raidShout('Isring! Stå tett inntil ørnen eller langt unna!', now);
    this.addTelegraph('ring', now, 2, 1, b.id, { x, y, r: 400, r2: 140 }, 0, {
      pct: r.empowered ? HARD.oneshot : 0.25,
      unavoidable: true,
    });
    b.busyUntil = now + 2.2;
    this.schedule(now + 2, () =>
      this.alivePlayers()
        .filter((p) => {
          const d = dist(p.x, p.y, x, y);
          return d >= 140 && d <= 400;
        })
        .forEach((p) => this.setElement(raid, p.id, 'frost', this.clock)),
    );
  }

  /** Hevn: each player who dies leaves two cubs behind */
  private stepHevn(raid: Raid) {
    if (!raid.hm?.redet?.hevn) return;
    this.raidPlayers.forEach((p) => {
      if (!p.dead) {
        this.hevnSeen.delete(p.id);
        return;
      }
      if (this.hevnSeen.has(p.id) || !this.hmDebuffOf(p.id, 'hevn')) return;
      this.hevnSeen.add(p.id);
      [-40, 40].forEach((off) => {
        const cub = makeEnemy(
          'frostvarg',
          p.x + off,
          p.y,
          160_000,
          raid.boss.lvl - 2,
        );
        cub.displayName = 'Ørneunge';
        cub.hm = true;
        raid.adds.push(cub);
      });
    });
  }

  /** Mellomspill: one cub of each colour; only the named one weakens Herdet */
  private startCubs(raid: Raid, now: number) {
    const r = raid.hm!.redet!;
    r.cub = Math.random() < 0.5 ? 'glod' : 'frost';
    (['glod', 'frost'] as const).forEach((element, i) => {
      const cub = makeEnemy(
        'frostvarg',
        ARENA.x + (i ? 260 : -260),
        ARENA.y,
        CUB_HP,
        raid.boss.lvl - 2,
      );
      cub.variant = 'cub';
      cub.element = element;
      cub.hm = true;
      cub.displayName = element === 'glod' ? 'Glødunge' : 'Frostunge';
      raid.adds.push(cub);
    });
    this.raidShout('Mellomspill! Drep ungen som står på skjermen!', now);
    this.hmGoal(
      raid,
      `Drep ${r.cub === 'glod' ? 'Glødungen' : 'Frostungen'}!`,
      12,
      now,
    );
  }

  private cubDied(raid: Raid, enemy: Enemy, now: number) {
    const hm = raid.hm;
    const r = hm?.redet;
    if (!hm || !r || !r.cub) return;
    if (enemy.element !== r.cub) {
      r.wrathUntil = this.ft(now) + 60;
      this.hmGoal(raid, 'Feil unge! Ørnen gjør mer skade.', 4, now);
      return;
    }
    r.cub = null;
    r.hardened = Math.max(0, r.hardened - 1);
    hm.floor = 0;
    raid.adds = raid.adds.filter((add) => add.variant !== 'cub');
    this.raidShout('Fjærstorm! Alle blør, healer må hele!', now);
    this.hmGoal(raid, 'Herdet er svekket! Healer: hel gruppa!', 4, now);
    this.hmBleed(raid, 6, 0.02, 10, now);
  }

  /** Sammenbrudd: survive while the eagle burns itself out */
  private startCollapse(raid: Raid, now: number) {
    const hm = raid.hm!;
    const r = hm.redet!;
    const b = raid.boss;
    r.phase = 'collapse';
    r.collapseAt = this.ft(now) + REDET.collapse;
    r.wing = null;
    r.claws = null;
    hm.floor = 0;
    b.x = ARENA.x;
    b.y = ARENA.y;
    b.enraged = true;
    this.tele = [];
    this.raidShout('Sammenbrudd! Overlev til ørnen brenner ut!', now);
    this.hmGoal(raid, 'Overlev! Heling er halvert.', 5, now);
  }

  private stepCollapse(raid: Raid, dt: number, now: number) {
    const b = raid.boss;
    const r = raid.hm!.redet!;
    const ft = this.ft(now);
    b.hp -= b.maxHp * 0.001 * dt;
    if (b.hp <= 1 || ft >= r.collapseAt) {
      b.hp = 0;
      b.dead = true;
      this.send(raid.id, {
        t: 'end',
        result: 'won',
        time: raid.started ? now - raid.started : 0,
        damage: raid.damage,
      });
      this.endRaid('won', now);
      return;
    }
    this.stepHevn(raid);
    if (this.hmTimer(raid, 'shrink', 40, now, 30)) this.hmShrink(raid, now);
    if (this.hmTimer(raid, 'waves', 7, now, 4)) {
      const out = Math.random() < 0.5;
      this.raidShout('Bølger! Rull gjennom bølgene!', now);
      for (let k = 0; k < 6; k++) {
        const r2 = 60 + k * 80;
        this.addTelegraph(
          'ring',
          now,
          1 + (out ? k : 5 - k) * 0.35,
          1,
          b.id,
          { x: ARENA.x, y: ARENA.y, r: r2 + 70, r2 },
          0,
          { pct: 0.45 },
        );
      }
    }
    if (this.hmTimer(raid, 'meteors', 4, now, 2)) {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * (raid.arenaR - 60);
        const x = ARENA.x + Math.cos(a) * d;
        const y = ARENA.y + Math.sin(a) * d;
        const ice = Math.random() < 0.5;
        this.addTelegraph('circle', now, 1.6, 1, b.id, { x, y, r: 100 }, 0, {
          pct: 0.3,
          unavoidable: true,
        });
        this.schedule(now + 1.6, () => {
          if (ice) {
            raid.terrain.push({
              x,
              y,
              r: 110,
              until: this.clock + 8,
              kind: 'ice',
            });
            return;
          }
          const hit = this.alivePlayers()
            .filter((p) => dist(p.x, p.y, x, y) <= 100)
            .map((p) => p.id);
          if (hit.length)
            this.hmEffect(raid, hit, { k: 'stun', time: 1.2 }, this.clock);
        });
      }
    }
    if (this.hmTimer(raid, 'twisters', 9, now, 6)) {
      this.randomPlayers(2).forEach((p) => {
        const { x, y } = p;
        this.addTelegraph('circle', now, 1, 1, b.id, { x, y, r: 80 }, 0, {
          pct: 0.15,
        });
        this.schedule(now + 1, () => {
          const hit = this.alivePlayers()
            .filter((m) => dist(m.x, m.y, x, y) <= 80)
            .map((m) => m.id);
          if (hit.length)
            this.hmEffect(raid, hit, { k: 'push', x, y, d: 200 }, this.clock);
        });
      });
    }
  }

  private raidShout(text: string, now: number) {
    this.shout = { text, until: now + 3.5 };
    this.send(this.raid!.id, { t: 'shout', text });
  }

  private raidBlast(dmg: number, now: number) {
    this.send(this.raid!.id, { t: 'blast', dmg });
    this.hurtMe(
      dmg,
      this.raid!.boss.x,
      this.raid!.boss.y,
      now,
      true,
      undefined,
      this.raid!.boss.lvl,
    );
  }

  private spawnDragons(raid: Raid, kinds: DragonKind[], now: number) {
    const hp =
      (raid.kind === 'dragon20'
        ? VINTERDRAGEN.dragonHp20
        : VINTERDRAGEN.dragonHp6) * (raid.hard ? HARD.dragonHp : 1);
    kinds.forEach((kind) => {
      if (raid.adds.some((add) => add.dragon === kind && !add.dead)) return;
      const spot = DRAGON_POSITIONS[kind];
      const dragon = makeEnemy('boss', spot.x, spot.y, hp, raid.boss.lvl);
      dragon.id = `dragon:${kind}`;
      dragon.variant = 'dragon';
      dragon.dragon = kind;
      dragon.displayName = DRAGONS[kind].name;
      dragon.scale = 5;
      dragon.nextAttack = now + 3;
      raid.adds.push(dragon);
    });
  }

  private startDragons(raid: Raid, now: number) {
    raid.boss.dead = true;
    raid.boss.hp = raid.boss.maxHp;
    this.spawnDragons(
      raid,
      raid.kind === 'dragon20'
        ? ['frost', 'ember', 'storm', 'aurora']
        : ['frost', 'ember'],
      now,
    );
  }

  /** Seconds the second dragon of a pair may outlive the first */
  private twinWindow(raid: Raid) {
    return raid.hard ? 10 : raid.kind === 'dragon20' ? 30 : 20;
  }

  private activeDragons(raid: Raid) {
    return raid.adds.filter((add) => add.variant === 'dragon' && !add.dead);
  }

  private dragonScale(raid: Raid) {
    return raid.kind === 'dragon20'
      ? VINTERDRAGEN.dmgScale20
      : VINTERDRAGEN.dmgScale6;
  }

  private hurtPlayer(
    raid: Raid,
    id: number,
    dmg: number,
    now: number,
    from?: Vec,
  ) {
    if (id === this.uid) {
      this.hurtMe(dmg, from?.x ?? this.x, from?.y ?? this.y, now, !from);
    } else {
      this.send(raid.id, { t: 'hurt', to: id, v: dmg, from });
    }
  }

  private stepDragonRaid(raid: Raid, dt: number, now: number) {
    const f = raid.fimbul;
    if (!f) return;
    if (!raid.hard && now - raid.started > RAID_DEFS[raid.kind].timeLimit) {
      this.raidShout('Vinterdragen sluker hele arenaen!', now);
      this.raidBlast(99999, now);
      return;
    }
    f.meter = Math.min(100, f.meter + dt * 0.04 * (raid.hard ? 1.5 : 1));
    if (f.meter >= 100) {
      this.raidShout('Vinterdragen sluker dere!', now);
      this.raidBlast(99999, now);
      return;
    }
    if (f.phase === 'dragons') this.stepDragons(raid, dt, now);
    else this.stepFimbul(raid, dt, now);
  }

  private stepDragons(raid: Raid, dt: number, now: number) {
    const f = raid.fimbul;
    if (!f) return;
    const dragons = this.activeDragons(raid);

    dragons.forEach((dragon) => {
      if (now < dragon.busyUntil) return;
      const target = this.pickTarget(dragon, now, 9999, this.raidPlayers);
      if (!target) return;
      const home = dragon.home;
      const strayed = dist(dragon.x, dragon.y, home.x, home.y) > DRAGON_LEASH;
      const targetAway =
        dist(target.x, target.y, home.x, home.y) > DRAGON_LEASH + 80;
      if (strayed || targetAway) {
        // De-aggroed dragons reset: heal back to full so they can't be
        // whittled down to low HP one at a time.
        dragon.hp = Math.min(dragon.maxHp, dragon.hp + dragon.maxHp * 2 * dt);
        this.stepToward(dragon, home.x, home.y, 120, dt);
        return;
      }
      const d = dist(dragon.x, dragon.y, target.x, target.y);
      if (d > 170) {
        this.stepToward(dragon, target.x, target.y, 85, dt);
        return;
      }
      if (now >= dragon.nextAttack) this.dragonAttack(raid, dragon, now);
    });

    if (f.ice && now >= f.ice.until) {
      const target = this.raidPlayers.find((p) => p.id === f.ice!.target);
      const helpers = this.raidPlayers.filter(
        (p) =>
          !p.dead &&
          p.id !== f.ice!.target &&
          dist(p.x, p.y, f.ice!.x, f.ice!.y) < 100,
      ).length;
      if (target && !target.dead && helpers === 0) {
        this.hurtPlayer(raid, target.id, target.maxHp * 0.25, now);
        f.meter = Math.min(100, f.meter + 10);
        this.raidShout('Den fangede tok skade!', now);
      } else {
        f.meter = Math.max(0, f.meter - 8);
        this.raidShout('Fellen ble brutt!', now);
      }
      f.ice = null;
    }

    if (f.ember) {
      if (!f.ember.carrier) {
        const carrier = this.raidPlayers.find(
          (p) => !p.dead && dist(p.x, p.y, f.ember!.x, f.ember!.y) < 32,
        );
        if (carrier) {
          f.ember.carrier = carrier.id;
          this.raidShout('Gløden er plukket opp! Bær den til midten!', now);
        }
      } else {
        const carrier = this.raidPlayers.find(
          (p) => p.id === f.ember!.carrier && !p.dead,
        );
        if (!carrier) f.ember.carrier = null;
        else {
          f.ember.x = carrier.x;
          f.ember.y = carrier.y;
          if (dist(carrier.x, carrier.y, ARENA.x, ARENA.y) < 95) {
            f.meter = Math.max(0, f.meter - 10);
            this.raidShout('Gløden er levert!', now);
            f.ember = null;
          }
        }
      }
      if (f.ember && now >= f.ember.until) {
        f.meter = Math.min(100, f.meter + 10);
        this.raidBlast(55 * this.dragonScale(raid), now);
        f.ember = null;
        this.raidShout('Gløden sluknet!', now);
      }
    }

    if (f.tethers.length && now >= f.tethers[0].until) {
      let failed = 0;
      f.tethers.forEach(({ a, b }) => {
        const pa = this.raidPlayers.find((p) => p.id === a);
        const pb = this.raidPlayers.find((p) => p.id === b);
        if (!pa || !pb || pa.dead || pb.dead) return;
        if (dist(pa.x, pa.y, pb.x, pb.y) > 280) {
          failed++;
          this.hurtPlayer(raid, a, pa.maxHp * 0.15, now);
          this.hurtPlayer(raid, b, pb.maxHp * 0.15, now);
        }
      });
      f.meter = Math.max(0, Math.min(100, f.meter + (failed ? 8 : -4)));
      f.tethers = [];
      this.raidShout(
        failed ? 'For langt unna! Båndene brast.' : 'Dere holdt sammen!',
        now,
      );
    }

    if (f.runes.length && now >= f.runesUntil) {
      const covered = f.runes.filter((rune) =>
        this.raidPlayers.some(
          (p) => !p.dead && dist(p.x, p.y, rune.x, rune.y) < 50,
        ),
      ).length;
      if (covered === f.runes.length) {
        f.meter = Math.max(0, f.meter - 10);
        dragons.forEach((dragon) => {
          dragon.stunnedUntil = now + 3;
          dragon.busyUntil = now + 3;
        });
        this.raidShout('Alle runene er aktivert!', now);
      } else {
        f.meter = Math.min(100, f.meter + 10);
        this.raidBlast(50 * this.dragonScale(raid), now);
        this.raidShout('Dere dekket ikke alle runene!', now);
      }
      f.runes = [];
    }

    if (
      f.firstDeath &&
      now - f.firstDeath > this.twinWindow(raid) &&
      dragons.length
    ) {
      if (raid.hm) {
        f.firstDeath = 0;
        this.raidShout('Tvillingdød!', now);
        this.hmEffect(raid, 'all', { k: 'kill' }, now);
        return;
      }
      dragons.forEach((dragon) => {
        dragon.hp = Math.min(dragon.maxHp, dragon.hp + dragon.maxHp * 0.2);
      });
      f.meter = Math.min(100, f.meter + 15);
      f.firstDeath = 0;
      this.raidShout('De gjenlevende dragene heles!', now);
    }

    if (f.killed.length >= 4) {
      this.startMerge(raid, now);
      return;
    }
    if (raid.kind === 'dragon6' && f.pair === 0 && f.killed.length >= 2) {
      f.pair = 1;
      f.firstDeath = 0;
      this.spawnDragons(raid, ['storm', 'aurora'], now);
      this.raidShout(
        `Stormdragen og Nordlysdragen våkner! Drep begge innen ${this.twinWindow(raid)} s!`,
        now,
      );
    }

    if (
      now >= f.nextMechanic &&
      !f.ice &&
      !f.ember &&
      f.tethers.length === 0 &&
      f.runes.length === 0
    ) {
      this.dragonMechanic(raid, now);
      f.nextMechanic = now + (raid.kind === 'dragon20' ? 14 : 18);
    }
  }

  private dragonAttack(raid: Raid, dragon: Enemy, now: number) {
    const target = this.pickTarget(dragon, now, 9999, this.raidPlayers);
    if (!target) return;
    dragon.ang = Math.atan2(target.y - dragon.y, target.x - dragon.x);
    const kind = dragon.dragon ?? 'frost';
    if (kind === 'frost') {
      this.addTelegraph('cone', now, 0.8, 160, dragon.id, {
        x: dragon.x,
        y: dragon.y,
        r: 210,
        ang: dragon.ang,
        arc: rad(110),
      });
    } else if (kind === 'ember') {
      this.addTelegraph('circle', now, 0.9, 150, dragon.id, {
        x: target.x,
        y: target.y,
        r: 90,
      });
    } else if (kind === 'storm') {
      this.addTelegraph('line', now, 0.8, 150, dragon.id, {
        x: dragon.x,
        y: dragon.y,
        r: 620,
        w: 70,
        ang: dragon.ang,
      });
    } else {
      this.addTelegraph('ring', now, 1, 140, dragon.id, {
        x: dragon.x,
        y: dragon.y,
        r: 270,
        r2: 100,
      });
    }
    dragon.busyUntil = now + 0.9;
    dragon.nextAttack = now + 3.4;
  }

  private dragonMechanic(raid: Raid, now: number) {
    const f = raid.fimbul;
    const dragons = this.activeDragons(raid);
    if (!f || !dragons.length) return;
    const dragon = dragons[Math.floor(Math.random() * dragons.length)];
    const kind = dragon.dragon ?? 'frost';
    if (kind === 'frost') {
      const target = this.pickTarget(dragon, now, 9999, this.raidPlayers);
      if (!target) return;
      f.ice = { target: target.id, x: target.x, y: target.y, until: now + 3 };
      this.addTelegraph('circle', now, 3, 0, dragon.id, {
        x: target.x,
        y: target.y,
        r: 100,
      });
      this.raidShout('En alliert er fanget! Gå inn i sirkelen!', now);
      return;
    }
    if (kind === 'ember') {
      const angle = Math.random() * Math.PI * 2;
      const radius = 260;
      f.ember = {
        x: ARENA.x + Math.cos(angle) * radius,
        y: ARENA.y + Math.sin(angle) * radius,
        carrier: null,
        until: now + 10,
      };
      this.raidShout(
        'Glødebærer! Plukk opp gløden og bær den til midten!',
        now,
      );
      return;
    }
    if (kind === 'storm') {
      const players = this.raidPlayers
        .filter((p) => !p.dead)
        .sort(() => Math.random() - 0.5)
        .slice(0, raid.kind === 'dragon20' ? 8 : 6);
      f.tethers = [];
      for (let i = 0; i + 1 < players.length; i += 2) {
        f.tethers.push({
          a: players[i].id,
          b: players[i + 1].id,
          until: now + 7,
        });
      }
      if (f.tethers.length) this.raidShout('Hold dere nær partneren!', now);
      return;
    }
    const count = raid.kind === 'dragon20' ? 5 : 3;
    const start = Math.random() * Math.PI * 2;
    f.runes = Array.from({ length: count }, (_, i) => ({
      x: ARENA.x + Math.cos(start + (i * Math.PI * 2) / count) * 250,
      y: ARENA.y + Math.sin(start + (i * Math.PI * 2) / count) * 250,
    }));
    f.runesUntil = now + 6;
    this.raidShout('Stå på alle runene samtidig!', now);
  }

  private startMerge(raid: Raid, now: number) {
    const f = raid.fimbul;
    if (!f) return;
    f.phase = 'merge';
    f.mergeUntil = now + 2.5;
    f.firstDeath = 0;
    f.tethers = [];
    f.ember = null;
    f.runes = [];
    f.ice = null;
    raid.adds = [];
    const boss = raid.boss;
    boss.dead = false;
    boss.hp = boss.maxHp;
    boss.x = ARENA.x;
    boss.y = ARENA.y;
    boss.invuln = true;
    boss.enraged = false;
    boss.busyUntil = now + 3;
    boss.nextAttack = now + 3.5;
    boss.nextSwing = now + 3;
    boss.lastPattern = null;
    f.covers = raid.hard
      ? []
      : COVER_POSITIONS.slice(0, raid.kind === 'dragon20' ? 6 : 4);
    f.nextBreath = now + 14;
    f.heartUntil = 0;
    f.finalStorm = false;
    this.raidShout('Dragene smelter sammen! Vinterdragen våkner!', now);
    this.schedule(now + 2.5, () => this.startSeals(raid, now + 2.5));
  }

  private startSeals(raid: Raid, now: number) {
    const f = raid.fimbul;
    if (!f || f.phase !== 'merge' || raid.boss.dead) return;
    const hp =
      (raid.kind === 'dragon20'
        ? VINTERDRAGEN.sealHp20
        : VINTERDRAGEN.sealHp6) * (raid.hard ? HARD.dragonHp : 1);
    (Object.keys(SEAL_POSITIONS) as DragonKind[]).forEach((kind) => {
      const spot = SEAL_POSITIONS[kind];
      const seal = makeEnemy('boss', spot.x, spot.y, hp, raid.boss.lvl);
      seal.id = `seal:${kind}`;
      seal.variant = 'seal';
      seal.dragon = kind;
      seal.displayName = `${DRAGONS[kind].name}s segl`;
      seal.busyUntil = now + 999;
      seal.nextAttack = now + 999;
      raid.adds.push(seal);
    });
    raid.boss.invuln = true;
    this.raidShout(
      'Bryt seglene! Hvert segl gir 10 sekunder med full skade!',
      now,
    );
  }

  private stepFimbul(raid: Raid, dt: number, now: number) {
    const f = raid.fimbul;
    const boss = raid.boss;
    if (!f || boss.dead) return;
    if (f.mergeUntil) {
      if (now < f.mergeUntil) {
        boss.invuln = true;
        return;
      }
      f.mergeUntil = 0;
    }
    const seals = raid.adds.filter(
      (add) => add.variant === 'seal' && !add.dead,
    );
    if (f.heartUntil && now >= f.heartUntil) f.heartUntil = 0;
    boss.invuln = seals.length > 0 && f.heartUntil === 0;
    if (!seals.length) {
      boss.invuln = false;
      if (!f.finalStorm && boss.hp / boss.maxHp <= 0.15) {
        f.finalStorm = true;
        boss.enraged = true;
        if (!raid.hard) f.covers = COVER_POSITIONS.slice(0, 2);
        this.raidShout('Vinterstormen raser! Overlev og avslutt!', now);
      }
    }

    if (!f.breathUntil && now >= f.nextBreath && raid.hard) {
      f.nextBreath = now + 24;
      this.hmCover(raid, 'Vinterånde!', now);
    } else if (!f.breathUntil && now >= f.nextBreath) {
      f.breathUntil = now + 3;
      f.nextBreath = now + 24;
      this.raidShout('Vinterånde! Gjem dere bak røttene!', now);
    }
    if (f.breathUntil && now >= f.breathUntil) {
      f.breathUntil = 0;
      const exposed = this.alivePlayers()
        .filter(
          (player) =>
            !f.covers.some(
              (cover) => dist(player.x, player.y, cover.x, cover.y) < 115,
            ),
        )
        .map((player) => player.id);
      if (exposed.length)
        this.hmEffect(raid, exposed, { k: 'hp', frac: 0.7 }, now);
      if (f.covers.length) f.covers.pop();
      this.raidShout('Vinterånde!', now);
    }

    if (now < boss.staggeredUntil || now < boss.busyUntil) return;
    const target = this.pickTarget(boss, now, 9999, this.raidPlayers);
    if (!target) return;
    const d = dist(boss.x, boss.y, target.x, target.y);
    if (d > 170) this.stepToward(boss, target.x, target.y, 75, dt);
    if (now >= boss.nextAttack) {
      this.fimbulAttack(raid, boss, now);
    } else if (now >= boss.nextSwing && d < 220) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      this.addTelegraph('cone', now, 0.5, 120, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 180,
        ang: boss.ang,
        arc: rad(100),
      });
      boss.busyUntil = now + 0.6;
      boss.nextSwing = now + (boss.enraged ? 0.9 : 1.35);
    }
  }

  private fimbulAttack(raid: Raid, boss: Boss, now: number) {
    const patterns = ['frost', 'ember', 'storm', 'aurora'].filter(
      (pattern) => pattern !== boss.lastPattern,
    );
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    boss.lastPattern = pattern;
    const pace = boss.enraged ? 0.8 : 1;
    if (pattern === 'frost') {
      boss.ang = Math.atan2(
        this.raidPlayers[0]?.y - boss.y || 1,
        this.raidPlayers[0]?.x - boss.x || 1,
      );
      this.addTelegraph('cone', now, 0.9 * pace, 180, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 240,
        ang: boss.ang,
        arc: rad(120),
      });
    } else if (pattern === 'ember') {
      this.raidPlayers
        .filter((player) => !player.dead)
        .slice(0, raid.kind === 'dragon20' ? 6 : 3)
        .forEach((player, i) =>
          this.addTelegraph(
            'circle',
            now,
            1.1 * pace,
            160,
            boss.id,
            { x: player.x, y: player.y, r: 82 },
            i * 0.12,
          ),
        );
    } else if (pattern === 'storm') {
      const base = Math.random() * Math.PI;
      [0, 1, 2, 3].forEach((i) =>
        this.addTelegraph('line', now, 1 * pace, 150, boss.id, {
          x: boss.x,
          y: boss.y,
          r: 650,
          w: 70,
          ang: base + (i * Math.PI) / 4,
        }),
      );
    } else {
      this.addTelegraph(
        'ring',
        now,
        1.2 * pace,
        160,
        boss.id,
        { x: boss.x, y: boss.y, r: 320, r2: 130 },
        0,
        { unavoidable: true },
      );
      [0, 1, 2, 3].forEach((i) =>
        this.addTelegraph(
          'circle',
          now,
          0.8 * pace,
          120,
          boss.id,
          {
            x: boss.x + Math.cos((i * Math.PI) / 2) * 260,
            y: boss.y + Math.sin((i * Math.PI) / 2) * 260,
            r: 70,
          },
          0.5 * pace,
        ),
      );
    }
    boss.busyUntil = now + 2.4 * pace;
    boss.nextAttack = now + 3.4 * pace;
  }

  private stepTroll(raid: Raid, dt: number, now: number) {
    const troll = raid.troll;
    const boss = raid.boss;
    if (!troll || boss.dead) return;
    this.stepTrollRocks(raid, dt, now);
    if (troll.burrow) {
      const burrow = troll.burrow;
      if (now < burrow.lockAt) {
        const target = this.raidPlayers.find(
          (player) => player.id === burrow.target && !player.dead,
        );
        if (target) {
          const d = dist(burrow.x, burrow.y, target.x, target.y);
          const step = Math.min(d, 230 * dt);
          if (d > 0) {
            burrow.x += ((target.x - burrow.x) / d) * step;
            burrow.y += ((target.y - burrow.y) / d) * step;
          }
        }
      } else if (!burrow.locked) {
        burrow.locked = true;
        this.addTelegraph('circle', now, burrow.until - now, 320, boss.id, {
          x: burrow.x,
          y: burrow.y,
          r: 150,
        });
      }
      boss.x = burrow.x;
      boss.y = burrow.y;
      boss.tx = burrow.x;
      boss.ty = burrow.y;
      if (now >= burrow.until) {
        troll.burrow = null;
        boss.invuln = false;
        boss.busyUntil = now + 1.2;
        boss.nextSwing = now + 1.5;
      }
      return;
    }

    if (troll.conduit) {
      if (now >= troll.conduit.until) {
        const alive = this.raidPlayers.filter((player) => !player.dead);
        const needed = Math.ceil(alive.length * 0.7);
        const onLine = alive.filter(
          (player) =>
            segmentDist(
              player.x,
              player.y,
              troll.conduit!.x1,
              troll.conduit!.y1,
              troll.conduit!.x2,
              troll.conduit!.y2,
            ) < 80,
        ).length;
        if (onLine >= needed) {
          boss.staggeredUntil = now + 6;
          boss.busyUntil = now + 6;
          boss.nextAttack = now + 6.5;
          this.raidShout('Energien ledes! Trollkongen er lammet!', now);
        } else {
          this.raidBlast(180 * TROLL.dmgScale * this.greedMult(raid), now);
          this.raidShout('Energien traff gruppen!', now);
        }
        troll.conduit = null;
        troll.nextConduit = now + 32;
      }
      return;
    }
    if (now >= troll.nextConduit) {
      const angle = Math.random() * Math.PI;
      troll.conduit = {
        x1: ARENA.x + Math.cos(angle) * 430,
        y1: ARENA.y + Math.sin(angle) * 430,
        x2: ARENA.x - Math.cos(angle) * 430,
        y2: ARENA.y - Math.sin(angle) * 430,
        until: now + 5,
      };
      boss.busyUntil = now + 5.2;
      this.raidShout('Energisteinen faller! Still dere på linjen!', now);
      return;
    }

    if (troll.steal) {
      if (now >= troll.steal.until) {
        const victim = this.raidPlayers.find(
          (player) => player.id === troll.steal!.target,
        );
        troll.greed += 1;
        if (victim && !victim.dead) {
          troll.stolenUntil = now + 12;
          if (victim.id === this.uid) this.weakUntil = now + 12;
          else
            this.send(raid.id, {
              t: 'steal',
              to: victim.id,
              duration: 12,
            });
          this.raidShout(
            `Trollkongen stjal styrke! Grådighet ×${troll.greed}`,
            now,
          );
        }
        troll.steal = null;
        boss.busyUntil = now + 0.5;
      }
      return;
    }
    if (troll.stolenUntil && now >= troll.stolenUntil) troll.stolenUntil = 0;

    const frac = boss.hp / boss.maxHp;
    if (!boss.enraged && frac <= 0.2) {
      boss.enraged = true;
      this.raidShout('Trollkongen er rasende!', now);
    }
    if (now < boss.staggeredUntil || now < boss.busyUntil) return;
    const target = this.pickTarget(boss, now, 9999, this.raidPlayers);
    if (!target) return;
    const d = dist(boss.x, boss.y, target.x, target.y);
    if (now >= troll.nextBurrow) {
      troll.nextBurrow =
        now +
        TROLL.burrowEvery * this.greedHaste(raid) * (raid.hard ? 0.78 : 1);
      const top = Object.entries(raid.damage).sort((a, b) => b[1] - a[1])[0];
      const victim =
        this.raidPlayers.find((p) => p.id === Number(top?.[0]) && !p.dead) ??
        target;
      boss.invuln = true;
      troll.burrow = {
        target: victim.id,
        x: boss.x,
        y: boss.y,
        lockAt: now + 5,
        until: now + 6.2,
        locked: false,
      };
      this.raidShout('Trollkongen graver seg ned!', now);
      return;
    }
    if (now >= troll.nextRocks) {
      if (dist(boss.x, boss.y, ARENA.x, ARENA.y) > 20) {
        this.stepToward(boss, ARENA.x, ARENA.y, TROLL.speed * 2, dt);
        return;
      }
      troll.nextRocks =
        now + TROLL.rockEvery * this.greedHaste(raid) * (raid.hard ? 0.8 : 1);
      troll.rocks = this.raidPlayers
        .filter((player) => !player.dead)
        .map((player) => ({
          target: player.id,
          x: player.x,
          y: player.y,
          ang: Math.random() * Math.PI * 2,
          lockAt: now + 3,
          landAt: now + 4,
          hit: [],
        }));
      boss.busyUntil = now + 6;
      this.raidShout('Steinras! Ikke rull over hverandre!', now);
      return;
    }
    if (d > 170) this.stepToward(boss, target.x, target.y, TROLL.speed, dt);

    if (now >= troll.nextSteal) {
      troll.nextSteal = now + 32;
      const top = Object.entries(raid.damage).sort((a, b) => b[1] - a[1])[0];
      const victim =
        this.raidPlayers.find((p) => p.id === Number(top?.[0]) && !p.dead) ??
        target;
      troll.steal = {
        target: victim.id,
        x: victim.x,
        y: victim.y,
        until: now + 2.2,
      };
      boss.busyUntil = now + 2.4;
      const victimName =
        victim.id === this.uid
          ? this.name
          : (this.remotes.get(victim.id)?.name ?? 'en spiller');
      this.raidShout(`Trollkongen stjeler styrke fra ${victimName}!`, now);
      return;
    }

    if (now >= boss.nextAttack) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      const patterns = ['slam', 'boulders', 'cavein', 'summon', 'share'].filter(
        (pattern) => pattern !== boss.lastPattern,
      );
      const pattern = patterns[Math.floor(Math.random() * patterns.length)];
      boss.lastPattern = pattern;
      const pace = (boss.enraged ? 0.82 : 1) * this.greedHaste(raid);
      if (pattern === 'slam') {
        const variant = Math.floor(Math.random() * 4);
        if (variant === 0) {
          this.addTelegraph('ring', now, 2.3 * pace, 240, boss.id, {
            x: boss.x,
            y: boss.y,
            r: 540,
            r2: 180,
          });
          this.raidShout(
            'Fjellknus! Stå nær midten eller utenfor ringen!',
            now,
          );
        } else if (variant === 1) {
          this.addTelegraph('circle', now, 2.3 * pace, 240, boss.id, {
            x: boss.x,
            y: boss.y,
            r: 300,
          });
          this.raidShout('Fjellknus!', now);
        } else {
          const offset = variant === 2 ? 0 : 1;
          [0, 1, 2, 3].forEach((i) =>
            this.addTelegraph('cone', now, 2.3 * pace, 240, boss.id, {
              x: boss.x,
              y: boss.y,
              r: 720,
              ang: boss.ang + ((i * 2 + offset) * Math.PI) / 4,
              arc: Math.PI / 4,
            }),
          );
          this.raidShout('Fjellknus!', now);
        }
        boss.busyUntil = now + 2.8 * pace;
      } else if (pattern === 'boulders') {
        const spots = [
          ...this.raidPlayers
            .filter((player) => !player.dead)
            .slice(0, 3)
            .map((player) => ({ x: player.x, y: player.y })),
          ...Array.from({ length: 4 }, () => {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random()) * 390;
            return {
              x: ARENA.x + Math.cos(angle) * radius,
              y: ARENA.y + Math.sin(angle) * radius,
            };
          }),
        ];
        spots.forEach((spot, i) =>
          this.addTelegraph(
            'circle',
            now,
            2.5 * pace,
            200,
            boss.id,
            { x: spot.x, y: spot.y, r: 105 },
            i * 0.22,
          ),
        );
        spots.slice(0, 3).forEach((spot) => {
          raid.terrain.push({
            x: spot.x,
            y: spot.y,
            r: 62,
            until: now + 24,
            kind: 'rubble',
          });
        });
        this.raidShout('Steinregn! Flytt dere fra de store sirklene!', now);
        boss.busyUntil = now + 3 * pace;
      } else if (pattern === 'cavein') {
        const base = Math.random() * Math.PI;
        [0, 1].forEach((i) =>
          this.addTelegraph('line', now, 2.2 * pace, 220, boss.id, {
            x: boss.x,
            y: boss.y,
            r: 720,
            w: 150,
            ang: base + (i * Math.PI) / 2,
          }),
        );
        this.raidShout('Grotetrygg! Ut av de brede linjene!', now);
        boss.busyUntil = now + 2.8 * pace;
      } else if (pattern === 'share') {
        this.startShare(
          raid,
          now,
          700 * TROLL.dmgScale * this.greedMult(raid),
          'Fjellbyrde!',
        );
        boss.busyUntil = now + 1;
      } else {
        this.schedule(now + 1.6 * pace, () => {
          [-1, 0, 1].forEach((side) => {
            const add = makeEnemy(
              'trollunge',
              ARENA.x + side * 250,
              ARENA.y + 200,
              mobStats('trollunge', 40).hp,
              40,
            );
            add.displayName = 'Trollunge';
            add.scale = 0.8;
            raid.adds.push(add);
          });
        });
        this.raidShout('Trollunger! Drep dem!', now);
        boss.busyUntil = now + 2.2 * pace;
      }
      boss.nextAttack = now + 7.2 * pace;
    } else if (now >= boss.nextSwing && d < 230) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      this.addTelegraph('cone', now, 1.3, 250, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 230,
        ang: boss.ang,
        arc: rad(130),
      });
      boss.busyUntil = now + 1.5;
      boss.nextSwing = now + (boss.enraged ? 2.2 : 3) * this.greedHaste(raid);
    }
  }

  private startShare(raid: Raid, now: number, dmg: number, text: string) {
    const alive = this.raidPlayers.filter((player) => !player.dead);
    const target = alive[Math.floor(Math.random() * alive.length)];
    if (!target) return;
    raid.share = { target: target.id, until: now + 5, dmg };
    this.raidShout(text, now);
  }

  private stepShare(raid: Raid, now: number) {
    const share = raid.share;
    if (!share || now < share.until) return;
    raid.share = null;
    const target = this.raidPlayers.find((p) => p.id === share.target);
    if (!target) return;
    const inside = this.raidPlayers.filter(
      (p) => !p.dead && dist(p.x, p.y, target.x, target.y) < SHARE_R,
    );
    inside.forEach((p) =>
      this.hurtPlayer(raid, p.id, share.dmg / inside.length, now),
    );
  }

  private tankBuster(raid: Raid, boss: Enemy, dmg: number, now: number) {
    const target = this.pickTarget(boss, now, 9999, this.raidPlayers);
    if (!target) return;
    this.addTelegraph(
      'circle',
      now,
      1.8,
      dmg,
      boss.id,
      { x: target.x, y: target.y, r: 90 },
      0,
      { follow: target.id, followEnd: true },
    );
  }

  private frostbite(raid: Raid, count: number, now: number) {
    this.raidPlayers
      .filter((player) => !player.dead)
      .sort(() => Math.random() - 0.5)
      .slice(0, count)
      .forEach((player) => this.applyFrost(raid, player.id, now));
  }

  private applyFrost(raid: Raid, id: number, now: number) {
    if (id === this.uid) this.frostUntil = now + 30;
    else this.send(raid.id, { t: 'frost', to: id });
  }

  private applyStun(raid: Raid, id: number, duration: number, now: number) {
    if (id === this.uid) this.stunUntil = now + duration;
    else this.send(raid.id, { t: 'pstun', to: id, duration });
  }

  private isFrosted(id: number, now: number) {
    return id === this.uid
      ? now < this.frostUntil
      : Boolean(this.remotes.get(id)?.frost);
  }

  private isStunned(id: number, now: number) {
    return id === this.uid
      ? now < this.stunUntil
      : Boolean(this.remotes.get(id)?.stun);
  }

  private cleanse() {
    this.frostUntil = 0;
    this.stunUntil = 0;
    this.heat = 0;
  }

  private heatBurst(now: number) {
    if (this.dead || !this.heat) return;
    this.hurtMe(
      this.maxHp * 0.06 * this.heat,
      this.x,
      this.y,
      now,
      true,
      undefined,
      undefined,
      true,
    );
    this.heat = 0;
  }

  private greedMult(raid: Raid) {
    return 1 + (raid.troll?.greed ?? 0) * TROLL.greedDmg;
  }

  private greedHaste(raid: Raid) {
    return 1 / (1 + (raid.troll?.greed ?? 0) * TROLL.greedSpeed);
  }

  private hjortMult(raid: Raid) {
    return 1 + (raid.hjort?.stacks ?? 0) * HJORT.stackDmg;
  }

  private hjortHaste(raid: Raid) {
    return 1 / (1 + (raid.hjort?.stacks ?? 0) * HJORT.stackSpeed);
  }

  private stepHjort(raid: Raid, dt: number, now: number) {
    const hjort = raid.hjort;
    const boss = raid.boss;
    if (!hjort || boss.dead) return;
    const haste = this.hjortHaste(raid);
    if (hjort.channelUntil) {
      if (now < hjort.channelUntil) return;
      hjort.channelUntil = 0;
      this.resolveAurora(raid, now);
      hjort.nextCycle =
        now + HJORT.cycle * rand(0.75, 1.25) * this.hjortHaste(raid);
      boss.busyUntil = now + 0.8;
      boss.nextAttack = Math.max(boss.nextAttack, now + 3 * haste);
      return;
    }
    if (now >= hjort.nextCycle) {
      if (dist(boss.x, boss.y, ARENA.x, ARENA.y) > 20) {
        this.stepToward(boss, ARENA.x, ARENA.y, HJORT.speed * 3, dt);
        return;
      }
      hjort.channelUntil = now + HJORT.channel * haste;
      boss.busyUntil = hjort.channelUntil;
      this.raidShout('Nordlys!', now);
      return;
    }
    if (now < boss.staggeredUntil || now < boss.busyUntil) return;
    const target = this.pickTarget(boss, now, 9999, this.raidPlayers);
    if (!target) return;
    const d = dist(boss.x, boss.y, target.x, target.y);
    if (now >= boss.nextAttack && hjort.nextCycle - now > 5 * haste) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      const patterns = ['sweep', 'waves', 'spiral', 'summon'].filter(
        (pattern) => pattern !== boss.lastPattern,
      );
      const pattern = patterns[Math.floor(Math.random() * patterns.length)];
      boss.lastPattern = pattern;
      if (pattern === 'sweep') {
        [0, 1].forEach((i) =>
          this.addTelegraph(
            'arc',
            now,
            (2 + i * 0.6) * haste,
            240,
            boss.id,
            {
              x: boss.x,
              y: boss.y,
              r: 380,
              r2: 60,
              ang: boss.ang + i * Math.PI,
              arc: rad(200),
            },
            0,
            { unavoidable: true },
          ),
        );
        this.raidShout('Gevirsveip!', now);
        boss.busyUntil = now + 2.8 * haste;
      } else if (pattern === 'waves') {
        const base = Math.random() * Math.PI * 2;
        [0, 1].forEach((set) =>
          [0, 1, 2, 3].forEach((i) =>
            this.addTelegraph(
              'wave',
              now,
              (set ? 1.4 : 1.8) * haste,
              200,
              boss.id,
              {
                x: boss.x,
                y: boss.y,
                r: 600,
                r2: 70,
                w: 80,
                ang: base + (i * Math.PI) / 2 + (set * Math.PI) / 4,
              },
              set * 1.8 * haste,
              { unavoidable: true },
            ),
          ),
        );
        this.raidShout('Lysbølger!', now);
        boss.busyUntil = now + 3.4 * haste;
      } else if (pattern === 'summon') {
        this.schedule(now + 1.2 * haste, () => {
          Array.from({ length: HJORT.vetter }, (_, i) => {
            const a = (i / HJORT.vetter) * Math.PI * 2;
            const add = makeEnemy(
              'lysvette',
              ARENA.x + Math.cos(a) * 420,
              ARENA.y + Math.sin(a) * 420,
              mobStats('lysvette', HJORT.vetteLevel).hp,
              HJORT.vetteLevel,
            );
            add.displayName = 'Lysvette';
            add.nextLunge = now + 3 + Math.random() * 3;
            raid.adds.push(add);
          });
        });
        this.raidShout('Lysvetter!', now);
        boss.busyUntil = now + 2 * haste;
      } else {
        const base = boss.ang;
        const turn = Math.random() < 0.5 ? 1 : -1;
        Array.from({ length: 6 }, (_, i) =>
          this.addTelegraph(
            'arc',
            now,
            1.5 * haste,
            200,
            boss.id,
            {
              x: boss.x,
              y: boss.y,
              r: 120 + i * 85,
              r2: 40 + i * 85,
              ang: base + turn * i * 0.9,
              arc: rad(150),
            },
            i * 0.35 * haste,
          ),
        );
        this.raidShout('Virvel!', now);
        boss.busyUntil = now + 2.2 * haste;
      }
      boss.nextAttack = now + 8 * haste;
    } else if (now >= boss.nextSwing && d < 200) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      this.addTelegraph(
        'arc',
        now,
        1 * haste,
        200,
        boss.id,
        { x: boss.x, y: boss.y, r: 210, r2: 30, ang: boss.ang, arc: rad(150) },
        0,
        { bleed: true },
      );
      boss.busyUntil = now + 1.1 * haste;
      boss.nextSwing = now + HJORT.swing * haste;
    } else if (d > 150) {
      this.stepToward(boss, target.x, target.y, HJORT.speed, dt);
    }
  }

  /** Everyone takes the colour of the ring they stand in; a colour twice is deadly */
  private resolveAurora(raid: Raid, now: number) {
    const hjort = raid.hjort!;
    const covered = new Set<number>();
    const lockout =
      (HJORT.cycle * 1.25 + HJORT.channel) * this.hjortHaste(raid) + 0.5;
    this.raidPlayers.forEach((p) => {
      if (p.dead) {
        delete hjort.colors[p.id];
        return;
      }
      if ((hjort.lockout[p.id] ?? 0) > now) return;
      const d = dist(p.x, p.y, raid.boss.x, raid.boss.y);
      const color = HJORT.rings.findIndex((r) => d <= r);
      if (color < 0) return;
      covered.add(color);
      const held = hjort.colors[p.id] ?? [];
      if (held.includes(color)) {
        delete hjort.colors[p.id];
        hjort.lockout[p.id] = now + lockout;
        if (p.id === this.uid) this.auroraDeath(now);
        else this.send(raid.id, { t: 'hurt', to: p.id, v: 0, lethal: true });
      } else {
        hjort.colors[p.id] = [...held, color].slice(-2);
      }
    });
    hjort.stacks += HJORT.rings.length - covered.size;
  }

  private auroraDeath(now: number) {
    this.hurtMe(
      this.maxHp * 10,
      this.raid?.boss.x ?? this.x,
      this.raid?.boss.y ?? this.y,
      now,
      true,
      undefined,
      undefined,
      true,
      true,
    );
  }

  /** Your own hard mode drains: the wall, and bleeds that last as long as their cause */
  private stepHmSelf(now: number) {
    const raid = this.raid;
    const hm = raid?.hm;
    if (!raid || !hm || raid.state !== 'fight' || this.dead) return;
    if (now < this.nextHmTick) return;
    this.nextHmTick = now + 0.5;
    if (
      hm.room !== 'path' &&
      dist(this.x, this.y, ARENA.x, ARENA.y) > raid.arenaR
    ) {
      this.popup = { text: 'UTENFOR VEGGEN!', kind: 'block', until: now + 0.6 };
      this.hurtMe(
        this.maxHp * HARD.wall * 0.5,
        this.x,
        this.y,
        now,
        true,
        undefined,
        undefined,
        true,
        true,
      );
    }
    let drain = 0;
    if (raid.hjort && hm.room === 'main') drain += raid.hjort.stacks * 0.005;
    const snylter = hm.debuffs[this.uid]?.find((d) => d.k === 'snylter');
    if ((snylter?.s ?? 0) >= 3) drain += 0.1;
    if (drain > 0)
      this.hurtMe(
        this.maxHp * drain * 0.5,
        this.x,
        this.y,
        now,
        true,
        undefined,
        undefined,
        true,
        Boolean(snylter),
      );
  }

  /** Bleeding wounds cut your own healing by 15 % per stack, so lifesteal can't outheal it */
  get wounds() {
    return this.clock < this.bleedUntil
      ? Math.max(0.2, 1 - 0.15 * this.bleedStacks)
      : 1;
  }

  /** Bleeding ticks a share of max health per stack every second */
  private addBleed(
    stacks: number,
    tick: number,
    time: number,
    now: number,
    max = 99,
  ) {
    if (this.dead) return;
    if (now >= this.bleedUntil) this.bleedStacks = 0;
    this.bleedStacks = Math.min(max, this.bleedStacks + stacks);
    this.bleedTick =
      this.bleedStacks > stacks ? Math.max(this.bleedTick, tick) : tick;
    this.bleedUntil = Math.max(this.bleedUntil, now + time);
    this.nextBleed = Math.max(this.nextBleed, now + 1);
  }

  private stepBleed(now: number) {
    if (now >= this.bleedUntil || this.dead) {
      this.bleedStacks = 0;
      return;
    }
    if (now < this.nextBleed) return;
    this.nextBleed = now + 1;
    this.hurtMe(
      this.maxHp * this.bleedTick * this.bleedStacks,
      this.x,
      this.y,
      now,
      true,
      undefined,
      undefined,
      true,
    );
  }

  private stepTrollRocks(raid: Raid, dt: number, now: number) {
    const troll = raid.troll!;
    const alive = this.raidPlayers.filter((player) => !player.dead);
    troll.rocks = troll.rocks.filter((rock) => {
      if (now < rock.lockAt) {
        const target = alive.find((player) => player.id === rock.target);
        if (target) {
          rock.x = target.x;
          rock.y = target.y;
        }
        return true;
      }
      if (now < rock.landAt) return true;
      const { x, y } = trollRockPos(rock, now);
      if (
        raid.terrain.some(
          (zone) =>
            zone.kind === 'rubble' &&
            dist(zone.x, zone.y, x, y) < zone.r + TROLL.rockR * 0.5,
        )
      )
        return false;
      alive.forEach((player) => {
        if (
          !rock.hit.includes(player.id) &&
          dist(player.x, player.y, x, y) < TROLL.rockR
        ) {
          rock.hit.push(player.id);
          this.hurtPlayer(raid, player.id, 99999, now);
        }
      });
      raid.adds.forEach((add) => {
        if (
          add.variant === 'goblin' &&
          !add.dead &&
          dist(add.x, add.y, x, y) < TROLL.rockR + 20
        ) {
          add.dead = true;
          add.hp = 0;
        }
      });
      return dist(x, y, ARENA.x, ARENA.y) < ARENA.r + 80;
    });

    raid.adds.forEach((goblin) => {
      if (goblin.variant !== 'goblin' || goblin.dead) return;
      if (now >= goblin.stunnedUntil) {
        this.stepToward(goblin, ARENA.x, ARENA.y, TROLL.goblinSpeed, dt);
      }
      if (dist(goblin.x, goblin.y, ARENA.x, ARENA.y) < 40) {
        goblin.dead = true;
        this.raidBlast(360 * TROLL.dmgScale * this.greedMult(raid), now);
        this.raidShout('En bombegoblin eksploderte!', now);
      }
    });
    if (now >= troll.nextGoblins) {
      troll.nextGoblins = now + TROLL.goblinEvery;
      const angle = Math.random() * Math.PI * 2;
      const goblin = makeEnemy(
        'trollunge',
        ARENA.x + Math.cos(angle) * (ARENA.r - 60),
        ARENA.y + Math.sin(angle) * (ARENA.r - 60),
        TROLL.goblinHp,
        TROLL.level,
      );
      goblin.id = `goblin:${newId()}`;
      goblin.variant = 'goblin';
      goblin.displayName = 'Bombegoblin';
      goblin.busyUntil = now + 999;
      goblin.nextAttack = now + 999;
      raid.adds.push(goblin);
      this.raidShout(
        'En bombegoblin går mot midten! Rull en stein over den!',
        now,
      );
    }
  }

  private stunGoblin(enemy: Enemy, now: number) {
    if (now < enemy.stunnedUntil + TROLL.goblinStunCd) return;
    enemy.stunnedUntil = now + TROLL.goblinStun;
    if (this.raid && this.raid.host !== this.uid) {
      this.send(this.raid.id, { t: 'stun', id: enemy.id });
    }
  }

  private nextBakeriStage(raid: Raid, now: number) {
    const state = raid.bakeri!;
    const boss = raid.boss;
    state.stage += 1;
    Object.assign(state, {
      shield: 0,
      shieldUntil: 0,
      vulnUntil: 0,
      flourMark: null,
      storm: 0,
      offer: null,
      nextOffer: now + ROOM_PAUSE + 10,
      nextPulse: now + ROOM_PAUSE + 8,
      pulses: 0,
      nextHeat: now + ROOM_PAUSE + 30,
      nextPuddles: now + ROOM_PAUSE + 12,
      puddles: [],
      nextSlices: now + ROOM_PAUSE + 20,
      slices: null,
    });
    const hm = raid.hm;
    if (hm) {
      const ft = this.ft(now);
      boss.maxHp = BAKERI.hardHp[state.stage];
      Object.assign(hm, {
        room: 'main',
        pauseUntil: ft + ROOM_PAUSE,
        next: { main: ft + ROOM_PAUSE },
        floor: 0,
        floorsDone: [],
        bonds: [],
        zones: [],
        grid: null,
      });
    }
    raid.terrain = [];
    raid.toxicZones = [];
    this.hmEffect(raid, 'all', { k: 'room', room: 'main' }, now);
    Object.assign(boss, {
      dead: false,
      hp: boss.maxHp,
      invuln: true,
      busyUntil: now + ROOM_PAUSE,
      nextAttack: now + ROOM_PAUSE + 2,
      nextSwing: now + ROOM_PAUSE + 1,
      lastPattern: null,
      threat: new Map(),
      x: ARENA.x,
      y: state.stage === 2 ? ARENA.y : ARENA.y - 150,
      displayName: BAKERI.bosses[state.stage],
    });
    raid.adds = [];
    raid.share = null;
    this.tele = [];
    this.schedule(now + ROOM_PAUSE, () => {
      boss.invuln = false;
    });
    this.raidShout(`${boss.displayName} våkner!`, now);
  }

  private stepBakeri(raid: Raid, dt: number, now: number) {
    const state = raid.bakeri;
    const boss = raid.boss;
    if (!state || boss.dead) return;
    const scale = BAKERI.dmgScale;
    const alive = this.raidPlayers.filter((player) => !player.dead);
    const pick = () => alive[Math.floor(Math.random() * alive.length)];

    if (state.stage === 0) {
      if (now >= state.nextAdds) {
        state.nextAdds = now + 20;
        const clsOf = (id: number) =>
          id === this.uid ? this.c.cls : this.remotes.get(id)?.cls;
        const victim =
          alive.find((player) => clsOf(player.id) === 'healer') ??
          alive.find((player) => clsOf(player.id) !== 'tank');
        [-1, 0, 1].forEach((side) => {
          const add = makeEnemy(
            'pepperkake',
            boss.x + side * 90,
            boss.y + 60,
            mobStats('pepperkake', BAKERI.level).hp,
            BAKERI.level,
          );
          add.displayName = 'Deigklump';
          if (victim) add.threat.set(victim.id, 500);
          raid.adds.push(add);
        });
        this.raidShout('Deigklumper!', now);
      }
      if (now >= state.nextFlour && !state.flourMark && !state.storm) {
        state.nextFlour = now + 30;
        const target = pick();
        if (target) {
          state.flourMark = { target: target.id, until: now + 4 };
          this.raidShout('Melpøl!', now);
        }
      }
      if (state.flourMark && now >= state.flourMark.until) {
        const target = alive.find((p) => p.id === state.flourMark!.target);
        if (target) {
          raid.terrain.push({
            x: target.x,
            y: target.y,
            r: 90,
            until: now + 40,
            kind: 'flour',
          });
        }
        state.flourMark = null;
        state.storm = now + 10;
      }
      if (state.storm && now >= state.storm) {
        state.storm = 0;
        const targets = [...alive].sort(() => Math.random() - 0.5).slice(0, 2);
        targets.forEach((target) =>
          this.addTelegraph(
            'circle',
            now,
            3,
            0,
            boss.id,
            { x: target.x, y: target.y, r: 70 },
            0,
            { follow: target.id, followEnd: true },
          ),
        );
        this.schedule(now + 3, () => {
          targets.forEach((target) => {
            const player = this.raidPlayers.find((p) => p.id === target.id);
            if (!player || player.dead) return;
            const safe = raid.terrain.some(
              (zone) =>
                zone.kind === 'flour' &&
                dist(player.x, player.y, zone.x, zone.y) < zone.r,
            );
            if (!safe) this.hurtPlayer(raid, player.id, 800 * scale, now + 3);
          });
        });
        this.raidShout('Melstorm!', now);
      }
    }

    if (state.stage === 1) {
      if (now >= state.nextPulse) {
        state.nextPulse = now + 10;
        state.pulses += 1;
        this.raidBlast(35 * scale * (1 + state.pulses * 0.15), now);
      }
      if (state.offer) {
        if (now < state.offer.until) return;
        const offer = state.offer;
        state.offer = null;
        const inZone = (p: Member) => dist(p.x, p.y, boss.x, boss.y) < OFFER_R;
        const marked = alive.find((p) => p.id === offer.target);
        if (!marked || !inZone(marked)) {
          this.raidBlast(250 * scale, now);
        } else {
          alive.forEach((p) => {
            if (!inZone(p)) return;
            if (p.id !== offer.target) {
              this.hurtPlayer(raid, p.id, 500 * scale, now);
            } else if (this.isFrosted(p.id, now)) {
              this.hurtPlayer(raid, p.id, 99999, now);
            } else {
              this.hurtPlayer(raid, p.id, 150 * scale, now);
              this.applyFrost(raid, p.id, now);
            }
          });
        }
        boss.busyUntil = now + 1;
        return;
      }
      if (now >= state.nextOffer && now >= boss.busyUntil) {
        state.nextOffer = now + 25;
        const target = pick();
        if (target) {
          state.offer = {
            target: target.id,
            until: now + 5,
          };
          boss.busyUntil = now + 5;
          this.raidShout('Offer!', now);
          return;
        }
      }
    }

    if (state.stage === 2) {
      boss.x = ARENA.x;
      boss.y = ARENA.y;
      boss.tx = ARENA.x;
      boss.ty = ARENA.y;
      if (now >= state.nextHeat) {
        state.nextHeat = now + 30;
        this.send(raid.id, { t: 'heatburst' });
        this.heatBurst(now);
        this.raidShout('Varmeutslipp!', now);
      }
      if (now >= state.nextPuddles) {
        state.nextPuddles = now + 20;
        state.puddles = Array.from({ length: 3 }, () => {
          const a = Math.random() * Math.PI * 2;
          const r = 140 + Math.random() * 260;
          return {
            x: ARENA.x + Math.cos(a) * r,
            y: ARENA.y + Math.sin(a) * r,
            start: now + 1,
            hit: [],
          };
        });
        this.raidShout('Smeltet sukker!', now);
      }
      state.puddles = state.puddles.filter((puddle) => {
        if (now < puddle.start) return true;
        const r = puddleRadius(puddle.start, now);
        alive.forEach((p) => {
          if (
            puddle.hit.includes(p.id) ||
            Math.abs(dist(p.x, p.y, puddle.x, puddle.y) - r) > 22
          )
            return;
          puddle.hit.push(p.id);
          this.hurtPlayer(raid, p.id, 300 * scale, now, puddle);
        });
        return now < puddle.start + PUDDLE_TIME;
      });
      if (state.slices) {
        const slices = state.slices;
        if (state.shield <= 0) {
          state.slices = null;
          state.shieldUntil = 0;
          state.vulnUntil = now + 6;
          boss.staggeredUntil = now + 5;
          this.raidShout('Ovnsdøra er knust!', now);
        } else if (now >= slices.nextPulse) {
          alive.forEach((p) => {
            const color = slices.colors[p.id];
            if (color === undefined) return;
            const ang = Math.atan2(p.y - boss.y, p.x - boss.x) - slices.base;
            const wrapped =
              ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            if (Math.floor(wrapped / ((Math.PI * 2) / 3)) !== color) {
              this.hurtPlayer(raid, p.id, 560 * scale, now);
            }
          });
          slices.pulse += 1;
          slices.base += Math.PI / 3;
          slices.nextPulse = now + 3;
          if (slices.pulse >= 4) {
            state.slices = null;
            state.shield = 0;
            state.shieldUntil = 0;
            this.raidShout('Ovnen blåser ut!', now);
            this.raidBlast(99999, now);
          }
        }
      } else if (now >= state.nextSlices) {
        state.nextSlices = now + 45;
        const colors: Record<number, number> = {};
        [...alive]
          .sort(() => Math.random() - 0.5)
          .forEach((p, i) => {
            colors[p.id] = i % 3;
          });
        state.slices = {
          colors,
          base: Math.random() * Math.PI * 2,
          pulse: 0,
          nextPulse: now + 4,
        };
        state.shield = BAKERI.shieldHp;
        state.shieldUntil = now + 13;
        this.raidShout('Ovnsdøra!', now);
      }
    }

    if (now < boss.staggeredUntil || now < boss.busyUntil) return;
    const target = this.pickTarget(boss, now, 9999, this.raidPlayers);
    if (!target) return;
    const d = dist(boss.x, boss.y, target.x, target.y);
    if (state.stage !== 2 && d > 150) {
      this.stepToward(boss, target.x, target.y, BAKERI.speed, dt);
    }
    if (state.stage === 0 && now >= state.nextBuster) {
      state.nextBuster = now + 12;
      this.tankBuster(raid, boss, 520, now);
      this.raidShout('Kjevleslag!', now);
      boss.busyUntil = now + 2;
      return;
    }
    if (now >= boss.nextAttack) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      this.bakeriAttack(raid, boss, target, now);
    } else if (state.stage !== 2 && now >= boss.nextSwing && d < 200) {
      boss.ang = Math.atan2(target.y - boss.y, target.x - boss.x);
      this.addTelegraph('cone', now, 0.7, 110, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 180,
        ang: boss.ang,
        arc: rad(140),
      });
      boss.busyUntil = now + 0.8;
      boss.nextSwing = now + 1.8;
    }
  }

  private bakeriAttack(raid: Raid, boss: Boss, target: Member, now: number) {
    const stage = raid.bakeri?.stage ?? 0;
    const options = [
      ['inout', 'roll'],
      ['drops', 'trap', 'swirl'],
      ['flames', 'heat'],
    ][stage].filter((pattern) => pattern !== boss.lastPattern);
    const pattern = options[Math.floor(Math.random() * options.length)];
    boss.lastPattern = pattern;
    const ring = { x: boss.x, y: boss.y, r: 560, r2: 200 };
    if (pattern === 'inout') {
      const hop = Math.random() < 0.5;
      if (hop) {
        boss.x -= Math.cos(boss.ang) * 60;
        boss.y -= Math.sin(boss.ang) * 60;
        this.clampToArena(boss, 60);
      }
      const inner = { x: boss.x, y: boss.y, r: 200 };
      const outer = { ...ring, x: boss.x, y: boss.y };
      this.addTelegraph(
        hop ? 'ring' : 'circle',
        now,
        1.4,
        200,
        boss.id,
        hop ? outer : inner,
      );
      this.addTelegraph(
        hop ? 'circle' : 'ring',
        now,
        0.8,
        200,
        boss.id,
        hop ? inner : outer,
        1.4,
      );
      this.raidShout('Kjevlevirvel!', now);
    } else if (pattern === 'roll') {
      this.addTelegraph('line', now, 1.2, 200, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 600,
        w: 120,
        ang: boss.ang,
      });
      this.raidShout('Kjevlerull!', now);
    } else if (pattern === 'drops') {
      this.raidPlayers
        .filter((player) => !player.dead)
        .forEach((player) =>
          this.addTelegraph('circle', now, 1.2, 150, boss.id, {
            x: player.x,
            y: player.y,
            r: 80,
          }),
        );
      this.raidShout('Glasurdråper!', now);
    } else if (pattern === 'trap') {
      const landing = { x: target.x, y: target.y };
      this.addTelegraph('circle', now, 1.2, 120, boss.id, {
        ...landing,
        r: 120,
      });
      this.schedule(now + 1.2, () => {
        boss.x = landing.x;
        boss.y = landing.y;
        const stunned = this.raidPlayers.filter(
          (p) => !p.dead && dist(p.x, p.y, landing.x, landing.y) < 120,
        );
        stunned.forEach((p) => this.applyStun(raid, p.id, 4, now + 1.2));
        this.schedule(now + 3.7, () =>
          stunned.forEach((p) => {
            if (this.isStunned(p.id, now + 3.7)) {
              this.hurtPlayer(raid, p.id, 900 * BAKERI.dmgScale, now + 3.7);
            }
          }),
        );
      });
      this.raidShout('Sukkerfelle!', now);
    } else if (pattern === 'swirl') {
      this.addTelegraph('ring', now, 1.6, 170, boss.id, {
        x: boss.x,
        y: boss.y,
        r: 420,
        r2: 150,
      });
      this.raidShout('Sukkervirvel!', now);
    } else if (pattern === 'flames') {
      const base = Math.random() * Math.PI * 2;
      [0, 1, 2].forEach((i) =>
        this.addTelegraph('line', now, 1.3, 200, boss.id, {
          x: boss.x,
          y: boss.y,
          r: 620,
          w: 90,
          ang: base + (i * Math.PI * 2) / 3,
        }),
      );
      this.raidShout('Flammetunger!', now);
    } else {
      this.addTelegraph('ring', now, 1.8, 220, boss.id, {
        ...ring,
        r2: 230,
      });
      this.raidShout('Ovnshete!', now);
    }
    boss.busyUntil = now + 2;
    boss.nextAttack = now + 6;
  }

  private stepMecha(raid: Raid, dt: number, now: number) {
    const b = raid.boss;
    const state = raid.mecha;
    if (!state) return;
    if (!raid.hard && now - raid.started > MECHA.timeLimit) {
      this.raidShout('Overoppheting! Mecha-Abakua eksploderer!', now);
      this.raidBlast(99999, now);
      return;
    }
    if (state.split) {
      const bots = raid.adds.filter(
        (add) => add.variant === 'mecha-bot' && !add.dead,
      );
      if (bots.length === 0) {
        this.send(raid.id, {
          t: 'end',
          result: 'won',
          time: raid.started ? now - raid.started : 0,
          damage: raid.damage,
        });
        this.endRaid('won', now);
      } else if (now >= state.splitUntil) {
        raid.adds = [];
        state.split = false;
        state.splitUntil = 0;
        b.dead = false;
        b.hp = Math.round(b.maxHp * 0.3);
        b.enraged = true;
        b.invuln = false;
        this.raidShout('Mecha-Abakua monteres på nytt!', now);
      }
      return;
    }
    if (state.turretsUntil) {
      const turrets = raid.adds.filter(
        (add) => add.variant === 'turret' && !add.dead,
      );
      this.stepMechaLaser(raid, now);
      if (turrets.length === 0) {
        state.turretsUntil = 0;
        state.laser = null;
        b.invuln = false;
        b.staggeredUntil = now + 5;
        b.busyUntil = now + 5;
        b.nextAttack = now + 5.5;
        this.raidShout('Sikkerhetsdronene er ødelagt! Angrip!', now);
        if (raid.hm) this.hmShrink(raid, now);
      } else if (now >= state.turretsUntil) {
        state.turretsUntil = 0;
        state.laser = null;
        b.invuln = false;
        b.busyUntil = now;
        raid.adds = raid.adds.filter((add) => add.variant !== 'turret');
        if (raid.hm) {
          this.raidShout('Sikkerhetsprotokollen feilet!', now);
          this.hmEffect(raid, 'all', { k: 'kill' }, now);
          return;
        }
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.04);
        this.raidBlast(150 * MECHA.dmgScale, now);
        this.raidShout('Sikkerhetsprotokollen feilet!', now);
      }
      return;
    }
    if (state.coresUntil) {
      const cores = raid.adds.filter(
        (add) => add.variant === 'core' && !add.dead,
      );
      if (cores.length === 0) {
        state.coresUntil = 0;
        b.invuln = false;
        b.staggeredUntil = now + 5;
        b.busyUntil = now + 5;
        b.nextAttack = now + 5.5;
        this.raidShout('Reaktorene er ødelagt! Angrip!', now);
        if (raid.hm) {
          raid.hm.floor = 0;
          this.overload(raid, now);
          this.hmShrink(raid, now);
        }
      } else if (now >= state.coresUntil) {
        state.coresUntil = 0;
        b.invuln = false;
        b.busyUntil = now;
        raid.adds = raid.adds.filter((add) => add.variant !== 'core');
        if (raid.hm) {
          this.raidShout('DPS-sjekk feilet!', now);
          this.hmEffect(raid, 'all', { k: 'kill' }, now);
          return;
        }
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.05);
        this.raidBlast(170 * MECHA.dmgScale, now);
        this.raidShout('DPS-sjekk feilet!', now);
      }
      return;
    }
    if (b.dead) return;
    if (now < b.staggeredUntil || now < b.busyUntil) return;
    const frac = b.hp / b.maxHp;
    const threshold = MECHA.mechanics.find(
      (t) => frac <= t && !state.checksDone.includes(t),
    );
    if (threshold !== undefined) {
      state.checksDone.push(threshold);
      this.startMechaCores(raid, now);
      return;
    }
    if (now >= state.nextTurrets) {
      state.nextTurrets = now + (raid.hard ? 75 : 32);
      this.startMechaTurrets(raid, now);
      return;
    }
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    if (!target) return;
    const diff = dist(b.x, b.y, target.x, target.y);
    if (diff > 120)
      this.stepToward(
        b,
        target.x,
        target.y,
        MECHA.speed * (b.enraged ? 1.25 : 1),
        dt,
      );
    if (now >= b.nextAttack && diff < 300) {
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.mechaAttack(raid, b, now);
    } else if (now >= b.nextSwing && diff < 220) {
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.addTelegraph('square', now, 0.5, 85, b.id, {
        x: b.x,
        y: b.y,
        r: 120,
      });
      b.busyUntil = now + 0.6;
      b.nextSwing = now + 1.35;
    }
  }

  private stepMechaLaser(raid: Raid, now: number) {
    const laser = raid.mecha?.laser;
    if (!laser || now < laser.start) return;
    const ang = mechaLaserAng(laser, now);
    const reach = raid.arenaR + 40;
    const ex = ARENA.x + Math.cos(ang) * reach;
    const ey = ARENA.y + Math.sin(ang) * reach;
    this.raidPlayers.forEach((player) => {
      if (
        player.dead ||
        now < (this.laserHitAt.get(player.id) ?? 0) ||
        segmentDist(player.x, player.y, ARENA.x, ARENA.y, ex, ey) > 34
      )
        return;
      this.laserHitAt.set(player.id, now + 0.6);
      this.hurtPlayer(raid, player.id, 120 * MECHA.dmgScale, now, {
        x: ARENA.x,
        y: ARENA.y,
      });
    });
  }

  private startMechaTurrets(raid: Raid, now: number) {
    const b = raid.boss;
    const window = raid.hard ? 30 : 15;
    b.invuln = true;
    b.busyUntil = now + window + 2;
    b.x = ARENA.x;
    b.y = ARENA.y;
    if (raid.mecha) {
      raid.mecha.turretsUntil = now + window;
      raid.mecha.laser = {
        start: now + 2,
        until: now + window,
        ang: Math.random() * Math.PI,
        dir: Math.random() < 0.5 ? -1 : 1,
      };
    }
    raid.adds = raid.adds.filter((add) => add.variant !== 'turret');
    const drones = raid.hard ? 5 : 6;
    Array.from({ length: drones }, (_, i) => {
      const a = (i / drones) * Math.PI * 2;
      const spread = raid.hard ? Math.min(420, raid.arenaR - 70) : 330;
      const turret = makeEnemy(
        'soldat',
        ARENA.x + Math.cos(a) * spread,
        ARENA.y + Math.sin(a) * spread,
        raid.hard ? 100_000 : MECHA.turretHp,
        MECHA.level,
      );
      turret.variant = 'turret';
      turret.displayName = `Sikkerhetsdrone ${i + 1}`;
      turret.busyUntil = now + window;
      turret.nextAttack = now + 999;
      raid.adds.push(turret);
    });
    this.raidShout('Skyt ned sikkerhetsdronene!', now);
  }

  private mechaAttack(raid: Raid, b: Boss, now: number) {
    const patterns = [
      'gridLock',
      'crossfire',
      'ventSurge',
      'mortarLock',
      'toxicMortar',
      'buster',
    ].filter((pattern) => pattern !== b.lastPattern);
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    b.lastPattern = pattern;
    const pace = b.enraged ? 0.8 : 1;
    if (pattern === 'gridLock') {
      const size = 92;
      const startX = ARENA.x - size * 1.5;
      const startY = ARENA.y - size * 1.5;
      const safeCol = Math.floor(Math.random() * 4);
      const safeRow = Math.floor(Math.random() * 4);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          if (col === safeCol || row === safeRow) continue;
          this.addTelegraph(
            'square',
            now,
            1.3 * pace,
            95,
            b.id,
            {
              x: startX + col * size,
              y: startY + row * size,
              r: size / 2 - 3,
            },
            ((row + col) % 3) * 0.12,
          );
        }
      }
      this.raidShout('Rutenettet aktiveres! Finn sikker rad!', now);
      b.busyUntil = now + 2.2 * pace;
      b.nextAttack = now + 3.6 * pace;
      return;
    }
    if (pattern === 'crossfire') {
      const base = Math.random() * Math.PI;
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        const a = base + (i * Math.PI) / 3;
        this.addTelegraph(
          'line',
          now,
          1.1 * pace,
          90,
          b.id,
          {
            x: ARENA.x + Math.cos(a + Math.PI) * (raid.arenaR + 20),
            y: ARENA.y + Math.sin(a + Math.PI) * (raid.arenaR + 20),
            r: raid.arenaR * 2,
            w: 58,
            ang: a,
          },
          (i % 3) * 0.16,
        );
      });
      this.raidShout('Kryssild! Hold dere unna linjene!', now);
      b.busyUntil = now + 2.3 * pace;
      b.nextAttack = now + 3.5 * pace;
      return;
    }
    if (pattern === 'ventSurge') {
      MECHA_HAZARDS.forEach((hazard, i) =>
        this.addTelegraph(
          'square',
          now,
          1 * pace,
          110,
          b.id,
          { x: hazard.x, y: hazard.y, r: hazard.r },
          i * 0.2,
        ),
      );
      this.raidShout('Damventilene eksploderer!', now);
      for (let i = 0; i < 2; i++) {
        raid.terrain.push({
          x: ARENA.x + rand(-280, 280),
          y: ARENA.y + rand(-240, 240),
          r: 68,
          until: now + 12,
          kind: 'steam',
        });
      }
      b.busyUntil = now + 2.4 * pace;
      b.nextAttack = now + 3.8 * pace;
      return;
    }
    if (pattern === 'buster') {
      this.tankBuster(raid, b, 400, now);
      this.raidShout('Hydraulisk knyttneve!', now);
      b.busyUntil = now + 2;
      b.nextAttack = now + 3.4 * pace;
      return;
    }
    if (pattern === 'toxicMortar') {
      const follow = 5 * pace;
      const windup = 2 * pace;
      this.raidPlayers
        .filter((player) => !player.dead)
        .forEach((player) =>
          this.addTelegraph(
            'circle',
            now,
            windup,
            30,
            b.id,
            { x: player.x, y: player.y, r: 82 },
            follow,
            { follow: player.id, toxic: true },
          ),
        );
      this.raidShout('Giftmørtel! Området blir giftig!', now);
      b.busyUntil = now + follow + windup + 0.5 * pace;
      b.nextAttack = now + follow + windup + 1 * pace;
      return;
    }
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    const spots = [
      ...(target ? [{ x: target.x, y: target.y }] : []),
      ...MECHA_HAZARDS.map((hazard) => ({ x: hazard.x, y: hazard.y })),
    ];
    spots.forEach((spot, i) =>
      this.addTelegraph(
        'square',
        now,
        1.2 * pace,
        100,
        b.id,
        { x: spot.x, y: spot.y, r: 58 },
        (i % 4) * 0.18,
      ),
    );
    this.raidShout('Målsøking! Flytt dere!', now);
    b.busyUntil = now + 2.6 * pace;
    b.nextAttack = now + 4 * pace;
  }

  private startMechaCores(raid: Raid, now: number) {
    const b = raid.boss;
    const window = raid.hard ? 25 : 18;
    b.invuln = true;
    b.busyUntil = now + window + 1;
    if (raid.mecha) raid.mecha.coresUntil = now + window;
    raid.adds = raid.adds.filter((add) => add.variant !== 'core');
    [0, 1, 2].forEach((i) => {
      const a = (i / 3) * Math.PI * 2;
      const spread = Math.min(300, raid.arenaR - 70);
      const core = makeEnemy(
        'soldat',
        ARENA.x + Math.cos(a) * spread,
        ARENA.y + Math.sin(a) * spread,
        raid.hard ? 300_000 : MECHA.coreHp,
        MECHA.level,
      );
      core.variant = 'core';
      core.displayName = `Reaktorkjerne ${i + 1}`;
      core.busyUntil = now + 20;
      core.nextAttack = now + 999;
      raid.adds.push(core);
    });
    this.raidShout('Ødelegg reaktorkjernene!', now);
  }

  private startMechaSplit(raid: Raid, now: number) {
    const state = raid.mecha;
    if (!state || state.split) return;
    state.split = true;
    state.splitUntil = now + 12;
    this.tele = [];
    raid.boss.dead = true;
    raid.boss.hp = 0;
    raid.boss.invuln = false;
    raid.adds = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      const bot = makeEnemy(
        'soldat',
        ARENA.x + Math.cos(a) * 260,
        ARENA.y + Math.sin(a) * 260,
        raid.hard ? 800_000 : MECHA.splitHp,
        MECHA.level,
      );
      bot.hm = raid.hard;
      bot.variant = 'mecha-bot';
      bot.displayName = ['Laser-kalv', 'Drill-kalv', 'Shock-kalv'][i];
      return bot;
    });
    this.raidShout('Del dere 2/2/2 – drep alle tre!', now);
  }

  private stepBoss(raid: Raid, dt: number, now: number) {
    const b = raid.boss;
    if (b.dead) return;
    if (now - raid.started > BOSS.timeLimit) {
      this.raidShout('Ond Abakua mister tålmodigheten!', now);
      this.raidBlast(99999, now);
      return;
    }
    if (b.mechanic) {
      this.stepMechanic(raid, now);
      return;
    }
    const frac = b.hp / b.maxHp;
    const shrink = BOSS.shrinks.find(
      ([t]) => frac <= t && !raid.shrinksDone.includes(t),
    );
    if (shrink) {
      const [t, radius] = shrink;
      raid.shrinksDone.push(t);
      this.addTelegraph('ring', now, 3, 140, b.id, {
        x: ARENA.x,
        y: ARENA.y,
        r: raid.arenaR + 40,
        r2: radius,
      });
      this.raidShout('Isen sprekker! Arenaen krymper!', now);
      this.schedule(now + 3, () => {
        raid.arenaR = radius;
      });
    }
    const threshold = BOSS.mechanics.find(
      (t) => frac <= t && !b.mechanicsDone.includes(t),
    );
    if (threshold !== undefined) {
      b.mechanicsDone.push(threshold);
      b.x = ARENA.x;
      b.y = ARENA.y;
      b.invuln = true;
      this.tele = [];
      b.mechanic = {
        pads: [0, 0.5, 1, 1.5].map((k) => ({
          x: ARENA.x + Math.min(280, raid.arenaR - 70) * Math.cos(k * Math.PI),
          y: ARENA.y + Math.min(280, raid.arenaR - 70) * Math.sin(k * Math.PI),
        })),
        until: now + 7,
      };
      this.raidShout('Ond Abakua samler is! Stå i hver deres sirkel!', now);
      return;
    }
    if (!b.enraged && frac <= BOSS.enrageAt) {
      b.enraged = true;
      b.nextAdds = now;
      this.raidShout('Ond Abakua blir rasende!', now);
    }
    if (b.enraged && now >= b.nextAdds) {
      b.nextAdds = now + 20;
      [-1, 1].forEach((side) =>
        raid.adds.push(
          makeEnemy(
            'soldat',
            ARENA.x + side * 380,
            ARENA.y,
            mobStats('soldat', 20).hp,
          ),
        ),
      );
    }
    if (now < b.staggeredUntil || now < b.busyUntil) return;
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    if (!target) return;
    if (dist(b.x, b.y, target.x, target.y) > 110) {
      this.stepToward(
        b,
        target.x,
        target.y,
        BOSS.speed * (b.enraged ? 1.25 : 1),
        dt,
      );
    }
    if (now >= b.nextAttack) {
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.bossAttack(raid, b, now);
    } else if (now >= b.nextSwing && dist(b.x, b.y, target.x, target.y) < 160) {
      const windup = b.enraged ? 0.35 : 0.45;
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.addTelegraph('cone', now, windup, 60, b.id, {
        x: b.x,
        y: b.y,
        r: 150,
        ang: b.ang,
        arc: rad(110),
      });
      b.busyUntil = now + windup + 0.15;
      b.nextSwing = now + (b.enraged ? 0.9 : 1.1);
    }
  }

  private bossAttack(raid: Raid, b: Boss, now: number) {
    const patterns = [
      'combo',
      'spikes',
      'storm',
      'beams',
      'charge',
      'waves',
      'meteors',
      'pull',
      'iceflak',
      'frostbite',
    ].filter((p) => p !== b.lastPattern);
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    b.lastPattern = pattern;
    const pace = b.enraged ? 0.8 : 1;
    const alive = () => this.raidPlayers.filter((p) => !p.dead);
    let total: number;
    if (pattern === 'combo') {
      const front = { x: b.x, y: b.y, r: 190, ang: b.ang, arc: rad(160) };
      this.addTelegraph('cone', now, 0.9 * pace, 95, b.id, front);
      this.addTelegraph(
        'cone',
        now,
        0.6 * pace,
        80,
        b.id,
        { x: b.x, y: b.y, r: 160, ang: b.ang + Math.PI, arc: rad(130) },
        0.9 * pace,
      );
      this.addTelegraph(
        'cone',
        now,
        0.6 * pace,
        95,
        b.id,
        { ...front, arc: rad(200) },
        1.5 * pace,
      );
      total = 2.1 * pace;
    } else if (pattern === 'spikes') {
      const wave = (at: number) =>
        alive().forEach((p) =>
          this.addTelegraph('circle', at, 0.9 * pace, 85, b.id, {
            x: p.x,
            y: p.y,
            r: 70,
          }),
        );
      wave(now);
      this.schedule(now + 0.7 * pace, () => wave(now + 0.7 * pace));
      this.schedule(now + 1.4 * pace, () => wave(now + 1.4 * pace));
      total = 2.3 * pace;
    } else if (pattern === 'storm') {
      this.addTelegraph('ring', now, 1.5 * pace, 120, b.id, {
        x: b.x,
        y: b.y,
        r: Math.min(raid.arenaR + 40, 460),
        r2: 120,
      });
      this.addTelegraph(
        'circle',
        now,
        0.7 * pace,
        120,
        b.id,
        { x: b.x, y: b.y, r: 190 },
        1.5 * pace,
      );
      total = 2.2 * pace;
    } else if (pattern === 'beams') {
      const base = Math.random() * Math.PI;
      [0, 1, 2, 3].forEach((k) =>
        this.addTelegraph('line', now, 1.2 * pace, 100, b.id, {
          x: b.x,
          y: b.y,
          r: 650,
          w: 70,
          ang: base + (k * Math.PI) / 2,
        }),
      );
      [0, 1, 2, 3].forEach((k) =>
        this.addTelegraph(
          'line',
          now,
          0.7 * pace,
          100,
          b.id,
          {
            x: b.x,
            y: b.y,
            r: 650,
            w: 70,
            ang: base + Math.PI / 4 + (k * Math.PI) / 2,
          },
          1.2 * pace,
        ),
      );
      total = 1.9 * pace;
    } else if (pattern === 'waves') {
      this.raidShout('Bølger!', now);
      for (let i = 0; i < 5; i++) {
        this.addTelegraph(
          'ring',
          now,
          0.7 * pace,
          90,
          b.id,
          { x: b.x, y: b.y, r: 150 + i * 100, r2: 60 + i * 100 },
          i * 0.35 * pace,
        );
      }
      total = 2.1 * pace;
    } else if (pattern === 'meteors') {
      this.raidShout('Stjerneskudd!', now);
      const spots = [
        ...alive().map((p) => ({ x: p.x, y: p.y })),
        ...Array.from({ length: 10 }, () => {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * (raid.arenaR - 40);
          return { x: ARENA.x + Math.cos(a) * r, y: ARENA.y + Math.sin(a) * r };
        }),
      ];
      spots.forEach((spot, i) =>
        this.addTelegraph(
          'circle',
          now,
          0.9 * pace,
          80,
          b.id,
          { ...spot, r: 55 },
          (i % 6) * 0.3 * pace,
        ),
      );
      total = 2.5 * pace;
    } else if (pattern === 'iceflak') {
      this.raidShout('Isflak!', now);
      alive()
        .slice(0, 2)
        .forEach((p) =>
          raid.terrain.push({
            x: p.x,
            y: p.y,
            r: 120,
            until: now + 25,
            kind: 'ice',
          }),
        );
      const a = Math.random() * Math.PI * 2;
      raid.terrain.push({
        x: ARENA.x + Math.cos(a) * 200,
        y: ARENA.y + Math.sin(a) * 200,
        r: 140,
        until: now + 25,
        kind: 'ice',
      });
      total = 0.6;
    } else if (pattern === 'frostbite') {
      this.raidShout('Frostbitt!', now);
      this.frostbite(raid, alive().length >= 3 ? 2 : 1, now);
      total = 0.6;
    } else if (pattern === 'pull') {
      this.raidShout('Iskaldt grep!', now);
      this.send(raid.id, { t: 'pull', x: b.x, y: b.y });
      this.pulled(b.x, b.y, now);
      this.addTelegraph(
        'circle',
        now,
        1.1 * pace,
        130,
        b.id,
        { x: b.x, y: b.y, r: 200 },
        0.35,
      );
      total = 1.45 * pace;
    } else {
      const length = 520;
      const windup = 0.9 * pace;
      this.addTelegraph('line', now, windup, 110, b.id, {
        x: b.x,
        y: b.y,
        r: length,
        w: 110,
        ang: b.ang,
      });
      const ang = b.ang;
      this.schedule(now + windup, () => {
        b.x += Math.cos(ang) * length;
        b.y += Math.sin(ang) * length;
        this.clampToArena(b, 60);
      });
      total = windup;
    }
    b.busyUntil = now + total + 0.3;
    b.nextAttack = now + total + (b.enraged ? 1.2 : 1.7);
  }

  private stepMechanic(raid: Raid, now: number) {
    const b = raid.boss;
    if (!b.mechanic || now < b.mechanic.until) return;
    const alive = this.raidPlayers.filter((p) => !p.dead);
    const pads = b.mechanic.pads;
    const covered = pads.filter((pad) =>
      alive.some((p) => dist(p.x, p.y, pad.x, pad.y) < 45),
    ).length;
    b.mechanic = null;
    b.invuln = false;
    if (covered === pads.length) {
      b.staggeredUntil = now + 6;
      b.nextAttack = now + 6.5;
      this.raidShout(
        raid.kind === 'mecha'
          ? 'Konsollene er kalibrert! Angrip!'
          : 'Ond Abakua er lammet! Angrip!',
        now,
      );
    } else {
      this.raidShout(
        raid.kind === 'mecha' ? 'Kalibrering feilet!' : 'Isstormen raser!',
        now,
      );
      this.raidBlast(
        (raid.kind === 'mecha' ? 150 : 170) *
          (raid.kind === 'mecha' ? MECHA.dmgScale : BOSS.dmgScale),
        now,
      );
      b.nextAttack = now + 2;
    }
  }

  // Aim helpers for touch ------------------------------------------------------

  autoAim(skill: SkillKey) {
    if (skill === 'ult' && this.activeTalent('ult')?.id === 'lysand') {
      const hurt = this.allies
        .filter((p) => !p.dead && dist(p.x, p.y, this.x, this.y) < 300)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) this.aim = { x: hurt.x, y: hurt.y };
      return;
    }
    const bolt = this.c.cls === 'healer' && skill === 'primary';
    const range = bolt
      ? BOLT_SPEED * BOLT_TIME - 30
      : this.raid
        ? ARENA.r * 2
        : 500;
    const target = [...this.enemies, ...this.pvpTargets]
      .filter((e) => dist(e.x, e.y, this.x, this.y) < range)
      .sort(
        (a, b) =>
          dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y),
      )[0];
    if (target) {
      const lead = bolt
        ? dist(target.x, target.y, this.x, this.y) / BOLT_SPEED
        : 0;
      this.aim = {
        x: target.x + (target.vx ?? 0) * lead,
        y: target.y + (target.vy ?? 0) * lead,
      };
    } else if (this.move.x || this.move.y) {
      this.aim = {
        x: this.x + this.move.x * 100,
        y: this.y + this.move.y * 100,
      };
    }
  }
}
