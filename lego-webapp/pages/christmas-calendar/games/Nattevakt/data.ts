import { BOSS, ROSTER } from '~/pages/christmas-calendar/games/Bodegaen/roster';

/*
 * Kartet over kroa om natta. Kuene starter ved disken og går rom for rom
 * mot en av de to dørene inn til vaktrommet. Med lyset ser du gangen
 * gjennom vinduet, og døra gjennom døråpningen. Dørene har også hvert sitt
 * kamera, men kameraet bruker strøm og tar tid å sjekke.
 */
export type Room =
  | 'disk'
  | 'sal'
  | 'kjokken'
  | 'kjol'
  | 'gangV'
  | 'gangH'
  | 'dorV'
  | 'dorH';

export type Side = 'V' | 'H';

export const CAMS: { id: Room; label: string; name: string }[] = [
  { id: 'disk', label: 'CAM 1', name: 'Disken' },
  { id: 'sal', label: 'CAM 2', name: 'Spisesalen' },
  { id: 'kjokken', label: 'CAM 3', name: 'Kjøkkenet' },
  { id: 'kjol', label: 'CAM 4', name: 'Kjølerommet' },
  { id: 'gangV', label: 'CAM 5', name: 'Venstre gang' },
  { id: 'gangH', label: 'CAM 6', name: 'Høyre gang' },
  // Rett utenfor dørene, så du kan sjekke om noen står der før du åpner
  { id: 'dorV', label: 'CAM 7', name: 'Venstre dør' },
  { id: 'dorH', label: 'CAM 8', name: 'Høyre dør' },
];

export type CowId = 'petter' | 'bjarne' | 'sigrid' | 'kari' | 'sverre';

export type CowSpec = {
  id: CowId;
  name: string;
  // Organisasjonen kua tilhører i Bodegaen
  org: string;
  // Rommene kua går gjennom, i rekkefølge. Siste rom er en dør
  route: Room[];
  // Hvor ofte kua blir sendt ut fra disken natt 1-5, sammenlignet med de
  // andre kuene samme natt (0 = er ikke med den natta)
  ai: number[];
  // Sekunder mellom hver gang kua prøver å flytte seg
  interval: number;
  // Spurter fra gangen til døra i stedet for å vente
  sprint?: boolean;
  // Kan hoppe over et rom og komme to rom fram på en gang
  skip?: boolean;
};

const named = (org: string) =>
  ROSTER.find((fighter) => fighter.org === org)?.name ?? org;

/*
 * Hver natt kommer en ny ku med sin egen vri. Spillet sender ut én ku om
 * gangen (se utsenderen i game.ts). Den nye kua blir valgt oftest, og de
 * som har vært med en stund sjeldnere. Det som blir vanskeligere er at de
 * nye oppfører seg annerledes, og at kuene kommer litt oftere hver natt.
 */
export const COWS: CowSpec[] = [
  {
    // Du er Abaku, så det er Prod-Petter fra Webkom som kommer først.
    // Helt vanlig: går rom for rom på venstre side
    id: 'petter',
    name: named('webkom'),
    org: 'webkom',
    route: ['disk', 'sal', 'gangV', 'dorV'],
    ai: [6, 4, 3, 2, 2],
    interval: 5,
  },
  {
    // Også helt vanlig, men på høyre side
    id: 'bjarne',
    name: named('bedkom'),
    org: 'bedkom',
    route: ['disk', 'kjokken', 'gangH', 'dorH'],
    ai: [0, 4, 3, 2, 2],
    interval: 5,
  },
  {
    // Shot-Sigrid er rask: når hun først er i gangen, spurter hun til døra
    id: 'sigrid',
    name: named('labamba'),
    org: 'labamba',
    route: ['disk', 'sal', 'gangH', 'dorH'],
    ai: [0, 0, 5, 3, 3],
    interval: 5,
    sprint: true,
  },
  {
    // Kari kan hoppe over et rom, så hun dukker opp uten forvarsel
    id: 'kari',
    name: named('koskom'),
    org: 'koskom',
    route: ['disk', 'kjol', 'gangV', 'dorV'],
    ai: [0, 0, 0, 5, 3],
    interval: 5,
    skip: true,
  },
  {
    // Sverre velger side på nytt hver gang og hopper også over rom
    id: 'sverre',
    name: BOSS.name,
    org: BOSS.org,
    route: ['disk', 'gangV', 'dorV'],
    ai: [0, 0, 0, 0, 5],
    interval: 4.5,
    skip: true,
  },
];

export const cowById = (id: CowId) =>
  COWS.find((cow) => cow.id === id) ?? COWS[0];

export const NIGHTS = 5;
// Én time i spillet varer så mange sekunder (natta er 00:00 til 06:00)
export const HOUR = 25;
export const NIGHT_LENGTH = HOUR * 6;
