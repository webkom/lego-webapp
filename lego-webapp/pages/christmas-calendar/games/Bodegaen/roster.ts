export type FighterStats = {
  maxHp: number;
  physical: number;
  magic: number;
  armor: number;
  resist: number;
  attackSpeed: number;
  crit: number;
  critDamage: number;
  ranged: boolean;
  cooldownMs: number;
  passive: string;
  passive2?: string;
  ability: string;
};

type Kit = {
  name: string;
  text: string;
};

export type Fighter = {
  name: string;
  org: string;
  reputation: string;
  radar: number[];
  passives: Kit[];
  ability: Kit;
  stats: FighterStats;
};

type Org = {
  label: string;
  color: string;
  dark: string;
  light: string;
  rainbow?: boolean;
};

const DEFAULT_CRIT_DAMAGE = 1.75;

export const RADAR_AXES = [
  'Angrep',
  'Teknikk',
  'Helse',
  'Forsvar',
  'Smidighet',
  'Spesial',
];

export const RAINBOW_COLORS = [
  '#e21617',
  '#f67a0b',
  '#efb300',
  '#39b147',
  '#2482eb',
  '#8d5cdd',
];

export const ORGS: Record<string, Org> = {
  webkom: {
    label: 'Webkom',
    color: '#e21617',
    dark: '#8f1010',
    light: '#f0605a',
  },
  readme: {
    label: 'readme',
    color: '#2482eb',
    dark: '#004895',
    light: '#5fa4f9',
  },
  fagkom: {
    label: 'Fagkom',
    color: '#8d5cdd',
    dark: '#51298a',
    light: '#a884ec',
  },
  arrkom: {
    label: 'Arrkom',
    color: '#f67a0b',
    dark: '#a34700',
    light: '#ffa464',
  },
  labamba: {
    label: 'LaBamba',
    color: '#efb300',
    dark: '#a57800',
    light: '#ffd069',
  },
  backup: {
    label: 'Backup',
    color: '#77ba2c',
    dark: '#3c5d16',
    light: '#9dd161',
  },
  koskom: {
    label: 'Koskom',
    color: '#f48998',
    dark: '#a55661',
    light: '#ffb1bc',
  },
  pr: {
    label: 'PR',
    color: '#af467e',
    dark: '#651643',
    light: '#c56f99',
  },
  bedkom: {
    label: 'Bedkom',
    color: '#00c1d6',
    dark: '#00606b',
    light: '#5fd0dd',
  },
  bankkom: {
    label: 'Bankkom',
    color: '#0a7f45',
    dark: '#054022',
    light: '#36a16b',
  },
  hs: {
    label: 'HS',
    color: '#efb300',
    dark: '#a57800',
    light: '#ffd069',
    rainbow: true,
  },
};

const BASE = {
  physical: 0,
  magic: 0,
  critDamage: DEFAULT_CRIT_DAMAGE,
  ranged: false,
};

export const BOSS: Fighter = {
  name: 'Styreleder-Sverre',
  org: 'hs',
  radar: [7, 0, 10, 6, 8, 8],
  reputation:
    'Har det siste ordet. Alltid. Jo svakere du står, jo hardere faller vedtaket.',
  passives: [
    {
      name: 'Siste ord',
      text: 'Hvert slag gjør ekte skade lik 2 % av motstanderens tapte liv.',
    },
  ],
  ability: {
    name: 'Saken er avgjort',
    text: 'Brukes én gang, når motstanderen har rundt 30 % liv igjen: ekte skade lik 10 til 30 etter motstanderens maks liv, pluss 18 % av motstanderens tapte liv.',
  },
  stats: {
    ...BASE,
    maxHp: 400,
    physical: 20,
    armor: 45,
    resist: 45,
    attackSpeed: 0.65,
    crit: 0.1,
    cooldownMs: 14_000,
    passive: 'sisteord',
    ability: 'vedtak',
  },
};

export const ROSTER: Fighter[] = [
  {
    name: 'Bedpres-Bjarne',
    org: 'bedkom',
    radar: [6, 0, 9, 7, 8, 7],
    reputation:
      'Har spist gratis pizza på hver eneste bedpres. Slår sakte, men går aldri tom.',
    passives: [
      {
        name: 'Fem stykker pizza',
        text: 'Regenererer 0,6 % av maks liv hvert sekund.',
      },
      {
        name: 'Tredje stykket',
        text: 'Hvert tredje treff koster ham 3 % av nåværende liv, men gjør ekte skade lik 4 % av nåværende liv og helbreder 30 % av skaden.',
      },
    ],
    ability: {
      name: 'Pizzapause',
      text: 'Under halvt liv: helbreder 35 % av tapt liv over 5 sek.',
    },
    stats: {
      ...BASE,
      maxHp: 310,
      physical: 18.5,
      armor: 50,
      resist: 45,
      attackSpeed: 0.9,
      crit: 0.05,
      cooldownMs: 10_800,
      passive: 'pizza',
      passive2: 'tredjestykke',
      ability: 'pizzapause',
    },
  },
  {
    name: 'Gamle-Geir',
    org: 'backup',
    radar: [2, 3, 8, 10, 10, 8],
    reputation:
      'Har vært med siden før Abakus. Har sett alle triks, og blir bare seigere jo lenger det drar ut.',
    passives: [
      {
        name: 'Har sett alt før',
        text: 'Kritiske treff mister 40 % av ekstraskaden mot ham og blir aldri til ekte skade. Motstanderen slår 30 % saktere. Får 3 % mer forsvar og smidighet hvert sekund, opptil 36 %.',
      },
    ],
    ability: {
      name: 'Backup',
      text: 'Etter å ha mistet 15 % liv: spoler livet tilbake til slik det var for 4 sek siden.',
    },
    stats: {
      ...BASE,
      maxHp: 290,
      physical: 5,
      magic: 7.5,
      armor: 70,
      resist: 55,
      attackSpeed: 1.05,
      crit: 0.05,
      cooldownMs: 12_000,
      passive: 'veteran',
      ability: 'backup',
    },
  },
  {
    name: 'Prod-Petter',
    org: 'webkom',
    radar: [7, 0, 9, 5, 5, 7],
    reputation:
      'Pusher rett til prod på fredag. Jo mer det brenner, jo fortere taster han.',
    passives: [
      {
        name: 'Fredagsdeploy',
        text: 'Slår 1 % raskere per 1 % tapt liv, opptil 70 %.',
      },
    ],
    ability: {
      name: 'Hotfix i prod',
      text: 'I 6 sek: stjeler 25 % av skaden som liv og kan ikke lammes, blendes, fylles eller brennes.',
    },
    stats: {
      ...BASE,
      maxHp: 335,
      physical: 14,
      armor: 35,
      resist: 30,
      attackSpeed: 1.28,
      crit: 0.15,
      cooldownMs: 9_600,
      passive: 'fredagsdeploy',
      ability: 'hotfix',
    },
  },
  {
    name: 'Blitz-Benedikte',
    org: 'pr',
    radar: [9, 0, 1, 4, 5, 8],
    reputation: 'Tar bilde av deg før hun slår.',
    passives: [
      {
        name: 'Paparazzi',
        text: 'Hopper rett på avstandskjempere. Første treff på noen under halvt liv gjør ekstra angrepsskade lik 6 % av maks liv, maks hvert 10. sek.',
      },
    ],
    ability: {
      name: 'Blits!',
      text: 'Lammer i 3 sek. De neste 3 slagene går dobbelt så fort og er alltid kritiske.',
    },
    stats: {
      ...BASE,
      maxHp: 195,
      physical: 19,
      armor: 25,
      resist: 25,
      attackSpeed: 1.2,
      crit: 0.25,
      cooldownMs: 12_000,
      passive: 'paparazzi',
      ability: 'blits',
    },
  },
  {
    name: 'Lynkurs-Linnea',
    org: 'fagkom',
    radar: [5, 0, 2, 6, 7, 5],
    reputation:
      'Kaster pensum fra bakerste rad. Jo større du er, jo tyngre blir bøkene.',
    passives: [
      {
        name: 'Pensum',
        text: 'Hvert tredje treff gjør ekte skade lik 3 % av motstanderens maks liv.',
      },
    ],
    ability: {
      name: 'Lynkurs',
      text: 'I 4 sek: hvert angrep kaster to ekstra bøker som teller mot Pensum.',
    },
    stats: {
      ...BASE,
      maxHp: 215,
      physical: 7.5,
      armor: 40,
      resist: 40,
      attackSpeed: 1.88,
      crit: 0.15,
      ranged: true,
      cooldownMs: 9_000,
      passive: 'pensum',
      ability: 'lynkurs',
    },
  },
  {
    name: 'Korrektur-Kristin',
    org: 'readme',
    radar: [0, 5, 7, 3, 5, 5],
    reputation:
      'Finner hver eneste skrivefeil, og retter dem med rødpenn fra trygg avstand.',
    passives: [
      {
        name: 'Strykprosent',
        text: 'Ignorerer 70 % av motstanderens smidighet.',
      },
    ],
    ability: {
      name: 'Korrekturpennen',
      text: 'Teknikkskade lik 40 pluss 25 % av motstanderens tapte liv.',
    },
    stats: {
      ...BASE,
      maxHp: 280,
      magic: 16,
      armor: 20,
      resist: 25,
      attackSpeed: 0.9,
      crit: 0.1,
      ranged: true,
      cooldownMs: 7_200,
      passive: 'stryk',
      ability: 'rodpenn',
    },
  },
  {
    name: 'Shot-Sigrid',
    org: 'labamba',
    radar: [8, 0, 1, 4, 4, 7],
    reputation: 'Sikter alltid mot hodet. Spanderer gjerne en runde først.',
    passives: [
      {
        name: 'Hodeskudd',
        text: 'Hvert fjerde treff er kritisk, gjør 20 % mer skade og ignorerer halve forsvaret.',
      },
    ],
    ability: {
      name: 'Shots på huset',
      text: 'I 3,5 sek bommer motstanderen 40 % av gangene og har 30 % mindre forsvar og smidighet. I 7 sek gjør hvert slag henne 7 % raskere, opptil 28 % etter 4 slag. På full fart gjør hvert slag 4 ekstra ekte skade.',
    },
    stats: {
      ...BASE,
      maxHp: 205,
      physical: 17,
      armor: 25,
      resist: 20,
      attackSpeed: 1.08,
      crit: 0.3,
      critDamage: 2,
      ranged: true,
      cooldownMs: 9_000,
      passive: 'hodeskudd',
      ability: 'shots',
    },
  },
  {
    name: 'Rigge-Rune',
    org: 'arrkom',
    radar: [8, 0, 6, 6, 4, 6],
    reputation:
      'Har alltid noe liggende i riggekassa. River ned alt du har bygget opp.',
    passives: [
      {
        name: 'Riggekassa',
        text: 'Hvert treff river 5 % av motstanderens forsvar, opptil 30 %.',
      },
    ],
    ability: {
      name: 'Hagle',
      text: 'Fem hagl på 9 skade, hvert treffer 60 % av gangene og er kritisk 80 % av gangene.',
    },
    stats: {
      ...BASE,
      maxHp: 270,
      physical: 19,
      armor: 40,
      resist: 20,
      attackSpeed: 1.13,
      crit: 0.2,
      cooldownMs: 7_200,
      passive: 'riggekassa',
      ability: 'hagle',
    },
  },
  {
    name: 'Kakao-Kari',
    org: 'koskom',
    radar: [0, 7, 2, 4, 8, 8],
    reputation:
      'Lav terskel for å bli med, høy terskel for å gå ned. Kakaoen er rykende varm.',
    passives: [
      {
        name: 'Rykende varm',
        text: 'Treff brenner for 1 % av maks liv over 3 sek og halverer all helbredelse. Gjør 1,5 % mer skade hvert 3. sek, opptil 6 %, og stjeler 4 % av all skade som liv etter 14 sek.',
      },
    ],
    ability: {
      name: 'Varm kakao',
      text: 'Blender i 3 sek og brenner for 20 teknikkskade i samme periode.',
    },
    stats: {
      ...BASE,
      maxHp: 215,
      magic: 17,
      armor: 25,
      resist: 45,
      attackSpeed: 1.13,
      crit: 0.05,
      ranged: true,
      cooldownMs: 7_800,
      passive: 'rykende',
      ability: 'kakao',
    },
  },
  {
    name: 'Budsjett-Berit',
    org: 'bankkom',
    radar: [0, 8, 1, 4, 7, 6],
    reputation:
      'Regner ut hvert slag før hun tar det. Ingen budsjettpost er trygg.',
    passives: [
      {
        name: 'Renters rente',
        text: '20 % av skaden hun gjør settes av som skjold, opptil 20 % av maks liv. 14 % av skaden hun tar blir grått liv, som Overføring gjør om til et eget skjold på opptil 24 % av maks liv.',
      },
    ],
    ability: {
      name: 'Overføring',
      text: 'Tapper 1,5 % av motstanderens maks liv hvert sekund i 5 sek og helbreder seg like mye.',
    },
    stats: {
      ...BASE,
      maxHp: 200,
      magic: 21.5,
      armor: 30,
      resist: 40,
      attackSpeed: 1.05,
      crit: 0.1,
      cooldownMs: 10_800,
      passive: 'rente',
      ability: 'overforing',
    },
  },
];
