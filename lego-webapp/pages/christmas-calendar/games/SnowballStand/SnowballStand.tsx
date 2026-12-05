import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import styles from './SnowballStand.module.css';
import { HEARTS, HEIGHT, LEVELS, WIDTH, createGame } from './game';
import { createRenderer } from './render';
import type { Game } from './game';
import type { PointerEvent } from 'react';

const MAX_DT = 0.05;
const END_DELAY = 0.8;

const HINTS = [
  'Trykk der du vil kaste. Treff blinkene, spar pingvinene og sikt forbi steinblokka!',
  'Frosne blinker må treffes to ganger. Nå sklir pingvinene forbi også!',
  'Gullblinkene snur seg. Kast slik at snøballen lander mens blinken vender mot deg!',
];

type Result = 'cleared' | 'time' | 'hearts';

const NOTICES: Record<Result, string> = {
  cleared: 'Nivået er klart!',
  time: 'Tiden gikk ut!',
  hearts: 'Ingen liv igjen!',
};

const LABELS: Record<Result, string> = {
  cleared: 'Neste nivå',
  time: 'Prøv igjen',
  hearts: 'Start på nytt',
};

type Hud = { playing: boolean; score: number };

type Props = {
  onComplete?: () => void;
};

const SnowballStand = ({ onComplete }: Props) => {
  const [level, setLevel] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [hearts, setHearts] = useState(HEARTS);
  const [result, setResult] = useState<Result | null>(null);
  const [done, setDone] = useState(false);
  const [hud, setHud] = useState<Hud>({ playing: false, score: 0 });

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const config = LEVELS[level];
    const current = createGame(config, hearts);
    const renderer = createRenderer(
      ctx,
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    game.current = current;
    let frame = 0;
    let last = performance.now();
    let over = 0;
    let finished = false;

    const finish = () => {
      finished = true;
      const { status, hearts: left } = current.state;
      if (status === 'won' && level + 1 === LEVELS.length) {
        setDone(true);
        onCompleteRef.current?.();
        return;
      }
      if (left === 0) {
        setResult('hearts');
        setHearts(HEARTS);
        setLevel(0);
        setAttempt((previous) => previous + 1);
        return;
      }
      setHearts(left);
      if (status === 'lost') {
        setResult('time');
        setAttempt((previous) => previous + 1);
        return;
      }
      setResult('cleared');
      setLevel(level + 1);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT);
      last = now;
      current.step(dt);
      renderer.draw(current.state, config, dt);

      const { status, score } = current.state;
      const playing = status !== 'ready';
      over = status === 'won' || status === 'lost' ? over + dt : 0;
      if (over > END_DELAY && !finished) finish();
      setHud((previous) =>
        previous.playing === playing && previous.score === score
          ? previous
          : { playing, score },
      );
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [level, attempt, hearts]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    game.current?.throwAt(
      ((e.clientX - rect.left) * WIDTH) / rect.width,
      ((e.clientY - rect.top) * HEIGHT) / rect.height,
    );
  };

  const start = () => {
    game.current?.start();
    root.current?.scrollIntoView({ block: 'nearest' });
  };

  const restart = () => {
    setDone(false);
    setResult(null);
    setHearts(HEARTS);
    setLevel(0);
    setAttempt((previous) => previous + 1);
  };

  const title = done
    ? 'Du klarte det!'
    : result
      ? NOTICES[result]
      : 'Snøballbua';

  return (
    <div ref={root} className={styles.game}>
      <div className={styles.dialog}>
        <div className={styles.status}>
          <strong>
            Nivå {level + 1}/{LEVELS.length}
          </strong>
          <strong>
            {hud.score}/{LEVELS[level].goal} poeng
          </strong>
        </div>
        <p>{done ? 'Luken er fullført.' : HINTS[level]}</p>
      </div>

      <div className={styles.stall}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label={`Snøballbua, nivå ${level + 1} av ${LEVELS.length}`}
          onPointerDown={onPointerDown}
        />
        {(done || !hud.playing) && (
          <div className={styles.overlay} role="status">
            <strong className={styles.notice}>{title}</strong>
            {done ? (
              <Button dark size="large" onPress={restart}>
                Spill igjen
              </Button>
            ) : (
              <Button dark size="large" onPress={start}>
                {result ? LABELS[result] : 'Start'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SnowballStand;
