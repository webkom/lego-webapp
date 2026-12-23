import { pick } from '../engine/math';
import { Relay } from '../engine/relay';
import {
  anyUnread,
  cleanDraft,
  keyOf,
  nextUnread,
  readMailbag,
  receivedBy,
  unseenRead,
  writtenBy,
} from './mailbag';
import type { Draft, Letter, LetterValue, MarkValue } from './mailbag';

const ROOM = 'julebrev';
const ATTEMPTS = 8;
const REPLY_TIMEOUT_MS = 5_000;
const RECHECK_MS = 1_500;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Random, so those who collided don't do it again */
const pause = () => wait(200 + Math.random() * 500);

/**
 * Delivers the letters through the relay the other games use, so they only
 * live in Redis and never in the database.
 *
 * The relay reads the cache, adds one entry and writes it all back. If two
 * people do that at the same moment, one of the entries is lost. That is why
 * everything here is sent, looked up again, and sent once more if it is gone.
 */
export class PostOffice {
  letters: Letter[] = [];
  synced = false;
  connected = false;
  onChange: () => void = () => {};
  private relay: Relay;
  private waiting: ((arrived: boolean) => void)[] = [];
  private closed = false;

  constructor(
    token: string,
    private uid: number,
  ) {
    this.relay = new Relay(token);
    this.relay.onStatus = (connected) => {
      this.connected = connected;
      if (connected) {
        this.relay.join(ROOM);
        this.refresh();
      }
      this.onChange();
    };
    this.relay.onServer = ({ shared }) => {
      this.letters = readMailbag(shared);
      this.synced = true;
      this.waiting.shift()?.(true);
      this.onChange();
    };
    this.relay.onMessage = ({ room, data }) => {
      // Only those who are still without a letter need to know about new ones
      if (room === ROOM && data.t === 'brev' && !this.received) this.refresh();
    };
  }

  get received() {
    return receivedBy(this.letters, this.uid);
  }

  get written() {
    return writtenBy(this.letters, this.uid);
  }

  get unread() {
    return nextUnread(this.letters, this.uid);
  }

  close() {
    this.closed = true;
    this.relay.close();
  }

  /** Looks up the letters again. Resolves to whether there was an answer */
  private refresh() {
    return new Promise<boolean>((resolve) => {
      if (!this.relay.connected) {
        resolve(false);
        return;
      }
      const done = (arrived: boolean) => {
        window.clearTimeout(timer);
        this.waiting = this.waiting.filter((w) => w !== done);
        resolve(arrived);
      };
      const timer = window.setTimeout(() => done(false), REPLY_TIMEOUT_MS);
      this.waiting.push(done);
      this.relay.get();
    });
  }

  /** Puts something in a list, and makes sure it is still there afterwards */
  private async deliver(
    owner: number,
    value: LetterValue | MarkValue,
    arrived: () => boolean,
  ) {
    for (let i = 0; i < ATTEMPTS && !this.closed; i++) {
      this.relay.push(keyOf(owner), value);
      await this.refresh();
      const there = arrived();
      await pause();
      if (!there) continue;
      // It can be overwritten right after it arrived, so it has to last
      if ((await this.refresh()) && arrived()) {
        this.recheck(owner, value, arrived);
        return true;
      }
    }
    return false;
  }

  /** Someone else's write can still have been on its way, so look once more */
  private async recheck(
    owner: number,
    value: LetterValue | MarkValue,
    arrived: () => boolean,
  ) {
    await wait(RECHECK_MS);
    if (this.closed || !(await this.refresh()) || arrived()) return;
    this.relay.push(keyOf(owner), value);
    this.refresh();
  }

  /**
   * A letter of your own: the newest unread one, which is then marked as read.
   * If they are all read you get a random one you haven't seen, or nothing.
   */
  async receive(seen: ReadonlySet<string>): Promise<Letter | undefined> {
    await this.refresh();
    for (let i = 0; i < ATTEMPTS; i++) {
      if (this.received) return this.received;
      // The newest one, but after a collision everyone has to spread out
      const letter = i ? anyUnread(this.letters, this.uid) : this.unread;
      if (!letter) break;
      const find = () => this.letters.find((l) => l.id === letter.id);
      await this.deliver(
        letter.from,
        { t: 'lest', id: letter.id },
        () => (find()?.reader ?? null) !== null,
      );
      if (find()?.reader === this.uid) return find();
      // Someone else was first, so try the next one
    }
    return pick(this.unseen(seen));
  }

  /** A random letter that others have read, but not you */
  async draw(seen: ReadonlySet<string>): Promise<Letter | undefined> {
    await this.refresh();
    return pick(this.unseen(seen));
  }

  unseen(seen: ReadonlySet<string>) {
    return unseenRead(this.letters, this.uid, seen);
  }

  /** Whether anyone but you has written a letter */
  get hasPost() {
    return this.letters.some((l) => l.from !== this.uid);
  }

  /** Resolves to whether the letter arrived */
  async send(id: string, draft: Draft) {
    const value: LetterValue = {
      t: 'brev',
      id,
      ...cleanDraft(draft),
      at: Date.now(),
    };
    const arrived = await this.deliver(this.uid, value, () =>
      this.letters.some((l) => l.id === id),
    );
    if (arrived) this.relay.send(ROOM, { t: 'brev' });
    return arrived;
  }
}
