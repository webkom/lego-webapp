import { describe, expect, it } from 'vitest';
import {
  MAX_LEVEL,
  activeSetBonuses,
  blockReduction,
  isBackAttack,
  makeSetItem,
  makeWeapon,
} from '../data';

describe('combat rules', () => {
  it('scales block reduction with shield level and attack strength', () => {
    const starterShield = makeWeapon('shield', 'common', 1);
    const endgameShield = makeWeapon('shield', 'legendary', MAX_LEVEL);
    endgameShield.upgrade = 9;
    const weak = blockReduction(starterShield, 30, 270);
    const strong = blockReduction(endgameShield, 30, 270);
    expect(weak).toBeLessThan(0.12);
    expect(strong).toBeGreaterThan(0.5);
  });

  it('detects back attacks from the target facing direction', () => {
    expect(isBackAttack(-10, 0, 0, 0, 0)).toBe(true);
    expect(isBackAttack(10, 0, 0, 0, 0)).toBe(false);
  });

  it('applies set bonuses at two and four pieces', () => {
    const head = makeSetItem('snofnugg', 'head', 30);
    const chest = makeSetItem('snofnugg', 'chest', 30);
    const legs = makeSetItem('snofnugg', 'legs', 30);
    const feet = makeSetItem('snofnugg', 'feet', 30);
    expect(activeSetBonuses([head, null, null, null]).def).toBe(0);
    expect(activeSetBonuses([head, chest, null, null]).def).toBe(6);
    expect(activeSetBonuses([head, chest, legs, feet]).atk).toBe(6);
  });

  it('has a level 70 cap', () => {
    expect(MAX_LEVEL).toBe(70);
  });
});
