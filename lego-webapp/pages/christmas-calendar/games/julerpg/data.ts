export type Cls = 'tank' | 'healer' | 'damage';
export type SkillKey = 'primary' | 'secondary' | 'q' | 'e' | 'dodge';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ArmorSlot = 'head' | 'chest' | 'legs' | 'feet';
export type Slot = 'weapon' | ArmorSlot | 'charm';
export type WeaponClass = 'sword' | 'staff' | 'shield';
export type MobKind = 'snomann' | 'pepperkake' | 'isnisse' | 'soldat';

export type Item = {
  id: string;
  type: 'weapon' | 'armor' | 'charm';
  slot: Slot;
  wclass: WeaponClass | null;
  rarity: Rarity;
  name: string;
  level: number;
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
  cls?: Cls;
};

export const OVERWORLD = { w: 2400, h: 1600, townX: 400 };
export const SPAWN = { x: 200, y: 800 };
export const ARENA = { x: 600, y: 600, r: 520, w: 1200, h: 1200 };

export const MAX_LEVEL = 20;
export const xpNext = (level: number) => 60 + 40 * level;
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

export const CLASS_NAMES: Record<Cls, string> = {
  tank: 'Skjold-ku',
  healer: 'Helbreder',
  damage: 'Sverd-ku',
};

export const CLASS_INFO: Record<Cls, string> = {
  tank: 'Skjold. Tåler mye, holder bossen på seg og blokkerer angrep forfra.',
  healer: 'Stav. Helbreder gruppen og kan gjenopplive falne venner.',
  damage: 'Sverd. Deler ut mest skade, men tåler minst.',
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
    secondary: ['Virvelvind', 5],
    q: ['Stormløp', 7],
    e: ['Raseri', 18],
  },
  tank: {
    primary: ['Skjoldslag', 0.6],
    secondary: ['Blokk', 0],
    q: ['Hån', 12],
    e: ['Skjoldstøt', 9],
  },
  healer: {
    primary: ['Isbolt', 0.5],
    secondary: ['Helende lys', 3],
    q: ['Frostring', 8],
    e: ['Gjenoppliv', 20],
  },
};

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
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#cfd8dc',
  rare: '#4fa3ff',
  epic: '#b46bff',
  legendary: '#ff9f1a',
};

const WEAPON_NAMES: Record<WeaponClass, Record<Rarity, string>> = {
  sword: {
    common: 'Pepperkakesverd',
    rare: 'Sukkerstang-sabel',
    epic: 'Nordlyssverd',
    legendary: 'Rudolfs Horn',
  },
  staff: {
    common: 'Granbar-stav',
    rare: 'Istapp-stav',
    epic: 'Stjerneskudd-stav',
    legendary: 'Julestjernen',
  },
  shield: {
    common: 'Pepperkakeskjold',
    rare: 'Isflak-skjold',
    epic: 'Nordpol-skjold',
    legendary: 'Nissens Portskjold',
  },
};

const ARMOR_NAMES: Record<ArmorSlot, Record<Rarity, string>> = {
  head: {
    common: 'Strikket lue',
    rare: 'Nisselue',
    epic: 'Frostkrone',
    legendary: 'Julenissens lue',
  },
  chest: {
    common: 'Strikkegenser',
    rare: 'Julegenser',
    epic: 'Nordlysrustning',
    legendary: 'Julenissens frakk',
  },
  legs: {
    common: 'Ullbukse',
    rare: 'Termobukse',
    epic: 'Isbrynjebukse',
    legendary: 'Julenissens bukse',
  },
  feet: {
    common: 'Tøfler',
    rare: 'Vinterstøvler',
    epic: 'Snøfnugg-støvler',
    legendary: 'Julenissens støvler',
  },
};

const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.3,
  epic: 1.6,
  legendary: 2,
};
const BONUS_ROLLS: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
};

export const itemClass = (item: Item): Cls | null =>
  item.type === 'charm'
    ? (item.cls ?? null)
    : item.type === 'weapon'
      ? ((Object.keys(CLASS_WEAPON) as Cls[]).find(
          (cls) => CLASS_WEAPON[cls] === item.wclass,
        ) ?? null)
      : null;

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
    name: WEAPON_NAMES[wclass][rarity],
    atk: rollStat(3 + level * 1.2, rarity),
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
    name: ARMOR_NAMES[slot][rarity],
    atk: 0,
    def: rollStat(1 + level * 0.35, rarity),
    hp: rollStat(5 + level * 3, rarity),
    crit: 0,
    haste: 0,
  });

const lootOdds = (level: number): [Rarity, number][] => {
  if (level <= 6) {
    return [
      ['common', 80],
      ['rare', 18],
      ['epic', 2],
    ];
  }
  if (level <= 13) {
    return [
      ['common', 60],
      ['rare', 32],
      ['epic', 8],
    ];
  }
  return [
    ['common', 40],
    ['rare', 42],
    ['epic', 18],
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
    name: charm.name,
    atk: scale(charm.atk),
    def: scale(charm.def),
    hp: scale(charm.hp),
    crit: scale(charm.crit),
    haste: scale(charm.haste),
  });
};

export const rollBossLoot = () => [
  makeWeapon(
    anyWeaponClass(),
    Math.random() < 0.3 ? 'legendary' : 'epic',
    MAX_LEVEL,
  ),
  makeArmor(
    pick(ARMOR_SLOTS),
    Math.random() < 0.25 ? 'legendary' : 'epic',
    MAX_LEVEL,
  ),
];

export const MOB_TYPES: Record<
  MobKind,
  {
    name: string;
    levels: [number, number];
    hp: number;
    dmg: number;
    speed: number;
    zone: [number, number] | null;
    count: number;
  }
> = {
  snomann: {
    name: 'Sint snømann',
    levels: [1, 6],
    hp: 60,
    dmg: 8,
    speed: 90,
    zone: [500, 1100],
    count: 10,
  },
  pepperkake: {
    name: 'Pepperkakemann',
    levels: [6, 13],
    hp: 100,
    dmg: 10,
    speed: 120,
    zone: [1100, 1700],
    count: 9,
  },
  isnisse: {
    name: 'Isnisse',
    levels: [13, 20],
    hp: 120,
    dmg: 12,
    speed: 135,
    zone: [1700, 2350],
    count: 8,
  },
  soldat: {
    name: 'Pepperkakesoldat',
    levels: [20, 20],
    hp: 250,
    dmg: 14,
    speed: 125,
    zone: null,
    count: 0,
  },
};

export const mobStats = (kind: MobKind, level: number) => ({
  hp: Math.round(MOB_TYPES[kind].hp * (1 + 0.3 * (level - 1))),
  dmg: MOB_TYPES[kind].dmg * (1 + 0.25 * (level - 1)),
  xp: 12 + 6 * level,
  gold: [level, level * 2 + 2] as [number, number],
});

export const rollMobLevel = (kind: MobKind) => {
  const [lo, hi] = MOB_TYPES[kind].levels;
  return lo + Math.floor(Math.random() * (hi - lo + 1));
};

export const BOSS = {
  name: 'Ond Abakua',
  level: 30,
  hp: 140000,
  dmgScale: 4.5,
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
