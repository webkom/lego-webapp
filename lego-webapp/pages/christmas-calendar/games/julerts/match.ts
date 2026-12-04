import { around, pick } from '../engine/math';
import { EASY, updateWithBot } from './bot';
import { FACTION_IDS } from './factions';
import { addEntity, canPlace, newGame, perform, spawn } from './game';
import type { BuildingKind, Side } from './data';
import type { FactionId } from './factions';
import type { Action, Game } from './game';

/** A game as seen by one player, no matter where it is running */
export type Match = {
  mode: 'luke' | 'bot' | 'host' | 'guest';
  game: Game;
  side: Side;
  act: (action: Action) => void;
  /** Runs every frame */
  update: (dt: number) => void;
};

export const playAgainstBot = (faction: FactionId): Match => {
  const others = FACTION_IDS.filter((id) => id !== faction);
  const game = newGame([faction, pick(others)]);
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
export const playLuke = (): Match => {
  const game = newGame(['abalan', 'abacava']);
  game.nodes = game.nodes.filter((node) => node.resource === 'wood');
  for (const base of game.entities.filter((e) => e.kind === 'base')) {
    for (const kind of READY_BUILDINGS) {
      const spot = Array.from({ length: 120 }, (_, i) =>
        around(base, i * 2.4, 80 + i),
      ).find((at) => canPlace(game, kind, at));
      if (spot) addEntity(game, base.side, kind, spot);
    }
  }
  const [base] = game.entities;
  for (let i = 0; i < 3; i++) spawn(game, 'robot', base);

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
