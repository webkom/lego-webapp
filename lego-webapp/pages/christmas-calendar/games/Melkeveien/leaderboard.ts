import {
  BOSS_KINDS,
  MOBILE_WORLD_W,
  bossesRequiredByHeight,
  generateSeededWorldLayout,
} from './engine';
import type { GameWorld, Upgrades } from './types';

export const LB_ROOM = 'melkeveien';
export const LB_PREFIX = 'melkeveien-lb-';
export const LB_SHARDS = 8;

const WIRE_VERSION = 5;

export type LeaderboardEntry = {
  uid: number;
  name: string;
  height: number;
  bosses: number;
  duration: number;
};

/** Opaque base64url-encoded binary run token (masked + keyed MAC + seeded world proofs) */
export type LeaderboardPayload = string;

// Client-side pepper assembled from non-literal segments so it isn't a plain string in DevTools/Burp
const PEPPER_PARTS = [
  0x4d ^ 0x19,
  0x65 ^ 0x32,
  0x6c ^ 0x55,
  0x6b ^ 0x2a,
  0x76 ^ 0x41,
  0x32 ^ 0x67,
  0x36 ^ 0x13,
  0x7e ^ 0x29,
  0x91,
  0xc4,
  0x5b,
  0x3d,
];

const getPepper = (): Uint8Array => {
  const out = new Uint8Array(PEPPER_PARTS.length);
  for (let i = 0; i < PEPPER_PARTS.length; i++) {
    out[i] = (PEPPER_PARTS[i] ^ ((i * 37 + 11) & 0xff)) & 0xff;
  }
  return out;
};

/** 32-bit keyed mixing step (Murmur-style avalanche) */
const mix32 = (state: number, val: number): number => {
  let h = (state ^ val) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

/** Deterministic byte keystream from (pepper, uid, nonce) to mask the binary payload */
const maskBytes = (
  data: Uint8Array,
  uid: number,
  nonce: number,
): Uint8Array => {
  const pepper = getPepper();
  let s = mix32(0x9e3779b9, uid);
  s = mix32(s, nonce);
  for (let i = 0; i < pepper.length; i++) {
    s = mix32(s, pepper[i]);
  }

  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    s = mix32(s, i + 0x517cc1b7);
    out[i] = data[i] ^ ((s >>> ((i & 3) * 8)) & 0xff);
  }
  return out;
};

/** 64-bit keyed MAC (two independent 32-bit states) over (pepper, uid, nonce, plaintext) */
const computeMac = (
  plain: Uint8Array,
  uid: number,
  nonce: number,
): [number, number] => {
  const pepper = getPepper();
  let h1 = mix32(0x811c9dc5, uid);
  let h2 = mix32(0x27d4eb2d, nonce ^ Math.imul(uid, 0x45d9f3b));
  h1 = mix32(h1, nonce);
  h2 = mix32(h2, uid);
  for (let i = 0; i < pepper.length; i++) {
    h1 = mix32(h1, pepper[i] + i * 17);
    h2 = mix32(h2, pepper[pepper.length - 1 - i] + i * 31);
  }
  for (let i = 0; i < plain.length; i++) {
    h1 = mix32(h1, plain[i] + (i << 8));
    h2 = mix32(h2, (plain[i] ^ 0xa5) + (i << 4));
  }
  const f1 = mix32(h1, h2 ^ plain.length);
  const f2 = mix32(h2, f1 ^ uid);
  return [f1, f2];
};

const toBase64Url = (bytes: Uint8Array): string => {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (str: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9_-]{24,320}$/.test(str)) return null;
  try {
    const pad = (4 - (str.length % 4)) % 4;
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
};

const writeU16 = (buf: Uint8Array, off: number, val: number) => {
  const v = Math.max(0, Math.min(0xffff, Math.round(val)));
  buf[off] = (v >>> 8) & 0xff;
  buf[off + 1] = v & 0xff;
};

const readU16 = (buf: Uint8Array, off: number): number =>
  ((buf[off] << 8) | buf[off + 1]) >>> 0;

const writeU32 = (buf: Uint8Array, off: number, val: number) => {
  buf[off] = (val >>> 24) & 0xff;
  buf[off + 1] = (val >>> 16) & 0xff;
  buf[off + 2] = (val >>> 8) & 0xff;
  buf[off + 3] = val & 0xff;
};

const readU32 = (buf: Uint8Array, off: number): number =>
  ((buf[off] << 24) |
    (buf[off + 1] << 16) |
    (buf[off + 2] << 8) |
    buf[off + 3]) >>>
  0;

const randomNonce = (): number => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] >>> 0;
  }
  return ((Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
};

const packMeta = (isMobile: boolean, u: Upgrades): [number, number] => {
  const m0 =
    ((isMobile ? 1 : 0) << 7) | ((u.milk & 0x7) << 4) | ((u.rocket & 0x7) << 1);
  const m1 = ((u.magnet & 0x7) << 5) | ((u.shield & 0x3) << 3) | (u.jump & 0x7);
  return [m0 & 0xff, m1 & 0xff];
};

const unpackMeta = (
  m0: number,
  m1: number,
): { isMobile: boolean; upgrades: Upgrades } | null => {
  const isMobile = (m0 & 0x80) !== 0;
  const milk = (m0 >>> 4) & 0x7;
  const rocket = (m0 >>> 1) & 0x7;
  const magnet = (m1 >>> 5) & 0x7;
  const shield = (m1 >>> 3) & 0x3;
  const jump = m1 & 0x7;
  if (
    milk < 1 ||
    milk > 5 ||
    rocket < 1 ||
    rocket > 4 ||
    magnet < 1 ||
    magnet > 4 ||
    shield < 1 ||
    shield > 3 ||
    jump < 1 ||
    jump > 4
  ) {
    return null;
  }
  return { isMobile, upgrades: { milk, rocket, magnet, shield, jump } };
};

const sanitizeUsername = (raw: string): string =>
  raw
    .trim()
    .replace(/[^\w.-]/g, '')
    .slice(0, 32);

const encodeAscii = (str: string): Uint8Array => {
  const clean = sanitizeUsername(str);
  const out = new Uint8Array(clean.length);
  for (let i = 0; i < clean.length; i++) {
    out[i] = clean.charCodeAt(i) & 0x7f;
  }
  return out;
};

const decodeAscii = (buf: Uint8Array, off: number, len: number): string => {
  let s = '';
  for (let i = 0; i < len; i++) {
    s += String.fromCharCode(buf[off + i]);
  }
  return sanitizeUsername(s);
};

export const buildLeaderboardPayload = (
  uid: number,
  w: GameWorld,
  username = '',
): LeaderboardPayload | null => {
  const h = Math.floor(w.maxHeight);
  const dTenths = Math.round(w.runDuration * 10);
  if (uid <= 0 || h < 50 || h > 50000 || dTenths < 15 || dTenths > 65000) {
    return null;
  }
  const b = Math.min(255, Math.max(0, w.runBossesTotal));
  const j = Math.min(0xffff, Math.max(0, w.runJumps));
  const s = Math.min(0xffff, Math.max(0, w.runShots));
  const m = w.runMilestones.slice(0, 24);
  const bossKindIds = w.runBossKinds
    .slice(0, 20)
    .map((k) => BOSS_KINDS.indexOf(k))
    .filter((idx) => idx >= 0);
  const proofs = w.runPlatformProofs.slice(0, 6);
  const nameBytes = encodeAscii(username);
  const isMobile = w.width === MOBILE_WORLD_W;
  const [meta0, meta1] = packMeta(isMobile, w.upgrades);

  // Pack binary telemetry + world seed + boss sequence + sampled static platform landings + username
  const plainLen =
    4 +
    2 +
    2 +
    2 +
    1 +
    2 +
    2 +
    1 +
    m.length * 2 +
    1 +
    bossKindIds.length +
    1 +
    proofs.length * 4 +
    1 +
    nameBytes.length;
  const plain = new Uint8Array(plainLen);
  let off = 0;
  writeU32(plain, off, w.seed);
  off += 4;
  plain[off++] = meta0;
  plain[off++] = meta1;
  writeU16(plain, off, h);
  off += 2;
  writeU16(plain, off, dTenths);
  off += 2;
  plain[off++] = b;
  writeU16(plain, off, j);
  off += 2;
  writeU16(plain, off, s);
  off += 2;
  plain[off++] = m.length;
  for (let i = 0; i < m.length; i++) {
    writeU16(plain, off, Math.round(m[i] * 10));
    off += 2;
  }
  plain[off++] = bossKindIds.length;
  for (let i = 0; i < bossKindIds.length; i++) {
    plain[off++] = bossKindIds[i];
  }
  plain[off++] = proofs.length;
  for (let i = 0; i < proofs.length; i++) {
    writeU16(plain, off, proofs[i].x);
    off += 2;
    writeU16(plain, off, proofs[i].dy);
    off += 2;
  }
  plain[off++] = nameBytes.length;
  plain.set(nameBytes, off);

  const nonce = randomNonce();
  const masked = maskBytes(plain, uid, nonce);
  const [mac1, mac2] = computeMac(plain, uid, nonce);

  // Wire frame: version(1) + nonce(4) + masked(plain.length) + mac(8)
  const frame = new Uint8Array(1 + 4 + masked.length + 8);
  frame[0] = WIRE_VERSION;
  writeU32(frame, 1, nonce);
  frame.set(masked, 5);
  writeU32(frame, 5 + masked.length, mac1);
  writeU32(frame, 9 + masked.length, mac2);

  return toBase64Url(frame);
};

/**
 * Decodes and verifies an opaque relay leaderboard token against:
 * 1) 64-bit keyed MAC bound to server-authenticated uid + random nonce
 * 2) Physics speed, jump, boss-milestone, and monotonic 500m checkpoint bounds
 * 3) Deterministic world-seed reconstruction verifying every sampled platform
 *    landing and defeated boss sequence actually exists in that seeded world.
 */
export const verifyLeaderboardEntry = (
  fromUid: number,
  serverName: string,
  value: unknown,
): LeaderboardEntry | null => {
  if (!Number.isInteger(fromUid) || fromUid <= 0) return null;
  if (typeof value !== 'string') return null;

  const frame = fromBase64Url(value);
  if (!frame || frame.length < 1 + 4 + 18 + 8) return null;
  if (frame[0] !== WIRE_VERSION) return null;

  const nonce = readU32(frame, 1);
  const payloadLen = frame.length - 13;
  const masked = frame.subarray(5, 5 + payloadLen);
  const mac1 = readU32(frame, 5 + payloadLen);
  const mac2 = readU32(frame, 9 + payloadLen);

  const plain = maskBytes(masked, fromUid, nonce);
  const [exp1, exp2] = computeMac(plain, fromUid, nonce);
  if (mac1 !== exp1 || mac2 !== exp2) return null;

  let off = 0;
  const seed = readU32(plain, off);
  off += 4;
  const meta = unpackMeta(plain[off], plain[off + 1]);
  off += 2;
  if (!meta) return null;
  const { isMobile, upgrades } = meta;

  const h = readU16(plain, off);
  off += 2;
  const dTenths = readU16(plain, off);
  off += 2;
  const b = plain[off++];
  const j = readU16(plain, off);
  off += 2;
  const s = readU16(plain, off);
  off += 2;

  if (off >= plain.length) return null;
  const mLen = plain[off++];
  if (mLen > 24 || off + mLen * 2 + 2 > plain.length) return null;
  const m: number[] = [];
  for (let i = 0; i < mLen; i++) {
    m.push(readU16(plain, off) / 10);
    off += 2;
  }

  const bKindsLen = plain[off++];
  if (bKindsLen > 20 || off + bKindsLen + 1 > plain.length) return null;
  const bKinds: number[] = [];
  for (let i = 0; i < bKindsLen; i++) {
    bKinds.push(plain[off++]);
  }

  const pLen = plain[off++];
  if (pLen > 6 || off + pLen * 4 + 1 > plain.length) return null;
  const proofs: { x: number; dy: number }[] = [];
  for (let i = 0; i < pLen; i++) {
    const x = readU16(plain, off);
    off += 2;
    const dy = readU16(plain, off);
    off += 2;
    proofs.push({ x, dy });
  }

  const nameLen = plain[off++];
  if (nameLen > 32 || off + nameLen !== plain.length) return null;
  const payloadUsername = decodeAscii(plain, off, nameLen);

  const d = dTenths / 10;

  // Basic plausible bounds
  if (h < 50 || h > 50000 || d < 1.5 || d > 6500) return null;

  // Climb-speed physics cap (accounts for trampolines, max jump & Lv 4 rockets at 280 m/s)
  const maxAvgSpeed = h >= 3000 ? 135 : h >= 1300 ? 165 : 240;
  if (h / d > maxAvgSpeed) return null;

  // Must have realistic jumps to climb that altitude (even with rocket streaks)
  const minJumps = Math.max(1, Math.floor(h / 450));
  if (j < minJumps) return null;

  // Boss arenas physically lock the climb at each milestone
  const minBosses = bossesRequiredByHeight(Math.max(0, h - 160));
  const maxBosses = bossesRequiredByHeight(h + 120);
  if (b < minBosses || b > maxBosses) return null;
  if (bKinds.length !== Math.min(20, b)) return null;

  // Defeating bosses requires time and combat actions (shots or stomps)
  if (b > 0 && (d < b * 2.5 || s + j < b * 4)) return null;

  // Monotonic 500m milestone checkpoints
  const expectedMilestones = Math.min(24, Math.floor(h / 500));
  if (m.length !== expectedMilestones) return null;
  let prev = 0;
  for (let i = 0; i < m.length; i++) {
    const t = m[i];
    if (t <= prev + 1.2 || t > d + 0.6) return null;
    prev = t;
  }

  // Reconstruct the exact deterministic world from (seed, upgrades, viewport) and verify proofs!
  const minProofs = h >= 600 ? 2 : h >= 120 ? 1 : 0;
  if (proofs.length < minProofs) return null;

  const layout = generateSeededWorldLayout(seed, upgrades, isMobile, h);

  // Every defeated boss kind must match the exact boss sequence generated for this seed
  for (let i = 0; i < bKinds.length; i++) {
    const expectedKind = layout.bossKinds[i];
    if (!expectedKind || BOSS_KINDS[bKinds[i]] !== expectedKind) {
      return null;
    }
  }

  // Every sampled static platform landing must genuinely exist in this seeded world
  let lastDy = -1;
  for (const pr of proofs) {
    if (pr.dy <= lastDy || pr.dy > (h + 60) * 4) return null;
    if (!layout.staticPlatforms.has(`${pr.x},${pr.dy}`)) return null;
    lastDy = pr.dy;
  }

  const cleanName =
    payloadUsername || serverName.trim().slice(0, 32) || 'Abakus';
  return {
    uid: fromUid,
    name: cleanName,
    height: h,
    bosses: b,
    duration: d,
  };
};

export const isBetterScore = (
  candidate: LeaderboardEntry,
  existing: LeaderboardEntry | undefined,
): boolean => {
  if (!existing) return true;
  if (candidate.height !== existing.height) {
    return candidate.height > existing.height;
  }
  return candidate.duration < existing.duration;
};

export const sortLeaderboard = (
  entries: Map<number, LeaderboardEntry>,
  limit = 10,
): LeaderboardEntry[] =>
  [...entries.values()]
    .sort((a, b) =>
      b.height !== a.height ? b.height - a.height : a.duration - b.duration,
    )
    .slice(0, limit);
