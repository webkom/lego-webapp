/*
 * Which letters you have opened, so you don't get the same ones again. Kept in
 * the browser, since the shared cache would grow for every letter that is read.
 */
const keyOf = (uid: number) => `julebrev-sett-${uid}`;

export const readSeen = (uid: number): ReadonlySet<string> => {
  try {
    const saved: unknown = JSON.parse(
      window.localStorage.getItem(keyOf(uid)) ?? '[]',
    );
    return new Set(Array.isArray(saved) ? saved.map(String) : []);
  } catch {
    return new Set();
  }
};

export const writeSeen = (uid: number, seen: ReadonlySet<string>) => {
  try {
    window.localStorage.setItem(keyOf(uid), JSON.stringify([...seen]));
  } catch {
    // Private mode, so it is only remembered until the page closes
  }
};
