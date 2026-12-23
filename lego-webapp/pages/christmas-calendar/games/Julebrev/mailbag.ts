import { pick } from '../engine/math';
import type { ServerState } from '../engine/relay';

export const MIN_LENGTH = 20;
export const MAX_LENGTH = 500;
/** How many letters each person can write */
export const MAX_LETTERS = 3;

export const STAMPS = [
  'nisse',
  'gran',
  'stjerne',
  'hjerte',
  'pepperkake',
] as const;
export type Stamp = (typeof STAMPS)[number];

/** The colors around the letter */
export const BORDERS = ['jul', 'rod', 'gronn', 'bla', 'gull', 'lilla'] as const;
export type Border = (typeof BORDERS)[number];

export const TITLE_LENGTH = 40;
export const NAME_LENGTH = 60;
export const DEFAULT_TITLE = 'Kjære abakule,';
export const NO_NAME = 'Hilsen en hemmelig venn';

export type Draft = {
  title: string;
  text: string;
  /** What they signed with, which can be anything */
  name: string;
  stamp: Stamp;
  border: Border;
};

export type Letter = Draft & {
  id: string;
  /** The user id of the writer. Set by the server, so it can be trusted */
  from: number;
  username: string;
  at: number;
  /** The first one to open it, or null as long as it is unread */
  reader: number | null;
};

/*
 * Everyone has a list of their own in the shared Redis cache. It holds the
 * letters they have written, and the marks from those who have opened them:
 *
 *   julebrev-42: [letter from 42, mark from 7, letter from 42, ...]
 *
 * The list keeps its order, so if two people open the same letter at the same
 * time, everyone agrees that the first mark is the one that counts.
 */
const PREFIX = 'julebrev-';
export const keyOf = (uid: number) => `${PREFIX}${uid}`;

export type LetterValue = Draft & { t: 'brev'; id: string; at: number };
export type MarkValue = { t: 'lest'; id: string };

export const cleanText = (text: string) =>
  text
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_LENGTH);

const cleanLine = (value: unknown, length: number, fallback: string) =>
  (typeof value === 'string' &&
    value.replace(/\s+/g, ' ').trim().slice(0, length)) ||
  fallback;

/** What the letter looks like when it arrives */
export const cleanDraft = (draft: Draft): Draft => ({
  title: cleanLine(draft.title, TITLE_LENGTH, DEFAULT_TITLE),
  text: cleanText(draft.text),
  name: cleanLine(draft.name, NAME_LENGTH, NO_NAME),
  stamp: draft.stamp,
  border: draft.border,
});

export const fits = (text: string) => cleanText(text).length >= MIN_LENGTH;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Anyone can put anything in the cache, so nothing is trusted here */
const decodeLetter = (
  value: unknown,
): Omit<Letter, 'from' | 'username' | 'reader'> | null => {
  if (!isObject(value) || value.t !== 'brev') return null;
  const { id, title, text, stamp, border, name, at } = value;
  if (typeof id !== 'string' || typeof text !== 'string' || !fits(text)) {
    return null;
  }
  return {
    id,
    title: cleanLine(title, TITLE_LENGTH, DEFAULT_TITLE),
    text: cleanText(text),
    stamp: STAMPS.find((s) => s === stamp) ?? STAMPS[0],
    border: BORDERS.find((b) => b === border) ?? BORDERS[0],
    name: cleanLine(name, NAME_LENGTH, NO_NAME),
    at: typeof at === 'number' && Number.isFinite(at) ? at : 0,
  };
};

/** Every letter there is, the newest first */
export const readMailbag = (
  shared: ServerState['shared'],
  now = Date.now(),
): Letter[] =>
  Object.entries(shared)
    .filter(([key]) => key.startsWith(PREFIX))
    .flatMap(([key, entries]) => {
      const writer = Number(key.slice(PREFIX.length));
      const readers = new Map<string, number>();
      entries.forEach(({ from, value }) => {
        if (!isObject(value) || value.t !== 'lest') return;
        if (typeof value.id !== 'string' || from === writer) return;
        if (!readers.has(value.id)) readers.set(value.id, from);
      });

      const letters = new Map<string, Letter>();
      entries.forEach(({ from, name: username, value }) => {
        const letter = decodeLetter(value);
        // The same letter can be there twice, if it had to be sent again
        if (!letter || from !== writer || letters.has(letter.id)) return;
        letters.set(letter.id, {
          ...letter,
          from,
          username,
          // A clock that is ahead shouldn't put a letter first forever
          at: Math.min(letter.at, now),
          reader: readers.get(letter.id) ?? null,
        });
      });
      return [...letters.values()];
    })
    .sort((a, b) => b.at - a.at);

export const writtenBy = (letters: Letter[], uid: number) =>
  letters.filter((l) => l.from === uid);

/** The letter this person got as their own */
export const receivedBy = (letters: Letter[], uid: number) =>
  letters.find((l) => l.reader === uid);

/** The newest letter nobody has opened yet */
export const nextUnread = (letters: Letter[], uid: number) =>
  letters.find((l) => l.reader === null && l.from !== uid);

export const anyUnread = (letters: Letter[], uid: number): Letter | undefined =>
  pick(letters.filter((l) => l.reader === null && l.from !== uid));

/** Letters that are already read by someone, but not opened by you */
export const unseenRead = (
  letters: Letter[],
  uid: number,
  seen: ReadonlySet<string>,
) =>
  letters.filter((l) => l.reader !== null && l.from !== uid && !seen.has(l.id));
