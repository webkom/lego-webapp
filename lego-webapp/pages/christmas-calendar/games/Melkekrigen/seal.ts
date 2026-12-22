const MAX_AGE_MS = 60_000;
const BLOCK = 32;
const HEAD = 8;
const TAIL = 8;
const MASK = [0x5bd1e995, 0x2c1b3c6d, 0x297a2d39, 0x1b56c4e9];

const mix = (hash: number, value: number) => {
  let h = Math.imul(hash ^ value, MASK[0]);
  h = Math.imul(h ^ (h >>> 15), MASK[1]);
  h = Math.imul(h ^ (h >>> 12), MASK[2]);
  return (h ^ (h >>> 15)) >>> 0;
};

/** One hidden byte after the other, different for every player and every action */
const stream = (uid: number, head: Uint8Array) => {
  let state = head.reduce(mix, mix(MASK[3], uid));
  let step = 0;
  return () => {
    state = mix(state, ++step);
    return state & 255;
  };
};

const signature = (uid: number, bytes: Uint8Array) => {
  const a = bytes.reduce(mix, mix(MASK[2], uid));
  const b = bytes.reduceRight(mix, mix(MASK[1], a));
  return [a, b].flatMap((n) => [n >>> 24, n >>> 16, n >>> 8, n]);
};

const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

/** Packs an action so that only this player can use it, once, right now */
export const seal = (uid: number, now: number, action: unknown) => {
  const json = new TextEncoder().encode(JSON.stringify(action));
  const size = Math.ceil((json.length + 4) / BLOCK) * BLOCK;
  const bytes = crypto.getRandomValues(new Uint8Array(HEAD + size + TAIL));
  const view = new DataView(bytes.buffer);
  view.setUint32(HEAD, Math.floor(now / 1000));
  bytes.fill(32, HEAD + 4, HEAD + size);
  bytes.set(json, HEAD + 4);
  bytes.set(signature(uid, bytes.subarray(0, HEAD + size)), HEAD + size);
  const next = stream(uid, bytes.subarray(0, HEAD));
  for (let i = HEAD; i < bytes.length; i++) bytes[i] ^= next();
  return toText(bytes);
};

/** The action, or null if it is changed, too old or made by someone else */
export const unseal = (uid: number, at: number, sealed: unknown) => {
  if (typeof sealed !== 'string') return null;
  try {
    const bytes = Uint8Array.from(atob(sealed), (c) => c.charCodeAt(0));
    if (bytes.length < HEAD + BLOCK + TAIL || toText(bytes) !== sealed) {
      return null;
    }
    const next = stream(uid, bytes.subarray(0, HEAD));
    for (let i = HEAD; i < bytes.length; i++) bytes[i] ^= next();
    const end = bytes.length - TAIL;
    const right = Uint8Array.from(signature(uid, bytes.subarray(0, end)));
    if (right.some((byte, i) => byte !== bytes[end + i])) return null;
    const made = new DataView(bytes.buffer).getUint32(HEAD) * 1000;
    if (Math.abs(at - made) > MAX_AGE_MS) return null;
    const action: unknown = JSON.parse(
      new TextDecoder().decode(bytes.subarray(HEAD + 4, end)),
    );
    return { action, id: `${uid}:${bytes.subarray(0, HEAD).join('.')}` };
  } catch {
    return null;
  }
};

const scramble = (words: Uint32Array) => {
  let state = mix(MASK[1], words[0]) | 1;
  for (let i = 1; i < words.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    words[i] ^= Math.imul(state, MASK[0]);
  }
};

/** Keeps something out of sight in memory. Fast enough for the whole world twice a second */
export const hide = (value: unknown) => {
  const json = new TextEncoder().encode(JSON.stringify(value));
  const words = new Uint32Array(2 + Math.ceil(json.length / 4));
  crypto.getRandomValues(words.subarray(0, 1));
  words[1] = json.length;
  new Uint8Array(words.buffer).set(json, 8);
  scramble(words);
  return words;
};

export const show = (hidden: Uint32Array): unknown => {
  const words = hidden.slice();
  scramble(words);
  return JSON.parse(
    new TextDecoder().decode(new Uint8Array(words.buffer, 8, words[1])),
  );
};

export const hideText = (value: unknown) =>
  btoa(
    new Uint8Array(hide(value).buffer).reduce(
      (text, byte) => text + String.fromCharCode(byte),
      '',
    ),
  );

export const showText = (text: string) =>
  show(
    new Uint32Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer),
  );
