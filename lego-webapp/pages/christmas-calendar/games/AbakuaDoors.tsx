import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { useEffect, useRef, useState } from 'react';
import styles from './AbakuaDoors.module.css';
import { Sprite, abakuaRows } from './abakuaRooms';
import { ABAKU_ROWS } from './iceTowerSprites';
import type { KeyboardEvent } from 'react';

type Props = {
  onComplete?: () => void;
};

type Phase = 'show' | 'closing' | 'shuffling' | 'guess' | 'result';

type Round = {
  doors: number;
  swaps: number;
  speed: number; // ms per swap
};

const ROUNDS: Round[] = [
  { doors: 3, swaps: 6, speed: 350 },
  { doors: 5, swaps: 10, speed: 208 },
  { doors: 8, swaps: 16, speed: 133 },
];

const WIDTH = 160;
const MARGIN = 4;
const FLOOR = 78;
const DOOR_H = 40;
const LIFT = 14;

const randomInt = (n: number) => Math.floor(Math.random() * n);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const AbakuaDoors = ({ onComplete }: Props) => {
  const [round, setRound] = useState(0);
  // positions[doorId] = which slot (left to right) that door is in right now
  const [positions, setPositions] = useState(() => range(ROUNDS[0].doors));
  const [cowDoor, setCowDoor] = useState(() => randomInt(ROUNDS[0].doors));
  const [phase, setPhase] = useState<Phase>('show');
  const [picked, setPicked] = useState<number | null>(null);
  const [lifted, setLifted] = useState<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const config = ROUNDS[round];
  const isLastRound = round === ROUNDS.length - 1;
  const won = phase === 'result' && picked === cowDoor;

  const spacing = (WIDTH - 2 * MARGIN) / config.doors;
  const doorW = Math.min(28, spacing * 0.78);
  const cowScale = Math.min(1.5, (doorW - 4) / 16);

  const startRound = (index: number) => {
    const { doors } = ROUNDS[index];
    setRound(index);
    setPositions(range(doors));
    setCowDoor(randomInt(doors));
    setPicked(null);
    setLifted(null);
    setPhase('show');
  };

  // Give the player a moment to see the doors close before shuffling starts
  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = setTimeout(() => setPhase('shuffling'), 700);
    return () => clearTimeout(timer);
  }, [phase]);

  // Swap two random doors, `swaps` times, then let the player guess
  useEffect(() => {
    if (phase !== 'shuffling') return;
    const { doors, swaps, speed } = ROUNDS[round];
    let done = 0;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      if (done === swaps) {
        setLifted(null);
        setPhase('guess');
        return;
      }
      const a = randomInt(doors);
      let b = randomInt(doors - 1);
      if (b >= a) b++; // guarantees b !== a

      setPositions((prev) =>
        prev.map((slot, id) => (id === a ? prev[b] : id === b ? prev[a] : slot)),
      );
      setLifted(a); // door a jumps over door b so the swap is easy to follow
      done++;

      timer = setTimeout(() => {
        setLifted(null);
        timer = setTimeout(step, speed * 0.25);
      }, speed);
    };

    timer = setTimeout(step, 300);
    return () => clearTimeout(timer);
  }, [phase, round]);

  const guess = (id: number) => {
    if (phase !== 'guess') return;
    setPicked(id);
    setPhase('result');
    if (id === cowDoor && isLastRound) onCompleteRef.current?.();
  };

  const isOpen = (id: number) => {
    if (phase === 'show') return id === cowDoor;
    if (phase === 'result') return id === picked || id === cowDoor;
    return false;
  };

  const cowRows =
    phase === 'result' ? abakuaRows(won, false, false) : ABAKU_ROWS;

  const message = (() => {
    switch (phase) {
      case 'show':
        return `Runde ${round + 1}: Abakua gjemmer seg bak en av ${config.doors} dører. Følg godt med!`;
      case 'closing':
      case 'shuffling':
        return 'Dørene stokkes ...';
      case 'guess':
        return 'Hvor er Abakua? Trykk på en dør.';
      case 'result':
        if (!won)
          return 'Feil dør! Abakua gjemte seg et annet sted. Tilbake til runde 1.';
        return isLastRound
          ? 'Du fant Abakua i alle rundene! Luken er fullført.'
          : 'Riktig! Du fant Abakua.';
    }
  })();

  return (
    <div className={styles.game}>
      <div className={styles.header}>
        <strong>
          Runde {round + 1} / {ROUNDS.length}
        </strong>
        <div className={styles.dots}>
          {ROUNDS.map((_, i) => (
            <span
              key={i}
              className={cx(
                styles.dot,
                (i < round || (i === round && won)) && styles.dotDone,
                i === round && !won && styles.dotActive,
              )}
            />
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} 100`}
        className={styles.scene}
        shapeRendering="crispEdges"
      >
        <Background />

        {positions.map((slot, id) => {
          const x = MARGIN + slot * spacing + (spacing - doorW) / 2;
          const y = FLOOR - DOOR_H - (lifted === id ? LIFT : 0);
          const clickable = phase === 'guess';
          return (
            <g
              key={id}
              className={cx(styles.door, clickable && styles.clickable)}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                transition: `transform ${config.speed}ms ease-in-out`,
              }}
              role={clickable ? 'button' : undefined}
              tabIndex={clickable ? 0 : undefined}
              aria-label={clickable ? `Dør ${slot + 1}` : undefined}
              onClick={() => guess(id)}
              onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  guess(id);
                }
              }}
            >
              <Door
                w={doorW}
                open={isOpen(id)}
                picked={phase === 'result' && id === picked}
              >
                {id === cowDoor && (
                  <g className={won ? styles.hop : undefined}>
                    <Sprite
                      rows={cowRows}
                      x={(doorW - 16 * cowScale) / 2}
                      y={DOOR_H - 16 * cowScale}
                      s={cowScale}
                    />
                  </g>
                )}
              </Door>
            </g>
          );
        })}
      </svg>

      <div className={styles.message} aria-live="polite">
        {message}
      </div>

      <div className={styles.controls}>
        {phase === 'show' && (
          <Button onPress={() => setPhase('closing')}>Start</Button>
        )}
        {phase === 'result' && !won && (
          <Button onPress={() => startRound(0)}>Start på nytt</Button>
        )}
        {phase === 'result' && won && !isLastRound && (
          <Button onPress={() => startRound(round + 1)}>Neste runde</Button>
        )}
        {phase === 'result' && won && isLastRound && (
          <Button onPress={() => startRound(0)}>Spill igjen</Button>
        )}
      </div>
    </div>
  );
};

const Door = ({
  w,
  open,
  picked,
  children,
}: {
  w: number;
  open: boolean;
  picked: boolean;
  children: React.ReactNode;
}) => {
  const mid = w / 2;
  return (
    <>
      {/* frame */}
      <rect
        x={0}
        y={0}
        width={w}
        height={DOOR_H}
        fill={picked ? '#f2c94c' : '#5c3b23'}
      />
      {open ? (
        <>
          <rect x={2} y={2} width={w - 4} height={DOOR_H - 2} fill="#2a1d14" />
          {children}
          {/* door leaf swung open, seen from the side */}
          <rect x={-3} y={1} width={3} height={DOOR_H - 1} fill="#8b5e3c" />
        </>
      ) : (
        <>
          <rect x={2} y={2} width={w - 4} height={DOOR_H - 2} fill="#8b5e3c" />
          <rect x={4} y={5} width={w - 8} height={13} fill="#a47148" />
          <rect x={4} y={21} width={w - 8} height={15} fill="#a47148" />
          <rect x={w - 6} y={19} width={2} height={2} fill="#f2c94c" />
          {/* little christmas wreath */}
          <rect x={mid - 2} y={8} width={4} height={4} fill="#1f7a3a" />
          <rect x={mid - 1} y={9} width={2} height={2} fill="#a47148" />
          <rect x={mid + 1} y={11} width={1} height={1} fill="#d1201b" />
        </>
      )}
    </>
  );
};

const Background = () => (
  <>
    {/* wall */}
    <rect x={0} y={0} width={WIDTH} height={FLOOR} fill="#d8ccb4" />
    {/* chalkboard */}
    <rect x={30} y={3} width={100} height={20} fill="#5c3b23" />
    <rect x={32} y={5} width={96} height={15} fill="#2f5d3a" />
    <text
      x={80}
      y={14.5}
      fill="#f2f2f2"
      fontSize={6}
      fontFamily="monospace"
      textAnchor="middle"
    >
      Finn Abakua!
    </text>
    <rect x={38} y={20} width={4} height={1} fill="#f2f2f2" />
    <rect x={46} y={20} width={3} height={1} fill="#f2c94c" />
    {/* floor */}
    <rect x={0} y={FLOOR} width={WIDTH} height={100 - FLOOR} fill="#7f5539" />
    {range(9).map((i) => (
      <rect
        key={`a${i}`}
        x={4 + i * 18}
        y={83}
        width={13}
        height={6}
        fill="#8e2b2b"
      />
    ))}
    {range(9).map((i) => (
      <rect
        key={`b${i}`}
        x={13 + i * 18}
        y={93}
        width={13}
        height={7}
        fill="#6e1f1f"
      />
    ))}
  </>
);

export default AbakuaDoors;
