import {
  BASE_HP,
  CLASS_WEAPON,
  DEFAULT_LOOKS,
  INVENTORY_SIZE,
  DRAGON_MATERIAL,
  MATERIAL_NAMES,
  MAX_LEVEL,
  MAX_UPGRADE,
  SETS,
  gearLevel,
  activeSetBonuses,
  xpNext,
  itemClass,
  makeWeapon,
  normalizeItemUpgrade,
} from './data';
import { talentMods, validPicks } from './talents';
import type {
  Accessory,
  Cls,
  Face,
  Hat,
  Item,
  Looks,
  RegionId,
  Slot,
} from './data';

export type Listing = { id: string; item: Item; price: number };

export type Character = {
  cls: Cls;
  color: string;
  accessory: Accessory;
  level: number;
  xp: number;
  gold: number;
  inventory: Item[];
  equipment: Record<Slot, Item | null>;
  listings: Listing[];
  bamKills: Record<string, number>;
  bossClears: Record<string, number>;
  /** Has finished Villmarksløpet at least once */
  raceDone?: boolean;
  /** Newest patch note version this player has read */
  patchSeen?: number;
  tutorialDone?: boolean;
  raidHintSeen?: boolean;
  gates?: string[];
  seenRegions?: RegionId[];
  hideGoal?: boolean;
  talents?: string[];
  arena3?: number;
  arena5?: number;
  honor?: number;
  hat?: Hat;
  face?: Face;
  trim?: string;
  name?: string;
  elo?: number;
  renames?: number;
  /** Shared by all the player's characters, like gold */
  bank?: Item[];
  /** The player's other characters, one per class, saved along with the active one */
  alts?: Character[];
};

export const roster = (c: Character): Character[] => {
  const { alts = [], ...active } = c;
  return [active, ...alts];
};

/** Makes one character active, carrying the rest along as alts. Gold and ærestegn belong to the account, so the active one holds them */
export const activate = (list: Character[], index: number): Character => ({
  ...list[index],
  gold: list.reduce((sum, c) => sum + (c.gold ?? 0), 0),
  honor: list.reduce((sum, c) => sum + (c.honor ?? 0), 0),
  bank: list.flatMap((c) => c.bank ?? []),
  alts: list
    .filter((_, i) => i !== index)
    .map((c) => ({ ...roster(c)[0], gold: 0, honor: 0, bank: [] })),
});

export const looksOf = (c: Character): Looks => ({
  color: c.color,
  accessory: c.accessory,
  hat: c.hat ?? DEFAULT_LOOKS.hat,
  face: c.face ?? DEFAULT_LOOKS.face,
  trim: c.trim ?? DEFAULT_LOOKS.trim,
});

export const normalizeCharacter = (character: Character): Character => {
  character.alts = (character.alts ?? []).map((alt) => {
    character.gold = (character.gold ?? 0) + (alt.gold ?? 0);
    character.honor = (character.honor ?? 0) + (alt.honor ?? 0);
    character.bank = [...(character.bank ?? []), ...(alt.bank ?? [])];
    return normalizeCharacter({
      ...alt,
      gold: 0,
      honor: 0,
      bank: [],
      alts: [],
    });
  });
  if (!character.alts.length) delete character.alts;
  character.inventory ??= [];
  character.listings ??= [];
  character.bamKills ??= {};
  character.bossClears ??= {};
  character.tutorialDone ??= true;
  character.raidHintSeen ??= character.level >= 10;
  character.gates ??= [];
  character.talents ??= [];
  if (!validPicks(character.cls, character.level, character.talents)) {
    character.talents = [];
  }
  character.seenRegions ??= ['town'];
  if (!character.seenRegions.includes('town')) {
    character.seenRegions.push('town');
  }
  character.equipment ??= {
    weapon: makeWeapon(CLASS_WEAPON[character.cls], 'common'),
    head: null,
    chest: null,
    legs: null,
    feet: null,
    charm: null,
  };
  character.equipment.weapon ??= makeWeapon(
    CLASS_WEAPON[character.cls],
    'common',
  );
  character.equipment.charm ??= null;
  const normalize = (item: Item | null | undefined) => {
    if (!item) return;
    if (item.type === 'material' && item.material === 'dragon20') {
      item.material = DRAGON_MATERIAL;
      item.name = MATERIAL_NAMES[DRAGON_MATERIAL];
    }
    if (item.type === 'material' || item.type === 'scroll') return;
    item.level = gearLevel(item.level ?? 1);
    item.upgrade = Math.max(
      0,
      Math.min(MAX_UPGRADE, Math.floor(item.upgrade ?? 0)),
    );
    if (item.set && !SETS[item.set]) item.set = undefined;
    normalizeItemUpgrade(item);
  };
  Object.values(character.equipment).forEach(normalize);
  character.inventory.forEach(normalize);
  character.inventory.forEach((item) => item.contents?.forEach(normalize));
  character.bank ??= [];
  character.bank.forEach(normalize);
  character.listings.forEach(({ item }) => normalize(item));
  return character;
};

export const createCharacter = (
  cls: Cls,
  looks: Looks,
  name?: string,
): Character => ({
  cls,
  name,
  ...looks,
  level: 1,
  xp: 0,
  gold: 20,
  inventory: [],
  equipment: {
    weapon: makeWeapon(CLASS_WEAPON[cls], 'common'),
    head: null,
    chest: null,
    legs: null,
    feet: null,
    charm: null,
  },
  listings: [],
  bamKills: {},
  bossClears: {},
  tutorialDone: false,
  gates: [],
  seenRegions: ['town'],
  talents: [],
});

const gear = (c: Character) =>
  Object.values(c.equipment).filter((item): item is Item => item !== null);

const bonus = (c: Character) => activeSetBonuses(gear(c));

/** Extra damage to players and less damage from players, from the arena set */
export const pvpBonus = (c: Character) => bonus(c).pvp;

export const mods = (c: Character) => talentMods(c.cls, c.talents);

export const maxHp = (c: Character) =>
  Math.round(
    (BASE_HP[c.cls] * (1 + 0.25 * (c.level - 1)) +
      gear(c).reduce((sum, item) => sum + item.hp, 0) +
      bonus(c).hp) *
      (1 + (mods(c).hp ?? 0)),
  );

export const attack = (c: Character) =>
  Math.round(
    (10 +
      2.5 * (c.level - 1) +
      gear(c).reduce((sum, item) => sum + item.atk, 0) +
      bonus(c).atk) *
      (1 + (mods(c).atk ?? 0)),
  );

const RARITY_ILVL: Record<Item['rarity'], number> = {
  common: 0,
  rare: 3,
  epic: 6,
  legendary: 10,
  mythic: 14,
  celestial: 20,
  divine: 40,
};

const itemLevel = (item: Item) =>
  item.level + RARITY_ILVL[item.rarity] + (item.upgrade ?? 0) * 2;

const CORE_SLOTS: Slot[] = ['weapon', 'head', 'chest', 'legs', 'feet'];

export const gearScore = (c: Character) =>
  Math.round(
    CORE_SLOTS.reduce((sum, slot) => {
      const item = c.equipment[slot];
      return sum + (item ? itemLevel(item) : 0);
    }, 0) / CORE_SLOTS.length,
  );

export const critRating = (c: Character) =>
  gear(c).reduce((sum, item) => sum + (item.crit ?? 0), 0) +
  bonus(c).crit +
  (mods(c).crit ?? 0);

export const critChance = (c: Character, extra = 0) =>
  Math.min(100, 5 + 12 * Math.log(1 + (critRating(c) + extra) / 4));

export const haste = (c: Character) =>
  gear(c).reduce((sum, item) => sum + (item.haste ?? 0), 0) +
  bonus(c).haste +
  (mods(c).haste ?? 0);

export const defense = (c: Character) =>
  Math.round(
    (gear(c).reduce((sum, item) => sum + item.def, 0) +
      (c.level - 1) +
      bonus(c).def) *
      (c.cls === 'tank' ? 1.5 : 1) *
      (1 + (mods(c).def ?? 0)),
  );

// Relative to attacker level so stacked armor never makes you immune
const ARMOR_PER_LEVEL = 4;
export const damageTaken = (c: Character, attackerLevel: number) => {
  const def = defense(c);
  return 1 - def / (def + ARMOR_PER_LEVEL * Math.max(1, attackerLevel));
};

export const grantXp = (c: Character, amount: number) => {
  let levelled = false;
  if (c.level >= MAX_LEVEL) return levelled;
  c.xp += amount;
  while (c.level < MAX_LEVEL && c.xp >= xpNext(c.level)) {
    c.xp -= xpNext(c.level);
    c.level += 1;
    levelled = true;
  }
  if (c.level >= MAX_LEVEL) c.xp = 0;
  return levelled;
};

export const forMyClass = (c: Character, item: Item) => {
  const cls = itemClass(item);
  return cls === null || cls === c.cls;
};

// Gear up to 10 levels above you, rounded up to the next 5
export const maxGearLevel = (level: number) => Math.ceil((level + 10) / 5) * 5;

export const gearLevelRequired = (itemLevel: number) =>
  Math.max(1, itemLevel - 14);

export const canEquip = (c: Character, item: Item) =>
  item.slot !== null &&
  (item.type === 'weapon' || item.type === 'armor' || item.type === 'charm') &&
  forMyClass(c, item) &&
  (item.level ?? 1) <= maxGearLevel(c.level);

export const equip = (c: Character, itemId: string) => {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !item.slot || !canEquip(c, item)) return false;
  c.inventory = c.inventory.filter((i) => i.id !== itemId);
  const old = c.equipment[item.slot];
  c.equipment[item.slot] = item;
  if (old) c.inventory.push(old);
  return true;
};

export const unequip = (c: Character, slot: Exclude<Slot, 'weapon'>) => {
  const item = c.equipment[slot];
  if (!item || c.inventory.length >= INVENTORY_SIZE) return false;
  c.equipment[slot] = null;
  c.inventory.push(item);
  return true;
};
