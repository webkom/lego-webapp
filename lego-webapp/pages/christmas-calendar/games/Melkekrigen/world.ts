import { Relay } from '../engine/relay';
import { emblemOf } from './emblem';
import {
  ABAKUA,
  ABAKUA_UID,
  LEADERS,
  BUILDING_IDS,
  NPCS,
  WONDER_LEVELS,
  herd,
  herdSize,
  newFarm,
  npcTier,
  settle,
} from './rules';
import { hide, hideText, seal, show, showText, unseal } from './seal';
import {
  BATTLE_MS,
  WONDER_BATTLE_MS,
  advance,
  allFarms,
  aliveIn,
  allyWonder,
  isLocked,
  apply,
  barrowOut,
  byWonder,
  canSettle,
  freeRoom,
  guestRoom,
  isOpen,
  nameTaken,
  newSim,
  nextFarmCost,
  teamName,
  teamOf,
  withGuests,
  wonderAt,
} from './sim';
import { countStats } from './tally';
import type { Farm, Herd, Leader } from './rules';
import type {
  Action,
  Entry,
  Player,
  Raid,
  Report,
  Sim,
  Team,
  WonderHit,
} from './sim';
import type { Row, Stats } from './tally';
import type { Vec } from '../engine/math';
import type { ActionLog } from '../engine/relay';

const GAME = 'melkekrigen';
/** Raise it when the rules change, so open tabs are told to reload */
const VERSION = 6;
const GUEST_KEY = 'melkekrigen-gjest';
const REFRESH_EVERY_MS = 20_000;
const NEWS_DELAY_MS = 250;
/** Time for the last actions before the end to get here */
const END_DELAY_MS = 30_000;

export type Place = {
  id: string;
  x: number;
  y: number;
  name: string;
  /** Only for computer farms */
  size?: string;
  /** Only for other players */
  player?: string;
  owner: 'me' | 'player' | 'npc';
  level: number;
  color: number | null;
  protectedUntil: number;
  /** Level of Melkeunderverket, if it stands here */
  wonder?: number;
  alliance?: { name: string; emblem: number };
  /** Someone else in my alliance */
  mate?: boolean;
};

/** A battle that is being fought right now, for those who are watching */
export type LiveBattle = {
  id: number;
  at: number;
  mine: boolean;
  title: string;
  won: boolean;
  loot: number;
  attackers: Herd;
  defenders: Herd;
  /** Abakua helps to defend his own farm */
  abakua: boolean;
  /** Who leads the attack, when it is from Abakua */
  leader?: Leader;
  /** Melkeunderverket, if it stands there */
  wonder?: WonderHit;
  /** It is at the farm of someone in the alliance */
  ally: boolean;
  /** The attacker only gets to know who defended if someone came home */
  known: boolean;
  lost: Herd;
  killed: Herd;
  color: number | null;
  pail: boolean;
  barn: number;
  fence: number;
};

export type ChatLine = {
  id: string;
  at: number;
  name: string;
  text: string;
  /** Not written by anyone, but something that happened */
  news?: 'pail' | 'wonder';
};
/** With a team it is only for that alliance, and the text is hidden */
type Said = ChatLine & { uid: number; team?: number };

/** The server drops longer actions */
const CHAT_BYTES = 110;
const CHAT_LINES = 50;
const CHAT_PAUSE_MS = 2000;

export const chatFits = (text: string) =>
  new TextEncoder().encode(JSON.stringify(text)).length <= CHAT_BYTES;

const later = (a: string, b: string | null) => {
  if (!b) return true;
  const [aMs, aSeq] = a.split('-').map(Number);
  const [bMs, bSeq] = b.split('-').map(Number);
  return aMs > bMs || (aMs === bMs && aSeq > bSeq);
};

/** Those who are even share a number, and the next one skips: 1, 1, 3 */
const withRank = <T>(list: T[], even: (a: T, b: T) => boolean) => {
  let rank = 1;
  return list.map((item, i) => {
    if (i && !even(list[i - 1], item)) rank = i + 1;
    return { ...item, rank };
  });
};

const rankLevels = (sim: Sim) => {
  const list = Object.values(sim.players)
    .map(({ uid, name, farms, grewAt }) => ({
      uid,
      name,
      place: farms[0].id,
      grewAt,
      levels: farms
        .flatMap((f) => BUILDING_IDS.map((id) => f[id]))
        .reduce((sum, level) => sum + level, 0),
    }))
    .sort((a, b) => b.levels - a.levels || a.grewAt - b.grewAt);
  return withRank(list, (a, b) => a.levels === b.levels);
};

/** Only the order. How much each one has is for the scouts to find out */
const rankMilk = (sim: Sim, now: number) => {
  const list = Object.values(sim.players)
    .map(({ uid, name, farms }) => ({
      uid,
      name,
      place: farms[0].id,
      milk: Math.floor(
        farms.reduce((sum, farm) => sum + settle(farm, now).milk, 0),
      ),
    }))
    .sort((a, b) => b.milk - a.milk || a.uid - b.uid);
  return withRank(list, (a, b) => a.milk === b.milk).map(
    ({ uid, name, place, rank }) => ({ uid, name, place, rank, levels: null }),
  );
};

/** Milk, building time and cows are only for the alliance itself */
const visibleTeam = (team: Team, uid: number): Team => {
  if (team.members.includes(uid)) return team;
  return {
    ...team,
    invited: team.invited.filter((id) => id === uid),
    wonder: team.wonder && { ...team.wonder, paid: 0, until: null, guests: {} },
  };
};

const NOBODY = -1;

const visibleRaid = (
  raid: Raid,
  uid: number,
  mine: Set<string>,
  team?: Team,
): Raid[] => {
  const blank = { ...raid, cows: herd(), milk: 0, result: undefined };
  const guards =
    mine.has(raid.target) ||
    (raid.kind === 'raid' && team?.wonder?.farm === raid.target);
  if (raid.uid === uid) {
    if (raid.kind !== 'scout' || !raid.result) return [raid];
    const { home, report } = raid.result;
    return [
      {
        ...raid,
        result: {
          home,
          lost: herd(),
          loot: 0,
          fence: 0,
          decor: [],
          defenders: herd(),
          pail: false,
          report: { ...report, won: false, lost: herd(), found: undefined },
        },
      },
    ];
  }
  if (raid.uid === ABAKUA_UID) {
    return !raid.result || guards ? [raid] : [];
  }
  if (raid.kind === 'settle') {
    return [{ ...blank, uid: NOBODY, farm: '', fx: 0, fy: 0 }];
  }
  if (team?.wonder?.farm === raid.target && !raid.result) {
    if (raid.kind === 'raid') return [blank];
    const mate = team.members.includes(raid.uid);
    if (mate && (raid.kind === 'milk' || raid.kind === 'help')) return [raid];
  }
  if (raid.kind !== 'raid' || !guards) return [];
  return [raid.result ? raid : blank];
};

/** What the alliance has scouted, only the newest from each farm */
const sharedIntel = (sim: Sim, uid: number, team?: Team) => {
  const all = (team?.members ?? [uid]).flatMap((id) =>
    sim.players[id].intel.map((i) => (id === uid ? i : { ...i, by: id })),
  );
  return all.filter(
    (i) => !all.some((o) => o.target === i.target && o.at > i.at),
  );
};

/** The world without anything this player shouldn't know */
const visibleTo = (sim: Sim, uid: number, now: number): Sim => {
  const mine = new Set(sim.players[uid]?.farms.map((f) => f.id));
  const own = teamOf(sim, uid);
  return {
    time: sim.time,
    count: 0,
    pail: sim.pail,
    pailNews: sim.pailNews,
    npc: {},
    winner: sim.winner,
    wonderNews: sim.wonderNews,
    teams: sim.teams.map((team) => visibleTeam(team, uid)),
    players: Object.fromEntries(
      Object.values(sim.players).map((player) => [
        player.uid,
        player.uid === uid
          ? {
              ...player,
              farms: player.farms.map((farm) => settle(farm, now)),
              intel: sharedIntel(sim, uid, own),
            }
          : {
              uid: player.uid,
              name: player.name,
              username: '',
              renames: 0,
              protectedUntil: player.protectedUntil,
              attacked: false,
              grewAt: 0,
              reports: [],
              intel: [],
              farms: player.farms.map((farm) =>
                farm.id === own?.wonder?.farm
                  ? settle(farm, now)
                  : {
                      ...newFarm(farm.id, farm.name, farm, now, 0),
                      dairy: farm.dairy,
                      color: farm.color,
                      decor: farm.decor,
                      spots: farm.spots,
                      pail: farm.pail,
                    },
              ),
            },
      ]),
    ),
    raids: sim.raids.flatMap((raid) => visibleRaid(raid, uid, mine, own)),
  };
};

/** Replays the action log. Every browser gets the same world out of it, whoever is online */
export class World {
  /** What this player can see right now. Everything else stays hidden in `log` */
  view: Sim = newSim();
  ranking: ReturnType<typeof rankLevels> = [];
  milkRanking: ReturnType<typeof rankMilk> = [];
  places: Place[] = [];
  /** Called when something new has happened, so the screen doesn't have to wait for the next tick */
  onChange = () => {};
  /** Someone is playing a newer version */
  outdated = false;
  private said: Said[] = [];
  private history = new Map<string, Report>();
  private latest: Report[] = [];
  synced: boolean;
  private log = hide(newSim());
  private last: string | null = null;
  private used = new Set<string>();
  private offset = 0;
  private relay: Relay | null = null;
  private guest: Entry[] = [];
  private fetchedAt = 0;
  private saidAt = 0;
  private news = 0;
  private completed = false;
  private rows: Row[] = [];
  private counting: Promise<Stats | null> | null = null;

  constructor(
    readonly uid: number,
    readonly name: string,
    token: string | null,
    private onComplete: () => void,
  ) {
    const online = Boolean(token && uid);
    this.synced = !online;
    if (!online || !token) {
      this.loadGuest();
      return;
    }
    const relay = new Relay(token);
    this.relay = relay;
    relay.onStatus = (connected) => {
      if (!connected) return;
      relay.join(GAME);
      this.fetch();
    };
    relay.onLog = (log) => this.receive(log);
    relay.onMessage = ({ room, data }) => {
      if (room !== GAME) return;
      if (Number(data?.v) > VERSION && !this.outdated) {
        this.outdated = true;
        this.onChange();
      }
      if (this.news) return;
      this.news = window.setTimeout(() => {
        this.news = 0;
        this.fetch();
      }, NEWS_DELAY_MS);
    };
  }

  get online() {
    return Boolean(this.relay);
  }

  get connected() {
    return Boolean(this.relay?.connected);
  }

  /** What people have written, and who has taken Gullspannet */
  get chat(): ChatLine[] {
    const news = this.view.pailNews.map(
      ({ at, name, from }): ChatLine => ({
        id: `gullspann-${at}`,
        at,
        name,
        text: `tok Gullspannet fra ${from}`,
        news: 'pail',
      }),
    );
    const said = this.said
      .filter((line) => !line.team)
      .map((line) => ({
        ...line,
        name: this.view.players[line.uid]?.name ?? line.name,
      }));
    const built = this.view.wonderNews
      .map(
        ({ at, name, level, leader, by }): ChatLine => ({
          id: `underverk-${at}-${name}-${leader}-${by}`,
          at: by ? at + WONDER_BATTLE_MS : at,
          name: by ?? (leader ? LEADERS[leader] : name),
          text: by
            ? `rev ned et nivå av Melkeunderverket til ${name}. Nå er det på nivå ${level}`
            : leader
              ? `er på vei for å rive Melkeunderverket til ${name}`
              : level === WONDER_LEVELS
                ? 'har bygget hele Melkeunderverket!'
                : `har bygget nivå ${level} av ${WONDER_LEVELS} på Melkeunderverket`,
          news: 'wonder',
        }),
      )
      .filter((line) => line.at <= this.now);
    return [...said, ...news, ...built]
      .sort((a, b) => a.at - b.at)
      .slice(-CHAT_LINES);
  }

  get teamChat(): ChatLine[] {
    const { team } = this;
    if (!team?.name) return [];
    return this.said
      .filter((l) => l.team === team.id && team.members.includes(l.uid))
      .map(({ id, at, uid, text }) => ({
        id,
        at,
        name: this.playerName(uid),
        text: String(showText(text)),
      }));
  }

  get now() {
    return Date.now() + this.offset;
  }

  get me(): Player | undefined {
    return this.view.players[this.uid];
  }

  fetch() {
    this.fetchedAt = Date.now();
    this.relay?.getLog(GAME, this.last);
  }

  close() {
    window.clearTimeout(this.news);
    this.relay?.close();
  }

  /** Returns whether it was sent */
  say(raw: string, toTeam: boolean) {
    const text = raw.trim();
    if (!text || !chatFits(text) || !this.connected) return false;
    if (toTeam && !this.team?.name) return false;
    if (Date.now() - this.saidAt < CHAT_PAUSE_MS) return false;
    this.saidAt = Date.now();
    this.send(toTeam ? ['us', text, this.team!.id] : ['chat', text]);
    return true;
  }

  private send(action: unknown) {
    this.relay?.act(GAME, seal(this.uid, this.now, action));
    this.fetch();
    this.relay?.send(GAME, { t: 'news', v: VERSION });
  }

  act(action: Action) {
    if (this.relay) {
      this.send(action);
      return;
    }
    const entry = { at: Date.now(), uid: this.uid, name: this.name, action };
    this.guest.push(entry);
    this.replay([entry]);
    this.refresh();
    try {
      window.localStorage.setItem(GUEST_KEY, hideText(this.guest));
    } catch {
      return;
    }
  }

  private loadGuest() {
    try {
      const text = window.localStorage.getItem(GUEST_KEY);
      const raw = text && showText(text);
      if (!Array.isArray(raw)) return;
      this.replay(raw);
      this.guest = raw;
    } catch {
      return;
    }
  }

  private replay(entries: Entry[]) {
    const sim = show(this.log) as Sim;
    entries.forEach((entry) => {
      apply(sim, entry);
      this.keepReports(sim.players[this.uid]?.reports);
    });
    this.log = hide(sim);
  }

  /** The game itself only remembers the last few */
  private keepReports(latest: Report[] = []) {
    if (latest === this.latest) return;
    this.latest = latest;
    [...latest].reverse().forEach((r) => {
      this.history.set(`${r.id}-${r.kind}`, r);
    });
  }

  /** Everything that has happened to this player, newest first */
  get reports(): Report[] {
    const fresh = (this.me?.reports ?? []).filter(
      (r) => !this.history.has(`${r.id}-${r.kind}`),
    );
    return [...fresh, ...[...this.history.values()].reverse()];
  }

  private receive({ game, now, more, entries }: ActionLog) {
    if (game !== GAME) return;
    this.offset = now - Date.now();
    const news: Entry[] = [];
    entries.forEach(([id, uid, name, sealed]) => {
      if (!later(id, this.last)) return;
      this.last = id;
      const at = Number(id.split('-')[0]);
      const opened = unseal(uid, at, sealed);
      if (!opened || this.used.has(opened.id)) return;
      this.used.add(opened.id);
      this.rows.push({ at, uid, name, sealed });
      const { action } = opened;
      if (
        Array.isArray(action) &&
        (action[0] === 'chat' || action[0] === 'us')
      ) {
        const [kind, text, to] = action;
        if (typeof text !== 'string' || !text.trim() || !chatFits(text)) return;
        const team = kind === 'us' ? Number(to) : undefined;
        if (team !== undefined && !(team > 0)) return;
        const line = { id, at, uid, name, team };
        this.said = [
          ...this.said.filter((l) => l.team !== team),
          ...[
            ...this.said.filter((l) => l.team === team),
            { ...line, text: team ? hideText(text) : text },
          ].slice(-CHAT_LINES),
        ];
        return;
      }
      news.push({ at, uid, name, action });
    });
    if (news.length) this.replay(news);
    const first = !this.synced;
    if (more) this.fetch();
    else this.synced = true;
    if (first || entries.length) this.refresh();
  }

  private refresh() {
    this.tick();
    this.onChange();
  }

  tick() {
    if (this.relay?.connected && Date.now() - this.fetchedAt > REFRESH_EVERY_MS)
      this.fetch();
    if (!this.synced) return;
    const { now } = this;
    const sim = show(this.log) as Sim;
    advance(sim, now);
    this.ranking = rankLevels(sim);
    this.milkRanking = rankMilk(sim, now);
    this.view = visibleTo(sim, this.uid, now);
    this.places = this.findPlaces();
    if (this.me?.attacked && !this.completed) {
      this.completed = true;
      this.onComplete();
    }
  }

  // What the screens need ---------------------------------------------------

  private findPlaces(): Place[] {
    const { now } = this;
    return [
      ...NPCS.map(
        (npc): Place => ({
          id: npc.id,
          x: npc.x,
          y: npc.y,
          name: npc.name,
          size: npcTier(npc).name,
          owner: 'npc',
          level: npcTier(npc).level,
          color: null,
          protectedUntil: 0,
        }),
      ),
      ...Object.values(this.view.players).flatMap((player) => {
        const team = this.view.teams.find(
          (t) => t.name && t.members.includes(player.uid),
        );
        return player.farms.map(
          (farm): Place => ({
            id: farm.id,
            x: farm.x,
            y: farm.y,
            name: farm.name,
            player: player.uid === this.uid ? undefined : player.name,
            owner: player.uid === this.uid ? 'me' : 'player',
            level: farm.dairy,
            color: farm.color,
            wonder: wonderAt(this.view, farm.id)?.level,
            alliance: team && { name: team.name, emblem: emblemOf(team) },
            mate: this.isMate(farm.id),
            protectedUntil:
              player.protectedUntil > now ? player.protectedUntil : 0,
          }),
        );
      }),
    ];
  }

  /** Someone else's farm, with the cows that were there if you have scouted it */
  visit(id: string): Farm | null {
    const farm = Object.values(this.view.players)
      .flatMap((player) => player.farms)
      .find((f) => f.id === id);
    if (!farm) return null;
    const intel = this.me?.intel.find((i) => i.target === id);
    return {
      ...farm,
      cows: intel?.cows ?? herd(1),
      fence: intel?.fence ?? farm.fence,
    };
  }

  get team() {
    return teamOf(this.view, this.uid);
  }

  get teams() {
    const won = (team: Team) => Number(this.isWinner(team));
    const list = [...this.view.teams].sort(
      (a, b) => won(b) - won(a) || byWonder(a, b),
    );
    return withRank(
      list,
      (a, b) =>
        won(a) === won(b) && (a.wonder?.level ?? 0) === (b.wonder?.level ?? 0),
    );
  }

  get invites() {
    if (this.team?.name) return [];
    return this.view.teams.filter(
      (t) => t.invited.includes(this.uid) && isOpen(this.view, t),
    );
  }

  get winner() {
    return this.view.winner?.name;
  }

  /** Someone has won, and the stats can be shown */
  get ended() {
    const { winner } = this.view;
    return Boolean(this.relay && winner && this.now > winner.at + END_DELAY_MS);
  }

  /** Everything up to the end of the game, counted once */
  stats() {
    this.counting ??= countStats(this.rows, this.now);
    return this.counting;
  }

  isLocked(team: Team) {
    return isLocked(this.view, team);
  }

  isOpen(team: Team) {
    return isOpen(this.view, team);
  }

  isWinner(team: Team) {
    return this.view.winner?.team === team.id;
  }

  playerName(uid: number) {
    return this.view.players[uid]?.name ?? 'Ukjent';
  }

  /** Names of players who aren't in my alliance or invited to it */
  get invitable() {
    const { team } = this;
    return Object.values(this.view.players)
      .filter(
        (p) => !team?.members.includes(p.uid) && !team?.invited.includes(p.uid),
      )
      .map((p) => p.name)
      .sort((a, b) => a.localeCompare(b, 'nb'));
  }

  findPlayer(name: string) {
    const wanted = name.trim().toLowerCase();
    return Object.values(this.view.players).find(
      (p) => p.name.toLowerCase() === wanted,
    );
  }

  teamName(team: Team) {
    return teamName(this.view, team);
  }

  /** The alliance's wonder, if it stands on this farm and the farm isn't mine */
  allyWonder(id: string) {
    return allyWonder(this.view, this.uid, id);
  }

  wonderAt(id: string) {
    return wonderAt(this.view, id);
  }

  isMate(id: string) {
    const uid = Number(id.split('-')[0]);
    return uid !== this.uid && Boolean(this.team?.members.includes(uid));
  }

  guestRoom(id: string) {
    const wonder = this.allyWonder(id);
    return wonder ? guestRoom(this.view, this.uid, wonder) : 0;
  }

  /** The farm where the alliance builds. Everyone in the alliance can see all of it */
  get wonderFarm() {
    const id = this.team?.wonder?.farm;
    return allFarms(this.view).find((farm) => farm.id === id);
  }

  /** The farm the way attackers meet it */
  defended(farm: Farm): Farm {
    const all = withGuests(farm, wonderAt(this.view, farm.id));
    return this.hasPail(farm.id) ? { ...all, fence: 1 } : all;
  }

  get pail() {
    return this.view.pail;
  }

  hasPail(id: string) {
    return this.pail.place === id && !this.pail.coming;
  }

  farmName(id?: string) {
    return this.places.find((p) => p.id === id)?.name ?? 'en gård';
  }

  placeName(id: string) {
    const place = this.places.find((p) => p.id === id);
    if (!place) return 'Ukjent';
    return place.player ? `${place.name} (${place.player})` : place.name;
  }

  get raids() {
    return this.view.raids.filter(
      (raid) =>
        raid.uid === this.uid && !(raid.free && !herdSize(aliveIn(raid))),
    );
  }

  /** Milk and cows the others in the alliance have sent to the wonder */
  get mateRaids() {
    return this.view.raids
      .filter(
        (r) => r.uid !== this.uid && (r.kind === 'milk' || r.kind === 'help'),
      )
      .sort((a, b) => a.arrive - b.arrive);
  }

  /** Attacks on my farms and on the alliance's wonder */
  get incoming() {
    return this.view.raids
      .filter(
        (r) =>
          r.kind === 'raid' &&
          !r.result &&
          r.uid !== this.uid &&
          (r.uid !== ABAKUA_UID || this.team?.wonder?.farm === r.target),
      )
      .map((r) => ({ ...r, name: this.playerName(r.uid) }))
      .sort((a, b) => a.arrive - b.arrive);
  }

  /** The attacks from Abakua, which everyone can see */
  get abakuaRaids() {
    return this.view.raids.filter((r) => r.uid === ABAKUA_UID && !r.result);
  }

  get battle(): LiveBattle | null {
    const mine = new Set(this.me?.farms.map((f) => f.id));
    const raid = this.view.raids.find(
      (r) =>
        r.kind === 'raid' &&
        r.result &&
        this.now - r.arrive <
          (r.result.wonder ? WONDER_BATTLE_MS : BATTLE_MS) &&
        (r.uid === this.uid ||
          mine.has(r.target) ||
          Boolean(this.allyWonder(r.target))),
    );
    if (!raid?.result) return null;
    const place = this.places.find((p) => p.id === raid.target);
    const { report, defenders, fence } = raid.result;
    const own = raid.uid === this.uid;
    return {
      id: raid.id,
      at: raid.arrive,
      mine: own,
      title: own
        ? `Angriper ${this.placeName(raid.target)}...`
        : raid.leader
          ? `${LEADERS[raid.leader]} angriper Melkeunderverket`
          : `${this.view.players[raid.uid].name} fra ${this.farmName(raid.farm)} angriper ${place?.name}...`,
      won: report.won,
      loot: report.loot,
      attackers: raid.cows,
      defenders,
      abakua: raid.target === ABAKUA.id,
      leader: raid.leader,
      wonder: raid.result.wonder,
      ally: !own && !mine.has(raid.target),
      known: !own || herdSize(report.lost) < herdSize(raid.cows),
      lost: report.lost,
      killed: report.killed,
      pail: raid.result.pail,
      color: place?.color ?? null,
      barn: place?.level ?? 1,
      fence,
    };
  }

  nameTaken(name: string) {
    return nameTaken(show(this.log) as Sim, this.uid, name);
  }

  room(farm: Farm) {
    return freeRoom(this.view, farm);
  }

  barrowOut(farm: Farm) {
    return barrowOut(this.view, farm);
  }

  get nextFarmCost() {
    return this.me ? nextFarmCost(this.view, this.me) : null;
  }

  canSettle(spot: Vec) {
    return canSettle(this.view, spot);
  }
}
