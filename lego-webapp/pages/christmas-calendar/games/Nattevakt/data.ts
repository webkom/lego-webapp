import { BOSS, ROSTER } from '~/pages/christmas-calendar/games/Bodegaen/roster';

/*
 * Kartet over kroa om natta. Kuene starter ved disken og går rom for rom
 * mot en av de to dørene inn til vaktrommet. Dørene har ikke kamera:
 * der ser du dem bare hvis du skrur på lyset.
 */
export type Room =
  'disk' | 'sal' | 'kjokken' | 'kjol' | 'gangV' | 'gangH' | 'dorV' | 'dorH';

export type Side = 'V' | 'H';

export const CAMS: { id: Room; label: string; name: string }[] = [
  { id: 'disk', label: 'CAM 1', name: 'Disken' },
  { id: 'sal', label: 'CAM 2', name: 'Spisesalen' },
  { id: 'kjokken', label: 'CAM 3', name: 'Kjøkkenet' },
  { id: 'kjol', label: 'CAM 4', name: 'Kjølerommet' },
  { id: 'gangV', label: 'CAM 5', name: 'Venstre gang' },
  { id: 'gangH', label: 'CAM 6', name: 'Høyre gang' },
];

export type CowId = 'abaku' | 'bjarne' | 'sigrid' | 'kari' | 'sverre';

export type CowSpec = {
  id: CowId;
  name: string;
  // null betyr Abaku selv, ellers organisasjonen kua tilhører i Bodegaen
  org: string | null;
  // Rommene kua går gjennom, i rekkefølge. Siste rom er en dør
  route: Room[];
  // Hvor aggressiv kua er natt 1-5 (0 = sover, 20 = går hver gang den kan)
  ai: number[];
  // Sekunder mellom hver gang kua prøver å flytte seg
  interval: number;
};

const named = (org: string) =>
  ROSTER.find((fighter) => fighter.org === org)?.name ?? org;

export const COWS: CowSpec[] = [
  {
    id: 'abaku',
    name: 'Abaku',
    org: null,
    route: ['disk', 'sal', 'gangV', 'dorV'],
    ai: [5, 7, 9, 11, 12],
    interval: 5,
  },
  {
    id: 'bjarne',
    name: named('bedkom'),
    org: 'bedkom',
    route: ['disk', 'kjokken', 'gangH', 'dorH'],
    ai: [0, 6, 8, 10, 12],
    interval: 5,
  },
  {
    id: 'sigrid',
    name: named('labamba'),
    org: 'labamba',
    route: ['disk', 'sal', 'gangH', 'dorH'],
    ai: [0, 0, 7, 10, 12],
    interval: 4.5,
  },
  {
    id: 'kari',
    name: named('koskom'),
    org: 'koskom',
    route: ['disk', 'kjol', 'gangV', 'dorV'],
    ai: [0, 0, 0, 8, 12],
    interval: 4.5,
  },
  {
    // Sverre hopper over rommene og går rett mot en tilfeldig dør
    id: 'sverre',
    name: BOSS.name,
    org: BOSS.org,
    route: ['disk', 'gangV', 'dorV'],
    ai: [0, 0, 0, 0, 10],
    interval: 3.5,
  },
];

export const cowById = (id: CowId) =>
  COWS.find((cow) => cow.id === id) ?? COWS[0];

export const NIGHTS = 5;
// Én time i spillet varer så mange sekunder (natta er 00:00 til 06:00)
export const HOUR = 40;
export const NIGHT_LENGTH = HOUR * 6;
