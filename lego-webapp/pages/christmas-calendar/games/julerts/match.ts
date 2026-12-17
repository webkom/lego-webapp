import { around, pick } from '../engine/math';
import { EASY, updateWithBot } from './bot';
import { addEntity, canPlace, newGame, perform, spawn } from './game';
import { LEADERS, LEADER_IDS } from './leaders';
import type { BuildingKind, Side } from './data';
import type { Action, Game } from './game';
import type { LeaderId } from './leaders';

/** A game as seen by one player, no matter where it is running */
export type Match = {
  mode: 'luke' | 'bot' | 'online';
  game: Game;
  side: Side;
  act: (action: Action) => void;
  /** Runs every frame */
  update: (dt: number) => void;
  /** Milliseconds to another player and back, when playing online */
  ping?: () => number | null;
};

export const playAgainstBot = (leader: LeaderId): Match => {
  // Any leader, also the same one as the player
  const game = newGame([leader, pick(LEADER_IDS)]);
  return {
    mode: 'bot',
    game,
    side: 0,
    act: (action) => perform(game, 0, action),
    update: (dt) => updateWithBot(game, dt),
  };
};

const READY_BUILDINGS: BuildingKind[] = ['barracks', 'house', 'house'];

/** A short and easy game without gold, and with everything already built */
export const playLuke = (leader: LeaderId): Match => {
  const game = newGame([leader, pick(LEADER_IDS)]);
  game.nodes = game.nodes.filter((node) => node.resource === 'wood');
  for (const base of game.entities.filter((e) => e.kind === 'base')) {
    for (const kind of READY_BUILDINGS) {
      const spot = Array.from({ length: 120 }, (_, i) =>
        around(base, i * 2.4, 80 + i),
      ).find((at) => canPlace(game, kind, at));
      if (spot) addEntity(game, base.side, kind, spot);
    }
  }
  // Their first soldier costs only wood, which is all there is here
  const [soldier] = LEADERS[leader].soldiers;
  const [base] = game.entities;
  for (let i = 0; i < 3; i++) spawn(game, soldier, base);

  return {
    mode: 'luke',
    game,
    side: 0,
    act: (action) => perform(game, 0, action),
    update: (dt) => {
      updateWithBot(game, dt, EASY);
      // They only contain gold
      game.gifts = [];
    },
  };
};
