// Pure game logic for AbakuaWar — no React in here, so it is easy to test.

export type Side = 'player' | 'enemy';
export type UnitType =
  | 'club'
  | 'sling'
  | 'bullRider'
  | 'sword'
  | 'bow'
  | 'knight'
  | 'laserSword'
  | 'blaster'
  | 'rocketRider';
export type ProjectileKind = 'stone' | 'arrow' | 'laser';
export type Status = 'ready' | 'playing' | 'won' | 'lost';
export type TurretType = 'catapult' | 'crossbow' | 'laserTurret';

export type UnitStats = {
  name: string;
  cost: number;
  hp: number;
  damage: number;
  range: number; // edge-to-edge distance the unit can hit from
  cooldown: number; // seconds between attacks
  speed: number; // px per second
  trainTime: number; // seconds in the queue
  size: number; // how wide the unit is
  projectile?: ProjectileKind; // ranged units shoot one of these
  rider?: boolean; // a small cow riding a big cow
};

export const UNITS: Record<UnitType, UnitStats> = {
  // Steinalderen
  club: {
    name: 'Klubbe',
    cost: 15,
    hp: 40,
    damage: 7,
    range: 3,
    cooldown: 0.9,
    speed: 16,
    trainTime: 1,
    size: 10,
  },
  sling: {
    name: 'Sprettert',
    cost: 25,
    hp: 26,
    damage: 6,
    range: 50,
    cooldown: 1.2,
    speed: 14,
    trainTime: 1.4,
    size: 10,
    projectile: 'stone',
  },
  bullRider: {
    name: 'Okserytter',
    cost: 70,
    hp: 130,
    damage: 11,
    range: 5,
    cooldown: 1.1,
    speed: 20,
    trainTime: 2.4,
    size: 14,
    rider: true,
  },
  // Middelalderen
  sword: {
    name: 'Sverd',
    cost: 35,
    hp: 85,
    damage: 15,
    range: 3,
    cooldown: 0.9,
    speed: 16,
    trainTime: 1.2,
    size: 10,
  },
  bow: {
    name: 'Bue',
    cost: 55,
    hp: 55,
    damage: 13,
    range: 58,
    cooldown: 1.2,
    speed: 14,
    trainTime: 1.6,
    size: 10,
    projectile: 'arrow',
  },
  knight: {
    name: 'Ridder',
    cost: 130,
    hp: 290,
    damage: 26,
    range: 7,
    cooldown: 1.1,
    speed: 22,
    trainTime: 2.8,
    size: 14,
    rider: true,
  },
  // Fremtiden
  laserSword: {
    name: 'Lasersverd',
    cost: 80,
    hp: 180,
    damage: 32,
    range: 4,
    cooldown: 0.8,
    speed: 18,
    trainTime: 1.2,
    size: 10,
  },
  blaster: {
    name: 'Laserpistol',
    cost: 110,
    hp: 110,
    damage: 28,
    range: 65,
    cooldown: 1,
    speed: 14,
    trainTime: 1.6,
    size: 10,
    projectile: 'laser',
  },
  rocketRider: {
    name: 'Rakettrytter',
    cost: 240,
    hp: 650,
    damage: 55,
    range: 7,
    cooldown: 1,
    speed: 24,
    trainTime: 3,
    size: 14,
    rider: true,
  },
};

export type TurretStats = {
  name: string;
  cost: number;
  damage: number;
  range: number; // how far from the base it can shoot
  cooldown: number;
  projectile: ProjectileKind;
};

export const TURRETS: Record<TurretType, TurretStats> = {
  catapult: {
    name: 'Steinkatapult',
    cost: 80,
    damage: 16,
    range: 75,
    cooldown: 1.8,
    projectile: 'stone',
  },
  crossbow: {
    name: 'Armbrøst',
    cost: 250,
    damage: 20,
    range: 85,
    cooldown: 1,
    projectile: 'arrow',
  },
  laserTurret: {
    name: 'Lasertårn',
    cost: 600,
    damage: 42,
    range: 95,
    cooldown: 0.85,
    projectile: 'laser',
  },
};

// Slot 1 is free, slot 2 and 3 must be bought (and need a later age)
export const SLOT_COSTS = [0, 150, 400];
export const SELL_REFUND = 0.5;
// Height of each tower slot on the barn wall
export const SLOT_Y = [46, 56, 66];

export type Age = {
  name: string;
  units: UnitType[];
  turret: TurretType;
  maxSlots: number;
  income: number; // player gold per second in this age
  botIncome: number;
  xpToNext: number | null; // total XP needed to reach the next age
  special: { name: string; damage: number; color: string };
};

export const AGES: Age[] = [
  {
    name: 'Steinalderen',
    units: ['club', 'sling', 'bullRider'],
    turret: 'catapult',
    maxSlots: 1,
    income: 5,
    botIncome: 4.6,
    xpToNext: 300,
    special: { name: 'Steinras', damage: 25, color: '#9aa3ad' },
  },
  {
    name: 'Middelalderen',
    units: ['sword', 'bow', 'knight'],
    turret: 'crossbow',
    maxSlots: 2,
    income: 8,
    botIncome: 7.5,
    xpToNext: 1000,
    special: { name: 'Pilregn', damage: 50, color: '#cfd8e0' },
  },
  {
    name: 'Fremtiden',
    units: ['laserSword', 'blaster', 'rocketRider'],
    turret: 'laserTurret',
    maxSlots: 3,
    income: 12,
    botIncome: 11.5,
    xpToNext: null,
    special: { name: 'Laserregn', damage: 90, color: '#5cf2ff' },
  },
];

export const FIELD = {
  width: 240,
  ground: 86,
  playerBase: 26, // right edge of the player's base
  enemyBase: 214, // left edge of the enemy's base
  spawn: { player: 14, enemy: 226 } as Record<Side, number>,
};

const GAP = 2; // space between cows on the same side
const MISS_DISTANCE = 6; // a shot this far past its target has missed
const MAX_QUEUE = 5;
const MAX_UNITS = 12;
const BASE_DAMAGE_MULTIPLIER = 2;

export const BASE_HP = 800;
export const KILL_BOUNTY = 0.5; // share of the unit's cost you get as gold for a kill
export const PASSIVE_XP = 1; // XP per second, so nobody gets stuck in an age
export const SPECIAL_COOLDOWN = 40;
const SPECIAL_FIRST_READY = 20;

const BOT_WEIGHTS = [40, 35, 25]; // melee, ranged, rider
const BOT_FIRST_TOWER = 20; // seconds before the bot starts saving for towers
const BOT_SIEGE_RANGE = 60; // player cows this close: stop saving, defend

export type Unit = {
  id: number;
  side: Side;
  type: UnitType;
  x: number;
  hp: number;
  cooldown: number;
  anim: number; // > 0 while attacking (for the lunge)
  hit: number; // > 0 right after taking damage (for the white flash)
};

// A cow that just died: shown falling over for a short moment
export type Corpse = {
  id: number;
  side: Side;
  type: UnitType;
  x: number;
  age: number;
};
export const CORPSE_TIME = 0.6;
export const MESSAGE_TIME = 3;

export type Message = { id: number; side: Side; text: string; age: number };

export type Stats = {
  kills: number; // enemy cows you killed
  lost: number; // your own cows that died
  sent: number; // cows you trained
  goldEarned: number;
};
export const SHAKE_TIME = 0.25;

export type Projectile = {
  id: number;
  side: Side;
  kind: ProjectileKind;
  x: number;
  startX: number;
  targetX: number;
  damage: number;
  fromY?: number; // set when fired from a tower
};
// Towers hit the big riders extra hard, so they counter rider spam
export const TOWER_RIDER_BONUS = 2;

export type Turret = { type: TurretType; cooldown: number };

export type Queued = { type: UnitType; progress: number };

export type Effect = {
  id: number;
  x: number;
  y: number;
  text: string;
  age: number;
};

export type World = {
  status: Status;
  time: number;
  gold: number;
  enemyGold: number;
  baseHp: Record<Side, number>;
  age: Record<Side, number>;
  xp: Record<Side, number>;
  units: Unit[];
  slots: Record<Side, (Turret | null)[]>; // one entry per owned slot
  botBuildTimer: number;
  projectiles: Projectile[];
  queue: Record<Side, Queued[]>;
  effects: Effect[];
  corpses: Corpse[];
  message: Message | null; // banner shown when someone reaches a new age
  stats: Stats;
  shake: Record<Side, number>; // > 0 while a base is shaking
  botNext: UnitType;
  botTimer: number;
  specialReadyAt: number;
  rain: { age: number; drops: number[]; color: string } | null;
  nextId: number;
};

const pickBotUnit = (age: number, rng: () => number): UnitType => {
  const units = AGES[age].units;
  const total = BOT_WEIGHTS.reduce((sum, w) => sum + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < units.length; i++) {
    roll -= BOT_WEIGHTS[i];
    if (roll < 0) return units[i];
  }
  return units[0];
};

export const createWorld = (
  status: Status = 'ready',
  rng: () => number = Math.random,
): World => ({
  status,
  time: 0,
  gold: 50,
  enemyGold: 40,
  baseHp: { player: BASE_HP, enemy: BASE_HP },
  age: { player: 0, enemy: 0 },
  xp: { player: 0, enemy: 0 },
  units: [],
  slots: { player: [null], enemy: [null] },
  botBuildTimer: 8,
  projectiles: [],
  queue: { player: [], enemy: [] },
  effects: [],
  corpses: [],
  message: null,
  stats: { kills: 0, lost: 0, sent: 0, goldEarned: 0 },
  shake: { player: 0, enemy: 0 },
  botNext: pickBotUnit(0, rng),
  botTimer: 2,
  specialReadyAt: SPECIAL_FIRST_READY,
  rain: null,
  nextId: 1,
});

export const dirOf = (side: Side) => (side === 'player' ? 1 : -1);
const other = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

const hurt = (u: Unit, damage: number) => {
  u.hp -= damage;
  u.hit = 0.12;
};

const aliveCount = (world: World, side: Side) =>
  world.units.filter((u) => u.side === side).length + world.queue[side].length;

export const canBuy = (world: World, type: UnitType) =>
  world.status === 'playing' &&
  AGES[world.age.player].units.includes(type) &&
  world.gold >= UNITS[type].cost &&
  world.queue.player.length < MAX_QUEUE &&
  aliveCount(world, 'player') < MAX_UNITS + MAX_QUEUE;

export const buy = (world: World, type: UnitType) => {
  if (!canBuy(world, type)) return false;
  world.gold -= UNITS[type].cost;
  world.queue.player.push({ type, progress: 0 });
  world.stats.sent++;
  return true;
};

export const xpToNext = (world: World, side: Side) =>
  AGES[world.age[side]].xpToNext;

export const canAdvance = (world: World) => {
  const needed = xpToNext(world, 'player');
  return (
    world.status === 'playing' && needed !== null && world.xp.player >= needed
  );
};

export const advanceAge = (world: World) => {
  if (!canAdvance(world)) return false;
  world.age.player++;
  announceAge(world, 'player');
  return true;
};

// ---- Towers ----

export const nextSlotCost = (world: World, side: Side) => {
  const owned = world.slots[side].length;
  if (owned >= SLOT_COSTS.length) return null;
  return SLOT_COSTS[owned];
};

export const slotUnlocked = (world: World, side: Side, index: number) =>
  index < AGES[world.age[side]].maxSlots;

export const canBuySlot = (world: World) => {
  const cost = nextSlotCost(world, 'player');
  return (
    world.status === 'playing' &&
    cost !== null &&
    slotUnlocked(world, 'player', world.slots.player.length) &&
    world.gold >= cost
  );
};

export const buySlot = (world: World) => {
  if (!canBuySlot(world)) return false;
  world.gold -= nextSlotCost(world, 'player')!;
  world.slots.player.push(null);
  return true;
};

export const currentTurret = (world: World, side: Side) =>
  AGES[world.age[side]].turret;

export const canBuild = (world: World, index: number) =>
  world.status === 'playing' &&
  index < world.slots.player.length &&
  world.slots.player[index] === null &&
  world.gold >= TURRETS[currentTurret(world, 'player')].cost;

export const build = (world: World, index: number) => {
  if (!canBuild(world, index)) return false;
  const type = currentTurret(world, 'player');
  world.gold -= TURRETS[type].cost;
  world.slots.player[index] = { type, cooldown: 0.5 };
  return true;
};

export const sellValue = (type: TurretType) =>
  Math.round(TURRETS[type].cost * SELL_REFUND);

export const sell = (world: World, index: number) => {
  const turret = world.slots.player[index];
  if (world.status !== 'playing' || !turret) return false;
  world.gold += sellValue(turret.type);
  world.slots.player[index] = null;
  return true;
};

// Bot: is one of the player's cows close to the bot's barn?
const botUnderSiege = (world: World) =>
  world.units.some(
    (u) => u.side === 'player' && FIELD.enemyBase - u.x < BOT_SIEGE_RANGE,
  );

// Bot: wants a tower in every empty slot. When nobody is attacking it, it
// saves up for it instead of buying cows.
const botWantsTower = (world: World) =>
  world.slots.enemy.includes(null) && world.time >= BOT_FIRST_TOWER;

// Bot: fills empty slots, buys new slots and swaps old towers for new ones
const botBuild = (world: World, rng: () => number) => {
  const slots = world.slots.enemy;
  const type = currentTurret(world, 'enemy');
  const cost = TURRETS[type].cost;
  const empty = slots.indexOf(null);
  if (empty !== -1 && botWantsTower(world) && world.enemyGold >= cost) {
    world.enemyGold -= cost;
    slots[empty] = { type, cooldown: 0.5 };
    return;
  }
  const spare = world.enemyGold - 60;
  const slotCost = nextSlotCost(world, 'enemy');
  if (
    slotCost !== null &&
    slotUnlocked(world, 'enemy', slots.length) &&
    spare >= slotCost + cost * 0.5
  ) {
    world.enemyGold -= slotCost;
    slots.push(null);
    return;
  }
  const old = slots.findIndex((t) => t !== null && t.type !== type);
  if (
    old !== -1 &&
    rng() < 0.5 &&
    spare + sellValue(slots[old]!.type) >= cost
  ) {
    world.enemyGold += sellValue(slots[old]!.type) - cost;
    slots[old] = { type, cooldown: 0.5 };
  }
};

const fireTurrets = (world: World, side: Side, dt: number) => {
  const dir = dirOf(side);
  const edge = side === 'player' ? FIELD.playerBase : FIELD.enemyBase;
  world.slots[side].forEach((turret, index) => {
    if (!turret) return;
    const stats = TURRETS[turret.type];
    turret.cooldown -= dt;
    if (turret.cooldown > 0) return;
    let target: Unit | null = null;
    let best = Infinity;
    for (const e of world.units) {
      if (e.side === side || e.hp <= 0) continue;
      const dist = dir * (e.x - edge);
      if (dist >= -4 && dist <= stats.range && dist < best) {
        best = dist;
        target = e;
      }
    }
    if (!target) return;
    turret.cooldown = stats.cooldown;
    const startX = edge + dir * 4;
    world.projectiles.push({
      id: world.nextId++,
      side,
      kind: stats.projectile,
      x: startX,
      startX,
      targetX: target.x,
      damage: stats.damage,
      fromY: SLOT_Y[index] - 5,
    });
  });
};

export const currentSpecial = (world: World) => AGES[world.age.player].special;

export const specialReady = (world: World) =>
  world.status === 'playing' && world.time >= world.specialReadyAt;

export const castSpecial = (world: World, rng: () => number = Math.random) => {
  if (!specialReady(world)) return false;
  const special = currentSpecial(world);
  world.specialReadyAt = world.time + SPECIAL_COOLDOWN;
  for (const u of world.units) {
    if (u.side === 'enemy') hurt(u, special.damage);
  }
  const drops = Array.from({ length: 24 }, () => 40 + rng() * 170);
  world.rain = { age: 0, drops, color: special.color };
  removeDead(world);
  return true;
};

// Ranged cows stand still while shooting. If one stands on the spawn
// point, new cows may still spawn on top of it instead of getting stuck.
const blocksFriends = (u: Unit) => !UNITS[u.type].projectile;

const spawnClear = (world: World, side: Side, type: UnitType) =>
  !world.units.some(
    (u) =>
      u.side === side &&
      blocksFriends(u) &&
      Math.abs(u.x - FIELD.spawn[side]) <
        (UNITS[u.type].size + UNITS[type].size) / 2 + GAP,
  );

const announceAge = (world: World, side: Side) => {
  const age = AGES[world.age[side]].name.toLowerCase();
  world.message = {
    id: world.nextId++,
    side,
    text:
      side === 'player'
        ? `Abakua går inn i ${age}!`
        : `Thildekua har gått til ${age}!`,
    age: 0,
  };
};

const removeDead = (world: World) => {
  const dead = world.units.filter((u) => u.hp <= 0);
  if (dead.length === 0) return;
  for (const u of dead) {
    world.corpses.push({
      id: u.id,
      side: u.side,
      type: u.type,
      x: u.x,
      age: 0,
    });
    const cost = UNITS[u.type].cost;
    const killer = other(u.side);
    world.xp[killer] += cost;
    if (killer === 'player') world.stats.kills++;
    else world.stats.lost++;
    if (killer === 'player') {
      const bounty = Math.round(cost * KILL_BOUNTY);
      world.gold += bounty;
      world.stats.goldEarned += bounty;
      world.effects.push({
        id: world.nextId++,
        x: u.x,
        y: FIELD.ground - 20,
        text: `+${bounty}`,
        age: 0,
      });
    } else {
      world.enemyGold += Math.round(cost * KILL_BOUNTY * 0.6);
    }
  }
  world.units = world.units.filter((u) => u.hp > 0);
};

const damageBase = (world: World, side: Side, amount: number) => {
  world.shake[side] = SHAKE_TIME;
  world.baseHp[side] = Math.max(
    0,
    world.baseHp[side] - amount * BASE_DAMAGE_MULTIPLIER,
  );
};

export const step = (
  world: World,
  dt: number,
  rng: () => number = Math.random,
) => {
  if (world.status !== 'playing') return;
  world.time += dt;

  // Passive income and XP
  world.gold += AGES[world.age.player].income * dt;
  world.stats.goldEarned += AGES[world.age.player].income * dt;
  world.enemyGold +=
    AGES[world.age.enemy].botIncome * Math.min(1.3, 1 + world.time / 600) * dt;
  world.xp.player += PASSIVE_XP * dt;
  world.xp.enemy += PASSIVE_XP * dt;

  // Bot: goes to the next age as soon as it can
  const botNeeds = xpToNext(world, 'enemy');
  if (botNeeds !== null && world.xp.enemy >= botNeeds) {
    world.age.enemy++;
    announceAge(world, 'enemy');
    world.botNext = pickBotUnit(world.age.enemy, rng);
  }

  // Bot: towers
  world.botBuildTimer -= dt;
  if (world.botBuildTimer <= 0) {
    botBuild(world, rng);
    world.botBuildTimer = botWantsTower(world) ? 1 : 4 + rng() * 6;
  }

  // Bot: decides randomly what it wants next, saves up for it, then buys it
  world.botTimer -= dt;
  if (world.botTimer <= 0) {
    const cost = UNITS[world.botNext].cost;
    const saving =
      botWantsTower(world) &&
      !botUnderSiege(world) &&
      world.enemyGold - cost < TURRETS[currentTurret(world, 'enemy')].cost &&
      world.units.some((u) => u.side === 'enemy');
    if (
      !saving &&
      world.enemyGold >= cost &&
      world.queue.enemy.length < 3 &&
      aliveCount(world, 'enemy') < MAX_UNITS
    ) {
      world.enemyGold -= cost;
      world.queue.enemy.push({ type: world.botNext, progress: 0 });
      world.botNext = pickBotUnit(world.age.enemy, rng);
      world.botTimer = 0.6 + rng() * 1.6;
    } else {
      world.botTimer = 0.3;
    }
  }

  // Training queues
  for (const side of ['player', 'enemy'] as Side[]) {
    const head = world.queue[side][0];
    if (!head) continue;
    const stats = UNITS[head.type];
    head.progress = Math.min(stats.trainTime, head.progress + dt);
    if (
      head.progress >= stats.trainTime &&
      spawnClear(world, side, head.type)
    ) {
      world.queue[side].shift();
      world.units.push({
        id: world.nextId++,
        side,
        type: head.type,
        x: FIELD.spawn[side],
        hp: stats.hp,
        cooldown: 0.3,
        anim: 0,
        hit: 0,
      });
    }
  }

  // Units: attack if something is in range, otherwise walk forward
  for (const u of world.units) {
    if (u.hp <= 0) continue;
    const stats = UNITS[u.type];
    const dir = dirOf(u.side);
    u.cooldown -= dt;
    u.anim = Math.max(0, u.anim - dt);
    u.hit = Math.max(0, u.hit - dt);

    let target: Unit | null = null;
    let gap = Infinity;
    for (const e of world.units) {
      if (e.side === u.side || e.hp <= 0) continue;
      const ahead = dir * (e.x - u.x);
      if (ahead < -stats.size / 2) continue;
      const g = Math.abs(e.x - u.x) - (stats.size + UNITS[e.type].size) / 2;
      if (g < gap) {
        gap = g;
        target = e;
      }
    }

    const baseGap =
      dir === 1
        ? FIELD.enemyBase - (u.x + stats.size / 2)
        : u.x - stats.size / 2 - FIELD.playerBase;

    const hitUnit = target !== null && gap <= stats.range;
    const hitBase = !hitUnit && baseGap <= stats.range && baseGap < gap;

    if (hitUnit || hitBase) {
      if (u.cooldown <= 0) {
        u.cooldown = stats.cooldown;
        u.anim = 0.2;
        if (stats.projectile) {
          const targetX = hitUnit
            ? target!.x
            : dir === 1
              ? FIELD.enemyBase
              : FIELD.playerBase;
          world.projectiles.push({
            id: world.nextId++,
            side: u.side,
            kind: stats.projectile,
            x: u.x + dir * 6,
            startX: u.x + dir * 6,
            targetX,
            damage: stats.damage,
          });
        } else if (hitUnit) {
          hurt(target!, stats.damage);
        } else {
          damageBase(world, other(u.side), stats.damage);
        }
      }
      continue;
    }

    // Wait behind friendly cows instead of walking through them
    const blocked = world.units.some((f) => {
      if (f === u || f.side !== u.side) return false;
      const ahead = dir * (f.x - u.x);
      return ahead > 0 && ahead < (stats.size + UNITS[f.type].size) / 2 + GAP;
    });
    if (!blocked && gap > 0) {
      u.x += dir * stats.speed * dt;
    }
  }

  // Towers
  fireTurrets(world, 'player', dt);
  fireTurrets(world, 'enemy', dt);

  // Projectiles hit the first enemy cow they reach, or the base. If the
  // target died on the way, the shot lands in the snow where it aimed.
  world.projectiles = world.projectiles.filter((p) => {
    const dir = dirOf(p.side);
    p.x += dir * (p.kind === 'laser' ? 200 : 110) * dt;
    const hit = world.units.find(
      (u) =>
        u.side !== p.side &&
        u.hp > 0 &&
        Math.abs(u.x - p.x) < UNITS[u.type].size / 2,
    );
    if (hit) {
      const bonus =
        p.fromY !== undefined && UNITS[hit.type].rider ? TOWER_RIDER_BONUS : 1;
      hurt(hit, p.damage * bonus);
      return false;
    }
    const baseEdge = dir === 1 ? FIELD.enemyBase : FIELD.playerBase;
    if (dir * (p.x - baseEdge) >= 0) {
      damageBase(world, other(p.side), p.damage);
      return false;
    }
    if (dir * (p.x - p.targetX) > MISS_DISTANCE) return false;
    return p.x > 0 && p.x < FIELD.width;
  });

  removeDead(world);

  // Effects
  if (world.message) {
    world.message.age += dt;
    if (world.message.age > MESSAGE_TIME) world.message = null;
  }
  for (const c of world.corpses) c.age += dt;
  world.corpses = world.corpses.filter((c) => c.age < CORPSE_TIME);
  world.shake.player = Math.max(0, world.shake.player - dt);
  world.shake.enemy = Math.max(0, world.shake.enemy - dt);
  for (const e of world.effects) e.age += dt;
  world.effects = world.effects.filter((e) => e.age < 1);
  if (world.rain) {
    world.rain.age += dt;
    if (world.rain.age > 0.8) world.rain = null;
  }

  if (world.baseHp.enemy <= 0) world.status = 'won';
  else if (world.baseHp.player <= 0) world.status = 'lost';
};
