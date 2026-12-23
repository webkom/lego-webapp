import type { Border } from './mailbag';
import type { CSSProperties } from 'react';

export const BORDER_NAMES: Record<Border, string> = {
  jul: 'Rød og grønn',
  rod: 'Rød',
  gronn: 'Grønn',
  bla: 'Blå',
  gull: 'Gull',
  lilla: 'Lilla',
};

const COLORS: Record<Border, [string, string]> = {
  jul: ['#c8232c', '#2f6b4f'],
  rod: ['#c8232c', '#ef8a8f'],
  gronn: ['#2f6b4f', '#8cc5a2'],
  bla: ['#1f4a8a', '#86b8e8'],
  gull: ['#b57f14', '#f0c659'],
  lilla: ['#5d3a8c', '#c79be0'],
};

/** The stripes in the css use these two */
export const borderColors = (border: Border) =>
  ({
    '--stripe-a': COLORS[border][0],
    '--stripe-b': COLORS[border][1],
  }) as CSSProperties;
