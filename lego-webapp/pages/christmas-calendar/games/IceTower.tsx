import { Button, Icon } from '@webkom/lego-bricks';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './IceTower.module.css';
import { FLOORS, move, stairsOpen } from './iceTower';
import { BOULDER, TRAINER, tileBackground } from './iceTowerSprites';
import type { Dir, FloorState } from './iceTower';
import type { CSSProperties, ReactNode } from 'react';

const STEP_MS = 110;
const FALL_MS = 700;
const CLEAR_MS = 600;

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

const HINTS = [
  'Isen er glatt! Du glir til du treffer noe. Finn veien til trappen.',
  'Trappen tiner når all den tynne isen er knust. Tråkk på hver flis én gang – tråkker du to ganger, faller du ned en etasje!',
  'Bruk STYRKE for å dytte steinblokker, og fyll hullet for å komme videre.',
];

const DPAD: [Dir, ReactNode, string][] = [
  ['up', <ChevronUp key="up" />, 'Opp'],
  ['left', <ChevronLeft key="left" />, 'Venstre'],
  ['right', <ChevronRight key="right" />, 'Høyre'],
  ['down', <ChevronDown key="down" />, 'Ned'],
];

type Props = {
  onComplete?: () => void;
};

const IceTower = ({ onComplete }: Props) => {
  const [floorIndex, setFloorIndex] = useState(0);
  const floor = FLOORS[floorIndex];
  const [state, setState] = useState<FloorState>(floor.start);
  const [duration, setDuration] = useState(0);
  const [falling, setFalling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const busyUntil = useRef(0);
  const timeout = useRef<number>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => () => clearTimeout(timeout.current), []);

  const later = (ms: number, fn: () => void) => {
    busyUntil.current = Date.now() + ms;
    timeout.current = window.setTimeout(fn, ms);
  };

  const loadFloor = (index: number) => {
    setFloorIndex(index);
    setState(FLOORS[index].start);
    setDuration(0);
    setFalling(false);
    setNotice(null);
  };

  const tryMove = (dir: Dir) => {
    if (done || Date.now() < busyUntil.current) return;
    const result = move(floor, state, dir);
    if (!result) {
      setState({ ...state, facing: dir });
      return;
    }
    const ms = result.steps * STEP_MS;
    busyUntil.current = Date.now() + ms;
    setDuration(ms);
    setState(result.state);
    setNotice(null);

    if (result.fell) {
      later(ms, () => {
        setFalling(true);
        later(FALL_MS, () => {
          loadFloor(Math.max(floorIndex - 1, 0));
          setNotice(
            floorIndex > 0
              ? 'Isen brast! Du falt ned til etasjen under.'
              : 'Isen brast! Du må starte på nytt.',
          );
        });
      });
    } else if (result.won) {
      later(ms + CLEAR_MS, () => {
        if (floorIndex + 1 < FLOORS.length) {
          loadFloor(floorIndex + 1);
        } else {
          setDone(true);
          onCompleteRef.current?.();
        }
      });
    }
  };

  const restart = () => {
    if (done || Date.now() < busyUntil.current) return;
    loadFloor(floorIndex);
  };

  const actions = useRef({ tryMove, restart });
  actions.current = { tryMove, restart };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (KEYS[key]) {
        e.preventDefault();
        actions.current.tryMove(KEYS[key]);
      } else if (key === 'r') {
        actions.current.restart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const open = stairsOpen(state.tiles);
  const at = (i: number): CSSProperties => ({
    width: `${100 / floor.width}%`,
    height: `${100 / floor.height}%`,
    transform: `translate(${(i % floor.width) * 100}%, ${Math.floor(i / floor.width) * 100}%)`,
    transitionDuration: `${duration}ms`,
  });

  const message = done
    ? 'Du klarte det! Luken er fullført.'
    : falling
      ? 'Å nei! Isen sprekker…'
      : (notice ?? HINTS[floorIndex]);

  return (
    <div className={styles.game}>
      <div className={styles.dialog}>
        <strong>
          Etasje {floorIndex + 1}/{FLOORS.length}
        </strong>
        <p>{message}</p>
      </div>

      <div
        className={styles.board}
        style={{
          gridTemplateColumns: `repeat(${floor.width}, 1fr)`,
          aspectRatio: `${floor.width} / ${floor.height}`,
        }}
        role="img"
        aria-label={`Isgåte, etasje ${floorIndex + 1} av ${FLOORS.length}`}
      >
        {state.tiles.map((tile, i) => (
          <div
            key={i}
            className={styles.tile}
            style={{ backgroundImage: tileBackground(tile, open) }}
          />
        ))}
        {state.boulders.map(
          (b, i) =>
            b >= 0 && (
              <div
                key={i}
                className={styles.piece}
                style={{ ...at(b), backgroundImage: BOULDER }}
              />
            ),
        )}
        <div className={styles.piece} style={at(state.player)}>
          <div
            className={`${styles.trainer} ${falling ? styles.falling : ''}`}
            style={{
              backgroundImage:
                TRAINER[state.facing === 'left' ? 'right' : state.facing],
              transform: state.facing === 'left' ? 'scaleX(-1)' : undefined,
            }}
          />
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.dpad}>
          {DPAD.map(([dir, icon, label]) => (
            <button
              key={dir}
              type="button"
              className={`${styles.dpadButton} ${styles[dir]}`}
              aria-label={label}
              onClick={() => tryMove(dir)}
            >
              <Icon iconNode={icon} size={28} />
            </button>
          ))}
        </div>
        <Button onPress={restart} disabled={done}>
          <Icon iconNode={<RotateCcw />} size={18} />
          Start på nytt
        </Button>
      </div>
    </div>
  );
};

export default IceTower;
