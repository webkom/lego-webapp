import { BOSS_GUEST, DAYS, GUESTS, MAINS, SIDES, unlocked } from './data';
import type { Guest, MainId, Order, SideId } from './data';

export const OVENS = 3;
// Hvor langt over perfekt maten kan gå før den er brent (1 = perfekt)
export const BURNT = 1.4;
// Så nærme perfekt du må være for full score
const PERFECT = 0.05;
const FIRST_GUEST = 1.5;

/*
 * Tallerkenen er et kvadrat fra 0 til 1 med sentrum i (0.5, 0.5).
 * Alt innenfor PLATE_RADIUS fra sentrum er på tallerkenen.
 */
export const PLATE_RADIUS = 0.44;
// Hvor nær en sausdråpe må være en potet for at poteten har fått saus
export const COVER = 0.09;
// Så mange dråper er det i én full øse
export const LADLE = 30;
// Så mange ganger du må rive i esken før pizzaen er ute
export const TEARS = 3;

// Hvor mye hver del teller på totalen
const WEIGHTS = { wait: 0.25, cook: 0.35, plate: 0.4 };

export type Piece = { id: number; side: SideId; x: number; y: number };
export type Drop = { side: SideId; x: number; y: number };

// En rett som er tatt ut av ovnen og står i varmeovnen
export type Dish = {
  id: number;
  main: MainId;
  progress: number;
  pieces: Piece[];
  drops: Drop[];
  // Øsa du holder på med: hva som er i den og hvor mye som er igjen
  ladle: { side: SideId; left: number } | null;
};

export type Ticket = {
  id: number;
  guest: Guest;
  order: Order;
  arrived: number;
};

export type Oven = { main: MainId; progress: number } | null;

export type Result = {
  ticket: Ticket;
  dish: Dish;
  wait: number;
  cook: number;
  plate: number;
  total: number;
  tip: number;
  wrongMain: boolean;
  dead: boolean;
};

export type Phase = 'open' | 'closed';

export type State = {
  phase: Phase;
  time: number;
  // Gjester som ikke har kommet inn ennå, med tidspunktet de kommer
  upcoming: { at: number; ticket: Ticket }[];
  // Gjester som står i kø ved disken
  lobby: Ticket[];
  // Bestillinger som henger på lappelista
  rail: Ticket[];
  ovens: Oven[];
  // Ferdigstekt mat, i den rekkefølgen den kom ut av ovnen
  shelf: Dish[];
  // Esken du står og river opp på benken (bare for mat med boxed)
  box: { main: MainId; tears: number } | null;
  results: Result[];
};

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

const shuffle = <T>(list: T[]) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const randomOrder = (day: number): Order => {
  const { mains, sides } = unlocked(day);
  const config = DAYS[day];
  const main = pick(mains);
  const options = MAINS[main].sides.filter((side) => sides.includes(side));
  const always = (config.always ?? []).filter((side) => options.includes(side));
  const count = Math.max(
    1,
    always.length,
    Math.min(options.length, 1 + Math.floor(Math.random() * config.maxSides)),
  );
  // Det som alltid skal med kommer først, så fylles det på tilfeldig
  const chosen = [...new Set([...always, ...shuffle(options)])].slice(0, count);
  const order: Order = { main, sides: {} };
  for (const side of chosen) {
    order.sides[side] = 1 + Math.floor(Math.random() * SIDES[side].max);
  }
  return order;
};

export const onPlate = (x: number, y: number) =>
  Math.hypot(x - 0.5, y - 0.5) <= PLATE_RADIUS;

// Hele tallerkenen slik du ser den, også den hvite kanten. Slipper du noe
// her, blir det lagt på nærmeste ledige plass innenfor
export const overPlate = (x: number, y: number) =>
  Math.hypot(x - 0.5, y - 0.5) <= 0.5;

/*
 * Hovedretten står bakerst på midten av tallerkenen. MAIN_Y er der den
 * «står» (samme tall som top i .mainOnPlate i CSS-en).
 * MAIN_AREA er omrisset av selve maten slik den ser ut på skjermen.
 */
export const MAIN_Y = 0.46;
const MAIN_AREA = { x: 0.5, y: 0.31, rx: 0.21, ry: 0.22 };

// Er punktet oppå hovedretten? Da havner sausen på maten
export const onMain = (x: number, y: number) =>
  ((x - MAIN_AREA.x) / MAIN_AREA.rx) ** 2 +
    ((y - MAIN_AREA.y) / MAIN_AREA.ry) ** 2 <=
  1;

// Tilbehør bak eller under hovedretten ville blitt skjult
const behindMain = (x: number, y: number) =>
  Math.abs(x - 0.5) < 0.29 && y < MAIN_Y + 0.1;

// Hvor langt to biter må stå fra hverandre (bitene er høyere enn de er brede)
const GAP = { x: 0.12, y: 0.17 };

const clashes = (pieces: Piece[], x: number, y: number) =>
  pieces.some((p) => ((p.x - x) / GAP.x) ** 2 + ((p.y - y) / GAP.y) ** 2 < 1);

const allowed = (pieces: Piece[], x: number, y: number) =>
  Math.hypot(x - 0.5, y - 0.5) <= PLATE_RADIUS - 0.04 &&
  !behindMain(x, y) &&
  !clashes(pieces, x, y);

/*
 * Finn nærmeste ledige plass rundt (x, y). Vi leter i ringer som blir
 * større og større. Finnes det ingen helt ledig plass, legges biten på
 * kanten foran hovedretten, selv om den da overlapper litt.
 */
export const findSpot = (pieces: Piece[], x: number, y: number) => {
  if (allowed(pieces, x, y)) return { x, y };
  for (let r = 0.03; r <= 0.6; r += 0.03) {
    const steps = Math.ceil((r / 0.03) * 6);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const cx = x + Math.cos(a) * r;
      const cy = y + Math.sin(a) * r;
      if (allowed(pieces, cx, cy)) return { x: cx, y: cy };
    }
  }
  return { x: Math.min(Math.max(x, 0.2), 0.8), y: 0.8 };
};

// 100 poeng hvis du er innenfor PERFECT, så faller det jevnt av
export const cookScore = (progress: number) => {
  if (progress >= BURNT) return 0;
  const off = Math.abs(progress - 1);
  return Math.round(Math.max(0, 100 - Math.max(0, off - PERFECT) * 250));
};

export const isDeadly = (dish: Pick<Dish, 'main' | 'progress'>) => {
  const limit = MAINS[dish.main].deadly;
  return limit !== undefined && dish.progress < limit;
};

export const countPieces = (pieces: Piece[]) => {
  const counts: Partial<Record<SideId, number>> = {};
  for (const piece of pieces) {
    counts[piece.side] = (counts[piece.side] ?? 0) + 1;
  }
  return counts;
};

// Hvor mange øser som er helt over tallerkenen
export const ladles = (drops: Drop[], side: SideId) =>
  drops.filter((drop) => drop.side === side).length / LADLE;

// Potetene som har fått en sausdråpe på seg
export const saucedPotatoes = (dish: Pick<Dish, 'pieces' | 'drops'>) =>
  dish.pieces.filter(
    (piece) =>
      piece.side === 'poteter' &&
      dish.drops.some(
        (drop) =>
          drop.side === 'saus' &&
          Math.hypot(drop.x - piece.x, drop.y - piece.y) < COVER,
      ),
  );

export const plateScore = (
  order: Order,
  dish: Pick<Dish, 'pieces' | 'drops'>,
) => {
  let score = 100;
  const counts = countPieces(dish.pieces);
  const sides = new Set([
    ...Object.keys(order.sides),
    ...Object.keys(counts),
    ...dish.drops.map((drop) => drop.side),
  ]) as Set<SideId>;

  for (const side of sides) {
    const want = order.sides[side] ?? 0;
    if (SIDES[side].kind === 'pour') {
      // Én full øse er riktig. En halv eller to hele er like galt
      const amount = ladles(dish.drops, side);
      score -= want
        ? Math.min(40, Math.round(40 * Math.abs(amount - want)))
        : amount > 0.1
          ? 25
          : 0;
      continue;
    }
    const have = counts[side] ?? 0;
    // Noe gjesten ikke ba om i det hele tatt er verre enn feil antall
    score -= want === 0 ? 25 + 10 * (have - 1) : 20 * Math.abs(want - have);
  }

  // Ba gjesten om saus, skal alle potetene ha fått saus
  if (order.sides.saus) {
    const potatoes = counts.poteter ?? 0;
    score -= 12 * (potatoes - saucedPotatoes(dish).length);
  }
  return Math.max(0, score);
};

export const waitScore = (seconds: number, patience: number) => {
  const relaxed = patience * 0.5;
  if (seconds <= relaxed) return 100;
  return Math.round(
    Math.max(20, 100 - ((seconds - relaxed) / (patience - relaxed)) * 50),
  );
};

export const createKitchen = (day: number) => {
  const config = DAYS[day];
  let nextId = 1;
  const guests = shuffle(GUESTS);

  const upcoming = Array.from({ length: config.guests }, (_, i) => {
    const ticket: Ticket = {
      id: nextId++,
      guest: config.orders ? BOSS_GUEST : guests[i % guests.length],
      order: config.orders ? config.orders[i] : randomOrder(day),
      arrived: 0,
    };
    return { at: FIRST_GUEST + i * config.interval, ticket };
  });

  const state: State = {
    phase: 'open',
    time: 0,
    upcoming,
    lobby: [],
    rail: [],
    ovens: Array.from({ length: OVENS }, () => null),
    shelf: [],
    box: null,
    results: [],
  };

  const dishById = (id: number) => state.shelf.find((dish) => dish.id === id);

  const step = (dt: number) => {
    if (state.phase !== 'open') return;
    state.time += dt;
    while (state.upcoming.length && state.upcoming[0].at <= state.time) {
      const next = state.upcoming.shift();
      if (!next) break;
      next.ticket.arrived = state.time;
      state.lobby.push(next.ticket);
    }
    for (const oven of state.ovens) {
      if (oven) oven.progress += dt / MAINS[oven.main].cookTime;
    }
  };

  // Disk: ta bestillingen til gjesten som står først i køen
  const takeOrder = () => {
    const ticket = state.lobby.shift();
    if (!ticket) return null;
    state.rail.push(ticket);
    return ticket;
  };

  const putInOven = (main: MainId) => {
    const slot = state.ovens.findIndex((oven) => !oven);
    if (slot < 0) return false;
    state.ovens[slot] = { main, progress: 0 };
    return true;
  };

  // Kjøkken: rå mat inn i første ledige ovn, uansett hvem den er til.
  // Mat i eske havner på benken i stedet, og må rives ut først
  const bake = (main: MainId) => {
    if (MAINS[main].boxed) {
      if (!state.box) state.box = { main, tears: 0 };
      return false;
    }
    return putInOven(main);
  };

  const tear = () => {
    if (state.box && state.box.tears < TEARS) state.box.tears += 1;
  };

  const bakeUnboxed = () => {
    if (!state.box || state.box.tears < TEARS) return;
    if (putInOven(state.box.main)) state.box = null;
  };

  const takeOut = (slot: number) => {
    const oven = state.ovens[slot];
    if (!oven) return;
    state.ovens[slot] = null;
    state.shelf.push({
      id: nextId++,
      main: oven.main,
      progress: oven.progress,
      pieces: [],
      drops: [],
      ladle: null,
    });
  };

  // Tilbehør: den første tallerkenen i varmeovnen er den du jobber med
  const nextDish = () => {
    const first = state.shelf.shift();
    if (first) state.shelf.push(first);
  };

  const trash = (id: number) => {
    state.shelf = state.shelf.filter((dish) => dish.id !== id);
  };

  const placePiece = (id: number, side: SideId, x: number, y: number) => {
    const dish = dishById(id);
    if (!dish || !overPlate(x, y)) return;
    dish.pieces.push({ id: nextId++, side, ...findSpot(dish.pieces, x, y) });
  };

  const movePiece = (id: number, piece: number, x: number, y: number) => {
    const dish = dishById(id);
    if (!dish) return;
    if (!overPlate(x, y)) {
      dish.pieces = dish.pieces.filter((p) => p.id !== piece);
      return;
    }
    const target = dish.pieces.find((p) => p.id === piece);
    const others = dish.pieces.filter((p) => p.id !== piece);
    if (target) Object.assign(target, findSpot(others, x, y));
  };

  // Tar du opp en øse, fortsetter du på den du har hvis den ikke er tom
  const lift = (id: number, side: SideId) => {
    const dish = dishById(id);
    if (!dish) return;
    if (dish.ladle?.side !== side || dish.ladle.left <= 0) {
      dish.ladle = { side, left: LADLE };
    }
  };

  const pour = (id: number, x: number, y: number) => {
    const dish = dishById(id);
    if (!dish?.ladle || dish.ladle.left <= 0) return;
    // Saus kan havne på tallerkenen eller oppå hovedretten
    if (!onPlate(x, y) && !onMain(x, y)) return;
    dish.ladle.left -= 1;
    dish.drops.push({ side: dish.ladle.side, x, y });
  };

  const clearSides = (id: number) => {
    const dish = dishById(id);
    if (!dish) return;
    dish.pieces = [];
    dish.drops = [];
    dish.ladle = null;
  };

  const serve = (ticketId: number, dishId: number): Result | null => {
    const ticket = state.rail.find((t) => t.id === ticketId);
    const dish = dishById(dishId);
    if (!ticket || !dish) return null;
    const wrongMain = dish.main !== ticket.order.main;
    const dead = !wrongMain && isDeadly(dish);
    const wait = waitScore(state.time - ticket.arrived, config.patience);
    const cook = wrongMain ? 0 : cookScore(dish.progress);
    const plate = Math.round(
      plateScore(ticket.order, dish) * (wrongMain ? 0.5 : 1),
    );
    const total = dead
      ? 0
      : Math.round(
          wait * WEIGHTS.wait + cook * WEIGHTS.cook + plate * WEIGHTS.plate,
        );
    const tip = Math.round(total / 4);
    const result = {
      ticket,
      dish,
      wait,
      cook,
      plate,
      total,
      tip,
      wrongMain,
      dead,
    };
    state.results.push(result);
    state.rail = state.rail.filter((other) => other !== ticket);
    state.shelf = state.shelf.filter((other) => other !== dish);
    if (state.results.length === config.guests) state.phase = 'closed';
    return result;
  };

  return {
    state,
    config,
    step,
    takeOrder,
    bake,
    tear,
    bakeUnboxed,
    takeOut,
    nextDish,
    trash,
    placePiece,
    movePiece,
    lift,
    pour,
    clearSides,
    serve,
  };
};

export type Kitchen = ReturnType<typeof createKitchen>;

export const average = (results: Result[]) =>
  results.length
    ? Math.round(results.reduce((sum, r) => sum + r.total, 0) / results.length)
    : 0;

export const stars = (score: number) =>
  score >= 90 ? 3 : score >= 75 ? 2 : score >= 50 ? 1 : 0;
