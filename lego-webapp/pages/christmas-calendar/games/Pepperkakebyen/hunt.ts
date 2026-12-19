import { pick, shuffle } from '../engine/math';
import { encode, generate, icedCount, lookalike } from './figure';
import type { Crowd } from './crowd';
import type { Design } from './figure';

export type Round = {
  targets: number;
  /** How many walk around in all */
  crowd: number;
  /** Lookalikes of each wanted one */
  lookalikes: number;
  /** How many things differ on a lookalike, and whether only small things */
  changes: number;
  subtle: boolean;
  time: number;
  speed: [number, number];
};

export const ROUNDS: Round[] = [
  {
    targets: 1,
    crowd: 14,
    lookalikes: 3,
    changes: 2,
    subtle: false,
    time: 45,
    speed: [10, 16],
  },
  {
    targets: 1,
    crowd: 20,
    lookalikes: 5,
    changes: 1,
    subtle: false,
    time: 40,
    speed: [12, 20],
  },
  {
    targets: 2,
    crowd: 26,
    lookalikes: 4,
    changes: 1,
    subtle: true,
    time: 50,
    speed: [14, 24],
  },
];

export const HEARTS = 3;

export const TOWN_SPEED: [number, number] = [6, 11];

export type Suspect = { design: Design; name: string; uid?: number };

const NICKNAMES = [
  'Kanel-Knut',
  'Krydder-Kari',
  'Glasur-Gunnar',
  'Ingefær-Ida',
  'Nellik-Nora',
  'Sirup-Siri',
  'Smule-Sverre',
  'Mandel-Mari',
  'Sukker-Sigurd',
  'Pynte-Per',
  'Deig-Dag',
  'Kakao-Kristin',
];

/** Somebody from the bakery, with a made-up name */
export const stranger = (): Suspect => ({
  design: generate(),
  name: pick(NICKNAMES),
});

/** The wanted ones: people's own drawings when there are any worth hunting */
export const pickTargets = (count: number, people: Suspect[]) => {
  const seen = new Set<string>();
  const chosen = shuffle(people.filter((p) => icedCount(p.design) >= 4))
    .filter((p) => {
      if (seen.has(encode(p.design))) return false;
      seen.add(encode(p.design));
      return true;
    })
    .slice(0, count);
  while (chosen.length < count) {
    const next = stranger();
    if (chosen.some((c) => c.name === next.name)) continue;
    chosen.push(next);
  }
  return chosen;
};

/** Fills the town with the wanted ones, their lookalikes and everyone else */
export const fillRound = (
  crowd: Crowd,
  round: Round,
  targets: Suspect[],
  people: Suspect[],
) => {
  crowd.clear();
  const taken = new Set(targets.map((t) => encode(t.design)));
  targets.forEach((t) => crowd.add(t.design, t.name, 'target', round.speed));
  targets.forEach((t) => {
    let made = 0;
    for (let attempt = 0; made < round.lookalikes && attempt < 40; attempt++) {
      const design = lookalike(t.design, round.changes, round.subtle);
      const key = encode(design);
      if (taken.has(key)) continue;
      taken.add(key);
      crowd.add(design, t.name, 'lookalike', round.speed);
      made += 1;
    }
  });
  const others = shuffle(people).filter((p) => !taken.has(encode(p.design)));
  while (crowd.walkers.length < round.crowd) {
    const next = others.pop() ?? stranger();
    const key = encode(next.design);
    if (taken.has(key)) continue;
    taken.add(key);
    crowd.add(next.design, next.name, 'extra', round.speed, next.uid);
  }
  crowd.shuffle();
};
