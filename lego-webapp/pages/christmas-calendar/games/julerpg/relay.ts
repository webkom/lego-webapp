import { appConfig } from '~/utils/appConfig';

export type RelayMessage = {
  room: string;
  from: number;
  name: string;
  data: { t: string; [key: string]: unknown };
};

export class Relay {
  private socket: WebSocket | null = null;
  private rooms = new Set<string>();
  private closed = false;
  onMessage: (message: RelayMessage) => void = () => {};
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
        this.onMessage(JSON.parse(event.data));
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

  send(room: string, data: { t: string; [key: string]: unknown }) {
    this.raw({ t: 'send', room, data });
  }

  close() {
    this.closed = true;
    this.socket?.close();
  }
}
