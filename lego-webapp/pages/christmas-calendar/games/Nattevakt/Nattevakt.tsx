import { Button } from '@webkom/lego-bricks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFeatureFlag } from '~/utils/useFeatureFlag';
import Intro from './Intro';
import Monitor from './Monitor';
import styles from './Nattevakt.module.css';
import Office from './Office';
import { CAMS, COWS, NIGHTS, cowById } from './data';
import { clock, createNight, roomOf, roomsFor, usage } from './game';
import { play, setMuted } from './sound';
import { NightCow } from './sprites';
import type { CowId, Room } from './data';
import type { Night } from './game';
import type { PointerEvent as ReactPointerEvent } from 'react';

const MAX_DT = 0.05;
const RENDER_EVERY = 1 / 30;
// Så fort du snur deg når musa er ute ved kanten (andel av rommet per sekund)
const PAN_SPEED = 1.1;
const EDGE = 0.22;
const SAVE_KEY = 'nattevakt-natt';
const INTRO_KEY = 'nattevakt-intro';
const SPEEDS = [1, 2, 4, 8];
// Hvor lenge jumpscaren varer før game over-skjermen
const SCARE_TIME = 1700;

type Screen =
  | 'menu'
  | 'intro'
  | 'nightCard'
  | 'playing'
  | 'scare'
  | 'dead'
  | 'morning'
  | 'victory';

const load = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const save = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ingen lagring: da må du bare starte på natt 1 neste gang
  }
};

// Navn på alle rommene, også dørene som ikke har kamera
const ROOM_NAMES: Record<Room, string> = {
  ...(Object.fromEntries(CAMS.map((cam) => [cam.id, cam.name])) as Record<
    Room,
    string
  >),
  dorV: 'Venstre dør',
  dorH: 'Høyre dør',
};

type Props = { onComplete?: () => void };

const Nattevakt = ({ onComplete }: Props) => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [nightNo, setNightNo] = useState(1);
  const [saved, setSaved] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [killer, setKiller] = useState<CowId>('abaku');
  const [mute, setMute] = useState(false);
  const [, setFrame] = useState(0);
  const night = useRef<Night>();
  const pan = useRef(0.5);
  const flicker = useRef(1);
  const pointer = useRef<{ x: number; mouse: boolean } | null>(null);
  const drag = useRef<{ x: number; pan: number } | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Testmeny: lokalt og for dem med forhåndsvisningsflagget
  const override = useFeatureFlag('webkom-calendar-override');
  const testing = import.meta.env.DEV || override;
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;
  const frozenRef = useRef(false);
  const [testCow, setTestCow] = useState<CowId>('abaku');
  const [moveCow, setMoveCow] = useState<CowId>('abaku');
  const [moveRoom, setMoveRoom] = useState<Room>('gangV');
  const [frozen, setFrozen] = useState(false);

  useEffect(() => {
    const value = Number(load(SAVE_KEY));
    if (Number.isInteger(value) && value >= 1 && value <= NIGHTS) {
      setSaved(value);
    }
  }, []);

  useEffect(() => setMuted(mute), [mute]);

  // Spill-løkka: kjører bare mens du er på vakt
  useEffect(() => {
    if (screen !== 'playing') return;
    const current = createNight(nightNo);
    current.testFreeze(frozenRef.current);
    night.current = current;
    pan.current = 0.5;
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const loop = (now: number) => {
      const real = Math.min((now - last) / 1000, MAX_DT);
      last = now;
      current.step(real * speedRef.current);
      const { state } = current;

      // Snu deg når musa er ute ved kanten av skjermen
      const p = pointer.current;
      if (p?.mouse && !state.camOpen && !drag.current) {
        if (p.x < EDGE) pan.current -= ((EDGE - p.x) / EDGE) * PAN_SPEED * real;
        if (p.x > 1 - EDGE) {
          pan.current += ((p.x - (1 - EDGE)) / EDGE) * PAN_SPEED * real;
        }
        pan.current = Math.min(1, Math.max(0, pan.current));
      }
      flicker.current = Math.random();

      for (const sound of state.sounds) play(sound);
      if (state.lights.V || state.lights.H) {
        if (Math.random() < 0.05) play('light');
      }
      state.sounds = [];

      if (state.phase === 'dead') {
        setKiller(state.killer ?? 'abaku');
        setScreen('scare');
        return;
      }
      if (state.phase === 'won') {
        const next = Math.min(NIGHTS, nightNo + 1);
        if (nightNo === NIGHTS) {
          save(SAVE_KEY, '1');
          setScreen('victory');
          onCompleteRef.current?.();
        } else {
          save(SAVE_KEY, String(next));
          setSaved(next);
          setScreen('morning');
        }
        return;
      }

      pending += real;
      if (pending >= RENDER_EVERY) {
        pending = 0;
        setFrame((value) => value + 1);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [screen, nightNo, attempt]);

  // Jumpscaren varer litt, så kommer game over-skjermen
  useEffect(() => {
    if (screen !== 'scare') return;
    const timer = window.setTimeout(() => setScreen('dead'), SCARE_TIME);
    return () => window.clearTimeout(timer);
  }, [screen]);

  // Natt-kortet («00:00 – Natt 1») står et par sekunder før vakta starter
  useEffect(() => {
    if (screen !== 'nightCard') return;
    const timer = window.setTimeout(() => setScreen('playing'), 2600);
    return () => window.clearTimeout(timer);
  }, [screen]);

  // Tastatur: Q/E dører, A/D lys (hold), mellomrom eller S kamera
  useEffect(() => {
    if (screen !== 'playing') return;
    const keys = (e: KeyboardEvent, down: boolean) => {
      const n = night.current;
      if (!n) return;
      const key = e.key.toLowerCase();
      if (down && !e.repeat && key === 'q') n.toggleDoor('V');
      else if (down && !e.repeat && key === 'e') n.toggleDoor('H');
      else if (key === 'a') n.setLight('V', down);
      else if (key === 'd') n.setLight('H', down);
      else if (down && !e.repeat && (key === ' ' || key === 's')) n.toggleCam();
      else return;
      e.preventDefault();
    };
    const onDown = (e: KeyboardEvent) => keys(e, true);
    const onUp = (e: KeyboardEvent) => keys(e, false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [screen]);

  const startNight = useCallback((n: number) => {
    setNightNo(n);
    setAttempt((value) => value + 1);
    setScreen('nightCard');
  }, []);

  const finishIntro = useCallback(() => {
    save(INTRO_KEY, 'ja');
    startNight(1);
  }, [startNight]);

  const where = (e: ReactPointerEvent) => {
    const rect = viewport.current?.getBoundingClientRect();
    return rect ? (e.clientX - rect.left) / rect.width : 0.5;
  };

  // Mus: snu deg ved kanten. Finger: dra for å se deg rundt
  const onPointerMove = (e: ReactPointerEvent) => {
    const x = where(e);
    pointer.current = { x, mouse: e.pointerType === 'mouse' };
    if (drag.current) {
      pan.current = Math.min(
        1,
        Math.max(0, drag.current.pan - (x - drag.current.x) * 1.6),
      );
    }
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse') return;
    drag.current = { x: where(e), pan: pan.current };
  };

  const devMenu = testing && (
    <div className={styles.devMenu}>
      <strong>Testmeny</strong>
      <span className={styles.devGroup}>
        {Array.from({ length: NIGHTS }, (_, i) => (
          <button
            key={i}
            type="button"
            className={
              nightNo === i + 1 && screen === 'playing' ? styles.devActive : ''
            }
            onClick={() => startNight(i + 1)}
          >
            Natt {i + 1}
          </button>
        ))}
      </span>
      <span className={styles.devGroup}>
        <select
          value={testCow}
          onChange={(e) => setTestCow(e.target.value as CowId)}
          aria-label="Ku for testdød"
        >
          {COWS.map((cow) => (
            <option key={cow.id} value={cow.id}>
              {cow.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setKiller(testCow);
            play('scream');
            setScreen('scare');
          }}
        >
          Test død
        </button>
      </span>
      <span className={styles.devGroup}>
        <button
          type="button"
          onClick={() => {
            if (screen !== 'playing') {
              startNight(nightNo);
              window.setTimeout(() => night.current?.testPowerout(), 2800);
            } else {
              night.current?.testPowerout();
            }
          }}
        >
          Gå tom for strøm
        </button>
        <button type="button" onClick={() => setScreen('victory')}>
          Seiersmeny
        </button>
        <button type="button" onClick={() => setScreen('intro')}>
          Intro
        </button>
      </span>
      <span className={styles.devGroup}>
        <select
          value={moveCow}
          onChange={(e) => {
            const id = e.target.value as CowId;
            setMoveCow(id);
            if (!roomsFor(id).includes(moveRoom)) setMoveRoom(roomsFor(id)[1]);
          }}
          aria-label="Ku som skal flyttes"
        >
          {COWS.map((cow) => (
            <option key={cow.id} value={cow.id}>
              {cow.name}
            </option>
          ))}
        </select>
        <select
          value={moveRoom}
          onChange={(e) => setMoveRoom(e.target.value as Room)}
          aria-label="Rom kua skal flyttes til"
        >
          {roomsFor(moveCow).map((room) => (
            <option key={room} value={room}>
              {ROOM_NAMES[room]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={screen !== 'playing'}
          onClick={() => night.current?.testMove(moveCow, moveRoom)}
        >
          Flytt
        </button>
        <label>
          <input
            type="checkbox"
            checked={frozen}
            onChange={(e) => {
              setFrozen(e.target.checked);
              frozenRef.current = e.target.checked;
              night.current?.testFreeze(e.target.checked);
            }}
          />{' '}
          Frys kuer
        </label>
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
      {screen === 'playing' && night.current && (
        <span className={styles.devWhere}>
          {night.current.state.cows
            .map((cow) => `${cowById(cow.id).name}: ${ROOM_NAMES[roomOf(cow)]}`)
            .join(' · ')}
        </span>
      )}
    </div>
  );

  const muteButton = (
    <button
      type="button"
      className={styles.mute}
      onClick={(e) => {
        e.stopPropagation();
        setMute((value) => !value);
      }}
      aria-label={mute ? 'Slå på lyd' : 'Slå av lyd'}
    >
      {mute ? '🔇' : '🔊'}
    </button>
  );

  const view = (() => {
    if (screen === 'intro') return <Intro onDone={finishIntro} />;

    if (screen === 'menu') {
      return (
        <div className={`${styles.screenBox} ${styles.menu}`}>
          <span className={styles.menuCow}>
            <NightCow id="abaku" size={260} />
          </span>
          <div className={styles.menuText}>
            <h2 className={styles.title}>
              Nattevakt
              <br />i julekroa
            </h2>
            <p className={styles.warning}>
              Inneholder mørke, høye lyder og skremmeeffekter.
            </p>
            <div className={styles.menuButtons}>
              <Button
                dark
                size="large"
                onPress={() =>
                  load(INTRO_KEY) ? startNight(1) : setScreen('intro')
                }
              >
                Ny jobb
              </Button>
              {saved > 1 && (
                <Button size="large" onPress={() => startNight(saved)}>
                  Fortsett natt {saved}
                </Button>
              )}
              <button
                type="button"
                className={styles.link}
                onClick={() => setScreen('intro')}
              >
                Se introen
              </button>
            </div>
            <p className={styles.help}>
              Snu deg med musa mot kanten eller ved å dra. Q/E: dører · hold
              A/D: lys · mellomrom: kamera
            </p>
          </div>
          {muteButton}
        </div>
      );
    }

    if (screen === 'nightCard') {
      return (
        <div className={`${styles.screenBox} ${styles.card}`}>
          <span className={styles.cardTime}>00:00</span>
          <span className={styles.cardNight}>Natt {nightNo}</span>
        </div>
      );
    }

    if (screen === 'scare') {
      return (
        <div className={`${styles.screenBox} ${styles.scare}`}>
          <span className={styles.scareCow}>
            <NightCow id={killer} size="100%" scary />
          </span>
        </div>
      );
    }

    if (screen === 'dead') {
      return (
        <div className={`${styles.screenBox} ${styles.gameOver}`}>
          <h2>Du ble tatt</h2>
          <p>
            {cowById(killer).name} fant deg på natt {nightNo}.
          </p>
          <div className={styles.menuButtons}>
            <Button dark size="large" onPress={() => startNight(nightNo)}>
              Prøv natt {nightNo} igjen
            </Button>
            <Button size="large" onPress={() => setScreen('menu')}>
              Meny
            </Button>
          </div>
        </div>
      );
    }

    if (screen === 'morning') {
      return (
        <div className={`${styles.screenBox} ${styles.morning}`}>
          <span className={styles.cardTime}>06:00</span>
          <span className={styles.cardNight}>Du overlevde natt {nightNo}!</span>
          <Button dark size="large" onPress={() => startNight(nightNo + 1)}>
            Natt {nightNo + 1}
          </Button>
        </div>
      );
    }

    if (screen === 'victory') {
      return (
        <div className={`${styles.screenBox} ${styles.victory}`}>
          <span className={styles.sunrise} />
          <div className={styles.victoryCows}>
            {COWS.map((cow) => (
              <NightCow key={cow.id} id={cow.id} size={80} glow={false} />
            ))}
          </div>
          <h2 className={styles.title}>Fem netter overlevd!</h2>
          <p>
            Sola står opp over Gløshaugen. Kuene har lagt seg, og julekroa åpner
            om en time. Lønnsslippen ligger i posthylla: 4,50 kr og en
            medisterkake.
          </p>
          <Button dark size="large" onPress={() => setScreen('menu')}>
            Tilbake til menyen
          </Button>
        </div>
      );
    }

    // ---------- På vakt ----------
    const n = night.current;
    if (!n) return null;
    const { state } = n;
    const bars = usage(state);
    return (
      <div
        ref={viewport}
        className={styles.viewport}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => {
          pointer.current = null;
          drag.current = null;
        }}
      >
        <Office night={n} pan={pan.current} flicker={flicker.current} />
        <span className={styles.vignette} />
        {state.camOpen && <Monitor night={n} />}

        <span className={styles.hudTop}>
          <b>Natt {state.night}</b>
          <b className={styles.clock}>{clock(state.time)}</b>
        </span>
        <span className={styles.hudPower}>
          Strøm: <b>{Math.max(0, Math.floor(state.power))}%</b>
          <span className={styles.bars}>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} className={i < bars ? styles.bar : ''} />
            ))}
          </span>
        </span>
        {state.phase === 'playing' && (
          <button
            type="button"
            className={`${styles.camToggle} ${state.camOpen ? styles.on : ''}`}
            onClick={() => n.toggleCam()}
          >
            {state.camOpen ? '▼ Lukk kamera' : '▲ Kamera'}
          </button>
        )}
        {muteButton}
      </div>
    );
  })();

  return (
    <div className={styles.game}>
      {devMenu}
      {view}
    </div>
  );
};

export default Nattevakt;
