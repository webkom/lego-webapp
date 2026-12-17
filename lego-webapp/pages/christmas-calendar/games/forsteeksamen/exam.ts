import { dist, mulberry } from '../engine/math';
import { QUESTIONS, shuffle } from './questions';
import { sfx } from './sound';
import type { Game, Result } from './state';
import type { Vec } from '../engine/math';

export const EXAM_START = 9 * 60;
export const DOORS_CLOSE = 9 * 60 + 30;
export const EXAM_END = 13 * 60;
/** Exam minutes per real second: four hours in about a minute and a half */
const RATE = 2.6;
export const LEAVE_AFTER = EXAM_START + 30;
const PASS = 5;

export type Guard = {
  name: string;
  path: Vec[];
  leg: number;
  t: number;
  x: number;
  y: number;
  dir: Vec;
};

export type ExamState = {
  /** Start-up: pick a browser, then maybe install SEB and update Windows on the spot */
  seb: 'ask' | 'install' | 'update' | 'ok';
  setupUntil: number;
  /** Interrupted Windows update comes back to bite you mid-exam */
  crashAt: number | null;
  crashUntil: number;
  whisper: { side: 'left' | 'right'; text: string; until: number } | null;
  toilet: { chat: boolean; until: number } | null;
  batteryDiesAt: number | null;
  qs: number[];
  answers: (number | null)[];
  /** Option order on screen, per question */
  order: number[][];
  /** Wrong options you know are wrong */
  ruledOut: number[][];
  current: number;
  /** What the neighbours answer: Frida knows a lot, Kåre does not */
  left: number[];
  right: number[];
  peek: { side: 'left' | 'right'; until: number } | null;
  suspicion: number;
  tabWarnings: number;
  /** One trip away fires both blur and visibilitychange; count it once */
  awayAt: number;
  chatter: { at: number; until: number }[];
  hushed: boolean;
  need: number;
  phoneRingAt: number | null;
  caught: string | null;
  message: { text: string; at: number } | null;
  guards: Guard[];
  heart: number;
};

const makeGuards = (): Guard[] => [
  {
    name: 'Vakt Per',
    path: [
      { x: 1.5, y: 4.5 },
      { x: 21.5, y: 4.5 },
      { x: 21.5, y: 7.5 },
      { x: 1.5, y: 7.5 },
    ],
    leg: 0,
    t: 0,
    x: 1.5,
    y: 4.5,
    dir: { x: 1, y: 0 },
  },
  {
    name: 'Vakt Åse',
    path: [
      { x: 21.5, y: 10.5 },
      { x: 1.5, y: 10.5 },
      { x: 1.5, y: 7.5 },
      { x: 21.5, y: 7.5 },
    ],
    leg: 0,
    t: 0,
    x: 21.5,
    y: 10.5,
    dir: { x: -1, y: 0 },
  },
];

export const newExam = (g: Game): ExamState => {
  // A new exam every time, from all of the literature; the rumour was true, though
  const rand = mulberry(Math.floor(Math.random() * 1e9));
  const rumored = shuffle(
    QUESTIONS.filter((q) => q.t === g.d.rumor).map((q) => q.id),
    rand,
  ).slice(0, 2);
  const qs = shuffle(
    [
      ...rumored,
      ...shuffle(
        QUESTIONS.map((q) => q.id).filter((id) => !rumored.includes(id)),
        rand,
      ).slice(0, 10 - rumored.length),
    ],
    rand,
  );
  const ruledOut = qs.map((id) => {
    const q = QUESTIONS[id];
    const n = Math.min(2, Math.floor(g.d.knowledge[q.t]));
    return shuffle(
      [0, 1, 2, 3].filter((i) => i !== q.c),
      rand,
    ).slice(0, n);
  });
  const guess = (id: number, skill: number) => {
    const q = QUESTIONS[id];
    if (rand() < skill) return q.c;
    const wrong = [0, 1, 2, 3].filter((i) => i !== q.c);
    return wrong[Math.floor(rand() * 3)];
  };
  const phoneRingAt =
    g.d.phone === 'pocket' ? EXAM_START + 8 + rand() * 18 : null;
  return {
    seb: 'ask',
    setupUntil: 0,
    crashAt: g.d.windowsBroken ? EXAM_START + 25 + rand() * 90 : null,
    crashUntil: 0,
    whisper: null,
    toilet: null,
    batteryDiesAt:
      g.d.battery < 70 && !g.d.charger ? EXAM_START + 50 + rand() * 70 : null,
    qs,
    answers: qs.map(() => null),
    order: qs.map(() => shuffle([0, 1, 2, 3], rand)),
    ruledOut,
    current: 0,
    left: qs.map((id) => guess(id, 0.88)),
    right: qs.map((id) => guess(id, 0.45)),
    peek: null,
    suspicion: 0,
    tabWarnings: 0,
    awayAt: -9,
    chatter: [
      { at: EXAM_START + 50 + rand() * 40, until: 0 },
      { at: EXAM_START + 140 + rand() * 50, until: 0 },
    ],
    hushed: false,
    need: 10 + g.d.drinks * 15 + (g.d.sickDay >= g.d.day - 1 ? 35 : 0),
    phoneRingAt,
    caught: null,
    message:
      g.d.sickDay >= g.d.day - 1
        ? { text: 'Magen din rumler. Osten hilser.', at: g.time }
        : null,
    guards: makeGuards(),
    heart: 0,
  };
};

const tell = (e: ExamState, g: Game, text: string) => {
  e.message = { text, at: g.time };
};

export const catchCheat = (g: Game, reason: string) => {
  const e = g.exam;
  if (!e || e.caught) return;
  e.caught = reason;
  sfx.caught();
  finishExam(g);
};

export const chatting = (g: Game) => {
  const e = g.exam;
  return !!e && e.chatter.some((c) => g.d.clock >= c.at && g.d.clock < c.until);
};

const walkGuard = (gd: Guard, dt: number) => {
  const a = gd.path[gd.leg];
  const b = gd.path[(gd.leg + 1) % gd.path.length];
  const len = dist(a.x, a.y, b.x, b.y) || 1;
  gd.t += (dt * 1.6) / len;
  if (gd.t >= 1) {
    gd.t = 0;
    gd.leg = (gd.leg + 1) % gd.path.length;
    return;
  }
  gd.x = a.x + (b.x - a.x) * gd.t;
  gd.y = a.y + (b.y - a.y) * gd.t;
  gd.dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
};

/** How much a guard notices: close by and looking your way is the worst */
const watching = (g: Game) =>
  g.exam!.guards.reduce((best, gd) => {
    const dx = g.d.x - gd.x;
    const dy = g.d.y - gd.y;
    const d = Math.hypot(dx, dy) || 1;
    const facing = (dx * gd.dir.x + dy * gd.dir.y) / d > 0.3;
    const near = d < 4 ? 1 : d < 7 ? 0.5 : 0.15;
    return Math.max(best, near * (facing ? 1 : 0.55));
  }, 0);

export const tickExam = (g: Game, dt: number) => {
  const e = g.exam;
  if (!e || e.caught || g.mode !== 'exam') return;
  e.guards.forEach((gd) => walkGuard(gd, dt));
  if (e.seb === 'install' || e.seb === 'update') {
    g.d.clock += dt * (e.seb === 'install' ? 8 : 6);
    if (g.time < e.setupUntil) return;
    if (e.seb === 'install' && !g.d.windows && !g.d.windowsBroken) {
      e.seb = 'update';
      e.setupUntil = g.time + 3;
      sfx.warn();
      return;
    }
    e.seb = 'ok';
    sfx.seb();
    return;
  }
  if (e.seb === 'ask') return;
  if (e.toilet) {
    if (!e.toilet.chat && g.time >= e.toilet.until) e.toilet = null;
    return;
  }
  if (e.batteryDiesAt !== null && g.d.clock >= e.batteryDiesAt) {
    sfx.failed();
    return catchCheat(
      g,
      'Laptopen døde midt i eksamen. Batteriet var tomt, og laderen lå hjemme.',
    );
  }
  g.d.clock += dt * RATE;
  if (e.crashAt !== null && g.d.clock >= e.crashAt) {
    e.crashAt = null;
    e.answers = e.answers.map(() => null);
    e.current = 0;
    e.crashUntil = g.time + 2.5;
    sfx.failed();
    e.message = {
      text: 'PC-en krasjet! Inspera startet på nytt, og alle svarene er borte. Klokka tikker.',
      at: e.crashUntil,
    };
  }
  if (Math.random() < dt * g.drowsy * 0.06) {
    const nap = Math.round(8 + Math.random() * 10);
    g.d.clock += nap;
    sfx.snooze();
    tell(e, g, `Du duppet av i ${nap} minutter. Vakta banket i pulten.`);
  }
  e.suspicion = Math.max(0, e.suspicion - dt * 5);
  e.need = Math.min(100, e.need + dt * (0.55 + g.d.drinks * 0.35));
  e.chatter.forEach((c) => {
    if (!c.until && g.d.clock >= c.at) {
      c.until = c.at + 30;
      e.hushed = false;
      sfx.chatter();
      tell(e, g, 'To vakter står og prater rett ved deg ...');
    }
  });
  if (e.phoneRingAt !== null && g.d.clock >= e.phoneRingAt) {
    sfx.ring();
    return catchCheat(
      g,
      'Mobilen din ringte i lomma. Den skulle ligget i mobilhylla.',
    );
  }
  if (e.need >= 100) {
    sfx.huff();
    return catchCheat(g, 'Du måtte på do og løp ut uten å spørre en vakt.');
  }
  if (e.suspicion > 60 && g.time - e.heart > 0.6) {
    e.heart = g.time;
    sfx.heartbeat();
  }
  if (g.d.clock >= EXAM_END) {
    tell(e, g, 'Tiden er ute!');
    finishExam(g);
  }
};

export const answer = (g: Game, option: number) => {
  const e = g.exam!;
  if (chatting(g)) return;
  e.answers[e.current] = option;
  sfx.click();
};

export const chooseSeb = (g: Game, safe: boolean) => {
  const e = g.exam!;
  if (!safe) {
    sfx.click();
    return catchCheat(
      g,
      'Du åpnet Inspera i vanlig nettleser i stedet for Safe Exam Browser.',
    );
  }
  // Not installed in time: install it now, and Windows wants to update too
  if (!g.d.seb) {
    e.seb = 'install';
    e.setupUntil = g.time + 4;
    sfx.warn();
    return;
  }
  if (!g.d.windows && !g.d.windowsBroken) {
    e.seb = 'update';
    e.setupUntil = g.time + 3;
    sfx.warn();
    return;
  }
  e.seb = 'ok';
  sfx.seb();
};

const WHISPERS = {
  left: [
    '«Shh! Jeg teller hvor mange ganger jeg har skrevet Θ. Tjueåtte.»',
    '«Ikke nå! Jeg er på oppgave 7 og har allerede dobbeltsjekket alt tre ganger.»',
    '«Vet du hva? Jeg tror denne eksamenen er lettere enn kont 2019.»',
  ],
  right: [
    '«Hva er en hashtabell igjen? Er det en tabell med hasj?»',
    '«Jeg har svart C på alt. Statistisk sett må noe være riktig.»',
    '«Tror du de serverer kaffe her? Nei? Hvorfor ikke?»',
  ],
};

/** Talking during the exam: fun, and fatal if a guard notices */
export const whisper = (g: Game, side: 'left' | 'right') => {
  const e = g.exam!;
  if (e.caught) return;
  const risk = watching(g);
  sfx.talk(side === 'left' ? 640 : 200);
  if (risk > 0.45 || Math.random() < risk * 0.6)
    return catchCheat(
      g,
      `Vakta så deg prate med ${side === 'left' ? 'Frida' : 'Kåre'}. All prat under eksamen regnes som fusk.`,
    );
  e.suspicion += 15;
  const list = WHISPERS[side];
  e.whisper = {
    side,
    text: list[Math.floor(Math.random() * list.length)],
    until: g.time + 3.5,
  };
};

/** Someone in the toilet queue wants to talk */
export const toiletTalk = (g: Game, answer: boolean) => {
  const e = g.exam!;
  if (answer)
    return catchCheat(
      g,
      'Du snakket med en annen student på do. Det er fusk, også der.',
    );
  e.toilet = null;
  sfx.click();
  tell(e, g, 'Du stirret rett fram og gikk tilbake til plassen. Sterkt.');
};

export const askCalc = (g: Game) => {
  const e = g.exam!;
  if (e.caught) return;
  const q = QUESTIONS[e.qs[e.current]];
  const wrong = [0, 1, 2, 3].filter((i) => i !== q.c);
  const guess =
    Math.random() < 0.35 ? q.c : wrong[Math.floor(Math.random() * 3)];
  sfx.calc();
  e.suspicion += 25 + watching(g) * 50;
  if (e.suspicion >= 100)
    return catchCheat(
      g,
      'Vakta hørte KI-kalkulatoren pipe. Den er ikke et godkjent hjelpemiddel.',
    );
  tell(
    e,
    g,
    `KI-kalkulatoren: «Svaret er garantert ${q.a[guess]}. Jeg er 100 % sikker.»`,
  );
};

export const peek = (g: Game, side: 'left' | 'right') => {
  const e = g.exam!;
  if (e.caught) return;
  e.peek = { side, until: g.time + 1.6 };
  e.suspicion += 18 + watching(g) * 55;
  sfx.peek();
  if (e.suspicion >= 100)
    catchCheat(
      g,
      `${side === 'left' ? 'Du kikket på Fridas skjerm' : 'Du kikket på Kåres skjerm'}, og vakta så det.`,
    );
  else if (e.suspicion > 55) tell(e, g, 'En vakt ser mistenksomt på deg ...');
};

export const hush = (g: Game) => {
  const e = g.exam!;
  const c = e.chatter.find((x) => g.d.clock >= x.at && g.d.clock < x.until);
  if (!c) return;
  if (Math.random() > 0.5 + g.d.mot * 0.25) {
    sfx.huff();
    return tell(
      e,
      g,
      'Du åpnet munnen for å si «hysj», men ingenting kom ut. Du trenger mer mot.',
    );
  }
  c.until = g.d.clock;
  sfx.hush();
  tell(e, g, '«Å, unnskyld! Vi skal være stille.»');
};

export const raiseHand = (g: Game) => {
  const e = g.exam!;
  sfx.click();
  if (g.d.clock < LEAVE_AFTER) return tell(e, g, '«Ikke før 09:30, beklager.»');
  g.d.clock += 8;
  e.need = 0;
  e.toilet = { chat: Math.random() < 0.5, until: g.time + 2.5 };
  sfx.flush();
};

/** Handing in, or walking out: both end the exam, but not before 09:30 */
export const leave = (g: Game) => {
  if (g.d.clock < LEAVE_AFTER)
    return catchCheat(g, 'Du gikk fra eksamen før 09:30. Det er ikke lov.');
  sfx.click();
  finishExam(g);
};

/** The real tab losing focus: a warning first, then you are caught */
export const tabbedOut = (g: Game) => {
  const e = g.exam;
  if (!e || e.caught || e.seb === 'ask' || g.mode !== 'exam') return;
  if (g.time - e.awayAt < 1.5) return;
  e.awayAt = g.time;
  e.tabWarnings += 1;
  if (e.tabWarnings >= 2)
    return catchCheat(g, 'Du byttet fane igjen. Vakta så deg se på notater.');
  sfx.warn();
  tell(
    e,
    g,
    'Vakta så deg se på notater! Bytt fane én gang til, så er du tatt.',
  );
};

const grade = (score: number) => {
  const pct = (score / 10) * 100;
  return pct >= 89
    ? 'A'
    : pct >= 77
      ? 'B'
      : pct >= 65
        ? 'C'
        : pct >= 53
          ? 'D'
          : pct >= 41
            ? 'E'
            : 'F';
};

const finishExam = (g: Game) => {
  const e = g.exam!;
  const score = e.answers.filter((a, i) => a === QUESTIONS[e.qs[i]].c).length;
  const result: Result = {
    passed: !e.caught && score >= PASS,
    score,
    grade: e.caught ? 'F' : grade(score),
    reason:
      e.caught ??
      (score < PASS
        ? `Du fikk ${score} av 10, altså ${score * 10} %. Det er F. Du trengte ${PASS} riktige for E.`
        : null),
  };
  if (result.passed) sfx.passed();
  else if (!e.caught) sfx.failed();
  g.finish(result);
};
