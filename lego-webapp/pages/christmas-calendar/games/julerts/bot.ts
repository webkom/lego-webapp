import { around, distance, nearest, pick, rand } from '../engine/math';
import { STATS } from './data';
import { FACTIONS } from './factions';
import {
  advance,
  build,
  canBuild,
  canLearn,
  getBase,
  getRoom,
  getUnits,
  isSoldier,
  isUnlocked,
  learn,
  train,
  update,
  work,
} from './game';
import type { BuildingKind, Side } from './data';
import type { Entity, Game } from './game';

const PLAYER: Side = 0;
const BOT: Side = 1;
const SECONDS_PER_AGE = 110;
/** What an average soldier costs */
const SOLDIER_COST = 70;

type Level = {
  /** How many average soldiers it can have from the start */
  army: number;
  secondsPerSoldier: number;
  firstAttack: number;
  /** Whether it builds, learns skills and reaches new ages */
  develops: boolean;
};

export const NORMAL: Level = {
  army: 3,
  secondsPerSoldier: 35,
  firstAttack: 150,
  develops: true,
};

export const EASY: Level = {
  army: 2,
  secondsPerSoldier: 90,
  firstAttack: 240,
  develops: false,
};

const construct = (game: Game, base: Entity, elves: Entity[]) => {
  const own = game.entities.filter((e) => e.side === BOT);
  const { special } = FACTIONS[game.sides[BOT].faction];
  const unfinished = own.find((e) => !e.complete);
  if (unfinished) {
    const hasBuilder = elves.some(
      (e) => e.order?.type === 'build' && e.order.target === unfinished.id,
    );
    const elf = nearest(elves, unfinished);
    if (!hasBuilder && elf) {
      elf.order = { type: 'build', target: unfinished.id };
    }
    return;
  }

  const count = (kind: BuildingKind) =>
    own.filter((e) => e.kind === kind).length;
  const units = getUnits(game, BOT).length;
  let wish: BuildingKind | null = null;
  if (count('barracks') === 0) wish = 'barracks';
  else if (units + 3 > getRoom(game, BOT) && count('house') < 5) wish = 'house';
  else if (count(special) < Math.floor(game.time / 150)) wish = special;
  else if (count('barracks') < 2 && game.time > 300) wish = 'barracks';
  if (!wish || !canBuild(game, BOT, wish)) return;

  for (let attempt = 0; attempt < 20; attempt++) {
    const length = STATS.base.radius + 40 + rand(0, 100);
    const at = around(base, rand(0, Math.PI * 2), length);
    if (build(game, BOT, wish, [at])) return;
  }
};

/** The bot plays by the same rules as the player, one decision per second */
const think = (game: Game, level: Level) => {
  const base = getBase(game, BOT);
  const target = getBase(game, PLAYER);
  if (!base || !target) return;
  const units = getUnits(game, BOT);
  const elves = units.filter((e) => e.kind === 'elf');

  for (const elf of elves) if (!elf.order) work(game, elf, 'wood');
  if (level.develops) construct(game, base, elves);

  const state = game.sides[BOT];
  const army = units.filter(isSoldier).reduce((sum, { kind }) => {
    const { wood, gold } = STATS[kind].cost;
    return sum + (wood + gold) / SOLDIER_COST;
  }, 0);
  const hasBarracks = game.entities.some(
    (e) => e.side === BOT && e.kind === 'barracks',
  );
  if (state.queue.length === 0) {
    const wantedElves = Math.min(6 + game.time / 60, 10);
    const maxArmy = level.army + game.time / level.secondsPerSoldier;
    if (elves.length < (hasBarracks ? wantedElves : 6)) train(game, BOT, 'elf');
    else if (hasBarracks && army < maxArmy) {
      const soldiers = FACTIONS[state.faction].soldiers.filter((kind) =>
        isUnlocked(game, BOT, kind),
      );
      train(game, BOT, pick(soldiers));
    }
  }
  if (level.develops) {
    if (game.time > SECONDS_PER_AGE * (state.age + 1)) advance(game, BOT);
    const path = [...state.skills, pick([0, 1])];
    if (game.time > 120 && Math.random() < 0.2 && canLearn(game, BOT, path)) {
      learn(game, BOT, path);
    }
  }

  const idle = units.filter((e) => isSoldier(e) && !e.order);
  const intruder = nearest(getUnits(game, PLAYER), base);
  if (intruder && distance(intruder, base) < 260) {
    for (const e of idle) e.order = { type: 'attack', target: intruder.id };
  } else if (game.time > level.firstAttack && idle.length >= game.botWave) {
    for (const e of idle) e.order = { type: 'attack', target: target.id };
    game.botWave += 1;
  } else if (game.gifts.length > 0 && idle.length > 0) {
    const scout = nearest(idle, game.gifts[0]);
    if (scout) scout.order = { type: 'move', to: game.gifts[0] };
  }
};

export const updateWithBot = (game: Game, dt: number, level = NORMAL) => {
  const second = Math.floor(game.time);
  update(game, dt);
  if (game.winner === null && Math.floor(game.time) > second) {
    think(game, level);
  }
};
