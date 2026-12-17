import type { MainId, SideId } from './data';

/*
 * All maten er tegnet som SVG i en 100x100-boks, sett litt ovenfra
 * (som i Papa's-spillene). Bunnen av boksen er der maten står på tallerkenen.
 * Hver rett har mørk kontur (INK), en gradient for volum og et lyst glansfelt.
 */
const INK = '#2a1a10';
const LINE = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;

const shadow = (cx = 50, cy = 90, rx = 38, ry = 7) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".18"/>`;

const shine = (cx: number, cy: number, rx: number, ry: number, rotate = -20) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".55" transform="rotate(${rotate} ${cx} ${cy})"/>`;

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

// En ujevn, «smeltet» kant rundt en ellipse, til osten på Grandiosaen
const wavy = (cx: number, cy: number, rx: number, ry: number, amp: number) => {
  const points = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const wobble = 1 + amp * Math.sin(a * 5 + 1) * Math.cos(a * 3);
    return `${(cx + Math.cos(a) * rx * wobble).toFixed(1)} ${(cy + Math.sin(a) * ry * wobble).toFixed(1)}`;
  });
  return `M${points.join(' L')} Z`;
};

// Faste plasser for pizzakjøtt og paprika, så pizzaen ser lik ut hver gang.
// Punktene spres jevnt utover osten med en enkel «solsikke»-spiral
const SPREAD = Array.from({ length: 64 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 64);
  const a = i * 2.39996;
  return [50 + Math.cos(a) * r * 33, 57.5 + Math.sin(a) * r * 12] as const;
});

export const grandiosa = (frozen = false) =>
  svg(`
  <defs>
    <radialGradient id="ost" cx=".45" cy=".4" r=".75">
      <stop offset="0" stop-color="${frozen ? '#fbf5e2' : '#fbeec0'}"/>
      <stop offset=".75" stop-color="${frozen ? '#f2e8c8' : '#f3d98a'}"/>
      <stop offset="1" stop-color="${frozen ? '#e8dcb4' : '#e9b860'}"/>
    </radialGradient>
  </defs>
  ${shadow(50, 79, 46, 7)}
  <ellipse cx="50" cy="61" rx="46" ry="18" fill="${frozen ? '#d9c08f' : '#c98a3a'}" ${LINE}/>
  <ellipse cx="50" cy="59" rx="46" ry="18" fill="${frozen ? '#f2deb0' : '#ecc47c'}" ${LINE}/>
  <ellipse cx="50" cy="58.5" rx="42" ry="15.5" fill="${frozen ? '#e0a090' : '#d0452a'}"/>
  <path d="${wavy(50, 58, 39, 14, 0.06)}" fill="url(#ost)"/>
  ${
    frozen
      ? ''
      : `<g fill="#d99a45" opacity=".6">
    <ellipse cx="34" cy="56" rx="5" ry="1.8"/><ellipse cx="62" cy="62" rx="6" ry="2"/>
    <ellipse cx="50" cy="51" rx="4" ry="1.4"/><ellipse cx="72" cy="56" rx="4" ry="1.5"/>
    <ellipse cx="28" cy="62" rx="3.5" ry="1.3"/><ellipse cx="46" cy="65" rx="4" ry="1.4"/>
    <circle cx="40" cy="59" r="1.4"/><circle cx="57" cy="55" r="1.2"/><circle cx="67" cy="60" r="1.3"/>
    <circle cx="33" cy="52" r="1"/><circle cx="54" cy="66" r="1.1"/><circle cx="75" cy="59" r="1"/></g>`
  }
  ${SPREAD.map(([x, y], i) => {
    const rot = (i * 47) % 180;
    // Annenhver bit er pizzakjøtt (rosa-røde terninger), resten er paprika
    if (i % 3) {
      return `<g transform="rotate(${rot} ${x} ${y})">
        <rect x="${x - 1.6}" y="${y - 1.1}" width="${2.6 + (i % 4) * 0.5}" height="${1.8 + (i % 3) * 0.4}" rx=".6" fill="${frozen ? '#e8a7a0' : '#c63a33'}" stroke="${frozen ? '#c98a84' : '#7a1612'}" stroke-width=".5"/>
        <rect x="${x - 1.1}" y="${y - 0.9}" width="1.4" height=".6" rx=".3" fill="${frozen ? '#f6d0cb' : '#ee7a6e'}"/>
      </g>`;
    }
    return `<rect x="${x - 2}" y="${y - 0.6}" width="${3.4 + (i % 2)}" height="1.2" rx=".6" fill="${frozen ? '#f0a59a' : '#e11d1d'}" stroke="${frozen ? '#c27a70' : '#8a0f0f'}" stroke-width=".5" transform="rotate(${rot} ${x} ${y})"/>`;
  }).join('')}
  ${frozen ? '<g fill="#fff" opacity=".75"><circle cx="36" cy="54" r="1"/><circle cx="58" cy="60" r="1.2"/><circle cx="66" cy="53" r=".9"/><circle cx="44" cy="63" r="1"/><circle cx="28" cy="58" r=".8"/></g>' : ''}
  ${shine(38, 52, 10, 2, -6)}
`);

// En haug med mos eller kål: brukes til surkål, rødkål, stappe og ertestuing
const mound = (light: string, dark: string, extra = '') =>
  svg(`
  <defs><radialGradient id="g" cx=".4" cy=".3" r=".8">
    <stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
  </radialGradient></defs>
  ${shadow(50, 86, 40, 7)}
  <path d="M10 82 C8 62 22 44 38 42 C42 30 60 28 66 40 C82 42 94 60 90 82 Z" fill="url(#g)" ${LINE}/>
  ${extra}
  ${shine(36, 52, 9, 4)}
`);

const ART: Record<MainId | SideId, string> = {
  /* ---------- Hovedretter ---------- */

  // Et stykke ribbe på skrå: oppblåst, rutet svor på toppen, bølgete fett og kjøtt foran
  ribbe: svg(`
  <defs>
    <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffdf8a"/><stop offset=".55" stop-color="#eaa043"/><stop offset="1" stop-color="#c46a1f"/>
    </linearGradient>
    <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#c9794a"/><stop offset="1" stop-color="#8a4528"/>
    </linearGradient>
    <clipPath id="front"><path d="M6 48 L78 48 L78 84 Q42 90 6 84 Z"/></clipPath>
  </defs>
  ${shadow(50, 90, 46, 7)}
  <g clip-path="url(#front)">
    <rect x="0" y="40" width="90" height="60" fill="#e7988f"/>
    <path d="M0 48 L90 48 L90 56 Q60 60 40 55 T0 57 Z" fill="#b5651d"/>
    <path d="M0 57 Q20 54 40 58 T90 57 L90 62 Q60 66 40 62 T0 63 Z" fill="#fff4e6"/>
    <path d="M0 70 Q24 66 44 71 T90 69 L90 74 Q60 78 44 75 T0 76 Z" fill="#fff4e6"/>
    <path d="M0 64 Q30 62 50 66" stroke="#c97a72" stroke-width="1.5" fill="none"/>
    <path d="M10 80 Q40 77 70 81" stroke="#c97a72" stroke-width="1.5" fill="none"/>
  </g>
  <path d="M78 48 L94 32 L94 70 Q90 78 78 84 Z" fill="url(#side)"/>
  <path d="M78 52 L94 37 M78 60 L94 46 M78 72 L94 58" stroke="#fff4e6" stroke-width="2.5" opacity=".7"/>
  <path d="M6 48 C4 42 14 34 22 32 L92 30 C97 32 96 36 94 32 L78 48 Z" fill="url(#top)"/>
  <path d="M6 48 C10 40 16 35 22 32 L94 32 L78 48 Z" fill="url(#top)"/>
  <g stroke="#a8561a" stroke-width="1.3" opacity=".8">
    <path d="M14 46 L28 32"/><path d="M26 47 L40 32"/><path d="M38 47 L52 32"/><path d="M50 47 L64 32"/><path d="M62 47 L76 32"/><path d="M73 47 L88 32"/>
    <path d="M12 42 L90 36"/><path d="M8 46 L84 42"/>
  </g>
  <g fill="#fff0b8" opacity=".9">
    <circle cx="22" cy="40" r="2.3"/><circle cx="36" cy="38" r="2.6"/><circle cx="48" cy="42" r="2"/>
    <circle cx="58" cy="36" r="2.4"/><circle cx="70" cy="41" r="2.2"/><circle cx="82" cy="36" r="2"/>
    <circle cx="30" cy="44" r="1.6"/><circle cx="64" cy="45" r="1.6"/>
  </g>
  <path d="M6 48 C10 40 16 35 22 32 L94 32 L94 70 Q90 78 78 84 Q42 90 6 84 Z M6 48 L78 48 L94 32 M78 48 L78 84" fill="none" ${LINE}/>
  ${shine(38, 36, 12, 2.2, -4)}
`),

  // Tre stykker pinnekjøtt med beina stikkende ut
  pinnekjott: svg(`
  <defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#b54a32"/><stop offset="1" stop-color="#6b2418"/>
  </linearGradient></defs>
  ${shadow(50, 88, 42, 7)}
  ${[14, 38, 62]
    .map(
      (x, i) => `
    <path d="M${x + 8} ${22 + i * 3} a4 4 0 1 1 6 -3 a4 4 0 1 1 3 6 L${x + 15} ${40 + i * 3} L${x + 8} ${40 + i * 3} Z" fill="#f4efe4" ${LINE}/>
    <rect x="${x}" y="${36 + i * 3}" width="22" height="${46 - i * 3}" rx="8" fill="url(#m)" ${LINE}/>
    <path d="M${x + 4} ${50 + i * 3} q7 -4 14 0" stroke="#d9785c" stroke-width="2" fill="none"/>
    ${shine(x + 8, 44 + i * 3, 4, 2, 0)}`,
    )
    .join('')}
`),

  // Et tykt torskestykke med flak og grå skinn i bunnen
  torsk: svg(`
  <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3ddcf"/>
  </linearGradient></defs>
  ${shadow(50, 88, 42, 7)}
  <path d="M8 74 C8 50 26 38 52 38 C78 38 94 52 92 72 L88 82 L12 82 Z" fill="url(#f)" ${LINE}/>
  <path d="M12 78 L88 78 L88 82 L12 82 Z" fill="#8f9aa5"/>
  <g stroke="#cfc6b3" stroke-width="2" fill="none">
    <path d="M30 44 C24 54 24 66 30 76"/><path d="M46 40 C40 52 40 66 46 77"/>
    <path d="M62 40 C56 52 56 66 62 77"/><path d="M78 46 C72 56 72 66 76 76"/>
  </g>
  <path d="M8 74 C8 50 26 38 52 38 C78 38 94 52 92 72 L88 82 L12 82 Z" fill="none" ${LINE}/>
  ${shine(38, 46, 12, 3)}
`),

  // Grandiosa Original: tynn bunn, tomatsaus, pizzakjøtt, paprika og Jarlsberg
  grandiosa: grandiosa(),

  // Lutefisk: blank, halvgjennomsiktig og litt skjelven
  lutefisk: svg(`
  <defs><linearGradient id="l" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f4f8f7"/><stop offset="1" stop-color="#c5d6d3"/>
  </linearGradient></defs>
  ${shadow(50, 88, 42, 7)}
  <path d="M10 78 C6 60 18 44 36 44 C44 36 60 36 66 44 C84 44 96 60 90 78 C70 86 30 86 10 78 Z" fill="url(#l)" opacity=".95" ${LINE}/>
  <g stroke="#ffffff" stroke-width="2.5" fill="none" opacity=".8">
    <path d="M28 56 C34 52 42 52 48 56"/><path d="M56 52 C62 49 70 50 74 54"/>
  </g>
  <g stroke="#a9bfbb" stroke-width="1.5" fill="none">
    <path d="M24 70 C40 66 60 66 78 70"/><path d="M30 76 C46 73 58 73 72 76"/>
  </g>
  ${shine(40, 50, 12, 3.5)}
`),

  /* ---------- Tilbehør ---------- */

  // Én kokt potet med skall-lys og små øyne
  poteter: svg(`
  <defs><radialGradient id="p" cx=".38" cy=".32" r=".75">
    <stop offset="0" stop-color="#fff6c4"/><stop offset=".6" stop-color="#f0cf6a"/><stop offset="1" stop-color="#c9962f"/>
  </radialGradient></defs>
  ${shadow(50, 86, 34, 7)}
  <ellipse cx="50" cy="60" rx="36" ry="26" fill="url(#p)" ${LINE} transform="rotate(-8 50 60)"/>
  <g stroke="#a0742a" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M62 52 q3 2 0 4"/><path d="M38 70 q3 2 0 4"/><path d="M70 68 q2 2 -1 3"/>
  </g>
  ${shine(38, 48, 10, 5)}
`),

  // Sausgryta med en øse i (vises i skåla, øsa du heller med tegnes for seg)
  saus: svg(`
  <defs><radialGradient id="s" cx=".4" cy=".35" r=".7">
    <stop offset="0" stop-color="#9a5a2c"/><stop offset="1" stop-color="#4e2a12"/>
  </radialGradient></defs>
  ${shadow(50, 90, 40, 6)}
  <path d="M12 46 L16 80 C18 88 82 88 84 80 L88 46 Z" fill="#c7ced6" ${LINE}/>
  <ellipse cx="50" cy="46" rx="38" ry="12" fill="url(#s)" ${LINE}/>
  <path d="M60 42 L84 12" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M60 42 L84 12" stroke="#d9dee4" stroke-width="3.5" stroke-linecap="round"/>
  ${shine(36, 43, 9, 2.5, 0)}
`),

  surkal: mound(
    '#fbf1b8',
    '#d6be5c',
    `<g stroke="#fffbe0" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M22 70 C30 60 38 66 44 56"/><path d="M48 74 C54 62 62 66 66 54"/>
      <path d="M30 56 C38 50 46 52 52 46"/><path d="M66 74 C72 66 78 70 82 62"/>
    </g><g fill="#6b4a2b"><circle cx="34" cy="64" r="1.5"/><circle cx="58" cy="58" r="1.5"/><circle cx="70" cy="70" r="1.5"/></g>`,
  ),

  rodkal: mound(
    '#c25cb4',
    '#5d1854',
    `<g stroke="#e8a3dd" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M22 70 C30 60 38 66 44 56"/><path d="M48 74 C54 62 62 66 66 54"/>
      <path d="M30 56 C38 50 46 52 52 46"/><path d="M66 74 C72 66 78 70 82 62"/>
    </g>`,
  ),

  // Medisterkake: en tykk, stekt kake med stekeskorpe
  medister: svg(`
  <defs><radialGradient id="k" cx=".4" cy=".35" r=".7">
    <stop offset="0" stop-color="#c98a55"/><stop offset="1" stop-color="#7a4422"/>
  </radialGradient></defs>
  ${shadow(50, 86, 40, 7)}
  <path d="M10 56 L10 70 C10 84 90 84 90 70 L90 56 Z" fill="#6b3a1c" ${LINE}/>
  <ellipse cx="50" cy="56" rx="40" ry="16" fill="url(#k)" ${LINE}/>
  <g fill="#5a2e14" opacity=".7">
    <circle cx="34" cy="54" r="2.5"/><circle cx="52" cy="50" r="2"/><circle cx="64" cy="58" r="2.5"/>
    <circle cx="44" cy="61" r="2"/><circle cx="72" cy="52" r="1.8"/>
  </g>
  ${shine(36, 50, 9, 3)}
`),

  kalrabi: mound(
    '#ffd29a',
    '#e07a2f',
    `<path d="M30 66 C36 54 56 52 62 60 C66 66 56 70 48 66" stroke="#f9a85a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ),

  // Gulrotskiver i en liten stabel
  gulrot: svg(`
  ${shadow(50, 86, 38, 7)}
  ${[
    [30, 66],
    [58, 70],
    [44, 50],
  ]
    .map(
      ([x, y]) => `
    <path d="M${x - 18} ${y} L${x - 18} ${y + 8} C${x - 18} ${y + 16} ${x + 18} ${y + 16} ${x + 18} ${y + 8} L${x + 18} ${y} Z" fill="#c95f12" ${LINE}/>
    <ellipse cx="${x}" cy="${y}" rx="18" ry="8" fill="#f59a3a" ${LINE}/>
    <ellipse cx="${x}" cy="${y}" rx="8" ry="3.5" fill="#ffc27a"/>`,
    )
    .join('')}
`),

  // En smørklatt som så vidt har begynt å smelte
  smor: svg(`
  ${shadow(50, 86, 34, 7)}
  <path d="M16 70 C12 80 30 84 50 82 C72 84 88 80 84 70 Z" fill="#ffe680" opacity=".9"/>
  <path d="M24 46 L64 46 L64 76 L24 76 Z" fill="#f6d860" ${LINE}/>
  <path d="M64 46 L78 36 L78 66 L64 76 Z" fill="#e2bc3a" ${LINE}/>
  <path d="M24 46 L38 36 L78 36 L64 46 Z" fill="#fff0a0" ${LINE}/>
  ${shine(44, 41, 9, 2, 0)}
`),

  // Syltetøyglass med tyttebær og rutete stoff over lokket
  tyttebaer: svg(`
  ${shadow(50, 92, 30, 6)}
  <path d="M24 30 L76 30 L78 40 C82 48 82 80 76 88 C66 94 34 94 24 88 C18 80 18 48 22 40 Z" fill="#cfe6ef" opacity=".55" ${LINE}/>
  <path d="M24 50 C30 46 70 46 76 50 C80 62 80 80 74 86 C64 92 36 92 26 86 C20 80 20 62 24 50 Z" fill="#9c1530"/>
  <g fill="#d8203a" stroke="${INK}" stroke-width="1.2">
    <circle cx="34" cy="58" r="5"/><circle cx="50" cy="55" r="5"/><circle cx="66" cy="58" r="5"/>
    <circle cx="42" cy="70" r="5"/><circle cx="58" cy="72" r="5"/><circle cx="36" cy="82" r="4"/><circle cx="64" cy="82" r="4"/>
  </g>
  <rect x="30" y="62" width="40" height="14" rx="2" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>
  <path d="M36 69 H64" stroke="#9c1530" stroke-width="3"/>
  <path d="M18 30 C18 18 82 18 82 30 L84 36 L16 36 Z" fill="#d8202a" ${LINE}/>
  <g fill="#fff"><rect x="26" y="22" width="8" height="6"/><rect x="42" y="22" width="8" height="6"/><rect x="58" y="22" width="8" height="6"/><rect x="34" y="28" width="8" height="6"/><rect x="50" y="28" width="8" height="6"/><rect x="66" y="28" width="8" height="6"/></g>
  <path d="M20 37 C34 42 66 42 80 37" stroke="${INK}" stroke-width="3" fill="none"/>
  ${shine(30, 54, 3, 12, 0)}
`),

  // Ketchupflaska (selve ketchupen helles som dråper)
  ketchup: svg(`
  ${shadow(50, 92, 22, 5)}
  <rect x="42" y="6" width="16" height="12" rx="3" fill="#f2f2f2" ${LINE}/>
  <path d="M36 22 C36 18 64 18 64 22 L70 40 L70 84 C70 90 30 90 30 84 L30 40 Z" fill="#d8202a" ${LINE}/>
  <rect x="34" y="50" width="32" height="20" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/>
  <path d="M42 60 l4 -5 l4 5 l4 -5 l4 5" stroke="#2f8a3a" stroke-width="2.5" fill="none"/>
  ${shine(38, 34, 3, 9, 0)}
`),

  // To sprø baconskiver
  bacon: svg(`
  ${shadow(50, 86, 40, 7)}
  ${[46, 62]
    .map(
      (y) => `
    <path d="M10 ${y} C22 ${y - 10} 34 ${y + 10} 50 ${y} C66 ${y - 10} 78 ${y + 10} 90 ${y} L90 ${y + 12} C78 ${y + 22} 66 ${y + 2} 50 ${y + 12} C34 ${y + 22} 22 ${y + 2} 10 ${y + 12} Z" fill="#a8321f" ${LINE}/>
    <path d="M12 ${y + 6} C24 ${y - 3} 34 ${y + 15} 50 ${y + 6} C66 ${y - 3} 78 ${y + 15} 88 ${y + 6}" stroke="#f6d1c1" stroke-width="3" fill="none"/>`,
    )
    .join('')}
`),

  ertestuing: mound(
    '#b8de6a',
    '#5f8f2a',
    `<g fill="#8fc24a" stroke="#4f7a22" stroke-width="1.2">
      <circle cx="32" cy="62" r="4"/><circle cx="52" cy="54" r="4"/><circle cx="66" cy="66" r="4"/><circle cx="44" cy="72" r="3.5"/>
    </g>`,
  ),
};

export const toUrl = (markup: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(markup)}")`;

export const ICONS = Object.fromEntries(
  Object.entries(ART).map(([id, markup]) => [id, toUrl(markup)]),
) as Record<MainId | SideId, string>;
