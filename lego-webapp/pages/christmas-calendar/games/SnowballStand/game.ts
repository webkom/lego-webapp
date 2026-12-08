export const WIDTH = 160;
export const HEIGHT = 160;
export const BAND = 32;
export const COOLDOWN = 0.4;
export const HEARTS = 3;
export const LEAVE = 0.3;
export const KOMBO = 3;
export const SLOTS = [16, 48, 80, 112, 144];
export const ROWS = [
  { y: 104, flight: 0.3 },
  { y: 72, flight: 0.42 },
  { y: 40, flight: 0.55 },
];

const TOP = ROWS[ROWS.length - 1].y - BAND / 2;
const EDGE = 16;
const MARGIN = 8;
const BLOCK = 2;
const CLEARANCE = 24;
const TURNS = 4;
const FROZEN_STAY = 1.6;
const REACH = { target: 11, penguin: 7 };

export type Level = {
  duration: number;
  goal: number;
  spawnEvery: number;
  upTime: number;
  maxUp: number;
  penguinShare: number;
  sliderShare: number;
  sliderSpeed: number;
  penguinSliders: boolean;
  frozenShare: number;
  spinnerShare: number;
  spin: number;
  obstacles: { row: number; speed: number; width: number }[];
};

export const LEVELS: Level[] = [
  {
    duration: 35,
    goal: 230,
    spawnEvery: 0.9,
    upTime: 1.9,
    maxUp: 4,
    penguinShare: 0.18,
    sliderShare: 0.3,
    sliderSpeed: 32,
    penguinSliders: false,
    frozenShare: 0,
    spinnerShare: 0,
    spin: 0,
    obstacles: [{ row: 2, speed: 22, width: 16 }],
  },
  {
    duration: 50,
    goal: 290,
    spawnEvery: 0.75,
    upTime: 1.7,
    maxUp: 5,
    penguinShare: 0.22,
    sliderShare: 0.35,
    sliderSpeed: 42,
    penguinSliders: true,
    frozenShare: 0.25,
    spinnerShare: 0,
    spin: 0,
    obstacles: [
      { row: 1, speed: 28, width: 32 },
      { row: 2, speed: -36, width: 16 },
    ],
  },
  {
    duration: 65,
    goal: 330,
    spawnEvery: 0.65,
    upTime: 1.5,
    maxUp: 6,
    penguinShare: 0.24,
    sliderShare: 0.4,
    sliderSpeed: 50,
    penguinSliders: true,
    frozenShare: 0.2,
    spinnerShare: 0.25,
    spin: 1.4,
    obstacles: [
      { row: 0, speed: 26, width: 16 },
      { row: 1, speed: -34, width: 32 },
      { row: 2, speed: 44, width: 16 },
    ],
  },
];

export type Kind = 'target' | 'penguin';

export type Entity = {
  kind: Kind;
  row: number;
  x: number;
  vx: number;
  age: number;
  left: number;
  hit: boolean;
  ice: number;
  spin: number;
  turn: number;
};

export type Obstacle = { row: number; x: number; vx: number; width: number };

export type Ball = { row: number; x: number; age: number };

export type Outcome = {
  kind: 'hit' | 'crack' | 'penguin' | 'miss' | 'blocked';
  row: number;
  x: number;
  points: number;
};

export type Status = 'ready' | 'playing' | 'won' | 'lost';

export type State = {
  status: Status;
  time: number;
  score: number;
  hearts: number;
  streak: number;
  cooldown: number;
  spawnIn: number;
  entities: Entity[];
  obstacles: Obstacle[];
  balls: Ball[];
  outcomes: Outcome[];
};

export type Game = {
  state: State;
  start: () => void;
  step: (dt: number) => void;
  throwAt: (x: number, y: number) => boolean;
};

export const rowAt = (y: number): number | undefined => {
  const band = Math.floor((y - TOP) / BAND);
  return band < 0 || band >= ROWS.length ? undefined : ROWS.length - 1 - band;
};

export const createGame = (
  level: Level,
  hearts: number,
  random: () => number = Math.random,
): Game => {
  const state: State = {
    status: 'ready',
    time: level.duration,
    score: 0,
    hearts,
    streak: 0,
    cooldown: 0,
    spawnIn: level.spawnEvery,
    entities: [],
    obstacles: level.obstacles.map(({ row, speed, width }) => ({
      row,
      x: WIDTH / 2,
      vx: speed,
      width,
    })),
    balls: [],
    outcomes: [],
  };

  const pick = <T>(options: T[]): T =>
    options[Math.floor(random() * options.length)];

  const spawnSlider = (kind: Kind, ice: number) => {
    const rows = ROWS.map((_, row) => row).filter(
      (row) => !state.entities.some((e) => e.row === row && e.vx !== 0),
    );
    if (rows.length === 0) return;
    const row = pick(rows);
    const direction = random() < 0.5 ? 1 : -1;
    state.entities.push({
      kind,
      row,
      x: direction > 0 ? -EDGE : WIDTH + EDGE,
      vx: direction * level.sliderSpeed,
      age: 0,
      left: Infinity,
      hit: false,
      ice,
      spin: 0,
      turn: 0,
    });
  };

  const spawnPopup = (kind: Kind, ice: number, spin: number) => {
    const spots = ROWS.flatMap((_, row) =>
      SLOTS.map((x) => ({ row, x })),
    ).filter(
      ({ row, x }) =>
        !state.entities.some(
          (e) => e.row === row && Math.abs(e.x - x) < CLEARANCE,
        ) &&
        !state.obstacles.some(
          (o) => o.row === row && Math.abs(o.x - x) < o.width / 2 + EDGE,
        ),
    );
    if (spots.length === 0) return;
    const { row, x } = pick(spots);
    const stay = spin > 0 ? spin * TURNS : level.upTime;
    state.entities.push({
      kind,
      row,
      x,
      vx: 0,
      age: 0,
      left: ice > 0 ? stay * FROZEN_STAY : stay,
      hit: false,
      ice,
      spin,
      turn: spin,
    });
  };

  const spawn = () => {
    if (state.entities.filter((e) => e.left > 0).length >= level.maxUp) return;
    const kind: Kind = random() < level.penguinShare ? 'penguin' : 'target';
    const slides = random() < level.sliderShare;
    const variant = random();
    const frozen = kind === 'target' && variant < level.frozenShare;
    const spins =
      kind === 'target' &&
      !frozen &&
      variant < level.frozenShare + level.spinnerShare;
    const ice = frozen ? 2 : 0;
    if (slides && (kind === 'target' || level.penguinSliders)) {
      spawnSlider(kind, ice);
      return;
    }
    spawnPopup(kind, ice, spins ? level.spin : 0);
  };

  const struck = (ball: Ball): Entity | undefined =>
    state.entities
      .filter(
        (e) =>
          e.row === ball.row &&
          e.left > 0 &&
          Math.abs(e.x - ball.x) <= REACH[e.kind],
      )
      .sort((a, b) => Math.abs(a.x - ball.x) - Math.abs(b.x - ball.x))[0];

  const miss = (ball: Ball, kind: 'miss' | 'blocked') => {
    state.streak = 0;
    state.outcomes.push({ kind, row: ball.row, x: ball.x, points: 0 });
  };

  const land = (ball: Ball) => {
    if (state.status !== 'playing') return;
    const blocked = state.obstacles.some(
      (o) => o.row === ball.row && Math.abs(o.x - ball.x) < o.width / 2 + BLOCK,
    );
    if (blocked) return miss(ball, 'blocked');
    const entity = struck(ball);
    if (!entity) return miss(ball, 'miss');
    if (entity.ice === 2) {
      entity.ice = 1;
      state.outcomes.push({
        kind: 'crack',
        row: ball.row,
        x: entity.x,
        points: 0,
      });
      return;
    }

    entity.hit = true;
    entity.left = 0;
    if (entity.kind === 'penguin') {
      state.streak = 0;
      state.hearts -= 1;
      state.outcomes.push({
        kind: 'penguin',
        row: ball.row,
        x: entity.x,
        points: 0,
      });
      if (state.hearts === 0) state.status = 'lost';
      return;
    }
    state.streak += 1;
    const worth = entity.ice === 1 ? 20 : 10;
    const points = state.streak >= KOMBO ? worth * 2 : worth;
    state.score += points;
    state.outcomes.push({ kind: 'hit', row: ball.row, x: entity.x, points });
    if (state.score >= level.goal) state.status = 'won';
  };

  const landed = (ball: Ball) => ball.age >= ROWS[ball.row].flight;

  const start = () => {
    if (state.status === 'ready') state.status = 'playing';
  };

  const step = (dt: number) => {
    if (state.status !== 'playing') return;
    state.cooldown = Math.max(0, state.cooldown - dt);

    state.obstacles.forEach((o) => {
      o.x += o.vx * dt;
      const reach = o.width / 2 + MARGIN;
      if (o.x < reach || o.x > WIDTH - reach) {
        o.vx = -o.vx;
        o.x = Math.min(WIDTH - reach, Math.max(reach, o.x));
      }
    });

    state.entities.forEach((e) => {
      e.age += dt;
      e.x += e.hit ? 0 : e.vx * dt;
      e.left -= dt;
      if (e.spin === 0 || e.hit) return;
      e.turn -= dt;
      if (e.turn > 0) return;
      e.turn += e.spin;
      e.kind = e.kind === 'target' ? 'penguin' : 'target';
    });
    state.entities = state.entities.filter(
      (e) => e.left > -LEAVE && e.x >= -EDGE && e.x <= WIDTH + EDGE,
    );

    state.balls.forEach((ball) => {
      ball.age += dt;
    });
    state.balls.filter(landed).forEach(land);
    state.balls = state.balls.filter((ball) => !landed(ball));

    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawn();
      state.spawnIn = level.spawnEvery * (0.75 + 0.5 * random());
    }

    state.time = Math.max(0, state.time - dt);
    if (state.status === 'playing' && state.time === 0) state.status = 'lost';
  };

  const throwAt = (x: number, y: number) => {
    const row = rowAt(y);
    if (state.status !== 'playing' || state.cooldown > 0 || row === undefined) {
      return false;
    }
    state.cooldown = COOLDOWN;
    state.balls.push({
      row,
      x: Math.min(WIDTH, Math.max(0, x)),
      age: 0,
    });
    return true;
  };

  return { state, start, step, throwAt };
};
