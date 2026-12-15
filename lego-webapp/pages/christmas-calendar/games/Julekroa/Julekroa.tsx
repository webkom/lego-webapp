import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import Counter from './Counter';
import Decorate from './Decorate';
import Intro from './Intro';
import styles from './Julekroa.module.css';
import Ovens from './Ovens';
import Review from './Review';
import Shop from './Shop';
import Toppings from './Toppings';
import { DAYS, MAINS, SIDES, dayConfig, isExtraDay, unlocked } from './data';
import { EMPTY_SHOP, bonusOf, loadShop, percent, saveShop } from './decor';
import { average, createKitchen, stars } from './game';
import { Cow, Food, WornContext } from './parts';
import { Coin, Slip, StationIcon } from './ui';
import type { MainId, SideId } from './data';
import type { Shop as ShopState } from './decor';
import type { Dish, Kitchen, Result, Ticket } from './game';

const MAX_DT = 0.05;
const RENDER_EVERY = 1 / 20;
const SAVE_KEY = 'abakus-julekro-dag';
const INTRO_KEY = 'abakus-julekro-intro';
const NAME_KEY = 'abakus-julekro-navn';

type Station = 'disk' | 'kjokken' | 'tilbehor';
type Screen =
  | 'cinematic'
  | 'intro'
  | 'shop'
  | 'decorate'
  | 'playing'
  | 'summary'
  | 'done';

const STATIONS: { id: Station; label: string }[] = [
  { id: 'disk', label: 'Disk' },
  { id: 'kjokken', label: 'Kjøkken' },
  { id: 'tilbehor', label: 'Tilbehør' },
];

// localStorage kan mangle eller kaste (privat modus), så alt pakkes inn
const loadDay = () => {
  try {
    const day = Number(window.localStorage.getItem(SAVE_KEY));
    // Etter uka kan dagen bli høyere enn 6: da er du på ekstradager
    return Number.isInteger(day) && day > 0 ? day : 0;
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

// Navnet du skrev inn i introen står på parkeringsplassen og på lappen
const loadName = () => {
  try {
    return window.localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
};

const saveName = (name: string) => {
  try {
    window.localStorage.setItem(NAME_KEY, name);
  } catch {
    // Ingen lagring, da må du skrive navnet igjen neste gang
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
  // Pengene og pynten fra julebutikken
  const [shop, setShop] = useState<ShopState>(EMPTY_SHOP);
  const shopRef = useRef(shop);
  shopRef.current = shop;
  const [name, setName] = useState('');
  const kitchen = useRef<Kitchen>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const saved = loadDay();
    setDay(saved);
    setShop(loadShop());
    setName(loadName());
    if (saved === 0 && !introSeen()) setScreen('cinematic');
  }, []);

  useEffect(() => {
    if (screen !== 'playing') return;
    const current = createKitchen(day, bonusOf(shopRef.current.placed));
    kitchen.current = current;
    setSelected(null);
    setLastOrder(null);
    setReview(null);
    setStation('disk');
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT);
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
  const config = dayConfig(day);
  const isBossDay = !!config.pass;
  const time = state?.time ?? 0;
  const ticket = state?.rail.find((t) => t.id === selected) ?? null;

  const updateShop = (next: ShopState) => {
    shopRef.current = next;
    setShop(next);
    saveShop(next);
  };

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
    // Tipsen fra dagen går rett i lommeboka, også om julebordet gikk dårlig
    const tips = results.reduce((sum, r) => sum + r.tip, 0);
    updateShop({ ...shopRef.current, money: shopRef.current.money + tips });
    const passed = !config.pass || average(results) >= config.pass;
    if (!passed) {
      setAttempt((previous) => previous + 1);
      setScreen('intro');
      return;
    }
    if (day + 1 === DAYS.length) {
      // Uka er ferdig. Neste gang fortsetter du med ekstradager
      saveDay(DAYS.length);
      setDay(DAYS.length);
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

  // Alle skjermene lages her
  const view = (() => {
    // ---------- Skjermer utenfor selve kroa ----------

    if (screen === 'cinematic') {
      return (
        <Intro
          name={name}
          onDone={(chosen) => {
            setName(chosen);
            saveName(chosen);
            markIntroSeen();
            setScreen('intro');
          }}
        />
      );
    }

    if (screen === 'shop') {
      return (
        <Shop
          shop={shop}
          onChange={updateShop}
          onDecorate={() => setScreen('decorate')}
          onBack={() => setScreen('intro')}
        />
      );
    }

    if (screen === 'decorate') {
      return (
        <Decorate
          shop={shop}
          onChange={updateShop}
          onShop={() => setScreen('shop')}
          onDone={() => setScreen('intro')}
        />
      );
    }

    if (screen === 'intro') {
      const bonus = bonusOf(shop.placed);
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
              {isExtraDay(day)
                ? `Ekstradag ${day - DAYS.length + 1}`
                : `Dag ${day + 1} av ${DAYS.length}`}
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
            <div className={styles.chalkButtons}>
              <Button size="large" onPress={() => setScreen('shop')}>
                Julebutikken
              </Button>
              <Button dark size="large" onPress={() => setScreen('playing')}>
                Åpne kroa
              </Button>
            </div>
            <p className={styles.chalkSmall}>
              Lommebok: {shop.money} kr · Pynten gir {percent(bonus.patience)}{' '}
              ventetid og {percent(bonus.tips)} tips
            </p>
            <div className={styles.chalkButtons}>
              <button
                type="button"
                className={styles.chalkLink}
                onClick={() => setScreen('cinematic')}
              >
                Se introen igjen
              </button>
              {day > 0 && (
                <button
                  type="button"
                  className={styles.chalkLink}
                  onClick={restartWeek}
                >
                  Start uka på nytt
                </button>
              )}
            </div>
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
            <p>
              Men kyrne slutter ikke å komme. Vil du fortsette, blir det flere
              gjester og mindre tid for hver dag som går.
            </p>
            <div className={styles.chalkButtons}>
              <Button size="large" onPress={restartWeek}>
                Spill uka igjen
              </Button>
              <Button dark size="large" onPress={() => setScreen('intro')}>
                Fortsett å drive kroa
              </Button>
            </div>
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
              {failed && (
                <p className={styles.missing}>
                  Sverre er ikke fornøyd. Du trenger minst {config.pass} i
                  snitt.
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
              waited={(time - t.arrived) / current.patience}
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
              placed={shop.placed}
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

  return <WornContext.Provider value={shop.worn}>{view}</WornContext.Provider>;
};

export default Julekroa;
