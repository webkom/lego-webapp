import { mulberry } from '../engine/math';
import type { Vec } from '../engine/math';

export type PlaceId =
  | 'hybel'
  | 'ute'
  | 'realfag'
  | 'a3'
  | 'kantina'
  | 'abakus'
  | 'byen'
  | 'sluppenUte'
  | 'lobby'
  | 'sluppen'
  | 'skogen';
export type Floor = 'wood' | 'lino' | 'carpet' | 'tile' | 'dance' | 'snow';

export type ObjKind =
  | 'bed'
  | 'alarm'
  | 'desk'
  | 'fridge'
  | 'wallet'
  | 'charger'
  | 'seat'
  | 'printer'
  | 'vending'
  | 'dance'
  | 'shelf'
  | 'examSeat'
  | 'toilet'
  | 'bus'
  | 'board'
  | 'coffee'
  | 'sofa'
  | 'pingpong'
  | 'arcade'
  | 'bar'
  | 'lamp'
  | 'bin'
  | 'wreck';

export type Obj = {
  id: string;
  kind: ObjKind;
  x: number;
  y: number;
  label: string;
};

/** A doorway: walk into it and you come out of `toDoor` in `to` */
export type Door = {
  id: string;
  x: number;
  y: number;
  label: string;
  to: PlaceId | 'nattbuss';
  toDoor: string;
  /** The way into the room from this door, where you appear */
  inward: Vec;
};

export type Scene = {
  id: PlaceId;
  name: string;
  /**
   * One character per tile. Walls and things you bump into: '#' wall, 'w' window,
   * 'M' Moholt, 'R' Realfagbygget, 'S' Sluppen, '*' tree, 'l' lamp post, 'u' bus shelter,
   * 'd' desk, 'b' bed, 'n' nightstand, 'i' dresser, 'f' fridge, 'k' counter, 't' table,
   * 'm' vending machine, 'p' printer, 'h' shelf, 'B' bar, 'T' toilet door, 'N' notice board,
   * 'e' bench, 'P' plant, 'o' sofa, 'c' coffee machine, 'a' arcade, 'y' table tennis.
   * Floors: '.' floor or snow, ',' road, '_' rug, '~' dance floor, 's' seat, 'D' door
   */
  rows: string[];
  floor: Floor;
  outdoors: boolean;
  objects: Obj[];
  doors: Door[];
};

const SOLID = new Set([...'#wMRS*ludbnifktmphBTNePoacyKX']);

type DoorSpec = Omit<Door, 'inward'>;

const scene = (
  id: PlaceId,
  name: string,
  floor: Floor,
  rows: string[],
  extra: Obj[],
  doors: DoorSpec[],
  outdoors = false,
): Scene => {
  const objects: Obj[] = [];
  let seat = 0;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== 's') return;
      seat += 1;
      objects.push({
        id: `seat${seat}`,
        kind: id === 'sluppen' ? 'examSeat' : 'seat',
        x: x + 0.5,
        y: y + 0.5,
        label: id === 'sluppen' ? `Plass ${seat}` : 'Lesesalplass',
      });
    }),
  );
  const walk = (x: number, y: number) => {
    const ch = rows[Math.floor(y)]?.[Math.floor(x)];
    return !!ch && !SOLID.has(ch) && ch !== 'D';
  };
  return {
    id,
    name,
    floor,
    outdoors,
    rows,
    objects: [...objects, ...extra],
    doors: doors.map((d) => {
      const inward = [
        { x: 0, y: 1 },
        { x: 0, y: -1 },
        { x: 1, y: 0 },
        { x: -1, y: 0 },
      ].find((v) => walk(d.x + v.x, d.y + v.y)) ?? { x: 0, y: 1 };
      return { ...d, inward };
    }),
  };
};

const FOREST_W = 60;
const forestPath = (x: number) =>
  Math.round(6 + 3 * Math.sin(x / 5) + Math.sin(x / 2.3));

const FOREST = (() => {
  const h = 13;
  const rand = mulberry(1225);
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: FOREST_W }, (_, x) => {
      const a = forestPath(x);
      const b = forestPath(Math.min(FOREST_W - 1, x + 1));
      const path = y >= Math.min(a, b) - 1 && y <= Math.max(a, b) + 1;
      const clearing = (x - 7) ** 2 / 20 + (y - 6) ** 2 / 10 <= 1;
      if (clearing && y === 6 && (x === 6 || x === 7)) return 'X';
      if (x === FOREST_W - 1 && y === a) return '.';
      if (y === 0 || y === h - 1 || x === 0 || x === FOREST_W - 1) return '*';
      if (path || clearing) return '.';
      return rand() < 0.75 ? '*' : '.';
    }).join(''),
  );
})();

export const SCENES: Record<PlaceId, Scene> = {
  hybel: scene(
    'hybel',
    'Hybelen på Moholt',
    'wood',
    [
      '################',
      '#..............#',
      '#.bbb.....dddd.#',
      '#.bbbn.........#',
      '#..............#',
      '#..............#',
      '#............ff#',
      '#............ff#',
      '#..........i...#',
      '#######DD#######',
    ],
    [
      { id: 'bed', kind: 'bed', x: 3, y: 4.3, label: 'Legg deg' },
      { id: 'alarm', kind: 'alarm', x: 5.5, y: 4.3, label: 'Vekkerklokka' },
      { id: 'desk', kind: 'desk', x: 11.5, y: 3.6, label: 'Pulten' },
      { id: 'charger', kind: 'charger', x: 13.6, y: 3.6, label: 'Laderen' },
      { id: 'fridge', kind: 'fridge', x: 13, y: 8.3, label: 'Kjøleskapet' },
      { id: 'wallet', kind: 'wallet', x: 11.5, y: 7.6, label: 'Lommeboka' },
    ],
    [{ id: 'ut', x: 8, y: 9.5, label: 'Ut', to: 'ute', toDoor: 'moholt' }],
  ),
  ute: scene(
    'ute',
    'Moholt og Gløshaugen',
    'snow',
    [
      '************************************',
      '*MMMMMMMMM..........RRRRRRRRRRRRRRR*',
      '*MMMMMMMMM..........RRRRRRRRRRRRRRR*',
      '*MMMMMMMMM....*.....RRRRRRRRRRRRRRR*',
      '*MMMMMMMMM..........RRRRRRRRRRRRRRR*',
      '*MMMMDDMMM..........RRRRRRRDDRRRRRR*',
      '*,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,*',
      '*,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,*',
      '*..*........l....uuu....l.....*....*',
      '*..................................*',
      '......*...........*.........*......*',
      '*..................................*',
      '************************************',
    ],
    [
      { id: 'bus', kind: 'bus', x: 18.5, y: 9.4, label: 'Bussholdeplassen' },
      { id: 'lamp1', kind: 'lamp', x: 12.5, y: 8.6, label: 'Lyktestolpen' },
      { id: 'lamp2', kind: 'lamp', x: 24.5, y: 8.6, label: 'Lyktestolpen' },
    ],
    [
      {
        id: 'moholt',
        x: 6,
        y: 5.5,
        label: 'Hybelen',
        to: 'hybel',
        toDoor: 'ut',
      },
      {
        id: 'realfag',
        x: 28,
        y: 5.5,
        label: 'Realfagbygget',
        to: 'realfag',
        toDoor: 'ut',
      },
      {
        id: 'skog',
        x: 0.5,
        y: 10.5,
        label: 'Skogen',
        to: 'skogen',
        toDoor: 'ut',
      },
    ],
    true,
  ),
  skogen: scene(
    'skogen',
    'Skogen bak Moholt',
    'snow',
    FOREST,
    [
      {
        id: 'wreck',
        kind: 'wreck',
        x: 7,
        y: 6.9,
        label: 'Restene av Mecha-Abakua',
      },
    ],
    [
      {
        id: 'ut',
        x: FOREST_W - 0.5,
        y: forestPath(FOREST_W - 1) + 0.5,
        label: 'Moholt',
        to: 'ute',
        toDoor: 'skog',
      },
    ],
    true,
  ),
  realfag: scene(
    'realfag',
    'Realfagbygget',
    'lino',
    [
      '####DD########DD#######DD#####',
      '#P..........................P#',
      '#............................#',
      '#..NN..............ee........#',
      '#............................#',
      '#............................#',
      '#..........m...............K.#',
      '#............................#',
      '#############DD###############',
    ],
    [
      { id: 'board', kind: 'board', x: 4, y: 4.4, label: 'Oppslagstavla' },
      { id: 'bin', kind: 'bin', x: 27.5, y: 7.4, label: 'Søppelbøtta' },
      {
        id: 'vending',
        kind: 'vending',
        x: 11.5,
        y: 7.4,
        label: 'Brusautomaten',
      },
    ],
    [
      { id: 'a3', x: 5, y: 0.5, label: 'A3 Lesesal', to: 'a3', toDoor: 'ut' },
      {
        id: 'kafe',
        x: 15,
        y: 0.5,
        label: 'Kafé Realfag',
        to: 'kantina',
        toDoor: 'ut',
      },
      {
        id: 'abakus',
        x: 24,
        y: 0.5,
        label: 'Abakus-kontoret',
        to: 'abakus',
        toDoor: 'ut',
      },
      { id: 'ut', x: 14, y: 8.5, label: 'Ut', to: 'ute', toDoor: 'realfag' },
    ],
  ),
  a3: scene(
    'a3',
    'A3 Lesesal',
    'carpet',
    [
      '######################',
      '#wwwwwwwwwwwwwwwwwwww#',
      '#....................#',
      '#.dddd..dddd..dddd...#',
      '#.ssss..ssss..ssss...#',
      '#....................#',
      '#.dddd..dddd..dddd...#',
      '#.ssss..ssss..ssss...#',
      '#....................#',
      '#.dddd..dddd..dddd.p.#',
      '#.ssss..ssss..ssss...#',
      '#....................#',
      '##########DD##########',
    ],
    [{ id: 'printer', kind: 'printer', x: 19.5, y: 10.3, label: 'Skriveren' }],
    [
      {
        id: 'ut',
        x: 11,
        y: 12.5,
        label: 'Gangen',
        to: 'realfag',
        toDoor: 'a3',
      },
    ],
  ),
  kantina: scene(
    'kantina',
    'Kafé Realfag',
    'tile',
    [
      '##################',
      '#................#',
      '#kkkkkkkk....mm..#',
      '#................#',
      '#..tt..tt..tt....#',
      '#..tt..tt..tt....#',
      '#................#',
      '#..tt..tt..tt....#',
      '#..tt..tt..tt....#',
      '#................#',
      '########DD########',
    ],
    [{ id: 'vending', kind: 'vending', x: 14, y: 3.4, label: 'Brusautomaten' }],
    [
      {
        id: 'ut',
        x: 9,
        y: 10.5,
        label: 'Gangen',
        to: 'realfag',
        toDoor: 'kafe',
      },
    ],
  ),
  abakus: scene(
    'abakus',
    'Abakus-kontoret',
    'carpet',
    [
      '##################',
      '#wwwwwwwwwwwwwwww#',
      '#oooo.......cc.aa#',
      '#.......____.....#',
      '#..tt...____..yyy#',
      '#..tt...____..yyy#',
      '#................#',
      '#oooo............#',
      '#................#',
      '########DD########',
    ],
    [
      { id: 'coffee', kind: 'coffee', x: 12.5, y: 3.4, label: 'Kaffemaskinen' },
      {
        id: 'arcade',
        kind: 'arcade',
        x: 15.5,
        y: 3.4,
        label: 'Abakus-arkaden',
      },
      { id: 'sofa', kind: 'sofa', x: 2.5, y: 8.4, label: 'Sofaen' },
      { id: 'pingpong', kind: 'pingpong', x: 15, y: 6.4, label: 'Bordtennis' },
    ],
    [
      {
        id: 'ut',
        x: 9,
        y: 9.5,
        label: 'Gangen',
        to: 'realfag',
        toDoor: 'abakus',
      },
    ],
  ),
  byen: scene(
    'byen',
    'Samfundet, Diskoteket',
    'wood',
    [
      '##################',
      '#BBBB........BBBB#',
      '#................#',
      '#...~~~~~~~~~~...#',
      '#...~~~~~~~~~~...#',
      '#...~~~~~~~~~~...#',
      '#...~~~~~~~~~~...#',
      '#................#',
      '#................#',
      '########DD########',
    ],
    [
      { id: 'dance', kind: 'dance', x: 9, y: 5, label: 'Dans!' },
      { id: 'bar', kind: 'bar', x: 2.5, y: 2.4, label: 'Baren' },
    ],
    [
      {
        id: 'ut',
        x: 9,
        y: 9.5,
        label: 'Nattbussen hjem',
        to: 'nattbuss',
        toDoor: '',
      },
    ],
  ),
  sluppenUte: scene(
    'sluppenUte',
    'Sluppen',
    'snow',
    [
      '****************************',
      '*..........SSSSSSSSSSSSSS..*',
      '*..........SSSSSSSSSSSSSS..*',
      '*..........SSSSSSDDSSSSSS..*',
      '*..........................*',
      '*..........................*',
      '*..........................*',
      '*..*......l.........l...*..*',
      '*,,,,,,,,,,,,,,,,,,,,,,,,,,*',
      '*,,,,,,,,,,,,,,,,,,,,,,,,,,*',
      '*..uuu.....................*',
      '*..........*.........*.....*',
      '****************************',
    ],
    [
      { id: 'bus', kind: 'bus', x: 4.5, y: 11.4, label: 'Bussholdeplassen' },
      { id: 'lamp1', kind: 'lamp', x: 10.5, y: 7.6, label: 'Lyktestolpen' },
      { id: 'lamp2', kind: 'lamp', x: 20.5, y: 7.6, label: 'Lyktestolpen' },
    ],
    [
      {
        id: 'inn',
        x: 18,
        y: 3.5,
        label: 'Eksamenslokalene',
        to: 'lobby',
        toDoor: 'ut',
      },
    ],
    true,
  ),
  lobby: scene(
    'lobby',
    'Sluppen, registrering',
    'lino',
    [
      '######DD##########',
      '#................#',
      '#.kkkk.......hhh.#',
      '#................#',
      '#................#',
      '#................#',
      '#................#',
      '#................#',
      '########DD########',
    ],
    [{ id: 'shelf', kind: 'shelf', x: 14.5, y: 3.4, label: 'Mobilhylla' }],
    [
      {
        id: 'sal',
        x: 7,
        y: 0.5,
        label: 'Eksamenssalen',
        to: 'sluppen',
        toDoor: 'ut',
      },
      { id: 'ut', x: 9, y: 8.5, label: 'Ut', to: 'sluppenUte', toDoor: 'inn' },
    ],
  ),
  sluppen: scene(
    'sluppen',
    'Eksamenssalen',
    'lino',
    [
      '########################',
      '#......................#',
      '#.d.d.d.d.d.d.d.d.d.d..#',
      '#.s.s.s.s.s.s.s.s.s.s..#',
      '#......................#',
      '#.d.d.d.d.d.d.d.d.d.d..#',
      '#.s.s.s.s.s.s.s.s.s.s..#',
      '#......................T',
      '#.d.d.d.d.d.d.d.d.d.d..#',
      '#.s.s.s.s.s.s.s.s.s.s..#',
      '#......................#',
      '#......................#',
      '#......................#',
      '###########DD###########',
    ],
    [{ id: 'toilet', kind: 'toilet', x: 22.6, y: 7.5, label: 'Toalettet' }],
    [
      {
        id: 'ut',
        x: 12,
        y: 13.5,
        label: 'Registreringen',
        to: 'lobby',
        toDoor: 'sal',
      },
    ],
  ),
};

export const tileAt = (s: Scene, x: number, y: number) =>
  s.rows[Math.floor(y)]?.[Math.floor(x)] ?? '#';

export const isSolid = (s: Scene, x: number, y: number) =>
  SOLID.has(tileAt(s, x, y));

export const PLACE_NAMES: Record<PlaceId, string> = {
  hybel: 'Hybelen',
  ute: 'Moholt og Gløshaugen',
  realfag: 'Realfagbygget',
  a3: 'A3 Lesesal',
  kantina: 'Kafé Realfag',
  abakus: 'Abakus-kontoret',
  byen: 'Samfundet',
  sluppenUte: 'Sluppen',
  lobby: 'Sluppen, registrering',
  sluppen: 'Eksamenssalen',
  skogen: 'Skogen bak Moholt',
};
