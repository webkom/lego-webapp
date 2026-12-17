import { Icon } from '@webkom/lego-bricks';
import cx from 'classnames';
import { BookOpen, Hand, Maximize, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { getMove, isMoveKey, runLoop } from '../engine/loop';
import styles from './ForsteEksamen.module.css';
import { EXAM_END, tabbedOut, tickExam } from './exam';
import {
  AlarmPanel,
  BookSession,
  Dance,
  DialogBox,
  BusStop,
  ExamScreen,
  InstallBar,
  Menu,
  PracticeSession,
  ResultScreen,
  Splash,
  StudyMenu,
  WakeUp,
} from './minigames';
import { activeQuests } from './npcs';
import { QUESTIONS, TOPIC_NAMES } from './questions';
import { draw } from './render';
import { PLACE_NAMES } from './scenes';
import { duck, isMuted, setAmbience, setLevel, setMuted, sfx } from './sound';
import { DAYS, clockText } from './state';
import { Feed } from './tiktok';
import type { Topic } from './questions';
import type { Game } from './state';
import type { Vec } from '../engine/math';
import type { CSSProperties, MutableRefObject, PointerEvent } from 'react';

const Joystick = ({ stick }: { stick: MutableRefObject<Vec> }) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const update = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const r = rect.width / 2;
    let dx = (e.clientX - rect.left - r) / r;
    let dy = (e.clientY - rect.top - r) / r;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    stick.current = len < 0.2 ? { x: 0, y: 0 } : { x: dx, y: dy };
    setKnob({ x: dx * r * 0.55, y: dy * r * 0.55 });
  };
  const release = () => {
    stick.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };
  return (
    <div
      className={styles.joystick}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className={styles.knob}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
};

const Intro = ({ g, touch }: { g: Game; touch: boolean }) => (
  <div className={cx(styles.box, styles.panel, styles.wide)}>
    <h3>Eksamensuka</h3>
    <p>
      Det er eksamensuke. Onsdag klokka 09:00 har du TDT4001 Datateknologi
      grunnkurs på Sluppen. Du har to dager på deg til å lese, spise, sove og
      kanskje feste litt.
    </p>
    <ul className={styles.recap}>
      <li>
        Les bøker og øvingseksamener. Spørsmålene på eksamen kommer derfra.
      </li>
      <li>
        Du trenger 5 av 10 riktige for å bestå (E på NTNU-skalaen), og du må
        ikke bli tatt for fusk.
      </li>
      <li>Husk vekkerklokka, legitimasjon, oppmelding og Safe Exam Browser.</li>
      <li>Bytter du fane under eksamen, ser vakta det.</li>
    </ul>
    <p className={styles.small}>
      {touch
        ? 'Gå med styrespaken, trykk på knappen for å snakke og bruke ting.'
        : 'Gå med WASD eller piltastene. E for å snakke og bruke ting.'}
    </p>
    <Menu
      items={[
        {
          label: 'Start uka',
          onSelect: () => {
            g.mode = 'world';
            g.fadeAt = g.time;
            sfx.page();
            g.say(
              'Mandag morgen på Moholt. Døra fører ut i snøen, og Realfagbygget er rett over veien.',
            );
          },
        },
      ]}
    />
  </div>
);

const Night = ({ g }: { g: Game }) => {
  const t = g.time - (g.night?.at ?? 0);
  return (
    <div className={styles.night}>
      {g.night?.lines.map((line, i) => (
        <p
          key={line}
          style={{
            opacity: Math.max(0, Math.min(1, (t - 0.4 - i * 1.2) * 1.5)),
          }}
        >
          {line}
        </p>
      ))}
    </div>
  );
};

const RATINGS: [number, string][] = [
  [55, 'Foreleseren er redd for deg'],
  [46, 'Akademisk våpen'],
  [36, 'Studass-materiale'],
  [26, 'Solid C-student'],
  [16, 'Det kan gå'],
  [8, 'Får du E, er du med'],
  [1, 'Satser på kont'],
  [0, 'Har ikke åpnet boka'],
];

const rating = (seen: number) => RATINGS.find(([min]) => seen >= min)![1];

type Props = { game: Game; onPassed: () => void };

const GameView = ({ game: g, onPassed }: Props) => {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const held = useRef(new Set<string>());
  const stick = useRef<Vec>({ x: 0, y: 0 });
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [touch, setTouch] = useState(false);
  const [muted, setMute] = useState(isMuted);
  const [showKnowledge, setShowKnowledge] = useState(false);
  const passed = useRef(false);
  const tickAt = useRef(0);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    wrap.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(c.clientWidth * ratio);
      c.height = Math.round(c.clientHeight * ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    const stop = runLoop((dt, now) => {
      const keys = getMove(held.current);
      g.update(dt, keys.x || keys.y ? keys : stick.current);
      tickExam(g, dt);
      if (
        g.mode === 'night' &&
        g.night &&
        g.time - g.night.at > 1.6 + g.night.lines.length * 1.2
      ) {
        g.mode = 'wake';
        sfx.morning();
      }
      if (
        g.mode === 'exam' &&
        g.exam?.seb === 'ok' &&
        EXAM_END - g.d.clock < 30 &&
        now - tickAt.current > 0.5
      ) {
        tickAt.current = now;
        sfx.tick();
      }
      setAmbience(
        ['splash', 'intro', 'night', 'result'].includes(g.mode)
          ? null
          : g.d.place,
      );
      setLevel(
        g.d.place === 'byen' && g.d.y < 7.5 && g.d.x > 3 && g.d.x < 15
          ? 1.3
          : 0.7,
      );
      duck(g.mode !== 'world' && g.mode !== 'exam');
      draw(c, g, now, dt);
    });
    const timer = window.setInterval(refresh, 100);
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const key = e.key.toLowerCase();
      if (isMoveKey(key) && g.mode === 'world') {
        held.current.add(key);
        e.preventDefault();
      }
      if ((key === 'e' || key === 'enter') && g.mode === 'world') {
        g.interact();
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase());
    // Leaving the tab or the app during the exam is looking at notes
    const away = () => {
      held.current.clear();
      if (document.visibilityState === 'hidden' || !document.hasFocus())
        tabbedOut(g);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', away);
    return () => {
      stop();
      observer.disconnect();
      window.clearInterval(timer);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', away);
      document.removeEventListener('visibilitychange', away);
      setAmbience(null);
    };
  }, [g]);

  useEffect(() => setTouch(window.matchMedia('(pointer: coarse)').matches), []);

  useEffect(() => {
    if (!touch) return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previous;
    };
  }, [touch]);

  if (g.result?.passed && !passed.current) {
    passed.current = true;
    onPassed();
  }

  const target = g.mode === 'world' ? g.target : null;
  const actionLabel = target?.npc
    ? 'Snakk'
    : target?.obj
      ? {
          seat: 'Sett deg',
          examSeat: 'Sett deg',
          desk: 'Les',
          bed: 'Sov',
          alarm: 'Alarm',
          fridge: 'Spis',
          printer: 'Print',
          vending: 'Kjøp',
          dance: 'Dans',
          shelf: 'Legg fra',
          toilet: 'Do',
          wallet: 'Ta med',
          charger: 'Ta med',
          bus: 'Vent',
          board: 'Les',
          coffee: 'Drikk',
          sofa: 'Hvil',
          pingpong: 'Spill',
          arcade: 'Spill',
          bar: 'Bestill',
          lamp: 'Slikk',
          bin: 'Rot',
          wreck: 'Undersøk',
        }[target.obj.kind]
      : 'Bruk';

  return (
    <div ref={wrap} className={cx(styles.game, touch && styles.touch)}>
      <canvas
        ref={canvas}
        className={cx(styles.canvas, g.nausea > 0.02 && styles.nausea)}
        style={{ '--n': g.nausea } as CSSProperties}
      />

      {!['splash', 'intro', 'night', 'result'].includes(g.mode) && (
        <div className={styles.hud}>
          <strong>
            {DAYS[g.d.day]} {clockText(g.d.clock)}
          </strong>
          <span>{PLACE_NAMES[g.d.place]}</span>
          <div className={styles.stat}>
            Energi
            <i className={styles.meter}>
              <b
                style={{
                  width: `${g.d.energy}%`,
                  background: g.d.energy < 25 ? '#e53935' : '#66bb6a',
                }}
              />
            </i>
          </div>
          <span>{g.d.money} kr</span>
          <span className={styles.bag}>
            {g.d.wallet && <i>Lommebok</i>}
            {g.d.charger && <i>Lader</i>}
            <i>{g.d.phone === 'pocket' ? 'Mobil i lomma' : 'Mobil i hylla'}</i>
            <i className={cx(g.d.battery < 30 && styles.low)}>
              Laptop {Math.round(g.d.battery)} %
            </i>
          </span>
        </div>
      )}

      <div className={styles.tools}>
        <button
          type="button"
          aria-label="Hva kan jeg?"
          onClick={() => setShowKnowledge(!showKnowledge)}
        >
          <Icon iconNode={<BookOpen />} size={18} />
        </button>
        <button
          type="button"
          aria-label={muted ? 'Slå på lyd' : 'Slå av lyd'}
          onClick={() => {
            setMuted(!muted);
            setMute(!muted);
          }}
        >
          <Icon iconNode={muted ? <VolumeX /> : <Volume2 />} size={18} />
        </button>
        {!touch && (
          <button
            type="button"
            aria-label="Fullskjerm"
            onClick={() =>
              document.fullscreenElement
                ? void document.exitFullscreen()
                : void wrap.current?.requestFullscreen()
            }
          >
            <Icon iconNode={<Maximize />} size={18} />
          </button>
        )}
      </div>

      {showKnowledge && (
        <div
          className={styles.knowledge}
          onClick={() => setShowKnowledge(false)}
        >
          <h4>Dette kan du</h4>
          <strong>{rating(g.d.seen.length)}</strong>
          <span className={styles.small}>
            Du husker {g.d.seen.length} av {QUESTIONS.length} ting fra pensum
          </span>
          {(Object.keys(TOPIC_NAMES) as Topic[]).map((t) => (
            <div key={t} className={styles.stat}>
              {TOPIC_NAMES[t]}
              <i className={styles.meter}>
                <b
                  style={{
                    width: `${(g.d.knowledge[t] / 3) * 100}%`,
                    background: '#42a5f5',
                  }}
                />
              </i>
            </div>
          ))}
          {activeQuests(g).length > 0 && <h4>Oppdrag</h4>}
          {activeQuests(g).map((q) => (
            <span key={q.key} className={styles.small}>
              ▶ {q.text}
            </span>
          ))}
        </div>
      )}

      {g.toast && g.time - g.toast.at < 3.5 && g.mode === 'world' && (
        <div className={styles.toast}>{g.toast.text}</div>
      )}

      {g.mode === 'world' && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.action}
            disabled={!target}
            onClick={() => g.interact()}
          >
            <Icon iconNode={<Hand />} size={24} />
            <span>{actionLabel}</span>
            {!touch && <kbd>E</kbd>}
          </button>
        </div>
      )}
      {touch && g.mode === 'world' && <Joystick stick={stick} />}

      {g.mode !== 'world' && (
        <div
          className={cx(
            styles.overlay,
            g.mode === 'dialog' && styles.overlayLow,
          )}
        >
          {g.mode === 'splash' && (
            <Splash
              onStart={() => {
                g.mode = 'intro';
                sfx.page();
              }}
            />
          )}
          {g.mode === 'intro' && <Intro g={g} touch={touch} />}
          {g.mode === 'night' && <Night g={g} />}
          {g.mode === 'dialog' && g.dialog && (
            <DialogBox dialog={g.dialog} onClose={() => g.closeDialog()} />
          )}
          {g.mode === 'menu' && (
            <StudyMenu g={g} onClose={() => (g.mode = 'world')} />
          )}
          {g.mode === 'study' && <BookSession g={g} />}
          {g.mode === 'practice' && <PracticeSession g={g} />}
          {g.mode === 'install' && g.install && <InstallBar g={g} />}
          {g.mode === 'bus' && (
            <BusStop g={g} onClose={() => (g.mode = 'world')} />
          )}
          {g.mode === 'alarm' && <AlarmPanel g={g} />}
          {g.mode === 'wake' && <WakeUp g={g} />}
          {g.mode === 'dance' && <Dance g={g} />}
          {g.mode === 'scroll' && <Feed g={g} />}
          {g.mode === 'exam' && <ExamScreen g={g} />}
          {g.mode === 'result' && (
            <ResultScreen
              g={g}
              onAgain={() => g.retryExam()}
              onRestart={() => g.restart()}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default GameView;
