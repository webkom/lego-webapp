import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import { useFeatureFlag } from '~/utils/useFeatureFlag';
import Counter from './Counter';
import Intro from './Intro';
import styles from './Julekroa.module.css';
import Ovens from './Ovens';
import Review from './Review';
import Toppings from './Toppings';
import { DAYS, MAINS, SIDES, unlocked } from './data';
import { average, createKitchen, stars } from './game';
import { Cow, Food } from './parts';
import { Coin, Slip, StationIcon } from './ui';
import type { MainId, SideId } from './data';
import type { Dish, Kitchen, Result, Ticket } from './game';

const MAX_DT = 0.05;
// Farter du kan velge i testmenyen
const SPEEDS = [1, 2, 4];
const RENDER_EVERY = 1 / 20;
const SAVE_KEY = 'abakus-julekro-dag';
const INTRO_KEY = 'abakus-julekro-intro';

type Station = 'disk' | 'kjokken' | 'tilbehor';
type Screen = 'cinematic' | 'intro' | 'playing' | 'summary' | 'done';

const STATIONS: { id: Station; label: string }[] = [
  { id: 'disk', label: 'Disk' },
  { id: 'kjokken', label: 'Kjøkken' },
  { id: 'tilbehor', label: 'Tilbehør' },
];

// localStorage kan mangle eller kaste (privat modus), så alt pakkes inn
const loadDay = () => {
  try {
    const day = Number(window.localStorage.getItem(SAVE_KEY));
    return Number.isInteger(day) && day > 0 && day < DAYS.length ? day : 0;
  } catch {
    return 0;
  }
};

// Introen vises automatisk første gang, og kan ses igjen fra tavla
const introSeen = () => {
  try {
    return window.localStorage.getItem(INTRO_KEY) === 'ja';
  } catch {
    return false;
  }
};

const markIntroSeen = () => {
  try {
    window.localStorage.setItem(INTRO_KEY, 'ja');
  } catch {
    // Ingen lagring, da får du bare se introen igjen neste gang
  }
};

const saveDay = (day: number) => {
  try {
    window.localStorage.setItem(SAVE_KEY, String(day));
  } catch {
    // Ingen lagring, da starter du bare på mandag neste gang
  }
};

const foodName = (id: MainId | SideId) =>
  id in MAINS ? MAINS[id as MainId].name : SIDES[id as SideId].name;

type Props = {
  onComplete?: () => void;
};

const Julekroa = ({ onComplete }: Props) => {
  const [day, setDay] = useState(0);
  const [screen, setScreen] = useState<Screen>('intro');
  const [attempt, setAttempt] = useState(0);
  // Testmenyen: synlig lokalt og for dem med forhåndsvisningsflagget
  const override = useFeatureFlag('webkom-calendar-override');
  const testing = import.meta.env.DEV || override;
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;
  const [station, setStation] = useState<Station>('disk');
  const [selected, setSelected] = useState<number | null>(null);
  // Mens gjesten smaker på maten står tiden stille
  const [review, setReview] = useState<Result | null>(null);
  const reviewRef = useRef<Result | null>(null);
  reviewRef.current = review;
  const [lastOrder, setLastOrder] = useState<{
    ticket: Ticket;
    at: number;
  } | null>(null);
  const [, setFrame] = useState(0);
  const kitchen = useRef<Kitchen>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const saved = loadDay();
    setDay(saved);
    if (saved === 0 && !introSeen()) setScreen('cinematic');
  }, []);

  useEffect(() => {
    if (screen !== 'playing') return;
    const current = createKitchen(day);
    kitchen.current = current;
    setSelected(null);
    setLastOrder(null);
    setReview(null);
    setStation('disk');
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT) * speedRef.current;
      last = now;
      if (!reviewRef.current) current.step(dt);
      // React trenger ikke tegne 60 ganger i sekundet for en meny
      pending += dt;
      if (pending >= RENDER_EVERY) {
        pending = 0;
        setFrame((previous) => previous + 1);
      }
      if (current.state.phase === 'closed' && !reviewRef.current) {
        setScreen('summary');
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [screen, day, attempt]);

  const current = kitchen.current;
  const state = current?.state;
  const config = DAYS[day];
  const isBossDay = !!config.pass;
  const time = state?.time ?? 0;
  const ticket = state?.rail.find((t) => t.id === selected) ?? null;

  const takeOrder = () => {
    const taken = current?.takeOrder();
    if (!taken || !current) return;
    setLastOrder({ ticket: taken, at: current.state.time });
    setSelected(taken.id);
  };

  const serve = (dish: Dish) => {
    if (!ticket || !current) return;
    const result = current.serve(ticket.id, dish.id);
    if (!result) return;
    setReview(result);
    setSelected(current.state.rail[0]?.id ?? null);
  };

  const finishDay = () => {
    const results = state?.results ?? [];
    const passed = !config.pass || average(results) >= config.pass;
    if (!passed) {
      setAttempt((previous) => previous + 1);
      setScreen('intro');
      return;
    }
    if (day + 1 === DAYS.length) {
      saveDay(0);
      setScreen('done');
      onCompleteRef.current?.();
      return;
    }
    saveDay(day + 1);
    setDay(day + 1);
    setScreen('intro');
  };

  const restartWeek = () => {
    saveDay(0);
    setDay(0);
    setScreen('intro');
  };

  // Testmenyen: hopp rett inn i en dag (teller ikke som fullført luke)
  const jumpTo = (target: number) => {
    saveDay(target);
    setDay(target);
    setReview(null);
    setAttempt((previous) => previous + 1);
    setScreen('playing');
  };

  const devMenu = testing && (
    <div className={styles.devMenu}>
      <strong>Testmeny</strong>
      <span className={styles.devGroup}>
        {DAYS.map((d, i) => (
          <button
            key={d.name}
            type="button"
            className={
              i === day && screen === 'playing' ? styles.devActive : ''
            }
            onClick={() => jumpTo(i)}
          >
            {i + 1}. {d.name}
          </button>
        ))}
      </span>
      <span className={styles.devGroup}>
        <button type="button" onClick={() => setScreen('cinematic')}>
          Intro
        </button>
        <button type="button" onClick={() => setScreen('intro')}>
          Tavle
        </button>
        <button type="button" onClick={() => setScreen('done')}>
          Sluttskjerm
        </button>
      </span>
      <span className={styles.devGroup}>
        Fart:
        {SPEEDS.map((value) => (
          <button
            key={value}
            type="button"
            className={value === speed ? styles.devActive : ''}
            onClick={() => setSpeed(value)}
          >
            {value}×
          </button>
        ))}
      </span>
    </div>
  );

  // Alle skjermene lages her, og testmenyen legges over dem
  const view = (() => {
    // ---------- Skjermer utenfor selve kroa ----------

    if (screen === 'cinematic') {
      return (
        <Intro
          onDone={() => {
            markIntroSeen();
            setScreen('intro');
          }}
        />
      );
    }

    if (screen === 'intro') {
      const before = day > 0 ? unlocked(day - 1) : { mains: [], sides: [] };
      const now = unlocked(day);
      const fresh = [
        ...now.mains.filter((m) => !before.mains.includes(m)),
        ...now.sides.filter((s) => !before.sides.includes(s)),
      ];
      return (
        <div className={styles.game}>
          {/* Tavla ved døra med dagens meny */}
          <div className={styles.chalkboard}>
            <span className={styles.chalkDay}>
              Dag {day + 1} av {DAYS.length}
            </span>
            <h3 className={styles.chalkTitle}>
              {config.name}
              {isBossDay && ' – julebord!'}
            </h3>
            <p>{config.intro}</p>
            {fresh.length > 0 && (
              <div className={styles.menu}>
                <span className={styles.chalkHeading}>Nytt på menyen</span>
                <div className={styles.unlocks}>
                  {fresh.map((id) => (
                    <span key={id} className={styles.unlock}>
                      <Food id={id} size={56} />
                      {foodName(id)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <p className={styles.chalkSmall}>{config.guests} gjester i dag</p>
            <Button dark size="large" onPress={() => setScreen('playing')}>
              Åpne kroa
            </Button>
            {day > 0 ? (
              <button
                type="button"
                className={styles.chalkLink}
                onClick={restartWeek}
              >
                Start uka på nytt
              </button>
            ) : (
              <button
                type="button"
                className={styles.chalkLink}
                onClick={() => setScreen('cinematic')}
              >
                Se introen igjen
              </button>
            )}
          </div>
        </div>
      );
    }

    if (screen === 'done') {
      return (
        <div className={styles.game}>
          <div className={styles.card}>
            <h3>Styret er mett!</h3>
            <p>
              Styreleder-Sverre lener seg tilbake og løsner beltet. Julekroa har
              overlevd uka, og luken er fullført.
            </p>
            <Button dark size="large" onPress={restartWeek}>
              Spill uka igjen
            </Button>
          </div>
        </div>
      );
    }

    if (screen === 'summary' && state) {
      const score = average(state.results);
      const tips = state.results.reduce((sum, r) => sum + r.tip, 0);
      const failed = !!config.pass && score < config.pass;
      return (
        <div className={styles.game}>
          {/* Kveldens oppgjør på en utklippstavle, som i Papa's */}
          <div className={styles.clipboard}>
            <span className={styles.clip} />
            <div className={styles.paper}>
              <h3 className={styles.outlined}>{config.name} er over!</h3>
              <ul className={styles.results}>
                {state.results.map((r) => (
                  <li key={r.ticket.id}>
                    <Cow guest={r.ticket.guest} size={36} dead={r.dead} />
                    <span>{r.ticket.guest.name}</span>
                    <span className={styles.muted}>
                      {r.dead
                        ? 'Døde av rå lutefisk ☠'
                        : `Venting ${r.wait} · Steking ${r.cook} · Tilbehør ${r.plate}`}
                    </span>
                    <strong>{r.total}</strong>
                  </li>
                ))}
              </ul>
              <div className={styles.tally}>
                <span>
                  Snitt <b>{score}</b>
                </span>
                <span className={styles.bigStars}>
                  {'★'.repeat(stars(score))}
                  <i>{'★'.repeat(3 - stars(score))}</i>
                </span>
                <span className={styles.coins}>
                  <Coin size={28} /> <b>{tips} kr</b>
                </span>
              </div>
              {config.pass && (
                <p className={failed ? styles.missing : styles.done}>
                  {failed
                    ? `Sverre er ikke fornøyd. Du trenger minst ${config.pass} i snitt.`
                    : 'Sverre nikker anerkjennende. Saken er avgjort!'}
                </p>
              )}
              <Button dark size="large" onPress={finishDay}>
                {failed ? 'Prøv julebordet igjen' : 'Neste dag'}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (!current || !state) return null;

    // ---------- Selve kroa ----------

    const ovenAlert = state.ovens.some((oven) => oven && oven.progress >= 0.9);
    const served = state.results.length;
    const tips = state.results.reduce((sum, r) => sum + r.tip, 0);

    return (
      <div className={styles.game}>
        <div className={styles.hud}>
          <span className={styles.plaque}>
            Dag {day + 1} · {config.name}
          </span>
          <span className={styles.served}>
            {Array.from({ length: config.guests }, (_, i) => (
              <i key={i} className={i < served ? styles.servedOn : ''} />
            ))}
          </span>
          <span className={styles.coins}>
            <Coin /> <b>{tips} kr</b>
          </span>
        </div>

        <div className={styles.rail} aria-label="Bestillinger">
          <span className={styles.wire} />
          {state.rail.length === 0 && (
            <span className={styles.railEmpty}>Ingen bestillinger ennå</span>
          )}
          {state.rail.map((t) => (
            <Slip
              key={t.id}
              ticket={t}
              selected={t.id === selected}
              waited={(time - t.arrived) / config.patience}
              onClick={() => setSelected(t.id)}
            />
          ))}
        </div>

        <div className={styles.station}>
          {review && (
            <Review result={review} onContinue={() => setReview(null)} />
          )}
          {!review && station === 'disk' && (
            <Counter
              lobby={state.lobby}
              waiting={state.rail}
              lastOrder={lastOrder}
              time={time}
              onTakeOrder={takeOrder}
            />
          )}
          {!review && station === 'kjokken' && (
            <Ovens kitchen={current} mains={unlocked(day).mains} />
          )}
          {!review && station === 'tilbehor' && (
            <Toppings
              kitchen={current}
              dish={state.shelf[0] ?? null}
              waitingDishes={state.shelf.length - 1}
              ticket={ticket}
              sides={unlocked(day).sides}
              onServe={serve}
            />
          )}
        </div>

        {/* Stasjonslinja nederst, som i Papa's */}
        <div className={styles.stationBar} role="tablist">
          {STATIONS.map(({ id, label }) => {
            const badge =
              id === 'disk'
                ? state.lobby.length || null
                : id === 'kjokken'
                  ? ovenAlert
                    ? '!'
                    : null
                  : state.shelf.length || null;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={station === id}
                disabled={!!review}
                className={`${styles.tab} ${station === id ? styles.active : ''}`}
                onClick={() => setStation(id)}
              >
                <StationIcon id={id} />
                <span>{label}</span>
                {badge && (
                  <span
                    className={`${styles.badge} ${badge === '!' ? styles.alert : ''}`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  })();

  return (
    <>
      {devMenu}
      {view}
    </>
  );
};

export default Julekroa;
