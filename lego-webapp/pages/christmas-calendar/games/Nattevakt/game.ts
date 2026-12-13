import { COWS, NIGHT_LENGTH, cowById } from './data';
import type { CowId, Room, Side } from './data';

/*
 * Strøm: alt du har på, bruker strøm. Grunnforbruket alene tar omtrent
 * 40 % av strømmen på en natt, så du har ikke råd til å ha dørene lukket hele tida.
 */
const BASE_DRAIN = 0.15; // prosent per sekund per «strek» med forbruk
const NIGHT_DRAIN = [1, 1.05, 1.1, 1.15, 1.2];
// Så lenge står en ku i døra før den angriper (sekunder, tilfeldig mellom)
const DOOR_WAIT = { min: 4, max: 7.5 };
// Strømbrudd: først mørkt, så dukker Abaku opp med lysende øyne, så angrep
const POWEROUT_DARK = { min: 3, max: 7 };
const POWEROUT_EYES = { min: 6, max: 14 };

export type Cow = {
  id: CowId;
  // Hvor langt kua har kommet på ruta si
  step: number;
  route: Room[];
  timer: number;
  // Sekunder igjen før kua angriper, når den står i døra
  doorTimer: number;
};

export type Phase = 'playing' | 'powerout' | 'dead' | 'won';

export type State = {
  night: number;
  time: number;
  power: number;
  doors: Record<Side, boolean>;
  lights: Record<Side, boolean>;
  camOpen: boolean;
  cam: Room;
  cows: Cow[];
  phase: Phase;
  killer: CowId | null;
  // Strømbrudd: hvor lenge det har vart, og når øynene og angrepet kommer
  powerout: { t: number; eyesAt: number; attackAt: number };
  // Kameraet du ser på flimrer kraftig en liten stund når noe flytter seg der
  glitch: number;
  // Lyder spillet skal spille denne rammen (komponenten tømmer lista)
  sounds: string[];
  // Testmeny: kuene står stille
  frozen: boolean;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

const d20 = () => 1 + Math.floor(Math.random() * 20);

export const roomOf = (cow: Cow) => cow.route[cow.step];

export const usage = (state: State) =>
  1 +
  Number(state.doors.V) +
  Number(state.doors.H) +
  Number(state.lights.V) +
  Number(state.lights.H) +
  Number(state.camOpen);

export const clock = (time: number) => {
  const hour = Math.min(6, Math.floor((time / NIGHT_LENGTH) * 6));
  return hour === 0 ? '00:00' : `0${hour}:00`;
};

// Alle rutene en ku kan gå. Sverre kan gå på begge sider
const routesFor = (id: CowId): Room[][] =>
  id === 'sverre'
    ? [
        ['disk', 'gangV', 'dorV'],
        ['disk', 'gangH', 'dorH'],
      ]
    : [cowById(id).route];

// Rommene en ku kan være i (brukes til å flytte kuer i testmenyen)
export const roomsFor = (id: CowId) => [...new Set(routesFor(id).flat())];

// Sverre velger en tilfeldig side hver gang han starter på nytt
const routeFor = (id: CowId): Room[] => {
  const spec = cowById(id);
  if (id !== 'sverre') return spec.route;
  return Math.random() < 0.5
    ? ['disk', 'gangV', 'dorV']
    : ['disk', 'gangH', 'dorH'];
};

export const createNight = (night: number) => {
  const state: State = {
    night,
    time: 0,
    power: 100,
    doors: { V: false, H: false },
    lights: { V: false, H: false },
    camOpen: false,
    cam: 'disk',
    cows: COWS.filter((spec) => spec.ai[night - 1] > 0).map((spec) => ({
      id: spec.id,
      step: 0,
      route: routeFor(spec.id),
      timer: spec.interval * between(0.8, 1.6),
      doorTimer: 0,
    })),
    phase: 'playing',
    killer: null,
    powerout: { t: 0, eyesAt: 0, attackAt: 0 },
    glitch: 0,
    sounds: [],
    frozen: false,
  };

  const kill = (id: CowId) => {
    state.phase = 'dead';
    state.killer = id;
    state.camOpen = false;
    state.sounds.push('scream');
  };

  const cutPower = () => {
    state.power = 0;
    state.phase = 'powerout';
    state.doors = { V: false, H: false };
    state.lights = { V: false, H: false };
    state.camOpen = false;
    const eyesAt = between(POWEROUT_DARK.min, POWEROUT_DARK.max);
    state.powerout = {
      t: 0,
      eyesAt,
      attackAt: eyesAt + between(POWEROUT_EYES.min, POWEROUT_EYES.max),
    };
    state.sounds.push('powerdown');
  };

  const moveCow = (cow: Cow) => {
    const spec = cowById(cow.id);
    const before = roomOf(cow);
    if (cow.step >= cow.route.length - 1) return;
    if (d20() > spec.ai[state.night - 1]) return;
    cow.step += 1;
    const after = roomOf(cow);
    if (state.camOpen && (state.cam === before || state.cam === after)) {
      state.glitch = 0.6;
    }
    if (after === 'gangV' || after === 'gangH') state.sounds.push('steps');
    if (after === 'dorV' || after === 'dorH') {
      cow.doorTimer = between(DOOR_WAIT.min, DOOR_WAIT.max);
    }
  };

  const step = (dt: number) => {
    if (state.phase === 'dead' || state.phase === 'won') return;
    state.time += dt;
    state.glitch = Math.max(0, state.glitch - dt);

    if (state.time >= NIGHT_LENGTH) {
      state.phase = 'won';
      state.sounds.push('chime');
      return;
    }

    if (state.phase === 'powerout') {
      const p = state.powerout;
      const before = p.t;
      p.t += dt;
      if (before < p.eyesAt && p.t >= p.eyesAt) state.sounds.push('musicbox');
      if (p.t >= p.attackAt) kill('abaku');
      return;
    }

    state.power -=
      dt * BASE_DRAIN * NIGHT_DRAIN[state.night - 1] * usage(state);
    if (state.power <= 0) {
      cutPower();
      return;
    }

    for (const cow of state.cows) {
      if (state.frozen) break;
      const room = roomOf(cow);
      if (room === 'dorV' || room === 'dorH') {
        cow.doorTimer -= dt;
        if (cow.doorTimer > 0) continue;
        const side: Side = room === 'dorV' ? 'V' : 'H';
        if (state.doors[side]) {
          // Døra er lukket: kua dunker på den og går tilbake
          state.sounds.push('bang');
          cow.route = routeFor(cow.id);
          cow.step = Math.random() < 0.5 ? 0 : 1;
          cow.timer = cowById(cow.id).interval * 1.5;
        } else {
          kill(cow.id);
          return;
        }
        continue;
      }
      cow.timer -= dt;
      if (cow.timer <= 0) {
        cow.timer = cowById(cow.id).interval;
        moveCow(cow);
      }
    }
  };

  // Hvilken ku som står i døra på en side (for lyset)
  const atDoor = (side: Side) =>
    state.cows.find((cow) => roomOf(cow) === (side === 'V' ? 'dorV' : 'dorH'));

  // Hvilken ku som er lenger ute i gangen på en side (også synlig med lyset)
  const inHall = (side: Side) =>
    state.cows.find(
      (cow) => roomOf(cow) === (side === 'V' ? 'gangV' : 'gangH'),
    );

  // Testmeny: sett en ku i et bestemt rom (legger den til hvis den sover i natt)
  const testMove = (id: CowId, room: Room) => {
    const route =
      routesFor(id).find((r) => r.includes(room)) ?? cowById(id).route;
    let cow = state.cows.find((c) => c.id === id);
    if (!cow) {
      cow = { id, step: 0, route, timer: 0, doorTimer: 0 };
      state.cows.push(cow);
    }
    cow.route = route;
    cow.step = Math.max(0, route.indexOf(room));
    cow.timer = cowById(id).interval;
    if (room === 'dorV' || room === 'dorH') {
      cow.doorTimer = between(DOOR_WAIT.min, DOOR_WAIT.max);
    }
    if (state.camOpen && state.cam === room) state.glitch = 0.6;
  };

  const canAct = () => state.phase === 'playing';

  return {
    state,
    step,
    atDoor,
    inHall,
    toggleDoor: (side: Side) => {
      if (!canAct()) return;
      state.doors[side] = !state.doors[side];
      state.sounds.push('door');
    },
    setLight: (side: Side, on: boolean) => {
      if (!canAct()) return;
      state.lights[side] = on;
      if (on) state.lights[side === 'V' ? 'H' : 'V'] = false;
    },
    toggleCam: () => {
      if (!canAct()) return;
      state.camOpen = !state.camOpen;
      state.lights = { V: false, H: false };
      state.sounds.push('monitor');
    },
    viewCam: (room: Room) => {
      state.cam = room;
      state.glitch = 0.25;
      state.sounds.push('blip');
    },
    // Testknapper
    testKill: kill,
    testPowerout: cutPower,
    testMove,
    testFreeze: (frozen: boolean) => {
      state.frozen = frozen;
    },
  };
};

export type Night = ReturnType<typeof createNight>;
