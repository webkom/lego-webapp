import { distance, nearest } from '../engine/math';
import { STATS } from './data';
import { canPlace, isBuilding } from './game';
import { HEIGHT, WIDTH } from './map';
import type { BuildingKind, Side } from './data';
import type { Entity, Game } from './game';
import type { Vec } from '../engine/math';

const CELL = 40;
const UNIT_VIEW = 170;
const BUILDING_VIEW = 240;

export const FOG_COLUMNS = WIDTH / CELL;
export const FOG_ROWS = HEIGHT / CELL;

const HIDDEN = 0;
const EXPLORED = 1;
const VISIBLE = 2;

/** What one player knows. It is not part of the game, as each player has their own */
export type Vision = {
  side: Side;
  fog: Uint8Array;
  /** Enemy buildings the player has seen */
  discovered: Set<number>;
};

export const createVision = (side: Side): Vision => ({
  side,
  fog: new Uint8Array(FOG_COLUMNS * FOG_ROWS),
  discovered: new Set(),
});

const getFog = ({ fog }: Vision, { x, y }: Vec) =>
  fog[Math.floor(y / CELL) * FOG_COLUMNS + Math.floor(x / CELL)] ?? HIDDEN;

export const revealMap = ({ fog }: Vision) => fog.fill(VISIBLE);

/** Everything within sight becomes visible, and the rest is only remembered */
export const updateVision = (vision: Vision, game: Game) => {
  const { fog, side, discovered } = vision;
  const viewers = game.entities.filter(
    (e) => e.side === side && e.complete && e.kind !== 'wall',
  );
  fog.forEach((cell, i) => {
    const center = {
      x: ((i % FOG_COLUMNS) + 0.5) * CELL,
      y: (Math.floor(i / FOG_COLUMNS) + 0.5) * CELL,
    };
    const isVisible = viewers.some(
      (e) => distance(e, center) < (isBuilding(e) ? BUILDING_VIEW : UNIT_VIEW),
    );
    if (isVisible) fog[i] = VISIBLE;
    else if (cell === VISIBLE) fog[i] = EXPLORED;
  });
  for (const e of game.entities) {
    if (isBuilding(e) && getFog(vision, e) === VISIBLE) discovered.add(e.id);
  }
};

/** Enemies are hidden by the fog, but seen buildings are remembered */
export const isKnown = (vision: Vision, e: Entity) =>
  e.side === vision.side ||
  vision.discovered.has(e.id) ||
  getFog(vision, e) === VISIBLE;

export const isFree = (
  game: Game,
  vision: Vision,
  kind: BuildingKind,
  at: Vec,
) => getFog(vision, at) !== HIDDEN && canPlace(game, kind, at);

export const entityAt = (game: Game, vision: Vision, point: Vec) => {
  const hits = game.entities.filter(
    (e) => isKnown(vision, e) && distance(e, point) < STATS[e.kind].radius + 8,
  );
  // Units standing in front of a building are easier to hit than the building
  const units = hits.filter((e) => !isBuilding(e));
  return nearest(units.length > 0 ? units : hits, point);
};

export const nodeAt = (game: Game, vision: Vision, point: Vec) =>
  nearest(
    game.nodes.filter(
      (node) => getFog(vision, node) !== HIDDEN && distance(node, point) < 25,
    ),
    point,
  );
