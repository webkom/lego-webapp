import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_TITLE,
  NO_NAME,
  nextUnread,
  readMailbag,
  receivedBy,
  unseenRead,
} from './mailbag';
import { PostOffice } from './postOffice';
import type { ServerState } from '../engine/relay';

const NONE: ReadonlySet<string> = new Set();

type Shared = ServerState['shared'];

const TEXT = 'God jul og godt nytt år til deg!';
const DRAFT = {
  title: '  Hei,   du!  ',
  text: TEXT,
  name: '',
  stamp: 'nisse',
  border: 'bla',
} as const;
const letter = (from: number, id: string, at: number, text = TEXT) => ({
  from,
  name: `bruker${from}`,
  value: { t: 'brev', id, text, stamp: 'gran', name: '', at },
});
const mark = (from: number, id: string) => ({
  from,
  name: `bruker${from}`,
  value: { t: 'lest', id },
});

describe('mailbag', () => {
  it('gives out the newest unread letter, and never your own', () => {
    const letters = readMailbag({
      'julebrev-1': [letter(1, 'a', 10), mark(9, 'a')],
      'julebrev-2': [letter(2, 'b', 20)],
      'julebrev-3': [letter(3, 'c', 30)],
    });
    expect(nextUnread(letters, 5)?.id).toBe('c');
    expect(nextUnread(letters, 3)?.id).toBe('b');
    const unseen = (...seen: string[]) =>
      unseenRead(letters, 5, new Set(seen)).map((l) => l.id);
    expect(unseen()).toEqual(['a']);
    expect(unseen('a')).toEqual([]);
  });

  it('lets the first mark win, and ignores the writer opening their own', () => {
    const letters = readMailbag({
      'julebrev-1': [
        letter(1, 'a', 10),
        mark(1, 'a'),
        mark(7, 'a'),
        mark(8, 'a'),
      ],
    });
    expect(receivedBy(letters, 7)?.id).toBe('a');
    expect(receivedBy(letters, 8)).toBeUndefined();
  });

  it('ignores letters in the name of others, broken ones and other games', () => {
    const letters = readMailbag({
      'julebrev-1': [
        letter(2, 'falskt', 10),
        letter(1, 'kort', 10, 'hei'),
        { from: 1, name: 'x', value: null },
        letter(1, 'a', 10),
        letter(1, 'a', 10),
      ],
      'pepperkakepixel-1': [letter(1, 'x', 10)],
    });
    expect(letters.map((l) => l.id)).toEqual(['a']);
  });

  it('reads letters from before they had a title and a color', () => {
    const [old] = readMailbag({ 'julebrev-1': [letter(1, 'a', 10)] });
    expect(old).toMatchObject({ title: DEFAULT_TITLE, border: 'jul' });
  });

  it('does not let a clock that is ahead stay on top', () => {
    const letters = readMailbag({ 'julebrev-1': [letter(1, 'a', 9e15)] }, 100);
    expect(letters[0].at).toBe(100);
  });
});

/** Works like RelayConsumer in lego, and can lose writes the same way */
const server = { shared: {} as Shared, lose: 0 };

class FakeSocket {
  static OPEN = 1;
  readyState = 0;
  onopen = () => {};
  onclose = () => {};
  onmessage: (event: { data: string }) => void = () => {};
  private uid: number;

  constructor(url: string) {
    this.uid = Number(new URL(url).searchParams.get('jwt'));
    setTimeout(() => {
      this.readyState = 1;
      this.onopen();
    }, 1);
  }

  send(text: string) {
    const message = JSON.parse(text);
    setTimeout(() => {
      if (message.t === 'push') {
        if (server.lose > 0) {
          server.lose -= 1;
          return;
        }
        const entry = {
          from: this.uid,
          name: `bruker${this.uid}`,
          value: message.value,
        };
        server.shared = {
          ...server.shared,
          [message.key]: [...(server.shared[message.key] ?? []), entry],
        };
      }
      if (message.t === 'get') {
        const data = JSON.stringify({
          t: 'state',
          user: null,
          shared: server.shared,
        });
        setTimeout(() => this.onmessage({ data }), 1);
      }
    }, 5);
  }

  close() {
    this.readyState = 3;
  }
}

describe('PostOffice', () => {
  const open: PostOffice[] = [];
  const visit = (uid: number) => {
    const office = new PostOffice(String(uid), uid);
    open.push(office);
    return office;
  };

  beforeEach(() => {
    server.shared = {};
    server.lose = 0;
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeSocket);
  });

  afterEach(() => {
    open.splice(0).forEach((office) => office.close());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const run = async <T>(promise: Promise<T>) => {
    await vi.advanceTimersByTimeAsync(10_000);
    return promise;
  };

  it('gives different letters to people who open at the same time', async () => {
    server.shared = {
      'julebrev-1': [letter(1, 'a', 10)],
      'julebrev-2': [letter(2, 'b', 20)],
      'julebrev-3': [letter(3, 'c', 30)],
    };
    const offices = [11, 12, 13].map(visit);
    await vi.advanceTimersByTimeAsync(50);
    const got = await run(Promise.all(offices.map((o) => o.receive(NONE))));
    expect(got.map((l) => l?.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('gives the same letter back, and a read one when none are left', async () => {
    server.shared = { 'julebrev-1': [letter(1, 'a', 10)] };
    const first = visit(11);
    const second = visit(12);
    await vi.advanceTimersByTimeAsync(50);
    expect((await run(first.receive(NONE)))?.id).toBe('a');
    expect((await run(first.receive(NONE)))?.id).toBe('a');
    expect((await run(second.receive(NONE)))?.id).toBe('a');
    expect(second.received).toBeUndefined();
    expect(await run(second.receive(new Set(['a'])))).toBeUndefined();
    expect(await run(second.draw(new Set(['a'])))).toBeUndefined();
  });

  it('sends a letter again if the cache lost it, but only once', async () => {
    const office = visit(11);
    await vi.advanceTimersByTimeAsync(50);
    server.lose = 2;

    expect(await run(office.send('x', DRAFT))).toBe(true);
    expect(server.shared['julebrev-11']).toHaveLength(1);
    expect(office.written).toHaveLength(1);
    expect(office.written[0]).toMatchObject({
      title: 'Hei, du!',
      name: NO_NAME,
      border: 'bla',
      username: 'bruker11',
    });
  });

  it('says so when a letter could not be sent', async () => {
    const office = visit(11);
    await vi.advanceTimersByTimeAsync(50);
    server.lose = 99;

    expect(await run(office.send('x', DRAFT))).toBe(false);
  });
});
