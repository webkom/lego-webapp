export const WIDTH = 480;
export const HEIGHT = 270;

// Avstanden fra midten av tunnelen ut til hver vegg
export const APOTHEM = 2;
// Lengden på én rad med fliser
export const TILE = 1;
const LANE_TARGET = 0.8;
const GRAVITY = 22;
const JUMP = 6.2;
const LATERAL = 6.5;
const COYOTE = 0.09;
const JUMP_BUFFER = 0.14;
// Under denne høyden er du for langt nede i hullet til å klatre opp igjen
const LEDGE = -0.2;
const FALL_LIMIT = -3.5;
const SAFE_START = 10;
const FIRST_GAP = 30;
export const DEATH_PAUSE = 1;
// Slipper du hoppknappen tidlig, kuttes farten oppover: korte og lange hopp
const JUMP_CUT = 0.45;
// Farten starter litt lavere og når full fart etter RAMP_TIME sekunder
const START_SPEED = 0.85;
const RAMP_TIME = 2;
const HARD_LANDING = -4;
export const LAND_TIME = 0.15;

export type Level = {
  // Bare nivåer med navn får navnet vist
  name?: string;
  sides: number;
  length: number;
  speed: number;
  // Sjanse per rad for et tilfeldig hull, og hvor store hullene kan bli
  holeRate: number;
  holeWidth: number;
  holeLength: number;
  // Sjanse per rad for at en hel vegg forsvinner i noen rader
  wipeRate: number;
  // Sjanse per rad for et hull over hele tunnelen som må hoppes over
  gapRate: number;
  maxGap: number;
  hue: number;
  seed: number;
};

export const LEVELS: Level[] = [
  {
    name: 'Katakombene under Stripa',
    sides: 4,
    length: 140,
    speed: 8,
    holeRate: 0.14,
    holeWidth: 2,
    holeLength: 3,
    wipeRate: 0,
    gapRate: 0.025,
    maxGap: 2,
    hue: 35,
    seed: 11,
  },
  {
    sides: 4,
    length: 180,
    speed: 9,
    holeRate: 0.22,
    holeWidth: 3,
    holeLength: 4,
    wipeRate: 0.03,
    gapRate: 0.03,
    maxGap: 3,
    hue: 270,
    seed: 23,
  },
  {
    sides: 6,
    length: 200,
    speed: 9.5,
    holeRate: 0.26,
    holeWidth: 3,
    holeLength: 4,
    wipeRate: 0.04,
    gapRate: 0.03,
    maxGap: 3,
    hue: 160,
    seed: 37,
  },
  {
    sides: 6,
    length: 230,
    speed: 10.5,
    holeRate: 0.32,
    holeWidth: 4,
    holeLength: 5,
    wipeRate: 0.05,
    gapRate: 0.035,
    maxGap: 3,
    hue: 200,
    seed: 41,
  },
  {
    sides: 8,
    length: 260,
    speed: 11,
    holeRate: 0.36,
    holeWidth: 4,
    holeLength: 6,
    wipeRate: 0.06,
    gapRate: 0.04,
    maxGap: 3,
    hue: 0,
    seed: 53,
  },
];

export type Tunnel = {
  sides: number;
  lanes: number;
  cols: number;
  rows: number;
  laneWidth: number;
  // 1 = flis, 0 = hull. Indeks: rad * cols + kolonne
  tiles: Uint8Array;
};

// Liten deterministisk tilfeldighetsgenerator, så et nivå alltid blir likt
const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const buildTunnel = (level: Level): Tunnel => {
  const random = mulberry32(level.seed);
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));

  const sideWidth = 2 * APOTHEM * Math.tan(Math.PI / level.sides);
  const lanes = Math.max(2, Math.round(sideWidth / LANE_TARGET));
  const cols = level.sides * lanes;
  const rows = level.length;
  const tiles = new Uint8Array(rows * cols).fill(1);
  const wrap = (col: number) => ((col % cols) + cols) % cols;
  const clear = (row: number, col: number) => {
    if (row >= SAFE_START && row < rows - 6) tiles[row * cols + wrap(col)] = 0;
  };

  // 1) Tilfeldige hull
  for (let row = SAFE_START; row < rows; row++) {
    if (random() < level.holeRate) {
      const col = int(0, cols - 1);
      const width = int(1, level.holeWidth);
      const length = int(1, level.holeLength);
      for (let r = row; r < row + length; r++) {
        for (let c = col; c < col + width; c++) clear(r, c);
      }
    }
    // 2) En hel vegg forsvinner
    if (random() < level.wipeRate) {
      const side = int(0, level.sides - 1);
      const length = int(3, 8);
      for (let r = row; r < row + length; r++) {
        for (let lane = 0; lane < lanes; lane++) clear(r, side * lanes + lane);
      }
    }
  }

  // 3) En sti som alltid finnes, bortsett fra hull du må hoppe over
  let path = Math.floor(lanes / 2);
  // Ingen tvungne hopp før du har nådd full fart (se RAMP_TIME)
  let calm = FIRST_GAP;
  let lastDrift = 0;
  for (let row = 0; row < rows; row++) {
    if (row > calm && random() < level.gapRate) {
      const gap = int(1, level.maxGap);
      for (let r = row; r < row + gap; r++) {
        for (let c = 0; c < cols; c++) clear(r, c);
      }
      row += gap - 1;
      calm = row + 4;
      continue;
    }
    // Stien flytter seg maks én bane annenhver rad, så du rekker å følge den
    if (row > calm && row - lastDrift > 1 && random() < 0.35) {
      path = wrap(path + (random() < 0.5 ? -1 : 1));
      lastDrift = row;
    }
    tiles[row * cols + path] = 1;
  }

  return {
    sides: level.sides,
    lanes,
    cols,
    rows,
    laneWidth: sideWidth / lanes,
    tiles,
  };
};

export type Phase = 'ready' | 'running' | 'dead' | 'cleared';

export type State = {
  phase: Phase;
  // z: hvor langt inn i tunnelen, u: hvor rundt tunnelen (i baner)
  z: number;
  u: number;
  // y: høyde over gulvet du står på, vy: fart opp/ned
  y: number;
  vy: number;
  grounded: boolean;
  sinceGround: number;
  jumpQueued: number;
  camera: number;
  deaths: number;
  timer: number;
  runTime: number;
  // Teller ned etter en landing, brukes til å klemme kua og lage støv
  landed: number;
};

export type Input = { left: boolean; right: boolean };

const wrapAngle = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

export const sideAngle = (tunnel: Tunnel, side: number) =>
  (side * 2 * Math.PI) / tunnel.sides;

export const createGame = (levelIndex: number) => {
  const level = LEVELS[levelIndex];
  const tunnel = buildTunnel(level);
  const input: Input = { left: false, right: false };

  const fresh = (): State => ({
    phase: 'ready',
    z: 0,
    u: tunnel.lanes / 2,
    y: 0,
    vy: 0,
    grounded: true,
    sinceGround: 0,
    jumpQueued: 0,
    camera: 0,
    deaths: 0,
    timer: 0,
    runTime: 0,
    landed: 0,
  });
  const state = fresh();

  const sideOf = (u: number) => Math.floor(u / tunnel.lanes);

  const tileAt = (z: number, u: number) => {
    const row = Math.floor(z / TILE);
    if (row < 0) return true;
    if (row >= tunnel.rows) return false;
    const col = Math.floor(u) % tunnel.cols;
    return tunnel.tiles[row * tunnel.cols + col] === 1;
  };

  const restart = () => {
    const deaths = state.deaths + 1;
    Object.assign(state, fresh(), { deaths, phase: 'running' });
  };

  const speed = () =>
    level.speed *
    Math.min(1, START_SPEED + ((1 - START_SPEED) * state.runTime) / RAMP_TIME);

  const step = (dt: number) => {
    state.landed = Math.max(0, state.landed - dt);
    if (state.phase === 'dead') {
      state.timer -= dt;
      state.vy -= GRAVITY * dt;
      state.y += state.vy * dt;
      state.z += level.speed * 0.4 * dt;
      if (state.timer <= 0) restart();
      return;
    }
    if (state.phase !== 'running') return;
    state.runTime += dt;

    // Fremover og til siden
    state.z += speed() * dt;
    const lateral = (Number(input.right) - Number(input.left)) * LATERAL * dt;
    state.u =
      (((state.u + lateral / tunnel.laneWidth) % tunnel.cols) + tunnel.cols) %
      tunnel.cols;

    // Opp og ned: tyngdekraften drar alltid mot veggen du er over
    state.jumpQueued = Math.max(0, state.jumpQueued - dt);
    state.sinceGround += dt;
    if (
      state.jumpQueued > 0 &&
      (state.grounded || state.sinceGround < COYOTE)
    ) {
      state.vy = JUMP;
      state.grounded = false;
      state.jumpQueued = 0;
      state.sinceGround = COYOTE;
    }
    state.vy -= GRAVITY * dt;
    state.y += state.vy * dt;

    if (state.y <= 0 && state.y > LEDGE && tileAt(state.z, state.u)) {
      if (!state.grounded && state.vy < HARD_LANDING) state.landed = LAND_TIME;
      state.y = 0;
      state.vy = 0;
      state.grounded = true;
      state.sinceGround = 0;
    } else if (state.y < 0) {
      state.grounded = false;
    }

    // Kameraet roterer mykt til veggen du står på blir gulvet
    const target = sideAngle(tunnel, sideOf(state.u));
    state.camera = wrapAngle(
      state.camera + wrapAngle(target - state.camera) * Math.min(1, dt * 9),
    );

    if (state.y < FALL_LIMIT) {
      state.phase = 'dead';
      state.timer = DEATH_PAUSE;
    } else if (state.z >= tunnel.rows * TILE) {
      state.phase = 'cleared';
    }
  };

  return {
    state,
    level,
    tunnel,
    input,
    step,
    sideOf,
    start: () => {
      if (state.phase === 'ready') state.phase = 'running';
    },
    speed,
    jump: () => {
      state.jumpQueued = JUMP_BUFFER;
    },
    releaseJump: () => {
      if (state.vy > 0) state.vy *= JUMP_CUT;
    },
  };
};

export type Game = ReturnType<typeof createGame>;
