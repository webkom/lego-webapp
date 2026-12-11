import { distance } from '../engine/math';
import { Relay } from '../engine/relay';
import { STATS } from './data';
import { GIFT_GOLD, find, hurt, newGame, perform, update } from './game';
import { LEADER_IDS } from './leaders';
import type { Kind, Resource, Side } from './data';
import type { Entity, Game, Gift, Peer, Shot } from './game';
import type { LeaderId } from './leaders';
import type { Match } from './match';
import type { Vec } from '../engine/math';
import type { RelayMessage } from '../engine/relay';

export const MAX_PLAYERS = 4;

const LOBBIES = 'julerts-lobbies';
const HEARTBEAT_EVERY = 2;
/** How often a player looks for changes on their side to tell the others */
const SEND_EVERY = 0.2;
/** Wood and gold taken are not urgent, so they wait for other news */
const TAKES_EVERY = 2;
/** How often all of a side is sent again, in case a message was lost */
const REFRESH_EVERY = 5;
/** How far a unit may get from where the others think it is */
const DRIFT = 8;
/** How long the units of a quiet player keep going on the others' screens */
const MAX_GUESS = 3.5;
const LOBBY_TTL = 4;
const TIMEOUT = 15;
const STEP = 0.05;
const MAX_CATCH_UP = 1.5;
/** Each player numbers their new entities in their own range */
const ID_RANGE = 1_000_000;
/** The server drops messages that are too long */
const ROWS_PER_MESSAGE = 150;

type Player = { id: number; name: string; leader: LeaderId };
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

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Everything about an entity except where it is */
const describe = (e: Entity) =>
  [
    e.kind,
    Math.ceil(e.hp),
    e.complete,
    // Enough to draw how full an elf is, without news for every bit gathered
    Math.ceil(e.load / 5) * 5,
    e.cargo,
    e.order?.type === 'build' ? e.order.target : null,
    e.completedAt ?? null,
    e.slowedUntil ?? null,
  ] as const;

/** What the others need to draw an entity, and to move it themselves */
const toRow = (e: Entity, velocity: Vec) =>
  [
    e.id,
    Math.round(e.x),
    Math.round(e.y),
    velocity.x,
    velocity.y,
    ...describe(e),
  ] as const;

type Row = ReturnType<typeof toRow>;

/** What the others last heard about an own entity */
type Told = Vec & { vx: number; vy: number; at: number; description: string };

/** How another player's unit moves on this screen between their messages */
type Motion = { vx: number; vy: number; ox: number; oy: number };

const still = (): Motion => ({ vx: 0, vy: 0, ox: 0, oy: 0 });

const emptyOutbox = () => ({
  hits: [] as [number, number, number][],
  takes: new Map<number, number>(),
  gifts: [] as Gift[],
  claims: [] as number[],
  taken: [] as [number, Side][],
});

/**
 * Lobbies and games against other players. The one who made the lobby decides
 * who plays, but in the game everyone runs their own side, like in the RPG.
 * Players only tell each other what changed: units that walk straight on are
 * moved by everyone, and damage is sent to the owner, who decides what dies.
 * Gifts can only go to one player, so the player with the lowest id decides
 */
export class Session {
  lobbies = new Map<string, Lobby>();
  room: string | null = null;
  players: Player[] = [];
  match: Match | null = null;
  connected = false;
  notice = '';
  /** Milliseconds to the player who decides about gifts and back */
  ping: number | null = null;

  private relay: Relay;
  private timer: number;
  private host = 0;
  private seen = new Map<number, number>();
  /** Players who left the game or lost contact */
  private gone = new Set<number>();
  private nextHeartbeat = 0;

  private game: Game | null = null;
  private side = -1;
  private peer: Peer | null = null;
  private updatedAt = 0;
  private nextSend = 0;
  private nextRefresh = 0;
  private nextTakes = 0;
  private lastSendAt = 0;
  private told = new Map<number, Told>();
  private toldSide = '';
  private lastPositions = new Map<number, Vec>();
  private motion = new Map<number, Motion>();
  private sentShots = new WeakSet<Shot>();
  /** Waiting to be sent with the next message */
  private outbox = emptyOutbox();
  private claimed = new Set<number>();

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

  /** The player with the lowest id who is still here decides about gifts */
  private get isJudge() {
    const ids = this.players
      .map((player) => player.id)
      .filter((id) => !this.gone.has(id));
    return Math.min(...ids) === this.uid;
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
      // Once the game has started, it goes on without whoever leaves
      this.send({ t: this.isHost && !this.game ? 'closed' : 'left' });
      this.relay.leave(this.room);
    }
    this.room = null;
    this.host = 0;
    this.players = [];
    this.gone.clear();
    this.match = null;
    this.game = null;
    this.peer = null;
    this.ping = null;
    this.notice = notice;
  }

  pickLeader(leader: LeaderId) {
    if (this.isHost) this.setLeader(this.uid, leader);
    else this.send({ t: 'pick', leader });
  }

  start() {
    if (!this.isHost || this.game || this.players.length < 2) return;
    const game = newGame(this.players.map((player) => player.leader));
    this.send({ t: 'start', players: this.players, game });
    this.begin(game);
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
    // A leader nobody has yet, though anyone may pick the same later
    const leader =
      LEADER_IDS.find(
        (option) => !this.players.some((player) => player.leader === option),
      ) ?? LEADER_IDS[0];
    this.players.push({ id, name, leader });
    this.nextHeartbeat = 0;
  }

  private setLeader(id: number, leader: LeaderId) {
    const player = find(this.players, id);
    if (!player || this.game) return;
    player.leader = leader;
    this.nextHeartbeat = 0;
  }

  private removePlayer(id: number) {
    if (!this.game) {
      this.players = this.players.filter((player) => player.id !== id);
      this.nextHeartbeat = 0;
      return;
    }
    // Everything they had is gone, so their side is out of the game
    this.gone.add(id);
    const side = this.players.findIndex((player) => player.id === id);
    this.game.entities = this.game.entities.filter((e) => e.side !== side);
  }

  // The game ------------------------------------------------------------------

  private begin(game: Game) {
    const side = this.players.findIndex((player) => player.id === this.uid);
    if (side < 0) return;
    this.game = game;
    this.side = side;
    game.nextId = (side + 1) * ID_RANGE;
    this.updatedAt = seconds();
    this.nextSend = 0;
    this.nextRefresh = 0;
    this.told.clear();
    this.toldSide = '';
    this.lastPositions.clear();
    this.motion.clear();
    this.claimed.clear();
    this.outbox = emptyOutbox();
    for (const e of game.entities) this.motion.set(e.id, still());
    for (const player of this.players) this.seen.set(player.id, seconds());

    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const session = this;
    this.peer = {
      side,
      get dropsGifts() {
        return session.isJudge;
      },
      hurt: (target, damage, slows) =>
        this.outbox.hits.push([target.id, damage, slows ? 1 : 0]),
      take: (node, amount) =>
        this.outbox.takes.set(
          node.id,
          (this.outbox.takes.get(node.id) ?? 0) + amount,
        ),
      drop: (gift) => this.outbox.gifts.push(gift),
      claim: (gift) => this.claim(gift),
    };
    this.match = {
      mode: 'online',
      game,
      side,
      act: (action) => perform(game, side, action),
      update: () => this.tick(),
      ping: () => this.ping,
    };
  }

  /** The judge takes gifts at once, the others ask the judge */
  private claim(gift: Gift) {
    if (this.isJudge) {
      this.outbox.taken.push([gift.id, this.side]);
      return true;
    }
    if (!this.claimed.has(gift.id)) {
      this.claimed.add(gift.id);
      this.outbox.claims.push(gift.id);
    }
    return false;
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
    if (this.game) {
      for (const player of this.players) {
        const isSilent = now - (this.seen.get(player.id) ?? now) > TIMEOUT;
        if (player.id !== this.uid && isSilent && !this.gone.has(player.id)) {
          this.removePlayer(player.id);
        }
      }
      this.runGame(this.game, now);
    } else if (
      !this.isHost &&
      now - (this.seen.get(this.host) ?? 0) > TIMEOUT
    ) {
      this.leave('Mistet kontakten med verten.');
    }
  }

  private heartbeat() {
    const at = performance.now();
    this.send({ t: 'join', started: this.game !== null, at });
    // The list of players only matters before the game
    if (!this.isHost || this.game) return;
    this.send({ t: 'players', players: this.players });
    this.relay.send(LOBBIES, {
      t: 'open',
      room: this.room,
      players: this.players.length,
    });
  }

  private runGame(game: Game, now: number) {
    let left = Math.min(now - this.updatedAt, MAX_CATCH_UP);
    this.updatedAt = now;
    for (; left > 0; left -= STEP) {
      const dt = Math.min(left, STEP);
      this.moveOthers(game, dt, now);
      if (this.peer) update(game, dt, this.peer);
    }
    // Also after the game is over, so the others hear about the last changes
    if (now >= this.nextSend) {
      this.nextSend = now + SEND_EVERY;
      this.tell(game, now);
    }
  }

  /** Units of the others keep going the way they went, and glide back on track */
  private moveOthers(game: Game, dt: number, now: number) {
    const part = Math.min(1, dt * 8);
    for (const e of game.entities) {
      const motion = this.motion.get(e.id);
      if (e.side === this.side || !motion) continue;
      const owner = this.players[e.side]?.id ?? 0;
      const isQuiet = now - (this.seen.get(owner) ?? 0) > MAX_GUESS;
      const dx = motion.ox * part;
      const dy = motion.oy * part;
      motion.ox -= dx;
      motion.oy -= dy;
      e.x += dx + (isQuiet ? 0 : motion.vx * dt);
      e.y += dy + (isQuiet ? 0 : motion.vy * dt);
    }
  }

  // Telling the others --------------------------------------------------------

  /** Sends only what the others could not have guessed */
  private tell(game: Game, now: number) {
    const isFull = now >= this.nextRefresh;
    if (isFull) this.nextRefresh = now + REFRESH_EVERY;
    const elapsed = now - this.lastSendAt;
    this.lastSendAt = now;

    const own = game.entities.filter((e) => e.side === this.side);
    const ids = new Set(own.map((e) => e.id));
    const removed = [...this.told.keys()].filter((id) => !ids.has(id));
    for (const id of removed) {
      this.told.delete(id);
      this.lastPositions.delete(id);
    }

    const rows: Row[] = [];
    for (const e of own) {
      const last = this.lastPositions.get(e.id);
      this.lastPositions.set(e.id, { x: e.x, y: e.y });
      const velocity =
        last && elapsed > 0 && elapsed < 1
          ? { x: (e.x - last.x) / elapsed, y: (e.y - last.y) / elapsed }
          : { x: 0, y: 0 };
      const description = JSON.stringify(describe(e));
      const told = this.told.get(e.id);
      const guess = told && {
        x: told.x + told.vx * (now - told.at),
        y: told.y + told.vy * (now - told.at),
      };
      const isOff = !guess || distance(e, guess) > DRIFT;
      if (isFull || isOff || told?.description !== description) {
        rows.push(toRow(e, velocity));
        this.told.set(e.id, {
          x: e.x,
          y: e.y,
          vx: velocity.x,
          vy: velocity.y,
          at: now,
          description,
        });
      }
    }

    const { grade, skills, advancedAt } = game.sides[this.side];
    const sideState = { grade, skills, advancedAt };
    const sideText = JSON.stringify(sideState);
    const isSideNew = sideText !== this.toldSide;
    this.toldSide = sideText;

    const shots = game.shots
      .filter((shot) => !this.sentShots.has(shot))
      .map((shot) => {
        this.sentShots.add(shot);
        const { from, to, heals } = shot;
        return [from.x, from.y, to.x, to.y, heals ? 1 : 0];
      });

    const { hits, takes, gifts, claims, taken } = this.outbox;
    this.outbox = { ...emptyOutbox(), takes };
    const message: Data = {
      t: 'state',
      ...(removed.length > 0 && { removed }),
      ...(isFull && { ids: [...ids] }),
      ...((isFull || isSideNew) && { side: sideState }),
      ...(shots.length > 0 && { shots }),
      ...(hits.length > 0 && { hits }),
      ...(gifts.length > 0 && { gifts }),
      ...(claims.length > 0 && { claims }),
      ...(taken.length > 0 && { taken }),
    };

    const hasNews = rows.length > 0 || Object.keys(message).length > 1;
    if (takes.size > 0 && (hasNews || now >= this.nextTakes)) {
      message.takes = [...takes];
      this.outbox.takes = new Map();
      this.nextTakes = now + TAKES_EVERY;
    }
    // Nothing happened that the others could not guess
    if (!hasNews && !message.takes) return;
    for (let i = ROWS_PER_MESSAGE; i < rows.length; i += ROWS_PER_MESSAGE) {
      this.send({ t: 'state', rows: rows.slice(i, i + ROWS_PER_MESSAGE) });
    }
    this.send({ ...message, rows: rows.slice(0, ROWS_PER_MESSAGE) });
  }

  // Hearing from the others ---------------------------------------------------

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
      this.seen.set(from, seconds());
      this.receiveInRoom(from, name, data);
    }
    this.tick();
  }

  private receiveInRoom(from: number, name: string, data: Data) {
    const side = this.players.findIndex((player) => player.id === from);
    switch (data.t) {
      case 'join':
        if (this.game && this.isJudge && side >= 0) {
          this.send({ t: 'pong', to: from, at: data.at });
        }
        if (!this.isHost) break;
        if (side >= 0) {
          if (this.game && !data.started) {
            this.send({ t: 'start', players: this.players, game: this.game });
          }
        } else if (this.game || this.players.length >= MAX_PLAYERS) {
          this.send({ t: 'full', to: from });
        } else {
          this.addPlayer(from, name);
        }
        break;
      case 'pong':
        if (data.to === this.uid && isNumber(data.at)) {
          this.ping = performance.now() - data.at;
        }
        break;
      case 'pick':
        if (this.isHost && LEADER_IDS.includes(data.leader as LeaderId)) {
          this.setLeader(from, data.leader as LeaderId);
        }
        break;
      case 'players':
        if (from === this.host && !this.game) {
          this.players = data.players as Player[];
        }
        break;
      case 'full':
        if (data.to === this.uid) {
          this.leave('Lobbyen er full, eller spillet har startet.');
        }
        break;
      case 'closed':
        if (from === this.host && !this.game) {
          this.leave('Verten avsluttet lobbyen.');
        }
        break;
      case 'start':
        if (from !== this.host || this.game) break;
        this.players = data.players as Player[];
        this.begin(data.game as Game);
        break;
      case 'left':
        this.removePlayer(from);
        break;
      case 'bye':
        // During a game it can be a short loss of connection
        if (!this.game && this.isHost) this.removePlayer(from);
        break;
      case 'state':
        if (this.game && side >= 0 && !this.gone.has(from)) {
          this.hear(this.game, side, data);
        }
        break;
    }
  }

  /** What another player tells about their side */
  private hear(game: Game, side: Side, data: Data) {
    for (const row of list(data.rows)) this.applyRow(game, side, row as Row);

    const removed = new Set(list(data.removed));
    const ids = Array.isArray(data.ids) ? new Set(data.ids) : null;
    game.entities = game.entities.filter(
      (e) => e.side !== side || (!removed.has(e.id) && (!ids || ids.has(e.id))),
    );

    if (data.side && typeof data.side === 'object') {
      const { grade, skills, advancedAt } = data.side as Record<
        string,
        unknown
      >;
      const state = game.sides[side];
      if (isNumber(grade)) state.grade = grade;
      state.skills = list(skills).filter(isNumber);
      state.advancedAt = isNumber(advancedAt) ? advancedAt : undefined;
    }

    for (const hit of list(data.hits)) {
      const [id, damage, slows] = hit as number[];
      const target = find(game.entities, id);
      if (target?.side === this.side && isNumber(damage)) {
        hurt(game, target, damage, slows === 1);
      }
    }

    // Everyone counts what everyone took, so the trees end up the same for all
    for (const take of list(data.takes)) {
      const [id, amount] = take as number[];
      const node = find(game.nodes, id);
      if (node && isNumber(amount)) node.amount -= amount;
    }

    for (const shot of list(data.shots)) {
      const [fx, fy, tx, ty, heals] = shot as number[];
      const received: Shot = {
        from: { x: fx, y: fy },
        to: { x: tx, y: ty },
        age: 0,
        heals: heals === 1,
      };
      this.sentShots.add(received);
      game.shots.push(received);
    }

    for (const gift of list(data.gifts) as Gift[]) {
      if (isNumber(gift?.id) && !find(game.gifts, gift.id)) {
        game.gifts.push({ id: gift.id, x: gift.x, y: gift.y });
      }
    }
    if (this.isJudge) {
      for (const id of list(data.claims)) {
        if (!isNumber(id) || !find(game.gifts, id)) continue;
        game.gifts = game.gifts.filter((gift) => gift.id !== id);
        this.outbox.taken.push([id, side]);
      }
    }
    for (const taken of list(data.taken)) {
      const [id, by] = taken as number[];
      if (!find(game.gifts, id)) continue;
      game.gifts = game.gifts.filter((gift) => gift.id !== id);
      if (by === this.side) game.sides[this.side].gold += GIFT_GOLD;
    }
  }

  private applyRow(game: Game, side: Side, row: Row) {
    const [id, x, y, vx, vy, kind, hp, complete, load, cargo, site] = row;
    if (!isNumber(id) || !isNumber(x) || !isNumber(y)) return;
    if (!Object.hasOwn(STATS, kind) || !isNumber(hp)) return;
    const details = {
      kind: kind as Kind,
      hp,
      complete: Boolean(complete),
      load: isNumber(load) ? load : 0,
      cargo: (cargo === 'gold' ? 'gold' : 'wood') as Resource,
      order: isNumber(site) ? { type: 'build' as const, target: site } : null,
      completedAt: isNumber(row[11]) ? row[11] : undefined,
      slowedUntil: isNumber(row[12]) ? row[12] : undefined,
    };
    const velocity = { vx: isNumber(vx) ? vx : 0, vy: isNumber(vy) ? vy : 0 };

    const existing = find(game.entities, id);
    if (existing && existing.side !== side) return;
    if (!existing) {
      game.entities.push({ id, side, x, y, cooldown: 0, ...details });
      this.motion.set(id, { ...velocity, ox: 0, oy: 0 });
      return;
    }
    Object.assign(existing, details);
    const motion = this.motion.get(id) ?? still();
    this.motion.set(id, motion);
    Object.assign(motion, velocity);
    // Far off means it was somewhere else entirely, so it jumps there
    if (distance(existing, { x, y }) > 120) {
      existing.x = x;
      existing.y = y;
      motion.ox = 0;
      motion.oy = 0;
    } else {
      motion.ox = x - existing.x;
      motion.oy = y - existing.y;
    }
  }
}
