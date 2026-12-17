import { BOSS, ROSTER } from '~/pages/christmas-calendar/games/Bodegaen/roster';

export type MainId =
  | 'ribbe'
  | 'pinnekjott'
  | 'torsk'
  | 'grandiosa'
  | 'lutefisk';
export type SideId =
  | 'poteter'
  | 'saus'
  | 'surkal'
  | 'rodkal'
  | 'medister'
  | 'kalrabi'
  | 'gulrot'
  | 'smor'
  | 'tyttebaer'
  | 'ketchup'
  | 'bacon'
  | 'ertestuing';

export type Main = {
  id: MainId;
  name: string;
  // Sekunder i ovnen til den er perfekt
  cookTime: number;
  // Tilbehøret som kan bestilles til denne retten
  sides: SideId[];
  // Tas den ut før dette (andel av perfekt steketid), dør gjesten
  deadly?: number;
  // Ligger i en eske i fryseren som må rives opp før den kan i ovnen
  boxed?: boolean;
};

export type Side = {
  id: SideId;
  name: string;
  // Så mange en gjest alltid skal ha når den ber om dette (flytende: 1 øse)
  amount: number;
  // 'piece' dras på tallerkenen én og én (fast tilbehør),
  // 'pour' helles over den (flytende). En tallerken kan ha flere flytende
  kind: 'piece' | 'pour';
};

export const MAINS: Record<MainId, Main> = {
  ribbe: {
    id: 'ribbe',
    name: 'Ribbe',
    cookTime: 14,
    sides: ['poteter', 'saus', 'surkal', 'rodkal', 'medister', 'tyttebaer'],
  },
  pinnekjott: {
    id: 'pinnekjott',
    name: 'Pinnekjøtt',
    cookTime: 11,
    sides: ['poteter', 'kalrabi', 'medister', 'saus'],
  },
  torsk: {
    id: 'torsk',
    name: 'Torsk',
    cookTime: 6,
    sides: ['poteter', 'gulrot', 'smor'],
  },
  grandiosa: {
    id: 'grandiosa',
    name: 'Grandiosa',
    cookTime: 9,
    sides: ['ketchup'],
    boxed: true,
  },
  lutefisk: {
    id: 'lutefisk',
    name: 'Lutefisk',
    cookTime: 8,
    sides: ['poteter', 'bacon', 'ertestuing', 'smor'],
    deadly: 0.9,
  },
};

export const SIDES: Record<SideId, Side> = {
  poteter: { id: 'poteter', name: 'Poteter', amount: 3, kind: 'piece' },
  saus: { id: 'saus', name: 'Saus', amount: 1, kind: 'pour' },
  surkal: { id: 'surkal', name: 'Surkål', amount: 2, kind: 'piece' },
  rodkal: { id: 'rodkal', name: 'Rødkål', amount: 2, kind: 'piece' },
  medister: { id: 'medister', name: 'Medisterkaker', amount: 2, kind: 'piece' },
  kalrabi: { id: 'kalrabi', name: 'Kålrabistappe', amount: 2, kind: 'piece' },
  gulrot: { id: 'gulrot', name: 'Gulrøtter', amount: 3, kind: 'piece' },
  smor: { id: 'smor', name: 'Smeltet smør', amount: 1, kind: 'pour' },
  tyttebaer: { id: 'tyttebaer', name: 'Tyttebær', amount: 1, kind: 'pour' },
  ketchup: { id: 'ketchup', name: 'Ketchup', amount: 1, kind: 'pour' },
  bacon: { id: 'bacon', name: 'Bacon', amount: 2, kind: 'piece' },
  ertestuing: {
    id: 'ertestuing',
    name: 'Ertestuing',
    amount: 2,
    kind: 'piece',
  },
};

export type Order = {
  main: MainId;
  sides: Partial<Record<SideId, number>>;
};

export type Day = {
  name: string;
  intro: string;
  // Det som låses opp denne dagen (alt fra tidligere dager er fortsatt med)
  mains: MainId[];
  sides: SideId[];
  guests: number;
  // Sekunder mellom hver gjest
  interval: number;
  // Hvor lenge en gjest venter før de blir sure (sekunder fra de kommer inn)
  patience: number;
  // Hvor mange forskjellige typer tilbehør en bestilling kan ha
  maxSides: number;
  // Tilbehør som alltid er med i bestillingen denne dagen
  always?: SideId[];
  // Faste bestillinger i stedet for tilfeldige (brukes til sjefen)
  orders?: Order[];
  // Snittet du må over for å klare dagen (0 = alltid bestått)
  pass?: number;
};

export const DAYS: Day[] = [
  {
    name: 'Mandag',
    intro: 'Første dag i julekroa! Kyrne står allerede og venter.',
    mains: ['ribbe'],
    sides: ['poteter', 'saus'],
    guests: 3,
    interval: 20,
    patience: 90,
    maxSides: 2,
    always: ['poteter', 'saus'],
  },
  {
    name: 'Tirsdag',
    intro: 'Surkål og rødkål er kommet inn. Les lappene nøye!',
    mains: [],
    sides: ['surkal', 'rodkal'],
    guests: 4,
    interval: 18,
    patience: 85,
    maxSides: 3,
  },
  {
    name: 'Onsdag',
    intro: 'Pinnekjøtt på menyen, med kålrabistappe og medisterkaker.',
    mains: ['pinnekjott'],
    sides: ['medister', 'kalrabi'],
    guests: 4,
    interval: 17,
    patience: 80,
    maxSides: 3,
  },
  {
    name: 'Torsdag',
    intro: 'Torsk! Den steker fort, så ikke glem den i ovnen.',
    mains: ['torsk'],
    sides: ['gulrot', 'smor'],
    guests: 5,
    interval: 19.5,
    patience: 75,
    maxSides: 3,
  },
  {
    name: 'Fredag',
    intro: 'Fredagstaco er avlyst. Det blir Grandiosa. Og tyttebær til ribba.',
    mains: ['grandiosa'],
    sides: ['tyttebaer', 'ketchup'],
    guests: 5,
    interval: 18.5,
    patience: 70,
    maxSides: 4,
  },
  {
    name: 'Lørdag',
    intro:
      'Julestria er i gang, og lutefisken er kommet. Stek den skikkelig, rå lutefisk har tatt livet av sterkere kuer enn disse.',
    mains: ['lutefisk'],
    sides: ['bacon', 'ertestuing'],
    guests: 6,
    interval: 15.5,
    patience: 65,
    maxSides: 4,
  },
  {
    name: 'Søndag',
    intro:
      'Styreleder-Sverre har bestilt julebord. Fem retter med alt tilbehør, og høye krav. Du må ha snitt på minst 75.',
    mains: [],
    sides: [],
    guests: 5,
    interval: 10,
    patience: 80,
    maxSides: 6,
    pass: 75,
    // Hele menyen, med alt som hører til hver rett
    orders: [
      {
        main: 'ribbe',
        sides: {
          poteter: 3,
          surkal: 2,
          rodkal: 2,
          medister: 2,
          saus: 1,
          tyttebaer: 1,
        },
      },
      {
        main: 'pinnekjott',
        sides: { poteter: 3, kalrabi: 2, medister: 2, saus: 1 },
      },
      { main: 'torsk', sides: { poteter: 3, gulrot: 3, smor: 1 } },
      {
        main: 'lutefisk',
        sides: { poteter: 3, bacon: 2, ertestuing: 2, smor: 1 },
      },
      { main: 'grandiosa', sides: { ketchup: 1 } },
    ],
  },
];

export type Guest = { name: string; org: string; boss: boolean };

export const GUESTS: Guest[] = ROSTER.map((fighter) => ({
  name: fighter.name,
  org: fighter.org,
  boss: false,
}));

export const BOSS_GUEST: Guest = { name: BOSS.name, org: BOSS.org, boss: true };

// Alt som er låst opp til og med en dag
/*
 * Etter uka fortsetter kroa så lenge du vil. Hver ekstra dag kommer det
 * flere gjester, oftere, og de er mindre tålmodige.
 */
const WEEKDAYS = DAYS.map((d) => d.name);

const EXTRA_INTROS = [
  'Ryktet om julekroa har spredt seg. Kyrne står i kø helt ned til Gløshaugen!',
  'Hele linjeforeningen vil ha julemat før eksamen. Nå gjelder det å holde tempoet.',
  'Noen har delt kroa på Snapchat. Det kommer flere enn noensinne.',
  'Kjøkkenet er varmt, kyrne er sultne og ventetiden er kort. Lykke til!',
];

// Konfigurasjonen for en dag. Dag 0 til 6 er uka, alt etter er ekstradager
export const dayConfig = (day: number): Day => {
  if (day < DAYS.length) return DAYS[day];
  const extra = day - DAYS.length + 1;
  return {
    name: WEEKDAYS[day % WEEKDAYS.length],
    intro: EXTRA_INTROS[(extra - 1) % EXTRA_INTROS.length],
    mains: [],
    sides: [],
    guests: Math.min(14, 6 + extra),
    interval: Math.max(7, 15 - extra * 0.8),
    patience: Math.max(35, 62 - extra * 2.5),
    maxSides: Math.min(6, 4 + Math.floor(extra / 3)),
  };
};

export const isExtraDay = (day: number) => day >= DAYS.length;

export const unlocked = (day: number) => {
  const mains = DAYS.slice(0, day + 1).flatMap((d) => d.mains);
  const sides = DAYS.slice(0, day + 1).flatMap((d) => d.sides);
  return { mains, sides };
};
