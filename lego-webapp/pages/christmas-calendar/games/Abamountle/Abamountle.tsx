import { Button } from '@webkom/lego-bricks';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './Abamountle.module.css';
import {
  HEIGHT,
  PASS_AVERAGE,
  ROUNDS,
  WIDTH,
  accuracyComment,
  createGame,
} from './game';
import { RENDER_SCALE, createRenderer } from './render';
import type { Game, Phase, RoundResult } from './game';
import type { ChangeEvent, FormEvent, PointerEvent } from 'react';

const MAX_DT = 0.05;
const START_KEYS = new Set([' ', 'Enter']);

type Props = {
  onComplete?: () => void;
};

const averageAccuracy = (results: RoundResult[]) => {
  if (results.length === 0) return 0;
  const total = results.reduce((sum, r) => sum + r.accuracy, 0);
  return Math.round(total / results.length);
};

const Abamountle = ({ onComplete }: Props) => {
  const [roundIndex, setRoundIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUNDS[0].duration);
  const [guessText, setGuessText] = useState('');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [lastResult, setLastResult] = useState<RoundResult | null>(null);
  const [revealReady, setRevealReady] = useState(false);
  const [done, setDone] = useState<'won' | 'lost' | null>(null);
  const [dragging, setDragging] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const game = useRef<Game | undefined>(undefined);
  const draggingRef = useRef(false);
  const dragState = useRef<{
    pointerId: number;
    lastX: number;
    lastTime: number;
    vel: number;
  } | null>(null);
  const guessTextRef = useRef(guessText);
  guessTextRef.current = guessText;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const actionRef = useRef<(() => void) | undefined>(undefined);
  // Only the first round waits behind the intro; later rounds (and retries)
  // start dropping right away
  const autoStart = useRef(false);

  const currentRound = ROUNDS[roundIndex];

  const handleSubmitGuess = useCallback((timedOut = false) => {
    const current = game.current;
    if (!current || current.state.phase !== 'playing') return;
    const trimmed = guessTextRef.current.trim();
    const parsed =
      trimmed.length > 0 ? Math.max(0, Number.parseInt(trimmed, 10)) : null;
    const validGuess =
      parsed !== null && Number.isFinite(parsed) ? parsed : null;

    const result = current.submit(validGuess, timedOut);
    setPhase('reveal');
    setRevealReady(false);
    setLastResult(result);
    setResults((previous) => [...previous, result]);
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;

    const current = createGame(roundIndex);
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const renderer = createRenderer(ctx, reducedMotion);

    game.current = current;
    if (autoStart.current) {
      current.start();
      setPhase('playing');
    } else {
      setPhase('ready');
    }
    setRevealReady(false);
    setTimeLeft(ROUNDS[roundIndex].duration);
    setGuessText('');
    setLastResult(null);

    let frame = 0;
    let last = performance.now();
    let reportedTime = Math.ceil(ROUNDS[roundIndex].duration * 10);
    let reportedReveal = false;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT);
      last = now;

      current.step(dt, draggingRef.current, reducedMotion);
      renderer.draw(current.state, dt);

      if (current.state.phase === 'playing') {
        const nextTenths = Math.ceil(current.state.timeLeft * 10);
        if (nextTenths !== reportedTime) {
          reportedTime = nextTenths;
          setTimeLeft(current.state.timeLeft);
        }
        if (current.state.timeLeft <= 0) {
          handleSubmitGuess(true);
        }
      } else if (
        current.state.phase === 'reveal' &&
        !reportedReveal &&
        (reducedMotion || current.state.revealProgress >= 1)
      ) {
        reportedReveal = true;
        setRevealReady(true);
      }

      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);

    const visible = () => {
      const rect = root.current?.getBoundingClientRect();
      return !!rect && rect.bottom > 0 && rect.top < window.innerHeight;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!visible()) return;
      const activeEl = document.activeElement;
      const onInput = activeEl === inputRef.current;
      const onButton =
        e.target instanceof HTMLElement && !!e.target.closest('button');

      if (current.state.phase !== 'playing') {
        const canTrigger =
          current.state.phase === 'ready' ||
          current.state.revealProgress >= 1 ||
          reducedMotion;
        if (canTrigger && !e.repeat && START_KEYS.has(e.key) && !onButton) {
          e.preventDefault();
          actionRef.current?.();
        }
        return;
      }

      if (onInput) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setGuessText((previous) =>
          previous.length < 3
            ? previous === '0'
              ? e.key
              : previous + e.key
            : previous,
        );
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setGuessText((previous) => previous.slice(0, -1));
      } else if (e.key === 'ArrowUp' || e.key === '+') {
        e.preventDefault();
        setGuessText((previous) => {
          const n = previous ? Number.parseInt(previous, 10) : 0;
          return String(Math.min(999, n + 1));
        });
      } else if (e.key === 'ArrowDown' || e.key === '-') {
        e.preventDefault();
        setGuessText((previous) => {
          const n = previous ? Number.parseInt(previous, 10) : 0;
          return String(Math.max(0, n - 1));
        });
      } else if (e.key === 'Enter' && guessTextRef.current.trim().length > 0) {
        e.preventDefault();
        handleSubmitGuess(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [roundIndex, attempt, handleSubmitGuess]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    dragState.current = {
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastTime: performance.now(),
      vel: 0,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dx = e.clientX - drag.lastX;
    const dt = Math.max(0.004, (now - drag.lastTime) / 1000);
    const deltaYaw = dx * 0.012;
    game.current?.rotateBy(deltaYaw);
    drag.vel = deltaYaw / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;
  };

  const endDrag = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    game.current?.fling(drag.vel * 0.35);
    dragState.current = null;
    draggingRef.current = false;
    setDragging(false);
  };

  const startRound = () => {
    game.current?.start();
    setPhase('playing');
    root.current?.scrollIntoView({ block: 'nearest' });
  };

  const advanceOrFinish = () => {
    if (roundIndex + 1 < ROUNDS.length) {
      autoStart.current = true;
      setRoundIndex((previous) => previous + 1);
      return;
    }
    const avg = averageAccuracy(results);
    const won = avg >= PASS_AVERAGE;
    setDone(won ? 'won' : 'lost');
    if (won) {
      onCompleteRef.current?.();
    }
  };

  const restart = () => {
    autoStart.current = true;
    setDone(null);
    setResults([]);
    setLastResult(null);
    setRoundIndex(0);
    setAttempt((previous) => previous + 1);
  };

  actionRef.current = done
    ? restart
    : phase === 'ready'
      ? startRound
      : advanceOrFinish;

  const adjustGuess = (delta: number) => {
    setGuessText((previous) => {
      const n = previous ? Number.parseInt(previous, 10) : 0;
      return String(Math.max(0, Math.min(999, n + delta)));
    });
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
    setGuessText(digits);
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (guessText.trim().length > 0) {
      handleSubmitGuess(false);
    }
  };

  const avg = averageAccuracy(results);
  const timerPct = Math.max(
    0,
    Math.min(100, (timeLeft / currentRound.duration) * 100),
  );
  const secondsDisplay = `:${String(Math.ceil(timeLeft)).padStart(2, '0')}`;
  // Reveal feedback lives in the dialog/controls so the glass stays visible
  const showOverlay = done !== null || phase === 'ready';

  const overlayTitle =
    done === 'won'
      ? `Du klarte det! (${avg} % snitt)`
      : done === 'lost'
        ? `Nesten! (${avg} % snitt)`
        : 'Gjett antallet!';

  return (
    <div ref={root} className={styles.game}>
      <div className={styles.dialog}>
        <div className={styles.status}>
          <strong>
            Runde {roundIndex + 1}/{ROUNDS.length}
          </strong>
          <strong>
            {results.length > 0
              ? `Snitt: ${avg} % (krav ${PASS_AVERAGE} %)`
              : `Krav: ${PASS_AVERAGE} % snitt`}
          </strong>
        </div>
        <p>
          {done === 'won'
            ? 'Luken er fullført! Solid øyemål.'
            : done === 'lost'
              ? `Du trenger minst ${PASS_AVERAGE} % presisjon i snitt for å åpne luken.`
              : phase === 'reveal' && lastResult
                ? `Fasit: ${lastResult.actual} ${currentRound.unit}. Ditt gjett: ${lastResult.guess ?? 'ingen'} (${lastResult.accuracy} %). ${accuracyComment(lastResult)}`
                : currentRound.hint}
        </p>
      </div>

      <div className={styles.stage}>
        <canvas
          ref={canvas}
          className={`${styles.canvas} ${dragging ? styles.dragging : ''}`}
          width={WIDTH * RENDER_SCALE}
          height={HEIGHT * RENDER_SCALE}
          role="img"
          aria-label={`Abamountle, runde ${roundIndex + 1} av ${ROUNDS.length}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />

        {showOverlay && (
          <div className={styles.overlay} role="status">
            <div className={styles.notice}>
              <strong>{overlayTitle}</strong>
              {done !== null ? (
                <div className={styles.summaryList}>
                  {results.map((r) => (
                    <div key={r.roundIndex} className={styles.summaryRow}>
                      <span>
                        R{r.roundIndex + 1}: {ROUNDS[r.roundIndex].unit}
                      </span>
                      <span>
                        {r.guess ?? '–'} / {r.actual} ({r.accuracy} %)
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  {ROUNDS.length} runder, {ROUNDS.length} forskjellige glass. Se
                  tingene falle oppi, dra for å snu glasset, og gjett hvor mange
                  det er før tiden renner ut. Du trenger {PASS_AVERAGE} %
                  presisjon i snitt.
                </p>
              )}
            </div>

            {done !== null ? (
              <Button dark size="large" onPress={restart}>
                Prøv igjen
              </Button>
            ) : (
              <Button dark size="large" onPress={startRound}>
                Start
              </Button>
            )}
          </div>
        )}
      </div>

      <div className={styles.timerRow}>
        <div
          className={styles.timerTrack}
          role="progressbar"
          aria-valuenow={Math.ceil(timeLeft)}
          aria-valuemin={0}
          aria-valuemax={currentRound.duration}
          aria-label="Gjenværende tid"
        >
          <div
            className={`${styles.timerFill} ${timeLeft <= 5 ? styles.timerLow : ''}`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
        <span className={styles.timerText}>{secondsDisplay}</span>
      </div>

      <form className={styles.controls} onSubmit={onFormSubmit}>
        <label htmlFor="abamountle-guess" className={styles.prompt}>
          Hvor mange?
        </label>
        <div className={styles.stepper}>
          <button
            type="button"
            className={styles.stepButton}
            aria-label="Én mindre"
            disabled={phase !== 'playing'}
            onClick={() => adjustGuess(-1)}
          >
            −
          </button>
          <input
            ref={inputRef}
            id="abamountle-guess"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            placeholder="0"
            value={guessText}
            disabled={phase !== 'playing'}
            className={styles.guessInput}
            onChange={onInputChange}
          />
          <button
            type="button"
            className={styles.stepButton}
            aria-label="Én mer"
            disabled={phase !== 'playing'}
            onClick={() => adjustGuess(1)}
          >
            +
          </button>
        </div>
        {phase === 'reveal' && done === null ? (
          <button
            type="button"
            className={styles.submitButton}
            disabled={!revealReady}
            onClick={advanceOrFinish}
          >
            {roundIndex + 1 < ROUNDS.length ? 'Neste runde →' : 'Se resultat'}
          </button>
        ) : (
          <button
            type="submit"
            className={styles.submitButton}
            disabled={phase !== 'playing' || guessText.trim().length === 0}
          >
            Gjett ↵
          </button>
        )}
      </form>
    </div>
  );
};

export default Abamountle;
