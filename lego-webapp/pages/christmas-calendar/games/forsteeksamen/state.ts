import { dist, mulberry } from '../engine/math';
import { DOORS_CLOSE, EXAM_START, newExam } from './exam';
import {
  NPCS,
  joinPoint,
  passenger,
  seatedStudents,
  sluppenQueue,
} from './npcs';
import { PRACTICE, QUESTIONS, TOPIC_NAMES, shuffle } from './questions';
import { SCENES, isSolid } from './scenes';
import { sfx } from './sound';
import type { ExamState } from './exam';
import type { Npc } from './npcs';
import type { Book, PracticeSet, Question, Topic } from './questions';
import type { Door, Obj, PlaceId } from './scenes';
import type { Vec } from '../engine/math';

export const DAYS = ['Mandag', 'Tirsdag', 'Onsdag'];
export const EXAM_DAY = 2;
/** Game minutes per real second while walking about */
const MINUTES_PER_SECOND = 4.5;
const SPEED = 4.2;
const RADIUS = 0.3;
const REACH = 1.9;
export const EXAM_SEAT = 17;
const SEATS_A3 = 36;
const BUS_RIDE = 15;
const BUS_LINES = [1, 2, 71, 310, 340];
const BUS_STOP = 2;
export const MECHA = { x: 7, y: 6.5 };

export type Mode =
  | 'splash'
  | 'cutscene'
  | 'intro'
  | 'world'
  | 'dialog'
  | 'menu'
  | 'study'
  | 'practice'
  | 'install'
  | 'bus'
  | 'alarm'
  | 'night'
  | 'wake'
  | 'dance'
  | 'exam'
  | 'result'
  | 'scroll';

export type Choice = { label: string; run: () => void };
export type Dialog = {
  name: string;
  pitch: number;
  lines: string[];
  choices?: Choice[];
};

export type Result = {
  passed: boolean;
  score: number;
  grade: string;
  reason: string | null;
};

/** Everything that changes, as plain data, so exam morning can be saved and restored */
export type Data = {
  day: number;
  clock: number;
  place: PlaceId;
  x: number;
  y: number;
  energy: number;
  money: number;
  mot: number;
  bakfull: boolean;
  drinks: number;
  ate: boolean;
  bread: boolean;
  knowledge: Record<Topic, number>;
  seen: number[];
  practice: string[];
  practiceDone: string[];
  seats: ('free' | 'taken' | 'bag')[];
  /** The day the reading room was last looked at; it fills up as the day goes */
  a3Day: number;
  seat: number | null;
  alarm: number | null;
  phone: 'pocket' | 'shelf';
  wallet: boolean;
  charger: boolean;
  aiCalc: boolean;
  sickDay: number;
  sluppenAt: number | null;
  drunk: number;
  battery: number;
  studentweb: boolean;
  seb: boolean;
  windows: boolean;
  windowsBroken: boolean;
  registered: boolean;
  wentOut: boolean;
  studied: number;
  sleptHours: number[];
  overslept: boolean;
  talked: string[];
  hintsToday: number;
  coffeeAt: number;
  rumor: Topic;
  seed: number;
};

const TOPICS = Object.keys(TOPIC_NAMES) as Topic[];

const BUMPS = [
  'Unnskyld! Sorry! Beklager!',
  '«Au, foten min!»',
  '«Det er kø, vet du!»',
  '«Slutt å dytte!»',
  'Noen sin ryggsekk traff deg i ansiktet.',
  '«Vi skal alle inn, kompis.»',
];

const fresh = (seed: number): Data => ({
  day: 0,
  clock: 8 * 60,
  place: 'hybel',
  x: 8,
  y: 6,
  energy: 75,
  money: 420,
  mot: 0,
  bakfull: false,
  drinks: 0,
  ate: false,
  bread: false,
  knowledge: Object.fromEntries(TOPICS.map((t) => [t, 0])) as Record<
    Topic,
    number
  >,
  seen: [],
  practice: [],
  practiceDone: [],
  seats: [],
  a3Day: -1,
  seat: null,
  alarm: null,
  phone: 'pocket',
  wallet: false,
  charger: false,
  aiCalc: false,
  sickDay: -9,
  sluppenAt: null,
  drunk: 0,
  battery: 40,
  studentweb: false,
  seb: false,
  windows: false,
  windowsBroken: false,
  registered: false,
  wentOut: false,
  studied: 0,
  sleptHours: [],
  overslept: false,
  talked: [],
  hintsToday: 0,
  coffeeAt: -999,
  rumor: TOPICS[Math.floor(mulberry(seed)() * TOPICS.length)],
  seed,
});

export const clockText = (minutes: number) => {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/** Where a walking person is, and how far along their round they have come */
type Walk = { x: number; y: number; leg: number; wait: number; dir: Vec };

export class Game {
  d: Data;
  mode: Mode = 'splash';
  dialog: Dialog | null = null;
  study: { book: Book; qs: Question[]; facts: Question[]; eff: number } | null =
    null;
  practice: { set: PracticeSet; qs: Question[]; eff: number } | null = null;
  install: {
    job: 'seb' | 'windows';
    minutes: number;
    start: number;
    until: number;
  } | null = null;
  exam: ExamState | null = null;
  result: Result | null = null;
  toast: { text: string; at: number } | null = null;
  night: { lines: string[]; at: number } | null = null;
  scroll: { from: Mode; start: number; count: number } | null = null;
  lastScroll: string | null = null;
  alarmSilenced = false;
  /** Real seconds since start, for animation */
  time = 0;
  fadeAt = -9;
  facing: Vec = { x: 0, y: 1 };
  moving = false;
  walks = new Map<string, Walk>();
  private morning: Data | null = null;
  private stepAt = 0;
  private doorLock = false;
  private bumpAt = 0;
  private raidWatch = 0;
  private zapAt = 0;
  private honkAt = 0;
  private busSpawn = 0;
  private arrivalId = 0;
  arrivals: { id: number; x: number; y: number; delay: number; path: Vec[] }[] =
    [];
  buses: {
    x: number;
    speed: number;
    wait: number;
    served: boolean;
    moving: boolean;
    line: number;
  }[] = [];

  constructor(seed = Math.floor(Math.random() * 1e9)) {
    this.d = fresh(seed);
  }

  get scene() {
    return SCENES[this.d.place];
  }

  say(text: string) {
    this.toast = { text, at: this.time };
  }

  // People ------------------------------------------------------------------------

  /** Everyone here now: people with their own places and rounds, and students at their desks */
  get npcs(): Npc[] {
    const here = NPCS.filter(
      (n) =>
        n.place === this.d.place &&
        (!n.days || n.days.includes(this.d.day)) &&
        (!n.after || this.d.clock >= n.after) &&
        (!n.before || this.d.clock < n.before),
    );
    return [
      ...here,
      ...seatedStudents(this),
      ...this.arrivals.map((a) => passenger(a.id, a.x, a.y)),
    ];
  }

  /** Where someone is right now: walkers move about, the rest stand still */
  at(n: Npc): Vec & { dir: Vec } {
    const w = this.walks.get(n.id);
    return w
      ? { x: w.x, y: w.y, dir: w.dir }
      : { x: n.x, y: n.y, dir: { x: 0, y: 1 } };
  }

  private walkAbout(dt: number) {
    for (const n of this.npcs) {
      if (!n.route) continue;
      let w = this.walks.get(n.id);
      if (!w) {
        const start = n.route[0];
        w = {
          x: start.x,
          y: start.y,
          leg: 0,
          wait: Math.random() * 2,
          dir: { x: 0, y: 1 },
        };
        this.walks.set(n.id, w);
      }
      if (w.wait > 0) {
        w.wait -= dt;
        continue;
      }
      // Polite: they stop for you
      if (dist(w.x, w.y, this.d.x, this.d.y) < 1) continue;
      const to = n.route[(w.leg + 1) % n.route.length];
      const d = dist(w.x, w.y, to.x, to.y);
      const step = (n.speed ?? 1.6) * dt;
      if (d <= step) {
        w.x = to.x;
        w.y = to.y;
        w.leg = (w.leg + 1) % n.route.length;
        w.wait = 1 + Math.random() * 3;
      } else {
        w.dir = { x: (to.x - w.x) / d, y: (to.y - w.y) / d };
        w.x += w.dir.x * step;
        w.y += w.dir.y * step;
      }
    }
  }

  // The world ----------------------------------------------------------------

  update(dt: number, move: Vec) {
    this.time += dt;
    if (this.mode === 'install' && this.install) {
      const inst = this.install;
      const duration = inst.until - inst.start;
      const left = Math.max(0, inst.until - (this.time - dt));
      this.pass((Math.min(dt, left) * inst.minutes) / duration);
    }
    if (this.mode === 'world' || this.mode === 'dialog') {
      this.walkAbout(dt);
      if (this.d.place === 'sluppenUte') this.drive(dt);
    }
    if (this.mode === 'scroll') this.pass(dt * MINUTES_PER_SECOND * 3);
    if (this.mode !== 'world') {
      this.moving = false;
      return;
    }
    this.pass(dt * MINUTES_PER_SECOND);
    if (this.mode !== 'world') return;
    const len = Math.hypot(move.x, move.y);
    this.moving = len > 0;
    if (len) {
      this.facing = { x: move.x / len, y: move.y / len };
      if (this.d.drunk > 1) {
        const sway =
          Math.sin(this.time * 1.7) * Math.min(0.9, this.d.drunk * 0.12);
        move = {
          x: move.x * Math.cos(sway) - move.y * Math.sin(sway),
          y: move.x * Math.sin(sway) + move.y * Math.cos(sway),
        };
      }
      const step = SPEED * dt * (this.d.energy < 20 ? 0.75 : 1);
      const nx = this.d.x + (move.x / len) * step;
      const ny = this.d.y + (move.y / len) * step;
      const free = (x: number, y: number, pushing = false) =>
        !isSolid(this.scene, x - RADIUS, y - RADIUS) &&
        !isSolid(this.scene, x + RADIUS, y - RADIUS) &&
        !isSolid(this.scene, x - RADIUS, y + RADIUS) &&
        !isSolid(this.scene, x + RADIUS, y + RADIUS) &&
        !this.npcs.some((n) => {
          const p = this.at(n);
          return (
            !n.seated && !(pushing && n.crowd) && dist(p.x, p.y, x, y) < 0.6
          );
        }) &&
        !this.occupied(x, y) &&
        !this.buses.some((b) => !b.moving && this.underBus(b, x, y)) &&
        !(this.raidActive && dist(x, y, MECHA.x, MECHA.y) < 6);
      if (free(nx, ny)) {
        this.d.x = nx;
        this.d.y = ny;
      } else if (free(nx, this.d.y)) this.d.x = nx;
      else if (free(this.d.x, ny)) this.d.y = ny;
      else if (free(nx, ny, true)) {
        this.d.x += (nx - this.d.x) * 0.3;
        this.d.y += (ny - this.d.y) * 0.3;
        if (this.time - this.bumpAt > 1.1) {
          this.bumpAt = this.time;
          sfx.huff();
          this.say(BUMPS[Math.floor(Math.random() * BUMPS.length)]);
        }
      }
      if (this.time - this.stepAt > 0.27) {
        this.stepAt = this.time;
        sfx.step(this.scene.floor);
      }
    }
    this.doors();
    this.traffic();
    this.raid(dt);
  }

  /** Walking into a doorway takes you through it */
  private doors() {
    const near = this.scene.doors.find(
      (d) => dist(d.x, d.y, this.d.x, this.d.y) < 0.75,
    );
    if (!near) {
      this.doorLock = false;
      return;
    }
    if (this.doorLock) return;
    this.through(near);
  }

  private through(door: Door) {
    if (door.to === 'nattbuss') {
      this.say('Nattbussen tok deg hjem. Den luktet kebab.');
      sfx.bus();
      this.pass(25);
      return this.arrive('ute', { x: 18.5, y: 9.4 });
    }
    if (this.d.place === 'sluppenUte' && door.id === 'inn') {
      const q = sluppenQueue(this);
      const wait =
        this.d.clock < 8 * 60 + 30
          ? 'Dørene er låst. De åpner 08:30. Det er bare å vente i kulda.'
          : q.aheadLeft > 0
            ? `«Hei! Det er kø her!» Det er ${q.aheadLeft} foran deg.`
            : null;
      if (wait) {
        this.d.y += 0.6;
        sfx.huff();
        return this.say(wait);
      }
    }
    if (this.d.place === 'lobby' && door.id === 'sal' && !this.d.registered) {
      this.d.y += 0.6;
      sfx.huff();
      return this.say('«Stopp! Du må registrere deg i skranken først.»');
    }
    const target = SCENES[door.to].doors.find((d) => d.id === door.toDoor)!;
    if (this.d.place === 'a3') this.d.seat = null;
    sfx.door();
    sfx.doorEnter();
    this.arrive(door.to, {
      x: target.x + target.inward.x * 1.1,
      y: target.y + target.inward.y * 1.1,
    });
  }

  private arrive(place: PlaceId, at: Vec) {
    this.d.place = place;
    this.d.x = at.x;
    this.d.y = at.y;
    this.doorLock = true;
    this.fadeAt = this.time;
    this.walks.clear();
    if (place === 'a3' && this.d.a3Day !== this.d.day) this.fillReadingRoom();
    if (place === 'byen') this.d.wentOut = true;
    this.buses =
      place === 'sluppenUte'
        ? [
            {
              x: BUS_STOP,
              speed: 0,
              wait: 0,
              served: false,
              moving: false,
              line: this.nextLine,
            },
          ]
        : [];
    this.busSpawn = 2;
    this.arrivals = [];
  }

  /** Time goes by: energy drains, and at 02:00 you pass out */
  pass(minutes: number) {
    this.d.clock += minutes;
    this.d.energy = clamp(
      this.d.energy - minutes * (this.d.ate ? 0.035 : 0.05),
      0,
      100,
    );
    if (
      this.d.clock >= 26 * 60 &&
      this.d.day < EXAM_DAY &&
      this.mode === 'world'
    ) {
      this.say('Du sovnet der du sto ...');
      this.sleep(true);
    }
  }

  /** Seats with someone in them: students in A3, and everyone but you at the exam */
  private occupied(x: number, y: number) {
    return this.scene.objects.some((o) => {
      if (Math.abs(o.x - x) > 0.55 || Math.abs(o.y - y) > 0.55) return false;
      if (o.kind === 'seat')
        return this.d.seats[Number(o.id.slice(4)) - 1] === 'taken';
      return o.kind === 'examSeat' && Number(o.id.slice(4)) !== EXAM_SEAT;
    });
  }

  /** The nearest thing or person you can use */
  get target(): { obj?: Obj; npc?: Npc } | null {
    let best: { obj?: Obj; npc?: Npc } | null = null;
    let bestD = REACH;
    for (const n of this.npcs) {
      const p = this.at(n);
      const d = dist(p.x, p.y, this.d.x, this.d.y) - (n.seated ? 0.3 : 0);
      if (d < bestD) {
        bestD = d;
        best = { npc: n };
      }
    }
    for (const o of this.scene.objects) {
      if (
        o.kind === 'seat' &&
        this.d.seats[Number(o.id.slice(4)) - 1] === 'taken'
      )
        continue;
      if (o.kind === 'examSeat' && Number(o.id.slice(4)) !== EXAM_SEAT)
        continue;
      if (o.kind === 'wallet' && this.d.wallet) continue;
      if (
        o.kind === 'charger' &&
        (this.d.charger || this.d.talked.includes('q-lader'))
      )
        continue;
      const d =
        dist(o.x, o.y, this.d.x, this.d.y) -
        (o.kind === 'seat' || o.kind === 'examSeat' ? 0.9 : 0);
      if (d < bestD) {
        bestD = d;
        best = { obj: o };
      }
    }
    return best;
  }

  talkTo(dialog: Dialog) {
    this.dialog = dialog;
    this.mode = 'dialog';
  }

  interact() {
    if (this.mode !== 'world') return;
    const t = this.target;
    if (!t) return;
    if (t.npc) {
      if (!this.d.talked.includes(t.npc.id)) this.d.talked.push(t.npc.id);
      sfx.talk(t.npc.pitch);
      return this.talkTo(t.npc.talk(this));
    }
    const o = t.obj!;
    switch (o.kind) {
      case 'bed':
        return this.bedtime();
      case 'alarm':
        this.mode = 'alarm';
        sfx.click();
        return;
      case 'desk':
        return this.sit(null);
      case 'wallet':
        this.d.wallet = true;
        sfx.pickup();
        return this.say(
          'Du tok med lommeboka. Pass og førerkort ligger i den.',
        );
      case 'charger':
        this.d.charger = true;
        sfx.pickup();
        return this.say('Du la laderen i sekken. Smart.');
      case 'fridge':
        if (this.d.bread)
          return this.talkTo({
            name: 'Kjøleskapet',
            pitch: 120,
            lines: [
              'Kjøleskapet er tomt. Bare en gammel ost og et håp igjen. Osten har fått pels.',
            ],
            choices: [
              {
                label: 'Spis osten',
                run: () => {
                  this.closeDialog();
                  this.d.sickDay = this.d.day;
                  this.d.energy = clamp(this.d.energy + 6, 0, 100);
                  this.pass(5);
                  sfx.eat();
                  this.say(
                    'Den smakte grønt. Magen din kommer til å huske dette lenge.',
                  );
                },
              },
              { label: 'Lukk døra fort', run: () => this.closeDialog() },
            ],
          });
        this.d.bread = true;
        this.d.energy = clamp(this.d.energy + 12, 0, 100);
        this.pass(10);
        sfx.eat();
        return this.say('Du lagde ei brødskive med brunost. +12 energi');
      case 'seat':
        return this.sit(Number(o.id.slice(4)) - 1);
      case 'printer': {
        if (
          this.d.talked.includes('q-print') &&
          !this.d.talked.includes('q-print-ark')
        ) {
          this.d.talked.push('q-print-ark');
          this.pass(20);
          sfx.printer();
          return this.say(
            'Papirstopp. Papirstopp. Ekte papirstopp. Etter 20 minutter har du notatene til Stine.',
          );
        }
        const missing = PRACTICE.find(
          (p) =>
            ['h23', 'v24'].includes(p.id) && !this.d.practice.includes(p.id),
        );
        sfx.printer();
        if (missing) {
          this.d.practice.push(missing.id);
          return this.say(
            `Du printet ${missing.name}. Skriveren krevde tre forsøk og en dytt.`,
          );
        }
        return this.say(
          'Skriveren sier «PC LOAD LETTER». Ingen vet hva det betyr.',
        );
      }
      case 'vending':
        if (this.d.money >= 39) return this.buy('drink');
        return this.talkTo({
          name: 'Brusautomaten',
          pitch: 140,
          lines: [
            'Kortet ble avvist. En brus henger og dingler like bak glasset.',
          ],
          choices: [
            {
              label: 'Rist automaten',
              run: () => {
                this.closeDialog();
                this.pass(5);
                if (
                  this.d.talked.includes(`rist${this.d.day}`) ||
                  Math.random() < 0.5
                ) {
                  this.d.energy = clamp(this.d.energy - 5, 0, 100);
                  sfx.huff();
                  return this.say(
                    'Automaten vippet og landet nesten på deg. En vaktmester har sett alt.',
                  );
                }
                this.d.talked.push(`rist${this.d.day}`);
                this.d.drinks += 1;
                this.d.energy = clamp(this.d.energy + 35, 0, 100);
                sfx.can();
                this.say('Klonk! Brusen falt ut. Kriminelt, men deilig.');
              },
            },
            {
              label: 'Gå med verdigheten i behold',
              run: () => this.closeDialog(),
            },
          ],
        });
      case 'lamp':
        if (this.d.talked.includes('slikk'))
          return this.say('Tungen din husker forrige gang. Den nekter.');
        this.d.talked.push('slikk');
        this.pass(20);
        this.d.energy = clamp(this.d.energy - 5, 0, 100);
        sfx.huff();
        return this.say(
          'Du slikket på lyktestolpen i 14 minusgrader. Tungen satt fast i 20 minutter, og en turist tok bilde.',
        );
      case 'wreck':
        sfx.reactor();
        if (this.d.talked.includes('mecha'))
          return this.say(
            'Reaktoren blinker fortsatt. Kanskje den venter på en ny raid.',
          );
        this.d.talked.push('mecha');
        this.d.mot = Math.min(3, this.d.mot + 1);
        return this.talkTo({
          name: 'Restene av Mecha-Abakua',
          pitch: 90,
          lines: [
            'Dypt inne i skogen ligger restene av Mecha-Abakua, halvveis begravd i snøen.',
            'Reaktoren blinker svakt. Noen har skrevet «GG» i snøen ved siden av.',
            'Du tar med deg en liten skrue som minne. Hvis noen klarte å slå denne, klarer du en eksamen.',
          ],
        });
      case 'bin':
        if (this.d.talked.includes(`bin${this.d.day}`))
          return this.say('Bare tomme energidrikker og knuste drømmer igjen.');
        return this.talkTo({
          name: 'Søppelbøtta',
          pitch: 110,
          lines: [
            'Oppi søppelbøtta ligger en halvspist baguett. Den ser nesten fersk ut. Nesten.',
          ],
          choices: [
            {
              label: 'Spis baguetten',
              run: () => {
                this.closeDialog();
                this.d.talked.push(`bin${this.d.day}`);
                this.d.energy = clamp(this.d.energy + 15, 0, 100);
                this.pass(5);
                sfx.eat();
                if (Math.random() < 0.4) {
                  this.d.sickDay = this.d.day;
                  return this.say(
                    'Baguetten hadde en historie. Magen din vil fortelle den senere.',
                  );
                }
                this.say('Gratis lunsj! Studiestøtten takker deg.');
              },
            },
            {
              label: 'Jeg har litt stolthet igjen',
              run: () => this.closeDialog(),
            },
          ],
        });
      case 'dance':
        if (this.d.clock < 19 * 60)
          return this.say('Dansegulvet er tomt ennå.');
        this.mode = 'dance';
        return;
      case 'shelf':
        if (this.d.phone === 'shelf')
          return this.say('Mobilen ligger trygt i hylla.');
        this.d.phone = 'shelf';
        sfx.phoneDown();
        return this.say(
          'Du la mobilen i mobilhylla. Skjermen lyste opp med 14 varsler fra Abakus-chatten.',
        );
      case 'examSeat':
        return this.takeExamSeat();
      case 'toilet':
        return this.say('Toalettet. Nå trenger du det ikke.');
      case 'bus':
        this.mode = 'bus';
        sfx.click();
        return;
      case 'board':
        sfx.page();
        return this.talkTo({
          name: 'Oppslagstavla',
          pitch: 300,
          lines: [
            'PÅMINNELSE: Oppmeldingen til eksamen i StudentWeb stenger tirsdag 23:59!',
            'Safe Exam Browser må være installert FØR eksamen. Ikke installer den på eksamensdagen.',
            'Mistet: grå lue med Abakus-logo. Hvis funnet: behold den, den var stygg.',
            'Pizzakveld i Abakus-kontoret? Nei. Det er eksamensuke. Les.',
          ],
        });
      case 'coffee':
        if (
          this.d.talked.includes('q-kaffe') &&
          !this.d.talked.includes('q-kaffe-kopp')
        ) {
          this.d.talked.push('q-kaffe-kopp');
          this.pass(5);
          sfx.coffee();
          return this.say(
            'Du fylte en kopp til Tor. Den er brennhet, og kantina er langt unna.',
          );
        }
        if (this.d.clock - this.d.coffeeAt < 90)
          return this.say(
            'Kanna er tom. Noen drakk den siste koppen og lagde ikke ny.',
          );
        this.d.coffeeAt = this.d.clock;
        this.d.energy = clamp(this.d.energy + 12, 0, 100);
        this.d.drinks += 0.5;
        this.pass(10);
        sfx.coffee();
        return this.say(
          'Gratis kaffe i Abakus-kontoret. Den smaker brent, men den er gratis. +12 energi',
        );
      case 'sofa':
        this.d.energy = clamp(this.d.energy + 22, 0, 100);
        this.pass(60);
        sfx.night();
        return this.say(
          'Du sovnet på Abakus-sofaen. Noen tegnet bart på deg. +22 energi',
        );
      case 'pingpong':
        this.pass(30);
        this.d.energy = clamp(this.d.energy - 5, 0, 100);
        this.d.mot = Math.min(
          3,
          this.d.mot + (this.d.talked.includes(`pong${this.d.day}`) ? 0 : 1),
        );
        this.d.talked.push(`pong${this.d.day}`);
        sfx.pong();
        return this.say(
          'Du tapte 11-3 i bordtennis mot en masterstudent. Men det var gøy. +mot',
        );
      case 'bar':
        return this.beer();
      case 'arcade':
        this.pass(45);
        sfx.arcade();
        return this.say(
          'Du spilte arkadespill i 45 minutter og slo en highscore fra 2014. Totalt verdt det.',
        );
    }
  }

  closeDialog() {
    this.dialog = null;
    if (this.mode === 'dialog') this.mode = 'world';
  }

  // Studying ----------------------------------------------------------------------

  /** The later you come, the fewer free seats; some leave again in the afternoon */
  private fillReadingRoom() {
    const c = this.d.clock;
    const freeCount =
      c < 9 * 60
        ? 6
        : c < 10.5 * 60
          ? 3
          : c < 13 * 60
            ? 1
            : c < 16 * 60
              ? 0
              : 3;
    const rand = mulberry(this.d.seed + this.d.day * 101 + Math.floor(c));
    const free = shuffle(
      Array.from({ length: SEATS_A3 }, (_, i) => i),
      rand,
    ).slice(0, freeCount);
    this.d.seats = Array.from({ length: SEATS_A3 }, (_, i) =>
      free.includes(i) ? 'free' : rand() < 0.65 ? 'taken' : 'bag',
    );
    this.d.a3Day = this.d.day;
    this.d.seat = null;
    this.say(
      freeCount === 0
        ? 'Alle plassene er tatt. Du skulle kommet tidligere!'
        : freeCount < 3
          ? 'Nesten fullt. Bare noen få ledige plasser igjen.'
          : 'Tidlig ute! Flere ledige plasser.',
    );
  }

  /** null is the desk at home */
  sit(seat: number | null) {
    this.lastScroll = null;
    if (seat !== null) {
      const state = this.d.seats[seat];
      if (state === 'bag' && this.d.seat !== seat) {
        this.pass(15);
        sfx.huff();
        return this.say(
          '«Hei, den plassen er tatt!» En sur student kommer tilbake fra kantina. Du mistet et kvarter.',
        );
      }
      this.d.seat = seat;
      const o = this.scene.objects.find((x) => x.id === `seat${seat + 1}`)!;
      this.d.x = o.x;
      this.d.y = o.y;
    }
    this.d.battery = Math.min(100, this.d.battery + 5);
    this.mode = 'menu';
    sfx.click();
  }

  get atUni() {
    return this.d.place === 'a3' && this.d.seat !== null;
  }

  get effect() {
    const where = this.atUni ? 1 : 0.5;
    const tired = this.d.energy < 30 ? 0.6 : 1;
    return where * tired * (this.d.bakfull ? 0.8 : 1);
  }

  /** At uni you get through five pages, at home three; tired, one less */
  private dozed() {
    if (this.d.energy >= 1) return false;
    this.pass(60);
    this.d.energy = clamp(this.d.energy + 10, 0, 100);
    this.mode = 'world';
    sfx.snooze();
    this.say(
      'Du sovnet over boka. En time senere våkner du med sikkel på side 3 og en graf trykket inn i kinnet. Du lærte ingenting.',
    );
    return true;
  }

  openBook(book: Book) {
    if (this.dozed()) return;
    const seen = new Set(this.d.seen);
    const pool = QUESTIONS.filter((q) => book.topics.includes(q.t));
    const pages = Math.max(
      1,
      (this.atUni ? 5 : 3) - (this.d.energy < 30 ? 1 : 0),
    );
    const facts = [
      ...shuffle(pool.filter((q) => !seen.has(q.id))),
      ...shuffle(pool.filter((q) => seen.has(q.id))),
    ].slice(0, pages);
    this.study = {
      book,
      facts,
      qs: facts.slice(0, this.atUni ? 3 : 2),
      eff: this.effect,
    };
    this.mode = 'study';
    sfx.page();
  }

  openPractice(set: PracticeSet) {
    if (this.dozed()) return;
    const qs = set.ids.map((id) => QUESTIONS[id]).slice(0, this.atUni ? 5 : 3);
    this.practice = { set, qs, eff: this.effect };
    this.mode = 'practice';
    sfx.page();
  }

  /** After reading and answering: what you remember, what you learned, and the time it took */
  learned(
    answers: { q: Question; right: boolean }[],
    kind: 'book' | 'practice',
  ) {
    const eff = (kind === 'book' ? this.study?.eff : this.practice?.eff) ?? 1;
    for (const q of this.study?.facts ?? [])
      if (!this.d.seen.includes(q.id)) this.d.seen.push(q.id);
    for (const { q, right } of answers) {
      if (!this.d.seen.includes(q.id)) this.d.seen.push(q.id);
      this.d.knowledge[q.t] = clamp(
        this.d.knowledge[q.t] + (right ? 0.9 : 0.35) * eff,
        0,
        3,
      );
    }
    if (kind === 'practice' && this.practice)
      this.d.practiceDone.push(this.practice.set.id);
    this.d.studied += 1;
    this.d.battery = clamp(this.d.battery + 20, 0, 100);
    this.pass(kind === 'book' ? 90 : 120);
    this.d.energy = clamp(this.d.energy - (kind === 'book' ? 10 : 12), 0, 100);
    this.study = null;
    this.practice = null;
    this.mode = 'world';
  }

  /** A hint from someone: a memory you can use on the exam */
  remember(id: number, topic: Topic, amount: number) {
    if (!this.d.seen.includes(id)) this.d.seen.push(id);
    this.d.knowledge[topic] = clamp(this.d.knowledge[topic] + amount, 0, 3);
  }

  /** The laptop chores everyone forgets */
  laptop(job: 'studentweb' | 'seb' | 'windows') {
    sfx.click();
    if (job === 'studentweb') {
      if (this.d.day >= EXAM_DAY)
        return this.say('Fristen gikk ut tirsdag 23:59. Oi.');
      this.d.studentweb = true;
      this.pass(5);
      return this.say(
        'Du meldte deg til eksamen i StudentWeb. BankID tok lengre tid enn selve oppmeldingen.',
      );
    }
    const home = job === 'seb' && !this.atUni;
    this.install = {
      job,
      minutes: job === 'seb' ? (home ? 60 : 20) : 40,
      start: this.time,
      until: this.time + (job === 'seb' ? (home ? 18 : 6) : 9),
    };
    this.mode = 'install';
  }

  finishInstall() {
    const job = this.install?.job;
    if (!job) return;
    this.install = null;
    this.mode = 'menu';
    if (job === 'seb') {
      this.d.seb = true;
      sfx.seb();
      return this.say(
        this.atUni
          ? 'Safe Exam Browser er installert. Den krevde administratorpassordet ditt fire ganger.'
          : 'Safe Exam Browser er endelig installert. Hjemme-wifien brukte en evighet.',
      );
    }
    this.d.windows = true;
    this.d.windowsBroken = false;
    this.say(
      'Windows oppdaterte seg og startet på nytt tre ganger. Nå er den klar.',
    );
  }

  abortInstall(go: boolean) {
    if (!this.install) return;
    if (this.install.job === 'windows') this.d.windowsBroken = true;
    this.install = null;
    this.mode = go ? 'world' : 'menu';
    sfx.click();
    this.say(
      go
        ? 'Du slo av PC-en og gikk. Windows-oppdateringen ble avbrutt.'
        : 'Windows-oppdateringen ble avbrutt før den ble ferdig.',
    );
  }

  private drive(dt: number) {
    const m = this.d.clock % 1440;
    const every = m > 7 * 60 + 50 && m < 9 * 60 + 15 ? 3.5 : 9;
    const w = this.scene.rows[0].length;
    this.busSpawn -= dt;
    const last = this.buses.reduce((min, b) => Math.min(min, b.x), Infinity);
    if (this.busSpawn <= 0 && last > 0) {
      this.busSpawn = every * (0.7 + Math.random() * 0.6);
      this.buses.push({
        x: -4,
        speed: 5,
        wait: 0,
        served: false,
        moving: true,
        line: BUS_LINES[Math.floor(Math.random() * BUS_LINES.length)],
      });
    }
    for (const b of this.buses) {
      const ahead = this.buses
        .filter((o) => o.x > b.x)
        .reduce((min, o) => Math.min(min, o.x), Infinity);
      const target = Math.min(b.served ? Infinity : BUS_STOP, ahead - 3.6);
      const gap = target - b.x;
      if (gap < 0.05) {
        b.speed = 0;
        if (!b.served && Math.abs(b.x - BUS_STOP) < 0.1) {
          if (
            b.wait === 0 &&
            this.d.day === EXAM_DAY &&
            this.d.clock < 9 * 60 + 20
          )
            for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++)
              this.arrivals.push({
                id: this.arrivalId++,
                x: b.x + 0.9 + k * 0.35,
                y: 9.5,
                delay: k * 0.35,
                path: [{ x: b.x + 3.8 + k * 0.4, y: 9.9 }, joinPoint(this)],
              });
          b.wait += dt;
          if (b.wait > 2.5) b.served = true;
        }
      } else {
        b.speed = Math.min(7, b.speed + 6 * dt, Math.sqrt(2 * 9 * gap));
        b.x = Math.min(target, b.x + b.speed * dt);
      }
      b.moving = b.speed > 0.3;
    }
    this.buses = this.buses.filter((b) => b.x < w + 4);
    for (const a of this.arrivals) {
      if (a.delay > 0) {
        a.delay -= dt;
        continue;
      }
      const to = a.path[0];
      const d = dist(a.x, a.y, to.x, to.y);
      const step = 2.4 * dt;
      const dir = { x: (to.x - a.x) / (d || 1), y: (to.y - a.y) / (d || 1) };
      if (d <= step) {
        a.x = to.x;
        a.y = to.y;
        a.path.shift();
      } else {
        a.x += dir.x * step;
        a.y += dir.y * step;
      }
      this.walks.set(`arr-${a.id}`, { x: a.x, y: a.y, leg: 0, wait: 0, dir });
    }
    this.arrivals = this.arrivals.filter((a) => a.path.length > 0);
  }

  private underBus(b: { x: number }, x: number, y: number) {
    return x > b.x && x < b.x + 3.1 && y > 7.95 && y < 9.05;
  }

  private traffic() {
    for (const b of this.buses) {
      if (!b.moving) continue;
      if (this.underBus(b, this.d.x, this.d.y)) {
        sfx.honk();
        if (!this.d.talked.includes('nesten-påkjørt')) {
          this.d.talked.push('nesten-påkjørt');
          this.d.y = 10.4;
          this.d.energy = clamp(this.d.energy - 10, 0, 100);
          sfx.huff();
          return this.say(
            `Buss ${b.line} bråbremset en centimeter fra deg. Sjåføren ga deg en finger du ikke kommer til å glemme.`,
          );
        }
        sfx.caught();
        this.result = {
          passed: false,
          score: 0,
          grade: 'F',
          reason: `Du gikk rett ut foran buss ${b.line}. Sjåføren tutet, du fløy. Du overlevde, men eksamen gjorde ikke det.`,
        };
        this.mode = 'result';
        return;
      }
      if (
        this.d.y > 7 &&
        this.d.y < 10 &&
        Math.abs(b.x + 1.5 - this.d.x) < 5 &&
        this.time - this.honkAt > 1.5
      ) {
        this.honkAt = this.time;
        sfx.honk();
      }
    }
  }

  get raidActive() {
    const m = this.d.clock;
    return (
      this.d.place === 'skogen' &&
      this.d.day < EXAM_DAY &&
      m >= 24 * 60 &&
      m < 26 * 60
    );
  }

  private raid(dt: number) {
    if (!this.raidActive) {
      this.raidWatch = 0;
      return;
    }
    const d = dist(this.d.x, this.d.y, MECHA.x, MECHA.y);
    if (d < 6.4 && this.moving && this.time - this.bumpAt > 1.5) {
      this.bumpAt = this.time;
      sfx.huff();
      this.say(
        '«Hei! Ikke dra aggro, vi er på 12 %!» En vegg av magi holder deg ute.',
      );
    }
    if (d < 20 && this.time - this.zapAt > 0.45) {
      this.zapAt = this.time;
      sfx.zap();
    }
    if (d < 16) this.raidWatch += dt;
    if (this.raidWatch > 7) {
      this.raidWatch = 0;
      sfx.caught();
      this.sleep(true);
      this.night = {
        at: this.time,
        lines: [
          'En forvillet frostbolt traff deg midt i panna.',
          'Du våknet i senga di, uten å vite hvordan du kom deg hjem.',
          DAYS[this.d.day],
        ],
      };
    }
  }

  get drowsy() {
    const slept = this.d.sleptHours.at(-1) ?? 8;
    return clamp(Math.max((6 - slept) / 3.5, (30 - this.d.energy) / 30), 0, 1);
  }

  get nausea() {
    const strength = Math.min(1, this.d.drunk * 0.15);
    if (this.d.day !== EXAM_DAY) return strength;
    return (
      strength *
      Math.max(
        0,
        1 - Math.max(0, this.d.clock - EXAM_START) / (this.d.drunk * 40 || 1),
      )
    );
  }

  private beer() {
    if (this.d.money < 25) {
      sfx.wrong();
      return this.say(
        'Bartenderen ser på saldoen din og gir deg et glass vann.',
      );
    }
    this.d.money -= 25;
    this.d.drunk += 1;
    this.d.bakfull = true;
    this.d.energy = clamp(this.d.energy + 4, 0, 100);
    this.pass(15);
    sfx.till();
    sfx.can();
    const lines = [
      'En studentøl. Den smaker nøyaktig som 25 kroner.',
      'To øl. Du forklarer Big O til en fremmed. Hen nikker høflig og går.',
      'Tre øl. Du er helt sikker på at P = NP. Du skal bevise det på eksamen.',
      'Fire øl. Rommet snurrer litt. Det er sikkert dansegulvet.',
      'Fem øl. Du har sendt «jeg elsker deg» til foreleseren på Teams.',
    ];
    this.say(
      lines[Math.round(this.d.drunk) - 1] ??
        'Du har mistet tellingen. Gulvet har ikke det.',
    );
  }

  // Food, drink and money --------------------------------------------------------

  buy(item: 'dagens' | 'baguett' | 'drink') {
    const price = { dagens: 129, baguett: 69, drink: 39 }[item];
    if (this.d.money < price) {
      sfx.wrong();
      return this.say('Kortet ble avvist. Studielånet er brukt opp.');
    }
    this.d.money -= price;
    sfx.till();
    if (item === 'drink') {
      this.d.drinks += 1;
      this.d.energy = clamp(this.d.energy + 35, 0, 100);
      this.pass(5);
      sfx.can();
      return this.say(
        'Psst! Du chugget en energidrikk. +35 energi, men du kommer til å sove dårlig.',
      );
    }
    this.d.ate = true;
    this.d.energy = clamp(
      this.d.energy + (item === 'dagens' ? 35 : 20),
      0,
      100,
    );
    this.pass(item === 'dagens' ? 45 : 20);
    sfx.eat();
    this.say(
      item === 'dagens'
        ? 'Dagens: fiskegrateng. 129 kr. Men du er mett! +35 energi'
        : 'En baguett med kylling. +20 energi',
    );
  }

  // The bus ------------------------------------------------------------------------

  get busOptions() {
    if (this.d.place === 'sluppenUte') return [];
    const out: { to: 'sluppen' | 'byen'; name: string }[] = [];
    if (this.d.day === EXAM_DAY)
      out.push({ to: 'sluppen', name: `Buss ${this.nextLine} mot Sluppen` });
    if (this.d.day === 1 && this.d.clock >= 19 * 60)
      out.push({ to: 'byen', name: 'Bussen mot sentrum (Samfundet)' });
    return out;
  }

  /** Minutes until the next bus; they go every ten minutes */
  get nextLine() {
    return BUS_LINES[
      Math.floor((this.d.clock + this.busWait) / 10) % BUS_LINES.length
    ];
  }

  get busWait() {
    return 10 - (Math.floor(this.d.clock) % 10);
  }

  ride(to: 'sluppen' | 'byen') {
    this.pass(this.busWait + BUS_RIDE);
    sfx.bus();
    if (to === 'byen') {
      const door = SCENES.byen.doors[0];
      this.arrive('byen', {
        x: door.x + door.inward.x * 1.2,
        y: door.y + door.inward.y * 1.2,
      });
      this.say('Samfundet! Bassen dunker gjennom veggene.');
    } else {
      this.d.sluppenAt ??= this.d.clock;
      this.arrive('sluppenUte', { x: 4.5, y: 11.6 });
      const c = this.d.clock;
      this.say(
        c > EXAM_START
          ? `Klokka er ${clockText(c)}. Du er sen! Dørene stenger 09:30.`
          : c < 8 * 60 + 30
            ? 'Sluppen. Dørene åpner 08:30, og det er allerede kø. Still deg bakerst.'
            : c < 8 * 60 + 52
              ? 'Bussen var stappfull, og hele Trondheim skal inn samtidig. Vent, eller dytt deg fram.'
              : 'Sluppen. De fleste har gått inn allerede.',
      );
    }
    this.mode = 'world';
  }

  // Nights ----------------------------------------------------------------------------

  setAlarm(minutes: number | null) {
    this.d.alarm = minutes;
    this.mode = 'world';
    sfx.click();
    this.say(
      minutes === null
        ? 'Ingen alarm. Modig.'
        : `Alarmen er satt til ${clockText(minutes)}.`,
    );
  }

  private bedtime() {
    if (this.d.day === EXAM_DAY)
      return this.say('Det er eksamensdag! Ingen tid til å sove nå.');
    if (this.d.clock < 17 * 60 && this.d.energy > 20)
      return this.say(
        'Det er for tidlig å legge seg. Moren din ville vært stolt, men nei.',
      );
    if (this.d.alarm === null)
      return this.talkTo({
        name: 'Deg selv',
        pitch: 300,
        lines: ['Du har ikke stilt vekkerklokka. Vil du sove likevel?'],
        choices: [
          { label: 'Sov likevel', run: () => this.sleep(false) },
          {
            label: 'Still klokka først',
            run: () => {
              this.dialog = null;
              this.mode = 'alarm';
            },
          },
        ],
      });
    this.sleep(false);
  }

  /** The night: how well you sleep depends on drinks and partying, and energy drinks can make you sleep through the alarm */
  sleep(passedOut: boolean) {
    this.dialog = null;
    const bed = this.d.clock;
    const rand = mulberry(this.d.seed + this.d.day * 7 + 3);
    const natural = 8 * 60 + 20 + rand() * 100;
    const oversleepChance = Math.min(
      0.85,
      this.d.drinks * 0.18 + this.d.drunk * 0.08 + (this.d.wentOut ? 0.15 : 0),
    );
    this.d.overslept = this.d.alarm !== null && rand() < oversleepChance;
    const wake =
      this.d.alarm === null
        ? natural
        : this.d.overslept
          ? this.d.alarm + 50 + rand() * 70
          : this.d.alarm;
    const hours = (wake + 1440 - bed) / 60;
    this.d.sleptHours.push(Math.round(hours * 10) / 10);
    this.d.energy = clamp(
      5 +
        hours * 12 -
        this.d.drinks * 7 -
        this.d.drunk * 4 -
        (this.d.wentOut ? 8 : 0) -
        (passedOut ? 10 : 0),
      15,
      100,
    );
    this.d.bakfull = this.d.wentOut && this.d.bakfull;
    this.d.battery = clamp(this.d.battery - 15, 0, 100);
    this.d.day += 1;
    this.d.clock = wake;
    this.d.drinks = 0;
    this.d.drunk *= 0.8;
    this.d.ate = false;
    this.d.bread = false;
    this.d.wentOut = false;
    this.d.hintsToday = 0;
    this.d.place = 'hybel';
    this.d.x = 3.2;
    this.d.y = 5;
    this.d.seat = null;
    this.walks.clear();
    this.night = {
      at: this.time,
      lines: [
        passedOut ? 'Du sovnet med klærne på ...' : 'Natten går ...',
        `${DAYS[this.d.day]}${this.d.day === EXAM_DAY ? ': eksamensdagen' : ''}`,
      ],
    };
    this.mode = 'night';
    sfx.night();
  }

  /** Each snooze is nine more minutes and a little more rest */
  snooze() {
    this.d.clock += 9;
    this.d.energy = clamp(this.d.energy + 2, 0, 100);
    sfx.snooze();
  }

  startScroll() {
    this.scroll = { from: this.mode, start: this.d.clock, count: 0 };
    this.alarmSilenced = true;
    this.lastScroll = null;
    this.mode = 'scroll';
    sfx.click();
  }

  stopScroll() {
    if (!this.scroll) return;
    const m = Math.round(this.d.clock - this.scroll.start);
    const time = m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} min` : `${m} min`;
    this.lastScroll = `Du så ${this.scroll.count} videoer på ${time}. Du husker ingen av dem.`;
    this.mode = this.scroll.from;
    this.scroll = null;
    sfx.phoneDown();
  }

  getUp() {
    this.alarmSilenced = false;
    this.lastScroll = null;
    this.mode = 'world';
    this.fadeAt = this.time;
    sfx.click();
    if (this.d.day === EXAM_DAY) {
      this.morning = structuredClone(this.d);
      this.say(
        `Eksamensdag! Eksamen starter 09:00 på Sluppen. Klokka er ${clockText(this.d.clock)}.`,
      );
    } else
      this.say(`${DAYS[this.d.day]}. Klokka er ${clockText(this.d.clock)}.`);
  }

  // Exam day -----------------------------------------------------------------------------

  /** The desk at Sluppen: no papers, no exam */
  register() {
    const fail = (reason: string) => {
      this.closeDialog();
      this.result = { passed: false, score: 0, grade: 'F', reason };
      this.mode = 'result';
      sfx.caught();
    };
    if (this.d.clock > DOORS_CLOSE)
      return fail(
        `Du kom til skranken ${clockText(this.d.clock)}. Dørene stengte 09:30.`,
      );
    if (!this.d.wallet)
      return fail(
        'Du hadde ikke med legitimasjon. Uten pass eller førerkort får du ikke ta eksamen.',
      );
    if (!this.d.studentweb)
      return fail(
        'Du står ikke på lista. Du meldte deg aldri til eksamen i StudentWeb.',
      );
    this.d.registered = true;
    sfx.right();
  }

  private takeExamSeat() {
    const o = this.scene.objects.find((x) => x.id === `seat${EXAM_SEAT}`)!;
    this.d.x = o.x;
    this.d.y = o.y;
    this.d.clock = Math.max(this.d.clock, EXAM_START);
    this.exam = newExam(this);
    this.mode = 'exam';
  }

  finish(result: Result) {
    this.result = result;
    this.exam = null;
    this.mode = 'result';
  }

  /** Back to the morning of the exam, keeping what you learned */
  retryExam() {
    if (!this.morning) return;
    this.d = structuredClone(this.morning);
    this.result = null;
    this.exam = null;
    this.walks.clear();
    this.mode = 'world';
    this.say('Ny sjanse! Det er eksamensmorgen igjen.');
  }

  restart() {
    this.d = fresh(Math.floor(Math.random() * 1e9));
    this.morning = null;
    this.result = null;
    this.exam = null;
    this.walks.clear();
    this.mode = 'intro';
  }

  /** The weakest topic, for the studass to help with */
  get weakest(): Topic {
    return TOPICS.reduce((a, b) =>
      this.d.knowledge[b] < this.d.knowledge[a] ? b : a,
    );
  }
}
