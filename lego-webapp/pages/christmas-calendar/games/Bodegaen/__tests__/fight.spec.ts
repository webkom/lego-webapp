import { describe, expect, it } from 'vitest';
import {
  INTRO_MS,
  WINDUP_MS,
  createFight,
} from '~/pages/christmas-calendar/games/Bodegaen/fight';
import { BOSS, ROSTER } from '~/pages/christmas-calendar/games/Bodegaen/roster';

const FIGHTS = 300;
const FRAME_MS = 16;
const TIMEOUT_MS = 300_000;

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const named = (name: string) => ROSTER.find((f) => f.name === name)!.stats;

const playOut = (
  fight: ReturnType<typeof createFight>,
  act: (ms: number) => void,
) => {
  for (
    let ms = 0;
    fight.winner() === undefined && ms < TIMEOUT_MS;
    ms += FRAME_MS
  ) {
    fight.advance(ms);
    act(ms);
  }
  return fight;
};

describe('Bodegaen fight', () => {
  it.each(ROSTER)(
    'lets $name both win and lose against the boss',
    (fighter) => {
      const rng = seeded(1);
      let wins = 0;
      for (let i = 0; i < FIGHTS; i++) {
        const fight = createFight(
          [fighter.stats, BOSS.stats],
          [true, false],
          rng,
        );
        playOut(fight, () => {
          fight.attack(0);
          fight.cast(0);
        });
        const hp = [fighter.stats.maxHp, BOSS.stats.maxHp];
        for (const blow of fight.script) {
          hp[blow.target] = blow.hp;
          expect(blow.hp).toBeLessThanOrEqual(fight.stats[blow.target].maxHp);
        }
        const winner = fight.winner()!;
        expect(hp[1 - winner]).toBe(0);
        expect(hp[winner]).toBeGreaterThan(0);
        wins += 1 - winner;
      }
      expect(wins).toBeGreaterThan(FIGHTS * 0.1);
      expect(wins).toBeLessThan(FIGHTS * 0.9);
    },
  );

  it('gives the win to the boss when the player never acts', () => {
    const fight = createFight(
      [named('Prod-Petter'), BOSS.stats],
      [true, false],
      seeded(2),
    );
    playOut(fight, () => {});
    expect(fight.winner()).toBe(1);
    expect(fight.script.every((blow) => blow.attacker === 1)).toBe(true);
  });

  it('lands a queued swing after the windup and no faster than the attack speed', () => {
    const stats = named('Rigge-Rune');
    const fight = createFight([stats, BOSS.stats], [true, false], seeded(3));
    playOut(fight, () => fight.attack(0));
    const swings = fight.script.filter(
      (blow) => blow.attacker === 0 && !blow.special,
    );
    expect(swings[0].atMs).toBeGreaterThanOrEqual(INTRO_MS);
    expect(swings[0].atMs).toBeLessThan(INTRO_MS + WINDUP_MS + FRAME_MS);
    for (let i = 1; i < swings.length; i++) {
      expect(swings[i].atMs - swings[i - 1].atMs).toBeGreaterThanOrEqual(
        Math.floor(1000 / stats.attackSpeed),
      );
    }
  });

  it('keeps the special on cooldown between casts', () => {
    const stats = named('Korrektur-Kristin');
    const fight = createFight([stats, BOSS.stats], [true, false], seeded(4));
    playOut(fight, () => fight.cast(0));
    const casts = fight.script.filter((blow) => blow.special === 'rodpenn');
    expect(casts.length).toBeGreaterThan(1);
    for (let i = 1; i < casts.length; i++) {
      expect(casts[i].atMs - casts[i - 1].atMs).toBeGreaterThanOrEqual(
        stats.cooldownMs,
      );
    }
  });

  it('only opens Pizzapause under half health', () => {
    const stats = named('Bedpres-Bjarne');
    const fight = createFight([stats, BOSS.stats], [true, false], seeded(5));
    let hp = stats.maxHp;
    playOut(fight, () => {
      hp = fight.script.findLast((blow) => blow.target === 0)?.hp ?? hp;
      if (fight.cast(0)) expect(hp).toBeLessThanOrEqual(stats.maxHp / 2 + 1);
    });
    expect(fight.script.some((blow) => blow.special === 'pizzapause')).toBe(
      true,
    );
  });

  it('lets the boss pass his verdict once, when the player is weakened', () => {
    const stats = named('Blitz-Benedikte');
    const fight = createFight([stats, BOSS.stats], [true, false], seeded(6));
    playOut(fight, () => {});
    const verdicts = fight.script.filter((blow) => blow.special === 'vedtak');
    expect(verdicts).toHaveLength(1);
    const before = fight.script[fight.script.indexOf(verdicts[0]) - 1];
    expect(before.hp).toBeLessThanOrEqual(stats.maxHp * 0.35 + 1);
  });
});
