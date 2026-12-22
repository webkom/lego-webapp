import { appConfig } from '~/utils/appConfig';

export type RelayMessage = {
  room: string;
  from: number;
  name: string;
  data: { t: string; [key: string]: unknown };
};

export type ServerState = {
  t: 'state';
  user: unknown;
  shared: Record<string, { from: number; name: string; value: unknown }[]>;
};

/** An ordered list of what every player has tried to do. The server sets the id, time and user */
export type ActionLog = {
  t: 'log';
  game: string;
  now: number;
  more: boolean;
  entries: [id: string, uid: number, name: string, action: unknown][];
};

export class Relay {
  private socket: WebSocket | null = null;
  private rooms = new Set<string>();
  private closed = false;
  onMessage: (message: RelayMessage) => void = () => {};
  onServer: (state: ServerState) => void = () => {};
  onLog: (log: ActionLog) => void = () => {};
  onStatus: (connected: boolean) => void = () => {};

  constructor(private jwt: string) {
    this.open();
  }

  private open() {
    const socket = new WebSocket(
      `${appConfig.wsServerUrl}/game/?jwt=${encodeURIComponent(this.jwt)}`,
    );
    socket.onopen = () => {
      this.onStatus(true);
      this.rooms.forEach((room) => this.raw({ t: 'join', room }));
    };
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.t === 'state') this.onServer(message);
        else if (message.t === 'log') this.onLog(message);
        else this.onMessage(message);
      } catch {
        return;
      }
    };
    socket.onclose = () => {
      this.onStatus(false);
      if (!this.closed) window.setTimeout(() => this.open(), 2000);
    };
    this.socket = socket;
  }

  get connected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  get() {
    this.raw({ t: 'get' });
  }

  set(value: unknown) {
    this.raw({ t: 'set', value });
  }

  push(key: string, value: unknown) {
    this.raw({ t: 'push', key, value });
  }

  act(game: string, action: unknown) {
    this.raw({ t: 'act', game, action });
  }

  getLog(game: string, after: string | null) {
    this.raw({ t: 'log', game, after });
  }

  private raw(payload: object) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(payload));
    }
  }

  join(room: string) {
    this.rooms.add(room);
    this.raw({ t: 'join', room });
  }

  leave(room: string) {
    this.rooms.delete(room);
    this.raw({ t: 'leave', room });
  }

  leaveAll() {
    [...this.rooms].forEach((room) => this.leave(room));
  }

  send(room: string, data: { t: string; [key: string]: unknown }) {
    this.raw({ t: 'send', room, data });
  }

  close() {
    this.closed = true;
    this.socket?.close();
  }
}
