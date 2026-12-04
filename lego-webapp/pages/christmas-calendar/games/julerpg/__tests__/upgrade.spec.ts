import { describe, expect, it } from 'vitest';
import { normalizeCharacter } from '../character';
import {
  MAX_UPGRADE,
  applyUpgrade,
  canUpgrade,
  makeCharm,
  makeWeapon,
  upgradeChance,
  upgradeCost,
} from '../data';
import type { Character } from '../character';

describe('item upgrades', () => {
  it('is safe until +6 and then drops from 80% to 40%', () => {
    const item = makeWeapon('sword', 'common');
    item.upgrade = 4;
    expect(upgradeChance(item)).toBe(100);
    item.upgrade = 5;
    expect(upgradeChance(item)).toBe(80);
    item.upgrade = 8;
    expect(upgradeChance(item)).toBe(40);
  });

  it('is harder for rarer items and more expensive at higher plus', () => {
    const common = makeWeapon('sword', 'common');
    const legendary = makeWeapon('sword', 'legendary');
    common.upgrade = legendary.upgrade = 8;
    expect(upgradeChance(legendary)).toBeLessThan(upgradeChance(common));
    expect(upgradeCost(legendary)).toBeGreaterThan(upgradeCost(common));
    expect(upgradeCost(common)).toBe(90);
  });

  it('raises the item stats and stops at +9', () => {
    const item = makeWeapon('sword', 'rare', 10);
    const atk = item.atk;
    applyUpgrade(item);
    expect(item.upgrade).toBe(1);
    expect(item.atk).toBeGreaterThan(atk);
    item.upgrade = MAX_UPGRADE;
    applyUpgrade(item);
    expect(item.upgrade).toBe(MAX_UPGRADE);
    expect(canUpgrade(makeCharm(1))).toBe(false);
  });

  it('repairs old saves without listings or a weapon', () => {
    const character = normalizeCharacter({
      cls: 'damage',
      color: '#d1201b',
      accessory: 'none',
      level: 1,
      xp: 0,
      gold: 0,
      equipment: {
        head: null,
        chest: null,
        legs: null,
        feet: null,
        charm: null,
      },
    } as unknown as Character);
    expect(character.inventory).toEqual([]);
    expect(character.listings).toEqual([]);
    expect(character.equipment.weapon?.wclass).toBe('sword');
  });
});
