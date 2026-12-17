export type Dir = 'up' | 'down' | 'left' | 'right';

// . ice, _ floor, t thin ice, x cracked ice, # rock, O hole, F filled hole, E stairs
export type Tile = '.' | '_' | 't' | 'x' | '#' | 'O' | 'F' | 'E';

export type FloorState = {
  tiles: Tile[];
  player: number;
  boulders: number[];
  facing: Dir;
};

export type Floor = { width: number; height: number; start: FloorState };

export type MoveResult = {
  state: FloorState;
  steps: number;
  fell: boolean;
  won: boolean;
};

const DELTAS: Record<Dir, [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

// S start (floor), B boulder on floor, b boulder on ice
export const parseFloor = (rows: string[]): Floor => {
  const cells = rows.join('').split('');
  return {
    width: rows[0].length,
    height: rows.length,
    start: {
      tiles: cells.map((c) =>
        c === 'S' || c === 'B' ? '_' : c === 'b' ? '.' : (c as Tile),
      ),
      player: cells.indexOf('S'),
      boulders: cells.flatMap((c, i) => (c === 'B' || c === 'b' ? [i] : [])),
      facing: 'down',
    },
  };
};

export const FLOORS = [
  [
    '_#......#_..',
    '.#..#.#...._',
    '###_.#....#.',
    '#..._.##.#..',
    '.##..##.#...',
    '##.#..#..._.',
    '.....##_....',
    '...#.#......',
    '#.#_##...._#',
    '......##...#',
    '_......_##..',
    '#.....#S#E..',
  ],
  [
    'ttttt#tttt',
    'tttttttttE',
    'tttt#tt#tt',
    'ttttttt#tt',
    'tttttttttt',
    't#ttttt#tt',
    'ttt#t#tttt',
    'tttttttttt',
    'tttttttttt',
    'tttttS#ttt',
  ],
  [
    '....#.#.......',
    '..............',
    '#......#.#...#',
    '.......##.E#..',
    '#b........#...',
    '.......#...##.',
    '.##...##.#....',
    '...#....#.#...',
    '#....#...O....',
    '#.....#...##..',
    '......#...##._',
    '.#..#._..b...#',
    '..#...#.......',
    '.S.#...#._....',
  ],
].map(parseFloor);

const step = ({ width, height }: Floor, i: number, dir: Dir) => {
  const [dr, dc] = DELTAS[dir];
  const r = Math.floor(i / width) + dr;
  const c = (i % width) + dc;
  return r < 0 || r >= height || c < 0 || c >= width ? -1 : r * width + c;
};

export const stairsOpen = (tiles: Tile[]) => !tiles.includes('t');

const isWalkable = (tile: Tile) => tile === '.' || tile === '_' || tile === 'F';

export const move = (
  floor: Floor,
  state: FloorState,
  dir: Dir,
): MoveResult | null => {
  const tiles = [...state.tiles];
  const boulders = [...state.boulders];
  const first = step(floor, state.player, dir);
  if (first < 0) return null;

  const pushed = boulders.indexOf(first);
  if (pushed >= 0) {
    let b = first;
    let steps = 0;
    for (;;) {
      const n = step(floor, b, dir);
      if (n < 0 || boulders.includes(n)) break;
      if (tiles[n] === 'O') {
        tiles[n] = 'F';
        b = -1;
        steps++;
        break;
      }
      if (!isWalkable(tiles[n])) break;
      b = n;
      steps++;
      if (tiles[n] !== '.') break;
    }
    if (!steps) return null;
    boulders[pushed] = b;
    return {
      state: { tiles, player: state.player, boulders, facing: dir },
      steps,
      fell: false,
      won: false,
    };
  }

  if (tiles[state.player] === 't') tiles[state.player] = 'x';
  const open = stairsOpen(tiles);
  let p = state.player;
  let steps = 0;
  for (;;) {
    const n = step(floor, p, dir);
    if (n < 0 || boulders.includes(n)) break;
    const tile = tiles[n];
    if (tile === '#' || tile === 'O' || (tile === 'E' && !open)) break;
    p = n;
    steps++;
    if (tile === 'x') {
      return {
        state: { tiles, player: p, boulders, facing: dir },
        steps,
        fell: true,
        won: false,
      };
    }
    if (tile !== '.') break;
  }
  if (!steps) return null;
  return {
    state: { tiles, player: p, boulders, facing: dir },
    steps,
    fell: false,
    won: tiles[p] === 'E',
  };
};
