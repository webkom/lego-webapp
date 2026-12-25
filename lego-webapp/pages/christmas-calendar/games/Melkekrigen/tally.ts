import { duration, number, percent } from './format';
import {
  ABAKUA_UID,
  BUILDING_IDS,
  COW_IDS,
  DECOR,
  LEADERS,
  NPCS,
  WONDER_LEVELS,
  addHerd,
  dist,
  herd,
  herdSize,
  mapHerd,
  settle,
  subHerd,
} from './rules';
import { unseal } from './seal';
import {
  advance,
  aliveIn,
  allFarms,
  apply,
  byWonder,
  newSim,
  teamName,
  teamOf,
  wonderNeeds,
} from './sim';
import type { Building, Cow, Herd } from './rules';
import type { Raid, Sim, Team } from './sim';

export type Row = { at: number; uid: number; name: string; sealed: unknown };

const HOUR = 3_600_000;
const CHUNK_MS = 30;
const MIN_ATTACKS = 20;
const START_MILK = 150;
const NEW_FARM_MILK = 300;
const NOT_IN_ACTION_AWARDS = 9591;

/** Norway is an hour ahead of UTC all winter */
const hourOf = (at: number) => Math.floor(at / HOUR + 1) % 24;

export const timeText = (ms: number) =>
  ms < HOUR ? `${Math.floor(ms / 60_000)} min` : duration(ms);

const newTally = (uid: number) => ({
  uid,
  name: '',
  actions: 0,
  chats: 0,
  hours: Array.from({ length: 24 }, () => 0),
  produced: 0,
  stolen: 0,
  robbed: 0,
  biggestLoot: 0,
  delivered: 0,
  spent: { buildings: 0, cows: 0, decor: 0, farms: 0, names: 0 },
  attacks: 0,
  wins: 0,
  biggestArmy: 0,
  slain: 0,
  fallen: herd(),
  attacked: 0,
  stopped: 0,
  torn: 0,
  helped: 0,
  scouted: 0,
  caught: 0,
  trained: herd(),
  built: 0,
  pails: 0,
  pailMs: 0,
  longest: 0,
  walked: 0,
  targets: {} as Record<string, number>,
  foes: {} as Record<string, number>,
  places: [] as number[],
  place: 0,
  climbed: 0,
  farms: 1,
  levels: 0,
  milk: 0,
  favourite: '',
  rival: '',
  best: '',
  worst: '',
});
export type Tally = ReturnType<typeof newTally>;

const newTeamTally = () => ({
  delivered: {} as Record<number, number>,
  helped: {} as Record<number, number>,
  built: 0,
  lost: 0,
  attacked: 0,
  stopped: 0,
});

export type TeamStats = ReturnType<typeof newTeamTally> & {
  team: Team;
  name: string;
};
export type Award = {
  title: string;
  top: { uid: number; name: string; rank: number; text: string }[];
};
export type Moment = { at: number; text: string };
export type Series = { from: number; step: number; values: number[] };

const AWARDS: [
  title: string,
  value: (t: Tally) => number,
  text: (n: number) => string,
  countsActions?: boolean,
][] = [
  ['Topp melketyv', (t) => t.stolen, (n) => `${number(n)} melk`],
  ['Topp angriper', (t) => t.wins, (n) => `${number(n)} vunne angrep`],
  ['Topp forsvarer', (t) => t.stopped, (n) => `${number(n)} angrep stoppet`],
  ['Topp melkeprodusent', (t) => t.produced, (n) => `${number(n)} melk`],
  ['Flest kuer trent', (t) => herdSize(t.trained), (n) => `${number(n)} kuer`],
  ['Lengst tid med Gullspannet', (t) => t.pailMs, timeText],
  [
    'Topp melkesjåfør',
    (t) => t.delivered,
    (n) => `${number(n)} melk til Melkeunderverket`,
  ],
  [
    'Topp underverkknuser',
    (t) => t.torn,
    (n) => `${number(n)} nivåer revet ned`,
  ],
  ['Største kupp', (t) => t.biggestLoot, (n) => `${number(n)} melk på én gang`],
  [
    'Største hær',
    (t) => t.biggestArmy,
    (n) => `${number(n)} kuer i ett angrep`,
  ],
  [
    'Best treffprosent',
    (t) => (t.attacks < MIN_ATTACKS ? 0 : t.wins / t.attacks),
    (n) => `vant ${percent(n)} av angrepene`,
  ],
  ['Flest kuer slått', (t) => t.slain, (n) => `${number(n)} kuer`],
  [
    'Topp hjelper',
    (t) => t.helped,
    (n) => `${number(n)} kuer sendt til alliansen`,
  ],
  ['Mest angrepet', (t) => t.attacked, (n) => `${number(n)} angrep`],
  ['Mest frastjålet', (t) => t.robbed, (n) => `${number(n)} melk`],
  ['Flest kuer mistet', (t) => herdSize(t.fallen), (n) => `${number(n)} kuer`],
  ['Topp speider', (t) => t.scouted, (n) => `${number(n)} gårder speidet`],
  ['Flest speidere tatt', (t) => t.caught, (n) => `${number(n)} speidere`],
  ['Tok Gullspannet oftest', (t) => t.pails, (n) => `${number(n)} ganger`],
  [
    'Topp nattugle',
    (t) => t.hours.slice(0, 6).reduce((a, b) => a + b, 0),
    (n) => `${number(n)} handlinger mellom 00 og 06`,
    true,
  ],
  ['Mest aktiv', (t) => t.actions, (n) => `${number(n)} handlinger`, true],
  ['Topp skravlebøtte', (t) => t.chats, (n) => `${number(n)} meldinger`],
  ['Lengste marsj', (t) => t.longest, (n) => `${number(n)} ruter`],
  [
    'Størst comeback',
    (t) => t.climbed,
    (n) => `klatret ${number(n)} ${n === 1 ? 'plass' : 'plasser'}`,
  ],
];

const awardsOf = (tallies: Tally[]): Award[] =>
  AWARDS.map(([title, value, text, countsActions]) => {
    const all = tallies
      .filter((t) => !countsActions || t.uid !== NOT_IN_ACTION_AWARDS)
      .map((t) => ({ uid: t.uid, name: t.name, n: value(t) }))
      .filter((t) => t.n > 0)
      .sort((a, b) => b.n - a.n || a.uid - b.uid);
    return {
      title,
      top: all
        .map(({ uid, name, n }) => ({
          uid,
          name,
          rank: all.findIndex((o) => o.n === n) + 1,
          text: text(n),
        }))
        .filter((t) => t.rank <= 3),
    };
  }).filter((award) => award.top.length > 0);

const most = (counts: Record<string, number>) =>
  Object.entries(counts).sort(([, a], [, b]) => b - a)[0];

const dueAt = (raid: Raid) => raid.result?.home ?? raid.arrive;
const uidOf = (farmId: string) => Number(farmId.split('-')[0]);
const levelsOf = (sim: Sim, uid: number) =>
  sim.players[uid].farms.reduce(
    (sum, f) => sum + BUILDING_IDS.reduce((n, id) => n + f[id], 0),
    0,
  );
const teamAt = (sim: Sim, farmId: string) =>
  sim.teams.find((t) => t.wonder?.farm === farmId);

const createCounter = (from: number) => {
  const sim = newSim();
  const tallies: Record<number, Tally> = {};
  const teams: Record<number, ReturnType<typeof newTeamTally>> = {};
  const received: Record<number, number> = {};
  const sent: Record<number, number> = {};
  const moments: { at: number; text: () => string }[] = [];
  const upgrades: Record<Building, number> = {
    dairy: 0,
    tank: 0,
    barn: 0,
    fence: 0,
  };
  const decor = DECOR.map(() => 0);
  const milk: number[] = [];
  const cows: number[] = [];
  const attacks: number[] = [];
  const fallen: number[] = [];
  const abakua = { attacks: 0, wins: 0 };
  const best: Record<number, { n: number; text: () => string }> = {};
  const worst: typeof best = {};
  let holder: { uid: number; at: number } | null = null;
  let topLevel = 0;
  let theft = { n: 0, at: 0, text: () => '' };
  let battle = { n: 0, at: 0, text: () => '' };
  let firstAttack = false;
  let firstFarm = false;
  let nextSample = from;

  const nameOf = (uid: number) => sim.players[uid]?.name ?? 'Ukjent';
  const placeOf = (id: string) => {
    const npc = NPCS.find((n) => n.id === id);
    if (npc) return npc.name;
    return `${farmAt(id)?.name} (${nameOf(uidOf(id))})`;
  };
  const farmAt = (id: string) => allFarms(sim).find((f) => f.id === id);
  const tallyOf = (uid: number) => (tallies[uid] ??= newTally(uid));
  const teamOfId = (id: number) => (teams[id] ??= newTeamTally());
  const add = (to: Record<string, number>, key: string | number, n: number) => {
    to[key] = (to[key] ?? 0) + n;
  };
  const bucket = (list: number[], at: number, n: number) => {
    const i = Math.floor((at - from) / HOUR);
    while (list.length <= i) list.push(0);
    list[i] += n;
  };

  const sample = (at: number) => {
    const players = Object.values(sim.players);
    const farms = allFarms(sim).map((f) => settle(f, at));
    milk.push(farms.reduce((sum, f) => sum + f.milk, 0));
    cows.push(
      farms.reduce((sum, f) => sum + herdSize(f.cows), 0) +
        sim.teams
          .flatMap((t) => Object.values(t.wonder?.guests ?? {}))
          .reduce((sum, h) => sum + herdSize(h), 0) +
        sim.raids
          .filter((r) => r.uid !== ABAKUA_UID)
          .reduce((sum, r) => sum + herdSize(aliveIn(r)), 0),
    );
    players
      .map(({ uid, grewAt }) => ({ uid, grewAt, n: levelsOf(sim, uid) }))
      .sort((a, b) => b.n - a.n || a.grewAt - b.grewAt)
      .forEach(({ uid }, i) => tallyOf(uid).places.push(i + 1));
  };

  const countBattle = (
    raid: Raid,
    before: { host: Herd; guests: Record<number, Herd> },
    team: Team | undefined,
    pailFrom: string,
  ) => {
    const { report, lost, loot, defenders, pail } = raid.result!;
    const at = raid.arrive;
    const attacker = raid.uid === ABAKUA_UID ? null : tallyOf(raid.uid);
    const npc = NPCS.some((n) => n.id === raid.target);
    const owner = npc ? null : tallyOf(uidOf(raid.target));
    const who = () => (raid.leader ? LEADERS[raid.leader] : nameOf(raid.uid));
    const size = herdSize(raid.cows);
    const killed = herdSize(report.killed);
    const note = (uid: number, dead: number) => {
      if (dead <= (worst[uid]?.n ?? 0)) return;
      worst[uid] = {
        n: dead,
        text: () =>
          `Mistet ${number(dead)} kuer da ${who()} angrep ${placeOf(raid.target)}`,
      };
    };

    bucket(attacks, at, 1);
    if (attacker) {
      attacker.attacks++;
      attacker.wins += Number(report.won);
      attacker.stolen += loot;
      attacker.slain += killed;
      attacker.fallen = addHerd(attacker.fallen, lost);
      attacker.biggestArmy = Math.max(attacker.biggestArmy, size);
      attacker.torn += Number(Boolean(report.broke));
      add(attacker.targets, raid.target, 1);
      if (owner) add(attacker.foes, owner.uid, 1);
      if (loot > attacker.biggestLoot) {
        attacker.biggestLoot = loot;
        best[raid.uid] = {
          n: loot,
          text: () => `Stjal ${number(loot)} melk fra ${placeOf(raid.target)}`,
        };
      }
      note(raid.uid, herdSize(lost));
    } else {
      abakua.attacks++;
      abakua.wins += Number(report.won);
    }
    if (owner) {
      owner.attacked++;
      owner.stopped += Number(!report.won);
      owner.robbed += loot;
      owner.slain += attacker ? herdSize(lost) : 0;
      if (attacker) add(owner.foes, raid.uid, 1);
      Object.entries(before.guests).forEach(([uid, group]) => {
        const left = team?.wonder?.guests[Number(uid)] ?? herd();
        const dead = subHerd(group, left);
        const guest = tallyOf(Number(uid));
        guest.fallen = addHerd(guest.fallen, dead);
        note(guest.uid, herdSize(dead));
      });
      const own = team
        ? subHerd(before.host, farmAt(raid.target)?.cows ?? herd())
        : report.killed;
      owner.fallen = addHerd(owner.fallen, own);
      note(owner.uid, herdSize(own));
    }
    bucket(fallen, at, (attacker ? herdSize(lost) : 0) + killed);
    if (team) {
      const tally = teamOfId(team.id);
      tally.attacked++;
      tally.stopped += Number(!report.won);
      tally.lost += Number(Boolean(report.broke));
      if (report.broke) {
        const level = team.wonder?.level ?? 0;
        const name = teamName(sim, team);
        moments.push({
          at,
          text: () =>
            `${who()} rev ned nivå ${level + 1} av Melkeunderverket til ${name}`,
        });
      }
    }
    if (owner && attacker && !firstAttack) {
      firstAttack = true;
      moments.push({
        at,
        text: () =>
          `Første angrep på en annen spiller: ${who()} angrep ${placeOf(raid.target)}`,
      });
    }
    if (attacker && loot > theft.n) {
      theft = {
        n: loot,
        at,
        text: () =>
          `Største kupp: ${who()} stjal ${number(loot)} melk fra ${placeOf(raid.target)}`,
      };
    }
    const met = herdSize(defenders);
    if (owner && size + met > battle.n) {
      battle = {
        n: size + met,
        at,
        text: () =>
          `Største slag: ${number(size)} angripende ${raid.leader ? 'krigere' : 'kuer'} fra ${who()} mot ${number(met)} kuer hos ${placeOf(raid.target)}`,
      };
    }
    if (pail && attacker) {
      attacker.pails++;
      if (holder) tallyOf(holder.uid).pailMs += at - holder.at;
      holder = null;
      moments.push({
        at,
        text: () => `${who()} tok Gullspannet fra ${pailFrom}`,
      });
    }
  };

  const nextAt = () =>
    Math.min(
      nextSample,
      ...sim.raids.map(dueAt),
      ...sim.teams.map((t) => t.wonder?.until ?? Infinity),
    );

  /** One moment at a time, so that every arrival can be read before the cows are home */
  const goTo = (to: number) => {
    for (let at = nextAt(); at <= to && !sim.winner; at = nextAt()) {
      if (at === nextSample) nextSample += HOUR;
      const due = sim.raids
        .filter((r) => dueAt(r) <= at)
        .sort((a, b) => a.id - b.id)
        .map((raid) => {
          const team = teamAt(sim, raid.target);
          const { wonder } = team ?? {};
          const host = team && farmAt(raid.target);
          return {
            raid,
            home: raid.result,
            team,
            before: {
              host: host ? settle(host, at).cows : herd(),
              guests: { ...wonder?.guests },
            },
            pailFrom: sim.pail.name,
            paid:
              raid.ally && raid.kind === 'milk' && wonder
                ? Math.min(raid.milk ?? 0, wonderNeeds(wonder))
                : 0,
          };
        });
      const growing = sim.teams.filter(
        (t) => t.wonder?.until && t.wonder.until <= at,
      );
      advance(sim, at);

      growing.forEach((team) => {
        teamOfId(team.id).built++;
        const level = team.wonder?.level ?? 0;
        if (level <= topLevel) return;
        topLevel = level;
        const name = teamName(sim, team);
        moments.push({
          at,
          text: () =>
            level === WONDER_LEVELS
              ? `${name} fullførte Melkeunderverket og vant`
              : `${name} var først til nivå ${level} av Melkeunderverket`,
        });
      });
      due.forEach(({ raid, home, team, before, pailFrom, paid }) => {
        const { uid, kind, target } = raid;
        if (home) {
          if (uid === ABAKUA_UID) return;
          add(received, uid, home.loot);
          if (home.pail) holder = { uid, at };
        } else if (kind === 'raid' && raid.result) {
          countBattle(raid, before, team, pailFrom);
        } else if (kind === 'scout' && raid.result) {
          const { report, lost } = raid.result;
          const tally = tallyOf(uid);
          tally.scouted += Number(report.won);
          tally.fallen = addHerd(tally.fallen, lost);
          if (!report.won && !NPCS.some((n) => n.id === target)) {
            tallyOf(uidOf(target)).caught += herdSize(lost);
          }
        } else if (kind === 'milk') {
          add(received, uidOf(target), (raid.milk ?? 0) - paid);
          if (paid && team) {
            tallyOf(uid).delivered += paid;
            add(teamOfId(team.id).delivered, uid, paid);
          }
        } else if (kind === 'settle' && !firstFarm) {
          firstFarm = true;
          moments.push({
            at,
            text: () => `${nameOf(uid)} var først ute med en ny gård`,
          });
        }
      });
      if (nextSample - HOUR === at) sample(at);
    }
    if (!sim.winner) advance(sim, to);
  };

  const countAction = (
    at: number,
    uid: number,
    name: string,
    action: unknown,
  ) => {
    const [kind, farmId, a, b] = action as unknown[];
    const player = sim.players[uid];
    const old = player?.farms.find((f) => f.id === farmId);
    const before = old && settle(old, at);
    const count = sim.count;
    const team = teamOf(sim, uid);
    apply(sim, { at, uid, name, action });
    const after = sim.players[uid]?.farms.find((f) => f.id === farmId);
    if (!sim.players[uid]) return;
    const tally = tallyOf(uid);
    tally.actions++;
    tally.hours[hourOf(at)]++;
    if (!before || !after) return;
    const cost = before.milk - settle(after, at).milk;
    const raid = sim.count > count ? sim.raids.at(-1) : undefined;
    if (kind === 'upgrade' && cost > 0) {
      tally.spent.buildings += cost;
      tally.built++;
      upgrades[BUILDING_IDS[a as number]]++;
    } else if (kind === 'train' && cost > 0) {
      const cow = COW_IDS[a as number];
      tally.spent.cows += cost;
      tally.trained = mapHerd(tally.trained, (n, id) =>
        id === cow ? n + (b as number) : n,
      );
    } else if (kind === 'decor' && cost > 0) {
      tally.spent.decor += cost;
      decor[a as number]++;
    } else if (kind === 'settle' && cost > 0) {
      tally.spent.farms += cost;
    } else if (kind === 'player' && cost > 0) {
      tally.spent.names += cost;
    } else if (kind === 'give' && cost > 0) {
      add(sent, uid, cost);
      tally.delivered += cost;
      add(teamOfId((team ?? teamOf(sim, uid)!).id).delivered, uid, cost);
    } else if ((kind === 'milk' || kind === 'barrow') && cost > 0) {
      add(sent, uid, cost);
    }
    if (!raid || raid.uid !== uid || raid.sent !== at) return;
    const length = dist({ x: raid.fx, y: raid.fy }, { x: raid.tx, y: raid.ty });
    if (herdSize(raid.cows)) {
      tally.walked += length * (raid.kind === 'help' ? 1 : 2);
      tally.longest = Math.max(tally.longest, length);
    }
    if (raid.ally && raid.kind === 'help' && team) {
      const size = herdSize(raid.cows);
      tally.helped += size;
      add(teamOfId(team.id).helped, uid, size);
    }
  };

  const finish = () => {
    const { winner } = sim;
    if (!winner) return null;
    const end = winner.at;
    if (holder) tallyOf(holder.uid).pailMs += end - holder.at;
    if (theft.n) moments.push(theft);
    if (battle.n) moments.push(battle);
    const bloodiest = fallen.indexOf(Math.max(...fallen));
    if (bloodiest >= 0) {
      moments.push({
        at: from + bloodiest * HOUR,
        text: () =>
          `Den blodigste timen: ${number(fallen[bloodiest])} kuer falt`,
      });
    }
    sample(end);
    const list = Object.values(sim.players).map((player) => {
      const tally = tallyOf(player.uid);
      const { uid, name, farms } = player;
      tally.name = name;
      tally.milk = farms.reduce((sum, f) => sum + settle(f, end).milk, 0);
      tally.farms = farms.length;
      tally.levels = levelsOf(sim, uid);
      tally.place = tally.places.at(-1)!;
      tally.climbed = Math.max(...tally.places) - tally.place;
      tally.produced =
        tally.milk +
        Object.values(tally.spent).reduce((a, b) => a + b, 0) +
        tally.robbed +
        (sent[uid] ?? 0) -
        (received[uid] ?? 0) -
        START_MILK -
        NEW_FARM_MILK * (farms.length - 1);
      const target = most(tally.targets);
      if (target) {
        tally.favourite = `${placeOf(target[0])}, ${number(target[1])} angrep`;
      }
      const foe = most(tally.foes);
      if (foe) {
        tally.rival = `${nameOf(Number(foe[0]))}, ${number(foe[1])} angrep begge veier`;
      }
      tally.best = best[uid]?.text() ?? '';
      tally.worst = worst[uid]?.text() ?? '';
      return tally;
    });
    const sum = (value: (t: Tally) => number) =>
      list.reduce((total, t) => total + value(t), 0);
    const herds = (value: (t: Tally) => Herd) =>
      list.map(value).reduce(addHerd, herd());
    const winners = sim.teams.find((t) => t.id === winner.team);
    return {
      end,
      winner: {
        name: winner.name,
        team: winners,
        members: (winners?.members ?? []).map(nameOf),
      },
      players: list.sort((a, b) => a.place - b.place),
      awards: awardsOf(list),
      teams: [...sim.teams]
        .sort(
          (a, b) =>
            Number(b === winners) - Number(a === winners) || byWonder(a, b),
        )
        .map(
          (team): TeamStats => ({
            ...teamOfId(team.id),
            team,
            name: teamName(sim, team),
          }),
        ),
      moments: moments
        .sort((a, b) => a.at - b.at)
        .map(({ at, text }): Moment => ({ at, text: text() })),
      all: {
        actions: sum((t) => t.actions),
        chats: sum((t) => t.chats),
        produced: sum((t) => t.produced),
        stolen: sum((t) => t.stolen),
        delivered: sum((t) => t.delivered),
        buildings: sum((t) => t.spent.buildings),
        cows: sum((t) => t.spent.cows),
        decor: sum((t) => t.spent.decor),
        farms: sum((t) => t.farms),
        attacks: sum((t) => t.attacks),
        wins: sum((t) => t.wins),
        walked: sum((t) => t.walked),
        trained: herds((t) => t.trained),
        fallen: herds((t) => t.fallen),
        hours: Array.from({ length: 24 }, (_, i) => sum((t) => t.hours[i])),
        abakua,
        building: most(upgrades) as [Building, number],
        decoration: DECOR[decor.indexOf(Math.max(...decor))].name,
        decorations: Math.max(...decor),
      },
      series: {
        milk: { from, step: HOUR, values: milk },
        cows: { from, step: HOUR, values: cows },
        attacks: { from, step: HOUR, values: attacks },
      },
      from,
    };
  };

  return { sim, goTo, countAction, tallyOf, finish };
};

export type Stats = NonNullable<
  ReturnType<ReturnType<typeof createCounter>['finish']>
>;

export const favouriteCow = (h: Herd): Cow =>
  COW_IDS.reduce((a, b) => (h[b] > h[a] ? b : a));

/** Plays through the whole log again in a world of its own, up to when someone won */
export const countStats = async (rows: Row[], now: number) => {
  if (!rows.length) return null;
  const counter = createCounter(rows[0].at);
  const { sim } = counter;
  let started = performance.now();
  for (const { at, uid, name, sealed } of rows) {
    if (performance.now() - started > CHUNK_MS) {
      await new Promise((resolve) => setTimeout(resolve));
      started = performance.now();
    }
    const action = unseal(uid, at, sealed)?.action;
    if (!Array.isArray(action)) continue;
    counter.goTo(at);
    if (sim.winner) break;
    if (action[0] === 'chat') {
      if (sim.players[uid]) counter.tallyOf(uid).chats++;
    } else if (action[0] !== 'us') {
      counter.countAction(at, uid, name, action);
    }
  }
  counter.goTo(now);
  return counter.finish();
};
