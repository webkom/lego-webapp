import { Button } from '@webkom/lego-bricks';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import { HEART, HEART_LOST } from '../SnowballStand/sprites';
import { runLoop } from '../engine/loop';
import { rand } from '../engine/math';
import { Relay } from '../engine/relay';
import { paint } from '../engine/sprites';
import Editor from './Editor';
import styles from './Pepperkakebyen.module.css';
import Poster from './Poster';
import { GOLD, createBackdrop } from './art';
import { Crowd } from './crowd';
import { ICING, classic, decode, encode } from './figure';
import {
  HEARTS,
  ROUNDS,
  TOWN_SPEED,
  fillRound,
  pickTargets,
  stranger,
} from './hunt';
import type { Walker } from './crowd';
import type { Design } from './figure';
import type { Suspect } from './hunt';
import type { PointerEvent } from 'react';

const WIDTH = 192;
const HEIGHT = 160;
const HUD = 12;
const AREA = { left: 9, right: WIDTH - 9, top: 74, bottom: HEIGHT - 4 };

const ROOM = 'pepperkakebyen';
const FIGURE_PREFIX = 'pepperkakepixel-';
const SHARDS = 32;
const FIGURE_KEY = 'pepperkakebyen-pixel';
const DONE_KEY = 'pepperkakebyen-klart';

/** The town always has at least this many walking about, and at most the other */
const TOWN_MIN = 16;
const TOWN_MAX = 40;
const END_DELAY = 1.1;
const SHAKE = 0.25;
const FLAKES = 30;
const TAP_SLOP = 5;
const BAR = { x: 132, y: 3, width: 56, height: 6 };
const FRAME = '#2b3a4a';
const BAR_EDGE = '#1a2028';
const BAR_EMPTY = '#4a5868';
const BAR_FULL = '#7fc4e8';
const BAR_LOW = '#e0352b';
const SPARK_COLORS = [GOLD, ICING[0], ICING[1], '#ffe48a'];

type Phase =
  | 'intro'
  | 'hunt'
  | 'caught'
  | 'time'
  | 'hearts'
  | 'done'
  | 'town'
  | 'editor';

type Result = 'caught' | 'time' | 'hearts';

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
};

type Shown = { design: Design; name: string; own: boolean; made: boolean };

const HUNTING: Phase[] = ['hunt', 'caught', 'time', 'hearts'];

const HINTS = [
  'Finn den etterlyste i folkemengden! Noen av dem er nesten like, så se nøye etter.',
  'Nå skiller dobbeltgjengerne seg bare på én ting. Finn den etterlyste!',
  'Finn begge! Nå er dobbeltgjengerne enda likere.',
];

const NOTICES: Partial<Record<Phase, string>> = {
  intro: 'Pepperkakebyen',
  caught: 'Tatt!',
  time: 'Tiden gikk ut!',
  hearts: 'Ingen liv igjen!',
  done: 'Alle er fanget!',
};

const readLocal = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeLocal = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode, so it is only kept until the page closes
  }
};

const shownOf = (w: Walker): Shown => ({
  design: w.design,
  name: w.name,
  own: w.role === 'me',
  made: w.uid !== undefined,
});

type Props = {
  onComplete?: () => void;
};

const Pepperkakebyen = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = currentUser ? Number(currentUser.id) : 0;
  const myName = currentUser?.fullName || 'Deg';
  const shared = Boolean(token && uid);
  const slot = Number(usePageContext().routeParams.gameId);
  const loggedIn = Boolean(currentUser);
  const recorded = Boolean(currentUser?.christmasSlots?.includes(slot));

  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState(0);
  const [targets, setTargets] = useState<Suspect[]>([]);
  const [caught, setCaught] = useState<boolean[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [mine, setMine] = useState<Design | null>(null);
  const [people, setPeople] = useState<Map<number, Suspect>>(new Map());

  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crowd = useMemo(() => new Crowd(AREA), []);
  const game = useRef({
    round: 0,
    time: 0,
    hearts: HEARTS,
    shake: 0,
    ending: null as { result: Result; at: number } | null,
  });
  const sparks = useRef<Spark[]>([]);
  const relayRef = useRef<Relay | null>(null);
  // The town's canvas is gone while you draw, and a new one comes back after
  const editing = phase === 'editor';
  const savedHere = useRef(false);
  /** Your drawing, until the relay is connected and it can be sent */
  const pending = useRef<string | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const roundRef = useRef(round);
  roundRef.current = round;
  const peopleRef = useRef(people);
  peopleRef.current = people;
  const mineRef = useRef(mine);
  mineRef.current = mine;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  /** Everyone who has drawn their own, except you */
  const others = useCallback(
    () => [...peopleRef.current.values()].filter((p) => p.uid !== uid),
    [uid],
  );

  /** Adds whoever is missing from the town, and keeps it from going empty */
  const syncTown = useCallback(() => {
    const present = new Map(
      crowd.walkers
        .filter((w) => w.uid !== undefined && w.role !== 'me')
        .map((w) => [w.uid, w]),
    );
    others()
      .slice(0, TOWN_MAX)
      .forEach((p) => {
        const walker = present.get(p.uid);
        if (walker) {
          walker.design = p.design;
          walker.name = p.name;
          return;
        }
        const stand = crowd.walkers.findIndex((w) => w.uid === undefined);
        if (crowd.walkers.length >= TOWN_MIN && stand >= 0) {
          crowd.walkers.splice(stand, 1);
        }
        crowd.add(p.design, p.name, 'extra', TOWN_SPEED, p.uid);
      });
    const me = crowd.walkers.find((w) => w.role === 'me');
    const design = mineRef.current;
    if (design && me) me.design = design;
    if (design && !me) crowd.add(design, myName, 'me', TOWN_SPEED, uid);
    while (crowd.walkers.length < TOWN_MIN) {
      const s = stranger();
      crowd.add(s.design, s.name, 'extra', TOWN_SPEED);
    }
  }, [crowd, myName, others, uid]);

  const goToTown = useCallback(() => {
    crowd.clear();
    syncTown();
    crowd.shuffle();
    sparks.current = [];
    setShown(null);
    setNote(null);
    setPhase('town');
  }, [crowd, syncTown]);

  const startRound = useCallback(
    (index: number, hearts: number) => {
      const config = ROUNDS[index];
      const pool = others();
      const chosen = pickTargets(config.targets, pool);
      fillRound(crowd, config, chosen, pool);
      sparks.current = [];
      game.current = {
        round: index,
        time: config.time,
        hearts,
        shake: 0,
        ending: null,
      };
      setRound(index);
      setTargets(chosen);
      setCaught(chosen.map(() => false));
      setNote(null);
      setShown(null);
      setPhase('hunt');
      root.current?.scrollIntoView({ block: 'nearest' });
    },
    [crowd, others],
  );

  const finish = useCallback((result: Result) => {
    if (result !== 'caught') {
      setPhase(result);
      return;
    }
    if (roundRef.current + 1 < ROUNDS.length) {
      setPhase('caught');
      return;
    }
    writeLocal(DONE_KEY, '1');
    onCompleteRef.current?.();
    setPhase('done');
  }, []);
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // What you drew last time
  useEffect(() => {
    const saved = decode(readLocal(FIGURE_KEY));
    if (saved) setMine(saved);
  }, []);

  // Straight to the town if you already caught them all. Logged in, that has
  // to be on your profile, so a hunt done logged out still has to be won again
  useEffect(() => {
    const done = loggedIn ? recorded : Boolean(readLocal(DONE_KEY));
    if (done && phaseRef.current === 'intro') setPhase('town');
  }, [loggedIn, recorded]);

  const publish = useCallback(() => {
    const relay = relayRef.current;
    const value = pending.current;
    if (!relay?.connected || !value || !uid) return;
    relay.push(`${FIGURE_PREFIX}${uid % SHARDS}`, value);
    relay.send(ROOM, { t: 'figur', d: value });
    pending.current = null;
  }, [uid]);

  useEffect(() => {
    if (phase === 'intro' || phase === 'town') syncTown();
  }, [phase, people, mine, syncTown]);

  useEffect(() => {
    if (!token || !uid) return;
    const relay = new Relay(token);
    relayRef.current = relay;
    relay.onStatus = (connected) => {
      if (!connected) return;
      relay.get();
      relay.join(ROOM);
      publish();
    };
    relay.onServer = ({ shared: entries }) => {
      const found = new Map<number, Suspect>();
      Object.entries(entries)
        .filter(([key]) => key.startsWith(FIGURE_PREFIX))
        .forEach(([, list]) =>
          list.forEach((entry) => {
            const design = decode(entry.value);
            if (design) {
              found.set(entry.from, {
                design,
                name: entry.name,
                uid: entry.from,
              });
            }
          }),
        );
      const own = found.get(uid);
      if (own && !savedHere.current) setMine(own.design);
      found.delete(uid);
      setPeople(found);
    };
    relay.onMessage = (message) => {
      if (message.room !== ROOM || message.from === uid) return;
      if (message.data.t !== 'figur') return;
      const design = decode(message.data.d);
      if (!design) return;
      setPeople((previous) =>
        new Map(previous).set(message.from, {
          design,
          name: message.name,
          uid: message.from,
        }),
      );
    };
    return () => {
      relay.close();
      relayRef.current = null;
    };
  }, [publish, token, uid]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const backdrop = createBackdrop(WIDTH, HEIGHT, HUD);
    const heart = paint('pepperkake-heart', HEART.rows, HEART.palette);
    const heartLost = paint(
      'pepperkake-heart-lost',
      HEART_LOST.rows,
      HEART_LOST.palette,
    );
    const flakes = Array.from({ length: reduced ? 0 : FLAKES }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      speed: rand(5, 12),
      sway: Math.random() * Math.PI * 2,
    }));

    return runLoop((dt, now) => {
      const g = game.current;
      const current = phaseRef.current;

      if (current === 'hunt') {
        if (!g.ending) {
          g.time = Math.max(0, g.time - dt);
          if (g.time === 0) g.ending = { result: 'time', at: now + 0.4 };
        } else if (now >= g.ending.at) {
          const { result } = g.ending;
          g.ending = null;
          finishRef.current(result);
        }
      }
      crowd.update(dt);
      g.shake = Math.max(0, g.shake - dt);
      sparks.current = sparks.current.filter((s) => {
        s.life -= dt;
        s.vy += 70 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        return s.life > 0;
      });
      flakes.forEach((f) => {
        f.y += f.speed * dt;
        f.x += Math.sin(now + f.sway) * dt * 4;
        if (f.y > HEIGHT) {
          f.y = HUD;
          f.x = Math.random() * WIDTH;
        }
      });

      const shaking = g.shake > 0 && !reduced;
      const dx = shaking ? Math.round(Math.random() * 2 - 1) : 0;
      ctx.setTransform(1, 0, 0, 1, dx, 0);
      ctx.drawImage(backdrop, 0, 0);
      crowd.draw(ctx, now);
      sparks.current.forEach((s) => {
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
      });
      ctx.fillStyle = '#ffffff';
      flakes.forEach((f) =>
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1),
      );
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      if (!HUNTING.includes(current)) return;
      ctx.fillStyle = FRAME;
      ctx.fillRect(0, 0, WIDTH, HUD);
      for (let i = 0; i < HEARTS; i++) {
        ctx.drawImage(i < g.hearts ? heart : heartLost, 4 + i * 9, 3);
      }
      const ratio = g.time / ROUNDS[g.round].time;
      ctx.fillStyle = BAR_EDGE;
      ctx.fillRect(BAR.x, BAR.y, BAR.width, BAR.height);
      ctx.fillStyle = BAR_EMPTY;
      ctx.fillRect(BAR.x + 1, BAR.y + 1, BAR.width - 2, BAR.height - 2);
      ctx.fillStyle = ratio > 0.25 ? BAR_FULL : BAR_LOW;
      ctx.fillRect(
        BAR.x + 1,
        BAR.y + 1,
        Math.ceil((BAR.width - 2) * ratio),
        BAR.height - 2,
      );
    });
  }, [crowd, editing]);

  const burst = (x: number, y: number) => {
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = rand(15, 40);
      sparks.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: rand(0.4, 0.8),
        color: SPARK_COLORS[i % SPARK_COLORS.length],
      });
    }
  };

  const accuse = (w: Walker | null) => {
    const g = game.current;
    if (!w || g.ending || w.found) return;
    const now = performance.now() / 1000;
    if (w.role === 'target') {
      w.found = true;
      w.hop = 0.5;
      burst(w.x, w.y - 12);
      const index = targets.findIndex((t) => t.design === w.design);
      setCaught((previous) => previous.map((c, i) => c || i === index));
      setNote(null);
      const left = crowd.walkers.some((x) => x.role === 'target' && !x.found);
      if (!left) g.ending = { result: 'caught', at: now + END_DELAY };
      return;
    }
    w.wrong = 0.9;
    g.shake = SHAKE;
    g.hearts -= 1;
    setNote(
      w.role === 'lookalike'
        ? 'Feil! Det var en dobbeltgjenger. Se på detaljene!'
        : `Feil! Det var bare ${w.name} som var ute og gikk.`,
    );
    if (g.hearts <= 0) g.ending = { result: 'hearts', at: now + END_DELAY };
  };

  const toLogical = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * WIDTH) / rect.width,
      y: ((e.clientY - rect.top) * HEIGHT) / rect.height,
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const p = toLogical(e);
    const slop = e.pointerType === 'mouse' ? 0 : TAP_SLOP;
    const w = crowd.at(p.x, p.y, slop);
    if (phase === 'hunt') {
      accuse(w);
    } else if (phase === 'town') {
      crowd.hovered = w;
      setShown(w ? shownOf(w) : null);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse') return;
    const p = toLogical(e);
    const w = crowd.at(p.x, p.y, 0);
    e.currentTarget.style.cursor =
      w && (phase === 'hunt' || phase === 'town') ? 'pointer' : '';
    if (phase !== 'town' || w === crowd.hovered) return;
    crowd.hovered = w;
    setShown(w ? shownOf(w) : null);
  };

  const onPointerLeave = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse' || phase !== 'town') return;
    crowd.hovered = null;
    setShown(null);
  };

  const save = (design: Design) => {
    const value = encode(design);
    savedHere.current = true;
    setMine(design);
    mineRef.current = design;
    writeLocal(FIGURE_KEY, value);
    // Sent now if connected, or as soon as the relay is
    pending.current = value;
    publish();
    goToTown();
    setNote('Pepperkakemannen din er ute og går! Den røde pila viser hvor.');
  };

  const openEditor = () => {
    crowd.hovered = null;
    setShown(null);
    setNote(null);
    setPhase('editor');
  };

  if (phase === 'editor') {
    return (
      <div ref={root} className={styles.game}>
        <Editor
          initial={mine ?? classic()}
          shared={shared}
          onSave={save}
          onCancel={goToTown}
        />
      </div>
    );
  }

  const hunting = HUNTING.includes(phase);
  const found = caught.filter(Boolean).length;
  const bakers = people.size + (mine ? 1 : 0);

  const townStatus = (
    <div className={styles.status}>
      <strong>Pepperkakebyen</strong>
      {shared && <strong>{bakers} har bakt sin egen</strong>}
    </div>
  );

  const dialog = () => {
    if (hunting) {
      const text =
        phase === 'caught'
          ? 'Tatt! Den er på vei tilbake til bakeriet.'
          : phase === 'time'
            ? 'Tiden gikk ut, og den etterlyste slapp unna.'
            : phase === 'hearts'
              ? 'Du pekte ut for mange uskyldige pepperkakefolk.'
              : (note ?? HINTS[round]);
      return (
        <>
          <div className={styles.status}>
            <strong>
              Runde {round + 1}/{ROUNDS.length}
            </strong>
            <strong>
              Funnet {found}/{targets.length}
            </strong>
          </div>
          <div className={styles.wanted}>
            <div className={styles.posters}>
              {targets.map((t, i) => (
                <Poster
                  key={`${round}-${i}`}
                  design={t.design}
                  name={t.name}
                  title="Etterlyst"
                  caught={caught[i]}
                />
              ))}
            </div>
            <p>{text}</p>
          </div>
        </>
      );
    }
    if (phase === 'town' && shown) {
      return (
        <>
          {townStatus}
          <div className={styles.wanted}>
            <div className={styles.posters}>
              <Poster
                design={shown.design}
                name={shown.own ? 'Deg' : shown.name}
                title={
                  shown.own ? 'Din egen' : shown.made ? 'Bakt av' : 'Bakeriet'
                }
              />
            </div>
            <p>
              {shown.own
                ? 'Det er deg! Trykk på «Pynt om din» for å endre den.'
                : shown.made
                  ? `${shown.name} bakte og pyntet denne selv.`
                  : `${shown.name} kommer rett fra bakeriet.`}
            </p>
          </div>
        </>
      );
    }
    if (phase === 'town') {
      return (
        <>
          {townStatus}
          <p>
            {note ??
              (mine
                ? 'Pek på noen i byen for å se hvem som har bakt dem.'
                : 'Bak din egen pepperkakemann, så går den tur her og kan bli etterlyst hos de andre.')}
          </p>
        </>
      );
    }
    if (phase === 'done') {
      return (
        <>
          <div className={styles.status}>
            <strong>Luken er fullført</strong>
          </div>
          <p>
            Bak din egen pepperkakemann, så går den tur i byen og kan bli
            etterlyst hos de andre!
          </p>
        </>
      );
    }
    return (
      <>
        <div className={styles.status}>
          <strong>Etterlyst!</strong>
          <strong>{ROUNDS.length} runder</strong>
        </div>
        <p>
          Noen pepperkakefolk har stukket av fra bakeriet og gjemt seg i byen.
          Finn dem før tiden renner ut, men pass deg for dobbeltgjengerne!
        </p>
      </>
    );
  };

  const notice = NOTICES[phase];

  return (
    <div ref={root} className={styles.game}>
      <div className={styles.dialog}>{dialog()}</div>

      <div className={styles.stall}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label="Pepperkakebyen, full av pepperkakefolk som går tur"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
        />
        {notice && (
          <div className={styles.overlay} role="status">
            <strong className={styles.notice}>{notice}</strong>
            {phase === 'intro' && (
              <Button dark size="large" onPress={() => startRound(0, HEARTS)}>
                Start jakten
              </Button>
            )}
            {phase === 'caught' && (
              <Button
                dark
                size="large"
                onPress={() => startRound(round + 1, game.current.hearts)}
              >
                Neste runde
              </Button>
            )}
            {phase === 'time' && (
              <Button
                dark
                size="large"
                onPress={() => startRound(round, game.current.hearts)}
              >
                Prøv igjen
              </Button>
            )}
            {phase === 'hearts' && (
              <Button dark size="large" onPress={() => startRound(0, HEARTS)}>
                Start på nytt
              </Button>
            )}
            {phase === 'done' && (
              <div className={styles.choices}>
                <Button dark size="large" onPress={openEditor}>
                  Bak din egen
                </Button>
                <Button secondary size="large" onPress={goToTown}>
                  Se byen
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === 'town' && (
        <div className={styles.controls}>
          <Button dark onPress={openEditor}>
            {mine ? 'Pynt om din' : 'Bak din egen'}
          </Button>
          <Button onPress={() => startRound(0, HEARTS)}>Jakt igjen</Button>
        </div>
      )}
    </div>
  );
};

export default Pepperkakebyen;
