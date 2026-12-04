import {
  BASE_HP,
  CLASS_WEAPON,
  INVENTORY_SIZE,
  MAX_LEVEL,
  xpNext,
  itemClass,
  makeWeapon,
} from './data';
import type { Accessory, Cls, Item, Slot } from './data';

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
};

const storageKey = (uid: number) => `julerpg:${uid}`;

export const loadCharacter = (uid: number): Character | null => {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return null;
    const character = JSON.parse(raw) as Character;
    character.equipment.charm ??= null;
    return character;
  } catch {
    return null;
  }
};

export const saveCharacter = (uid: number, character: Character) =>
  localStorage.setItem(storageKey(uid), JSON.stringify(character));

export const createCharacter = (
  cls: Cls,
  color: string,
  accessory: Accessory,
): Character => ({
  cls,
  color,
  accessory,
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
});

const gear = (c: Character) =>
  Object.values(c.equipment).filter((item): item is Item => item !== null);

export const maxHp = (c: Character) =>
  Math.round(
    BASE_HP[c.cls] * (1 + 0.25 * (c.level - 1)) +
      gear(c).reduce((sum, item) => sum + item.hp, 0),
  );

export const attack = (c: Character) =>
  10 + 4 * (c.level - 1) + gear(c).reduce((sum, item) => sum + item.atk, 0);

export const critRating = (c: Character) =>
  gear(c).reduce((sum, item) => sum + (item.crit ?? 0), 0);

export const critChance = (c: Character) =>
  Math.min(100, 5 + 12 * Math.log(1 + critRating(c) / 4));

export const haste = (c: Character) =>
  gear(c).reduce((sum, item) => sum + (item.haste ?? 0), 0);

export const defense = (c: Character) =>
  gear(c).reduce((sum, item) => sum + item.def, 0) +
  (c.level - 1) +
  (c.cls === 'tank' ? 6 : 0);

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

export const canEquip = (c: Character, item: Item) => {
  const cls = itemClass(item);
  return cls === null || cls === c.cls;
};

export const equip = (c: Character, itemId: string) => {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item || !canEquip(c, item)) return false;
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
