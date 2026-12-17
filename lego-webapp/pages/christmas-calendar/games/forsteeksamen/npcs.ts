import { mulberry } from '../engine/math';
import { PRACTICE, QUESTIONS, TOPIC_NAMES } from './questions';
import { SCENES } from './scenes';
import { sfx } from './sound';
import { EXAM_DAY } from './state';
import type { Topic } from './questions';
import type { PlaceId } from './scenes';
import type { Hat } from './sprites';
import type { Dialog, Game } from './state';
import type { Vec } from '../engine/math';

export type Npc = {
  id: string;
  name: string;
  place: PlaceId;
  x: number;
  y: number;
  color: string;
  hat: Hat;
  /** Voice: the pitch of the beeps when they talk */
  pitch: number;
  days?: number[];
  after?: number;
  before?: number;
  /** A round they walk, again and again */
  route?: Vec[];
  speed?: number;
  /** Drawn at a desk already; you talk to them from the aisle */
  seated?: boolean;
  crowd?: boolean;
  talk: (g: Game) => Dialog;
};

const say = (
  n: Pick<Npc, 'name' | 'pitch'>,
  lines: string[],
  choices?: Dialog['choices'],
): Dialog => ({ name: n.name, pitch: n.pitch, lines, choices });

const once = (g: Game, key: string) => {
  if (g.d.talked.includes(key)) return false;
  g.d.talked.push(key);
  return true;
};

const has = (g: Game, key: string) => g.d.talked.includes(key);

const lentDay = (g: Game) => {
  const flag = g.d.talked.find((k) => k.startsWith('q-lader-dag'));
  return flag ? Number(flag.slice(11)) : 99;
};

const giveBack = (g: Game, n: Pick<Npc, 'name' | 'pitch'>) => {
  g.d.charger = true;
  g.d.talked.push('q-lader-done');
  sfx.pickup();
  return say(n, ['Laderen din! Her. Den har vært på eventyr. Takk for lånet!']);
};

export const QUESTS: { key: string; text: string }[] = [
  { key: 'q-lader', text: 'Få laderen tilbake fra Lars' },
  { key: 'q-kaffe', text: 'Hent kaffe til Tor fra Abakus-kontoret' },
  { key: 'q-print', text: 'Print notatene til Stine på A3' },
];

export const activeQuests = (g: Game) =>
  QUESTS.filter((q) => has(g, q.key) && !has(g, `${q.key}-done`));

const pick = <T>(list: T[], seed: number) =>
  list[Math.abs(Math.floor(seed)) % list.length];

/** Stable per-NPC seed: ids like crowd-1 and crowd-2 must not share a line */
const hash = (s: string) =>
  [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 0);

const HINT_INTROS = [
  'Ok, ett tips jeg fikk av en på femte:',
  'Dette kom på eksamen i fjor, jeg sverger:',
  'Foreleseren sa det i forelesning, jeg skrev det ned:',
  'Jeg har det på en lapp i lommeboka:',
  'Kollokviegruppa mi var enige om dette:',
];

/** Someone tells you something worth knowing: a memory for the exam */
export const hint = (g: Game, topics?: Topic[]) => {
  const pool = QUESTIONS.filter(
    (q) => !g.d.seen.includes(q.id) && (!topics || topics.includes(q.t)),
  );
  const q = pool[Math.floor(Math.random() * pool.length)];
  if (!q) return null;
  g.remember(q.id, q.t, 0.3);
  g.d.hintsToday += 1;
  sfx.right();
  g.say('Du husket noe nytt!');
  return q.why;
};

const LINES: Record<string, string[]> = {
  a3: [
    'Shh. Jeg er i flytsonen. Har vært det siden 06:30.',
    'Jeg har lest det samme avsnittet åtte ganger. Det handler om rekursjon. Kanskje det er derfor.',
    'Har du lader til Mac? Nei? Da er vi ikke venner.',
    'Jeg tok plassen klokka 07:45. Det var allerede tre jakker her.',
    'Sammendraget mitt er på 80 sider. Sammendraget.',
    'Hvis jeg stryker, blir jeg influencer.',
    'Jeg har drukket så mye kaffe at jeg kan høre farger.',
    'Ikke se på skjermen min. Det er bare YouTube. Til læring.',
  ],
  sluppen: [
    'Jeg har sovet to timer. Jeg ser i farger nå.',
    'Mamma sendte «lykke til» på tre språk.',
    'Jeg pugget feil emne. Jeg vet det. Jeg bare vet det.',
    'Er det bare meg, eller er det iskaldt her inne?',
    'Har du ekstra blyant? Å nei, det er jo digitalt.',
  ],
  ute: [
    'Bussen går hvert tiende minutt. I teorien.',
    'Husk legitimasjon på eksamen! Fetteren min glemte det og måtte ta kont.',
    'Jeg har eksamen i morgen og har ikke åpnet boka. Kjenner du følelsen?',
    'Det er minus ti og jeg har på meg joggesko. Ikke si det til mamma.',
  ],
  realfag: [
    'Har du sett Abakus-kontoret? Gratis kaffe!',
    'Jeg har gått rundt i Realfagbygget i tre år og fortsatt ikke funnet do i andre etasje.',
    'Hvis du skal installere Safe Exam Browser, gjør det her. Hjemme-wifi er en vits.',
    'Meldte du deg til eksamen? Jeg glemte det i fjor. Kont-sommeren var lang.',
  ],
  kantina: [
    'Fiskegratengen er overraskende god i dag. Eller så er jeg bare sulten.',
    'Jeg har spist knekkebrød i fire dager for å ha råd til eksamenskaffe.',
  ],
  byen: [
    'DJ-en spiller bare Abakus-sangen på repeat. Ingen klager.',
    'Jeg skal bare være her én time. Det sa jeg for tre timer siden.',
  ],
};

/** Anyone you meet: a line from their life, and maybe a tip the first time you talk today */
export const stranger = (
  g: Game,
  id: string,
  name: string,
  pitch: number,
  where: string,
): Dialog => {
  const lines = LINES[where] ?? LINES.realfag;
  const seed = hash(id);
  const line = pick(lines, seed * 7 + g.d.day * 13 + g.d.clock / 30);
  if (once(g, `${id}-${g.d.day}`) && g.d.hintsToday < 6) {
    const roll = mulberry(g.d.seed + seed * 31 + g.d.day)();
    if (roll < 0.35) {
      const tip = hint(g);
      if (tip)
        return say({ name, pitch }, [line, pick(HINT_INTROS, roll * 100), tip]);
    }
    const missing = PRACTICE.find(
      (p) => p.id === 'm24' && !g.d.practice.includes(p.id),
    );
    if (roll > 0.92 && missing) {
      g.d.practice.push(missing.id);
      sfx.page();
      return say({ name, pitch }, [
        line,
        `Her, ta min kopi av «${missing.name}». Jeg trenger den ikke. Tror jeg.`,
      ]);
    }
  }
  return say({ name, pitch }, [line]);
};

const STUDENTS = [
  'Ola',
  'Ingrid',
  'Lars',
  'Marte',
  'Even',
  'Solveig',
  'Henrik',
  'Tuva',
  'Eirik',
  'Nora',
  'Vegard',
  'Thea',
  'Magnus',
  'Hedda',
  'Petter',
  'Live',
  'Jonas',
  'Emma',
  'Sigurd',
  'Vilde',
];
const COLORS = [
  '#1e6fd9',
  '#3c9a3c',
  '#8e44ad',
  '#e67e22',
  '#16a085',
  '#ec407a',
  '#607d8b',
];
const HATS: Hat[] = ['beanie', 'none', 'santa', 'earmuffs', 'none', 'antlers'];

let seatedKey = '';
let seatedList: Npc[] = [];

/** The students at their desks, so you can talk to them too */
export const seatedStudents = (g: Game): Npc[] => {
  const place = g.d.place;
  const examStarted = !!g.exam;
  const key = `${place}:${g.d.day}:${g.d.seats.join('')}:${examStarted}`;
  if (key === seatedKey) return [...seatedList, ...crowdOf(g)];
  seatedKey = key;
  const seats =
    place === 'a3'
      ? SCENES.a3.objects.filter(
          (o) =>
            o.kind === 'seat' &&
            g.d.seats[Number(o.id.slice(4)) - 1] === 'taken',
        )
      : place === 'sluppen' && !examStarted
        ? SCENES.sluppen.objects.filter(
            (o) =>
              o.kind === 'examSeat' &&
              ![16, 17, 18].includes(Number(o.id.slice(4))),
          )
        : [];
  seatedList = seats.map((o, i) => {
    const n = Number(o.id.slice(4));
    const name = STUDENTS[(n * 7 + g.d.day * 3) % STUDENTS.length];
    const id = `${place}-${o.id}`;
    const pitch = 200 + ((n * 53) % 420);
    return {
      id,
      name,
      place,
      x: o.x,
      y: o.y,
      color: COLORS[(i + n) % COLORS.length],
      hat: HATS[(n * 5) % HATS.length],
      pitch,
      seated: true,
      talk: (game: Game) => stranger(game, id, name, pitch, place),
    };
  });
  return [...seatedList, ...crowdOf(g)];
};

const OPENS = 8 * 60 + 30;
const DOOR = { x: 18, y: 4.6 };

const queueLength = (clock: number) =>
  Math.max(0, Math.min(28, Math.floor((clock - 480) / 1.1)));

const FLOW = 2;

const slot = (s: number): Vec => {
  const at = (k: number) => {
    const row = Math.floor(k / 10);
    const col = k % 10;
    return {
      x: DOOR.x - (row % 2 ? 9 - col : col) * 0.85,
      y: DOOR.y + row * 0.95,
    };
  };
  const a = at(Math.floor(s));
  const b = at(Math.floor(s) + 1);
  const f = s - Math.floor(s);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
};

export const sluppenQueue = (g: Game) => {
  const t = g.d.clock;
  const arrived = g.d.sluppenAt ?? t;
  if (arrived < OPENS) {
    const ahead = queueLength(arrived);
    const total = queueLength(Math.min(t, OPENS));
    const flow = t > OPENS ? (t - OPENS) * FLOW : 0;
    return {
      line: true,
      ahead,
      total,
      flow,
      aheadLeft: Math.max(0, Math.ceil(ahead - flow)),
      count: 0,
    };
  }
  const count = t < 532 ? 26 : Math.round(26 * Math.max(0, 1 - (t - 532) / 28));
  return { line: false, ahead: 0, total: 0, flow: 0, aheadLeft: 0, count };
};

let crowdKey = '';
let crowdList: Npc[] = [];

const person = (i: number, p: Vec): Npc => {
  const id = `crowd-${i}`;
  const name = STUDENTS[(i * 5 + 3) % STUDENTS.length];
  const pitch = 220 + ((i * 61) % 400);
  return {
    id,
    name,
    place: 'sluppenUte',
    x: p.x,
    y: p.y,
    color: COLORS[(i * 3) % COLORS.length],
    hat: HATS[(i * 7) % HATS.length],
    pitch,
    crowd: true,
    talk: (game: Game) => stranger(game, id, name, pitch, 'sluppen'),
  };
};

export const passenger = (id: number, x: number, y: number): Npc => ({
  ...person(100 + id, { x, y }),
  id: `arr-${id}`,
});

export const joinPoint = (g: Game): Vec => {
  const q = sluppenQueue(g);
  if (q.line) return slot(q.total + 1);
  if (q.count > 3) {
    const a = Math.random() * Math.PI;
    const r = 2.6 + Math.random() * 1.4;
    return {
      x: DOOR.x + Math.cos(a) * r * 1.5,
      y: Math.min(7.4, DOOR.y - 0.2 + Math.sin(a) * r * 0.8),
    };
  }
  return { x: DOOR.x, y: DOOR.y - 0.4 };
};

const crowdOf = (g: Game): Npc[] => {
  if (g.d.place !== 'sluppenUte' || g.d.day !== EXAM_DAY) return [];
  const q = sluppenQueue(g);
  const key = `${g.d.seed}:${q.line}:${q.total}:${q.flow.toFixed(2)}:${q.ahead}:${q.count}`;
  if (key === crowdKey) return crowdList;
  crowdKey = key;
  if (q.line) {
    const behindFlow = Math.max(0, q.flow - q.ahead - 4);
    crowdList = [];
    for (let k = 0; k <= q.total; k++) {
      if (k === q.ahead) continue;
      const s = k < q.ahead ? k - q.flow : k - behindFlow;
      if (s >= 0) crowdList.push(person(k, slot(s)));
    }
    return crowdList;
  }
  const rand = mulberry(g.d.seed + 77);
  const blob = Array.from({ length: 26 }, () => {
    const a = rand() * Math.PI;
    const r = 0.9 + Math.sqrt(rand()) * 3.4;
    return {
      r,
      x: DOOR.x + Math.cos(a) * r * 1.5,
      y: Math.min(7.4, DOOR.y - 0.2 + Math.sin(a) * r * 0.8),
    };
  }).sort((a, b) => b.r - a.r);
  crowdList = blob.slice(0, q.count).map((p, i) => person(i, p));
  return crowdList;
};

const walker = (
  id: string,
  name: string,
  place: PlaceId,
  route: Vec[],
  color: string,
  hat: Hat,
  pitch: number,
  where: string = place,
): Npc => ({
  id,
  name,
  place,
  x: route[0].x,
  y: route[0].y,
  route,
  color,
  hat,
  pitch,
  talk: (g) => stranger(g, id, name, pitch, where),
});

const professor = (
  id: string,
  name: string,
  place: PlaceId,
  route: Vec[],
  topics: Topic[],
  quirk: string,
): Npc => ({
  id,
  name,
  place,
  x: route[0].x,
  y: route[0].y,
  route,
  speed: 1.1,
  color: '#8d6e63',
  hat: 'none',
  pitch: 170,
  talk(g) {
    if (!once(g, `${id}-${g.d.day}`)) return say(this, [quirk]);
    const tip = hint(g, topics);
    return say(this, [
      quirk,
      `Du ser ut som en som har eksamen i ${topics.map((t) => TOPIC_NAMES[t].toLowerCase()).join(' og ')}. Husk dette:`,
      tip ?? 'Nei, du kan visst alt allerede. Imponerende.',
    ]);
  },
});

export const NPCS: Npc[] = [
  {
    id: 'mari',
    name: 'Romkameraten Mari',
    place: 'hybel',
    x: 6,
    y: 7.5,
    color: '#8e44ad',
    hat: 'beanie',
    pitch: 520,
    talk(g) {
      const todo = [
        !g.d.wallet &&
          'Har du lommeboka? Uten pass eller førerkort slipper du ikke inn på eksamen!',
        !g.d.studentweb &&
          'Har du meldt deg til eksamen i StudentWeb? Fristen er tirsdag 23:59!',
        !g.d.seb &&
          'Har du installert Safe Exam Browser? Gjør det på skolen, wifien her er håpløs.',
        g.d.battery < 70 &&
          !g.d.charger &&
          'Laptopen din har nesten tomt batteri. Ta med laderen!',
        g.d.alarm === null &&
          'Og still vekkerklokka! Eksamen er onsdag 09:00 på Sluppen.',
      ].filter((x): x is string => !!x);
      if (g.d.day === 2)
        return say(this, [
          'Lykke til i dag! Bussen til Sluppen går fra holdeplassen ute.',
          ...(todo.length
            ? todo.slice(0, 2)
            : ['Du har alt du trenger. Tror jeg. Kanskje.']),
        ]);
      if (todo.length) return say(this, todo.slice(0, 2));
      return say(
        this,
        [
          'Du har kontroll på alt. Det er nesten skummelt. Vil du ha en energidrikk?',
        ],
        [
          {
            label: 'Ja takk!',
            run: () => {
              g.closeDialog();
              if (!once(g, 'mari-drink'))
                return g.say('«Den var siste, sorry!»');
              g.d.drinks += 1;
              g.d.energy = Math.min(100, g.d.energy + 30);
              sfx.can();
              g.say(
                'Du drakk Maris energidrikk. +30 energi. Søvnen i natt blir spennende.',
              );
            },
          },
          { label: 'Nei, jeg vil sove i natt', run: () => g.closeDialog() },
        ],
      );
    },
  },
  walker(
    'ute1',
    'Student på vei',
    'ute',
    [
      { x: 8, y: 6.5 },
      { x: 31, y: 6.5 },
    ],
    '#1e6fd9',
    'beanie',
    300,
  ),
  walker(
    'ute2',
    'Joggeren',
    'ute',
    [
      { x: 32, y: 9.5 },
      { x: 4, y: 9.5 },
      { x: 4, y: 11 },
      { x: 32, y: 11 },
    ],
    '#e67e22',
    'earmuffs',
    440,
  ),
  professor(
    'sorten',
    'Professor Sortén',
    'ute',
    [
      { x: 24, y: 7.5 },
      { x: 12, y: 7.5 },
    ],
    ['algo', 'ds', 'kompl'],
    'Hm? Unnskyld, jeg tenkte på heapsort. Den er så vakker når den ikke er stabil.',
  ),
  walker(
    'gang1',
    'Stressa student',
    'realfag',
    [
      { x: 3, y: 2 },
      { x: 26, y: 2 },
      { x: 26, y: 6 },
      { x: 3, y: 6 },
    ],
    '#ec407a',
    'santa',
    560,
  ),
  walker(
    'gang2',
    'Student med kaffe',
    'realfag',
    [
      { x: 8, y: 5 },
      { x: 22, y: 5 },
    ],
    '#16a085',
    'none',
    260,
  ),
  professor(
    'bitnes',
    'Dosent Bitnes',
    'realfag',
    [
      { x: 25, y: 7 },
      { x: 6, y: 7 },
    ],
    ['nett', 'os', 'logikk'],
    'Visste du at jeg en gang pinget meg selv i en hel helg? Det var en fin helg.',
  ),
  {
    id: 'erlend',
    name: 'Stressa Erlend',
    place: 'realfag',
    x: 18.5,
    y: 4.5,
    color: '#e67e22',
    hat: 'none',
    pitch: 420,
    talk(g) {
      return say(this, [
        `Jeg har hørt fra en på fjerde at det blir mye ${TOPIC_NAMES[g.d.rumor].toLowerCase()} på eksamen!`,
        'Eller var det i fjor? Jeg har drukket fire energidrikker. Hjertet mitt slår i takt med klokka.',
      ]);
    },
  },
  {
    id: 'lars',
    name: 'Lars med 2 %',
    place: 'a3',
    x: 16.5,
    y: 11.5,
    days: [0, 1],
    color: '#8e44ad',
    hat: 'earmuffs',
    pitch: 270,
    talk(g) {
      if (has(g, 'q-lader') && !has(g, 'q-lader-done') && g.d.day > lentDay(g))
        return giveBack(g, this);
      if (has(g, 'q-lader'))
        return say(this, [
          'Takk igjen for laderen! Du får den tilbake i morgen. Jeg lover. Nesten.',
        ]);
      if (!g.d.charger)
        return say(this, [
          'Har du lader? Nei? Laptopen min er på 2 %. Jeg skriver sammendraget på papir nå. Som en hule-mann.',
        ]);
      return say(
        this,
        [
          'Unnskyld, har du lader? Laptopen min er på 2 %, og hele sammendraget mitt ligger der.',
        ],
        [
          {
            label: 'Låne bort laderen',
            run: () => {
              g.d.charger = false;
              g.d.talked.push('q-lader', `q-lader-dag${g.d.day}`);
              sfx.pickup();
              const tip = hint(g);
              g.talkTo(
                say(this, [
                  'Du redder livet mitt! Jeg gir den tilbake i morgen, jeg sitter alltid her.',
                  ...(tip ? ['Her, noe jeg vet, som takk:', tip] : []),
                ]),
              );
            },
          },
          {
            label: 'Beklager, jeg trenger den selv',
            run: () => g.closeDialog(),
          },
        ],
      );
    },
  },
  {
    id: 'lars-sluppen',
    name: 'Lars med 2 %',
    place: 'lobby',
    x: 4.5,
    y: 5.5,
    days: [2],
    color: '#8e44ad',
    hat: 'earmuffs',
    pitch: 270,
    talk(g) {
      if (has(g, 'q-lader') && !has(g, 'q-lader-done'))
        return giveBack(g, this);
      return say(this, [
        'Lykke til! Jeg har lader i dag. Min egen, til og med.',
      ]);
    },
  },
  {
    id: 'tor',
    name: 'Trøtte Tor',
    place: 'kantina',
    x: 14.5,
    y: 7.5,
    days: [0, 1],
    color: '#795548',
    hat: 'none',
    pitch: 190,
    talk(g) {
      if (has(g, 'q-kaffe-done'))
        return say(this, ['Jeg er våken nå. Altfor våken. Jeg kan se lyder.']);
      if (has(g, 'q-kaffe-kopp')) {
        g.d.talked.push('q-kaffe-done');
        const tips = [hint(g), hint(g)].filter(Boolean) as string[];
        return say(this, [
          'Kaffe! Gratis kaffe fra Abakus-kontoret! Du er en helt.',
          ...(tips.length
            ? ['Nå klarer jeg å tenke igjen. Hør her:', ...tips]
            : []),
        ]);
      }
      if (has(g, 'q-kaffe'))
        return say(this, [
          'Kaffen ... fra Abakus-kontoret ... den er gratis der ...',
        ]);
      g.d.talked.push('q-kaffe');
      return say(this, [
        'Kaffen her koster 39 kroner. Jeg har 12.',
        'Kan du hente en kopp til meg fra kaffemaskinen i Abakus-kontoret? Jeg betaler med kunnskap.',
      ]);
    },
  },
  {
    id: 'stine',
    name: 'Stine',
    place: 'realfag',
    x: 8.5,
    y: 5.5,
    days: [0, 1],
    color: '#ec407a',
    hat: 'santa',
    pitch: 560,
    talk(g) {
      if (has(g, 'q-print-done'))
        return say(this, [
          'Notatene er perfekte. Bortsett fra at side 3 er opp ned. Det er greit.',
        ]);
      if (has(g, 'q-print-ark')) {
        g.d.talked.push('q-print-done');
        const tips = [hint(g, ['db', 'sikk']), hint(g, ['db', 'sikk'])].filter(
          Boolean,
        ) as string[];
        return say(this, [
          'Du fikk skriveren til å virke?! Ingen har klart det siden 2019.',
          ...(tips.length
            ? ['Les dette, det er det viktigste fra notatene mine:', ...tips]
            : []),
        ]);
      }
      if (has(g, 'q-print'))
        return say(this, ['Skriveren står på A3. Lykke til. Den biter.']);
      g.d.talked.push('q-print');
      return say(this, [
        'Skriveren på A3 hater meg. Den sier «papirstopp» når det ikke er papirstopp.',
        'Kan du printe notatene mine? Jeg har sendt dem til køen. Du får lese dem.',
      ]);
    },
  },
  {
    id: 'mia',
    name: 'Mia med skjema',
    place: 'kantina',
    x: 16,
    y: 5.5,
    days: [0, 1],
    color: '#26a69a',
    hat: 'none',
    pitch: 470,
    talk(g) {
      if (has(g, 'q-skjema'))
        return say(this, [
          'Takk for at du svarte! Masteroppgaven min er reddet. Og du fikk sjokolade.',
        ]);
      return say(
        this,
        [
          'Hei! Har du to minutter til en spørreundersøkelse om studentvaner? Det er til masteroppgaven min.',
        ],
        [
          {
            label: 'Ok, to minutter',
            run: () => {
              g.d.talked.push('q-skjema');
              g.pass(25);
              g.d.energy = Math.min(100, g.d.energy + 10);
              sfx.eat();
              g.talkTo(
                say(this, [
                  'Spørsmål 1 av 48: Hvor mange timer sover du i snitt, og hvorfor er det for lite?',
                  'Det tok 25 minutter. Men du fikk en Kvikk Lunsj for innsatsen.',
                ]),
              );
            },
          },
          { label: 'Nei, jeg har eksamen', run: () => g.closeDialog() },
        ],
      );
    },
  },
  {
    id: 'turist',
    name: 'Turist',
    place: 'ute',
    x: 25,
    y: 10.5,
    days: [0, 1],
    color: '#ffb300',
    hat: 'crown',
    pitch: 350,
    talk(g) {
      if (has(g, 'q-bilde'))
        return say(this, [
          'Thank you! Is this the famous Nidarosdomen? No? Ok.',
        ]);
      return say(
        this,
        [
          'Excuse me! Can you take a picture of me in front of this beautiful ... building?',
        ],
        [
          {
            label: 'Ta bildet',
            run: () => {
              g.d.talked.push('q-bilde');
              g.pass(10);
              sfx.click();
              g.talkTo(
                say(this, [
                  'One more! And one with flash! And one where I am jumping!',
                  'Ti minutter og 46 bilder senere er turisten fornøyd. Du føler deg som en god person.',
                ]),
              );
            },
          },
          { label: 'Sorry, no time', run: () => g.closeDialog() },
        ],
      );
    },
  },
  {
    id: 'gaute',
    name: 'Gründer-Gaute',
    place: 'realfag',
    x: 24.5,
    y: 5.5,
    days: [0, 1],
    color: '#455a64',
    hat: 'beanie',
    pitch: 300,
    talk(g) {
      const sold = (key: string, price: number, lines: string[]) => {
        if (g.d.money < price) {
          sfx.wrong();
          return g.talkTo(
            say(this, [
              'Kortet ditt ble avvist. Kom tilbake når studielånet har kommet.',
            ]),
          );
        }
        g.d.money -= price;
        g.d.talked.push(key);
        sfx.till();
        g.talkTo(say(this, lines));
      };
      const has = (key: string) => g.d.talked.includes(key);
      return say(
        this,
        [
          'Psst! Du ser ut som en som vil bestå uten å lese. Jeg har en oppstartsbedrift.',
          `Alt er håndlaget i Gründerhuset. Du har ${g.d.money} kr.`,
        ],
        [
          ...(!g.d.aiCalc
            ? [
                {
                  label: 'KI-kalkulator (299 kr)',
                  run: () => {
                    sold('kjøpt-ki', 299, [
                      'Casio med innebygd KI! Den svarer på alt, og den er alltid helt sikker.',
                      'Om den har rett er en annen sak. Den piper litt høyt, så ikke bruk den når vakta ser.',
                    ]);
                    if (has('kjøpt-ki')) g.d.aiCalc = true;
                  },
                },
              ]
            : []),
          ...(!has('kjøpt-lf')
            ? [
                {
                  label: 'Løsningsforslag til årets eksamen (149 kr)',
                  run: () =>
                    sold('kjøpt-lf', 149, [
                      'Her! Helt ekte. Ikke spør hvor jeg fikk det fra.',
                      'Du åpnet PDF-en. Det er eksamen i kjemi fra 2009. Gaute er allerede borte.',
                    ]),
                },
              ]
            : []),
          ...(!has('kjøpt-briller')
            ? [
                {
                  label: 'Fokusbriller (99 kr)',
                  run: () => {
                    sold('kjøpt-briller', 99, [
                      'Blålysfilter, gullkant og ingen styrke. Du ser ikke bedre, men du ser smartere ut.',
                    ]);
                    if (has('kjøpt-briller'))
                      g.d.mot = Math.min(3, g.d.mot + 1);
                  },
                },
              ]
            : []),
          { label: 'Nei takk', run: () => g.closeDialog() },
        ],
      );
    },
  },
  {
    id: 'sindre',
    name: 'Studass-Sindre',
    place: 'a3',
    x: 20,
    y: 2.6,
    color: '#16a085',
    hat: 'none',
    pitch: 330,
    talk(g) {
      if (!once(g, `sindre-${g.d.day}`))
        return say(this, [
          'Jeg har sal i morgen også. Les, les, les! Og drikk vann.',
        ]);
      const topic = g.weakest;
      const tip = hint(g, [topic]);
      return say(this, [
        `Du er svak i ${TOPIC_NAMES[topic].toLowerCase()}, ser jeg. Her er noe som ofte kommer på eksamen:`,
        tip ?? 'Nei, du kan visst alt. Gå og sov.',
      ]);
    },
  },
  {
    id: 'jonas',
    name: 'Jonas',
    place: 'a3',
    x: 6.5,
    y: 5.5,
    route: [
      { x: 6.5, y: 5.5 },
      { x: 19.5, y: 5.5 },
      { x: 19.5, y: 8.5 },
      { x: 6.5, y: 8.5 },
    ],
    speed: 1.2,
    color: '#1e6fd9',
    hat: 'santa',
    pitch: 260,
    talk() {
      return say(this, [
        'I fjor tok de en som hadde mobilen i lomma. Den ringte midt i eksamen. Ringetonen var Crazy Frog.',
        'Mobilhylla står i registreringen på Sluppen. Ikke glem den!',
      ]);
    },
  },
  {
    id: 'ida',
    name: 'Ida',
    place: 'a3',
    x: 13,
    y: 8.5,
    color: '#ec407a',
    hat: 'earmuffs',
    pitch: 600,
    talk(g) {
      if (g.d.practice.includes('k24'))
        return say(this, ['Har du løst kont-en? Oppgave tre er lumsk.']);
      g.d.practice.push('k24');
      sfx.page();
      return say(this, [
        'Du kan få min kopi av «Kont 2024». Jeg har løst den tre ganger.',
        'Spørsmålene går ofte igjen, så den er gull verdt!',
      ]);
    },
  },
  {
    id: 'sovende',
    name: 'Sovende student',
    place: 'a3',
    x: 16.5,
    y: 11.4,
    color: '#607d8b',
    hat: 'beanie',
    pitch: 180,
    talk() {
      return say(this, [
        'Zzz ... jeg leser bare med øynene igjen ... zzz ...',
        'Sov om natta, ellers ender du som meg.',
      ]);
    },
  },
  {
    id: 'dama',
    name: 'Kantinedama',
    place: 'kantina',
    x: 4.5,
    y: 1.4,
    color: '#f2c94c',
    hat: 'none',
    pitch: 380,
    talk(g) {
      return say(
        this,
        [`Hva skal det være, vennen? Du har ${g.d.money} kr.`],
        [
          {
            label: 'Dagens (129 kr)',
            run: () => (g.closeDialog(), g.buy('dagens')),
          },
          {
            label: 'Baguett (69 kr)',
            run: () => (g.closeDialog(), g.buy('baguett')),
          },
          { label: 'Ingenting', run: () => g.closeDialog() },
        ],
      );
    },
  },
  {
    id: 'henrik',
    name: 'Henrik',
    place: 'kantina',
    x: 6,
    y: 6.5,
    color: '#3c9a3c',
    hat: 'antlers',
    pitch: 240,
    talk() {
      return say(this, [
        '129 kroner for fiskegrateng?! Jeg lever på nudler resten av måneden.',
        'Men det er umulig å lese på tom mage. Det vet alle.',
      ]);
    },
  },
  {
    id: 'lise',
    name: 'Lise',
    place: 'kantina',
    x: 13.5,
    y: 6.5,
    color: '#00bcd4',
    hat: 'santa',
    pitch: 560,
    talk() {
      return say(this, [
        'Husk å starte Safe Exam Browser på eksamen. Inspera i vanlig nettleser regnes som fusk!',
        'Og ikke bytt fane mens du skriver. Vaktene ser alt. Også det du ikke gjør.',
      ]);
    },
  },
  walker(
    'brett',
    'Student med brett',
    'kantina',
    [
      { x: 16, y: 3.5 },
      { x: 16, y: 9 },
      { x: 10, y: 9.5 },
      { x: 10, y: 6.5 },
    ],
    '#ab47bc',
    'beanie',
    470,
  ),
  professor(
    'tabellsen',
    'Professor Tabellsen',
    'kantina',
    [
      { x: 2, y: 9.5 },
      { x: 14, y: 9.5 },
    ],
    ['db', 'sikk'],
    'Denne kaffen har null normalform. Den har avhengigheter overalt.',
  ),
  {
    id: 'kari',
    name: 'Abakus-Kari',
    place: 'abakus',
    x: 6,
    y: 6.5,
    color: '#d1201b',
    hat: 'crown',
    pitch: 480,
    talk(g) {
      if (g.d.day === 1)
        return say(this, [
          'Abakus tar over Diskoteket på Samfundet i kveld! Bussen mot sentrum går fra 19:00.',
          'Litt dans før eksamen gir mot. Men ikke bli for lenge, du har eksamen i morgen.',
        ]);
      return say(this, [
        'Velkommen til Abakus-kontoret! Kaffen er gratis, sofaen er myk og bordtennisbordet er skjevt.',
        'Ikke bli her hele dagen. Jeg har sett folk gjøre det. De tar kont nå.',
      ]);
    },
  },
  {
    id: 'martin',
    name: 'Martin',
    place: 'abakus',
    x: 13.5,
    y: 7.5,
    color: '#212121',
    hat: 'beanie',
    pitch: 230,
    talk(g) {
      if (!once(g, `martin-${g.d.day}`))
        return say(this, [
          'Jeg har prøvd å få skriveren på A3 til å virke. Den har vunnet tre ganger i dag.',
        ]);
      const tip = hint(g, ['python', 'git']);
      return say(this, [
        'Du, jeg var studass i ITGK i tre år. Her er noe alle glemmer:',
        tip ?? 'Faktisk, du kan alt. Gå hjem og sov.',
      ]);
    },
  },
  {
    id: 'sander',
    name: 'Sander',
    place: 'a3',
    x: 5,
    y: 11.5,
    color: '#5e35b1',
    hat: 'earmuffs',
    pitch: 260,
    talk(g) {
      const lines = [
        [
          'Ikke nå! Vi er midt i Ond Abakuas isslott, og healeren vår står i sirkelen igjen.',
          'Ond Abakua samler is! STÅ I HVER DERES SIRKEL!',
        ],
        [
          'Jeg har 14 timer i JuleRPG denne uka og null i pensum.',
          'Men jeg har Mecha-Abakuas Jernhorn. Prioriteringer.',
        ],
        [
          'Visste du at noen sier at restene av Mecha-Abakua ligger dypt inne i skogen bak Moholt?',
          'Gå vestover forbi hybelen, inn mellom trærne. Jeg har aldri turt selv.',
        ],
      ];
      const n = g.d.talked.filter((k) => k === 'sander').length;
      g.d.talked.push('sander');
      return say(this, lines[n % lines.length]);
    },
  },
  {
    id: 'ronja',
    name: 'Ronja',
    place: 'abakus',
    x: 10,
    y: 2.6,
    color: '#f2c94c',
    hat: 'earmuffs',
    pitch: 580,
    talk(g) {
      if (g.d.practice.includes('h22'))
        return say(this, [
          'Lykke til! Jeg krysser fingrene for deg. Og for meg.',
        ]);
      g.d.practice.push('h22');
      sfx.page();
      return say(this, [
        'Storesøstera mi tok faget i fjor. Her er «Eksamen høst 2022» med løsningsforslag.',
        'Hun skrev «lykke til» i margen. Og «du trenger det» under.',
      ]);
    },
  },
  {
    id: 'bjorn',
    name: 'Bjørn',
    place: 'abakus',
    x: 4,
    y: 4.5,
    color: '#1565c0',
    hat: 'none',
    pitch: 210,
    talk(g) {
      if (!once(g, `pizza-${g.d.day}`))
        return say(this, ['Pizzaen er borte. Det tok fire minutter.']);
      g.d.ate = true;
      g.d.energy = Math.min(100, g.d.energy + 25);
      g.pass(15);
      sfx.eat();
      return say(this, [
        'Det ble pizza til overs fra i går! Ta en bit. Eller fire.',
        'Du spiste pizza. +25 energi, og gratis!',
      ]);
    },
  },
  {
    id: 'amalie',
    name: 'Amalie',
    place: 'abakus',
    x: 8,
    y: 8.5,
    color: '#ec407a',
    hat: 'santa',
    pitch: 520,
    talk(g) {
      if (!g.d.practice.includes('m24')) {
        g.d.practice.push('m24');
        sfx.page();
        return say(this, [
          'Jeg planlegger julebordet, men har ikke glemt eksamen! Her, ta «Midtsemester 2024» fra kollokviegruppa vår.',
        ]);
      }
      return say(this, [
        'Julebordet blir episk. Hvis du består. Vi sjekker ikke. Men det blir episk.',
      ]);
    },
  },
  {
    id: 'kari-byen',
    name: 'Abakus-Kari',
    place: 'byen',
    x: 6,
    y: 7.6,
    color: '#d1201b',
    hat: 'crown',
    pitch: 480,
    days: [1],
    talk() {
      return say(this, [
        'Du kom! Ut på dansegulvet!',
        'Bare ikke bli for lenge. I morgen klokka 09:00 er det alvor.',
      ]);
    },
  },
  {
    id: 'fadder',
    name: 'Fadderen Thomas',
    place: 'byen',
    x: 14,
    y: 2.6,
    color: '#795548',
    hat: 'antlers',
    pitch: 220,
    days: [1],
    talk(g) {
      return say(
        this,
        ['En shot før eksamen? Det gir mot! Den koster 30 kr.'],
        [
          {
            label: 'Ja, skål!',
            run: () => {
              g.closeDialog();
              if (g.d.money < 30) return g.say('Du har ikke råd.');
              g.d.money -= 30;
              g.d.mot = Math.min(3, g.d.mot + 1);
              g.d.bakfull = true;
              g.d.drunk += 1;
              sfx.can();
              g.say('Skål! +mot, men i morgen blir tung.');
            },
          },
          { label: 'Nei takk, eksamen i morgen', run: () => g.closeDialog() },
        ],
      );
    },
  },
  walker(
    'dans1',
    'Dansende student',
    'byen',
    [
      { x: 5, y: 4 },
      { x: 8, y: 5 },
      { x: 5, y: 6 },
    ],
    '#3c9a3c',
    'santa',
    500,
  ),
  walker(
    'dans2',
    'Dansende student',
    'byen',
    [
      { x: 12, y: 6 },
      { x: 10, y: 4 },
      { x: 13, y: 4 },
    ],
    '#ab47bc',
    'crown',
    420,
  ),
  walker(
    'nervos',
    'Nervøs student',
    'sluppenUte',
    [
      { x: 4, y: 5 },
      { x: 8, y: 6.5 },
      { x: 5, y: 7.5 },
    ],
    '#607d8b',
    'beanie',
    600,
    'sluppen',
  ),
  {
    id: 'gunn',
    name: 'Eksamensvakt Gunn',
    place: 'lobby',
    x: 3.5,
    y: 1.5,
    color: '#455a64',
    hat: 'none',
    pitch: 300,
    days: [2],
    talk(g) {
      if (g.d.registered)
        return say(this, [
          'Du har plass 17 i salen. Lykke til!',
          g.d.phone === 'pocket'
            ? 'Og mobilen skal i mobilhylla før du går inn. Den står rett der borte.'
            : 'Fint at mobilen er i hylla.',
        ]);
      return say(
        this,
        ['Velkommen til eksamen i TDT4001. Legitimasjon, takk!'],
        [
          {
            label: 'Vis legitimasjon',
            run: () => {
              g.register();
              if (g.mode === 'result') return;
              g.talkTo(
                say(this, [
                  'Takk! Du står på lista. Du har plass 17.',
                  'Mobilen legger du i mobilhylla før du går inn i salen.',
                ]),
              );
            },
          },
        ],
      );
    },
  },
  {
    id: 'frida',
    name: 'Flinke Frida',
    place: 'sluppen',
    x: 12.5,
    y: 6.5,
    color: '#ab47bc',
    hat: 'none',
    pitch: 640,
    seated: true,
    days: [2],
    talk() {
      return say(this, [
        'Jeg har lest i tre uker. Og jeg har laget flashcards til flashcardsene mine.',
      ]);
    },
  },
  {
    id: 'kare',
    name: 'Kåre',
    place: 'sluppen',
    x: 16.5,
    y: 6.5,
    color: '#795548',
    hat: 'beanie',
    pitch: 200,
    seated: true,
    days: [2],
    talk() {
      return say(this, [
        'Jeg har ikke åpnet boka. Hvor vanskelig kan det være?',
      ]);
    },
  },
];
