import { COWS, COW_IDS } from './rules';
import type { Cow, Herd } from './rules';

export const number = (n: number) => Math.floor(n).toLocaleString('nb-NO');

export const percent = (n: number) => `${Math.round(n * 100)} %`;

export const duration = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} t ${m} min`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};

export const count = (cow: Cow, n: number) =>
  `${number(n)} ${n === 1 ? COWS[cow].name.toLowerCase() : COWS[cow].plural}`;

export const herdText = (h: Herd) =>
  COW_IDS.filter((cow) => h[cow] > 0)
    .map((cow) => count(cow, h[cow]))
    .join(', ') || 'ingen kuer';

export const clock = (at: number) =>
  new Date(at).toLocaleTimeString('nb-NO', {
    hour: '2-digit',
    minute: '2-digit',
  });
