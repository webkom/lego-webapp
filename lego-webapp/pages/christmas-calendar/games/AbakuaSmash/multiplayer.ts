import { Relay } from '../engine/relay';
import { computeCpuInput, createCpuMemory } from './ai';
import {
  GuestInputGuard,
  HostSnapshotAuditor,
  sanitizeInputBits,
} from './anticheat';
import {
  DEFAULT_STOCKS,
  createMatchWorld,
  eliminatePlayer,
  getEffectiveMove,
  isPredictedState,
  spawnGuestHitEffect,
  stepPredicted,
  stepWorld,
} from './engine';
import { FIGHTERS, FIGHTER_LIST } from './fighters';
import {
  commitReceipt,
  hasReceipt,
  ledgerKey,
  newRating,
  replayLedger,
  resultReceipt,
} from './rating';
import { STAGES, getStagePlatforms } from './stage';
import type { PlayerRating, RatingTable } from './rating';
import type { MapId } from './stage';
import type {
  FighterId,
  FighterState,
  InputFrame,
  LobbySettings,
  MatchPhase,
  MatchPlayerConfig,
  MoveKey,
  PlayerRuntime,
  ProjectileKind,
  SmashWorld,
  SoundEvent,
} from './types';
import type { RelayMessage, ServerState } from '../engine/relay';

export const MIN_LOBBY_PLAYERS = 2;
export const MAX_LOBBY_PLAYERS = 8;
export const DEFAULT_LOBBY_MAX = 4;

const LOBBIES_ROOM = 'abakua-duell-lobbies';
const HEARTBEAT_MS = 1600;
const PING_INTERVAL_MS = 2000;
const LOBBY_TTL_MS = 5000;
const SCAN_WINDOW_MS = 1400;
const PEER_TIMEOUT_MS = 15000;
const RATINGS_REFRESH_MS = 60000;
const RECEIPT_RETRY_MS = 2600;
const RECEIPT_MAX_TRIES = 8;
const ACTION_BIT_MASK = 0x3f0; // jump, normal, power, smash, shield, grab

export type PublicLobby = {
  room: string;
  host: number;
  hostName: string;
  players: number;
  maxPlayers: number;
  stocks: number;
  mapId: MapId;
  seenAt: number;
};

export type LobbyMember = {
  id: number; // positive = human uid, negative = CPU bot
  name: string;
  fighterId: FighterId;
  isCpu: boolean;
};

type RatedMatch = {
  id: string;
  roster: number[];
  eliminated: number[];
  before: Map<number, PlayerRating>;
  preview: Map<number, number> | null;
  reported: boolean;
};

type PendingReceipt = {
  matchId: string;
  value: string;
  tries: number;
  nextAt: number;
};

export type RatingChange = {
  rating: number;
  delta: number;
  confirmed: boolean;
};

export type LobbyScanState = 'connecting' | 'scanning' | 'ready';

type WirePlayer = [
  number, // 0: x
  number, // 1: y
  number, // 2: vx
  number, // 3: vy
  number, // 4: facing
  number, // 5: damage
  number, // 6: stocks
  number, // 7: shieldHp
  FighterState, // 8: state
  number, // 9: stateFrame
  MoveKey | null, // 10: moveId
  number, // 11: smashChargeFrames / powerChargeFrames
  number, // 12: invulnFrames
  number, // 13: flashFrames
  number, // 14: tilt
  number, // 15: spinAngle
  number, // 16: doubleJumpFlipFrames
  number, // 17: hitShakeFrames
  number, // 18: squashX
  number, // 19: squashY
  number, // 20: animTime
  number, // 21: danceStep
  number, // 22: burnFrames
  number, // 23: blindFrames
  number, // 24: overclockFrames
  number, // 25: ammo
];

type WireProj = [
  number, // id
  number, // owner
  number, // x
  number, // y
  number, // vx
  number, // vy
  number, // radius
  ProjectileKind, // kind
  string, // color
  number, // rotation
];

export const packInput = (inp: InputFrame): number =>
  (inp.left ? 1 : 0) |
  (inp.right ? 2 : 0) |
  (inp.up ? 4 : 0) |
  (inp.down ? 8 : 0) |
  (inp.jump ? 16 : 0) |
  (inp.normal ? 32 : 0) |
  (inp.power ? 64 : 0) |
  (inp.smash ? 128 : 0) |
  (inp.shield ? 256 : 0) |
  (inp.grab ? 512 : 0) |
  (inp.tilt ? 1024 : 0) |
  (inp.stickUp ? 2048 : 0);

export const unpackInput = (bits: number): InputFrame => ({
  left: Boolean(bits & 1),
  right: Boolean(bits & 2),
  up: Boolean(bits & 4),
  down: Boolean(bits & 8),
  jump: Boolean(bits & 16),
  normal: Boolean(bits & 32),
  power: Boolean(bits & 64),
  smash: Boolean(bits & 128),
  shield: Boolean(bits & 256),
  grab: Boolean(bits & 512),
  tilt: Boolean(bits & 1024),
  stickUp: Boolean(bits & 2048),
});

const isMapId = (v: unknown): v is MapId =>
  v === 'battlefield' ||
  v === 'flat' ||
  v === 'twin' ||
  v === 'grand' ||
  v === 'moving_islands' ||
  v === 'train';

const isFighterId = (v: unknown): v is FighterId =>
  typeof v === 'string' && Object.hasOwn(FIGHTERS, v);

const parseRoster = <T extends { fighterId: FighterId }>(raw: unknown): T[] =>
  (Array.isArray(raw) ? raw : [])
    .filter((m) => isFighterId(m?.fighterId))
    .slice(0, MAX_LOBBY_PLAYERS);

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

const HOST_ONLY_MESSAGES = new Set([
  'snap',
  'start',
  'lobby',
  'closed',
  'back_to_lobby',
  'kicked',
]);

const ROOM_PREFIX = 'abakua-duell-';
const HOST_STALL_MS = 5000;
const PREDICT_GRACE_MS = 100;
const SNAP_DISTANCE = 90;

export class LobbySession {
  public lobbies = new Map<string, PublicLobby>();
  public connected = false;
  public scanState: LobbyScanState = 'connecting';
  public room: string | null = null;
  public hostId = 0;
  public hostName = '';
  public members: LobbyMember[] = [];
  public settings: LobbySettings = {
    maxPlayers: DEFAULT_LOBBY_MAX,
    stocks: DEFAULT_STOCKS,
    mapId: 'battlefield',
  };
  public notice = '';
  public cheatAlert = '';
  public matchTainted = false;
  public pingMs: number | null = null;
  public world: SmashWorld | null = null;
  public pendingGuestEvents: SoundEvent[] = [];

  public ratings: RatingTable = { players: new Map(), deltas: new Map() };
  public ratingsReady = false;

  private relay: Relay;
  private shared: ServerState['shared'] = {};
  private rated: RatedMatch | null = null;
  private pendingReceipts: PendingReceipt[] = [];
  private lastRatingsAt = 0;
  private lastSnapAt = 0;
  private maintenanceTimer: number;
  private scanTimeout: number | null = null;
  private lastHeartbeat = 0;
  private lastPingAt = 0;
  private seenPeers = new Map<number, number>();
  private remoteBits = new Map<number, number>();
  private remoteLatchedBits = new Map<number, number>();
  private remoteLastSeq = new Map<number, number>();
  private cpuMems = new Map<number, ReturnType<typeof createCpuMemory>>();
  private lastSentInputBits = -1;
  private lastInputSentAt = 0;
  private inputSeq = 0;
  private lastInputChangeAt = 0;
  private nextBotId = -1;
  private queuedHostEvents: SoundEvent[] = [];
  private myPreferredFighter: FighterId = 'readme';
  private guestGuard = new GuestInputGuard();
  private hostAuditor = new HostSnapshotAuditor();
  private onChange: () => void;

  constructor(
    readonly uid: number,
    readonly username: string,
    token: string,
    onChange: () => void,
  ) {
    this.onChange = onChange;
    this.relay = new Relay(token);
    this.relay.onMessage = (msg) => this.handleMessage(msg);
    this.relay.onServer = ({ shared }) => {
      this.shared = shared ?? {};
      // Replaying a long ledger costs more than a frame, so it waits until the match is over
      if (this.ratingsReady && this.world?.phase === 'playing') return;
      this.ratings = replayLedger(this.shared);
      this.ratingsReady = true;
      this.onChange();
    };
    this.relay.onStatus = (ok) => {
      this.connected = ok;
      if (ok) {
        this.refreshRatings();
        this.scanState = 'scanning';
        this.relay.join(LOBBIES_ROOM);
        this.relay.send(LOBBIES_ROOM, { t: 'ping_lobbies' });
        if (this.scanTimeout !== null) window.clearTimeout(this.scanTimeout);
        this.scanTimeout = window.setTimeout(() => {
          if (this.scanState === 'scanning') {
            this.scanState = 'ready';
            this.onChange();
          }
        }, SCAN_WINDOW_MS);
      } else {
        this.scanState = 'connecting';
      }
      this.onChange();
    };
    this.relay.join(LOBBIES_ROOM);
    this.maintenanceTimer = window.setInterval(() => this.maintain(), 450);
  }

  ratingOf(uid: number): PlayerRating {
    return this.ratings.players.get(uid) ?? newRating(uid);
  }

  get isRated() {
    return this.rated !== null;
  }

  ratingChange(uid: number): RatingChange | null {
    const match = this.rated;
    if (!match?.preview || !match.roster.includes(uid)) return null;
    const settled = this.ratings.deltas.get(match.id);
    const delta = settled?.get(uid) ?? match.preview.get(uid) ?? 0;
    const start = Math.round((match.before.get(uid) ?? newRating(uid)).rating);
    return { rating: start + delta, delta, confirmed: Boolean(settled) };
  }

  private refreshRatings() {
    this.lastRatingsAt = Date.now();
    this.relay.get();
  }

  // Every online match with two or more humans is rated. Bots are left out of the ranking
  private openRatedMatch(id: string, configs: MatchPlayerConfig[]) {
    const roster = configs.filter((c) => !c.isCpu).map((c) => c.id);
    const countable =
      roster.length >= MIN_LOBBY_PLAYERS &&
      new Set(roster).size === roster.length &&
      roster.includes(this.uid) &&
      /^[a-z0-9-]{4,26}$/.test(id) &&
      !Object.hasOwn(this.shared, ledgerKey(id));
    this.rated = countable
      ? {
          id,
          roster,
          eliminated: [],
          before: new Map(roster.map((uid) => [uid, this.ratingOf(uid)])),
          preview: null,
          reported: false,
        }
      : null;
    if (countable) this.queueReceipt(id, commitReceipt(roster), roster);
  }

  // The shared store is read-modify-write, so players take turns and re-send until the receipt is seen
  private queueReceipt(matchId: string, value: string, roster: number[]) {
    this.pendingReceipts.push({
      matchId,
      value,
      tries: 0,
      nextAt: Date.now() + roster.indexOf(this.uid) * 500,
    });
  }

  private flushReceipts(now: number) {
    this.pendingReceipts = this.pendingReceipts.filter(
      (r) =>
        r.tries < RECEIPT_MAX_TRIES &&
        !hasReceipt(this.shared, r.matchId, this.uid, r.value),
    );
    const due = this.pendingReceipts.find((r) => now >= r.nextAt);
    if (!due || !this.connected) return;
    due.tries++;
    due.nextAt = now + RECEIPT_RETRY_MS + Math.random() * 900;
    this.relay.push(ledgerKey(due.matchId), due.value);
    window.setTimeout(() => this.refreshRatings(), 1200);
  }

  private trackRatedMatch(world: SmashWorld) {
    const match = this.rated;
    if (!match || match.reported) return;
    for (const p of world.players) {
      if (
        p.stocks <= 0 &&
        match.roster.includes(p.uid) &&
        !match.eliminated.includes(p.uid)
      ) {
        match.eliminated.push(p.uid);
      }
    }
    if (world.phase === 'finished') this.reportRatedMatch();
  }

  private reportRatedMatch() {
    const match = this.rated;
    if (!match || match.reported) return;
    match.reported = true;
    const { roster, eliminated } = match;
    const placements = roster.map((uid) => {
      const out = eliminated.indexOf(uid);
      return { uid, rank: out < 0 ? 1 : roster.length - out };
    });
    // The host cannot be talked into voiding a match, only a guest that saw tampering reports it as void
    const valid = (this.isHost || !this.matchTainted) && eliminated.length > 0;
    const result = resultReceipt(valid ? placements : null, roster);
    if (valid) {
      match.preview =
        replayLedger({
          ...this.shared,
          [ledgerKey(match.id)]: roster.flatMap((from) => [
            { from, name: '', value: commitReceipt(roster) },
            ...(from === this.uid ? [{ from, name: '', value: result }] : []),
          ]),
        }).deltas.get(match.id) ?? null;
    }
    this.queueReceipt(match.id, result, roster);
    this.onChange();
  }

  // Silence counts as agreeing, so a match the host cut short must be reported as void
  private voidRatedMatch() {
    const match = this.rated;
    if (!match || match.reported) return;
    match.reported = true;
    this.queueReceipt(
      match.id,
      resultReceipt(null, match.roster),
      match.roster,
    );
  }

  private hostGone(notice: string) {
    if (this.rated && !this.rated.reported && this.world) {
      this.rated.eliminated.push(this.hostId);
      this.reportRatedMatch();
    }
    this.leave(notice);
  }

  get isHost() {
    return this.room !== null && this.hostId === this.uid;
  }

  get lobbiesReady() {
    return this.connected && this.scanState === 'ready';
  }

  get openLobbies(): PublicLobby[] {
    return [...this.lobbies.values()].sort((a, b) => b.players - a.players);
  }

  close() {
    window.clearInterval(this.maintenanceTimer);
    if (this.scanTimeout !== null) window.clearTimeout(this.scanTimeout);
    this.leave();
    this.relay.close();
  }

  create(initialFighter: FighterId = 'readme') {
    this.leave();
    this.myPreferredFighter = initialFighter;
    const room = `${ROOM_PREFIX}${this.uid}-${Date.now().toString(36)}`;
    this.room = room;
    this.hostId = this.uid;
    this.hostName = this.username;
    this.settings = {
      maxPlayers: DEFAULT_LOBBY_MAX,
      stocks: DEFAULT_STOCKS,
      mapId: 'battlefield',
    };
    this.members = [
      {
        id: this.uid,
        name: this.username,
        fighterId: initialFighter,
        isCpu: false,
      },
    ];
    this.seenPeers = new Map();
    this.notice = '';
    this.cheatAlert = '';
    this.matchTainted = false;
    this.pingMs = 0;
    this.guestGuard.clear();
    this.hostAuditor.reset();
    this.relay.join(room);
    this.broadcastOpenLobby();
    this.onChange();
  }

  join(lobby: PublicLobby, initialFighter: FighterId = 'readme') {
    this.leave();
    this.myPreferredFighter = initialFighter;
    this.room = lobby.room;
    this.hostId = lobby.host;
    this.hostName = lobby.hostName;
    this.settings = {
      maxPlayers: lobby.maxPlayers,
      stocks: lobby.stocks,
      mapId: lobby.mapId,
    };
    this.members = [];
    this.seenPeers = new Map([[lobby.host, Date.now()]]);
    this.notice = '';
    this.cheatAlert = '';
    this.matchTainted = false;
    this.pingMs = null;
    this.hostAuditor.reset();
    this.relay.join(lobby.room);
    this.sendRoom({
      t: 'join',
      name: this.username,
      fighter: initialFighter,
    });
    this.sendPing();
    this.onChange();
  }

  leave(notice = '') {
    const stalled = Date.now() - this.lastSnapAt > HOST_STALL_MS;
    if (this.world && !this.isHost && (this.matchTainted || stalled)) {
      this.voidRatedMatch();
    }
    if (this.room) {
      this.sendRoom({ t: this.isHost && !this.world ? 'closed' : 'left' });
      if (this.isHost) {
        this.relay.send(LOBBIES_ROOM, { t: 'lobby_closed', room: this.room });
      }
      this.relay.leave(this.room);
    }
    this.room = null;
    this.hostId = 0;
    this.hostName = '';
    this.members = [];
    this.world = null;
    this.remoteBits.clear();
    this.remoteLatchedBits.clear();
    this.remoteLastSeq.clear();
    this.lastInputChangeAt = 0;
    this.cpuMems.clear();
    this.seenPeers.clear();
    this.guestGuard.clear();
    this.hostAuditor.reset();
    this.notice = notice;
    this.cheatAlert = '';
    this.matchTainted = false;
    this.pingMs = null;
    this.onChange();
  }

  pickFighter(fighterId: FighterId) {
    this.myPreferredFighter = fighterId;
    if (!this.room || this.world) return;
    if (this.isHost) {
      const m = this.members.find((p) => p.id === this.uid);
      if (m) {
        m.fighterId = fighterId;
        this.broadcastLobbyState();
        this.onChange();
      }
    } else {
      this.sendRoom({ t: 'pick', fighter: fighterId });
    }
  }

  updateSettings(partial: Partial<LobbySettings>) {
    if (!this.isHost || this.world) return;
    const nextMax =
      partial.maxPlayers !== undefined
        ? Math.max(
            MIN_LOBBY_PLAYERS,
            Math.min(
              MAX_LOBBY_PLAYERS,
              Math.max(this.members.length, partial.maxPlayers),
            ),
          )
        : this.settings.maxPlayers;
    const nextStocks =
      partial.stocks !== undefined
        ? Math.max(1, Math.min(5, partial.stocks))
        : this.settings.stocks;
    const nextMap =
      partial.mapId !== undefined && isMapId(partial.mapId)
        ? partial.mapId
        : this.settings.mapId;

    this.settings = {
      maxPlayers: nextMax,
      stocks: nextStocks,
      mapId: nextMap,
    };
    this.broadcastLobbyState();
    this.broadcastOpenLobby();
    this.onChange();
  }

  addBot() {
    if (!this.isHost || this.world) return;
    if (this.members.length >= this.settings.maxPlayers) return;
    const used = new Set(this.members.map((m) => m.fighterId));
    const pick =
      FIGHTER_LIST.find((f) => !used.has(f.id))?.id ??
      FIGHTER_LIST[this.members.length % FIGHTER_LIST.length].id;
    const botNum = this.members.filter((m) => m.isCpu).length + 1;
    this.members.push({
      id: this.nextBotId--,
      name: `Bot ${botNum}`,
      fighterId: pick,
      isCpu: true,
    });
    this.broadcastLobbyState();
    this.broadcastOpenLobby();
    this.onChange();
  }

  removeBot(botId: number) {
    if (!this.isHost || this.world) return;
    this.members = this.members.filter((m) => m.id !== botId);
    this.broadcastLobbyState();
    this.broadcastOpenLobby();
    this.onChange();
  }

  startMatch() {
    if (!this.isHost || this.world || this.members.length < 2) return;
    const configs: MatchPlayerConfig[] = this.members.map((m) => ({
      id: m.id,
      name: m.name,
      fighterId: m.fighterId,
      isCpu: m.isCpu,
    }));
    const seed = (Date.now() ^ (this.uid * 2654435761)) >>> 0;
    const world = createMatchWorld(
      configs,
      'online',
      'medium',
      this.settings.stocks,
      this.settings.mapId,
      seed,
    );
    this.world = world;
    this.cpuMems.clear();
    this.remoteBits.clear();
    this.remoteLatchedBits.clear();
    this.remoteLastSeq.clear();
    this.guestGuard.clear();
    this.queuedHostEvents = [];
    this.cheatAlert = '';
    this.matchTainted = false;

    if (this.room) {
      this.relay.send(LOBBIES_ROOM, { t: 'lobby_closed', room: this.room });
    }
    const matchId = `${this.uid}-${Date.now().toString(36)}`;
    this.openRatedMatch(matchId, configs);
    this.sendRoom({
      t: 'start',
      match: matchId,
      players: configs,
      settings: this.settings,
      seed,
    });
    this.onChange();
  }

  returnToLobby() {
    if (!this.isHost || !this.room) return;
    this.world = null;
    this.remoteBits.clear();
    this.remoteLatchedBits.clear();
    this.remoteLastSeq.clear();
    this.cheatAlert = '';
    this.matchTainted = false;
    this.sendRoom({
      t: 'back_to_lobby',
      members: this.members,
      settings: this.settings,
    });
    this.broadcastOpenLobby();
    this.onChange();
  }

  // Called by React 60Hz loop on HOST
  stepHostFrame(localInput: InputFrame): SoundEvent[] {
    const world = this.world;
    if (!world || !this.isHost) return [];

    const inputs: InputFrame[] = world.players.map((p) => {
      if (p.uid === this.uid) return localInput;
      if (p.isCpu) {
        let mem = this.cpuMems.get(p.uid);
        if (!mem) {
          mem = createCpuMemory();
          this.cpuMems.set(p.uid, mem);
        }
        return computeCpuInput(world, p.slot, mem);
      }
      const held = this.remoteBits.get(p.uid) ?? 0;
      const latched = this.remoteLatchedBits.get(p.uid) ?? 0;
      this.remoteLatchedBits.set(p.uid, 0);
      return unpackInput(sanitizeInputBits(held | latched));
    });

    stepWorld(world, inputs);
    for (const ev of world.events) {
      this.queuedHostEvents.push(ev);
    }

    this.trackRatedMatch(world);

    // Stream compact snapshots at full 60Hz to cut guest delay in half!
    this.broadcastSnapshot(world);
    return world.events;
  }

  // Called by React 60Hz loop on GUEST:
  // 1) Immediately sends changed inputs with sequence number + 1-frame redundant tap backup
  // 2) Runs client-side prediction locally at 60Hz for instant 0ms movement & attack responsiveness!
  stepGuestFrame(localInput: InputFrame) {
    const world = this.world;
    if (this.isHost || !world || !this.room) return;

    const bits = sanitizeInputBits(packInput(localInput));
    const now = performance.now();
    if (bits !== this.lastSentInputBits || now - this.lastInputSentAt > 85) {
      this.inputSeq++;
      const prevBits = this.lastSentInputBits >= 0 ? this.lastSentInputBits : 0;
      this.lastSentInputBits = bits;
      this.lastInputSentAt = now;
      this.sendRoom({
        t: 'in',
        b: bits,
        p: prevBits & ACTION_BIT_MASK,
        s: this.inputSeq,
      });
      if (bits !== prevBits) this.lastInputChangeAt = now;
    }

    // Run local client-side prediction for smooth 60fps gameplay between host snapshots!
    stepPredicted(world, this.uid, unpackInput(bits));
    // Keep only authoritative host sound events so hits/parries never double-trigger
    world.events = [];
  }

  private sendPing() {
    if (!this.room || this.isHost) return;
    this.lastPingAt = Date.now();
    this.sendRoom({ t: 'ping', ts: Math.round(performance.now()) });
  }

  private kickGuest(uid: number, reason: string) {
    if (!this.isHost) return;
    const member = this.members.find((m) => m.id === uid);
    const label = member?.name ?? `Spiller #${uid}`;
    this.sendRoom({ t: 'kicked', to: uid, reason });
    this.dropMember(uid);
    this.cheatAlert = `Anti-juks fjernet ${label}: ${reason}`;
    this.onChange();
  }

  private sendRoom(data: RelayMessage['data']) {
    if (this.room) {
      this.relay.send(this.room, data);
    }
  }

  private broadcastOpenLobby() {
    if (!this.isHost || !this.room || this.world) return;
    this.relay.send(LOBBIES_ROOM, {
      t: 'open',
      room: this.room,
      hostName: this.username,
      players: this.members.length,
      maxPlayers: this.settings.maxPlayers,
      stocks: this.settings.stocks,
      mapId: this.settings.mapId,
    });
  }

  private broadcastLobbyState() {
    if (!this.isHost || !this.room) return;
    this.sendRoom({
      t: 'lobby',
      hostName: this.hostName,
      members: this.members,
      settings: this.settings,
    });
  }

  private broadcastSnapshot(world: SmashWorld) {
    const pl: WirePlayer[] = world.players.map((p) => [
      round1(p.x),
      round1(p.y),
      round1(p.vx),
      round1(p.vy),
      p.facing,
      round1(p.damage),
      p.stocks,
      round1(p.shieldHp),
      p.state,
      p.stateFrame,
      p.move ? p.move.id : null,
      p.state === 'powercharge' ? p.powerChargeFrames : p.smashChargeFrames,
      p.invulnFrames,
      p.flashFrames,
      round2(p.tilt),
      round2(p.spinAngle),
      p.doubleJumpFlipFrames,
      p.hitShakeFrames,
      round2(p.squashX),
      round2(p.squashY),
      round2(p.animTime),
      p.danceStep,
      p.burnFrames,
      p.blindFrames,
      p.overclockFrames,
      p.ammo,
    ]);

    const payload: RelayMessage['data'] = {
      t: 'snap',
      ph: world.phase,
      fr: world.frame,
      win: world.winner,
      cx: round1(world.camera.x),
      cy: round1(world.camera.y),
      cz: round2(world.camera.zoom),
      pl,
    };

    if (world.announcementTimer > 0 && world.lastAnnouncement) {
      payload.an = world.lastAnnouncement;
      payload.at = world.announcementTimer;
    }
    if (world.camera.shake > 0.3) {
      payload.sh = round1(world.camera.shake);
    }
    if (world.projectiles.length > 0) {
      payload.pr = world.projectiles.map<WireProj>((x) => [
        x.id,
        x.owner,
        round1(x.x),
        round1(x.y),
        round1(x.vx),
        round1(x.vy),
        x.radius,
        x.kind,
        x.color,
        round2(x.rotation),
      ]);
    }
    if (this.queuedHostEvents.length > 0) {
      payload.ev = this.queuedHostEvents.slice(0, 8);
      this.queuedHostEvents = [];
    }
    if (world.killSparks.length > 0) {
      payload.ks = world.killSparks.map((k) => [
        round1(k.x),
        round1(k.y),
        round2(k.angle),
        k.life,
      ]);
    }
    if (world.koBeams.length > 0) {
      payload.kb = world.koBeams.map((b) => [
        round1(b.x),
        round1(b.y),
        round2(b.angle),
        b.color,
        b.life,
      ]);
    }
    if (world.callouts.length > 0) {
      payload.ca = world.callouts
        .slice(-4)
        .map((c) => [
          round1(c.x),
          round1(c.y),
          c.text,
          c.color,
          c.life,
          c.scale,
        ]);
    }

    this.sendRoom(payload);
  }

  private applySnapshot(data: RelayMessage['data']) {
    const world = this.world;
    if (!world || this.isHost) return;

    const pl = Array.isArray(data.pl) ? (data.pl as WirePlayer[]) : [];
    const readable = pl.every(
      (row) => Array.isArray(row) && row.slice(0, 8).every(Number.isFinite),
    );
    if (!readable) return;
    this.lastSnapAt = Date.now();
    const frame = Number(data.fr ?? world.frame);
    const phase = (data.ph as MatchPhase) ?? world.phase;
    const winner =
      data.win === null || data.win === undefined ? null : Number(data.win);

    // 1. Run Guest-Side Anti-Cheat Audit on the Host's Snapshot!
    if (pl.length === world.players.length) {
      const violation = this.hostAuditor.audit({
        frame,
        phase,
        winner,
        mapId: world.mapId,
        me: world.players.findIndex((p) => p.uid === this.uid),
        players: pl.map((row, idx) => ({
          fighterId: world.players[idx].def.id,
          x: row[0],
          y: row[1],
          vx: row[2],
          vy: row[3],
          damage: row[5],
          stocks: row[6],
          shieldHp: row[7],
          state: row[8],
          invulnFrames: row[12],
          ammo: row[25] ?? world.players[idx].maxAmmo,
          maxAmmo: world.players[idx].maxAmmo,
        })),
      });
      if (violation && !this.matchTainted) {
        this.matchTainted = true;
        this.cheatAlert = `Advarsel om juks fra verten: ${violation.message}`;
        this.onChange();
      }
    }

    world.phase = phase;
    world.frame = frame;
    world.winner = winner;
    world.lastAnnouncement = String(data.an ?? '');
    world.announcementTimer = Number(data.at ?? 0);
    world.camera.x = Number(data.cx ?? world.camera.x);
    world.camera.y = Number(data.cy ?? world.camera.y);
    world.camera.zoom = Number(data.cz ?? world.camera.zoom);
    world.camera.shake = Math.max(world.camera.shake, Number(data.sh ?? 0));

    // 2. Reconcile authoritative state smoothly with local prediction
    for (let i = 0; i < Math.min(pl.length, world.players.length); i++) {
      const row = pl[i];
      const p = world.players[i];
      const isMe = p.uid === this.uid;
      const near =
        Math.hypot(row[0] - p.x, row[1] - p.y) < SNAP_DISTANCE &&
        p.stocks === row[6];
      const predicted =
        isMe && near && isPredictedState(p.state) && isPredictedState(row[8]);
      // Until the host has seen our latest input, its view of our own fighter is stale
      const keepLocal =
        predicted &&
        performance.now() - this.lastInputChangeAt <
          (this.pingMs ?? 80) + PREDICT_GRACE_MS;

      const blend = keepLocal ? 0.12 : predicted ? 0.25 : near ? 0.65 : 1;
      p.x += (row[0] - p.x) * blend;
      p.y += (row[1] - p.y) * blend;
      const dealt = row[5] - p.damage;
      const blocked = p.state === 'shield' && p.shieldHp - row[7] > 4;
      if (dealt >= 2 || blocked) {
        spawnGuestHitEffect(world, p, dealt, blocked);
      }

      p.damage = row[5];
      p.stocks = row[6];
      p.shieldHp = row[7];
      if (!keepLocal) this.applyAuthoritativeState(world, p, row);
      p.invulnFrames = row[12];
      p.flashFrames = row[13];
      p.hitShakeFrames = row[17];
      p.burnFrames = row[22] ?? 0;
      p.blindFrames = row[23] ?? 0;
      p.overclockFrames = row[24] ?? 0;
      p.ammo = row[25] ?? p.maxAmmo;
    }

    this.trackRatedMatch(world);

    const pr = Array.isArray(data.pr) ? (data.pr as WireProj[]) : [];
    world.projectiles = pr.map((r) => ({
      id: r[0],
      owner: r[1],
      x: r[2],
      y: r[3],
      vx: r[4],
      vy: r[5],
      gravity: 0,
      radius: r[6],
      life: 10,
      maxLife: 10,
      damage: 0,
      baseKb: 0,
      kbGrowth: 0,
      angleDeg: 0,
      shieldDamage: 0,
      hitstop: 0,
      kind: r[7],
      color: r[8],
      rotation: r[9],
    }));

    world.killSparks = Array.isArray(data.ks)
      ? (data.ks as [number, number, number, number][]).map((k) => ({
          x: k[0],
          y: k[1],
          angle: k[2],
          life: k[3],
          maxLife: 24,
        }))
      : [];

    world.koBeams = Array.isArray(data.kb)
      ? (data.kb as [number, number, number, string, number][]).map((b) => ({
          x: b[0],
          y: b[1],
          angle: b[2],
          color: b[3],
          life: b[4],
          maxLife: 32,
        }))
      : [];

    world.callouts = Array.isArray(data.ca)
      ? (data.ca as [number, number, string, string, number, number][]).map(
          (c) => ({
            x: c[0],
            y: c[1],
            text: c[2],
            color: c[3],
            life: c[4],
            maxLife: 44,
            scale: c[5],
          }),
        )
      : [];

    if (Array.isArray(data.ev)) {
      for (const ev of data.ev as SoundEvent[]) {
        this.pendingGuestEvents.push(ev);
      }
    }
  }

  private applyAuthoritativeState(
    world: SmashWorld,
    p: PlayerRuntime,
    row: WirePlayer,
  ) {
    const [, , vx, vy, facing] = row;
    const state = row[8];
    const moveId = row[10];
    p.vx = vx;
    p.vy = vy;
    p.facing = facing < 0 ? -1 : 1;
    p.state = state;
    p.stateFrame = row[9];
    if (!moveId) {
      p.move = null;
    } else if (p.move?.id !== moveId || state !== 'attack') {
      const floor = getStagePlatforms(STAGES[world.mapId], world.frame);
      const inAir = !floor.some(
        (pl) =>
          Math.abs(row[1] - pl.y) < 3 && row[0] > pl.x && row[0] < pl.x + pl.w,
      );
      p.move = getEffectiveMove(p.def.moves[moveId], inAir);
      p.stateDuration = p.move.startup + p.move.active + p.move.recovery;
    }
    if (state === 'powercharge') p.powerChargeFrames = row[11];
    else p.smashChargeFrames = row[11];
    p.tilt = row[14];
    p.spinAngle = row[15];
    p.doubleJumpFlipFrames = row[16];
    p.squashX = row[18];
    p.squashY = row[19];
    p.animTime = row[20];
    p.danceStep = row[21];
  }

  private dropMember(uid: number) {
    this.members = this.members.filter((m) => m.id !== uid);
    this.remoteBits.delete(uid);
    this.remoteLatchedBits.delete(uid);
    this.remoteLastSeq.delete(uid);
    this.guestGuard.resetPeer(uid);
    if (this.world) {
      eliminatePlayer(this.world, uid);
    } else {
      this.broadcastLobbyState();
      this.broadcastOpenLobby();
    }
  }

  private maintain() {
    const now = Date.now();
    let changed = false;

    for (const [id, lobby] of this.lobbies) {
      if (now - lobby.seenAt > LOBBY_TTL_MS) {
        this.lobbies.delete(id);
        changed = true;
      }
    }

    if (
      this.room &&
      !this.isHost &&
      now - this.lastPingAt >= PING_INTERVAL_MS
    ) {
      this.sendPing();
    }

    this.flushReceipts(now);
    if (
      this.connected &&
      !this.world &&
      now - this.lastRatingsAt >= RATINGS_REFRESH_MS
    ) {
      this.refreshRatings();
    }

    if (this.room && now - this.lastHeartbeat >= HEARTBEAT_MS) {
      this.lastHeartbeat = now;
      if (this.isHost) {
        if (!this.world) {
          this.broadcastOpenLobby();
          this.broadcastLobbyState();
        }
        const lost = this.members.filter(
          (m) =>
            m.id !== this.uid &&
            !m.isCpu &&
            now - (this.seenPeers.get(m.id) ?? now) >= PEER_TIMEOUT_MS,
        );
        for (const m of lost) {
          this.dropMember(m.id);
          changed = true;
        }
      } else {
        if (!this.world) {
          this.sendRoom({
            t: 'join',
            name: this.username,
            fighter: this.myPreferredFighter,
          });
        }
        const hostLast = this.seenPeers.get(this.hostId) ?? now;
        if (now - hostLast > PEER_TIMEOUT_MS) {
          this.hostGone('Mistet kontakten med verten.');
          return;
        }
      }
    }

    if (changed) this.onChange();
  }

  private handleMessage({ room, from, name, data }: RelayMessage) {
    if (from === this.uid) return;
    const now = Date.now();

    if (room === LOBBIES_ROOM) {
      if (data.t === 'ping_lobbies') {
        if (this.isHost && !this.world) {
          this.broadcastOpenLobby();
        }
        return;
      }
      if (data.t === 'lobby_closed') {
        const closedRoom = String(data.room ?? '');
        if (
          this.lobbies.get(closedRoom)?.host === from &&
          this.lobbies.delete(closedRoom)
        ) {
          this.onChange();
        }
        return;
      }
      if (data.t === 'open') {
        const lobbyRoom = String(data.room ?? '');
        if (!lobbyRoom.startsWith(`${ROOM_PREFIX}${from}-`)) return;
        const mapId = isMapId(data.mapId) ? data.mapId : 'battlefield';
        const maxPlayers = Math.max(
          MIN_LOBBY_PLAYERS,
          Math.min(
            MAX_LOBBY_PLAYERS,
            Number(data.maxPlayers) || DEFAULT_LOBBY_MAX,
          ),
        );
        const stocks = Math.max(
          1,
          Math.min(5, Number(data.stocks) || DEFAULT_STOCKS),
        );
        this.lobbies.set(lobbyRoom, {
          room: lobbyRoom,
          host: from,
          hostName: name || 'Spiller',
          players: Math.max(1, Number(data.players) || 1),
          maxPlayers,
          stocks,
          mapId,
          seenAt: now,
        });
        if (this.scanState === 'scanning') {
          this.scanState = 'ready';
        }
        this.onChange();
        return;
      }
    }

    if (room !== this.room) return;
    // Room names are public, so guests only listen to the host and the host only to members
    const trusted = this.isHost
      ? data.t === 'join' || this.members.some((m) => m.id === from)
      : from === this.hostId;
    if (!trusted) return;
    this.seenPeers.set(from, now);

    // Host anti-cheat: immediately flag & kick any guest attempting to forge host-only messages!
    if (this.isHost && HOST_ONLY_MESSAGES.has(data.t)) {
      const { violation } = this.guestGuard.recordProtocolViolation(from);
      this.kickGuest(from, violation.message);
      return;
    }

    switch (data.t) {
      case 'ping': {
        if (this.isHost) {
          this.sendRoom({ t: 'pong', to: from, ts: data.ts });
        }
        break;
      }
      case 'pong': {
        if (!this.isHost && Number(data.to) === this.uid) {
          const rtt = Math.max(
            1,
            Math.min(999, performance.now() - Number(data.ts ?? 0)),
          );
          this.pingMs =
            this.pingMs === null
              ? Math.round(rtt)
              : Math.round(this.pingMs * 0.65 + rtt * 0.35);
          this.onChange();
        }
        break;
      }
      case 'kicked': {
        if (Number(data.to) === this.uid) {
          this.voidRatedMatch();
          this.leave(
            `Fjernet fra lobbyen av anti-juks: ${String(data.reason || 'Ulovlig aktivitet')}`,
          );
        }
        break;
      }
      case 'join': {
        if (!this.isHost) break;
        const existing = this.members.find((m) => m.id === from);
        if (existing) {
          this.broadcastLobbyState();
          break;
        }
        if (this.world || this.members.length >= this.settings.maxPlayers) {
          this.sendRoom({ t: 'full', to: from });
          break;
        }
        const fighter = isFighterId(data.fighter) ? data.fighter : 'webkom';
        this.members.push({
          id: from,
          name: name || 'Spiller',
          fighterId: fighter,
          isCpu: false,
        });
        this.broadcastLobbyState();
        this.broadcastOpenLobby();
        this.onChange();
        break;
      }
      case 'pick': {
        if (!this.isHost || this.world) break;
        const m = this.members.find((x) => x.id === from);
        if (m && isFighterId(data.fighter)) {
          m.fighterId = data.fighter;
          this.broadcastLobbyState();
          this.onChange();
        }
        break;
      }
      case 'lobby': {
        if (from !== this.hostId || this.world) break;
        if (Array.isArray(data.members)) {
          this.members = parseRoster<LobbyMember>(data.members);
        }
        if (data.settings && typeof data.settings === 'object') {
          const s = data.settings as Partial<LobbySettings>;
          this.settings = {
            maxPlayers: Math.max(
              MIN_LOBBY_PLAYERS,
              Math.min(
                MAX_LOBBY_PLAYERS,
                Number(s.maxPlayers) || DEFAULT_LOBBY_MAX,
              ),
            ),
            stocks: Math.max(
              1,
              Math.min(5, Number(s.stocks) || DEFAULT_STOCKS),
            ),
            mapId: isMapId(s.mapId) ? s.mapId : 'battlefield',
          };
        }
        this.onChange();
        break;
      }
      case 'full': {
        if (!this.world && Number(data.to) === this.uid) {
          this.leave('Lobbyen er full eller har allerede startet.');
        }
        break;
      }
      case 'closed': {
        if (from === this.hostId) {
          this.hostGone('Verten lukket lobbyen.');
        }
        break;
      }
      case 'left': {
        if (this.isHost) {
          this.dropMember(from);
          this.onChange();
        } else if (from === this.hostId) {
          this.hostGone('Verten forlot spillet.');
        }
        break;
      }
      case 'start': {
        if (from !== this.hostId) break;
        const configs = parseRoster<MatchPlayerConfig>(data.players);
        if (configs.length < MIN_LOBBY_PLAYERS) break;
        const s = (data.settings ?? this.settings) as LobbySettings;
        const mapId = isMapId(s.mapId) ? s.mapId : 'battlefield';
        const stocks = Math.max(
          1,
          Math.min(5, Number(s.stocks) || DEFAULT_STOCKS),
        );
        const seed = Number(data.seed) || 1337;
        this.settings = {
          maxPlayers: s.maxPlayers || DEFAULT_LOBBY_MAX,
          stocks,
          mapId,
        };
        this.world = createMatchWorld(
          configs,
          'online',
          'medium',
          stocks,
          mapId,
          seed,
        );
        this.voidRatedMatch();
        this.lastSnapAt = now;
        this.openRatedMatch(String(data.match ?? ''), configs);
        this.pendingGuestEvents = [];
        this.lastInputChangeAt = 0;
        this.inputSeq = 0;
        this.lastSentInputBits = -1;
        this.cheatAlert = '';
        this.matchTainted = false;
        this.hostAuditor.reset();
        this.onChange();
        break;
      }
      case 'in': {
        if (!this.isHost || !this.world) break;
        // Ignore non-members
        if (!this.members.some((m) => m.id === from && !m.isCpu)) break;

        const seq = Number(data.s ?? 0);
        const lastSeq = this.remoteLastSeq.get(from) ?? 0;
        // Drop stale out-of-order packets
        if (seq > 0 && seq <= lastSeq) break;

        const check = this.guestGuard.validateInput(from, data.b, now);
        if (check.kick && check.violation) {
          this.kickGuest(from, check.violation.message);
          break;
        }
        if (!check.accepted) {
          // Soft-throttle spammed packet while preserving sanitized movement
          this.remoteBits.set(from, check.bits);
          break;
        }

        const prevHeld = this.remoteBits.get(from) ?? 0;
        const redundantTap = sanitizeInputBits(data.p) & ACTION_BIT_MASK;
        const newlyPressed =
          (check.bits & ~prevHeld & ACTION_BIT_MASK) |
          (seq > lastSeq + 1 ? redundantTap : 0);
        this.remoteBits.set(from, check.bits);
        if (newlyPressed !== 0) {
          this.remoteLatchedBits.set(
            from,
            (this.remoteLatchedBits.get(from) ?? 0) | newlyPressed,
          );
        }
        if (seq > 0) this.remoteLastSeq.set(from, seq);
        break;
      }
      case 'snap': {
        if (from !== this.hostId || !this.world) break;
        this.applySnapshot(data);
        break;
      }
      case 'back_to_lobby': {
        if (from !== this.hostId) break;
        this.voidRatedMatch();
        this.world = null;
        this.cheatAlert = '';
        this.matchTainted = false;
        this.hostAuditor.reset();
        if (Array.isArray(data.members)) {
          this.members = parseRoster<LobbyMember>(data.members);
        }
        if (data.settings && typeof data.settings === 'object') {
          const s = data.settings as LobbySettings;
          this.settings = {
            maxPlayers: s.maxPlayers || DEFAULT_LOBBY_MAX,
            stocks: s.stocks || DEFAULT_STOCKS,
            mapId: isMapId(s.mapId) ? s.mapId : 'battlefield',
          };
        }
        this.onChange();
        break;
      }
      default:
        break;
    }
  }
}

export const getMapLabel = (mapId: MapId) => STAGES[mapId].name;
