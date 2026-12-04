import {
  attack,
  critChance,
  haste,
  defense,
  equip,
  grantXp,
  maxHp,
  saveCharacter,
  unequip,
} from './character';
import {
  ARENA,
  BLOCK_SPEED,
  BOSS,
  DODGE_CD,
  INVENTORY_SIZE,
  MAX_LISTINGS,
  CHARM_BREAK,
  CHARM_DROP_BOSS,
  CHARM_DROP_MOB,
  MOB_TYPES,
  makeCharm,
  mobStats,
  rollMobLevel,
  OVERWORLD,
  RARITY_NAMES,
  RESPAWN_DELAY,
  SKILLS,
  SPAWN,
  SPEED,
  newId,
  rollBossLoot,
  rollMobLoot,
} from './data';
import type { Character, Listing } from './character';
import type {
  Accessory,
  Item,
  Cls,
  MobKind,
  Rarity,
  SkillKey,
  Slot,
} from './data';
import type { Relay, RelayMessage } from './relay';

export const WORLD = 'world';
const PRESENCE_EVERY = 0.1;
const BOSS_SYNC_EVERY = 0.08;
const STALE_AFTER = 4;
const PVP_SCALE = 0.6;
const BAG_TTL = 90;
const PVP_GOLD_LOSS = 0.2;

const inWild = (x: number) => x > OVERWORLD.townX;

type Vec = { x: number; y: number };
type Member = {
  id: number;
  x: number;
  y: number;
  dead: boolean;
  hp: number;
  maxHp: number;
};

export type PlayerView = {
  id: number;
  name: string;
  cls: Cls;
  color: string;
  acc: Accessory;
  lvl: number;
  x: number;
  y: number;
  ang: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  dodge: boolean;
  block: boolean;
  rage: boolean;
  gear: Record<Slot, Rarity | null>;
};

export type Remote = PlayerView & {
  tx: number;
  ty: number;
  seen: number;
  zone: string;
};

export type Enemy = {
  id: string;
  kind: MobKind | 'boss';
  lvl: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  ang: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  respawnAt: number;
  stunnedUntil: number;
  busyUntil: number;
  nextAttack: number;
  home: Vec;
  threat: Map<number, number>;
  taunt: { uid: number; until: number } | null;
};

type Boss = Enemy & {
  invuln: boolean;
  staggeredUntil: number;
  mechanicsDone: number[];
  mechanic: { pads: Vec[]; until: number } | null;
  enraged: boolean;
  nextAdds: number;
  lastPattern: string | null;
};

export type Telegraph = {
  id: string;
  shape: 'circle' | 'cone' | 'ring' | 'line';
  x: number;
  y: number;
  r: number;
  r2: number;
  w: number;
  ang: number;
  arc: number;
  start: number;
  end: number;
  dmg: number;
  src: string;
};

type Projectile = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  until: number;
  mult: number;
};

export type Fx = {
  kind: string;
  x: number;
  y: number;
  at: number;
  v?: number;
  a?: number;
  r?: number;
  arc?: number;
  color?: string;
};

export type Raid = {
  id: string;
  members: number[];
  host: number;
  state: 'countdown' | 'fight' | 'won' | 'wiped';
  countdownUntil: number;
  started: number;
  endAt: number;
  boss: Boss;
  adds: Enemy[];
  rewarded: boolean;
  arenaR: number;
  shrinksDone: number[];
};

export type Bag = {
  id: string;
  owner: number;
  x: number;
  y: number;
  gold: number;
  item: Item | null;
  expires: number;
};

export type Toast = { text: string; rarity: Rarity | null; until: number };

type QueueEntry = { name: string; cls: Cls; seen: number; since: number };

const dist = (ax: number, ay: number, bx: number, by: number) =>
  Math.hypot(ax - bx, ay - by);
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const angleDiff = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;
const rad = (deg: number) => (deg * Math.PI) / 180;
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const num = (v: unknown, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export const inCone = (
  px: number,
  py: number,
  ox: number,
  oy: number,
  ang: number,
  range: number,
  arc: number,
) => {
  const d = dist(px, py, ox, oy);
  if (d > range) return false;
  return (
    d < 1 || Math.abs(angleDiff(Math.atan2(py - oy, px - ox), ang)) <= arc / 2
  );
};

const segmentDist = (
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) => {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t =
    len === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / len, 0, 1);
  return dist(px, py, ax + t * dx, ay + t * dy);
};

export const insideTelegraph = (t: Telegraph, x: number, y: number) => {
  if (t.shape === 'circle') return dist(x, y, t.x, t.y) <= t.r;
  if (t.shape === 'ring') {
    const d = dist(x, y, t.x, t.y);
    return d >= t.r2 && d <= t.r;
  }
  if (t.shape === 'line') {
    const dx = x - t.x;
    const dy = y - t.y;
    const along = dx * Math.cos(t.ang) + dy * Math.sin(t.ang);
    const across = -dx * Math.sin(t.ang) + dy * Math.cos(t.ang);
    return along >= 0 && along <= t.r && Math.abs(across) <= t.w / 2;
  }
  return inCone(x, y, t.x, t.y, t.ang, t.r, t.arc);
};

const makeEnemy = (
  kind: MobKind | 'boss',
  x: number,
  y: number,
  hp: number,
  lvl = 20,
): Enemy => ({
  id: newId(),
  kind,
  lvl,
  x,
  y,
  tx: x,
  ty: y,
  ang: 0,
  hp,
  maxHp: hp,
  dead: false,
  respawnAt: 0,
  stunnedUntil: 0,
  busyUntil: 0,
  nextAttack: 0,
  home: { x, y },
  threat: new Map(),
  taunt: null,
});

const makeBoss = (): Boss => ({
  ...makeEnemy('boss', ARENA.x, ARENA.y - 150, BOSS.hp),
  id: 'boss',
  invuln: false,
  staggeredUntil: 0,
  mechanicsDone: [],
  mechanic: null,
  enraged: false,
  nextAdds: 0,
  lastPattern: null,
});

const mobSpot = (kind: MobKind): Vec => {
  const [lo, hi] = MOB_TYPES[kind].zone ?? [500, 1100];
  return { x: rand(lo, hi), y: rand(120, OVERWORLD.h - 120) };
};

export class Game {
  readonly uid: number;
  readonly name: string;
  readonly c: Character;
  private relay: Relay;

  x = SPAWN.x;
  y = SPAWN.y;
  ang = 0;
  hp: number;
  dead = false;
  respawnAt = 0;
  dash: { vx: number; vy: number; until: number } | null = null;
  iframesUntil = 0;
  rageUntil = 0;
  lastHurt = 0;
  cds: Partial<Record<SkillKey, number>> = {};

  move: Vec = { x: 0, y: 0 };
  aim: Vec = { x: SPAWN.x + 1, y: SPAWN.y };
  block = false;
  holdPrimary = false;

  zone = WORLD;
  remotes = new Map<number, Remote>();
  mobs: Enemy[] = [];
  tele: Telegraph[] = [];
  proj: Projectile[] = [];
  fx: Fx[] = [];
  raid: Raid | null = null;
  queue = new Map<number, QueueEntry>();
  queuedSince: number | null = null;
  market = new Map<number, { name: string; listings: Listing[] }>();
  pendingBuy: string | null = null;
  log: { text: string; at: number }[] = [];
  toasts: Toast[] = [];
  bags = new Map<string, Bag>();
  disconnectedSince = performance.now() / 1000;
  private grabbing = new Map<string, number>();
  private scheduled: { at: number; run: () => void }[] = [];
  shout: { text: string; until: number } | null = null;
  connected = false;

  private nextPresence = 0;
  private nextQueuePing = 0;
  private nextMatch = 0;
  private nextBossSync = 0;
  private saveTimer: number | undefined;

  constructor(uid: number, name: string, character: Character, relay: Relay) {
    this.uid = uid;
    this.name = name;
    this.c = character;
    this.relay = relay;
    this.hp = maxHp(character);
    (Object.keys(MOB_TYPES) as MobKind[]).forEach((kind) => {
      for (let i = 0; i < MOB_TYPES[kind].count; i++) {
        const spot = mobSpot(kind);
        const lvl = rollMobLevel(kind);
        this.mobs.push(
          makeEnemy(kind, spot.x, spot.y, mobStats(kind, lvl).hp, lvl),
        );
      }
    });
    relay.onMessage = (message) => this.receive(message);
    relay.onStatus = (connected) => {
      this.connected = connected;
      if (connected) this.announce();
      else this.disconnectedSince = performance.now() / 1000;
    };
    relay.join(WORLD);
  }

  private announce() {
    this.relay.send(WORLD, { t: 'ah_hello' });
    this.sendListings();
  }

  destroy() {
    window.clearTimeout(this.saveTimer);
    saveCharacter(this.uid, this.c);
    this.relay.close();
  }

  // Persistence and log ----------------------------------------------------

  save() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(
      () => saveCharacter(this.uid, this.c),
      500,
    );
  }

  say(text: string, now = performance.now() / 1000) {
    this.log = [...this.log.slice(-5), { text, at: now }];
  }

  gain(item: Item, now: number) {
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say(`Ryggsekken er full, ${item.name} ble liggende.`, now);
      return;
    }
    this.c.inventory.push(item);
    this.toasts = [
      ...this.toasts.slice(-2),
      {
        text: `Du fikk: ${item.name} · ${RARITY_NAMES[item.rarity]}`,
        rarity: item.rarity,
        until: now + 4,
      },
    ];
    this.say(`Du fikk ${item.name}!`, now);
  }

  private toastGold(gold: number, now: number) {
    this.toasts = [
      ...this.toasts.slice(-2),
      { text: `+${gold} gull`, rarity: null, until: now + 3 },
    ];
  }

  get maxHp() {
    return maxHp(this.c);
  }

  get inRaid() {
    return this.raid !== null;
  }

  ready(skill: SkillKey, now: number) {
    return now >= (this.cds[skill] ?? 0);
  }

  // Character actions --------------------------------------------------------

  equip(itemId: string) {
    if (equip(this.c, itemId)) {
      this.hp = Math.min(this.hp, this.maxHp);
      this.save();
    }
  }

  unequip(slot: Exclude<Slot, 'weapon'>) {
    if (unequip(this.c, slot)) {
      this.hp = Math.min(this.hp, this.maxHp);
      this.save();
    } else {
      this.say('Ryggsekken er full.');
    }
  }

  customize(color: string, accessory: Accessory) {
    this.c.color = color;
    this.c.accessory = accessory;
    this.save();
  }

  // Auction house -------------------------------------------------------------

  private sendListings() {
    this.relay.send(WORLD, { t: 'ah_have', listings: this.c.listings });
  }

  listItem(itemId: string, price: number) {
    const item = this.c.inventory.find((i) => i.id === itemId);
    if (!item || !Number.isInteger(price) || price < 1 || price > 99999) return;
    if (this.c.listings.length >= MAX_LISTINGS) {
      this.say(`Du kan ha maks ${MAX_LISTINGS} ting ute samtidig.`);
      return;
    }
    this.c.inventory = this.c.inventory.filter((i) => i.id !== itemId);
    this.c.listings.push({ id: newId(), item, price });
    this.save();
    this.sendListings();
  }

  cancelListing(listingId: string) {
    const listing = this.c.listings.find((l) => l.id === listingId);
    if (!listing) return;
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.');
      return;
    }
    this.c.listings = this.c.listings.filter((l) => l.id !== listingId);
    this.c.inventory.push(listing.item);
    this.save();
    this.sendListings();
  }

  buy(sellerId: number, listingId: string) {
    const listing = this.market
      .get(sellerId)
      ?.listings.find((l) => l.id === listingId);
    if (!listing || this.pendingBuy) return;
    if (this.c.gold < listing.price) {
      this.say('Du har ikke nok gull.');
      return;
    }
    if (this.c.inventory.length >= INVENTORY_SIZE) {
      this.say('Ryggsekken er full.');
      return;
    }
    this.pendingBuy = listingId;
    window.setTimeout(() => {
      if (this.pendingBuy === listingId) this.pendingBuy = null;
    }, 4000);
    this.relay.send(WORLD, { t: 'ah_buy', to: sellerId, id: listingId });
  }

  private onBuyRequest(from: number, fromName: string, listingId: string) {
    const listing = this.c.listings.find((l) => l.id === listingId);
    if (!listing) return;
    this.c.listings = this.c.listings.filter((l) => l.id !== listingId);
    this.c.gold += listing.price;
    this.save();
    this.say(
      `${fromName} kjøpte ${listing.item.name} for ${listing.price} gull!`,
    );
    this.relay.send(WORLD, { t: 'ah_sold', buyer: from, listing });
    this.sendListings();
  }

  private onSold(from: number, listing: Listing) {
    const seller = this.market.get(from);
    if (seller)
      seller.listings = seller.listings.filter((l) => l.id !== listing.id);
    if (this.pendingBuy !== listing.id) return;
    this.pendingBuy = null;
    this.c.gold = Math.max(0, this.c.gold - listing.price);
    this.gain(listing.item, performance.now() / 1000);
    this.save();
  }

  // Matchmaking -------------------------------------------------------------

  toggleQueue(now: number) {
    if (this.raid) return;
    if (this.queuedSince !== null) {
      this.queuedSince = null;
      this.queue.delete(this.uid);
      this.relay.send(WORLD, { t: 'uq' });
      return;
    }
    this.queuedSince = now;
    this.queue.set(this.uid, {
      name: this.name,
      cls: this.c.cls,
      seen: now,
      since: now,
    });
    this.nextQueuePing = 0;
  }

  private matchmake(now: number) {
    for (const [uid, entry] of this.queue) {
      if (uid !== this.uid && now - entry.seen > 8) this.queue.delete(uid);
    }
    const waiting = [...this.queue.entries()].sort(
      (a, b) => a[1].since - b[1].since,
    );
    if (waiting.length < 4 || Math.min(...this.queue.keys()) !== this.uid)
      return;
    const members = waiting.slice(0, 4).map(([uid]) => uid);
    const raidId = `raid-${newId()}`;
    this.relay.send(WORLD, { t: 'match', raid: raidId, members });
    this.onMatch(raidId, members, now);
  }

  startSolo(now: number) {
    if (this.raid) return;
    if (this.queuedSince !== null) this.toggleQueue(now);
    this.onMatch(`raid-${newId()}`, [this.uid], now);
  }

  private onMatch(raidId: string, members: number[], now: number) {
    members.forEach((uid) => this.queue.delete(uid));
    if (!members.includes(this.uid) || this.raid) return;
    this.queuedSince = null;
    this.relay.send(WORLD, { t: 'away' });
    this.relay.join(raidId);
    this.zone = raidId;
    const slot = [...members].sort((a, b) => a - b).indexOf(this.uid);
    this.x = ARENA.x - 120 + slot * 80;
    this.y = ARENA.y + 330;
    this.hp = this.maxHp;
    this.dead = false;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    this.raid = {
      id: raidId,
      members,
      host: Math.min(...members),
      state: 'countdown',
      countdownUntil: now + 8,
      started: 0,
      endAt: 0,
      boss: makeBoss(),
      adds: [],
      rewarded: false,
      arenaR: ARENA.r,
      shrinksDone: [],
    };
    this.say('Gruppen er klar! Ond Abakua venter…', now);
  }

  leaveRaid() {
    if (!this.raid) return;
    this.scheduled = [];
    this.relay.leave(this.raid.id);
    this.raid = null;
    this.zone = WORLD;
    this.x = SPAWN.x;
    this.y = SPAWN.y;
    this.hp = this.maxHp;
    this.dead = false;
    this.dash = null;
    this.tele = [];
    this.proj = [];
    [...this.remotes.values()]
      .filter((r) => r.zone !== WORLD)
      .forEach((r) => this.remotes.delete(r.id));
    this.announce();
  }

  // Networking ----------------------------------------------------------------

  private receive({ room, from, name, data }: RelayMessage) {
    const now = performance.now() / 1000;
    switch (data.t) {
      case 'p': {
        const view = data.v as PlayerView;
        const existing = this.remotes.get(from);
        const zone = room === WORLD ? WORLD : room;
        this.remotes.set(from, {
          ...view,
          id: from,
          name,
          x: existing?.zone === zone ? existing.x : num(view.x),
          y: existing?.zone === zone ? existing.y : num(view.y),
          tx: num(view.x),
          ty: num(view.y),
          seen: now,
          zone,
        });
        break;
      }
      case 'away':
      case 'bye':
        if (room === WORLD) {
          this.queue.delete(from);
          if (data.t === 'bye') {
            this.market.delete(from);
            [...this.bags.values()]
              .filter((bag) => bag.owner === from)
              .forEach((bag) => this.bags.delete(bag.id));
          }
        }
        if (this.remotes.get(from)?.zone === room) this.remotes.delete(from);
        break;
      case 'ah_hello':
        this.sendListings();
        this.bags.forEach((bag) => {
          if (bag.owner === this.uid) {
            this.relay.send(WORLD, { t: 'bag', bag, ttl: bag.expires - now });
          }
        });
        break;
      case 'pvp':
        if (data.to === this.uid && !this.raid && inWild(this.x)) {
          const attacker = this.remotes.get(from);
          this.hurtMe(
            num(data.v),
            attacker?.x ?? this.x,
            attacker?.y ?? this.y,
            now,
            false,
            { id: from, name },
          );
        }
        break;
      case 'killed':
        if (data.to === this.uid) this.say(`Du slo ut ${name}!`, now);
        break;
      case 'bag': {
        const bag = data.bag as Bag;
        this.bags.set(bag.id, {
          ...bag,
          owner: from,
          expires: now + num(data.ttl),
        });
        break;
      }
      case 'bag_gone':
        this.bags.delete(String(data.id));
        break;
      case 'grab': {
        const bag = this.bags.get(String(data.id));
        if (data.to === this.uid && bag && bag.owner === this.uid) {
          this.bags.delete(bag.id);
          this.relay.send(WORLD, { t: 'bag_taken', id: bag.id, by: from });
        }
        break;
      }
      case 'bag_taken': {
        const bag = this.bags.get(String(data.id));
        this.bags.delete(String(data.id));
        if (bag && data.by === this.uid) this.claimBag(bag, now);
        break;
      }
      case 'ah_have':
        this.market.set(from, {
          name,
          listings: Array.isArray(data.listings)
            ? (data.listings as Listing[])
            : [],
        });
        break;
      case 'ah_buy':
        if (data.to === this.uid)
          this.onBuyRequest(from, name, String(data.id));
        break;
      case 'ah_sold':
        if (data.buyer === this.uid) this.onSold(from, data.listing as Listing);
        else {
          const seller = this.market.get(from);
          const sold = data.listing as Listing;
          if (seller)
            seller.listings = seller.listings.filter((l) => l.id !== sold.id);
        }
        break;
      case 'q':
        this.queue.set(from, {
          name,
          cls: data.cls as Cls,
          seen: now,
          since: this.queue.get(from)?.since ?? now,
        });
        break;
      case 'uq':
        this.queue.delete(from);
        break;
      case 'match':
        if (Array.isArray(data.members)) {
          this.onMatch(String(data.raid), data.members as number[], now);
        }
        break;
      default:
        if (this.raid && room === this.raid.id)
          this.receiveRaid(from, data, now);
    }
  }

  private receiveRaid(from: number, data: RelayMessage['data'], now: number) {
    const raid = this.raid!;
    const isHost = raid.host === this.uid;
    switch (data.t) {
      case 'b':
        if (from === raid.host && !isHost) this.applyBossSync(raid, data, now);
        break;
      case 'tele':
        this.tele.push({
          ...(data.tele as Telegraph),
          start: now + num(data.delay),
          end: now + num(data.delay) + num(data.windup),
        });
        break;
      case 'hit':
        if (isHost)
          this.applyRaidHit(
            String(data.id),
            num(data.v),
            num(data.threat),
            from,
            now,
          );
        break;
      case 'taunt':
        if (isHost) {
          [raid.boss, ...raid.adds].forEach((e) => {
            e.taunt = { uid: from, until: now + 6 };
            e.threat.set(from, Math.max(0, ...e.threat.values()) + 100);
          });
        }
        break;
      case 'heal':
        if (data.to === this.uid && !this.dead) {
          this.hp = Math.min(this.maxHp, this.hp + num(data.v));
          this.fx.push({
            kind: 'heal',
            x: this.x,
            y: this.y - 30,
            at: now,
            v: num(data.v),
          });
        }
        break;
      case 'revive':
        if (data.to === this.uid && this.dead) {
          this.dead = false;
          this.hp = this.maxHp * 0.5;
          this.say('Du ble gjenopplivet!', now);
        }
        break;
      case 'pull':
        this.pulled(num(data.x), num(data.y), now);
        break;
      case 'blast':
        this.hurtMe(num(data.dmg), raid.boss.x, raid.boss.y, now, true);
        break;
      case 'shout':
        this.shout = { text: String(data.text), until: now + 3.5 };
        break;
      case 'end':
        this.endRaid(data.result === 'won' ? 'won' : 'wiped', now);
        break;
    }
  }

  private applyBossSync(raid: Raid, data: RelayMessage['data'], now: number) {
    const b = raid.boss;
    b.tx = num(data.x, b.x);
    b.ty = num(data.y, b.y);
    b.ang = num(data.ang, b.ang);
    b.hp = num(data.hp, b.hp);
    b.invuln = Boolean(data.invuln);
    b.enraged = Boolean(data.enraged);
    b.staggeredUntil = now + num(data.stag);
    b.mechanicsDone = Array.isArray(data.done)
      ? (data.done as number[])
      : b.mechanicsDone;
    b.mechanic = Array.isArray(data.pads)
      ? { pads: data.pads as Vec[], until: now + num(data.padsIn) }
      : null;
    if (raid.state === 'countdown' && data.state === 'fight') {
      raid.state = 'fight';
      raid.started = now - num(data.time);
    }
    raid.countdownUntil = now + num(data.cd);
    raid.arenaR = num(data.ar, raid.arenaR);
    raid.shrinksDone = Array.isArray(data.sd)
      ? (data.sd as number[])
      : raid.shrinksDone;
    const adds = Array.isArray(data.adds) ? (data.adds as Enemy[]) : [];
    raid.adds = adds.map((a) => {
      const old = raid.adds.find((o) => o.id === a.id);
      return {
        ...makeEnemy('soldat', old?.x ?? a.x, old?.y ?? a.y, a.maxHp),
        id: a.id,
        hp: a.hp,
        tx: a.x,
        ty: a.y,
        ang: a.ang,
      };
    });
  }

  private bossSync(raid: Raid, now: number) {
    const b = raid.boss;
    this.relay.send(raid.id, {
      t: 'b',
      x: Math.round(b.x),
      y: Math.round(b.y),
      ang: Math.round(b.ang * 100) / 100,
      hp: Math.round(b.hp),
      state: raid.state,
      cd: Math.max(0, raid.countdownUntil - now),
      time: raid.state === 'fight' ? now - raid.started : 0,
      invuln: b.invuln,
      enraged: b.enraged,
      stag: Math.max(0, b.staggeredUntil - now),
      done: b.mechanicsDone,
      pads: b.mechanic?.pads ?? null,
      padsIn: b.mechanic ? b.mechanic.until - now : 0,
      ar: raid.arenaR,
      sd: raid.shrinksDone,
      adds: raid.adds
        .filter((a) => !a.dead)
        .map((a) => ({
          id: a.id,
          x: Math.round(a.x),
          y: Math.round(a.y),
          ang: a.ang,
          hp: Math.round(a.hp),
          maxHp: a.maxHp,
        })),
    });
  }

  private presence(now: number) {
    const view: Omit<PlayerView, 'id' | 'name'> = {
      cls: this.c.cls,
      color: this.c.color,
      acc: this.c.accessory,
      lvl: this.c.level,
      x: Math.round(this.x),
      y: Math.round(this.y),
      ang: Math.round(this.ang * 100) / 100,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      dead: this.dead,
      dodge: now < this.iframesUntil,
      block: this.block,
      rage: now < this.rageUntil,
      gear: Object.fromEntries(
        Object.entries(this.c.equipment).map(([slot, item]) => [
          slot,
          item?.rarity ?? null,
        ]),
      ) as Record<Slot, Rarity | null>,
    };
    this.relay.send(this.zone, { t: 'p', v: view });
  }

  // Combat --------------------------------------------------------------------

  get enemies(): Enemy[] {
    if (!this.raid) return this.mobs.filter((m) => !m.dead);
    const b = this.raid.boss;
    return [...(b.dead ? [] : [b]), ...this.raid.adds.filter((a) => !a.dead)];
  }

  get raidPlayers(): Member[] {
    const others = [...this.remotes.values()].filter(
      (r) => r.zone === this.zone,
    );
    return [
      {
        id: this.uid,
        x: this.x,
        y: this.y,
        dead: this.dead,
        hp: this.hp,
        maxHp: this.maxHp,
      },
      ...others,
    ];
  }

  private hurtMe(
    dmg: number,
    sx: number,
    sy: number,
    now: number,
    unavoidable = false,
    killer?: { id: number; name: string },
  ) {
    if (this.dead) return;
    if (!unavoidable && now < this.iframesUntil) {
      this.fx.push({ kind: 'miss', x: this.x, y: this.y - 30, at: now });
      return;
    }
    let taken = dmg;
    if (this.block && inCone(sx, sy, this.x, this.y, this.ang, 99999, rad(130)))
      taken *= 0.15;
    taken *= 100 / (100 + defense(this.c) * 3);
    this.hp -= taken;
    this.lastHurt = now;
    this.fx.push({
      kind: 'hurt',
      x: this.x,
      y: this.y - 30,
      at: now,
      v: Math.round(taken),
    });
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.dash = null;
      this.respawnAt = now + RESPAWN_DELAY;
      const charm = this.c.equipment.charm;
      if (charm && Math.random() < CHARM_BREAK) {
        this.c.equipment.charm = null;
        this.toasts = [
          ...this.toasts.slice(-2),
          {
            text: `Sjarmen ${charm.name} knuste!`,
            rarity: null,
            until: now + 5,
          },
        ];
        this.say(`Sjarmen ${charm.name} knuste da du falt.`, now);
        this.save();
      }
      if (killer) this.pvpDeath(killer, now);
      else if (this.raid)
        this.say('Du ble slått ut! En helbreder kan reise deg.', now);
      else this.say('Du ble slått ut! Du våkner i Julebyen.', now);
    }
  }

  private pvpDeath(killer: { id: number; name: string }, now: number) {
    const gold = Math.floor(this.c.gold * PVP_GOLD_LOSS);
    const index = Math.floor(Math.random() * this.c.inventory.length);
    const item = this.c.inventory[index] ?? null;
    this.c.gold -= gold;
    if (item) this.c.inventory.splice(index, 1);
    this.save();
    this.relay.send(WORLD, { t: 'killed', to: killer.id });
    const lost = [gold && `${gold} gull`, item?.name]
      .filter(Boolean)
      .join(' og ');
    this.say(
      lost
        ? `${killer.name} slo deg ut! Du mistet ${lost} i en sekk der du falt.`
        : `${killer.name} slo deg ut!`,
      now,
    );
    if (!gold && !item) return;
    const bag: Bag = {
      id: newId(),
      owner: this.uid,
      x: this.x,
      y: this.y,
      gold,
      item,
      expires: now + BAG_TTL,
    };
    this.bags.set(bag.id, bag);
    this.relay.send(WORLD, { t: 'bag', bag, ttl: BAG_TTL });
  }

  private claimBag(bag: Bag, now: number) {
    if (bag.gold) {
      this.c.gold += bag.gold;
      this.toastGold(bag.gold, now);
    }
    if (bag.item) this.gain(bag.item, now);
    this.save();
  }

  private stepBags(now: number) {
    for (const bag of [...this.bags.values()]) {
      if (bag.owner === this.uid && now > bag.expires) {
        this.bags.delete(bag.id);
        this.relay.send(WORLD, { t: 'bag_gone', id: bag.id });
        continue;
      }
      if (this.dead || this.raid || dist(bag.x, bag.y, this.x, this.y) > 30)
        continue;
      if (bag.owner === this.uid) {
        this.bags.delete(bag.id);
        this.relay.send(WORLD, { t: 'bag_gone', id: bag.id });
        this.claimBag(bag, now);
      } else if (now > (this.grabbing.get(bag.id) ?? 0)) {
        this.grabbing.set(bag.id, now + 1);
        this.relay.send(WORLD, { t: 'grab', id: bag.id, to: bag.owner });
      }
    }
  }

  get pvpTargets(): Remote[] {
    if (this.raid || !inWild(this.x)) return [];
    return [...this.remotes.values()].filter(
      (r) => r.zone === WORLD && !r.dead && inWild(r.x),
    );
  }

  private strikePlayer(target: Remote, mult: number, now: number) {
    let dmg = mult * attack(this.c) * rand(0.9, 1.1) * PVP_SCALE;
    if (now < this.rageUntil) dmg *= 1.5;
    const crit = Math.random() * 100 < critChance(this.c);
    if (crit) dmg *= 1.6;
    this.fx.push({
      kind: crit ? 'crit' : 'dmg',
      x: target.x,
      y: target.y - 40,
      at: now,
      v: Math.round(dmg),
    });
    this.relay.send(WORLD, { t: 'pvp', to: target.id, v: dmg });
  }

  private strike(enemy: Enemy, mult: number, now: number) {
    if (
      enemy.dead ||
      (this.raid && enemy === this.raid.boss && this.raid.boss.invuln)
    )
      return;
    let dmg = mult * attack(this.c) * rand(0.9, 1.1);
    if (now < this.rageUntil) dmg *= 1.5;
    const crit = Math.random() * 100 < critChance(this.c);
    if (crit) dmg *= 1.6;
    if (
      this.raid &&
      enemy === this.raid.boss &&
      now < this.raid.boss.staggeredUntil
    ) {
      dmg *= 1.5;
    }
    const threat = dmg * (this.c.cls === 'tank' ? 3 : 1);
    this.fx.push({
      kind: crit ? 'crit' : 'dmg',
      x: enemy.x,
      y: enemy.y - 40,
      at: now,
      v: Math.round(dmg),
    });
    if (!this.raid) {
      enemy.hp -= dmg;
      enemy.threat.set(this.uid, (enemy.threat.get(this.uid) ?? 0) + threat);
      if (enemy.hp <= 0) this.killMob(enemy, now);
    } else if (this.raid.host === this.uid) {
      this.applyRaidHit(enemy.id, dmg, threat, this.uid, now);
    } else {
      this.relay.send(this.raid.id, { t: 'hit', id: enemy.id, v: dmg, threat });
    }
  }

  private killMob(enemy: Enemy, now: number) {
    const spec = mobStats(enemy.kind as MobKind, enemy.lvl);
    enemy.dead = true;
    enemy.hp = 0;
    enemy.respawnAt = now + 15;
    enemy.threat.clear();
    const gold = Math.round(rand(spec.gold[0], spec.gold[1]));
    this.c.gold += gold;
    if (grantXp(this.c, spec.xp)) {
      this.hp = this.maxHp;
      this.say(`Nivå ${this.c.level}!`, now);
    }
    this.fx.push({
      kind: 'gold',
      x: enemy.x,
      y: enemy.y - 20,
      at: now,
      v: gold,
    });
    if (Math.random() < CHARM_DROP_MOB) this.gain(makeCharm(enemy.lvl), now);
    if (Math.random() < 0.35) {
      const item = rollMobLoot(enemy.lvl);
      this.gain(item, now);
      this.fx.push({
        kind: 'loot',
        x: enemy.x,
        y: enemy.y,
        at: now,
        color: item.rarity,
      });
    }
    this.save();
  }

  private applyRaidHit(
    id: string,
    dmg: number,
    threat: number,
    from: number,
    now: number,
  ) {
    const raid = this.raid;
    if (!raid || raid.state !== 'fight') return;
    const enemy = [raid.boss, ...raid.adds].find((e) => e.id === id && !e.dead);
    if (!enemy || (enemy === raid.boss && raid.boss.invuln)) return;
    enemy.hp -= dmg;
    enemy.threat.set(from, (enemy.threat.get(from) ?? 0) + threat);
    if (enemy.hp > 0) return;
    enemy.hp = 0;
    enemy.dead = true;
    if (enemy === raid.boss) {
      this.relay.send(raid.id, { t: 'end', result: 'won' });
      this.endRaid('won', now);
    }
  }

  private endRaid(result: 'won' | 'wiped', now: number) {
    const raid = this.raid;
    if (!raid || raid.state === 'won' || raid.state === 'wiped') return;
    raid.state = result;
    raid.endAt = now + 12;
    this.tele = [];
    this.scheduled = [];
    if (result === 'wiped') {
      this.shout = {
        text: 'Gruppen ble utslettet av Ond Abakua…',
        until: now + 5,
      };
      return;
    }
    raid.boss.dead = true;
    this.shout = { text: 'Ond Abakua er beseiret! God jul!', until: now + 6 };
    if (raid.rewarded) return;
    raid.rewarded = true;
    rollBossLoot().forEach((item) => this.gain(item, now));
    if (Math.random() < CHARM_DROP_BOSS) this.gain(makeCharm(20), now);
    this.c.gold += 250;
    this.toastGold(250, now);
    if (grantXp(this.c, 300)) this.say(`Nivå ${this.c.level}!`, now);
    this.save();
  }

  useSkill(skill: SkillKey, now: number) {
    if (this.dead || (this.raid && this.raid.state !== 'fight')) return;
    if (skill === 'dodge') {
      if (!this.ready('dodge', now)) return;
      const moving = this.move.x || this.move.y;
      const ang = moving ? Math.atan2(this.move.y, this.move.x) : this.ang;
      this.cds.dodge = now + DODGE_CD;
      this.iframesUntil = now + 0.35;
      this.dash = {
        vx: Math.cos(ang) * 720,
        vy: Math.sin(ang) * 720,
        until: now + 0.25,
      };
      return;
    }
    if (!this.ready(skill, now)) return;
    const ang = Math.atan2(this.aim.y - this.y, this.aim.x - this.x);
    this.ang = ang;
    const used = this.cast(skill, ang, now);
    if (used !== false) {
      this.cds[skill] =
        now + SKILLS[this.c.cls][skill][1] / (1 + haste(this.c) / 100);
    }
  }

  private coneHit(
    ang: number,
    range: number,
    arc: number,
    mult: number,
    now: number,
  ) {
    this.fx.push({
      kind: 'swing',
      x: this.x,
      y: this.y,
      at: now,
      a: ang,
      r: range,
      arc,
    });
    this.enemies
      .filter((e) => inCone(e.x, e.y, this.x, this.y, ang, range + 20, arc))
      .forEach((e) => this.strike(e, mult, now));
    this.pvpTargets
      .filter((r) => inCone(r.x, r.y, this.x, this.y, ang, range + 20, arc))
      .forEach((r) => this.strikePlayer(r, mult, now));
  }

  private dashHit(
    ang: number,
    length: number,
    mult: number,
    now: number,
    stun = 0,
  ) {
    const ex = this.x + Math.cos(ang) * length;
    const ey = this.y + Math.sin(ang) * length;
    this.enemies
      .filter((e) => segmentDist(e.x, e.y, this.x, this.y, ex, ey) < 50)
      .forEach((e) => {
        this.strike(e, mult, now);
        if (stun && e.kind !== 'boss') e.stunnedUntil = now + stun;
      });
    this.pvpTargets
      .filter((r) => segmentDist(r.x, r.y, this.x, this.y, ex, ey) < 50)
      .forEach((r) => this.strikePlayer(r, mult, now));
    this.dash = {
      vx: (Math.cos(ang) * length) / 0.2,
      vy: (Math.sin(ang) * length) / 0.2,
      until: now + 0.2,
    };
    this.iframesUntil = Math.max(this.iframesUntil, now + 0.2);
  }

  private healAlly(id: number, amount: number, now: number) {
    if (id === this.uid) {
      if (this.dead) return;
      this.hp = Math.min(this.maxHp, this.hp + amount);
      this.fx.push({
        kind: 'heal',
        x: this.x,
        y: this.y - 30,
        at: now,
        v: Math.round(amount),
      });
    } else if (this.raid) {
      this.relay.send(this.raid.id, { t: 'heal', to: id, v: amount });
      const ally = this.remotes.get(id);
      if (ally) {
        this.fx.push({
          kind: 'heal',
          x: ally.x,
          y: ally.y - 30,
          at: now,
          v: Math.round(amount),
        });
      }
    }
  }

  private cast(
    skill: Exclude<SkillKey, 'dodge'>,
    ang: number,
    now: number,
  ): boolean | void {
    const atk = attack(this.c);
    const key = `${this.c.cls}:${skill}`;
    switch (key) {
      case 'damage:primary':
        return this.coneHit(ang, 75, rad(100), 1.0, now);
      case 'damage:secondary':
        return this.coneHit(ang, 95, Math.PI * 2, 1.6, now);
      case 'damage:q':
        return this.dashHit(ang, 220, 1.5, now);
      case 'damage:e':
        this.rageUntil = now + 6;
        this.fx.push({ kind: 'buff', x: this.x, y: this.y, at: now });
        return;
      case 'tank:primary':
        return this.coneHit(ang, 70, rad(90), 0.9, now);
      case 'tank:secondary':
        return false;
      case 'tank:q':
        this.fx.push({ kind: 'taunt', x: this.x, y: this.y, at: now });
        if (this.raid) this.relay.send(this.raid.id, { t: 'taunt' });
        this.enemies
          .filter((e) => dist(e.x, e.y, this.x, this.y) < 450)
          .forEach((e) => {
            e.taunt = { uid: this.uid, until: now + 6 };
            e.threat.set(this.uid, Math.max(0, ...e.threat.values()) + 100);
          });
        return;
      case 'tank:e':
        return this.dashHit(ang, 150, 1.0, now, 1.5);
      case 'healer:primary':
        this.proj.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(ang) * 520,
          vy: Math.sin(ang) * 520,
          until: now + 0.95,
          mult: 1.0,
        });
        return;
      case 'healer:secondary': {
        const reach = Math.min(
          dist(this.aim.x, this.aim.y, this.x, this.y),
          320,
        );
        const tx = this.x + Math.cos(ang) * reach;
        const ty = this.y + Math.sin(ang) * reach;
        this.fx.push({ kind: 'healzone', x: tx, y: ty, at: now, r: 75 });
        this.raidPlayers
          .filter((p) => !p.dead && dist(p.x, p.y, tx, ty) < 75)
          .forEach((p) => this.healAlly(p.id, 2.2 * atk + 0.1 * p.maxHp, now));
        return;
      }
      case 'healer:q':
        this.fx.push({
          kind: 'healzone',
          x: this.x,
          y: this.y,
          at: now,
          r: 160,
        });
        this.raidPlayers
          .filter((p) => !p.dead && dist(p.x, p.y, this.x, this.y) < 160)
          .forEach((p) => this.healAlly(p.id, 1.4 * atk + 0.06 * p.maxHp, now));
        return;
      case 'healer:e': {
        const fallen = this.raidPlayers.find(
          (p) =>
            p.id !== this.uid && p.dead && dist(p.x, p.y, this.x, this.y) < 140,
        );
        if (!fallen || !this.raid) {
          this.say('Ingen i nærheten å gjenopplive.', now);
          return false;
        }
        this.relay.send(this.raid.id, { t: 'revive', to: fallen.id });
        this.fx.push({
          kind: 'healzone',
          x: fallen.x,
          y: fallen.y,
          at: now,
          r: 50,
        });
        return;
      }
    }
  }

  // Simulation -----------------------------------------------------------------

  update(dt: number, now: number) {
    if (this.holdPrimary) this.useSkill('primary', now);
    this.stepSelf(dt, now);
    this.stepProjectiles(dt, now);
    this.resolveTelegraphs(now);
    this.stepRemotes(dt, now);
    if (this.raid) this.stepRaid(dt, now);
    else this.stepMobs(this.mobs, dt, now, false);
    if (!this.raid) this.stepBags(now);
    this.fx = this.fx.filter((f) => now - f.at < 1.2);
    this.toasts = this.toasts.filter((t) => now < t.until);
    if (this.shout && now > this.shout.until) this.shout = null;
    if (now >= this.nextPresence) {
      this.nextPresence = now + PRESENCE_EVERY;
      this.presence(now);
    }
    if (this.queuedSince !== null && now >= this.nextQueuePing) {
      this.nextQueuePing = now + 3;
      this.queue.set(this.uid, {
        name: this.name,
        cls: this.c.cls,
        seen: now,
        since: this.queuedSince,
      });
      this.relay.send(WORLD, { t: 'q', cls: this.c.cls });
    }
    if (this.queuedSince !== null && now >= this.nextMatch) {
      this.nextMatch = now + 1;
      this.matchmake(now);
    }
  }

  private stepSelf(dt: number, now: number) {
    if (this.dead) {
      if (!this.raid && now >= this.respawnAt) {
        this.dead = false;
        this.hp = this.maxHp;
        this.x = SPAWN.x;
        this.y = SPAWN.y;
      }
      return;
    }
    let vx: number;
    let vy: number;
    if (this.dash && now < this.dash.until) {
      vx = this.dash.vx;
      vy = this.dash.vy;
    } else {
      this.dash = null;
      const speed = this.block ? BLOCK_SPEED : SPEED;
      const len = Math.hypot(this.move.x, this.move.y);
      const scale = len > 1 ? 1 / len : 1;
      vx = this.move.x * scale * speed;
      vy = this.move.y * scale * speed;
      this.ang = Math.atan2(this.aim.y - this.y, this.aim.x - this.x);
    }
    this.x += vx * dt;
    this.y += vy * dt;
    if (this.raid) {
      this.clampToArena(this);
    } else {
      this.x = clamp(this.x, 20, OVERWORLD.w - 20);
      this.y = clamp(this.y, 20, OVERWORLD.h - 20);
      if (now - this.lastHurt > 5 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.03 * dt);
      }
    }
  }

  private stepProjectiles(dt: number, now: number) {
    this.proj = this.proj.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const hit = this.enemies.find((e) => dist(e.x, e.y, p.x, p.y) < 28);
      if (hit) {
        this.strike(hit, p.mult, now);
        return false;
      }
      const player = this.pvpTargets.find((r) => dist(r.x, r.y, p.x, p.y) < 24);
      if (player) {
        this.strikePlayer(player, p.mult, now);
        return false;
      }
      return now < p.until;
    });
  }

  private resolveTelegraphs(now: number) {
    this.tele = this.tele.filter((t) => {
      if (now < t.end) return true;
      const src = [
        ...this.mobs,
        ...(this.raid ? [this.raid.boss, ...this.raid.adds] : []),
      ].find((e) => e.id === t.src);
      if (src && !src.dead && insideTelegraph(t, this.x, this.y)) {
        this.hurtMe(t.dmg, src.x, src.y, now);
      }
      return false;
    });
  }

  private stepRemotes(dt: number, now: number) {
    const follow = Math.min(1, dt * 12);
    for (const [uid, r] of this.remotes) {
      if (now - r.seen > STALE_AFTER) {
        this.remotes.delete(uid);
        continue;
      }
      r.x += (r.tx - r.x) * follow;
      r.y += (r.ty - r.y) * follow;
    }
  }

  private addTelegraph(
    shape: Telegraph['shape'],
    now: number,
    windup: number,
    dmg: number,
    src: string,
    geo: {
      x: number;
      y: number;
      r: number;
      r2?: number;
      ang?: number;
      arc?: number;
      w?: number;
    },
    delay = 0,
  ) {
    const tele: Telegraph = {
      id: newId(),
      shape,
      start: now + delay,
      end: now + delay + windup,
      dmg: src === 'boss' ? dmg * BOSS.dmgScale : dmg,
      src,
      r2: 0,
      ang: 0,
      arc: 0,
      w: 0,
      ...geo,
    };
    this.tele.push(tele);
    if (this.raid && this.raid.host === this.uid) {
      this.relay.send(this.raid.id, { t: 'tele', tele, windup, delay });
    }
  }

  private pulled(x: number, y: number, now: number) {
    if (this.dead) return;
    const length = Math.min(Math.max(0, dist(x, y, this.x, this.y) - 90), 260);
    if (length < 5) return;
    const ang = Math.atan2(y - this.y, x - this.x);
    this.dash = {
      vx: (Math.cos(ang) * length) / 0.35,
      vy: (Math.sin(ang) * length) / 0.35,
      until: now + 0.35,
    };
  }

  private schedule(at: number, run: () => void) {
    this.scheduled.push({ at, run });
  }

  private clampToArena(e: { x: number; y: number }, margin = 0) {
    const r = (this.raid?.arenaR ?? ARENA.r) - margin;
    const d = dist(e.x, e.y, ARENA.x, ARENA.y);
    if (d > r) {
      e.x = ARENA.x + ((e.x - ARENA.x) * r) / d;
      e.y = ARENA.y + ((e.y - ARENA.y) * r) / d;
    }
  }

  private pickTarget(e: Enemy, now: number, aggro: number, players: Member[]) {
    const alive = players.filter((p) => !p.dead);
    if (e.taunt && now < e.taunt.until) {
      const taunter = alive.find((p) => p.id === e.taunt!.uid);
      if (taunter) return taunter;
    }
    const known = alive.filter((p) => e.threat.has(p.id));
    if (known.length) {
      return known.reduce((a, b) =>
        e.threat.get(a.id)! >= e.threat.get(b.id)! ? a : b,
      );
    }
    const near = alive.filter(
      (p) =>
        dist(p.x, p.y, e.x, e.y) < aggro &&
        (this.raid !== null || p.x > OVERWORLD.townX),
    );
    return near.sort(
      (a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y),
    )[0];
  }

  private stepToward(
    e: Enemy,
    tx: number,
    ty: number,
    speed: number,
    dt: number,
  ) {
    const d = dist(e.x, e.y, tx, ty);
    if (d < 1) return;
    e.ang = Math.atan2(ty - e.y, tx - e.x);
    const step = Math.min(d, speed * dt);
    e.x += Math.cos(e.ang) * step;
    e.y += Math.sin(e.ang) * step;
  }

  private stepMobs(mobs: Enemy[], dt: number, now: number, inRaid: boolean) {
    const players = inRaid
      ? this.raidPlayers
      : [
          {
            id: this.uid,
            x: this.x,
            y: this.y,
            dead: this.dead,
            hp: this.hp,
            maxHp: this.maxHp,
          },
        ];
    for (const e of mobs) {
      const spec = MOB_TYPES[e.kind as MobKind];
      if (e.dead) {
        if (spec.zone && now >= e.respawnAt) {
          const spot = mobSpot(e.kind as MobKind);
          const lvl = rollMobLevel(e.kind as MobKind);
          const maxHp = mobStats(e.kind as MobKind, lvl).hp;
          Object.assign(e, {
            x: spot.x,
            y: spot.y,
            home: spot,
            lvl,
            maxHp,
            hp: maxHp,
            dead: false,
            taunt: null,
          });
          e.threat.clear();
        }
        continue;
      }
      if (now < e.stunnedUntil || now < e.busyUntil) continue;
      const target = this.pickTarget(e, now, 220, players);
      const strayed =
        spec.zone !== null && dist(e.x, e.y, e.home.x, e.home.y) > 700;
      if (!target || strayed || (spec.zone && target.x < OVERWORLD.townX)) {
        e.threat.clear();
        e.taunt = null;
        if (dist(e.x, e.y, e.home.x, e.home.y) > 10) {
          this.stepToward(e, e.home.x, e.home.y, spec.speed, dt);
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.2 * dt);
        } else if (Math.random() < 0.01) {
          e.home = {
            x: clamp(e.x + rand(-80, 80), 40, OVERWORLD.w - 40),
            y: clamp(e.y + rand(-80, 80), 40, OVERWORLD.h - 40),
          };
        }
        continue;
      }
      if (dist(e.x, e.y, target.x, target.y) > 55) {
        this.stepToward(e, target.x, target.y, spec.speed, dt);
      } else if (now >= e.nextAttack) {
        e.ang = Math.atan2(target.y - e.y, target.x - e.x);
        this.addTelegraph(
          'circle',
          now,
          0.8,
          mobStats(e.kind as MobKind, e.lvl).dmg,
          e.id,
          {
            x: e.x + Math.cos(e.ang) * 35,
            y: e.y + Math.sin(e.ang) * 35,
            r: 60,
          },
        );
        e.busyUntil = now + 0.8;
        e.nextAttack = now + 2.2;
      }
    }
  }

  // Raid ---------------------------------------------------------------------

  private presentMembers(raid: Raid, now: number) {
    return raid.members.filter((uid) => {
      if (uid === this.uid) return true;
      const r = this.remotes.get(uid);
      return r !== undefined && r.zone === raid.id && now - r.seen < 3;
    });
  }

  private stepRaid(dt: number, now: number) {
    const raid = this.raid!;
    const present = this.presentMembers(raid, now);
    const host = Math.min(...present);
    if (host !== raid.host) {
      raid.host = host;
      if (host === this.uid) {
        raid.boss.x = raid.boss.tx;
        raid.boss.y = raid.boss.ty;
        raid.boss.busyUntil = 0;
        raid.boss.nextAttack = now + 1;
      }
    }
    if (raid.state === 'won' || raid.state === 'wiped') {
      if (now >= raid.endAt) this.leaveRaid();
      return;
    }
    if (raid.host !== this.uid) {
      const follow = Math.min(1, dt * 10);
      [raid.boss, ...raid.adds].forEach((e) => {
        e.x += (e.tx - e.x) * follow;
        e.y += (e.ty - e.y) * follow;
      });
      return;
    }
    if (raid.state === 'countdown') {
      if (now >= raid.countdownUntil) {
        raid.state = 'fight';
        raid.started = now;
        raid.boss.nextAttack = now + 2;
      }
    } else {
      const everyone = this.raidPlayers.filter((p) => present.includes(p.id));
      if (everyone.every((p) => p.dead)) {
        this.relay.send(raid.id, { t: 'end', result: 'wiped' });
        this.endRaid('wiped', now);
        return;
      }
      const due = this.scheduled.filter((s) => now >= s.at);
      this.scheduled = this.scheduled.filter((s) => now < s.at);
      due.forEach((s) => s.run());
      this.stepBoss(raid, dt, now);
      this.stepMobs(raid.adds, dt, now, true);
      [raid.boss, ...raid.adds].forEach((e) => this.clampToArena(e, 30));
      raid.adds = raid.adds.filter((a) => !a.dead);
    }
    if (now >= this.nextBossSync) {
      this.nextBossSync = now + BOSS_SYNC_EVERY;
      this.bossSync(raid, now);
    }
  }

  private raidShout(text: string, now: number) {
    this.shout = { text, until: now + 3.5 };
    this.relay.send(this.raid!.id, { t: 'shout', text });
  }

  private raidBlast(dmg: number, now: number) {
    this.relay.send(this.raid!.id, { t: 'blast', dmg });
    this.hurtMe(dmg, this.raid!.boss.x, this.raid!.boss.y, now, true);
  }

  private stepBoss(raid: Raid, dt: number, now: number) {
    const b = raid.boss;
    if (b.dead) return;
    if (now - raid.started > BOSS.timeLimit) {
      this.raidShout('Ond Abakua mister tålmodigheten!', now);
      this.raidBlast(99999, now);
      return;
    }
    if (b.mechanic) {
      this.stepMechanic(raid, now);
      return;
    }
    const frac = b.hp / b.maxHp;
    const shrink = BOSS.shrinks.find(
      ([t]) => frac <= t && !raid.shrinksDone.includes(t),
    );
    if (shrink) {
      const [t, radius] = shrink;
      raid.shrinksDone.push(t);
      this.addTelegraph('ring', now, 3, 140, b.id, {
        x: ARENA.x,
        y: ARENA.y,
        r: raid.arenaR + 40,
        r2: radius,
      });
      this.raidShout('Isen sprekker! Arenaen krymper!', now);
      this.schedule(now + 3, () => {
        raid.arenaR = radius;
      });
    }
    const threshold = BOSS.mechanics.find(
      (t) => frac <= t && !b.mechanicsDone.includes(t),
    );
    if (threshold !== undefined) {
      b.mechanicsDone.push(threshold);
      b.x = ARENA.x;
      b.y = ARENA.y;
      b.invuln = true;
      this.tele = [];
      b.mechanic = {
        pads: [0, 0.5, 1, 1.5].map((k) => ({
          x: ARENA.x + Math.min(280, raid.arenaR - 70) * Math.cos(k * Math.PI),
          y: ARENA.y + Math.min(280, raid.arenaR - 70) * Math.sin(k * Math.PI),
        })),
        until: now + 7,
      };
      this.raidShout('Ond Abakua samler is! Stå i hver deres sirkel!', now);
      return;
    }
    if (!b.enraged && frac <= BOSS.enrageAt) {
      b.enraged = true;
      b.nextAdds = now;
      this.raidShout('Ond Abakua blir rasende!', now);
    }
    if (b.enraged && now >= b.nextAdds) {
      b.nextAdds = now + 20;
      [-1, 1].forEach((side) =>
        raid.adds.push(
          makeEnemy(
            'soldat',
            ARENA.x + side * 380,
            ARENA.y,
            mobStats('soldat', 20).hp,
          ),
        ),
      );
    }
    if (now < b.staggeredUntil || now < b.busyUntil) return;
    const target = this.pickTarget(b, now, 9999, this.raidPlayers);
    if (!target) return;
    if (dist(b.x, b.y, target.x, target.y) > 110) {
      this.stepToward(
        b,
        target.x,
        target.y,
        BOSS.speed * (b.enraged ? 1.25 : 1),
        dt,
      );
    }
    if (now >= b.nextAttack) {
      b.ang = Math.atan2(target.y - b.y, target.x - b.x);
      this.bossAttack(raid, b, now);
    }
  }

  private bossAttack(raid: Raid, b: Boss, now: number) {
    const patterns = [
      'combo',
      'spikes',
      'storm',
      'beams',
      'charge',
      'waves',
      'meteors',
      'pull',
    ].filter((p) => p !== b.lastPattern);
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    b.lastPattern = pattern;
    const pace = b.enraged ? 0.8 : 1;
    const alive = () => this.raidPlayers.filter((p) => !p.dead);
    let total: number;
    if (pattern === 'combo') {
      const front = { x: b.x, y: b.y, r: 190, ang: b.ang, arc: rad(160) };
      this.addTelegraph('cone', now, 0.9 * pace, 95, b.id, front);
      this.addTelegraph(
        'cone',
        now,
        0.6 * pace,
        80,
        b.id,
        { x: b.x, y: b.y, r: 160, ang: b.ang + Math.PI, arc: rad(130) },
        0.9 * pace,
      );
      this.addTelegraph(
        'cone',
        now,
        0.6 * pace,
        95,
        b.id,
        { ...front, arc: rad(200) },
        1.5 * pace,
      );
      total = 2.1 * pace;
    } else if (pattern === 'spikes') {
      const wave = (at: number) =>
        alive().forEach((p) =>
          this.addTelegraph('circle', at, 0.9 * pace, 85, b.id, {
            x: p.x,
            y: p.y,
            r: 70,
          }),
        );
      wave(now);
      this.schedule(now + 0.7 * pace, () => wave(now + 0.7 * pace));
      this.schedule(now + 1.4 * pace, () => wave(now + 1.4 * pace));
      total = 2.3 * pace;
    } else if (pattern === 'storm') {
      this.addTelegraph('ring', now, 1.5 * pace, 120, b.id, {
        x: b.x,
        y: b.y,
        r: Math.min(raid.arenaR + 40, 460),
        r2: 120,
      });
      this.addTelegraph(
        'circle',
        now,
        0.7 * pace,
        120,
        b.id,
        { x: b.x, y: b.y, r: 190 },
        1.5 * pace,
      );
      total = 2.2 * pace;
    } else if (pattern === 'beams') {
      const base = Math.random() * Math.PI;
      [0, 1, 2, 3].forEach((k) =>
        this.addTelegraph('line', now, 1.2 * pace, 100, b.id, {
          x: b.x,
          y: b.y,
          r: 650,
          w: 70,
          ang: base + (k * Math.PI) / 2,
        }),
      );
      [0, 1, 2, 3].forEach((k) =>
        this.addTelegraph(
          'line',
          now,
          0.7 * pace,
          100,
          b.id,
          {
            x: b.x,
            y: b.y,
            r: 650,
            w: 70,
            ang: base + Math.PI / 4 + (k * Math.PI) / 2,
          },
          1.2 * pace,
        ),
      );
      total = 1.9 * pace;
    } else if (pattern === 'waves') {
      this.raidShout('Bølger!', now);
      for (let i = 0; i < 5; i++) {
        this.addTelegraph(
          'ring',
          now,
          0.7 * pace,
          90,
          b.id,
          { x: b.x, y: b.y, r: 150 + i * 100, r2: 60 + i * 100 },
          i * 0.35 * pace,
        );
      }
      total = 2.1 * pace;
    } else if (pattern === 'meteors') {
      this.raidShout('Stjerneskudd!', now);
      const spots = [
        ...alive().map((p) => ({ x: p.x, y: p.y })),
        ...Array.from({ length: 10 }, () => {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * (raid.arenaR - 40);
          return { x: ARENA.x + Math.cos(a) * r, y: ARENA.y + Math.sin(a) * r };
        }),
      ];
      spots.forEach((spot, i) =>
        this.addTelegraph(
          'circle',
          now,
          0.9 * pace,
          80,
          b.id,
          { ...spot, r: 55 },
          (i % 6) * 0.3 * pace,
        ),
      );
      total = 2.5 * pace;
    } else if (pattern === 'pull') {
      this.raidShout('Iskaldt grep!', now);
      this.relay.send(raid.id, { t: 'pull', x: b.x, y: b.y });
      this.pulled(b.x, b.y, now);
      this.addTelegraph(
        'circle',
        now,
        1.1 * pace,
        130,
        b.id,
        { x: b.x, y: b.y, r: 200 },
        0.35,
      );
      total = 1.45 * pace;
    } else {
      const length = 520;
      const windup = 0.9 * pace;
      this.addTelegraph('line', now, windup, 110, b.id, {
        x: b.x,
        y: b.y,
        r: length,
        w: 110,
        ang: b.ang,
      });
      const ang = b.ang;
      this.schedule(now + windup, () => {
        b.x += Math.cos(ang) * length;
        b.y += Math.sin(ang) * length;
        this.clampToArena(b, 60);
      });
      total = windup;
    }
    b.busyUntil = now + total + 0.3;
    b.nextAttack = now + total + (b.enraged ? 1.2 : 1.7);
  }

  private stepMechanic(raid: Raid, now: number) {
    const b = raid.boss;
    if (!b.mechanic || now < b.mechanic.until) return;
    const alive = this.raidPlayers.filter((p) => !p.dead);
    const pads = b.mechanic.pads;
    const covered = pads.filter((pad) =>
      alive.some((p) => dist(p.x, p.y, pad.x, pad.y) < 45),
    ).length;
    b.mechanic = null;
    b.invuln = false;
    if (covered === pads.length) {
      b.staggeredUntil = now + 6;
      b.nextAttack = now + 6.5;
      this.raidShout('Ond Abakua er lammet! Angrip!', now);
    } else {
      this.raidShout('Isstormen raser!', now);
      this.raidBlast(170 * BOSS.dmgScale, now);
      b.nextAttack = now + 2;
    }
  }

  // Aim helpers for touch ------------------------------------------------------

  autoAim(skill: SkillKey) {
    if (this.c.cls === 'healer' && skill === 'secondary') {
      const hurt = this.raidPlayers
        .filter((p) => !p.dead && dist(p.x, p.y, this.x, this.y) < 320)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) this.aim = { x: hurt.x, y: hurt.y };
      return;
    }
    const target = this.enemies.sort(
      (a, b) => dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y),
    )[0];
    if (target && dist(target.x, target.y, this.x, this.y) < 500) {
      this.aim = { x: target.x, y: target.y };
    } else if (this.move.x || this.move.y) {
      this.aim = {
        x: this.x + this.move.x * 100,
        y: this.y + this.move.y * 100,
      };
    }
  }
}
