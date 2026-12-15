import { COWS, NIGHT_LENGTH, cowById } from './data';
import type { CowId, Room, Side } from './data';

/*
 * Strøm: alt du har på, bruker strøm. Grunnforbruket alene tar omtrent
 * 30 % av strømmen på en natt.
 *
 * Balansert med en simulering:
 * - Lukk døra hver gang det står noen i gangen eller ved døra, og åpne når
 *   det er tomt: holder alle nettene, men natt 5 er stram.
 * - Hold én dør lukket hele natta: strømmen går alltid tom.
 * - Lukk bare når kua står i døra: sparer strøm, men kuene står kort tid
 *   i døra, så du må sjekke ofte for ikke å bli tatt.
 */
const BASE_DRAIN = 0.18; // prosent per sekund per «strek» med forbruk
// En lukket dør er tung å holde lukket: den koster som 2,5 streker
const DOOR_COST = 2.5;
// Når en ku først har lagt i vei, går den videre så ofte (av 20)
const WALK = 16;
// Sjansen for at en ku som kan hoppe, hopper over et rom
const SKIP_CHANCE = 0.4;
// Så fort en spurtende ku går fra gangen til døra (sekunder)
const SPRINT = { min: 1.2, max: 2.2 };
// Natt 5 bruker ikke mer strøm enn natt 4: den er vanskelig nok fra før
const NIGHT_DRAIN = [1, 1.05, 1.1, 1.15, 1.15];
// Så lenge står en ku i døra før den angriper (sekunder, tilfeldig mellom)
const DOOR_WAIT = { min: 3, max: 5.5 };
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
  // Hvor mange ganger kua har lagt i vei fra disken i natt
  visits: number;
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
  // Når neste ku sendes ut fra disken
  dispatchAt: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

const d20 = () => 1 + Math.floor(Math.random() * 20);

export const roomOf = (cow: Cow) => cow.route[cow.step];

// Hvor mye strøm som brukes akkurat nå (dørene koster mer enn resten)
const drainUnits = (state: State) =>
  usage(state) +
  (DOOR_COST - 1) * (Number(state.doors.V) + Number(state.doors.H));

// Strekene som vises nederst på skjermen: én per ting som står på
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

// Sverre velger en tilfeldig side hver gang han starter på nytt
const routeFor = (id: CowId): Room[] => {
  const spec = cowById(id);
  if (id !== 'sverre') return spec.route;
  return Math.random() < 0.5
    ? ['disk', 'gangV', 'dorV']
    : ['disk', 'gangH', 'dorH'];
};

/*
 * Utsenderen: i stedet for at hver ku kaster terning for å gå fra disken,
 * sender spillet ut én ku om gangen med jevne, litt tilfeldige mellomrom.
 * Da kommer besøkene spredt utover hele natta, ikke klumpvis, og alle kuene
 * som er med en natt kommer minst én gang.
 */
// Sekunder mellom hver ku som sendes ut, natt 1-5 (± 30 %)
const DISPATCH_GAP = [22, 19, 17, 16, 15];
const DISPATCH_SPREAD = 0.3;
// Den første kua kommer etter så mange sekunder
const FIRST_DISPATCH = 5;
// Etter å ha dunket på døra hviler kua så lenge før den kan sendes igjen
const REST = 12;
// En ku som ikke har vært på besøk ennå i natt, er så mye mer sannsynlig
const UNVISITED_BONUS = 4;

export const createNight = (night: number) => {
  const gap = DISPATCH_GAP[night - 1];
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
      timer: 0,
      doorTimer: 0,
      visits: 0,
    })),
    dispatchAt: FIRST_DISPATCH,
    phase: 'playing',
    killer: null,
    powerout: { t: 0, eyesAt: 0, attackAt: 0 },
    glitch: 0,
    sounds: [],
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

  // forced = utsenderen sender kua av gårde fra disken. Ellers går kuer på
  // disken aldri av seg selv, og de som er på vei går i jevnt tempo
  const moveCow = (cow: Cow, forced = false): boolean => {
    const spec = cowById(cow.id);
    const before = roomOf(cow);
    if (cow.step >= cow.route.length - 1) return false;
    if (before === 'disk' && !forced) return false;
    const inHall = before === 'gangV' || before === 'gangH';
    // En spurtende ku i gangen går rett til døra
    const chance = forced || (spec.sprint && inHall) ? 20 : WALK;
    if (d20() > chance) return false;
    // Noen kuer hopper over et rom, men aldri rett inn i døra: du skal
    // alltid ha en sjanse til å se dem i gangen først
    const jump =
      spec.skip &&
      cow.step + 2 < cow.route.length - 1 &&
      Math.random() < SKIP_CHANCE
        ? 2
        : 1;
    const next = cow.route[cow.step + jump];
    // Bare én ku i hver gang om gangen: står det noen der, venter hun
    const isHall = next === 'gangV' || next === 'gangH';
    if (isHall && state.cows.some((other) => roomOf(other) === next)) {
      return false;
    }
    cow.step += jump;
    const after = roomOf(cow);
    if (spec.sprint && (after === 'gangV' || after === 'gangH')) {
      cow.timer = between(SPRINT.min, SPRINT.max);
    }
    if (state.camOpen && (state.cam === before || state.cam === after)) {
      state.glitch = 0.6;
    }
    if (after === 'gangV' || after === 'gangH') state.sounds.push('steps');
    if (after === 'dorV' || after === 'dorH') {
      cow.doorTimer = between(DOOR_WAIT.min, DOOR_WAIT.max);
    }
    return true;
  };

  // Send en ku av gårde fra disken. Kuer som ikke har vært på besøk ennå
  // går foran, ellers er det mest sannsynlig de mest aggressive
  const dispatch = () => {
    const ready = state.cows.filter(
      (cow) => roomOf(cow) === 'disk' && cow.timer <= 0,
    );
    const weight = (cow: Cow) =>
      cowById(cow.id).ai[state.night - 1] *
      (cow.visits === 0 ? UNVISITED_BONUS : 1);
    let roll = Math.random() * ready.reduce((sum, c) => sum + weight(c), 0);
    const chosen = ready.find((cow) => (roll -= weight(cow)) < 0);
    if (!chosen || !moveCow(chosen, true)) {
      // Ingen er klare (eller gangen er opptatt): prøv igjen om litt
      state.dispatchAt = state.time + 1;
      return;
    }
    chosen.visits += 1;
    chosen.timer = cowById(chosen.id).interval;
    state.dispatchAt =
      state.time + gap * between(1 - DISPATCH_SPREAD, 1 + DISPATCH_SPREAD);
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
      if (p.t >= p.attackAt) kill('petter');
      return;
    }

    state.power -=
      dt * BASE_DRAIN * NIGHT_DRAIN[state.night - 1] * drainUnits(state);
    if (state.power <= 0) {
      cutPower();
      return;
    }

    if (state.time >= state.dispatchAt) dispatch();

    for (const cow of state.cows) {
      const room = roomOf(cow);
      if (room === 'dorV' || room === 'dorH') {
        cow.doorTimer -= dt;
        if (cow.doorTimer > 0) continue;
        const side: Side = room === 'dorV' ? 'V' : 'H';
        if (state.doors[side]) {
          // Døra er lukket: kua dunker på den og går tilbake
          // Kua går helt tilbake til disken og tar en pause før neste forsøk
          state.sounds.push('bang');
          cow.route = routeFor(cow.id);
          cow.step = 0;
          cow.timer = REST;
        } else {
          kill(cow.id);
          return;
        }
        continue;
      }
      cow.timer -= dt;
      // Kuer på disken hviler til utsenderen velger dem
      if (room === 'disk') continue;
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
  };
};

export type Night = ReturnType<typeof createNight>;
