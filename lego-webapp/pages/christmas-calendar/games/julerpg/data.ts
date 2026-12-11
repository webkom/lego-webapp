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
  | 'kanel'
  | 'mekanisk'
  | 'evig';
export type RegionId =
  | 'town'
  | 'skog'
  | 'vest'
  | 'nord'
  | 'sor'
  | 'nordost'
  | 'sorost'
  | 'nordvest'
  | 'sorvest';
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

export const OVERWORLD = { w: 15400, h: 1800 };
export const TOWN = { x: 120, y: 620, w: 700, h: 600 };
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
export const SPAWN = { x: 470, y: 920 };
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
export const DODGE_CD = 1.6;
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

const UPGRADE_STAT_GAIN = 0.02;

export const statsAt = (item: Item, upgrade: number): ItemStats => {
  const base = item.base ?? item;
  const mult = 1 + UPGRADE_STAT_GAIN * upgrade;
  const grow = (value: number) =>
    value > 0 && mult > 1
      ? Math.max(value + 1, Math.round(value * mult))
      : Math.round(value * mult);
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

const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

const pick = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];

const rollStat = (base: number, rarity: Rarity) =>
  Math.max(1, Math.round(base * RARITY_MULT[rarity] * between(0.85, 1.15)));

const addBonuses = (item: Item) => {
  for (let i = 0; i < BONUS_ROLLS[item.rarity]; i++) {
    const stat = pick(['atk', 'def', 'hp', 'crit', 'haste'] as const);
    const spread = between(0.7, 1.3);
    if (stat === 'atk') item.atk += Math.round(1 + item.level * 0.4 * spread);
    if (stat === 'def') item.def += Math.round(1 + item.level * 0.2 * spread);
    if (stat === 'hp') item.hp += Math.round(5 + item.level * 2 * spread);
    if (stat === 'crit')
      item.crit += Math.round(between(1, 3) * RARITY_MULT[item.rarity]);
    if (stat === 'haste')
      item.haste += Math.round(between(2, 4) * RARITY_MULT[item.rarity]);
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

export const makeWeapon = (
  wclass: WeaponClass,
  rarity: Rarity,
  level = 1,
): Item =>
  addBonuses({
    id: newId(),
    type: 'weapon',
    slot: 'weapon',
    wclass,
    rarity,
    level,
    upgrade: 0,
    name: `${levelNamePrefix(level)} ${WEAPON_NAMES[wclass][rarity]}`,
    atk: rollStat(3 + level * 0.9 + level * level * 0.012, rarity),
    def: 0,
    hp: 0,
    crit: 0,
    haste: 0,
  });

export const makeArmor = (slot: ArmorSlot, rarity: Rarity, level = 1): Item =>
  addBonuses({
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
  kanel: bandSet('kanel', 'Kanelridderens sett', 'legendary', [
    { pieces: 2, haste: 8, text: '+8% angrepshastighet' },
    { pieces: 4, atk: 22, crit: 12, text: '+22 angrep, +12 teknikk' },
  ]),
  mekanisk: bandSet('mekanisk', 'Mechanisk kjerne', 'mythic', [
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
  'kanel',
  'mekanisk',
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

export const makeCharm = (level: number): Item => {
  const charm = pick(CHARMS);
  const scale = (value: number) =>
    value ? Math.round(value * (0.5 + level / 20) * between(0.85, 1.15)) : 0;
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
      ? 50
      : kind === 'troll'
        ? TROLL.level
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

export type Region = {
  id: RegionId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  safe: boolean;
  levels: [number, number] | null;
  ground: string;
  accent: string;
  decor:
    | 'town'
    | 'trees'
    | 'forest'
    | 'mountain'
    | 'cave'
    | 'aurora'
    | 'ice'
    | 'candy'
    | 'workshop'
    | 'shadow';
  mobs: {
    kind: MobKind;
    levels: [number, number];
    count: number;
    band?: [number, number];
  }[];
};

export const REGIONS: Region[] = [
  {
    id: 'town',
    name: 'Julebyen',
    x: TOWN.x,
    y: TOWN.y,
    w: TOWN.w,
    h: TOWN.h,
    safe: true,
    levels: null,
    ground: '#c9c2b8',
    accent: '#b8b0a4',
    decor: 'town',
    mobs: [],
  },
  {
    id: 'skog',
    name: 'Juleskogen',
    x: 820,
    y: 520,
    w: 1800,
    h: 700,
    safe: false,
    levels: [1, 20],
    ground: '#eef3f8',
    accent: '#dbe5ef',
    decor: 'trees',
    mobs: [
      { kind: 'snomann', levels: [1, 6], count: 7, band: [0, 0.36] },
      { kind: 'pepperkake', levels: [6, 13], count: 6, band: [0.32, 0.7] },
      { kind: 'isnisse', levels: [13, 20], count: 6, band: [0.64, 1] },
    ],
  },
  {
    id: 'vest',
    name: 'Vestmarka',
    x: 2620,
    y: 700,
    w: 1800,
    h: 600,
    safe: false,
    levels: [21, 30],
    ground: '#dfe9f3',
    accent: '#b9ccdf',
    decor: 'forest',
    mobs: [
      { kind: 'frostvarg', levels: [21, 26], count: 6, band: [0.45, 1] },
      { kind: 'pepperkake', levels: [26, 30], count: 6, band: [0, 0.55] },
    ],
  },
  {
    id: 'nord',
    name: 'Nordmarka',
    x: 4420,
    y: 900,
    w: 1800,
    h: 600,
    safe: false,
    levels: [31, 40],
    ground: '#e3edf7',
    accent: '#b7cfe2',
    decor: 'mountain',
    mobs: [
      { kind: 'frostvarg', levels: [31, 36], count: 6, band: [0.45, 1] },
      { kind: 'isnisse', levels: [36, 40], count: 6, band: [0, 0.55] },
    ],
  },
  {
    id: 'sor',
    name: 'Sørskogen',
    x: 6220,
    y: 500,
    w: 1800,
    h: 600,
    safe: false,
    levels: [41, 50],
    ground: '#e9f0e4',
    accent: '#c2d4b8',
    decor: 'forest',
    mobs: [
      { kind: 'julegolem', levels: [41, 45], count: 6, band: [0.45, 1] },
      { kind: 'troll', levels: [45, 50], count: 6, band: [0, 0.55] },
    ],
  },
  {
    id: 'nordost',
    name: 'Nordlysplatået',
    x: 9820,
    y: 450,
    w: 1800,
    h: 600,
    safe: false,
    levels: [51, 60],
    ground: '#dce8f5',
    accent: '#b9d2e9',
    decor: 'aurora',
    mobs: [
      { kind: 'nordlys', levels: [51, 55], count: 6, band: [0, 0.55] },
      { kind: 'frostvarg', levels: [55, 60], count: 6, band: [0.45, 1] },
    ],
  },
  {
    id: 'sorost',
    name: 'Isgrottene',
    x: 11620,
    y: 850,
    w: 1800,
    h: 650,
    safe: false,
    levels: [61, 70],
    ground: '#d7d3e4',
    accent: '#b8b0d0',
    decor: 'cave',
    mobs: [
      { kind: 'frostvarg', levels: [61, 65], count: 6, band: [0.45, 1] },
      { kind: 'julegolem', levels: [65, 70], count: 6, band: [0, 0.55] },
    ],
  },
  {
    id: 'nordvest',
    name: 'Trollskogen',
    x: 8020,
    y: 800,
    w: 1800,
    h: 600,
    safe: false,
    levels: [51, 60],
    ground: '#dfeadd',
    accent: '#b5cca8',
    decor: 'forest',
    mobs: [
      { kind: 'troll', levels: [51, 56], count: 7, band: [0.45, 1] },
      { kind: 'julegolem', levels: [56, 60], count: 6, band: [0, 0.55] },
    ],
  },
  {
    id: 'sorvest',
    name: 'Abakuas tinde',
    x: 13420,
    y: 500,
    w: 1800,
    h: 600,
    safe: false,
    levels: [61, 70],
    ground: '#e3e0ec',
    accent: '#b8b0d6',
    decor: 'mountain',
    mobs: [
      { kind: 'mekadrone', levels: [61, 65], count: 6, band: [0.45, 1] },
      { kind: 'julegolem', levels: [65, 70], count: 6, band: [0, 0.55] },
    ],
  },
];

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
    id: 'pass-sor',
    region: 'sor',
    guardianName: 'Skogvokteren',
    spawn: { x: 6260, y: 1000 },
    kind: 'troll',
    level: 50,
    hp: 45000,
  },
  {
    id: 'pass-nordvest',
    region: 'nordvest',
    guardianName: 'Fjellvokteren',
    spawn: { x: 8060, y: 950 },
    kind: 'frostvarg',
    level: 55,
    hp: 60000,
  },
  {
    id: 'pass-nordost',
    region: 'nordost',
    guardianName: 'Nordlysvokteren',
    spawn: { x: 9860, y: 920 },
    kind: 'mekadrone',
    level: 60,
    hp: 80000,
  },
  {
    id: 'pass-sorvest',
    region: 'sorvest',
    guardianName: 'Tindevokteren',
    spawn: { x: 13460, y: 980 },
    kind: 'julegolem',
    level: 70,
    hp: 130000,
  },
];

export const isWalkable = (x: number, y: number) =>
  REGIONS.some(
    (region) =>
      x >= region.x &&
      x < region.x + region.w &&
      y >= region.y &&
      y < region.y + region.h,
  );

export const regionAt = (x: number, y: number): Region =>
  REGIONS.find(
    (region) =>
      x >= region.x &&
      x < region.x + region.w &&
      y >= region.y &&
      y < region.y + region.h,
  ) ?? REGIONS[0];

export const isTown = (x: number, y: number) => regionAt(x, y).safe;

export const randomSpotInRegion = (
  region: Region,
  band: [number, number] = [0, 1],
) => {
  const x0 = region.x + region.w * band[0];
  const x1 = region.x + region.w * band[1];
  const margin = Math.min(80, (x1 - x0) / 4);
  const y0 = region.y + margin;
  const y1 = region.y + region.h - margin;
  return {
    x: Math.max(
      x0 + margin,
      Math.min(
        x1 - margin,
        x0 + margin + Math.random() * (x1 - x0 - margin * 2),
      ),
    ),
    y: Math.max(y0, Math.min(y1, y0 + Math.random() * (y1 - y0))),
  };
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
};

export const BAM_PVP_RADIUS = 900;

export const BAM_TYPES: BamDef[] = [
  {
    id: 'frostbjorn',
    name: 'Frostbjørnen',
    region: 'vest',
    level: 28,
    hp: 225000,
    dmg: 950,
    speed: 105,
    radius: 900,
    respawn: 600,
    color: '#8fd4ff',
  },
  {
    id: 'pepperkakekonge',
    name: 'Pepperkakekongen',
    region: 'sor',
    level: 48,
    hp: 550000,
    dmg: 1900,
    speed: 95,
    radius: 900,
    respawn: 720,
    color: '#c97a3a',
  },
  {
    id: 'isdrage',
    name: 'Isdragen',
    region: 'nordost',
    level: 58,
    hp: 950000,
    dmg: 3100,
    speed: 110,
    radius: 900,
    respawn: 840,
    color: '#7ad7ff',
  },
  {
    id: 'nordlysjotnen',
    name: 'Nordlysjotnen',
    region: 'sorvest',
    level: 68,
    hp: 1600000,
    dmg: 4500,
    speed: 90,
    radius: 900,
    respawn: 900,
    color: '#b46bff',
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
