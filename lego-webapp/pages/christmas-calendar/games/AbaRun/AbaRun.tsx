import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import styles from './AbaRun.module.css';
import { HEIGHT, LEVELS, WIDTH, createGame } from './game';
import { createRenderer } from './render';
import type { Game, Phase } from './game';
import type { MouseEvent, PointerEvent } from 'react';

const MAX_DT = 0.05;

const LEFT = new Set(['ArrowLeft', 'a', 'A']);
const RIGHT = new Set(['ArrowRight', 'd', 'D']);
const JUMP = new Set(['ArrowUp', 'w', 'W', ' ']);
const START = new Set([' ', 'Enter']);

type Control = 'left' | 'right' | 'jump';

type Props = {
  onComplete?: () => void;
};

const AbaRun = ({ onComplete }: Props) => {
  const [level, setLevel] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [done, setDone] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const startRef = useRef<() => void>();

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const current = createGame(level);
    const renderer = createRenderer(
      ctx,
      current,
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    game.current = current;
    let frame = 0;
    let last = performance.now();
    let reported = false;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT);
      last = now;
      current.step(dt);
      renderer.draw(dt);
      const next = current.state.phase;
      setPhase(next);
      if (next === 'cleared' && !reported) {
        reported = true;
        if (level + 1 === LEVELS.length) {
          setDone(true);
          onCompleteRef.current?.();
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    // Tastene lyttes på hele vinduet, men bare mens du faktisk løper
    const playing = () =>
      current.state.phase === 'running' || current.state.phase === 'dead';
    // Mellomrom eller Enter starter fra menyen, men bare når spillet er synlig
    const visible = () => {
      const rect = root.current?.getBoundingClientRect();
      return !!rect && rect.bottom > 0 && rect.top < window.innerHeight;
    };
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (!playing()) {
        // Står fokus på en knapp, lar vi knappen håndtere tasten selv
        const onButton =
          e.target instanceof HTMLElement && !!e.target.closest('button');
        if (down && !e.repeat && START.has(e.key) && visible() && !onButton) {
          e.preventDefault();
          startRef.current?.();
        }
        return;
      }
      if (LEFT.has(e.key)) current.input.left = down;
      else if (RIGHT.has(e.key)) current.input.right = down;
      else if (JUMP.has(e.key)) {
        if (down && !e.repeat) current.jump();
        if (!down) current.releaseJump();
      } else return;
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => onKey(e, true);
    const onKeyUp = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [level]);

  // Knappene under spillet: hold inne for å gå, slipp hopp tidlig for et kort hopp
  const press = (control: Control, down: boolean) => {
    const current = game.current;
    if (!current) return;
    if (control === 'jump') {
      if (down) current.jump();
      else current.releaseJump();
      return;
    }
    current.input[control] = down;
  };

  const controlProps = (control: Control) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      press(control, true);
    },
    onPointerUp: () => press(control, false),
    onPointerCancel: () => press(control, false),
    // Knappene skal ikke ta fokus, så mellomrom fortsatt starter spillet
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    tabIndex: -1,
  });

  const start = () => {
    if (phase === 'cleared') {
      setLevel((previous) => previous + 1);
      setPhase('ready');
      return;
    }
    game.current?.start();
    root.current?.scrollIntoView({ block: 'nearest' });
  };

  const restart = () => {
    setDone(false);
    setPhase('ready');
    setLevel(0);
  };

  startRef.current = done ? restart : start;

  const showOverlay = done || phase === 'ready' || phase === 'cleared';
  const title = done
    ? 'Abaku kom seg gjennom!'
    : phase === 'cleared'
      ? 'Nivået er klart!'
      : (LEVELS[level].name ?? `Nivå ${level + 1}`);

  return (
    <div ref={root} className={styles.game}>
      <div className={styles.dialog}>
        <div className={styles.status}>
          <strong>
            Nivå {level + 1}/{LEVELS.length}
          </strong>
          {LEVELS[level].name && <strong>{LEVELS[level].name}</strong>}
        </div>
        <p>
          {done
            ? 'Luken er fullført.'
            : '← → eller A/D for å løpe til siden, mellomrom eller ↑ for å hoppe. Hold inne for å hoppe lenger. Løp opp på veggen, så blir den det nye gulvet. På mobil bruker du knappene under spillet.'}
        </p>
      </div>

      <div className={styles.screen}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label={`AbaRun, nivå ${level + 1} av ${LEVELS.length}`}
        />
        {showOverlay && (
          <div className={styles.overlay} role="status">
            <strong className={styles.notice}>{title}</strong>
            <Button dark size="large" onPress={done ? restart : start}>
              {done
                ? 'Løp igjen'
                : phase === 'cleared'
                  ? 'Neste tunnel'
                  : 'Løp!'}
            </Button>
          </div>
        )}
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.control}
          aria-label="Gå til venstre"
          {...controlProps('left')}
        >
          ←
        </button>
        <button
          type="button"
          className={`${styles.control} ${styles.jump}`}
          {...controlProps('jump')}
        >
          Hopp
        </button>
        <button
          type="button"
          className={styles.control}
          aria-label="Gå til høyre"
          {...controlProps('right')}
        >
          →
        </button>
      </div>
    </div>
  );
};

export default AbaRun;
