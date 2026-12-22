import type { ServerState } from '../engine/relay';

export const START_RATING = 500;
const START_SIGMA = 150;
const MIN_SIGMA = 70;
const BETA = 100;
const FREE_REMATCHES = 3;
const LEDGER_PREFIX = 'bodegabrak-m-';
const VOID_RESULT = 'x';

export type PlayerRating = {
  uid: number;
  name: string;
  rating: number;
  sigma: number;
  games: number;
  wins: number;
};

export type RatingTable = {
  players: Map<number, PlayerRating>;
  deltas: Map<string, Map<number, number>>;
};

type Shared = ServerState['shared'];
type Placement = { uid: number; rank: number };
type PairCounts = Map<string, number>;

export const ledgerKey = (matchId: string) => `${LEDGER_PREFIX}${matchId}`;

const sortedRoster = (uids: number[]) => [...uids].sort((a, b) => a - b);

export const commitReceipt = (uids: number[]) =>
  `s|${sortedRoster(uids).join(',')}`;

export const resultReceipt = (placements: Placement[] | null, uids: number[]) =>
  `r|${sortedRoster(uids).join(',')}|${
    placements
      ? sortedRoster(uids)
          .map((uid) => placements.find((p) => p.uid === uid)?.rank ?? 0)
          .join(',')
      : VOID_RESULT
  }`;

export const newRating = (uid: number, name = ''): PlayerRating => ({
  uid,
  name,
  rating: START_RATING,
  sigma: START_SIGMA,
  games: 0,
  wins: 0,
});

const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

// Elo expectation per pair, stepped by the pair's shared uncertainty so points are only ever moved between players
const rateMatch = (
  players: Map<number, PlayerRating>,
  placements: Placement[],
  pairs: PairCounts = new Map(),
): Map<number, number> => {
  const before = new Map(
    placements.map(({ uid }) => [uid, players.get(uid) ?? newRating(uid)]),
  );
  const deltas = new Map(placements.map(({ uid }) => [uid, 0]));
  const shrinks = new Map(placements.map(({ uid }) => [uid, 0]));
  const foes = placements.length - 1;
  const add = (map: Map<number, number>, uid: number, n: number) =>
    map.set(uid, (map.get(uid) ?? 0) + n);
  const balance = (p: PlayerRating) => p.rating + (deltas.get(p.uid) ?? 0);

  placements.forEach((a, i) =>
    placements.slice(i + 1).forEach((b) => {
      const pa = before.get(a.uid) as PlayerRating;
      const pb = before.get(b.uid) as PlayerRating;
      const variance = (pa.sigma ** 2 + pb.sigma ** 2) / 2;
      const c = Math.sqrt(2 * variance + 2 * BETA ** 2);
      const expected = 1 / (1 + Math.exp((pb.rating - pa.rating) / c));
      const score = a.rank < b.rank ? 1 : a.rank > b.rank ? 0 : 0.5;
      const met = pairs.get(pairKey(a.uid, b.uid)) ?? 0;
      const fresh = 1 / (1 + Math.max(0, met - FREE_REMATCHES + 1) ** 2 * 0.35);
      const step = ((variance / c) * (score - expected) * fresh) / foes;
      const [to, from] = step > 0 ? [pa, pb] : [pb, pa];
      const moved = Math.min(Math.round(Math.abs(step)), balance(from));
      add(deltas, to.uid, moved);
      add(deltas, from.uid, -moved);
      for (const p of [pa, pb]) {
        const info = (p.sigma / c) ** 2 * expected * (1 - expected) * fresh;
        add(shrinks, p.uid, info / foes);
      }
    }),
  );

  for (const { uid, rank } of placements) {
    const p = before.get(uid) as PlayerRating;
    players.set(uid, {
      ...p,
      rating: balance(p),
      sigma: Math.max(
        MIN_SIGMA,
        p.sigma * Math.sqrt(1 - (shrinks.get(uid) ?? 0)),
      ),
      games: p.games + 1,
      wins: p.wins + (rank === 1 ? 1 : 0),
    });
  }

  placements.forEach((a, i) =>
    placements.slice(i + 1).forEach((b) => {
      const key = pairKey(a.uid, b.uid);
      pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }),
  );
  return deltas;
};

type Receipts = { roster: number[]; results: Map<number, string> };

// `from` is stamped by the server, so a receipt can never be written on behalf of someone else
const readReceipts = (list: Shared[string]): Receipts | null => {
  const signed = new Map<number, string>();
  const results = new Map<number, string>();
  for (const { from, value } of list) {
    if (typeof value !== 'string') continue;
    const [kind, roster, ranks] = value.split('|');
    if (kind !== 's' && kind !== 'r') continue;
    if (!signed.has(from)) signed.set(from, roster);
    if (kind === 'r' && signed.get(from) === roster && !results.has(from)) {
      results.set(from, ranks ?? VOID_RESULT);
    }
  }

  for (const text of new Set(signed.values())) {
    const roster = (text ?? '').split(',').map(Number);
    const valid =
      roster.length >= 2 &&
      roster.length <= 8 &&
      roster.every(
        (uid, i) => Number.isInteger(uid) && uid > (roster[i - 1] ?? 0),
      ) &&
      roster.every((uid) => signed.get(uid) === text);
    if (valid) {
      return {
        roster,
        results: new Map([...results].filter(([uid]) => roster.includes(uid))),
      };
    }
  }
  return null;
};

const parseRanks = (roster: number[], text: string): Placement[] | null => {
  const ranks = text.split(',').map(Number);
  const valid =
    ranks.length === roster.length &&
    ranks.every((r) => Number.isInteger(r) && r >= 1 && r <= roster.length) &&
    ranks.includes(1) &&
    new Set(ranks).size > 1;
  return valid ? roster.map((uid, i) => ({ uid, rank: ranks[i] })) : null;
};

const settle = (
  { roster, results }: Receipts,
  disputes: Map<number, Set<number>>,
): Placement[] | null => {
  const votes = new Map<string, number[]>();
  results.forEach((ranks, uid) =>
    votes.set(ranks, [...(votes.get(ranks) ?? []), uid]),
  );
  if (votes.size === 0) return null;
  const [top] = [...votes].sort((a, b) => b[1].length - a[1].length);
  if (top[1].length * 2 > results.size) return parseRanks(roster, top[0]);

  // A player who keeps contradicting different opponents loses the benefit of the doubt
  const record = (uid: number) => disputes.get(uid)?.size ?? 0;
  const voters = [...results.keys()].sort((a, b) => record(a) - record(b));
  const trusted =
    record(voters[voters.length - 1]) >= record(voters[0]) + 2
      ? parseRanks(roster, results.get(voters[0]) as string)
      : null;
  for (const uid of voters) {
    const met = disputes.get(uid) ?? new Set<number>();
    voters.filter((v) => v !== uid).forEach((v) => met.add(v));
    disputes.set(uid, met);
  }
  return trusted;
};

export const hasReceipt = (
  shared: Shared,
  matchId: string,
  uid: number,
  value: string,
) =>
  (shared[ledgerKey(matchId)] ?? []).some(
    (r) => r.from === uid && r.value === value,
  );

// Ratings are never stored, only replayed from the receipts in the order the server received them
export const replayLedger = (shared: Shared): RatingTable => {
  const table: RatingTable = { players: new Map(), deltas: new Map() };
  const pairs: PairCounts = new Map();
  const disputes = new Map<number, Set<number>>();
  const names = new Map<number, string>();

  for (const [key, list] of Object.entries(shared)) {
    if (!key.startsWith(LEDGER_PREFIX) || !Array.isArray(list)) continue;
    const receipts = readReceipts(list);
    if (!receipts) continue;
    list.forEach((r) => names.set(r.from, r.name));
    const placements = settle(receipts, disputes);
    if (!placements) continue;
    table.deltas.set(
      key.slice(LEDGER_PREFIX.length),
      rateMatch(table.players, placements, pairs),
    );
  }
  table.players.forEach((p) => {
    p.name = names.get(p.uid) ?? p.name;
  });
  return table;
};

export const sortRatings = (table: RatingTable) =>
  [...table.players.values()].sort(
    (a, b) => b.rating - a.rating || b.games - a.games || a.uid - b.uid,
  );
