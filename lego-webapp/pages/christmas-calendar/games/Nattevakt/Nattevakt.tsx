import { Button } from '@webkom/lego-bricks';
import { useCallback, useEffect, useRef, useState } from 'react';
import Intro from './Intro';
import Monitor from './Monitor';
import styles from './Nattevakt.module.css';
import Office from './Office';
import { COWS, NIGHTS, cowById } from './data';
import { clock, createNight, usage } from './game';
import { play, setMuted } from './sound';
import { NightCow } from './sprites';
import type { CowId } from './data';
import type { Night } from './game';
import type { PointerEvent as ReactPointerEvent } from 'react';

const MAX_DT = 0.05;
const RENDER_EVERY = 1 / 30;
// Så fort du snur deg når musa er ute ved kanten (andel av rommet per sekund)
const PAN_SPEED = 1.1;
const EDGE = 0.22;
const SAVE_KEY = 'nattevakt-natt';
const INTRO_KEY = 'nattevakt-intro';
// Hvor mange ganger kuene har tatt deg siden du startet på natt 1
const LOSSES_KEY = 'nattevakt-tap';
// Hvor lenge jumpscaren varer før game over-skjermen
const SCARE_TIME = 1700;

type Screen =
  | 'menu'
  | 'name'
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

// Navnet du skrev inn i Julekroa. Du er Abaku, og det er deg introen handler om
const NAME_KEY = 'abakus-julekro-navn';
const playerName = () => load(NAME_KEY)?.trim() || 'Abaku';
const MAX_NAME = 16;

const save = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ingen lagring: da må du bare starte på natt 1 neste gang
  }
};

type Props = { onComplete?: () => void };

const Nattevakt = ({ onComplete }: Props) => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [nightNo, setNightNo] = useState(1);
  const [saved, setSaved] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [killer, setKiller] = useState<CowId>('petter');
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
  // Vises på sluttskjermen: hvor mange ganger kuene tok deg på veien
  const [losses, setLosses] = useState(0);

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
    night.current = current;
    pan.current = 0.5;
    let frame = 0;
    let last = performance.now();
    let pending = 0;

    const loop = (now: number) => {
      const real = Math.min((now - last) / 1000, MAX_DT);
      last = now;
      current.step(real);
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
        save(LOSSES_KEY, String(Number(load(LOSSES_KEY) ?? 0) + 1));
        setKiller(state.killer ?? 'petter');
        setScreen('scare');
        return;
      }
      if (state.phase === 'won') {
        const next = Math.min(NIGHTS, nightNo + 1);
        if (nightNo === NIGHTS) {
          save(SAVE_KEY, '1');
          // Telleren nullstilles, så neste gjennomspilling starter på 0
          setLosses(Number(load(LOSSES_KEY) ?? 0));
          save(LOSSES_KEY, '0');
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

  const startNight = useCallback((n: number) => {
    setNightNo(n);
    setAttempt((value) => value + 1);
    setScreen('nightCard');
  }, []);

  // Har du spilt Julekroa, vet vi allerede hva du heter. Ellers spør vi først
  const beginIntro = () => setScreen(load(NAME_KEY)?.trim() ? 'intro' : 'name');

  const [nameDraft, setNameDraft] = useState('');
  const saveName = () => {
    const name = nameDraft.trim();
    if (!name) return;
    save(NAME_KEY, name);
    setScreen('intro');
  };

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
    if (screen === 'intro') {
      return <Intro name={playerName()} onDone={finishIntro} />;
    }

    if (screen === 'menu') {
      return (
        <div className={`${styles.screenBox} ${styles.menu}`}>
          <span className={styles.menuCow}>
            <NightCow id="petter" size={260} />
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
                onPress={() => (load(INTRO_KEY) ? startNight(1) : beginIntro())}
              >
                Ny jobb
              </Button>
              {saved > 1 && (
                <Button size="large" onPress={() => startNight(saved)}>
                  Fortsett natt {saved}
                </Button>
              )}
              {/* Bare for deg som har sett introen før: Ny jobb viser den første gang */}
              {load(INTRO_KEY) && (
                <button
                  type="button"
                  className={styles.link}
                  onClick={beginIntro}
                >
                  Se introen
                </button>
              )}
            </div>
            <p className={styles.help}>
              Snu deg med musa mot kanten eller ved å dra. Lys og dører styrer
              du med knappene ved dørene, og kameraet åpner du nederst.
            </p>
          </div>
          {muteButton}
        </div>
      );
    }

    if (screen === 'name') {
      return (
        <div className={`${styles.screenBox} ${styles.nameBox}`}>
          <h2 className={styles.title}>Hva heter du?</h2>
          <label htmlFor="nattevakt-navn" className={styles.nameLabel}>
            Skriv inn navnet ditt:
          </label>
          <input
            id="nattevakt-navn"
            className={styles.nameInput}
            value={nameDraft}
            maxLength={MAX_NAME}
            autoComplete="off"
            autoFocus
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveName()}
          />
          <div className={styles.menuButtons}>
            <Button size="large" onPress={() => setScreen('menu')}>
              Avbryt
            </Button>
            <Button
              dark
              size="large"
              disabled={!nameDraft.trim()}
              onPress={saveName}
            >
              OK
            </Button>
          </div>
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
      const name = playerName();
      return (
        <div className={`${styles.screenBox} ${styles.victory}`}>
          <span className={styles.sunrise} />
          {/* Julekroa i soloppgangen, med kuene som sover foran */}
          <span className={styles.victoryKro}>
            <span className={styles.kroSign}>Abakuas julekro</span>
          </span>
          <div className={styles.victoryContent}>
            <h2 className={styles.title}>Fem netter overlevd!</h2>
            <div className={styles.thanks}>
              <NightCow id="geir" size={72} glow={false} />
              <p className={styles.thanksBubble}>
                Takk, {name}! Kroa står fortsatt, og kyrne sover endelig.
                Julematen er reddet.
              </p>
            </div>
            <p className={styles.stats}>
              {losses === 0
                ? 'Kuene fikk aldri tak i deg. Imponerende!'
                : `Kuene fikk tak i deg ${losses} ${
                    losses === 1 ? 'gang' : 'ganger'
                  } på veien.`}
            </p>
            <div className={styles.menuButtons}>
              <Button size="large" onPress={() => setScreen('menu')}>
                Tilbake til menyen
              </Button>
              <Button dark size="large" onPress={() => startNight(1)}>
                Spill igjen
              </Button>
            </div>
          </div>
          <div className={styles.sleepers}>
            {COWS.map((cow, i) => (
              <span
                key={cow.id}
                className={styles.sleeper}
                style={{ animationDelay: `${i * 0.4}s` }}
              >
                <NightCow id={cow.id} size={64} glow={false} />
                <i className={styles.zzz}>z</i>
              </span>
            ))}
            <span className={styles.hero}>
              <NightCow id="abaku" size={92} glow={false} />
            </span>
          </div>
          <span className={styles.credits}>Et spill fra Webkom</span>
          {muteButton}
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

  return <div className={styles.game}>{view}</div>;
};

export default Nattevakt;
