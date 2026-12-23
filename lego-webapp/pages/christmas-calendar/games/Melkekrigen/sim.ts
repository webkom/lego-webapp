import { mulberry } from '../engine/math';
import {
  BARN_COLORS,
  BUILDING_IDS,
  COWS,
  COW_IDS,
  DECOR,
  MAP_SIZE,
  NPCS,
  PAIL_START,
  PROTECTION_MS,
  SETTLER_SPEED,
  addHerd,
  attackOf,
  barnRoom,
  barrowLoad,
  barrowSpeed,
  bonusOf,
  buildingCost,
  carryOf,
  farmCost,
  fight,
  farmName,
  findSpawn,
  herd,
  herdSize,
  newFarm,
  npcFarm,
  queueEnd,
  raidMs,
  renameCost,
  settle,
  subHerd,
  tooClose,
  trainMs,
  travelMs,
} from './rules';
import { canBuildOn } from './terrain';
import type { Battle, Farm, Herd, NpcHit } from './rules';
import type { Vec } from '../engine/math';

const START_MILK = 150;
const NEW_FARM_MILK = 300;
export const MAX_QUEUE = 8;
const MAX_REPORTS = 12;
export const NAME_LENGTH = 20;

export type RaidKind = 'raid' | 'scout' | 'settle' | 'help' | 'milk';

export type Raid = {
  id: number;
  uid: number;
  kind: RaidKind;
  farm: string;
  target: string;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  cows: Herd;
  /** Milk on its way to another farm */
  milk?: number;
  /** Level of the Fjøs they left, decides how much they carry */
  dairy?: number;
  sent: number;
  arrive: number;
  /** What happened, unknown to the player until the cows are home */
  result?: {
    home: number;
    lost: Herd;
    loot: number;
    report: Report;
    fence: number;
    decor: number[];
    defenders: Herd;
    /** They took Gullspannet */
    pail: boolean;
  };
};

export type Intel = {
  target: string;
  at: number;
  milk: number;
  cows: Herd;
  fence: number;
  decor: number[];
};

export type Report = {
  id: string;
  at: number;
  kind: RaidKind | 'defence' | 'caught';
  name: string;
  /** The farm it was about, to find it on the map */
  place?: string;
  won: boolean;
  loot: number;
  lost: Herd;
  killed: Herd;
  found?: { milk: number; cows: Herd };
  pail?: boolean;
};

/** Doubles the milk on the farm it stands on, and can only be won in battle */
export type Pail = {
  place: string;
  /** Whose it is, or which computer farm it stands on */
  name: string;
  since: number;
  /** Still on its way to `place` */
  coming: boolean;
};

export type PailNews = { at: number; name: string; from: string };

export type Player = {
  uid: number;
  name: string;
  /** The name on Abakus, which nobody else can use */
  username: string;
  renames: number;
  protectedUntil: number;
  /** Has attacked another player, which completes the slot */
  attacked: boolean;
  /** When the last level was added, decides who is first when it's even */
  grewAt: number;
  farms: Farm[];
  reports: Report[];
  intel: Intel[];
};

export type Sim = {
  pail: Pail;
  pailNews: PailNews[];
  /** What is left on the computer farms, the same for everyone */
  npc: Record<string, NpcHit>;
  time: number;
  count: number;
  players: Record<number, Player>;
  raids: Raid[];
};

export type Entry = { at: number; uid: number; name: string; action: unknown };

export type Action =
  | ['join']
  | ['name' | 'player', string, string]
  | ['upgrade', string, number]
  | ['train', string, number, number]
  | ['color' | 'decor', string, number]
  | ['place', string, number, number, number]
  | ['scout' | 'help', string, string, ...number[]]
  | ['raid' | 'milk', string, string, ...number[], 'more']
  | ['barrow', string, string, number]
  | ['settle', string, number, number];

export const newSim = (): Sim => ({
  time: 0,
  count: 0,
  pail: {
    place: PAIL_START.id,
    name: PAIL_START.name,
    since: 0,
    coming: false,
  },
  pailNews: [],
  npc: {},
  players: {},
  raids: [],
});

export const cleanName = (raw: unknown) =>
  typeof raw === 'string'
    ? raw
        .replace(/[^\p{L}\p{N} .,!?'&-]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, NAME_LENGTH)
    : '';

export const nameTaken = (sim: Sim, uid: number, name: string) =>
  Object.values(sim.players).some(
    (p) =>
      p.uid !== uid &&
      [p.name, p.username].some((n) => n.toLowerCase() === name.toLowerCase()),
  );

export const allFarms = (sim: Sim) =>
  Object.values(sim.players).flatMap((p) => p.farms);

const ownerOf = (sim: Sim, farmId: string) =>
  Object.values(sim.players).find((p) => p.farms.some((f) => f.id === farmId));

const edit = (player: Player, id: string, change: (farm: Farm) => Farm) => {
  player.farms = player.farms.map((f) => (f.id === id ? change(f) : f));
};

const report = (player: Player, entry: Report) => {
  player.reports = [entry, ...player.reports].slice(0, MAX_REPORTS);
};

export const freeRoom = (sim: Sim, farm: Farm) =>
  Math.max(
    0,
    barnRoom(farm.barn) -
      herdSize(farm.cows) -
      farm.queue.reduce((sum, b) => sum + b.n, 0) -
      sim.raids
        .filter(
          (raid) =>
            (raid.kind === 'help' ? raid.target : raid.farm) === farm.id,
        )
        .reduce((sum, raid) => sum + herdSize(raid.cows), 0),
  );

export const barrowOut = (sim: Sim, farm: Farm) =>
  sim.raids.some(
    (r) => r.kind === 'milk' && r.farm === farm.id && !herdSize(r.cows),
  );

const settlers = (sim: Sim) => sim.raids.filter((r) => r.kind === 'settle');

export const nextFarmCost = (sim: Sim, player: Player) =>
  farmCost(
    player.farms.length +
      settlers(sim).filter((r) => r.uid === player.uid).length,
  );

export const canSettle = (sim: Sim, spot: Vec) =>
  Math.min(spot.x, spot.y) >= 2 &&
  Math.max(spot.x, spot.y) <= MAP_SIZE - 2 &&
  canBuildOn(spot) &&
  !tooClose(spot, [
    ...NPCS,
    ...allFarms(sim),
    ...settlers(sim).map((r) => ({ x: r.tx, y: r.ty })),
  ]);

// Time -----------------------------------------------------------------------

const dueAt = (raid: Raid) => raid.result?.home ?? raid.arrive;

const comeHome = (sim: Sim, raid: Raid, player: Player, now: number) => {
  sim.raids = sim.raids.filter((r) => r !== raid);
  const { lost, loot, report: news, fence, decor, pail } = raid.result!;
  if (raid.kind !== 'milk') report(player, { ...news, at: now });
  if (news.found) {
    player.intel = [
      { ...news.found, target: raid.target, at: news.at, fence, decor },
      ...player.intel.filter((i) => i.target !== raid.target),
    ].slice(0, 10);
  }
  edit(player, raid.farm, (f) => {
    const farm = settle(f, now);
    return {
      ...farm,
      milk: farm.milk + loot,
      cows: addHerd(farm.cows, subHerd(raid.cows, lost)),
      pail: farm.pail || pail,
    };
  });
  if (pail) {
    player.protectedUntil = 0;
    sim.pail = { ...sim.pail, since: now, coming: false };
  }
};

const arrive = (sim: Sim, raid: Raid, player: Player, now: number) => {
  if (raid.kind === 'settle') {
    sim.raids = sim.raids.filter((r) => r !== raid);
    const n = player.farms.length;
    player.grewAt = now;
    player.farms.push(
      newFarm(
        `${player.uid}-${n}`,
        farmName(player.uid, n),
        { x: raid.tx, y: raid.ty },
        now,
        NEW_FARM_MILK,
      ),
    );
    report(player, {
      id: `${raid.id}`,
      at: now,
      kind: 'settle',
      name: farmName(player.uid, n),
      won: true,
      loot: 0,
      lost: herd(),
      killed: herd(),
    });
    return;
  }

  if (raid.kind === 'help') {
    sim.raids = sim.raids.filter((r) => r !== raid);
    edit(player, raid.target, (f) => {
      const farm = settle(f, now);
      return { ...farm, cows: addHerd(farm.cows, raid.cows) };
    });
    return;
  }

  if (raid.kind === 'milk') {
    const milk = raid.milk ?? 0;
    edit(player, raid.target, (f) => {
      const farm = settle(f, now);
      return { ...farm, milk: farm.milk + milk };
    });
    const news: Report = {
      id: `${raid.id}`,
      at: now,
      kind: 'milk',
      name: player.farms.find((f) => f.id === raid.target)?.name ?? '',
      won: true,
      loot: milk,
      lost: herd(),
      killed: herd(),
    };
    report(player, news);
    raid.result = {
      home: now + raid.arrive - raid.sent,
      lost: herd(),
      loot: 0,
      fence: 0,
      decor: [],
      defenders: herd(),
      pail: false,
      report: news,
    };
    return;
  }

  const npc = NPCS.find((n) => n.id === raid.target);
  const owner = npc ? undefined : ownerOf(sim, raid.target);
  if (owner) edit(owner, raid.target, (f) => settle(f, now));
  const farm = npc
    ? npcFarm(npc, sim.npc[npc.id], now)
    : owner?.farms.find((f) => f.id === raid.target);
  if (!farm) return;
  const name = npc ? npc.name : `${farm.name} (${owner?.name})`;

  let battle: Battle = { won: false, loot: 0, lost: herd(), killed: herd() };
  let found: Report['found'];
  let pail = false;
  if (raid.kind === 'scout') {
    battle.won =
      farm.cows.speider + bonusOf(farm.decor, 'spy') <= raid.cows.speider;
    if (battle.won) found = { milk: Math.floor(farm.milk), cows: farm.cows };
    else {
      battle.lost = raid.cows;
      if (owner) {
        report(owner, {
          id: `${raid.id}`,
          at: now,
          kind: 'caught',
          name: player.name,
          place: raid.farm,
          won: true,
          loot: 0,
          lost: herd(),
          killed: raid.cows,
        });
      }
    }
  } else {
    const hasPail = sim.pail.place === raid.target && !sim.pail.coming;
    battle = fight(
      raid.cows,
      hasPail ? { ...farm, fence: 1 } : farm,
      player.farms.find((f) => f.id === raid.farm)?.decor ?? [],
      raid.dairy,
    );
    pail = hasPail && battle.won && herdSize(battle.lost) < herdSize(raid.cows);
    if (pail) {
      sim.pailNews = [
        ...sim.pailNews,
        { at: now, name: player.name, from: sim.pail.name },
      ].slice(-20);
      sim.pail = {
        place: raid.farm,
        name: player.name,
        since: now,
        coming: true,
      };
    }
    const milk = farm.milk - battle.loot;
    const cows = subHerd(farm.cows, battle.killed);
    if (npc) sim.npc[npc.id] = { milk, cows, at: now };
    if (owner) {
      edit(owner, farm.id, (f) => ({
        ...f,
        milk,
        cows,
        pail: f.pail && !pail,
      }));
      report(owner, {
        id: `${raid.id}`,
        at: now,
        kind: 'defence',
        name: player.name,
        place: raid.farm,
        won: !battle.won,
        loot: battle.loot,
        lost: battle.killed,
        killed: battle.lost,
        pail,
      });
    }
  }

  raid.result = {
    home: now + raid.arrive - raid.sent,
    lost: battle.lost,
    loot: battle.loot,
    fence: farm.fence,
    decor: farm.decor,
    defenders: farm.cows,
    pail,
    report: {
      ...battle,
      pail,
      id: `${raid.id}`,
      at: now,
      kind: raid.kind,
      name,
      place: raid.target,
      found,
    },
  };
};

export const advance = (sim: Sim, to: number) => {
  for (;;) {
    let next: Raid | undefined;
    for (const raid of sim.raids) {
      if (dueAt(raid) > to) continue;
      if (
        !next ||
        dueAt(raid) < dueAt(next) ||
        (dueAt(raid) === dueAt(next) && raid.id < next.id)
      ) {
        next = raid;
      }
    }
    if (!next) break;
    const now = dueAt(next);
    const player = sim.players[next.uid];
    if (next.result) comeHome(sim, next, player, now);
    else arrive(sim, next, player, now);
  }
  sim.time = Math.max(sim.time, to);
};

// Actions --------------------------------------------------------------------

const whole = (raw: unknown, max: number): raw is number =>
  Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) <= max;

const join = (sim: Sim, entry: Entry) => {
  const { at, uid, name } = entry;
  const spot = findSpawn(allFarms(sim), mulberry((at % 1e9) + uid * 7919));
  sim.players[uid] = {
    uid,
    name,
    username: name,
    renames: 0,
    protectedUntil: at + PROTECTION_MS,
    attacked: false,
    grewAt: at,
    farms: [
      newFarm(`${uid}-0`, farmName(uid, 0), spot, at, START_MILK, herd(1, 3)),
    ],
    reports: [],
    intel: [],
  };
};

/** Anything a player isn't allowed to do is ignored, the same way in every browser */
export const apply = (sim: Sim, entry: Entry) => {
  const { at, uid, action } = entry;
  advance(sim, at);
  if (!Array.isArray(action)) return;
  const [kind, farmId, a, b, c, d, e, f] = action as unknown[];
  const player = sim.players[uid];
  if (kind === 'join') {
    if (!player) join(sim, entry);
    return;
  }
  const old = player?.farms.find((f) => f.id === farmId);
  if (!old) return;
  const farm = settle(old, at);
  const pay = (cost: number, change: Partial<Farm>) =>
    edit(player, farm.id, () => ({
      ...farm,
      ...change,
      milk: farm.milk - cost,
    }));

  if (kind === 'name') {
    const name = cleanName(a);
    if (name) pay(0, { name });
  } else if (kind === 'player') {
    const name = cleanName(a);
    const cost = renameCost(player.renames);
    if (!name || name === player.name || nameTaken(sim, uid, name)) return;
    if (cost > farm.milk) return;
    pay(cost, {});
    player.name = name;
    player.renames++;
    if (player.farms.some((f) => f.id === sim.pail.place)) sim.pail.name = name;
  } else if (kind === 'upgrade') {
    if (!whole(a, BUILDING_IDS.length - 1)) return;
    const building = BUILDING_IDS[a];
    const cost = buildingCost(building, farm[building]);
    if (!cost || cost > farm.milk) return;
    pay(cost, { [building]: farm[building] + 1 });
    player.grewAt = at;
  } else if (kind === 'train') {
    if (!whole(a, COW_IDS.length - 1) || !whole(b, 999) || !b) return;
    const cow = COW_IDS[a];
    const cost = b * COWS[cow].cost;
    if (cost > farm.milk || b > freeRoom(sim, farm)) return;
    if (farm.queue.length >= MAX_QUEUE) return;
    pay(cost, {
      queue: [
        ...farm.queue,
        {
          cow,
          n: b,
          from: queueEnd(farm, at),
          each: trainMs(cow, farm),
        },
      ],
    });
  } else if (kind === 'color') {
    if (whole(a, BARN_COLORS.length - 1)) pay(0, { color: a });
  } else if (kind === 'decor') {
    if (!whole(a, DECOR.length - 1) || farm.decor.includes(a)) return;
    const { cost } = DECOR[a];
    if (cost <= farm.milk) pay(cost, { decor: [...farm.decor, a] });
  } else if (kind === 'place') {
    if (!whole(a, farm.spots.length - 1) || !farm.decor.includes(a)) return;
    if (!whole(b, 100) || !whole(c, 100)) return;
    pay(0, { spots: farm.spots.map((s, i) => (i === a ? { x: b, y: c } : s)) });
  } else if (
    kind === 'raid' ||
    kind === 'scout' ||
    kind === 'help' ||
    kind === 'milk'
  ) {
    if (![b, c, d, e].every((n) => whole(n, 999))) return;
    const cows =
      kind === 'scout'
        ? herd(b as number)
        : herd(b as number, c as number, d as number, e as number);
    if (COW_IDS.some((cow) => cows[cow] > farm.cows[cow])) return;
    if (kind === 'raid' && !attackOf(cows)) return;
    if (kind === 'scout' && !b) return;
    const npc = NPCS.find((n) => n.id === a);
    const owner = npc ? undefined : ownerOf(sim, String(a));
    const target = npc ?? owner?.farms.find((f) => f.id === a);
    if (!target || target.id === farm.id) return;
    const between = kind === 'help' || kind === 'milk';
    if ((owner === player) !== between) return;
    // Actions without this were sent before cows could carry more
    const dairy = action.at(-1) === 'more' ? farm.dairy : undefined;
    if (kind === 'milk') {
      const most = carryOf(cows, farm.decor, dairy);
      if (!whole(f, most) || !f || f > farm.milk) return;
    }
    if (kind === 'help') {
      const size = herdSize(cows);
      if (!size || size > freeRoom(sim, target as Farm)) return;
    }
    if (owner && kind === 'raid') {
      if (owner.protectedUntil > at) return;
      player.protectedUntil = 0;
      player.attacked = true;
    }
    const milk = kind === 'milk' ? (f as number) : 0;
    pay(milk, { cows: subHerd(farm.cows, cows) });
    sim.raids.push({
      id: ++sim.count,
      uid,
      kind,
      farm: farm.id,
      target: target.id,
      fx: farm.x,
      fy: farm.y,
      tx: target.x,
      ty: target.y,
      cows,
      milk,
      ...(dairy && { dairy }),
      sent: at,
      arrive:
        at + raidMs(farm, target, cows, Boolean(owner) && kind === 'raid'),
    });
  } else if (kind === 'barrow') {
    const target = player.farms.find((f) => f.id === a);
    if (!target || target.id === farm.id || barrowOut(sim, farm)) return;
    if (!whole(b, barrowLoad(farm.dairy)) || !b || b > farm.milk) return;
    pay(b, {});
    sim.raids.push({
      id: ++sim.count,
      uid,
      kind: 'milk',
      farm: farm.id,
      target: target.id,
      fx: farm.x,
      fy: farm.y,
      tx: target.x,
      ty: target.y,
      cows: herd(),
      milk: b,
      sent: at,
      arrive: at + travelMs(farm, target, barrowSpeed(farm.dairy)),
    });
  } else if (kind === 'settle') {
    if (!whole(a, MAP_SIZE) || !whole(b, MAP_SIZE)) return;
    const spot = { x: a, y: b };
    const cost = nextFarmCost(sim, player);
    if (!cost || cost > farm.milk || !canSettle(sim, spot)) return;
    pay(cost, {});
    sim.raids.push({
      id: ++sim.count,
      uid,
      kind,
      farm: farm.id,
      target: '',
      fx: farm.x,
      fy: farm.y,
      tx: spot.x,
      ty: spot.y,
      cows: herd(),
      sent: at,
      arrive: at + travelMs(farm, spot, SETTLER_SPEED),
    });
  }
};
