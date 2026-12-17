import type { Vec } from './math';

const KEYS: Record<string, [number, number]> = {
  w: [0, -1],
  arrowup: [0, -1],
  s: [0, 1],
  arrowdown: [0, 1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0],
};

export const isMoveKey = (key: string) => Object.hasOwn(KEYS, key);

/** The direction of all the WASD and arrow keys that are held down */
export const getMove = (held: Set<string>): Vec => {
  let x = 0;
  let y = 0;
  held.forEach((key) => {
    x += KEYS[key][0];
    y += KEYS[key][1];
  });
  return { x, y };
};

/** Runs every frame, with times in seconds. Returns a function that stops it */
export const runLoop = (onFrame: (dt: number, now: number) => void) => {
  let last = performance.now() / 1000;
  let frame = 0;
  const loop = () => {
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, now - last);
    last = now;
    onFrame(dt, now);
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
};
