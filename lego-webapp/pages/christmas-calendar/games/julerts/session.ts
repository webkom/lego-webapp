import { Relay } from '../engine/relay';
import { STATS } from './data';
import { FACTION_IDS } from './factions';
import { ageShots, find, getBase, newGame, perform, update } from './game';
import type { FactionId } from './factions';
import type { Action, Entity, Game, Shot } from './game';
import type { Match } from './match';
import type { Vec } from '../engine/math';
import type { RelayMessage } from '../engine/relay';

export const MAX_PLAYERS = 4;

const LOBBIES = 'julerts-lobbies';
const HEARTBEAT_EVERY = 1;
const SYNC_EVERY = 0.12;
/** How often everything is sent again, in case a message was lost */
const REFRESH_EVERY = 3;
const LOBBY_TTL = 4;
const TIMEOUT = 15;
const STEP = 0.05;
const MAX_CATCH_UP = 1.5;
/** The server drops messages that are too long */
const ROWS_PER_MESSAGE = 150;

type Player = { id: number; name: string; faction: FactionId };
export type Lobby = {
  room: string;
  host: number;
  name: string;
  players: number;
  seen: number;
};

type Data = RelayMessage['data'];

const seconds = () => performance.now() / 1000;

/** Rounds every number, to make the messages smaller */
const compact = <T>(data: T): T =>
  JSON.parse(
    JSON.stringify(data, (_, value) =>
      typeof value === 'number' ? Math.round(value * 100) / 100 : value,
    ),
  );

/** What the other players need to draw an entity */
const toRow = (e: Entity) =>
  [
    e.id,
    e.side,
    e.kind,
    Math.round(e.x),
    Math.round(e.y),
    Math.ceil(e.hp),
    e.complete,
    Math.round(e.load),
    e.cargo,
    e.order?.type === 'build' ? e.order.target : null,
    e.completedAt ?? null,
    e.slowedUntil ?? null,
  ] as const;

type Row = ReturnType<typeof toRow>;

const isVec = (v: unknown): v is Vec =>
  typeof (v as Vec)?.x === 'number' && typeof (v as Vec)?.y === 'number';

/** Anyone can send anything, and a broken action would break the game for all */
const isAction = (action: Action | undefined) => {
  switch (action?.type) {
    case 'train':
      return Object.hasOwn(STATS, action.kind);
    case 'build':
      return (
        Object.hasOwn(STATS, action.kind) &&
        Array.isArray(action.spots) &&
        action.spots.every(isVec) &&
        Array.isArray(action.builders)
      );
    case 'order':
      return isVec(action.to) && Array.isArray(action.units);
    case 'learn':
      return Array.isArray(action.path);
    case 'advance':
      return true;
    default:
      return false;
  }
};

const fromRow = (row: Row): Entity => {
  const [id, side, kind, x, y, hp, complete, load, cargo, site] = row;
  return {
    id,
    side,
    kind,
    x,
    y,
    hp,
    complete,
    load,
    cargo,
    cooldown: 0,
    order: site === null ? null : { type: 'build', target: site },
    completedAt: row[10] ?? undefined,
    slowedUntil: row[11] ?? undefined,
  };
};

/**
 * Lobbies and games against other players. The game runs in the browser of the
 * player who made the lobby. The others send what they do, and get back what
 * changed.
 */
export class Session {
  lobbies = new Map<string, Lobby>();
  room: string | null = null;
  players: Player[] = [];
  match: Match | null = null;
  connected = false;
  notice = '';

  private relay: Relay;
  private timer: number;
  private host = 0;
  private game: Game | null = null;
  private seen = new Map<number, number>();
  private nextHeartbeat = 0;

  // Only used by the host
  private updatedAt = 0;
  private nextSync = 0;
  private nextRefresh = 0;
  private sent = new Map<number, string>();
  private sentShots = new WeakSet<Shot>();

  /** Where units are on their way to, only used by the others */
  private targets = new Map<number, Vec>();

  constructor(
    readonly uid: number,
    private name: string,
    token: string,
  ) {
    this.relay = new Relay(token);
    this.relay.onMessage = (message) => this.receive(message);
    this.relay.onStatus = (connected) => (this.connected = connected);
    this.relay.join(LOBBIES);
    this.timer = window.setInterval(() => this.tick(), STEP * 1000);
  }

  get isHost() {
    return this.host === this.uid;
  }

  close() {
    window.clearInterval(this.timer);
    this.leave();
    this.relay.close();
  }

  // Lobbies -------------------------------------------------------------------

  create() {
    this.enter(`julerts-${this.uid}-${Date.now().toString(36)}`, this.uid);
    this.addPlayer(this.uid, this.name);
  }

  join(lobby: Lobby) {
    this.enter(lobby.room, lobby.host);
  }

  leave(notice = '') {
    if (this.room) {
      this.send({ t: this.isHost ? 'closed' : 'left' });
      this.relay.leave(this.room);
    }
    this.room = null;
    this.host = 0;
    this.players = [];
    this.match = null;
    this.game = null;
    this.notice = notice;
  }

  pickFaction(faction: FactionId) {
    if (this.isHost) this.setFaction(this.uid, faction);
    else this.send({ t: 'pick', faction });
  }

  start() {
    if (!this.isHost || this.game || this.players.length < 2) return;
    const game = newGame(this.players.map((player) => player.faction));
    this.game = game;
    this.updatedAt = seconds();
    const side = this.players.findIndex((player) => player.id === this.uid);
    this.match = {
      mode: 'host',
      game,
      side,
      act: (action) => perform(game, side, action),
      update: () => this.tick(),
    };
    this.sendStart(game);
  }

  private enter(room: string, host: number) {
    this.leave();
    this.room = room;
    this.host = host;
    this.seen = new Map([[host, seconds()]]);
    this.nextHeartbeat = 0;
    this.relay.join(room);
  }

  private send(data: Data) {
    if (this.room) this.relay.send(this.room, compact(data));
  }

  private addPlayer(id: number, name: string) {
    const faction = FACTION_IDS.find(
      (option) => !this.players.some((player) => player.faction === option),
    );
    if (!faction) return;
    this.players.push({ id, name, faction });
    this.nextHeartbeat = 0;
  }

  /** Factions are also the colors, so everyone needs a different one */
  private setFaction(id: number, faction: FactionId) {
    const player = find(this.players, id);
    const isTaken = this.players.some((other) => other.faction === faction);
    if (!player || isTaken || this.game) return;
    player.faction = faction;
    this.nextHeartbeat = 0;
  }

  private removePlayer(id: number) {
    if (!this.game) {
      this.players = this.players.filter((player) => player.id !== id);
      this.nextHeartbeat = 0;
      return;
    }
    const side = this.players.findIndex((player) => player.id === id);
    const base = getBase(this.game, side);
    if (base) base.hp = 0;
  }

  // Time ----------------------------------------------------------------------

  /**
   * Runs on a timer, on every frame and for every message, since browsers slow
   * down timers and stop drawing in tabs that are not visible
   */
  private tick() {
    const now = seconds();
    this.lobbies.forEach((lobby, room) => {
      if (now - lobby.seen > LOBBY_TTL) this.lobbies.delete(room);
    });
    if (!this.room) return;

    if (now >= this.nextHeartbeat) {
      this.nextHeartbeat = now + HEARTBEAT_EVERY;
      this.heartbeat();
    }
    if (this.isHost) this.runGame(now);
    else if (
      now - (this.seen.get(this.host) ?? 0) > TIMEOUT &&
      (this.game?.winner ?? null) === null
    ) {
      this.leave('Mistet kontakten med verten.');
    }
  }

  private heartbeat() {
    if (!this.isHost) {
      this.send({ t: 'join', started: this.match !== null });
      return;
    }
    this.send({ t: 'players', players: this.players });
    if (!this.game) {
      this.relay.send(LOBBIES, {
        t: 'open',
        room: this.room,
        players: this.players.length,
      });
    }
  }

  private runGame(now: number) {
    for (const { id } of this.players) {
      const isSilent = now - (this.seen.get(id) ?? now) > TIMEOUT;
      if (id !== this.uid && isSilent) this.removePlayer(id);
    }
    if (!this.game) return;

    let left = Math.min(now - this.updatedAt, MAX_CATCH_UP);
    this.updatedAt = now;
    for (; left > 0; left -= STEP) update(this.game, Math.min(left, STEP));

    if (now >= this.nextSync) {
      this.nextSync = now + SYNC_EVERY;
      this.sync(this.game, now);
    }
  }

  // Messages ------------------------------------------------------------------

  private sendStart(game: Game) {
    // The entities follow in the first sync
    const { players } = this;
    this.send({ t: 'start', players, game: { ...game, entities: [] } });
    this.nextSync = 0;
    this.nextRefresh = 0;
  }

  private sync(game: Game, now: number) {
    const isRefresh = now >= this.nextRefresh;
    if (isRefresh) {
      this.nextRefresh = now + REFRESH_EVERY;
      this.sent.clear();
    }

    const ids = game.entities.map((e) => e.id);
    const alive = new Set(ids);
    let isMissing = false;
    this.sent.forEach((_, id) => {
      if (alive.has(id)) return;
      this.sent.delete(id);
      isMissing = true;
    });

    const rows = game.entities.map(toRow).filter((row) => {
      const text = JSON.stringify(row);
      if (this.sent.get(row[0]) === text) return false;
      this.sent.set(row[0], text);
      return true;
    });
    for (let i = 0; i < rows.length; i += ROWS_PER_MESSAGE) {
      this.send({ t: 'rows', rows: rows.slice(i, i + ROWS_PER_MESSAGE) });
    }

    const shots = game.shots.filter((shot) => !this.sentShots.has(shot));
    shots.forEach((shot) => this.sentShots.add(shot));
    this.send({
      t: 'sync',
      time: game.time,
      winner: game.winner,
      sides: game.sides,
      gifts: game.gifts,
      shots,
      ids: isRefresh || isMissing ? ids : undefined,
      nodes: isRefresh ? game.nodes.map((node) => node.id) : undefined,
    });
  }

  private receive({ room, from, name, data }: RelayMessage) {
    // The same user in another tab
    if (from === this.uid) return;
    if (room === LOBBIES && data.t === 'open') {
      this.lobbies.set(String(data.room), {
        room: String(data.room),
        host: from,
        name,
        players: Number(data.players),
        seen: seconds(),
      });
    }
    if (room === this.room) {
      if (this.isHost) this.receiveAsHost(from, name, data);
      else if (from === this.host) this.receiveAsGuest(data);
    }
    this.tick();
  }

  private receiveAsHost(from: number, name: string, data: Data) {
    const side = this.players.findIndex((player) => player.id === from);
    this.seen.set(from, seconds());
    switch (data.t) {
      case 'join':
        if (side >= 0) {
          if (this.game && !data.started) this.sendStart(this.game);
        } else if (this.game || this.players.length >= MAX_PLAYERS) {
          this.send({ t: 'full', to: from });
        } else {
          this.addPlayer(from, name);
        }
        break;
      case 'pick':
        if (FACTION_IDS.includes(data.faction as FactionId)) {
          this.setFaction(from, data.faction as FactionId);
        }
        break;
      case 'act':
        if (this.game && side >= 0 && isAction(data.action as Action)) {
          perform(this.game, side, data.action as Action);
        }
        break;
      case 'left':
        this.removePlayer(from);
        break;
      case 'bye':
        // During a game it can be a short loss of connection
        if (!this.game) this.removePlayer(from);
        break;
    }
  }

  private receiveAsGuest(data: Data) {
    this.seen.set(this.host, seconds());
    switch (data.t) {
      case 'players':
        this.players = data.players as Player[];
        break;
      case 'full':
        if (data.to === this.uid) {
          this.leave('Lobbyen er full, eller spillet har startet.');
        }
        break;
      case 'closed':
        // Let everyone see who won
        if ((this.game?.winner ?? null) === null) {
          this.leave('Verten avsluttet spillet.');
        }
        break;
      case 'start':
        if (this.game) break;
        this.players = data.players as Player[];
        this.game = data.game as Game;
        this.targets.clear();
        break;
      case 'rows':
        if (this.game) this.applyRows(this.game, data.rows as Row[]);
        break;
      case 'sync':
        if (this.game) this.applySync(this.game, data);
        break;
    }
  }

  private applyRows(game: Game, rows: Row[]) {
    for (const row of rows) {
      const entity = fromRow(row);
      const existing = find(game.entities, entity.id);
      this.targets.set(entity.id, { x: entity.x, y: entity.y });
      if (existing) {
        // It walks to the new position instead of jumping there
        const { x, y } = existing;
        Object.assign(existing, entity, { x, y });
      } else {
        game.entities.push(entity);
      }
    }
  }

  private applySync(game: Game, data: Data) {
    game.time = data.time as number;
    game.winner = data.winner as Game['winner'];
    game.sides = data.sides as Game['sides'];
    game.gifts = data.gifts as Vec[];
    game.shots.push(...(data.shots as Shot[]));
    if (data.ids) {
      const ids = new Set(data.ids as number[]);
      game.entities = game.entities.filter((e) => ids.has(e.id));
      for (const id of this.targets.keys()) {
        if (!ids.has(id)) this.targets.delete(id);
      }
    }
    if (data.nodes) {
      const nodes = new Set(data.nodes as number[]);
      game.nodes = game.nodes.filter((node) => nodes.has(node.id));
    }

    const side = this.players.findIndex((player) => player.id === this.uid);
    if (this.match || !getBase(game, side)) return;
    this.match = {
      mode: 'guest',
      game,
      side,
      act: (action) => this.send({ t: 'act', action }),
      update: (dt) => this.animate(game, dt),
    };
  }

  /** Keeps everything moving until the next message from the host */
  private animate(game: Game, dt: number) {
    game.time += dt;
    ageShots(game, dt);
    const part = Math.min(1, dt * 12);
    for (const e of game.entities) {
      const target = this.targets.get(e.id);
      if (!target) continue;
      e.x += (target.x - e.x) * part;
      e.y += (target.y - e.y) * part;
    }
  }
}
