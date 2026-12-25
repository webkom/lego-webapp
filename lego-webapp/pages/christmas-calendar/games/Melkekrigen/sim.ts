import { mulberry } from '../engine/math';
import { isEmblem } from './emblem';
import {
  ABAKUA,
  ABAKUA_TRAVEL_MS,
  ABAKUA_UID,
  ABAKUA_WAVES,
  GENERALS,
  LEADERS,
  LEADER_STRENGTH,
  BARN_COLORS,
  BUILDING_IDS,
  COWS,
  COW_IDS,
  DECOR,
  GUEST_ROOM,
  MAP_SIZE,
  NPCS,
  PAIL_START,
  PROTECTION_MS,
  SETTLER_SPEED,
  TEAM_CLOSES,
  TEAM_SIZE,
  WONDER_LEVELS,
  WONDER_NEWS,
  WONDER_OPENS,
  addHerd,
  attackOf,
  barnRoom,
  barrowLoad,
  barrowSpeed,
  bonusOf,
  buildingCost,
  carryOf,
  damageLeft,
  farmCost,
  fight,
  farmName,
  findSpawn,
  herd,
  herdSize,
  mapHerd,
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
  wonderBuildMs,
  wonderCost,
  wonderHealth,
} from './rules';
import { canBuildOn } from './terrain';
import type { Battle, Farm, Herd, NpcHit, General, Leader } from './rules';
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
  /** The dead leave the stall at once. Not so for attacks from before this rule */
  free?: boolean;
  /** Going to the wonder of someone else in the alliance */
  ally?: boolean;
  /** Who leads the attack, when it is from Abakua */
  leader?: Leader;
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
    wonder?: WonderHit;
  };
};

export type Intel = {
  target: string;
  /** Who scouted, if it was someone else in the alliance */
  by?: number;
  at: number;
  milk: number;
  cows: Herd;
  fence: number;
  decor: number[];
};

/** Melkeunderverket when they came, with its health from 0 to 1 before and after */
export type WonderHit = { level: number; from: number; to: number };

export type Report = {
  id: string;
  at: number;
  kind: RaidKind | 'defence' | 'caught';
  name: string;
  /** The farm it was about, to find it on the map */
  place?: string;
  /** Which of my farms someone attacked or scouted */
  farm?: string;
  won: boolean;
  loot: number;
  lost: Herd;
  killed: Herd;
  found?: { milk: number; cows: Herd; wonder?: number };
  pail?: boolean;
  /** How much of its health Melkeunderverket lost, from 0 to 1, and whether it lost a level */
  damage?: number;
  broke?: boolean;
  wonder?: WonderHit;
  /** Everyone who attacked and defended. The attacker only gets to know who defended if someone came home */
  came?: Herd;
  met?: Herd;
};

export type Wonder = {
  farm: string;
  level: number;
  /** Milk delivered for the level after the one being built */
  paid: number;
  /** When the next level is finished */
  until: number | null;
  damage: number;
  hurtAt: number;
  /** When it got to the level it has, decides who is first when it's even */
  reachedAt: number;
  guests: Record<number, Herd>;
  /** The highest level Abakua has sent someone to tear down */
  abakua?: number;
};

/** An alliance, or someone who builds alone */
export type Team = {
  id: number;
  /** Empty for someone who builds alone without an alliance */
  name: string;
  members: number[];
  invited: number[];
  emblem?: number;
  wonder: Wonder | null;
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
  teams: Team[];
  /** With a leader, Abakua has sent someone to tear it down */
  /** With `by` the level was torn down by someone */
  wonderNews: {
    at: number;
    name: string;
    level: number;
    leader?: Leader;
    by?: string;
  }[];
  /** The first alliance to finish Melkeunderverket */
  winner?: { team: number; name: string; at: number };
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
  | ['raid', string, string, ...number[], 'free', 'more']
  | ['milk', string, string, ...number[], 'more']
  | ['barrow', string, string, number]
  | ['settle', string, number, number]
  | ['ally', string, string]
  | ['invite' | 'accept' | 'leave' | 'give' | 'emblem', string, number]
  | ['recall', string];

/** How long a battle is shown */
export const BATTLE_MS = 13_000;
export const WONDER_BATTLE_MS = 19_000;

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
  teams: [],
  wonderNews: [],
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

export const teamOf = (sim: Sim, uid: number) =>
  sim.teams.find((t) => t.members.includes(uid));

export const wonderAt = (sim: Sim, farmId: string) =>
  sim.teams.find((t) => t.wonder?.farm === farmId)?.wonder ?? null;

/** The wonder on this farm, if someone else in the alliance has it */
export const allyWonder = (sim: Sim, uid: number, farmId: string) =>
  ownerOf(sim, farmId)?.uid !== uid && teamOf(sim, uid)?.wonder?.farm === farmId
    ? wonderAt(sim, farmId)
    : null;

export const nextLevelOf = (wonder?: Wonder | null) =>
  wonder ? wonder.level + (wonder.until ? 2 : 1) : 1;

/** The level the milk goes to now, or null when it's all paid for */
const nextLevel = (wonder: Wonder) => {
  const next = nextLevelOf(wonder);
  return next > WONDER_LEVELS ? null : next;
};
export const wonderNeeds = (wonder: Wonder) => {
  const next = nextLevel(wonder);
  return next ? Math.max(0, wonderCost(next) - wonder.paid) : 0;
};

export const teamName = (sim: Sim, team: Team) =>
  team.name || (sim.players[team.members[0]]?.name ?? '');

/** Nobody joins or leaves an alliance that has won or finished its wonder */
export const isLocked = (sim: Sim, team: Team) =>
  sim.winner?.team === team.id || team.wonder?.level === WONDER_LEVELS;

export const isOpen = (sim: Sim, team: Team) =>
  !isLocked(sim, team) &&
  team.members.length < TEAM_SIZE &&
  (team.wonder?.level ?? 0) < TEAM_CLOSES;

const startLevel = (wonder: Wonder, now: number) => {
  if (wonder.until || wonder.level >= WONDER_LEVELS) return;
  const cost = wonderCost(wonder.level + 1);
  if (wonder.paid < cost) return;
  wonder.paid -= cost;
  wonder.until = now + wonderBuildMs(wonder.level + 1);
};

export const byWonder = (a: Team, b: Team) =>
  (b.wonder?.level ?? -1) - (a.wonder?.level ?? -1) ||
  (a.wonder?.reachedAt ?? 0) - (b.wonder?.reachedAt ?? 0) ||
  a.id - b.id;

export const guestRoom = (sim: Sim, uid: number, wonder: Wonder) =>
  Math.max(
    0,
    GUEST_ROOM -
      herdSize(wonder.guests[uid] ?? herd()) -
      sim.raids
        .filter((r) => r.uid === uid && r.ally && r.kind === 'help')
        .reduce((sum, r) => sum + herdSize(r.cows), 0),
  );

export const withGuests = (farm: Farm, wonder: Wonder | null): Farm =>
  wonder
    ? {
        ...farm,
        cows: Object.values(wonder.guests).reduce(addHerd, farm.cows),
        wonder: wonder.level > 0,
      }
    : farm;

const edit = (player: Player, id: string, change: (farm: Farm) => Farm) => {
  player.farms = player.farms.map((f) => (f.id === id ? change(f) : f));
};

const report = (player: Player, entry: Report) => {
  player.reports = [entry, ...player.reports].slice(0, MAX_REPORTS);
};

/** The cows that are still alive, as far as the stall knows */
export const aliveIn = ({ cows, free, result }: Raid) =>
  free && result ? subHerd(cows, result.lost) : cows;

export const freeRoom = (sim: Sim, farm: Farm) =>
  Math.max(
    0,
    barnRoom(farm.barn) -
      herdSize(farm.cows) -
      farm.queue.reduce((sum, b) => sum + b.n, 0) -
      sim.raids
        .filter(
          (raid) =>
            !(raid.ally && raid.kind === 'help') &&
            (raid.kind === 'help' ? raid.target : raid.farm) === farm.id,
        )
        .reduce((sum, raid) => sum + herdSize(aliveIn(raid)), 0),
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

  const allied = raid.ally ? wonderAt(sim, raid.target) : null;
  if (raid.kind === 'help') {
    sim.raids = sim.raids.filter((r) => r !== raid);
    if (raid.ally && !allyWonder(sim, raid.uid, raid.target)) {
      sim.raids.push({
        ...raid,
        target: raid.farm,
        fx: raid.tx,
        fy: raid.ty,
        tx: raid.fx,
        ty: raid.fy,
        ally: false,
        sent: now,
        arrive: now + raid.arrive - raid.sent,
      });
      return;
    }
    if (allied) {
      allied.guests[raid.uid] = addHerd(
        allied.guests[raid.uid] ?? herd(),
        raid.cows,
      );
      return;
    }
    edit(player, raid.target, (f) => {
      const farm = settle(f, now);
      return { ...farm, cows: addHerd(farm.cows, raid.cows) };
    });
    return;
  }

  if (raid.kind === 'milk') {
    const milk = raid.milk ?? 0;
    const host = ownerOf(sim, raid.target) ?? player;
    let extra = milk;
    if (allied) {
      extra -= Math.min(milk, wonderNeeds(allied));
      allied.paid += milk - extra;
      startLevel(allied, now);
    }
    edit(host, raid.target, (f) => {
      const farm = settle(f, now);
      return { ...farm, milk: farm.milk + extra };
    });
    const news: Report = {
      id: `${raid.id}`,
      at: now,
      kind: 'milk',
      name: host.farms.find((f) => f.id === raid.target)?.name ?? '',
      won: true,
      loot: milk,
      lost: herd(),
      killed: herd(),
    };
    report(player, news);
    if (allied) report(host, news);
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
  const home = npc
    ? npcFarm(npc, sim.npc[npc.id], now)
    : owner?.farms.find((f) => f.id === raid.target);
  if (!home) return;
  const wonder = wonderAt(sim, raid.target);
  const abakua = raid.uid === ABAKUA_UID;
  if (abakua && !wonder?.level) {
    sim.raids = sim.raids.filter((r) => r !== raid);
    return;
  }
  const farm = withGuests(home as Farm, wonder);
  const name = npc ? npc.name : `${farm.name} (${owner?.name})`;

  let battle: Battle = { won: false, loot: 0, lost: herd(), killed: herd() };
  let found: Report['found'];
  let pail = false;
  let damage = 0;
  let broke = false;
  const intact = wonder ? wonderHealth(wonder.level) : 0;
  const healthNow = () =>
    wonder
      ? 1 -
        damageLeft(wonder.damage, now - wonder.hurtAt, wonder.level) / intact
      : 1;
  let hit: WonderHit | undefined;
  const before = wonder && { level: wonder.level, from: healthNow() };
  if (raid.kind === 'scout') {
    battle.won =
      farm.cows.speider + bonusOf(farm.decor, 'spy') <= raid.cows.speider;
    if (battle.won) {
      found = {
        milk: Math.floor(farm.milk),
        cows: farm.cows,
        ...(wonder && { wonder: wonder.level }),
      };
    } else {
      battle.lost = raid.cows;
      if (owner) {
        report(owner, {
          id: `${raid.id}`,
          at: now,
          kind: 'caught',
          name: player.name,
          place: raid.farm,
          farm: raid.target,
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
      abakua,
    );
    pail =
      hasPail &&
      !abakua &&
      battle.won &&
      herdSize(battle.lost) < herdSize(raid.cows);
    if (wonder?.level && battle.won) {
      const decor = player.farms.find((f) => f.id === raid.farm)?.decor;
      const force =
        Math.floor(attackOf(subHerd(raid.cows, battle.lost), decor)) +
        (abakua ? LEADER_STRENGTH : 0);
      damage = force / intact;
      wonder.damage =
        damageLeft(wonder.damage, now - wonder.hurtAt, wonder.level) + force;
      wonder.hurtAt = now;
      broke = wonder.damage >= intact;
      if (broke) {
        wonder.level--;
        const team = sim.teams.find((t) => t.wonder === wonder);
        sim.wonderNews = [
          ...sim.wonderNews,
          {
            at: now,
            name: team ? teamName(sim, team) : '',
            level: wonder.level,
            by: player.name,
          },
        ].slice(-20);
        wonder.damage = 0;
        wonder.reachedAt = now;
      }
    }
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
    const share = (group: Herd) =>
      mapHerd(group, (n, cow) =>
        Math.max(
          0,
          n - Math.round((n * battle.killed[cow]) / (farm.cows[cow] || 1)),
        ),
      );
    const cows = wonder ? share(home.cows) : subHerd(farm.cows, battle.killed);
    if (wonder) {
      wonder.guests = Object.fromEntries(
        Object.entries(wonder.guests).map(([uid, group]) => [
          uid,
          share(group),
        ]),
      );
    }
    if (npc) sim.npc[npc.id] = { milk, cows, at: now };
    if (before) hit = { ...before, to: broke ? 0 : healthNow() };
    if (owner) {
      edit(owner, farm.id, (f) => ({
        ...f,
        milk,
        cows,
        pail: f.pail && !pail,
      }));
      const news: Report = {
        id: `${raid.id}`,
        at: now,
        kind: 'defence',
        name: player.name,
        place: raid.farm,
        farm: raid.target,
        won: !battle.won,
        loot: battle.loot,
        lost: battle.killed,
        killed: battle.lost,
        pail,
        ...(damage && { damage, broke }),
        came: raid.cows,
        met: farm.cows,
        wonder: hit,
      };
      report(owner, news);
      if (wonder) {
        teamOf(sim, owner.uid)
          ?.members.filter((id) => id !== owner.uid && id !== raid.uid)
          .forEach((id) => report(sim.players[id], news));
      }
    }
  }

  const walk = raid.arrive - raid.sent;
  const allDead = herdSize(battle.lost) === herdSize(raid.cows);
  raid.result = {
    home:
      now +
      (abakua
        ? WONDER_BATTLE_MS
        : raid.free && allDead
          ? Math.min(walk, BATTLE_MS)
          : walk),
    lost: battle.lost,
    loot: battle.loot,
    fence: farm.fence,
    decor: farm.decor,
    defenders: farm.cows,
    pail,
    wonder: hit,
    report: {
      ...battle,
      pail,
      id: `${raid.id}`,
      at: now,
      kind: raid.kind,
      name,
      place: raid.target,
      found,
      ...(damage && { damage, broke }),
      ...(raid.kind === 'raid' && {
        came: raid.cows,
        met: allDead ? undefined : farm.cows,
        wonder: allDead ? undefined : hit,
      }),
    },
  };
};

const newAttacker = (leader: Leader = 'abakua'): Player => ({
  uid: ABAKUA_UID,
  name: LEADERS[leader],
  username: '',
  renames: 0,
  protectedUntil: 0,
  attacked: false,
  grewAt: 0,
  farms: [],
  reports: [],
  intel: [],
});

/** A random one who isn't already out attacking */
const pickGeneral = (sim: Sim) => {
  const all = Object.keys(GENERALS) as General[];
  const free = all.filter((id) => !sim.raids.some((r) => r.leader === id));
  const list = free.length ? free : all;
  return list[Math.floor(mulberry(sim.count * 7919)() * list.length)];
};

/** Once for each of the levels in ABAKUA_WAVES */
const sendAbakua = (sim: Sim, team: Team, wonder: Wonder, now: number) => {
  const { level } = wonder;
  const wave = ABAKUA_WAVES[level];
  const target = allFarms(sim).find((f) => f.id === wonder.farm);
  if (!wave || !target || level <= (wonder.abakua ?? 0)) return;
  wonder.abakua = level;
  const leader: Leader = wave.himself ? 'abakua' : pickGeneral(sim);
  sim.raids.push({
    id: ++sim.count,
    uid: ABAKUA_UID,
    kind: 'raid',
    farm: ABAKUA.id,
    target: target.id,
    fx: ABAKUA.x,
    fy: ABAKUA.y,
    tx: target.x,
    ty: target.y,
    cows: herd(0, 0, wave.warriors),
    leader,
    sent: now,
    arrive: now + ABAKUA_TRAVEL_MS,
  });
  sim.wonderNews.push({ at: now, name: teamName(sim, team), level, leader });
  sim.wonderNews = sim.wonderNews.slice(-20);
};

const finishLevel = (sim: Sim, team: Team, wonder: Wonder, now: number) => {
  wonder.level++;
  if (wonder.level >= WONDER_NEWS) {
    sim.wonderNews = [
      ...sim.wonderNews,
      { at: now, name: teamName(sim, team), level: wonder.level },
    ].slice(-20);
  }
  wonder.until = null;
  wonder.reachedAt = now;
  if (wonder.level === WONDER_LEVELS && !sim.winner) {
    sim.winner = { team: team.id, name: teamName(sim, team), at: now };
  }
  sendAbakua(sim, team, wonder, now);
  startLevel(wonder, now);
};

/** The first level that is finished at or before `to` */
const nextFinished = (sim: Sim, to: number) =>
  sim.teams
    .filter((t) => t.wonder?.until && t.wonder.until <= to)
    .sort((a, b) => a.wonder!.until! - b.wonder!.until! || a.id - b.id)[0];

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
    const team = nextFinished(sim, next ? dueAt(next) : to);
    if (team?.wonder?.until) {
      finishLevel(sim, team, team.wonder, team.wonder.until);
      continue;
    }
    if (!next) break;
    const now = dueAt(next);
    const player = sim.players[next.uid] ?? newAttacker(next.leader);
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

/** The cows go to the first farm, even if the Stall there is full */
const sendHome = (sim: Sim, wonder: Wonder, uid: number, at: number) => {
  const cows = wonder.guests[uid];
  delete wonder.guests[uid];
  const from = allFarms(sim).find((f) => f.id === wonder.farm);
  const [farm] = sim.players[uid].farms;
  if (!from || !cows || !herdSize(cows)) return;
  sim.raids.push({
    id: ++sim.count,
    uid,
    kind: 'help',
    farm: from.id,
    target: farm.id,
    fx: from.x,
    fy: from.y,
    tx: farm.x,
    ty: farm.y,
    cows,
    sent: at,
    arrive: at + raidMs(from, farm, cows, false),
  });
};

const applyTeam = (
  sim: Sim,
  player: Player,
  farm: Farm,
  at: number,
  kind: unknown,
  a: unknown,
  pay: (cost: number, change: Partial<Farm>) => void,
) => {
  const { uid } = player;
  const team = teamOf(sim, uid);
  if (kind === 'ally') {
    const name = cleanName(a);
    const taken = sim.teams.some(
      (t) => t !== team && t.name.toLowerCase() === name.toLowerCase(),
    );
    if (!name || taken) return;
    if (team) {
      if (team.members[0] === uid) team.name = name;
      return;
    }
    sim.teams.push({
      id: ++sim.count,
      name,
      members: [uid],
      invited: [],
      wonder: null,
    });
  } else if (kind === 'emblem') {
    if (team?.name && team.members[0] === uid && isEmblem(a)) team.emblem = a;
  } else if (kind === 'invite') {
    if (!team?.name || !isOpen(sim, team) || !sim.players[a as number]) return;
    if (!whole(a, 1e9) || team.members.includes(a)) return;
    team.invited = [...team.invited.filter((id) => id !== a), a].slice(-20);
  } else if (kind === 'accept') {
    const next = sim.teams.find((t) => t.id === a);
    if (team || !next?.invited.includes(uid) || !isOpen(sim, next)) return;
    next.members.push(uid);
    next.invited = next.invited.filter((id) => id !== uid);
  } else if (kind === 'leave') {
    if (!team || !whole(a, 1e9) || !team.members.includes(a)) return;
    if (a !== uid && team.members[0] !== uid) return;
    if (isLocked(sim, team)) return;
    const { wonder } = team;
    const host = wonder && ownerOf(sim, wonder.farm)?.uid === a;
    if (host && a !== uid) return;
    if (wonder) {
      Object.keys(wonder.guests)
        .map(Number)
        .filter((id) => host || id === a)
        .forEach((id) => sendHome(sim, wonder, id, at));
    }
    if (host) team.wonder = null;
    team.members = team.members.filter((id) => id !== a);
    team.invited = team.invited.filter((id) => id !== a);
    if (!team.members.length) sim.teams = sim.teams.filter((t) => t !== team);
  } else if (kind === 'give') {
    if (at < WONDER_OPENS || !whole(a, 1e9) || !a || a > farm.milk) return;
    if (team?.wonder && team.wonder.farm !== farm.id) return;
    const wonder: Wonder = team?.wonder ?? {
      farm: farm.id,
      level: 0,
      paid: 0,
      until: null,
      damage: 0,
      hurtAt: at,
      reachedAt: at,
      guests: {},
    };
    if (a > wonderNeeds(wonder)) return;
    if (team) {
      team.wonder = wonder;
    } else {
      sim.teams.push({
        id: ++sim.count,
        name: '',
        members: [uid],
        invited: [],
        wonder,
      });
    }
    player.protectedUntil = 0;
    pay(a, {});
    wonder.paid += a;
    startLevel(wonder, at);
  } else if (kind === 'recall') {
    const wonder = team?.wonder;
    const cows = wonder?.guests[uid];
    const from = wonder && allFarms(sim).find((f) => f.id === wonder.farm);
    if (!cows || !from) return;
    let room = freeRoom(sim, farm);
    const going = mapHerd(cows, (n) => {
      const some = Math.min(n, room);
      room -= some;
      return some;
    });
    if (!herdSize(going)) return;
    wonder.guests[uid] = subHerd(cows, going);
    sim.raids.push({
      id: ++sim.count,
      uid,
      kind: 'help',
      farm: from.id,
      target: farm.id,
      fx: from.x,
      fy: from.y,
      tx: farm.x,
      ty: farm.y,
      cows: going,
      sent: at,
      arrive: at + raidMs(from, farm, going, false),
    });
  }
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
    const ally = between && owner && allyWonder(sim, uid, target.id);
    if (owner === player ? !between : between && !ally) return;
    if (owner && !between && teamOf(sim, uid)?.members.includes(owner.uid)) {
      return;
    }
    // Actions without this were sent before cows could carry more
    const dairy = action.at(-1) === 'more' ? farm.dairy : undefined;
    if (kind === 'milk') {
      const most = carryOf(cows, farm.decor, dairy);
      if (!whole(f, most) || !f || f > farm.milk) return;
    }
    if (kind === 'help') {
      const size = herdSize(cows);
      const room = ally
        ? guestRoom(sim, uid, ally)
        : freeRoom(sim, target as Farm);
      if (!size || size > room) return;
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
      ...(kind === 'raid' && action.at(-2) === 'free' && { free: true }),
      ...(ally && { ally: true }),
      sent: at,
      arrive:
        at + raidMs(farm, target, cows, Boolean(owner) && kind === 'raid'),
    });
  } else if (kind === 'barrow') {
    const ally = allyWonder(sim, uid, String(a));
    const target = (ally ? allFarms(sim) : player.farms).find(
      (f) => f.id === a,
    );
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
      ...(ally && { ally: true }),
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
  } else {
    applyTeam(sim, player, farm, at, kind, a, pay);
  }
};
