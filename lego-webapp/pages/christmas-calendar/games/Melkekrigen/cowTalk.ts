import { pick } from '../engine/math';

const TIERS = [
  {
    chance: 0.7,
    color: '#ffffff',
    lines: [
      'Mø!',
      'Møøøøø!',
      'Hva er det?',
      'Jeg tygger.',
      'Kaldt på jurene i dag.',
      'Er det mat?',
      'Ikke nå, jeg har pause.',
      'Snø smaker ingenting.',
      'Kalde hender!',
      'Hvem tok høyet mitt?',
    ],
  },
  {
    chance: 0.25,
    color: '#bfe0ff',
    lines: [
      'Jeg er egentlig laktoseintolerant.',
      'Naboens gress er også snø.',
      'Kan vi ikke bare kjøpe melk?',
      'Jeg har fire mager og null planer.',
      'Speideren sladrer om deg.',
      'Jeg meldte meg ikke på noen krig.',
    ],
  },
  {
    chance: 0.05,
    color: '#ffd95e',
    lines: [
      'Voff. Unnskyld, feil dyr.',
      'Jeg er to studenter i kudrakt.',
      'Havremelk er også greit.',
      'Du har trykket på en sjelden ku.',
    ],
  },
];

export const cowLine = () => {
  let roll = Math.random();
  const tier = TIERS.find((t) => (roll -= t.chance) < 0) ?? TIERS[0];
  return { text: pick(tier.lines), color: tier.color };
};
