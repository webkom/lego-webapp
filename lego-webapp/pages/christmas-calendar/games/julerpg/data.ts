import { pick, rand } from '../engine/math';

export type Cls = 'tank' | 'healer' | 'damage';
export type SkillKey = 'primary' | 'secondary' | 'q' | 'e' | 'ult' | 'dodge';
export type Rarity =
  | 'common'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'celestial';
export type ArmorSlot = 'head' | 'chest' | 'legs' | 'feet';
export type Slot = 'weapon' | ArmorSlot | 'charm';
export type WeaponClass = 'sword' | 'staff' | 'shield';
export type MobKind =
  | 'snomann'
  | 'pepperkake'
  | 'isnisse'
  | 'soldat'
  | 'frostvarg'
  | 'julegolem'
  | 'mekadrone'
  | 'troll'
  | 'trollunge'
  | 'nordlys';
export type SetId =
  | 'snofnugg'
  | 'vintervakt'
  | 'frostskog'
  | 'isfjell'
  | 'mekanisk'
  | 'troll'
  | 'evig';
export type RegionId =
  | 'town'
  | 'skog'
  | 'hauger'
  | 'myra'
  | 'fjell'
  | 'dalen'
  | 'troll'
  | 'nordlys'
  | 'grotter'
  | 'tinde';
export type RaidKind = 'abakua' | 'mecha' | 'troll' | 'dragon6' | 'dragon20';
export type DragonKind = 'frost' | 'ember' | 'storm' | 'aurora';

export type ItemStats = {
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
};

export type Item = {
  id: string;
  type: 'weapon' | 'armor' | 'charm';
  slot: Slot;
  wclass: WeaponClass | null;
  rarity: Rarity;
  name: string;
  level: number;
  upgrade: number;
  fails?: number;
  set?: SetId;
  base?: ItemStats;
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
  cls?: Cls;
};

export const OVERWORLD = { w: 10800, h: 7900 };
export const TOWN = { x: 300, y: 3500, w: 1000, h: 900 };
export type VillagerRole = 'general' | 'weapons' | 'armor' | 'raids';
// Placed in front of the four town houses, not inside them.
export const VILLAGERS: {
  id: string;
  name: string;
  role: VillagerRole;
  x: number;
  y: number;
  color: string;
}[] = [
  {
    id: 'kjopmann',
    name: 'Kjøpmann',
    role: 'general',
    x: TOWN.x + TOWN.w / 2 - 200,
    y: TOWN.y + TOWN.h - 60,
    color: '#8e44ad',
  },
  {
    id: 'smed',
    name: 'Smed',
    role: 'weapons',
    x: TOWN.x + TOWN.w / 2 + 200,
    y: TOWN.y + TOWN.h - 90,
    color: '#e67e22',
  },
  {
    id: 'healer',
    name: 'Healer',
    role: 'armor',
    x: TOWN.x + TOWN.w / 2 - 195,
    y: TOWN.y + TOWN.h / 2 - 90,
    color: '#3c9a3c',
  },
  {
    id: 'raidmester',
    name: 'Raidmester',
    role: 'raids',
    x: TOWN.x + TOWN.w / 2 + 205,
    y: TOWN.y + TOWN.h / 2 - 80,
    color: '#f2c94c',
  },
];
export const SPAWN = { x: 800, y: 3950 };
export const ARENA = { x: 600, y: 600, r: 540, w: 1200, h: 1200 };

export const MECHA_HAZARDS = [
  { x: ARENA.x, y: ARENA.y - 300, r: 58 },
  { x: ARENA.x, y: ARENA.y + 300, r: 58 },
  { x: ARENA.x - 250, y: ARENA.y, r: 58 },
  { x: ARENA.x + 250, y: ARENA.y, r: 58 },
];

export const MECHA_OBSTACLES = [
  { x: ARENA.x - 340, y: ARENA.y - 250, r: 46 },
  { x: ARENA.x + 340, y: ARENA.y - 250, r: 46 },
  { x: ARENA.x - 340, y: ARENA.y + 210, r: 46 },
  { x: ARENA.x + 340, y: ARENA.y + 210, r: 46 },
];

export const MAX_LEVEL = 70;
export const xpNext = (level: number) =>
  Math.round(220 * Math.pow(1.07, level - 1));
export const BASE_HP: Record<Cls, number> = {
  tank: 220,
  healer: 150,
  damage: 160,
};
export const SPEED = 220;
export const BLOCK_SPEED = 90;
export const INVENTORY_SIZE = 24;
export const MAX_LISTINGS = 8;
export const DODGE_CD = 4;
export const DODGE_CHARGES = 2;
export const DODGE_WINDOW = 1.5;
export const RESPAWN_DELAY = 4;

export const CLASS_COLORS: Record<Cls, string> = {
  tank: '#4fa3ff',
  healer: '#43a047',
  damage: '#e5533d',
};

export const RAID_MAX_PLAYERS = 20;

export const CLASS_NAMES: Record<Cls, string> = {
  tank: 'Skjold-ku',
  healer: 'Helbreder',
  damage: 'Sverd-ku',
};

export const CLASS_INFO: Record<Cls, string> = {
  tank: 'Skjold. Tåler mye, holder bossen på seg og verner hele gruppen.',
  healer: 'Stav. Helbreder, styrker gruppen og kaller frem en Lysånd.',
  damage: 'Sverd. Bygger combo og slipper den løs i Sverdstorm.',
};

export const CLASS_WEAPON: Record<Cls, WeaponClass> = {
  tank: 'shield',
  healer: 'staff',
  damage: 'sword',
};

export const SKILLS: Record<
  Cls,
  Record<Exclude<SkillKey, 'dodge'>, [string, number]>
> = {
  damage: {
    primary: ['Hugg', 0.45],
    secondary: ['Motangrep', 10],
    q: ['Stormløp', 7],
    e: ['Bakhold', 10],
    ult: ['Sverdstorm', 3],
  },
  tank: {
    primary: ['Skjoldslag', 0.6],
    secondary: ['Blokk', 0],
    q: ['Hån', 12],
    e: ['Skjoldstøt', 9],
    ult: ['Guddommelig vern', 45],
  },
  healer: {
    primary: ['Isbolt', 0.5],
    secondary: ['Frostring', 8],
    q: ['Velsignelse', 25],
    e: ['Gjenoppliv', 20],
    ult: ['Lysånd', 40],
  },
};

export const ULT_LEVEL = 10;
export const MAX_COMBO = 10;
export const ULT_MIN_COMBO = 3;
export const ULT_WINDUP = 0.55;
// [seconds after cast, share of the total damage]
export const ULT_HITS: [number, number][] = [
  [0.55, 0.15],
  [0.67, 0.15],
  [0.79, 0.2],
  [0.97, 0.5],
];

export const COLORS = [
  '#d1201b',
  '#1e6fd9',
  '#3c9a3c',
  '#f2c94c',
  '#8e44ad',
  '#e67e22',
];
export const ACCESSORIES = ['none', 'scarf', 'antlers', 'bell'] as const;
export type Accessory = (typeof ACCESSORIES)[number];
export const ACCESSORY_NAMES: Record<Accessory, string> = {
  none: 'Ingen',
  scarf: 'Skjerf',
  antlers: 'Reinsdyrgevir',
  bell: 'Bjelle',
};

export const ARMOR_SLOTS: ArmorSlot[] = ['head', 'chest', 'legs', 'feet'];
export const SLOT_NAMES: Record<Slot, string> = {
  weapon: 'Våpen',
  head: 'Hode',
  chest: 'Kropp',
  legs: 'Bein',
  feet: 'Føtter',
  charm: 'Sjarm',
};

export const RARITY_NAMES: Record<Rarity, string> = {
  common: 'Vanlig',
  rare: 'Sjelden',
  epic: 'Episk',
  legendary: 'Legendarisk',
  mythic: 'Mytisk',
  celestial: 'Himmelsk',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#cfd8dc',
  rare: '#4fa3ff',
  epic: '#b46bff',
  legendary: '#ff9f1a',
  mythic: '#ff4d6d',
  celestial: '#00e5ff',
};

const WEAPON_NAMES: Record<WeaponClass, Record<Rarity, string>> = {
  sword: {
    common: 'Pepperkakesverd',
    rare: 'Sukkerstang-sabel',
    epic: 'Nordlyssverd',
    legendary: 'Rudolfs Horn',
    mythic: 'Mecha-Abakuas Jernhorn',
    celestial: 'Abakuas Stjernesverd',
  },
  staff: {
    common: 'Granbar-stav',
    rare: 'Istapp-stav',
    epic: 'Stjerneskudd-stav',
    legendary: 'Julestjernen',
    mythic: 'Mecha-Abakuas Reaktorstav',
    celestial: 'Abakuas Stjernevandrer',
  },
  shield: {
    common: 'Pepperkakeskjold',
    rare: 'Isflak-skjold',
    epic: 'Nordpol-skjold',
    legendary: 'Nissens Portskjold',
    mythic: 'Mecha-Abakuas Kjerneskjold',
    celestial: 'Abakuas Evighetsskjold',
  },
};

const ARMOR_NAMES: Record<ArmorSlot, Record<Rarity, string>> = {
  head: {
    common: 'Strikket lue',
    rare: 'Nisselue',
    epic: 'Frostkrone',
    legendary: 'Julenissens lue',
    mythic: 'Mecha-Abakuas Sensorkrone',
    celestial: 'Abakuas Stjernekrone',
  },
  chest: {
    common: 'Strikkegenser',
    rare: 'Julegenser',
    epic: 'Nordlysrustning',
    legendary: 'Julenissens frakk',
    mythic: 'Mecha-Abakuas Reaktorhjerne',
    celestial: 'Abakuas Evighetsbrystning',
  },
  legs: {
    common: 'Ullbukse',
    rare: 'Termobukse',
    epic: 'Isbrynjebukse',
    legendary: 'Julenissens bukse',
    mythic: 'Mecha-Abakuas Jernbein',
    celestial: 'Abakuas Stjernebukse',
  },
  feet: {
    common: 'Tøfler',
    rare: 'Vinterstøvler',
    epic: 'Snøfnugg-støvler',
    legendary: 'Julenissens støvler',
    mythic: 'Mecha-Abakuas Servostøvler',
    celestial: 'Abakuas Evighetsstøvler',
  },
};

const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.3,
  epic: 1.6,
  legendary: 2,
  mythic: 2.4,
  celestial: 2.8,
};
const LEVEL_PREFIX = [
  'Enkel',
  'Snødekt',
  'Frostskåret',
  'Isfjell',
  'Kanel',
  'Sammensatt',
  'Evig',
];
export const levelNamePrefix = (level: number) =>
  LEVEL_PREFIX[
    Math.max(0, Math.min(LEVEL_PREFIX.length - 1, Math.floor((level - 1) / 10)))
  ];
const BONUS_ROLLS: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  mythic: 4,
  celestial: 5,
};

export const itemClass = (item: Item): Cls | null =>
  item.type === 'charm'
    ? (item.cls ?? null)
    : item.type === 'weapon'
      ? ((Object.keys(CLASS_WEAPON) as Cls[]).find(
          (cls) => CLASS_WEAPON[cls] === item.wclass,
        ) ?? null)
      : null;

export const MAX_UPGRADE = 9;
const FIRST_RISKY_UPGRADE = 6;
export const canUpgrade = (item: Item) =>
  item.type !== 'charm' && (item.upgrade ?? 0) < MAX_UPGRADE;
const UPGRADE_BASE_COST: Record<Rarity, number> = {
  common: 10,
  rare: 20,
  epic: 40,
  legendary: 80,
  mythic: 160,
  celestial: 320,
};
const UPGRADE_RARITY_PENALTY: Record<Rarity, number> = {
  common: 0,
  rare: 2,
  epic: 4,
  legendary: 6,
  mythic: 9,
  celestial: 12,
};

export const FAIL_STACK_BONUS = 2;

export const upgradeCost = (item: Item) => {
  const level = item.level ?? 1;
  return Math.round(
    UPGRADE_BASE_COST[item.rarity] *
      (1 + level * 0.12 + level * level * 0.004) *
      ((item.upgrade ?? 0) + 1) ** 1.25,
  );
};

export const upgradeChance = (item: Item) =>
  Math.min(100, baseUpgradeChance(item) + FAIL_STACK_BONUS * (item.fails ?? 0));

export const baseUpgradeChance = (item: Item) => {
  const target = (item.upgrade ?? 0) + 1;
  if (target < FIRST_RISKY_UPGRADE) return 100;
  const base =
    80 -
    ((target - FIRST_RISKY_UPGRADE) / (MAX_UPGRADE - FIRST_RISKY_UPGRADE)) * 40;
  return Math.max(5, Math.round(base) - UPGRADE_RARITY_PENALTY[item.rarity]);
};

const UPGRADE_STAT_GAIN = 0.06;

export const statsAt = (item: Item, upgrade: number): ItemStats => {
  const base = item.base ?? item;
  const mult = 1 + UPGRADE_STAT_GAIN * upgrade;
  const grow = (value: number) =>
    value > 0 ? Math.max(value + upgrade, Math.round(value * mult)) : 0;
  return {
    atk: grow(base.atk),
    def: grow(base.def),
    hp: grow(base.hp),
    crit: grow(base.crit),
    haste: grow(base.haste),
  };
};

const refreshItemStats = (item: Item) => {
  if (!item.base) return;
  Object.assign(item, statsAt(item, item.upgrade ?? 0));
};

// Older saves already had the old compounding +10% stats applied.
export const normalizeItemUpgrade = (item: Item) => {
  if (!item.base) {
    const factor = Math.pow(1.1, item.upgrade ?? 0);
    item.base = {
      atk: Math.round(item.atk / factor),
      def: Math.round(item.def / factor),
      hp: Math.round(item.hp / factor),
      crit: Math.round(item.crit / factor),
      haste: Math.round(item.haste / factor),
    };
  }
  refreshItemStats(item);
};

export const applyUpgrade = (item: Item) => {
  if ((item.upgrade ?? 0) >= MAX_UPGRADE) return;
  normalizeItemUpgrade(item);
  item.upgrade = (item.upgrade ?? 0) + 1;
  refreshItemStats(item);
};

export const newId = () => Math.random().toString(36).slice(2, 12);

const rollStat = (base: number, rarity: Rarity) =>
  Math.max(1, Math.round(base * RARITY_MULT[rarity] * rand(0.85, 1.15)));

const addBonuses = (item: Item) => {
  for (let i = 0; i < BONUS_ROLLS[item.rarity]; i++) {
    const stat = pick(['atk', 'def', 'hp', 'crit', 'haste'] as const);
    const spread = rand(0.7, 1.3);
    if (stat === 'atk') item.atk += Math.round(1 + item.level * 0.4 * spread);
    if (stat === 'def') item.def += Math.round(1 + item.level * 0.2 * spread);
    if (stat === 'hp') item.hp += Math.round(5 + item.level * 2 * spread);
    if (stat === 'crit')
      item.crit += Math.round(rand(1, 3) * RARITY_MULT[item.rarity]);
    if (stat === 'haste')
      item.haste += Math.round(rand(2, 4) * RARITY_MULT[item.rarity]);
  }
  item.base = {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
  };
  return item;
};

export const gearLevel = (level: number) =>
  level < 5 ? 1 : Math.floor(level / 5) * 5;

export const makeWeapon = (
  wclass: WeaponClass,
  rarity: Rarity,
  rolledLevel = 1,
): Item => {
  const level = gearLevel(rolledLevel);
  return addBonuses({
    id: newId(),
    type: 'weapon',
    slot: 'weapon',
    wclass,
    rarity,
    level,
    upgrade: 0,
    name: `${levelNamePrefix(level)} ${WEAPON_NAMES[wclass][rarity]}`,
    atk: rollStat(3 + level * 2.4 + level * level * 0.012, rarity),
    def: 0,
    hp: 0,
    crit: 0,
    haste: 0,
  });
};

export const makeArmor = (
  slot: ArmorSlot,
  rarity: Rarity,
  rolledLevel = 1,
): Item => {
  const level = gearLevel(rolledLevel);
  return addBonuses({
    id: newId(),
    type: 'armor',
    slot,
    wclass: null,
    rarity,
    level,
    upgrade: 0,
    name: `${levelNamePrefix(level)} ${ARMOR_NAMES[slot][rarity]}`,
    atk: 0,
    def: rollStat(1 + level * 0.3 + level * level * 0.002, rarity),
    hp: rollStat(5 + level * 2.5 + level * level * 0.03, rarity),
    crit: 0,
    haste: 0,
  });
};

export type SetBonus = {
  pieces: number;
  atk?: number;
  def?: number;
  hp?: number;
  crit?: number;
  haste?: number;
  text: string;
};
export type SetDef = {
  id: SetId;
  name: string;
  rarity: Rarity;
  bonuses: SetBonus[];
  pieces: Record<ArmorSlot, string>;
};

const bandSet = (
  id: SetId,
  name: string,
  rarity: Rarity,
  bonuses: SetBonus[],
): SetDef => ({
  id,
  name,
  rarity,
  bonuses,
  pieces: {
    head: `${name} hjelm`,
    chest: `${name} bryst`,
    legs: `${name} bukse`,
    feet: `${name} støvler`,
  },
});

export const SETS: Record<SetId, SetDef> = {
  snofnugg: bandSet('snofnugg', 'Snøfnuggpansring', 'rare', [
    { pieces: 2, def: 6, hp: 50, text: '+6 forsvar, +50 liv' },
    { pieces: 4, atk: 6, haste: 4, text: '+6 angrep, +4% fart' },
  ]),
  vintervakt: bandSet('vintervakt', 'Vintervakt', 'epic', [
    { pieces: 2, def: 10, hp: 80, text: '+10 forsvar, +80 liv' },
    { pieces: 4, atk: 12, crit: 5, text: '+12 angrep, +5 teknikk' },
  ]),
  frostskog: bandSet('frostskog', 'Frostskogens vakt', 'epic', [
    { pieces: 2, atk: 14, text: '+14 angrep' },
    { pieces: 4, def: 14, crit: 8, text: '+14 forsvar, +8 teknikk' },
  ]),
  isfjell: bandSet('isfjell', 'Isfjellets panser', 'legendary', [
    { pieces: 2, def: 18, hp: 130, text: '+18 forsvar, +130 liv' },
    { pieces: 4, atk: 20, crit: 10, text: '+20 angrep, +10 teknikk' },
  ]),
  mekanisk: bandSet('mekanisk', 'Mekanisk kjerne', 'legendary', [
    { pieces: 2, haste: 8, text: '+8% angrepshastighet' },
    { pieces: 4, atk: 22, crit: 12, text: '+22 angrep, +12 teknikk' },
  ]),
  troll: bandSet('troll', 'Trollkongens panser', 'mythic', [
    { pieces: 2, def: 20, hp: 150, text: '+20 forsvar, +150 liv' },
    {
      pieces: 4,
      atk: 26,
      crit: 12,
      haste: 6,
      text: '+26 angrep, +12 teknikk, +6% fart',
    },
  ]),
  evig: bandSet('evig', 'Evig vinter', 'celestial', [
    { pieces: 2, atk: 24, text: '+24 angrep' },
    {
      pieces: 4,
      def: 24,
      hp: 200,
      crit: 14,
      text: '+24 forsvar, +200 liv, +14 teknikk',
    },
  ]),
};

export const makeSetItem = (setId: SetId, slot: ArmorSlot, level: number) => {
  const def = SETS[setId];
  const item = makeArmor(slot, def.rarity, level);
  item.name = def.pieces[slot];
  item.set = setId;
  return item;
};

export const setPieceCount = (items: (Item | null)[], setId: SetId) =>
  items.filter((item) => item?.set === setId).length;

const LEVEL_SETS: SetId[] = [
  'snofnugg',
  'vintervakt',
  'frostskog',
  'isfjell',
  'mekanisk',
  'troll',
  'evig',
];
export const setForLevel = (level: number): SetId =>
  LEVEL_SETS[
    Math.max(0, Math.min(LEVEL_SETS.length - 1, Math.floor((level - 1) / 10)))
  ];

export const vendorBuyPrice = (item: Item) =>
  Math.max(
    1,
    Math.round(
      (10 + item.level * 3 + item.level * item.level * 0.08) *
        (item.rarity === 'rare' ? 1.8 : 1) *
        (1 + (item.upgrade ?? 0) * 0.2),
    ),
  );

export const vendorSellPrice = (item: Item) =>
  Math.max(1, Math.round(vendorBuyPrice(item) * 0.35));

export const makeVendorStock = (
  level: number,
  cls: Cls,
  role: VillagerRole,
) => {
  const offsets = [0, 0, -2, 2, -4, 0, 4, -2];
  return offsets.map((offset, i) => {
    const itemLevel = Math.max(1, Math.min(MAX_LEVEL, level + offset));
    const rarity: Rarity = i % 3 === 0 ? 'rare' : 'common';
    if (role === 'weapons' || (role === 'general' && i < 3))
      return makeWeapon(CLASS_WEAPON[cls], rarity, itemLevel);
    return makeArmor(pick(ARMOR_SLOTS), rarity, itemLevel);
  });
};

export const activeSetBonuses = (items: (Item | null)[]) => {
  const result = { atk: 0, def: 0, hp: 0, crit: 0, haste: 0 };
  (Object.keys(SETS) as SetId[]).forEach((setId) => {
    const count = setPieceCount(items, setId);
    SETS[setId].bonuses.forEach((bonus) => {
      if (count < bonus.pieces) return;
      result.atk += bonus.atk ?? 0;
      result.def += bonus.def ?? 0;
      result.hp += bonus.hp ?? 0;
      result.crit += bonus.crit ?? 0;
      result.haste += bonus.haste ?? 0;
    });
  });
  return result;
};

const lootOdds = (level: number): [Rarity, number][] => {
  const t = Math.max(0, Math.min(1, (level - 1) / (MAX_LEVEL - 1)));
  return [
    ['common', Math.max(6, 80 - t * 72)],
    ['rare', 18 + t * 12],
    ['epic', 2 + t * 28],
    ['legendary', t * 30],
    ['mythic', Math.max(0, (t - 0.35) * 26)],
    ['celestial', Math.max(0, (t - 0.7) * 18)],
  ];
};

const pickRarity = (odds: [Rarity, number][]) => {
  let roll = Math.random() * odds.reduce((sum, [, w]) => sum + w, 0);
  for (const [rarity, weight] of odds) {
    roll -= weight;
    if (roll < 0) return rarity;
  }
  return odds[0][0];
};

const anyWeaponClass = () => pick(Object.values(CLASS_WEAPON));

export const rollMobLoot = (mobLevel: number) => {
  if (Math.random() < 0.03)
    return makeSetItem(setForLevel(mobLevel), pick(ARMOR_SLOTS), mobLevel);
  const rarity = pickRarity(lootOdds(mobLevel));
  return Math.random() < 0.4
    ? makeWeapon(anyWeaponClass(), rarity, mobLevel)
    : makeArmor(pick(ARMOR_SLOTS), rarity, mobLevel);
};

const CHARMS: {
  cls: Cls;
  name: string;
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
}[] = [
  {
    cls: 'tank',
    name: 'Nissens julestjerne',
    atk: 0,
    def: 12,
    hp: 160,
    crit: 0,
    haste: 0,
  },
  {
    cls: 'healer',
    name: 'Engleklokke',
    atk: 12,
    def: 0,
    hp: 60,
    crit: 0,
    haste: 12,
  },
  {
    cls: 'damage',
    name: 'Rudolfs røde nese',
    atk: 6,
    def: 0,
    hp: 0,
    crit: 14,
    haste: 8,
  },
];

export const CHARM_DROP_MOB = 0.015;
export const CHARM_DROP_BOSS = 0.2;
export const CHARM_BREAK = 0.5;

export const makeCharm = (rolledLevel: number): Item => {
  const level = gearLevel(rolledLevel);
  const charm = pick(CHARMS);
  const scale = (value: number) =>
    value ? Math.round(value * (0.5 + level / 20) * rand(0.85, 1.15)) : 0;
  return addBonuses({
    id: newId(),
    type: 'charm',
    slot: 'charm',
    wclass: null,
    cls: charm.cls,
    rarity: 'legendary',
    level,
    upgrade: 0,
    name: charm.name,
    atk: scale(charm.atk),
    def: scale(charm.def),
    hp: scale(charm.hp),
    crit: scale(charm.crit),
    haste: scale(charm.haste),
  });
};

export const rollBossLoot = (kind: RaidKind, first: boolean) => {
  const dragon = isDragonRaid(kind);
  const level = dragon
    ? VINTERDRAGEN.level
    : kind === 'mecha'
      ? 45
      : kind === 'troll'
        ? 55
        : BOSS.level;
  const setId = setForLevel(level);
  const rarity =
    kind === 'dragon20'
      ? 'celestial'
      : dragon || kind === 'mecha' || kind === 'troll'
        ? 'mythic'
        : 'legendary';
  const items: Item[] = [
    makeSetItem(setId, pick(ARMOR_SLOTS), level),
    makeWeapon(anyWeaponClass(), rarity, level),
  ];
  if (first || Math.random() < 0.35)
    items.push(makeSetItem(setId, pick(ARMOR_SLOTS), level));
  return items;
};

export const MOB_TYPES: Record<
  MobKind,
  { name: string; hp: number; dmg: number; speed: number }
> = {
  snomann: { name: 'Sint snømann', hp: 70, dmg: 9, speed: 90 },
  pepperkake: { name: 'Pepperkakemann', hp: 140, dmg: 12, speed: 120 },
  isnisse: { name: 'Isnisse', hp: 190, dmg: 16, speed: 135 },
  soldat: { name: 'Pepperkakesoldat', hp: 260, dmg: 15, speed: 125 },
  frostvarg: { name: 'Frostvarg', hp: 230, dmg: 18, speed: 145 },
  julegolem: { name: 'Julegolem', hp: 420, dmg: 24, speed: 85 },
  mekadrone: { name: 'Mechadrone', hp: 300, dmg: 20, speed: 140 },
  troll: { name: 'Troll', hp: 520, dmg: 28, speed: 80 },
  trollunge: { name: 'Trollunge', hp: 260, dmg: 20, speed: 135 },
  nordlys: { name: 'Nordlysvesen', hp: 260, dmg: 22, speed: 160 },
};

export const mobXp = (mobLevel: number, playerLevel: number) => {
  const diff = Math.max(-25, Math.min(15, mobLevel - playerLevel));
  return Math.max(1, Math.round((16 + 9 * mobLevel) * Math.pow(1.06, diff)));
};

export const mobGold = (level: number): [number, number] => {
  const base = Math.round(2 + 1.2 * level + 0.035 * level * level);
  return [base, Math.round(base * 1.6)];
};

export const mobStats = (kind: MobKind, level: number) => {
  const t = level - 1;
  return {
    hp: Math.round(MOB_TYPES[kind].hp * (1 + 0.62 * t + 0.012 * t * t)),
    dmg: MOB_TYPES[kind].dmg * (1 + 0.42 * t + 0.007 * t * t),
    xp: mobXp(level, level),
    gold: mobGold(level),
  };
};

type Vec2 = { x: number; y: number };

export type Region = {
  id: RegionId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  safe: boolean;
  levels: [number, number] | null;
  /** The side you walk in from; mobs get stronger the further in you go */
  entry: 'w' | 'n' | 's';
  ground: string;
  accent: string;
  decor:
    | 'town'
    | 'trees'
    | 'hills'
    | 'marsh'
    | 'mountain'
    | 'candy'
    | 'shadow'
    | 'aurora'
    | 'cave'
    | 'peak';
  /** Which mob lives where, as a share of the way in */
  mobs: { kind: MobKind; from: number; to: number }[];
};

const region = (
  id: RegionId,
  name: string,
  rect: [number, number, number, number],
  levels: [number, number],
  entry: Region['entry'],
  decor: Region['decor'],
  ground: string,
  accent: string,
  mobs: Region['mobs'],
): Region => {
  const [x, y, w, h] = rect;
  return {
    id,
    name,
    x,
    y,
    w,
    h,
    safe: false,
    levels,
    entry,
    ground,
    accent,
    decor,
    mobs,
  };
};

export const REGIONS: Region[] = [
  {
    id: 'town',
    name: 'Julebyen',
    ...TOWN,
    safe: true,
    levels: null,
    entry: 'w',
    ground: '#c9c2b8',
    accent: '#b8b0a4',
    decor: 'town',
    mobs: [],
  },
  region(
    'skog',
    'Juleskogen',
    [1300, 3100, 2800, 1700],
    [1, 10],
    'w',
    'trees',
    '#eef3f8',
    '#dbe5ef',
    [
      { kind: 'snomann', from: 0, to: 0.55 },
      { kind: 'pepperkake', from: 0.55, to: 1 },
    ],
  ),
  region(
    'hauger',
    'Snøhaugene',
    [1500, 800, 2600, 2300],
    [10, 20],
    's',
    'hills',
    '#f1f5fa',
    '#d5e2ee',
    [
      { kind: 'pepperkake', from: 0, to: 0.45 },
      { kind: 'frostvarg', from: 0.45, to: 1 },
    ],
  ),
  region(
    'myra',
    'Frostmyra',
    [1500, 4800, 2600, 2300],
    [10, 20],
    'n',
    'marsh',
    '#e4eef4',
    '#c3d8e4',
    [
      { kind: 'isnisse', from: 0, to: 0.55 },
      { kind: 'soldat', from: 0.55, to: 1 },
    ],
  ),
  region(
    'fjell',
    'Frostfjellene',
    [4100, 300, 3000, 2600],
    [20, 34],
    'w',
    'mountain',
    '#e3edf7',
    '#b7cfe2',
    [
      { kind: 'frostvarg', from: 0, to: 0.5 },
      { kind: 'julegolem', from: 0.5, to: 1 },
    ],
  ),
  region(
    'dalen',
    'Pepperkakedalen',
    [4100, 5000, 3000, 2600],
    [20, 34],
    'w',
    'candy',
    '#f3ebe3',
    '#e2cdb8',
    [
      { kind: 'soldat', from: 0, to: 0.5 },
      { kind: 'mekadrone', from: 0.5, to: 1 },
    ],
  ),
  region(
    'troll',
    'Trollskogen',
    [5300, 2900, 2600, 2100],
    [34, 48],
    'w',
    'shadow',
    '#a9bda3',
    '#8ea686',
    [
      { kind: 'trollunge', from: 0, to: 0.5 },
      { kind: 'troll', from: 0.5, to: 1 },
    ],
  ),
  region(
    'nordlys',
    'Nordlysplatået',
    [7100, 300, 2800, 2600],
    [48, 60],
    'w',
    'aurora',
    '#dce8f5',
    '#b9d2e9',
    [
      { kind: 'nordlys', from: 0, to: 0.6 },
      { kind: 'frostvarg', from: 0.6, to: 1 },
    ],
  ),
  region(
    'grotter',
    'Isgrottene',
    [7100, 5000, 2800, 2600],
    [48, 60],
    'w',
    'cave',
    '#9c98ad',
    '#857f9b',
    [
      { kind: 'julegolem', from: 0, to: 0.5 },
      { kind: 'troll', from: 0.5, to: 1 },
    ],
  ),
  region(
    'tinde',
    'Abakuas tinde',
    [7900, 2900, 2600, 2100],
    [60, 70],
    'w',
    'peak',
    '#cfd2dd',
    '#b3b8c8',
    [
      { kind: 'mekadrone', from: 0, to: 0.5 },
      { kind: 'julegolem', from: 0.5, to: 1 },
    ],
  ),
];

export const regionById = (id: RegionId) =>
  REGIONS.find((r) => r.id === id) ?? REGIONS[0];

/** How far into a region a point is, from 0 at the entrance to 1 at the far end */
export const regionDepth = (r: Region, x: number, y: number) => {
  const t =
    r.entry === 'w'
      ? (x - r.x) / r.w
      : r.entry === 'n'
        ? (y - r.y) / r.h
        : 1 - (y - r.y) / r.h;
  return Math.max(0, Math.min(1, t));
};

export const levelAt = (r: Region, x: number, y: number) => {
  if (!r.levels) return 1;
  const [lo, hi] = r.levels;
  return Math.round(lo + (hi - lo) * regionDepth(r, x, y));
};

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// Bends every border so no area is a box, but stays straight next to the town
const warpScale = (x: number, y: number) => {
  const dx = Math.max(TOWN.x - x, 0, x - (TOWN.x + TOWN.w));
  const dy = Math.max(TOWN.y - y, 0, y - (TOWN.y + TOWN.h));
  return smooth((Math.hypot(dx, dy) - 150) / 450);
};

const warpX = (x: number, y: number) =>
  warpScale(x, y) *
  (130 * Math.sin(y * 0.0021 + 1.3) + 60 * Math.sin(y * 0.0067 + 0.4));

const warpY = (x: number, y: number) =>
  warpScale(x, y) *
  (130 * Math.sin(x * 0.0019 + 2.2) + 60 * Math.sin(x * 0.0071 + 5.1));

const inBox = (r: Region, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

const owner = (x: number, y: number): Region | null => {
  const town = REGIONS[0];
  if (inBox(town, x, y)) return town;
  const wx = x + warpX(x, y);
  const wy = y + warpY(x, y);
  return REGIONS.find((r) => !r.safe && inBox(r, wx, wy)) ?? null;
};

export const insideShape = (r: Region, x: number, y: number) =>
  owner(x, y) === r;

/** Where two regions meet, with a few crossings if a river, ridge or woods is in the way */
export const PORTALS: { a: RegionId; b: RegionId; x: number; y: number }[] =
  REGIONS.flatMap((a, i) =>
    REGIONS.slice(i + 1).flatMap((b) => {
      const spots = (from: number, to: number) => {
        const length = to - from;
        if (length < 300) return [];
        return (length > 1700 ? [0.3, 0.72] : [0.5]).map(
          (t) => from + length * t,
        );
      };
      if (a.x + a.w === b.x || b.x + b.w === a.x) {
        const edge = a.x + a.w === b.x ? b.x : a.x;
        return spots(Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)).map(
          (y) => ({ a: a.id, b: b.id, x: edge - warpX(edge, y), y }),
        );
      }
      if (a.y + a.h === b.y || b.y + b.h === a.y) {
        const edge = a.y + a.h === b.y ? b.y : a.y;
        return spots(Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)).map(
          (x) => ({ a: a.id, b: b.id, x, y: edge - warpY(x, edge) }),
        );
      }
      return [];
    }),
  );

export type BarrierKind = 'river' | 'ridge' | 'woods';

const BARRIERS: Partial<Record<string, BarrierKind>> = {
  'skog|hauger': 'woods',
  'skog|myra': 'river',
  'hauger|fjell': 'ridge',
  'myra|dalen': 'river',
  'fjell|troll': 'ridge',
  'dalen|troll': 'woods',
  'troll|grotter': 'ridge',
  'fjell|nordlys': 'ridge',
  'dalen|grotter': 'river',
};

const barrierFor = (a: RegionId, b: RegionId) =>
  BARRIERS[`${a}|${b}`] ?? BARRIERS[`${b}|${a}`];

export const bridgeAt = (p: { a: RegionId; b: RegionId }) =>
  barrierFor(p.a, p.b) === 'river';

const barrierObstacles = (a: Region, b: Region) => {
  const kind = barrierFor(a.id, b.id);
  if (!kind) return [];
  const gaps = PORTALS.filter(
    (p) => (p.a === a.id && p.b === b.id) || (p.a === b.id && p.b === a.id),
  );
  const list: { x: number; y: number; r: number; kind: BarrierKind }[] = [];
  const push = (x: number, y: number) => {
    if (gaps.some((g) => Math.hypot(g.x - x, g.y - y) < 190)) return;
    list.push({ x, y, r: kind === 'river' ? 70 : 62, kind });
  };
  if (a.x + a.w === b.x || b.x + b.w === a.x) {
    const edge = a.x + a.w === b.x ? b.x : a.x;
    const top = Math.max(a.y, b.y);
    const bottom = Math.min(a.y + a.h, b.y + b.h);
    for (let y = top - 40; y <= bottom + 40; y += 60)
      push(edge - warpX(edge, y), y);
  } else if (a.y + a.h === b.y || b.y + b.h === a.y) {
    const edge = a.y + a.h === b.y ? b.y : a.y;
    const left = Math.max(a.x, b.x);
    const right = Math.min(a.x + a.w, b.x + b.w);
    for (let x = left - 40; x <= right + 40; x += 60)
      push(x, edge - warpY(x, edge));
  }
  return list;
};

const outlineCache = new Map<RegionId, Vec2[]>();

/** The edge of a region's ground, traced outwards from the middle */
export const regionOutline = (r: Region): Vec2[] => {
  const cached = outlineCache.get(r.id);
  if (cached) return cached;
  const c = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const reach = Math.hypot(r.w, r.h);
  const points = Array.from({ length: 240 }, (_, i) => {
    const a = (i / 240) * Math.PI * 2;
    let lo = 0;
    let hi = reach;
    for (let k = 0; k < 14; k++) {
      const mid = (lo + hi) / 2;
      if (insideShape(r, c.x + Math.cos(a) * mid, c.y + Math.sin(a) * mid))
        lo = mid;
      else hi = mid;
    }
    return { x: c.x + Math.cos(a) * lo, y: c.y + Math.sin(a) * lo };
  });
  outlineCache.set(r.id, points);
  return points;
};

export const neighbours = (id: RegionId) =>
  PORTALS.filter((p) => p.a === id || p.b === id).map((p) =>
    p.a === id ? p.b : p.a,
  );

const center = (r: Region) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Paths from every opening of a region to its middle */
export const ROADS: { region: RegionId; from: Vec2; to: Vec2 }[] =
  REGIONS.flatMap((r) =>
    PORTALS.filter((p) => p.a === r.id || p.b === r.id).map((p) => ({
      region: r.id,
      from: { x: p.x, y: p.y },
      to: center(r),
    })),
  );

const segmentDistance = (p: Vec2, a: Vec2, b: Vec2) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len
    ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

export const nearRoad = (r: Region, p: Vec2, margin: number) =>
  ROADS.some(
    (road) =>
      road.region === r.id && segmentDistance(p, road.from, road.to) < margin,
  );

export type GateDef = {
  id: string;
  region: RegionId;
  guardianName: string;
  spawn: { x: number; y: number };
  kind: MobKind;
  level: number;
  hp: number;
};

export const GATES: GateDef[] = [
  {
    id: 'vakt-troll',
    region: 'troll',
    guardianName: 'Skogvokteren',
    spawn: { x: 6200, y: 3950 },
    kind: 'troll',
    level: 42,
    hp: 40000,
  },
  {
    id: 'vakt-nordlys',
    region: 'nordlys',
    guardianName: 'Nordlysvokteren',
    spawn: { x: 7500, y: 1600 },
    kind: 'nordlys',
    level: 54,
    hp: 70000,
  },
  {
    id: 'vakt-grotter',
    region: 'grotter',
    guardianName: 'Grottevokteren',
    spawn: { x: 7500, y: 6300 },
    kind: 'julegolem',
    level: 54,
    hp: 70000,
  },
  {
    id: 'vakt-tinde',
    region: 'tinde',
    guardianName: 'Tindevokteren',
    spawn: { x: 8300, y: 3950 },
    kind: 'julegolem',
    level: 66,
    hp: 120000,
  },
];

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export type Obstacle = { x: number; y: number; r: number; kind?: BarrierKind };

const OBSTACLE_SIZE: Record<Region['decor'], [number, number, number]> = {
  town: [0, 0, 0],
  trees: [24, 50, 100],
  hills: [16, 70, 130],
  marsh: [24, 70, 160],
  mountain: [34, 80, 180],
  candy: [26, 40, 85],
  shadow: [38, 60, 120],
  aurora: [24, 40, 95],
  cave: [32, 50, 130],
  peak: [34, 80, 170],
};

const obstacleCache = new Map<RegionId, Obstacle[]>();

/** Rocks, lakes and thickets you cannot walk through, the same for every player */
export const obstaclesIn = (id: RegionId): Obstacle[] => {
  const cached = obstacleCache.get(id);
  if (cached) return cached;
  const index = REGIONS.findIndex((r) => r.id === id);
  const r = REGIONS[index];
  {
    const [count, min, max] = OBSTACLE_SIZE[r.decor];
    const random = seeded(index * 7919 + 17);
    const keepClear: Vec2[] = [
      ...GATES.filter((g) => g.region === r.id).map((g) => g.spawn),
      ...BAM_TYPES.filter((b) => b.region === r.id).flatMap((b) => b.lairs),
    ];
    const list: Obstacle[] = [];
    for (let tries = 0; list.length < count && tries < count * 20; tries++) {
      const radius = min + random() * (max - min);
      const spot = {
        x: r.x + radius + 60 + random() * (r.w - 2 * radius - 120),
        y: r.y + radius + 60 + random() * (r.h - 2 * radius - 120),
      };
      if (!insideShape(r, spot.x, spot.y)) continue;
      if (nearRoad(r, spot, radius + 110)) continue;
      if (
        keepClear.some(
          (p) => Math.hypot(p.x - spot.x, p.y - spot.y) < radius + 250,
        )
      )
        continue;
      if (
        list.some(
          (o) => Math.hypot(o.x - spot.x, o.y - spot.y) < o.r + radius + 40,
        )
      )
        continue;
      list.push({ ...spot, r: radius });
    }
    REGIONS.forEach((other) => {
      if (other !== r) list.push(...barrierObstacles(r, other));
    });
    obstacleCache.set(id, list);
    return list;
  }
};

export const regionAt = (x: number, y: number): Region =>
  owner(x, y) ?? REGIONS[0];

const insideRegion = (x: number, y: number) => owner(x, y) !== null;

export const isBlocked = (x: number, y: number) =>
  obstaclesIn(regionAt(x, y).id).some(
    (o) => Math.hypot(o.x - x, o.y - y) < o.r,
  );

export const isWalkable = (x: number, y: number) =>
  insideRegion(x, y) && !isBlocked(x, y);

export const isTown = (x: number, y: number) => regionAt(x, y).safe;

export const respawnPoint = (x: number, y: number) => {
  const r = regionAt(x, y);
  const floor = r.levels?.[0] ?? 0;
  const entrances = PORTALS.filter((p) => {
    if (p.a !== r.id && p.b !== r.id) return false;
    const other = regionById(p.a === r.id ? p.b : p.a);
    return (other.levels?.[0] ?? 0) < floor;
  });
  if (!entrances.length) return SPAWN;
  return entrances.reduce((best, p) =>
    Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y)
      ? p
      : best,
  );
};

export const randomSpotInRegion = (r: Region) => {
  for (let i = 0; i < 40; i++) {
    const spot = {
      x: r.x + 100 + Math.random() * (r.w - 200),
      y: r.y + 100 + Math.random() * (r.h - 200),
    };
    if (isWalkable(spot.x, spot.y)) return spot;
  }
  return center(r);
};

const MOB_SPACING = 380;

export type MobSpawn = { kind: MobKind; lvl: number; x: number; y: number };

const spawnCache = new Map<RegionId, MobSpawn[]>();

/** Fixed mob camps, spread out so you can fight one or two at a time */
export const mobSpawns = (id: RegionId): MobSpawn[] => {
  const cached = spawnCache.get(id);
  if (cached) return cached;
  const index = REGIONS.findIndex((r) => r.id === id);
  const r = REGIONS[index];
  const lairs = BAM_TYPES.flatMap((b) => b.lairs);
  {
    const random = seeded(index * 104729 + 3);
    const spawns: MobSpawn[] = [];
    spawnCache.set(id, spawns);
    if (!r.mobs.length) return spawns;
    for (let y = r.y + 160; y < r.y + r.h - 120; y += MOB_SPACING) {
      for (let x = r.x + 160; x < r.x + r.w - 120; x += MOB_SPACING) {
        const spot = {
          x: x + (random() - 0.5) * 160,
          y: y + (random() - 0.5) * 160,
        };
        if (!isWalkable(spot.x, spot.y) || nearRoad(r, spot, 90)) continue;
        if (
          GATES.some(
            (g) => Math.hypot(g.spawn.x - spot.x, g.spawn.y - spot.y) < 300,
          )
        )
          continue;
        if (lairs.some((l) => Math.hypot(l.x - spot.x, l.y - spot.y) < 350))
          continue;
        if (PORTALS.some((p) => Math.hypot(p.x - spot.x, p.y - spot.y) < 280))
          continue;
        const depth = regionDepth(r, spot.x, spot.y);
        const kind =
          r.mobs.find((m) => depth >= m.from && depth <= m.to)?.kind ??
          r.mobs[0].kind;
        spawns.push({ kind, lvl: levelAt(r, spot.x, spot.y), ...spot });
      }
    }
    spawnCache.set(id, spawns);
    return spawns;
  }
};

export type BamDef = {
  id: string;
  name: string;
  region: RegionId;
  level: number;
  hp: number;
  dmg: number;
  speed: number;
  radius: number;
  respawn: number;
  color: string;
  /** Fixed places in its biome where it can appear */
  lairs: Vec2[];
};

export const BAM_PVP_RADIUS = 900;

export const BAM_TYPES: BamDef[] = [
  {
    id: 'frostbjorn',
    name: 'Frostbjørnen',
    region: 'fjell',
    level: 30,
    hp: 240000,
    dmg: 1000,
    speed: 105,
    radius: 900,
    respawn: 600,
    color: '#8fd4ff',
    lairs: [
      { x: 4900, y: 900 },
      { x: 6400, y: 800 },
      { x: 6300, y: 2200 },
    ],
  },
  {
    id: 'pepperkakekonge',
    name: 'Pepperkakekongen',
    region: 'dalen',
    level: 32,
    hp: 300000,
    dmg: 1100,
    speed: 95,
    radius: 900,
    respawn: 720,
    color: '#c97a3a',
    lairs: [
      { x: 4900, y: 7000 },
      { x: 6300, y: 7000 },
      { x: 6400, y: 5700 },
    ],
  },
  {
    id: 'isdrage',
    name: 'Isdragen',
    region: 'grotter',
    level: 56,
    hp: 900000,
    dmg: 2900,
    speed: 110,
    radius: 900,
    respawn: 840,
    color: '#7ad7ff',
    lairs: [
      { x: 8200, y: 6900 },
      { x: 9300, y: 6200 },
      { x: 8800, y: 5500 },
    ],
  },
  {
    id: 'nordlysjotnen',
    name: 'Nordlysjotnen',
    region: 'tinde',
    level: 68,
    hp: 1600000,
    dmg: 4500,
    speed: 90,
    radius: 900,
    respawn: 900,
    color: '#b46bff',
    lairs: [
      { x: 9200, y: 3300 },
      { x: 9800, y: 4500 },
      { x: 9000, y: 4600 },
    ],
  },
];

export const SHIELD_RARITY_BONUS: Record<Rarity, number> = {
  common: 0,
  rare: 2,
  epic: 4,
  legendary: 7,
  mythic: 10,
  celestial: 14,
};

export const shieldPower = (shield: Item | null) => {
  if (!shield || shield.wclass !== 'shield') return 0;
  return (
    shield.level +
    (shield.upgrade ?? 0) * 2 +
    SHIELD_RARITY_BONUS[shield.rarity]
  );
};

export const blockReduction = (
  shield: Item | null,
  attackerLevel: number,
  damage: number,
) => {
  const power = shieldPower(shield);
  if (power <= 0) return 0;
  const attack = attackerLevel + damage / 40;
  const ratio = power / (power + attack);
  return Math.max(0, Math.min(0.92, 0.08 + 0.95 * ratio));
};

const angleDiff = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;

export const isBackAttack = (
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  targetAng: number,
) =>
  Math.abs(angleDiff(Math.atan2(ay - ty, ax - tx), targetAng + Math.PI)) <
  Math.PI / 3;

export const BACK_CRIT_CHANCE = 20;
export const BACK_CRIT_MULT = 1.8;
export const PERFECT_BLOCK_WINDOW = 0.2;

export const BOSS = {
  name: 'Ond Abakua',
  level: 30,
  hp: 140000,
  dmgScale: 5,
  speed: 115,
  timeLimit: 360,
  mechanics: [0.7, 0.35],
  enrageAt: 0.25,
  shrinks: [
    [0.8, 440],
    [0.6, 360],
    [0.3, 280],
  ] as [number, number][],
};

export const MECHA = {
  name: 'Mecha-Abakua',
  level: 50,
  hp: 180000,
  dmgScale: 11,
  speed: 120,
  timeLimit: 540,
  maxPlayers: 6,
  turretHp: 3000,
  coreHp: 8000,
  splitHp: 9000,
  mechanics: [0.7, 0.4],
};

export const TROLL = {
  name: 'Trollkongen',
  level: 52,
  hp: 420000,
  dmgScale: 8.5,
  speed: 90,
  timeLimit: 600,
  maxPlayers: 5,
  totemHp: 5000,
  mechanics: [0.7, 0.4],
};

export const VINTERDRAGEN = {
  name: 'Vinterdragen',
  level: 80,
  hp6: 3_200_000,
  hp20: 12_000_000,
  dragonHp6: 260_000,
  dragonHp20: 1_100_000,
  sealHp6: 90_000,
  sealHp20: 380_000,
  dmgScale6: 26,
  dmgScale20: 30,
  timeLimit6: 720,
  timeLimit20: 900,
};

export const DRAGONS: Record<
  DragonKind,
  { name: string; body: string; wing: string; accent: string }
> = {
  frost: {
    name: 'Frostdragen',
    body: '#d8f6ff',
    wing: '#7fd8ff',
    accent: '#4fa3ff',
  },
  ember: {
    name: 'Emberdragen',
    body: '#ffb38a',
    wing: '#ff7043',
    accent: '#ffd54f',
  },
  storm: {
    name: 'Stormdragen',
    body: '#c9b6ff',
    wing: '#8e6bff',
    accent: '#f2c94c',
  },
  aurora: {
    name: 'Nordlysdragen',
    body: '#b8ffdf',
    wing: '#5fe0c0',
    accent: '#ff8fe0',
  },
};

export const DRAGON_POSITIONS: Record<DragonKind, { x: number; y: number }> = {
  frost: { x: ARENA.x - 360, y: ARENA.y - 250 },
  ember: { x: ARENA.x + 360, y: ARENA.y - 250 },
  storm: { x: ARENA.x - 360, y: ARENA.y + 250 },
  aurora: { x: ARENA.x + 360, y: ARENA.y + 250 },
};

export const SEAL_POSITIONS: Record<DragonKind, { x: number; y: number }> = {
  frost: { x: ARENA.x - 220, y: ARENA.y - 160 },
  ember: { x: ARENA.x + 220, y: ARENA.y - 160 },
  storm: { x: ARENA.x - 220, y: ARENA.y + 160 },
  aurora: { x: ARENA.x + 220, y: ARENA.y + 160 },
};

export const COVER_POSITIONS = [
  { x: ARENA.x - 380, y: ARENA.y },
  { x: ARENA.x + 380, y: ARENA.y },
  { x: ARENA.x, y: ARENA.y - 380 },
  { x: ARENA.x, y: ARENA.y + 380 },
  { x: ARENA.x - 260, y: ARENA.y + 340 },
  { x: ARENA.x + 260, y: ARENA.y - 340 },
];

export const isDragonRaid = (kind: RaidKind) =>
  kind === 'dragon6' || kind === 'dragon20';

export const RAID_DEFS: Record<
  RaidKind,
  {
    name: string;
    level: number;
    recommended: [number, number];
    maxPlayers: number;
    timeLimit: number;
    hp: number;
  }
> = {
  abakua: {
    name: BOSS.name,
    level: BOSS.level,
    recommended: [10, 20],
    maxPlayers: 4,
    timeLimit: BOSS.timeLimit,
    hp: BOSS.hp,
  },
  mecha: {
    name: MECHA.name,
    level: MECHA.level,
    recommended: [25, 40],
    maxPlayers: MECHA.maxPlayers,
    timeLimit: MECHA.timeLimit,
    hp: MECHA.hp,
  },
  troll: {
    name: TROLL.name,
    level: TROLL.level,
    recommended: [35, 55],
    maxPlayers: TROLL.maxPlayers,
    timeLimit: TROLL.timeLimit,
    hp: TROLL.hp,
  },
  dragon6: {
    name: VINTERDRAGEN.name,
    level: VINTERDRAGEN.level,
    recommended: [60, 70],
    maxPlayers: 6,
    timeLimit: VINTERDRAGEN.timeLimit6,
    hp: VINTERDRAGEN.hp6,
  },
  dragon20: {
    name: VINTERDRAGEN.name,
    level: VINTERDRAGEN.level,
    recommended: [60, 70],
    maxPlayers: 20,
    timeLimit: VINTERDRAGEN.timeLimit20,
    hp: VINTERDRAGEN.hp20,
  },
};
