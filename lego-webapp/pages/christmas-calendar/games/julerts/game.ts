import { around, clamp, distance, nearest, rand } from '../engine/math';
import { GRADES, BUILDINGS, STATS, TYPES } from './data';
import { LEADERS, SKILL_GOLD } from './leaders';
import { HEIGHT, WIDTH, createMap } from './map';
import type {
  BuildingKind,
  Cost,
  Kind,
  Resource,
  Side,
  UnitKind,
} from './data';
import type { Effect, LeaderId, Skill } from './leaders';
import type { Ice, ResourceNode } from './map';
import type { Vec } from '../engine/math';

export const STORM_START = 480;
export const GIFT_GOLD = 50;

const STORM_DAMAGE = 25;
const MAX_QUEUE = 8;
const MAX_UNITS = 40;
const BASE_ROOM = 12;
const HOUSE_ROOM = 6;
const SIGHT = 120;
const UNIT_SPACING = 18;
const CARRY = 10;
const GATHER_SECONDS = 4;
const SHOT_SECONDS = 0.25;
const ICE_SPEED = 1.5;
const GIFT_SECONDS = 30;
const MAX_GIFTS = 4;
const SLOW_SECONDS = 2;
const SLOW_SPEED = 0.5;
/** Everyone with a longer range than this throws or shoots */
const MELEE_RANGE = 16;
/** How much stronger everything gets with every grade */
export const GRADE_POWER = 1.2;
/** A side with fewer nisser than this gets new ones for free */
const FREE_ELVES = 3;
const WALL_SPACING = 22;
/** How close enemies get to the middle of a wall */
const WALL_REACH = STATS.wall.radius + 8;

type Order =
  | { type: 'move'; to: Vec }
  | { type: 'gather'; node: number }
  | { type: 'build'; target: number }
  /** Attacking a building means fighting everything on the way there */
  | { type: 'attack'; target: number };

export type Entity = Vec & {
  id: number;
  side: Side;
  kind: Kind;
  hp: number;
  /** False while a building is under construction */
  complete: boolean;
  completedAt?: number;
  slowedUntil?: number;
  cooldown: number;
  order: Order | null;
  cargo: Resource;
  load: number;
};

type Training = { kind: UnitKind; progress: number };

export type SideState = Cost & {
  leader: LeaderId;
  /** Usually the leader's color, but two sides with the same leader differ */
  color: string;
  queue: Training[];
  /** The path taken through the skill tree, as the choice made at each step */
  skills: number[];
  grade: number;
  advancedAt?: number;
};

export type Shot = { from: Vec; to: Vec; age: number; heals: boolean };

export type Gift = Vec & { id: number };

/**
 * For games against other players, where each player only runs their own side.
 * What happens to the others is told to them instead
 */
export type Peer = {
  side: Side;
  /** Damage to an entity on another side, which its owner takes */
  hurt: (target: Entity, damage: number, slows: boolean) => void;
  /** Wood or gold taken from a tree or mine */
  take: (node: ResourceNode, amount: number) => void;
  /** Only one player drops the gifts, so everyone gets the same */
  dropsGifts: boolean;
  drop: (gift: Gift) => void;
  /** Returns whether an own unit got the gift, or has to wait to hear */
  claim: (gift: Gift) => boolean;
};

/** Only plain data, so it can be sent to another player */
export type Game = {
  time: number;
  nextId: number;
  entities: Entity[];
  nodes: ResourceNode[];
  ice: Ice[];
  gifts: Gift[];
  sides: SideState[];
  shots: Shot[];
  botWave: number;
  winner: Side | null;
};

/** Everything a player can do */
export type Action =
  | { type: 'train'; kind: UnitKind }
  | { type: 'learn'; path: number[] }
  | { type: 'advance' }
  | { type: 'build'; kind: BuildingKind; spots: Vec[]; builders: number[] }
  | { type: 'order'; units: number[]; to: Vec; target?: number; node?: number };

const keepInside = (value: number, max: number, margin = 12) =>
  clamp(value, margin, max - margin);

export const find = <T extends { id: number }>(items: T[], id?: number) =>
  items.find((item) => item.id === id);

export const isBuilding = (e: Entity) => STATS[e.kind].speed === 0;

export const isSoldier = (e: Entity) => !isBuilding(e) && e.kind !== 'elf';

export const getBase = (game: Game, side: Side) =>
  game.entities.find((e) => e.side === side && e.kind === 'base');

export const getUnits = (game: Game, side: Side) =>
  game.entities.filter((e) => e.side === side && !isBuilding(e));

const getBuildings = (game: Game, side: Side, kind: BuildingKind) =>
  game.entities.filter((e) => e.side === side && e.kind === kind && e.complete);

export const getRoom = (game: Game, side: Side) =>
  Math.min(
    MAX_UNITS,
    BASE_ROOM + HOUSE_ROOM * getBuildings(game, side, 'house').length,
  );

/** The skills along a path through the skill tree */
const getSkills = (leader: LeaderId, path: number[]) => {
  const skills: Skill[] = [];
  let options = [LEADERS[leader].skills];
  for (const choice of path) {
    const skill = options[choice];
    if (!skill) break;
    skills.push(skill);
    options = skill.next ?? [];
  }
  return skills;
};

export const bonus = (game: Game, side: Side, effect: Effect, kind?: Kind) => {
  const { leader, skills } = game.sides[side];
  return [LEADERS[leader].perk, ...getSkills(leader, skills)]
    .filter((b) => b.effect === effect && (!b.kind || b.kind === kind))
    .reduce((product, b) => product * b.factor, 1);
};

const getPower = (game: Game, side: Side) =>
  GRADE_POWER ** game.sides[side].grade;

export const addEntity = (game: Game, side: Side, kind: Kind, at: Vec) => {
  const entity: Entity = {
    id: game.nextId++,
    x: at.x,
    y: at.y,
    side,
    kind,
    hp: STATS[kind].hp,
    complete: true,
    cooldown: 0,
    order: null,
    cargo: 'wood',
    load: 0,
  };
  game.entities.push(entity);
  return entity;
};

/** Sends an elf to a nearby resource that is not too crowded */
export const work = (game: Game, elf: Entity, resource: Resource) => {
  const crowding = (node: ResourceNode) =>
    30 *
    game.entities.filter(
      (e) => e.order?.type === 'gather' && e.order.node === node.id,
    ).length;
  const left = game.nodes.filter((node) => node.amount > 0);
  const matching = left.filter((node) => node.resource === resource);
  const [node] = (matching.length > 0 ? matching : left)
    .map((n) => ({ n, score: distance(n, elf) + crowding(n) }))
    .sort((a, b) => a.score - b.score);
  elf.order = node ? { type: 'gather', node: node.n.id } : null;
};

export const spawn = (game: Game, kind: UnitKind, from: Entity) => {
  const length = STATS[from.kind].radius + 14;
  const at = around(from, rand(0, Math.PI * 2), length);
  const unit = addEntity(game, from.side, kind, {
    x: keepInside(at.x, WIDTH),
    y: keepInside(at.y, HEIGHT),
  });
  if (kind === 'elf') {
    const elves = getUnits(game, from.side).filter((e) => e.kind === 'elf');
    work(game, unit, elves.length % 3 === 0 ? 'gold' : 'wood');
  }
};

/** The leader's own color, or another one if a side already has it */
export const pickColors = (leaders: LeaderId[]) =>
  leaders.reduce<string[]>((colors, leader) => {
    const options = [LEADERS[leader], ...Object.values(LEADERS)];
    const { color } = options.find((o) => !colors.includes(o.color))!;
    return [...colors, color];
  }, []);

const createSide = (leader: LeaderId, color: string): SideState => ({
  leader,
  color,
  wood: 120,
  gold: 0,
  queue: [],
  skills: [],
  grade: 0,
});

export const newGame = (leaders: LeaderId[]): Game => {
  const { bases, nodes, ice } = createMap(leaders.length);
  const game: Game = {
    time: 0,
    nextId: 0,
    entities: [],
    nodes,
    ice,
    gifts: [],
    sides: leaders.map((leader, i) =>
      createSide(leader, pickColors(leaders)[i]),
    ),
    shots: [],
    botWave: 4,
    winner: null,
  };
  leaders.forEach((_, side) => {
    const base = addEntity(game, side, 'base', bases[side]);
    for (let i = 0; i < 5; i++) spawn(game, 'elf', base);
  });
  return game;
};

const canAfford = (game: Game, side: Side, cost: Cost) =>
  game.sides[side].wood >= cost.wood && game.sides[side].gold >= cost.gold;

const pay = (game: Game, side: Side, cost: Cost) => {
  game.sides[side].wood -= cost.wood;
  game.sides[side].gold -= cost.gold;
};

export const isUnlocked = (game: Game, side: Side, kind: Kind) =>
  game.sides[side].grade >= (STATS[kind].grade ?? 0);

/** Nobody should be stuck without anyone to collect resources */
export const hasFreeElf = (game: Game, side: Side) =>
  [...getUnits(game, side), ...game.sides[side].queue].filter(
    (unit) => unit.kind === 'elf',
  ).length < FREE_ELVES;

export const canTrain = (game: Game, side: Side, kind: UnitKind) => {
  if (kind === 'elf' && hasFreeElf(game, side)) return true;
  const { leader, queue } = game.sides[side];
  return (
    canAfford(game, side, STATS[kind].cost) &&
    queue.length < MAX_QUEUE &&
    getUnits(game, side).length + queue.length < getRoom(game, side) &&
    (kind === 'elf' ||
      (LEADERS[leader].soldiers.includes(kind) &&
        isUnlocked(game, side, kind) &&
        getBuildings(game, side, 'barracks').length > 0))
  );
};

export const train = (game: Game, side: Side, kind: UnitKind) => {
  if (!canTrain(game, side, kind)) return;
  const isFree = kind === 'elf' && hasFreeElf(game, side);
  if (!isFree) pay(game, side, STATS[kind].cost);
  game.sides[side].queue.push({ kind, progress: 0 });
};

/** The path has to continue from the skills that are already learned */
export const canLearn = (game: Game, side: Side, path: number[]) => {
  const { leader, gold, skills } = game.sides[side];
  return (
    path.length === skills.length + 1 &&
    skills.every((choice, i) => choice === path[i]) &&
    getSkills(leader, path).length === path.length &&
    gold >= SKILL_GOLD[skills.length]
  );
};

export const learn = (game: Game, side: Side, path: number[]) => {
  if (!canLearn(game, side, path)) return;
  const state = game.sides[side];
  state.gold -= SKILL_GOLD[state.skills.length];
  state.skills = path;
};

export const canAdvance = (game: Game, side: Side) => {
  const { grade, gold } = game.sides[side];
  return grade + 1 < GRADES.length && gold >= GRADES[grade + 1].gold;
};

export const advance = (game: Game, side: Side) => {
  if (!canAdvance(game, side)) return;
  const state = game.sides[side];
  state.grade += 1;
  state.gold -= GRADES[state.grade].gold;
  state.advancedAt = game.time;
  for (const e of game.entities) {
    if (e.side === side && isBuilding(e) && e.complete) {
      e.completedAt = game.time;
    }
  }
};

export const canBuild = (game: Game, side: Side, kind: BuildingKind) =>
  canAfford(game, side, STATS[kind].cost) &&
  isUnlocked(game, side, kind) &&
  (BUILDINGS.includes(kind) ||
    LEADERS[game.sides[side].leader].special === kind);

export const canPlace = (game: Game, kind: BuildingKind, at: Vec) => {
  const { radius } = STATS[kind];
  // Walls can stand close together and between trees, to leave no gaps
  const isWall = kind === 'wall';
  const getGap = (e: Entity) =>
    isWall && e.kind === 'wall'
      ? WALL_SPACING - 2
      : radius + STATS[e.kind].radius + 8;
  return (
    at.x === keepInside(at.x, WIDTH, radius + 8) &&
    at.y === keepInside(at.y, HEIGHT, radius + 8) &&
    game.nodes.every(
      (node) => distance(node, at) > radius + (isWall ? 4 : 16),
    ) &&
    game.entities.every((e) => !isBuilding(e) || distance(e, at) > getGap(e))
  );
};

/** Walls are built in a row between the points, other buildings at the end */
export const getSpots = (kind: BuildingKind, from: Vec, to: Vec) => {
  if (kind !== 'wall') return [to];
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const count = Math.floor(distance(from, to) / WALL_SPACING) + 1;
  return Array.from({ length: count }, (_, i) =>
    around(from, angle, i * WALL_SPACING),
  );
};

/** Places buildings and sends the given elves, or the nearest one, to them */
export const build = (
  game: Game,
  side: Side,
  kind: BuildingKind,
  spots: Vec[],
  builders: number[] = [],
) => {
  const placed: Entity[] = [];
  for (const at of spots) {
    if (!canBuild(game, side, kind) || !canPlace(game, kind, at)) continue;
    pay(game, side, STATS[kind].cost);
    const entity = addEntity(game, side, kind, at);
    entity.complete = false;
    entity.hp *= 0.1;
    placed.push(entity);
  }
  if (placed.length === 0) return false;
  const [target] = placed;

  const elves = getUnits(game, side).filter((e) => e.kind === 'elf');
  const chosen = elves.filter((e) => builders.includes(e.id));
  const closest = nearest(
    elves.filter((e) => e.order?.type !== 'build'),
    target,
  );
  if (chosen.length === 0 && closest) chosen.push(closest);
  for (const elf of chosen) elf.order = { type: 'build', target: target.id };
  return true;
};

/** Attack, build, gather or move, depending on what the order points at */
const order = (
  game: Game,
  side: Side,
  action: Extract<Action, { type: 'order' }>,
) => {
  const { to } = action;
  const target = find(game.entities, action.target);
  const node = find(game.nodes, action.node);
  const units = getUnits(game, side).filter((e) => action.units.includes(e.id));
  units.forEach((unit, i) => {
    const isElf = unit.kind === 'elf';
    if (target && target.side !== side) {
      unit.order = { type: 'attack', target: target.id };
    } else if (
      isElf &&
      target &&
      isBuilding(target) &&
      target.hp < STATS[target.kind].hp
    ) {
      unit.order = { type: 'build', target: target.id };
    } else if (isElf && node) {
      unit.order = { type: 'gather', node: node.id };
    } else {
      // Spread the group out in a spiral around the point
      const at = around(to, i * 2.4, UNIT_SPACING * 0.65 * Math.sqrt(i));
      unit.order = {
        type: 'move',
        to: { x: keepInside(at.x, WIDTH), y: keepInside(at.y, HEIGHT) },
      };
    }
  });
};

export const perform = (game: Game, side: Side, action: Action) => {
  switch (action.type) {
    case 'train':
      return train(game, side, action.kind);
    case 'learn':
      return learn(game, side, action.path);
    case 'advance':
      return advance(game, side);
    case 'build':
      build(game, side, action.kind, action.spots, action.builders);
      return;
    case 'order':
      return order(game, side, action);
  }
};

/** Returns true once the entity is within the given distance */
const moveTo = (
  game: Game,
  e: Entity,
  to: Vec,
  within: number,
  dt: number,
  peer?: Peer,
) => {
  const d = distance(e, to);
  if (d <= within + 0.5) return true;
  const speed =
    STATS[e.kind].speed *
    bonus(game, e.side, 'speed', e.kind) *
    (game.time < (e.slowedUntil ?? 0) ? SLOW_SPEED : 1) *
    (game.ice.some((ice) => distance(e, ice) < ice.radius) ? ICE_SPEED : 1);
  const step = Math.min(speed * dt, d - within) / d;
  const next = {
    x: e.x + (to.x - e.x) * step,
    y: e.y + (to.y - e.y) * step,
  };
  const wall = game.entities.find(
    (other) =>
      other.kind === 'wall' &&
      other.side !== e.side &&
      !STATS[e.kind].flies &&
      distance(next, other) < Math.min(WALL_REACH, distance(e, other)),
  );
  if (wall) strike(game, e, wall, peer);
  else Object.assign(e, next);
  return false;
};

const gather = (
  game: Game,
  elf: Entity,
  nodeId: number,
  dt: number,
  peer?: Peer,
) => {
  // Undefined once the node is empty
  const node = find(game.nodes, nodeId);
  if (node && elf.cargo !== node.resource) {
    elf.cargo = node.resource;
    elf.load = 0;
  }
  const missing = CARRY * bonus(game, elf.side, 'carry') - elf.load;
  if (node && missing > 0.01) {
    if (!moveTo(game, elf, node, 20, dt, peer)) return;
    const speed =
      (CARRY / GATHER_SECONDS) *
      bonus(game, elf.side, 'gather') *
      getPower(game, elf.side) *
      dt;
    const amount = Math.min(speed, missing, node.amount);
    elf.load += amount;
    node.amount -= amount;
    peer?.take(node, amount);
    return;
  }
  const dropoff = nearest(
    [
      ...getBuildings(game, elf.side, 'base'),
      ...getBuildings(game, elf.side, 'storage'),
    ],
    elf,
  );
  if (!dropoff) return;
  if (elf.load > 0) {
    const { radius } = STATS[dropoff.kind];
    if (!moveTo(game, elf, dropoff, radius, dt, peer)) return;
    game.sides[elf.side][elf.cargo] += Math.round(elf.load);
    elf.load = 0;
  }
  if (!node) work(game, elf, elf.cargo);
};

const construct = (
  game: Game,
  elf: Entity,
  targetId: number,
  dt: number,
  peer?: Peer,
) => {
  const target = find(game.entities, targetId);
  if (!target || target.hp <= 0 || target.hp >= STATS[target.kind].hp) {
    const next = nearest(
      game.entities.filter((e) => e.side === elf.side && !e.complete),
      elf,
    );
    if (next && distance(next, elf) < 200) {
      elf.order = { type: 'build', target: next.id };
    } else {
      work(game, elf, elf.cargo);
    }
    return;
  }
  const { hp, radius, seconds } = STATS[target.kind];
  if (!moveTo(game, elf, target, radius + 8, dt, peer)) return;
  target.hp = Math.min(hp, target.hp + (hp / seconds) * dt);
  if (target.hp === hp && !target.complete) {
    target.complete = true;
    target.completedAt = game.time;
  }
};

const getRange = (game: Game, e: Pick<Entity, 'side' | 'kind'>) => {
  const { range } = STATS[e.kind];
  return range > MELEE_RANGE
    ? range * bonus(game, e.side, 'range', e.kind)
    : range;
};

/**
 * Stats with skills and grades included. Life divided by damage is the number of
 * hits it takes, also between sides in different grades
 */
export const getStats = (game: Game, side: Side, kind: Kind) => {
  const { hp, damage, speed, type, heals = 0 } = STATS[kind];
  const power = getPower(game, side);
  const protection =
    (type ? bonus(game, side, 'armor', kind) : 1) *
    (speed === 0 ? bonus(game, side, 'walls') : 1);
  const range = getRange(game, { side, kind });
  return {
    hp: (hp * power) / protection,
    damage: damage * power * (type ? bonus(game, side, 'damage', kind) : 1),
    heals: heals * power * bonus(game, side, 'heal', kind),
    /** Only for those who do not have to stand next to the enemy */
    range: range > MELEE_RANGE ? range : 0,
    speed: speed * bonus(game, side, 'speed', kind),
  };
};

const findTarget = (game: Game, e: Entity) => {
  const ordered =
    e.order?.type === 'attack'
      ? find(game.entities, e.order.target)
      : undefined;
  if (e.kind === 'elf' || (ordered && !isBuilding(ordered))) return ordered;

  const sight = Math.max(SIGHT, getRange(game, e));
  const visible = game.entities.filter(
    (other) =>
      other.side !== e.side &&
      other.hp > 0 &&
      distance(e, other) < sight + STATS[other.kind].radius,
  );
  const threats = visible.filter(
    (other) =>
      !isBuilding(other) ||
      (other.kind !== 'base' && STATS[other.kind].damage > 0),
  );
  return nearest(threats, e) ?? ordered ?? nearest(visible, e);
};

const getDamage = (game: Game, e: Entity, target: Entity) => {
  const { damage, type, siege = 1 } = STATS[e.kind];
  const { type: targetType, steady } = STATS[target.kind];
  const isStrong = type && TYPES[type].beats === targetType && !steady;
  return (
    damage *
    (getPower(game, e.side) / getPower(game, target.side)) *
    (isStrong ? 2 : 1) *
    (isSoldier(e) ? bonus(game, e.side, 'damage', e.kind) : 1) *
    (isSoldier(target) ? bonus(game, target.side, 'armor', target.kind) : 1) *
    (isBuilding(target) ? siege * bonus(game, target.side, 'walls') : 1)
  );
};

const shoot = (game: Game, e: Entity, target: Entity, heals = false) => {
  const from = { x: e.x, y: e.y };
  const to = { x: target.x, y: target.y };
  game.shots.push({ from, to, age: 0, heals });
};

export const hurt = (game: Game, e: Entity, damage: number, slows: boolean) => {
  e.hp -= damage;
  if (slows) e.slowedUntil = game.time + SLOW_SECONDS;
};

const strike = (game: Game, e: Entity, target: Entity, peer?: Peer) => {
  if (e.cooldown > 0) return;
  e.cooldown = 1;
  const { range, slows = false, splash = 0 } = STATS[e.kind];
  const hits = game.entities.filter(
    (other) =>
      other === target ||
      (other.side !== e.side && distance(other, target) < splash),
  );
  for (const hit of hits) {
    const damage = getDamage(game, e, hit);
    if (peer && hit.side !== peer.side) {
      peer.hurt(hit, damage, slows);
      // Only the owner decides when something dies
      hurt(game, hit, Math.max(0, Math.min(damage, hit.hp - 1)), slows);
    } else {
      hurt(game, hit, damage, slows);
    }
  }
  if (range > MELEE_RANGE) shoot(game, e, target);
};

/** Healing takes the place of an attack */
const heal = (game: Game, e: Entity) => {
  const { heals } = STATS[e.kind];
  if (!heals || e.cooldown > 0) return;
  const range = getRange(game, e);
  const friend = nearest(
    getUnits(game, e.side).filter(
      (unit) =>
        unit !== e &&
        unit.hp > 0 &&
        unit.hp < STATS[unit.kind].hp &&
        distance(unit, e) < range,
    ),
    e,
  );
  if (!friend) return;
  e.cooldown = 1;
  friend.hp = Math.min(
    STATS[friend.kind].hp,
    friend.hp + heals * bonus(game, e.side, 'heal', e.kind),
  );
  shoot(game, e, friend, true);
};

const act = (game: Game, e: Entity, dt: number, peer?: Peer) => {
  e.cooldown -= dt;
  if (e.order?.type === 'gather') {
    gather(game, e, e.order.node, dt, peer);
    return;
  }
  if (e.order?.type === 'build') {
    construct(game, e, e.order.target, dt, peer);
    return;
  }
  if (e.order?.type === 'move') {
    if (moveTo(game, e, e.order.to, 6, dt, peer)) e.order = null;
    return;
  }
  if (!e.complete) return;
  heal(game, e);
  if (STATS[e.kind].damage === 0) return;

  const target = findTarget(game, e);
  if (!target) {
    e.order = null;
    return;
  }
  const reach = getRange(game, e) + STATS[target.kind].radius;
  if (moveTo(game, e, target, reach, dt, peer)) strike(game, e, target, peer);
};

/** Only moves the own units, if there is a side that is not run here */
const separate = (entities: Entity[], own?: Side) => {
  const isMine = (e: Entity) => own === undefined || e.side === own;
  // Elves at work may overlap, so they never block each other
  const units = entities.filter(
    (e) =>
      !isBuilding(e) && e.order?.type !== 'gather' && e.order?.type !== 'build',
  );
  units.forEach((a, i) => {
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j];
      const d = distance(a, b) || 1;
      if (d >= UNIT_SPACING) continue;
      const push = (UNIT_SPACING - d) / d / 4;
      const dx = (b.x - a.x) * push;
      const dy = (b.y - a.y) * push;
      if (isMine(a)) {
        a.x = keepInside(a.x - dx, WIDTH);
        a.y = keepInside(a.y - dy, HEIGHT);
      }
      if (isMine(b)) {
        b.x = keepInside(b.x + dx, WIDTH);
        b.y = keepInside(b.y + dy, HEIGHT);
      }
    }
  });

  // A crowd must not push anyone through an enemy wall
  for (const wall of entities.filter((e) => e.kind === 'wall')) {
    for (const unit of units) {
      const d = distance(unit, wall) || 1;
      if (unit.side === wall.side || d >= WALL_REACH || !isMine(unit)) continue;
      if (STATS[unit.kind].flies) continue;
      unit.x = wall.x + ((unit.x - wall.x) / d) * WALL_REACH;
      unit.y = wall.y + ((unit.y - wall.y) / d) * WALL_REACH;
    }
  }
};

/** The workshop trains one elf at a time, and each barracks one soldier */
const trainUnits = (game: Game, side: Side, dt: number) => {
  const state = game.sides[side];
  const free = [
    ...getBuildings(game, side, 'base'),
    ...getBuildings(game, side, 'barracks'),
  ];
  for (const item of state.queue) {
    const kind = item.kind === 'elf' ? 'base' : 'barracks';
    const index = free.findIndex((e) => e.kind === kind);
    if (index < 0) continue;
    const [from] = free.splice(index, 1);
    item.progress +=
      (dt / STATS[item.kind].seconds) *
      bonus(game, side, 'training', item.kind);
    if (item.progress >= 1) spawn(game, item.kind, from);
  }
  state.queue = state.queue.filter((item) => item.progress < 1);
};

const dropAndCollectGifts = (game: Game, dt: number, peer?: Peer) => {
  const isTime =
    Math.floor(game.time / GIFT_SECONDS) >
    Math.floor((game.time - dt) / GIFT_SECONDS);
  if (isTime && game.gifts.length < MAX_GIFTS && (peer?.dropsGifts ?? true)) {
    const gift = {
      id: game.nextId++,
      x: WIDTH / 2 + rand(-80, 80),
      y: rand(60, HEIGHT - 60),
    };
    game.gifts.push(gift);
    peer?.drop(gift);
  }
  game.gifts = game.gifts.filter((gift) => {
    const finder = game.entities.find(
      (e) =>
        !isBuilding(e) &&
        distance(e, gift) < 24 &&
        (!peer || e.side === peer.side),
    );
    if (!finder || (peer && !peer.claim(gift))) return true;
    game.sides[finder.side].gold += GIFT_GOLD;
    return false;
  });
};

export const ageShots = (game: Game, dt: number) => {
  for (const shot of game.shots) shot.age += dt / SHOT_SECONDS;
  game.shots = game.shots.filter((shot) => shot.age < 1);
};

/** Runs every side, or only the own side when playing against others */
export const update = (game: Game, dt: number, peer?: Peer) => {
  if (game.winner !== null) return;
  game.time += dt;
  const isMine = (side: Side) => !peer || side === peer.side;

  game.sides.forEach((state, side) => {
    // Sides without a workshop are out of the game
    if (!isMine(side) || !getBase(game, side)) return;
    trainUnits(game, side, dt);
    state.gold += (bonus(game, side, 'income') - 1) * dt;
  });
  for (const e of game.entities) if (isMine(e.side)) act(game, e, dt, peer);
  separate(game.entities, peer?.side);
  dropAndCollectGifts(game, dt, peer);

  for (const e of game.entities) {
    if (!isMine(e.side) || !isBuilding(e) || e.hp <= 0) continue;
    if (e.complete) {
      const repaired = (bonus(game, e.side, 'repair') - 1) * dt;
      e.hp = Math.min(STATS[e.kind].hp, e.hp + repaired);
    }
    if (e.kind === 'base' && game.time > STORM_START) {
      e.hp -= STORM_DAMAGE * dt;
    }
  }

  ageShots(game, dt);
  game.nodes = game.nodes.filter((node) => node.amount > 0);

  // Whoever loses their workshop loses everything, and the last one standing
  // wins. The bot is the last side and wins exact ties, so waiting for the
  // storm is not enough
  const bases = game.entities.filter((e) => e.kind === 'base');
  const standing = bases.filter((e) => e.hp > 0).map((e) => e.side);
  if (standing.length <= 1 && bases.length > 0) {
    game.winner = bases.reduce((a, b) => (b.hp >= a.hp ? b : a)).side;
  }
  game.entities = game.entities.filter(
    (e) => e.hp > 0 && standing.includes(e.side),
  );
};
