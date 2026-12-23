import { Relay } from '../engine/relay';
import { BUILDING_IDS, NPCS, herd, newFarm, npcTier, settle } from './rules';
import { hide, hideText, seal, show, showText, unseal } from './seal';
import {
  advance,
  apply,
  barrowOut,
  canSettle,
  freeRoom,
  nameTaken,
  newSim,
  nextFarmCost,
} from './sim';
import type { Farm, Herd } from './rules';
import type { Action, Entry, Player, Raid, Sim } from './sim';
import type { Vec } from '../engine/math';
import type { ActionLog } from '../engine/relay';

const GAME = 'melkekrigen';
/** Raise it when the rules change, so open tabs are told to reload */
const VERSION = 2;
const GUEST_KEY = 'melkekrigen-gjest';
const REFRESH_EVERY_MS = 20_000;
const NEWS_DELAY_MS = 250;
const BATTLE_MS = 13_000;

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
  lost: Herd;
  killed: Herd;
  color: number | null;
  pail: boolean;
  barn: number;
  fence: number;
};

export type ChatLine = { id: string; at: number; name: string; text: string };
type Said = ChatLine & { uid: number };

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

const rankLevels = (sim: Sim) =>
  Object.values(sim.players)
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

/** Only the order. How much each one has is for the scouts to find out */
const rankMilk = (sim: Sim, now: number) =>
  Object.values(sim.players)
    .map(({ uid, name, farms }) => ({
      uid,
      name,
      place: farms[0].id,
      milk: farms.reduce((sum, farm) => sum + settle(farm, now).milk, 0),
    }))
    .sort((a, b) => b.milk - a.milk || a.uid - b.uid)
    .map(({ uid, name, place }) => ({ uid, name, place, levels: null }));

const NOBODY = -1;

const visibleRaid = (raid: Raid, uid: number, mine: Set<string>): Raid[] => {
  const blank = { ...raid, cows: herd(), milk: 0, result: undefined };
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
  if (raid.kind === 'settle') {
    return [{ ...blank, uid: NOBODY, farm: '', fx: 0, fy: 0 }];
  }
  if (raid.kind !== 'raid' || !mine.has(raid.target)) return [];
  return [raid.result ? raid : blank];
};

/** The world without anything this player shouldn't know */
const visibleTo = (sim: Sim, uid: number, now: number): Sim => {
  const mine = new Set(sim.players[uid]?.farms.map((f) => f.id));
  return {
    time: sim.time,
    count: 0,
    pail: sim.pail,
    pailNews: sim.pailNews,
    npc: {},
    players: Object.fromEntries(
      Object.values(sim.players).map((player) => [
        player.uid,
        player.uid === uid
          ? {
              ...player,
              farms: player.farms.map((farm) => settle(farm, now)),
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
              farms: player.farms.map((farm) => ({
                ...newFarm(farm.id, farm.name, farm, now, 0),
                dairy: farm.dairy,
                color: farm.color,
                decor: farm.decor,
                spots: farm.spots,
                pail: farm.pail,
              })),
            },
      ]),
    ),
    raids: sim.raids.flatMap((raid) => visibleRaid(raid, uid, mine)),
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
    const news = this.view.pailNews.map(({ at, name, from }) => ({
      id: `gullspann-${at}`,
      at,
      name,
      text: `tok Gullspannet fra ${from}`,
    }));
    const said = this.said.map((line) => ({
      ...line,
      name: this.view.players[line.uid]?.name ?? line.name,
    }));
    return [...said, ...news].sort((a, b) => a.at - b.at).slice(-CHAT_LINES);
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
  say(raw: string) {
    const text = raw.trim();
    if (!text || !chatFits(text) || !this.connected) return false;
    if (Date.now() - this.saidAt < CHAT_PAUSE_MS) return false;
    this.saidAt = Date.now();
    this.send(['chat', text]);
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
    entries.forEach((entry) => apply(sim, entry));
    this.log = hide(sim);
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
      const { action } = opened;
      if (Array.isArray(action) && action[0] === 'chat') {
        const text = action[1];
        if (typeof text !== 'string' || !text.trim() || !chatFits(text)) return;
        this.said = [...this.said, { id, at, uid, name, text }].slice(
          -CHAT_LINES,
        );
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
      ...Object.values(this.view.players).flatMap((player) =>
        player.farms.map(
          (farm): Place => ({
            id: farm.id,
            x: farm.x,
            y: farm.y,
            name: farm.name,
            player: player.uid === this.uid ? undefined : player.name,
            owner: player.uid === this.uid ? 'me' : 'player',
            level: farm.dairy,
            color: farm.color,
            protectedUntil:
              player.protectedUntil > now ? player.protectedUntil : 0,
          }),
        ),
      ),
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

  get pail() {
    return this.view.pail;
  }

  hasPail(id: string) {
    return this.pail.place === id && !this.pail.coming;
  }

  placeName(id: string) {
    const place = this.places.find((p) => p.id === id);
    if (!place) return 'Ukjent';
    return place.player ? `${place.name} (${place.player})` : place.name;
  }

  get raids() {
    return this.view.raids.filter((raid) => raid.uid === this.uid);
  }

  get incoming() {
    const mine = new Set(this.me?.farms.map((f) => f.id));
    return this.view.raids
      .filter((r) => r.kind === 'raid' && !r.result && mine.has(r.target))
      .map((r) => ({ ...r, name: this.view.players[r.uid].name }))
      .sort((a, b) => a.arrive - b.arrive);
  }

  get battle(): LiveBattle | null {
    const mine = new Set(this.me?.farms.map((f) => f.id));
    const raid = this.view.raids.find(
      (r) =>
        r.kind === 'raid' &&
        r.result &&
        this.now - r.arrive < BATTLE_MS &&
        (r.uid === this.uid || mine.has(r.target)),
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
        : `${this.view.players[raid.uid].name} angriper ${place?.name}...`,
      won: report.won,
      loot: report.loot,
      attackers: raid.cows,
      defenders,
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
