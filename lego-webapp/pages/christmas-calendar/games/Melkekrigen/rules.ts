import { clamp, mulberry } from '../engine/math';
import { canBuildOn, fertility } from './terrain';
import type { Vec } from '../engine/math';

export const MAP_SIZE = 120;
export const MAX_LEVEL = 15;
export const MAX_STALLS = 3;
export const NEW_STALL_COST = 5000;
export const MAX_FARMS = 6;
export const SAFE_MILK = 100;
export const PROTECTION_MS = 15 * 60_000;
export const SETTLER_SPEED = 15;
const BARROW_SPEED = 15;
const MIN_FARM_DISTANCE = 4;
const BASE_DEFENCE = 10;
/** Long enough for the defender to see it and train a few cows */
const MIN_PLAYER_RAID_MS = 90_000;
const NPC_RECOVERY_MS = 30 * 60_000;

/** 25 December at 10:00 */
export const WONDER_OPENS = Date.UTC(2026, 11, 25, 9);
export const WONDER_LEVELS = 15;
const WONDER_REPAIR_MS = 4 * 3_600_000;
const WONDER_DEFENCE = 1.25;
export const TEAM_SIZE = 7;
/** From this level nobody new can join the alliance */
export const TEAM_CLOSES = 12;
/** From this level everyone is told in the chat */
export const WONDER_NEWS = 13;
/** How many cows each of the others in the alliance can keep on the farm */
export const GUEST_ROOM = 230;

export const COW_IDS = ['speider', 'raider', 'strong', 'guard'] as const;
export type Cow = (typeof COW_IDS)[number];
export type Herd = Record<Cow, number>;

export const COWS: Record<
  Cow,
  {
    name: string;
    plural: string;
    desc: string;
    cost: number;
    attack: number;
    defence: number;
    carry: number;
    speed: number;
    train: number;
  }
> = {
  speider: {
    name: 'Speider',
    plural: 'speidere',
    desc: 'Finner ut hva andre har. Stopper fremmede speidere hvis du har flere hjemme enn de sender.',
    cost: 20,
    attack: 0,
    defence: 1,
    carry: 0,
    speed: 60,
    train: 10,
  },
  raider: {
    name: 'Løper',
    plural: 'løpere',
    desc: 'Rask i angrep og bærer mest melk, men tåler lite.',
    cost: 45,
    attack: 8,
    defence: 2,
    carry: 60,
    speed: 36,
    train: 18,
  },
  strong: {
    name: 'Angriper',
    plural: 'angripere',
    desc: 'Sterkest i angrep, og hjelper litt til i forsvar.',
    cost: 90,
    attack: 22,
    defence: 6,
    carry: 40,
    speed: 18,
    train: 35,
  },
  guard: {
    name: 'Forsvarer',
    plural: 'forsvarere',
    desc: 'Sterkest i forsvar, og kan angripe litt.',
    cost: 60,
    attack: 4,
    defence: 16,
    carry: 10,
    speed: 20,
    train: 20,
  },
};

export type Building = 'dairy' | 'tank' | 'barn' | 'fence';
export const BUILDING_IDS: Building[] = ['dairy', 'tank', 'barn', 'fence'];

export type Bonus =
  | 'milk'
  | 'attack'
  | 'defence'
  | 'speed'
  | 'carry'
  | 'train'
  | 'tank'
  | 'safe'
  | 'spy';

/** Bought with milk, and helps the farm it stands on */
export const DECOR: {
  name: string;
  cost: number;
  bonus: Bonus;
  /** Percent, except for `safe` (milk) and `spy` (cows) */
  amount: number;
}[] = [
  { name: 'Snømann', cost: 100, bonus: 'defence', amount: 1 },
  { name: 'Lykt', cost: 200, bonus: 'speed', amount: 2 },
  { name: 'Juletre', cost: 400, bonus: 'milk', amount: 2 },
  { name: 'Flaggstang', cost: 800, bonus: 'attack', amount: 2 },
  { name: 'Høyballer', cost: 300, bonus: 'milk', amount: 1 },
  { name: 'Bål', cost: 600, bonus: 'train', amount: 3 },
  { name: 'Badestamp', cost: 1200, bonus: 'milk', amount: 3 },
  { name: 'Vedstabel', cost: 250, bonus: 'train', amount: 2 },
  { name: 'Fugleskremsel', cost: 500, bonus: 'spy', amount: 1 },
  { name: 'Melkespann', cost: 700, bonus: 'tank', amount: 5 },
  { name: 'Hundehus', cost: 1000, bonus: 'safe', amount: 200 },
  { name: 'Veiskilt', cost: 900, bonus: 'speed', amount: 3 },
  { name: 'Kjelke', cost: 1400, bonus: 'carry', amount: 5 },
  { name: 'Brønn', cost: 2500, bonus: 'milk', amount: 4 },
  { name: 'Snøborg', cost: 3000, bonus: 'defence', amount: 4 },
  { name: 'Tromme', cost: 3500, bonus: 'attack', amount: 3 },
  { name: 'Vindmølle', cost: 6000, bonus: 'milk', amount: 5 },
  { name: 'Kustatue', cost: 8000, bonus: 'attack', amount: 5 },
  { name: 'Lyslenke på gjerdet', cost: 1500, bonus: 'defence', amount: 2 },
];

/** Where each one stands from the start, in percent of the yard. The last one can't be moved */
export const DECOR_SPOTS: Vec[] = [
  { x: 12, y: 100 },
  { x: 36, y: 100 },
  { x: 88, y: 100 },
  { x: 62, y: 100 },
  { x: 24, y: 40 },
  { x: 50, y: 40 },
  { x: 76, y: 40 },
  { x: 8, y: 12 },
  { x: 37, y: 12 },
  { x: 7, y: 60 },
  { x: 92, y: 12 },
  { x: 50, y: 100 },
  { x: 24, y: 85 },
  { x: 37, y: 66 },
  { x: 75, y: 80 },
  { x: 62, y: 70 },
  { x: 93, y: 55 },
  { x: 50, y: 74 },
];

export const BARN_COLORS = ['Rød', 'Blå', 'Grønn', 'Gul', 'Lilla'];

export type Batch = { cow: Cow; n: number; from: number; each: number };

export type Farm = {
  id: string;
  name: string;
  x: number;
  y: number;
  milk: number;
  at: number;
  dairy: number;
  tank: number;
  barn: number;
  fence: number;
  cows: Herd;
  queue: Batch[];
  color: number;
  decor: number[];
  spots: Vec[];
  /** Has Gullspannet */
  pail: boolean;
  /** Only in battle, when Melkeunderverket helps the defence */
  wonder?: boolean;
};

export const herd = (speider = 0, raider = 0, strong = 0, guard = 0): Herd => ({
  speider,
  raider,
  strong,
  guard,
});

export const mapHerd = (h: Herd, fn: (n: number, cow: Cow) => number): Herd =>
  herd(
    fn(h.speider, 'speider'),
    fn(h.raider, 'raider'),
    fn(h.strong, 'strong'),
    fn(h.guard, 'guard'),
  );

export const addHerd = (a: Herd, b: Herd) => mapHerd(a, (n, cow) => n + b[cow]);
export const subHerd = (a: Herd, b: Herd) =>
  mapHerd(a, (n, cow) => Math.max(0, n - b[cow]));

const sumBy = (h: Herd, fn: (cow: Cow) => number) =>
  COW_IDS.reduce((sum, cow) => sum + h[cow] * fn(cow), 0);

export const herdSize = (h: Herd) => sumBy(h, () => 1);

export const bonusOf = (decor: number[], bonus: Bonus) =>
  decor.reduce(
    (sum, id) => sum + (DECOR[id].bonus === bonus ? DECOR[id].amount : 0),
    0,
  );
const boost = (decor: number[], bonus: Bonus) =>
  1 + bonusOf(decor, bonus) / 100;

/** `decor` is what stands on the farm the cows come from */
export const attackOf = (h: Herd, decor: number[] = []) =>
  sumBy(h, (cow) => COWS[cow].attack) * boost(decor, 'attack');
// Every browser has to get the exact same answer, which ** and Math.hypot don't promise
const power = (base: number, exponent: number) => {
  let result = 1;
  for (let i = 0; i < exponent; i++) result *= base;
  return result;
};

/** 10 % more for each level of the Fjøs the cows are sent from */
export const carryOf = (h: Herd, decor: number[] = [], dairy = 1) =>
  Math.floor(
    sumBy(h, (cow) => COWS[cow].carry) *
      boost(decor, 'carry') *
      power(1.1, dairy - 1),
  );
export const dist = (a: Vec, b: Vec) =>
  Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

export const milkPerMinute = (level: number) =>
  Math.round(30 * power(1.3, level - 1));
/** The most the wheelbarrow can take */
export const barrowLoad = (dairy: number) =>
  Math.round(milkPerMinute(dairy)) * 10;

/** Up to 50 % faster with a better Fjøs */
export const barrowSpeed = (dairy: number) =>
  BARROW_SPEED * (1 + (0.5 * (dairy - 1)) / (MAX_LEVEL - 1));

export const income = (
  farm: Pick<Farm, 'dairy' | 'x' | 'y' | 'pail' | 'decor'>,
) =>
  milkPerMinute(farm.dairy) *
  fertility(farm) *
  boost(farm.decor, 'milk') *
  (farm.pail ? 2 : 1);

export const tankSize = (level: number) =>
  Math.round((2000 * power(1.5, level - 1)) / 100) * 100;
export const tankRoom = (farm: Pick<Farm, 'tank' | 'decor'>) =>
  Math.round(tankSize(farm.tank) * boost(farm.decor, 'tank'));
/** farm.barn counts the levels of all the stalls, and only the last one isn't finished */
export const stallCount = (barn: number) => Math.ceil(barn / MAX_LEVEL);
export const stallLevel = (barn: number) => ((barn - 1) % MAX_LEVEL) + 1;
const stallRoom = (level: number) => 20 + 15 * (level - 1);
export const barnRoom = (barn: number) =>
  (stallCount(barn) - 1) * stallRoom(MAX_LEVEL) + stallRoom(stallLevel(barn));
/** How much of the training time is left with a better Stall */
export const trainShare = (barn: number) =>
  power(0.9, Math.min(barn, MAX_LEVEL) - 1);
export const trainMs = (cow: Cow, farm: Pick<Farm, 'barn' | 'decor'>) =>
  Math.round(
    (COWS[cow].train * 1000 * trainShare(farm.barn)) /
      boost(farm.decor, 'train'),
  );
/** 35 % at the highest level */
export const fenceBonus = (level: number) =>
  1 + (0.35 * (level - 1)) / (MAX_LEVEL - 1);
export const defencePower = (h: Herd) => sumBy(h, (cow) => COWS[cow].defence);
export const defenceOf = (
  farm: Pick<Farm, 'cows' | 'fence' | 'decor' | 'wonder'>,
) =>
  (BASE_DEFENCE + defencePower(farm.cows)) *
  fenceBonus(farm.fence) *
  boost(farm.decor, 'defence') *
  (farm.wonder ? WONDER_DEFENCE : 1);

/** 10 minutes, 15 from level 10, and 20, 25 and 30 for the last three */
export const wonderBuildMs = (level: number) =>
  (level < 10 ? 10 : Math.max(15, 5 * level - 45)) * 60_000;

/** In thousands, 20 million for all of them */
const WONDER_COSTS = [
  300, 400, 500, 600, 700, 800, 900, 1000, 1150, 1300, 1500, 1750, 2100, 2900,
  4100,
];
export const wonderCost = (level: number) => WONDER_COSTS[level - 1] * 1000;

/** From 20 000 at level 1 to 30 000 at level 15 */
export const wonderHealth = (level: number) =>
  20_000 + Math.round(((level - 1) * 100) / 14) * 100;

/** What is left of the damage, which repairs itself */
export const damageLeft = (damage: number, since: number, level: number) =>
  Math.max(
    0,
    damage - Math.floor((wonderHealth(level) * since) / WONDER_REPAIR_MS),
  );

const upgradeCost = (level: number) =>
  level >= MAX_LEVEL
    ? null
    : Math.round((100 * power(1.7, level - 1)) / 10) * 10;
/** The price of the next level, or of a new stall when the last one is finished */
export const buildingCost = (building: Building, level: number) => {
  if (building !== 'barn') return upgradeCost(level);
  if (level >= MAX_LEVEL * MAX_STALLS) return null;
  return upgradeCost(stallLevel(level)) ?? NEW_STALL_COST;
};
export const farmCost = (owned: number) =>
  owned >= MAX_FARMS ? null : 1500 * power(2, owned - 1);

/** What it costs to change player name. The first time is free */
export const renameCost = (renames: number) =>
  renames ? 500 * power(2, renames - 1) : 0;

export const travelMs = (from: Vec, to: Vec, speed: number) =>
  Math.max(5000, Math.round((dist(from, to) / speed) * 60_000));

export const herdSpeed = (h: Herd) =>
  Math.min(...COW_IDS.filter((cow) => h[cow] > 0).map((c) => COWS[c].speed));

export const newFarm = (
  id: string,
  name: string,
  spot: Vec,
  now: number,
  milk: number,
  cows = herd(),
): Farm => ({
  id,
  name,
  x: spot.x,
  y: spot.y,
  milk,
  at: now,
  dairy: 1,
  tank: 1,
  barn: 1,
  fence: 1,
  cows,
  queue: [],
  color: 0,
  decor: [],
  spots: DECOR_SPOTS,
  pail: false,
});

export const raidMs = (
  from: Vec & Pick<Farm, 'decor'>,
  to: Vec,
  h: Herd,
  onPlayer: boolean,
) =>
  Math.max(
    onPlayer && attackOf(h) ? MIN_PLAYER_RAID_MS : 0,
    travelMs(from, to, herdSpeed(h) * boost(from.decor, 'speed')),
  );

/** The farm as it is at a given time, with the milk and cows it has made since */
export const settle = (farm: Farm, now: number): Farm => {
  if (now <= farm.at) return farm;
  const made = (income(farm) * (now - farm.at)) / 60_000;
  const cows = { ...farm.cows };
  const queue = farm.queue.flatMap((batch) => {
    const done = clamp(Math.floor((now - batch.from) / batch.each), 0, batch.n);
    cows[batch.cow] += done;
    return done === batch.n
      ? []
      : [
          {
            ...batch,
            n: batch.n - done,
            from: batch.from + done * batch.each,
          },
        ];
  });
  return {
    ...farm,
    milk: Math.max(farm.milk, Math.min(tankRoom(farm), farm.milk + made)),
    at: now,
    cows,
    queue,
  };
};

export const queueEnd = (farm: Farm, now: number) =>
  farm.queue.reduce((end, b) => Math.max(end, b.from + b.n * b.each), now);

export type Battle = { won: boolean; loot: number; lost: Herd; killed: Herd };

export const fight = (
  attackers: Herd,
  farm: Pick<Farm, 'cows' | 'fence' | 'milk' | 'decor' | 'wonder'>,
  /** What stands on the farm the attackers come from */
  decor: number[],
  dairy = 1,
  abakua = false,
): Battle => {
  const attack = attackOf(attackers, decor) + (abakua ? LEADER_STRENGTH : 0);
  const defence = defenceOf(farm);
  const won = attack > defence;
  const ratio = won ? defence / attack : attack / defence;
  const share = ratio * Math.sqrt(ratio);
  const lost = won
    ? mapHerd(attackers, (n) => Math.round(n * share))
    : { ...attackers };
  const killed = mapHerd(farm.cows, (n) => Math.round(n * (won ? 1 : share)));
  const loot =
    won && !abakua
      ? Math.floor(
          clamp(
            farm.milk - SAFE_MILK - bonusOf(farm.decor, 'safe'),
            0,
            carryOf(subHerd(attackers, lost), decor, dairy),
          ),
        )
      : 0;
  return { won, loot, lost, killed };
};

export type NpcTier = {
  name: string;
  level: number;
  cows: Herd;
  fence: number;
  milk: number;
  perMinute: number;
};

const TIERS: NpcTier[] = [
  {
    name: 'Liten gård',
    level: 1,
    cows: herd(0, 1),
    fence: 1,
    milk: 300,
    perMinute: 10,
  },
  {
    name: 'Mellomstor gård',
    level: 4,
    cows: herd(2, 2, 0, 6),
    fence: 3,
    milk: 900,
    perMinute: 25,
  },
  {
    name: 'Storgård',
    level: 7,
    cows: herd(5, 8, 2, 18),
    fence: 6,
    milk: 2500,
    perMinute: 50,
  },
  {
    name: 'Den sterkeste gården på kartet',
    level: MAX_LEVEL,
    cows: herd(20, 0, 0, 1332),
    fence: MAX_LEVEL,
    milk: tankSize(MAX_LEVEL),
    perMinute: milkPerMinute(MAX_LEVEL),
  },
];

const NPC_NAMES = [
  'Kutoppen',
  'Jursletta',
  'Melkebakken',
  'Fløtehaugen',
  'Smørdalen',
  'Kalvesund',
  'Gressholmen',
  'Ostehaugen',
];

const FARM_NAMES = [
  'Kuheimen',
  'Mølunden',
  'Fløtetunet',
  'Juretunet',
  'Kløvergården',
  'Melkehaugen',
  'Bjelletunet',
  'Rauteberg',
  'Drøvtun',
  'Kalvehagen',
  'Spannheim',
  'Solbåsen',
];

/** What a new farm is called until the player finds something better */
export const farmName = (uid: number, nth: number) =>
  FARM_NAMES[(uid * 5 + nth) % FARM_NAMES.length];

export type Npc = Vec & { id: string; name: string; tier: number };
export type NpcHit = { milk: number; cows: Herd; at: number };

export const tooClose = (spot: Vec, others: Vec[], min = MIN_FARM_DISTANCE) =>
  others.some((o) => dist(spot, o) < min);

/** The strongest farm there is, on the best soil in the middle of the map */
export const ABAKUA = { id: 'abakua', x: 61, y: 54 };
/** Owns the attacks from Abakua. Nobody else has this id */
export const ABAKUA_UID = -2;
export const LEADER_STRENGTH = 2000;
export const ABAKUA_TRAVEL_MS = 10 * 60_000;
/** The fighters from Bodega-bråk, by the group they are from */
export const GENERALS = {
  bedkom: 'Bedpres-Bjarne',
  backup: 'Gamle-Geir',
  webkom: 'Prod-Petter',
  pr: 'Blitz-Benedikte',
  fagkom: 'Lynkurs-Linnea',
  readme: 'Korrektur-Kristin',
  labamba: 'Shot-Sigrid',
  arrkom: 'Rigge-Rune',
  koskom: 'Kakao-Kari',
  bankkom: 'Budsjett-Berit',
};
export type General = keyof typeof GENERALS;
export type Leader = General | 'abakua';
export const LEADERS: Record<Leader, string> = {
  ...GENERALS,
  abakua: 'Abakua',
};
/** The levels of Melkeunderverket that make Abakua attack. His warriors fight like angripere */
export const ABAKUA_WAVES: Record<
  number,
  { warriors: number; himself?: boolean }
> = {
  5: { warriors: 1050 },
  10: { warriors: 1500 },
  14: { warriors: 2180, himself: true },
};

export const NPCS: Npc[] = (() => {
  const random = mulberry(2312);
  const list: Npc[] = [{ ...ABAKUA, name: 'Abakuas gård', tier: 3 }];
  while (list.length <= NPC_NAMES.length) {
    const spot = {
      x: 4 + Math.floor(random() * (MAP_SIZE - 8)),
      y: 4 + Math.floor(random() * (MAP_SIZE - 8)),
    };
    if (tooClose(spot, list, 28) || !canBuildOn(spot)) continue;
    const i = list.length - 1;
    list.push({
      ...spot,
      id: `n${i}`,
      name: NPC_NAMES[i],
      tier: i < 4 ? 0 : i < 6 ? 1 : 2,
    });
  }
  return list;
})();

/** Gullspannet starts on the big farm closest to the middle */
export const PAIL_START = NPCS.filter((npc) => npc.tier === 2).reduce((a, b) =>
  dist(a, ABAKUA) <= dist(b, ABAKUA) ? a : b,
);

export const npcTier = (npc: Npc) => TIERS[npc.tier];

export const npcFarm = (npc: Npc, hit: NpcHit | undefined, now: number) => {
  const tier = npcTier(npc);
  const farm = newFarm(npc.id, npc.name, npc, now, tier.milk, tier.cows);
  farm.fence = tier.fence;
  if (!hit) return farm;
  const age = Math.max(0, now - hit.at);
  farm.milk = Math.min(tier.milk, hit.milk + (tier.perMinute * age) / 60_000);
  if (age < NPC_RECOVERY_MS) farm.cows = hit.cows;
  return farm;
};

/** A random free spot on ordinary soil, close to another player */
export const findSpawn = (taken: Vec[], random: () => number): Vec => {
  const spot = () => ({
    x: 4 + Math.floor(random() * (MAP_SIZE - 8)),
    y: 4 + Math.floor(random() * (MAP_SIZE - 8)),
  });
  const all = [...taken, ...NPCS];
  let best: Vec | null = null;
  for (let i = 0; i < 2000 || !best; i++) {
    const s = spot();
    if (fertility(s) !== 1) continue;
    if (i < 2000 && tooClose(s, all, i < 1500 ? 6 : MIN_FARM_DISTANCE))
      continue;
    best = s;
    if (!taken.length || tooClose(s, taken, 18)) break;
  }
  return best;
};
