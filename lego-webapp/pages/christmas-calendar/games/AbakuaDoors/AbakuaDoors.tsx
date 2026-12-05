import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { useEffect, useRef, useState } from 'react';
import { Sprite, abakuaRows } from '../AbakuaHappy/abakuaRooms';
import { ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import styles from './AbakuaDoors.module.css';
import type { KeyboardEvent, ReactNode } from 'react';

// Abakua with pupils in the middle of the eyes, looking at the player
const PUPILS: [number, number][] = [
  [6, 4],
  [7, 4],
  [6, 11],
  [7, 11],
];
const COW_ROWS = ABAKU_ROWS.map((row, r) =>
  row
    .split('')
    .map((ch, c) =>
      PUPILS.some(([pr, pc]) => pr === r && pc === c) ? 'K' : ch,
    )
    .join(''),
);

type Props = {
  onComplete?: () => void;
};

type Phase = 'show' | 'closing' | 'shuffling' | 'guess' | 'offer' | 'result';

const randomInt = (n: number) => Math.floor(Math.random() * n);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

type Round = {
  doors: number;
  swaps: number;
  speed: number; // ms per swap
  sneak: boolean; // Abakua sneaks to a neighbouring door once while shuffling
  peeks: number; // a random door opens for a moment
  eyes: number; // Abakua peeks out of her door
  rows: number; // 1 = all doors on the floor, 2 = two rows
};

const ROUNDS: Round[] = [
  { doors: 3, swaps: 6, speed: 350, sneak: false, peeks: 0, eyes: 0, rows: 1 },
  { doors: 5, swaps: 10, speed: 208, sneak: true, peeks: 0, eyes: 1, rows: 1 },
  { doors: 8, swaps: 16, speed: 155, sneak: true, peeks: 1, eyes: 2, rows: 2 },
];

// Everything that can happen while the doors are being shuffled
type ShuffleEvent = 'swap' | 'sneak' | 'peek' | 'eyes';

const makePlan = ({ swaps, sneak, peeks, eyes }: Round) => {
  const plan: ShuffleEvent[] = Array(swaps).fill('swap');
  const insert = (event: ShuffleEvent, min: number, max: number) =>
    plan.splice(min + randomInt(Math.max(1, max - min + 1)), 0, event);
  if (sneak) insert('sneak', Math.floor(swaps * 0.3), Math.floor(swaps * 0.6));
  // Peeks come after the sneak, so they actually help you
  const after = Math.max(1, plan.indexOf('sneak') + 2);
  for (let i = 0; i < peeks; i++) insert('peek', after, plan.length - 2);
  for (let i = 0; i < eyes; i++) insert('eyes', 1, plan.length - 1);
  return plan;
};

const WIDTH = 160;
const MARGIN = 4;
const FLOOR = 78;
const SHELF = 51; // the upper row stands on a shelf when there are two rows
const TWO_ROW_SCALE = 0.62; // doors are drawn smaller to fit two rows
const DOOR_H = 40;
const LIFT = 14;
const RUNNER_SCALE = 0.55;
const REVEAL_DELAY = 700; // ms before the right door opens when you miss
const SUSPENSE_DELAY = 1100; // ms before Abakua pops up after you guessed
// Abakua's door is part of at least every 4th swap, so it never stands still
const COW_SWAP_EVERY = 4;

// In this round we open a wrong door and ask if you want to switch (Monty Hall)
const MONTY_ROUND = 0;
// In the last round we open two doors and let Abakua pop up a moment later
const FAKEOUT_ROUND = ROUNDS.length - 1;

// Where each slot is on screen. Slots fill the top row first, then the next.
const layout = ({ doors, rows }: Round) => {
  const cols = Math.ceil(doors / rows);
  const scale = rows === 2 ? TWO_ROW_SCALE : 1;
  const spacing = (WIDTH - 2 * MARGIN) / cols;
  const doorW = Math.min(28, (spacing * 0.78) / scale); // in door coordinates
  const bottoms = rows === 2 ? [SHELF, FLOOR] : [FLOOR];
  const place = (slot: number) => {
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    return {
      col,
      row,
      x: MARGIN + col * spacing + (spacing - doorW * scale) / 2,
      centerX: MARGIN + col * spacing + spacing / 2,
      bottom: bottoms[row],
    };
  };
  return { scale, doorW, place };
};

const AbakuaDoors = ({ onComplete }: Props) => {
  const [round, setRound] = useState(0);
  // positions[doorId] = which slot (left to right) that door is in right now
  const [positions, setPositions] = useState(() => range(ROUNDS[0].doors));
  const [cowDoor, setCowDoor] = useState(() => randomInt(ROUNDS[0].doors));
  const [phase, setPhase] = useState<Phase>('show');
  const [picked, setPicked] = useState<number | null>(null);
  const [lifted, setLifted] = useState<number | null>(null);
  // The wrong door we open for you, and whether you switched afterwards
  const [revealed, setRevealed] = useState<number | null>(null);
  const [switched, setSwitched] = useState<boolean | null>(null);
  // Hints while shuffling
  const [runner, setRunner] = useState<{
    x: number;
    y: number;
    moving: boolean;
  } | null>(null);
  const [peek, setPeek] = useState<number | null>(null);
  const [eyes, setEyes] = useState<number | null>(null);
  // When you miss, the right door opens a moment later
  const [revealCow, setRevealCow] = useState(false);
  // The empty extra door we open when you guessed right (fakeout)
  const [fakeDoor, setFakeDoor] = useState<number | null>(null);
  // Stats for the final message
  const [attempts, setAttempts] = useState(1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  // The shuffle runs in timeouts, so it reads the newest values from refs
  const positionsRef = useRef(positions);
  positionsRef.current = positions;
  const cowDoorRef = useRef(cowDoor);
  cowDoorRef.current = cowDoor;

  const config = ROUNDS[round];
  const isLastRound = round === ROUNDS.length - 1;
  const won = phase === 'result' && picked === cowDoor;
  // Two doors are open but Abakua hasn't shown herself yet
  const suspense = phase === 'result' && round === FAKEOUT_ROUND && !revealCow;
  const showWin = won && !suspense;

  const { scale, doorW, place } = layout(config);
  const cowScale = Math.min(1.5, (doorW - 4) / 16);

  const startRound = (index: number) => {
    const { doors } = ROUNDS[index];
    setRound(index);
    setPositions(range(doors));
    setCowDoor(randomInt(doors));
    setPicked(null);
    setLifted(null);
    setRevealed(null);
    setSwitched(null);
    setRunner(null);
    setPeek(null);
    setEyes(null);
    setRevealCow(false);
    setFakeDoor(null);
    setPhase('show');
  };

  // Give the player a moment to see the doors close before shuffling starts
  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = setTimeout(() => setPhase('shuffling'), 700);
    return () => clearTimeout(timer);
  }, [phase]);

  // Run the shuffle plan: swaps, plus the sneak / peek / eyes events
  useEffect(() => {
    if (phase !== 'shuffling') return;
    const config = ROUNDS[round];
    const { doors, speed } = config;
    const plan = makePlan(config);
    let sinceCow = 0; // swaps since Abakua's door last moved
    let timer: ReturnType<typeof setTimeout>;
    const later = (fn: () => void, ms: number) => {
      timer = setTimeout(fn, ms);
    };

    const step = (i: number) => {
      if (i === plan.length) {
        setLifted(null);
        setPhase('guess');
        return;
      }
      const next = () => step(i + 1);
      const event = plan[i];

      if (event === 'swap') {
        let a = randomInt(doors);
        let b = randomInt(doors - 1);
        if (b >= a) b++; // guarantees b !== a
        const cow = cowDoorRef.current;
        if (a !== cow && b !== cow && sinceCow >= COW_SWAP_EVERY - 1) {
          // Time to move Abakua's door. Randomly as the jumper or the other one
          if (Math.random() < 0.5) a = cow;
          else b = cow;
        }
        sinceCow = a === cow || b === cow ? 0 : sinceCow + 1;
        setPositions((prev) =>
          prev.map((slot, id) =>
            id === a ? prev[b] : id === b ? prev[a] : slot,
          ),
        );
        setLifted(a); // door a jumps over door b so the swap is easy to follow
        later(() => {
          setLifted(null);
          later(next, speed * 0.25);
        }, speed);
        return;
      }

      if (event === 'sneak') {
        // Abakua runs along the floor to the door next to hers
        const from = cowDoorRef.current;
        const slots = positionsRef.current;
        const grid = layout(config);
        const start = grid.place(slots[from]);
        // Only the doors right next to hers in the same row
        const neighbours = range(doors).filter((id) => {
          const p = grid.place(slots[id]);
          return p.row === start.row && Math.abs(p.col - start.col) === 1;
        });
        const to = neighbours[randomInt(neighbours.length)];
        const end = grid.place(slots[to]);
        const runMs = Math.max(450, speed * 2.5);
        const y = start.bottom - 16 * RUNNER_SCALE * grid.scale + 1;
        setRunner({ x: start.centerX, y, moving: false });
        later(() => {
          setRunner({ x: end.centerX, y, moving: true });
          later(() => {
            setCowDoor(to);
            setRunner(null);
            later(next, speed * 0.5);
          }, runMs);
        }, 40);
        return;
      }

      if (event === 'peek') {
        setPeek(randomInt(doors));
        later(() => {
          setPeek(null);
          later(next, speed * 0.5);
        }, speed * 3);
        return;
      }

      // eyes
      setEyes(cowDoorRef.current);
      later(() => {
        setEyes(null);
        later(next, speed * 0.4);
      }, speed * 2.5);
    };

    later(() => step(0), 300);
    return () => clearTimeout(timer);
  }, [phase, round]);

  // After a guess, wait a little and then show where Abakua was.
  // In the normal rounds this only happens when you miss.
  useEffect(() => {
    if (phase !== 'result') return;
    const fakeout = round === FAKEOUT_ROUND;
    if (!fakeout && picked === cowDoor) return;
    const timer = setTimeout(
      () => setRevealCow(true),
      fakeout ? SUSPENSE_DELAY : REVEAL_DELAY,
    );
    return () => clearTimeout(timer);
  }, [phase, picked, cowDoor, round]);

  const finish = (id: number) => {
    setPicked(id);
    if (round === FAKEOUT_ROUND) {
      // Fakeout: we always open two doors, yours and one more. If you were
      // right, the other one is a random empty door, so you can't tell yet.
      const others = range(config.doors).filter((door) => door !== id);
      setFakeDoor(id === cowDoor ? others[randomInt(others.length)] : null);
    }
    setPhase('result');
    if (id === cowDoor && isLastRound) onCompleteRef.current?.();
  };

  // The door you can switch to: not your pick and not the one we opened
  const otherDoor = range(config.doors).find(
    (id) => id !== picked && id !== revealed,
  );

  const decide = (wantsSwitch: boolean) => {
    if (phase !== 'offer' || picked === null || otherDoor === undefined) return;
    setSwitched(wantsSwitch);
    finish(wantsSwitch ? otherDoor : picked);
  };

  const guess = (id: number) => {
    if (phase === 'offer') {
      // Clicking a door also works: your own door keeps, the other one switches
      if (id === picked) decide(false);
      else if (id === otherDoor) decide(true);
      return;
    }
    if (phase !== 'guess') return;
    if (round !== MONTY_ROUND) {
      finish(id);
      return;
    }
    // Open a wrong door that the player did not pick
    const wrong = range(config.doors).filter(
      (door) => door !== id && door !== cowDoor,
    );
    setPicked(id);
    setRevealed(wrong[randomInt(wrong.length)]);
    setPhase('offer');
  };

  const isOpen = (id: number) => {
    if (phase === 'show') return id === cowDoor;
    if (phase === 'offer') return id === revealed;
    if (phase === 'shuffling') return id === peek;
    if (phase === 'result' && round === FAKEOUT_ROUND)
      return id === picked || id === cowDoor || id === fakeDoor;
    if (phase === 'result')
      return (
        id === picked ||
        id === revealed ||
        (id === cowDoor && (won || revealCow))
      );
    return false;
  };

  const cowRows = phase === 'result' ? abakuaRows(won, false, false) : COW_ROWS;

  const message = (() => {
    switch (phase) {
      case 'show':
        return `Runde ${round + 1}: Abakua gjemmer seg bak en av ${config.doors} dører. Følg godt med!`;
      case 'closing':
      case 'shuffling':
        return 'Dørene stokkes ...';
      case 'guess':
        return 'Hvor er Abakua? Trykk på en dør.';
      case 'offer':
        return 'Abakua er ikke bak den åpne døra! Vil du beholde valget ditt, eller bytte til den andre døra?';
      case 'result':
        if (suspense) return 'Hmm ... hvor er Abakua?';
        if (switched === true)
          return won
            ? 'Riktig! Det lønte seg å bytte.'
            : 'Feil dør! Abakua var bak den du valgte først. Tilbake til runde 1.';
        if (switched === false)
          return won
            ? 'Riktig! Du holdt på valget ditt, og det lønte seg.'
            : 'Feil dør! Du skulle ha byttet. Tilbake til runde 1.';
        if (!won)
          return config.sneak
            ? 'Feil dør! Følg med på gulvet, Abakua kan snike seg til en annen dør. Tilbake til runde 1.'
            : 'Feil dør! Abakua gjemte seg et annet sted. Tilbake til runde 1.';
        if (!isLastRound) return 'Riktig! Du fant Abakua.';
        return `Du fant Abakua i alle rundene på ${attempts}. forsøk! Luken er fullført.`;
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
                (i < round || (i === round && showWin)) && styles.dotDone,
                i === round && !showWin && styles.dotActive,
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
        {config.rows === 2 && <Shelf />}

        {positions.map((slot, id) => {
          const showCow = id === cowDoor && runner === null && !suspense;
          const spot = place(slot);
          const x = spot.x;
          const y = spot.bottom - (DOOR_H + (lifted === id ? LIFT : 0)) * scale;
          const clickable =
            phase === 'guess' || (phase === 'offer' && id !== revealed);
          return (
            <g
              key={id}
              className={cx(styles.door, clickable && styles.clickable)}
              style={{
                transform: `translate(${x}px, ${y}px) scale(${scale})`,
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
                frame={
                  (phase === 'result' || phase === 'offer') && id === picked
                    ? '#f2c94c'
                    : phase === 'result' && revealCow && id === cowDoor
                      ? '#5bd16b'
                      : undefined
                }
                eyes={eyes === id}
                reveal={
                  phase === 'result' &&
                  round !== FAKEOUT_ROUND &&
                  !won &&
                  id === cowDoor
                }
              >
                {showCow && (
                  <g className={showWin ? styles.hop : undefined}>
                    <g
                      className={
                        round === FAKEOUT_ROUND && phase === 'result'
                          ? styles.popUp
                          : undefined
                      }
                    >
                      <Sprite
                        rows={cowRows}
                        x={(doorW - 16 * cowScale) / 2}
                        y={DOOR_H - 16 * cowScale}
                        s={cowScale}
                      />
                    </g>
                  </g>
                )}
              </Door>
            </g>
          );
        })}

        {runner && (
          <g
            style={{
              transform: `translate(${runner.x - 8 * RUNNER_SCALE * scale}px, ${
                runner.y
              }px) scale(${scale})`,
              transition: runner.moving
                ? `transform ${Math.max(450, config.speed * 2.5)}ms linear`
                : undefined,
            }}
          >
            <g className={styles.run}>
              <Sprite rows={COW_ROWS} x={0} y={0} s={RUNNER_SCALE} />
            </g>
          </g>
        )}
      </svg>

      <div className={styles.message} aria-live="polite">
        {message}
      </div>

      <div className={styles.controls}>
        {phase === 'show' && (
          <Button onPress={() => setPhase('closing')}>Start</Button>
        )}
        {phase === 'offer' && (
          <>
            <Button onPress={() => decide(false)}>Behold valget</Button>
            <Button onPress={() => decide(true)}>Bytt dør</Button>
          </>
        )}
        {phase === 'result' && !suspense && !won && (
          <Button
            onPress={() => {
              setAttempts((a) => a + 1);
              startRound(0);
            }}
          >
            Start på nytt
          </Button>
        )}
        {phase === 'result' && !suspense && won && !isLastRound && (
          <Button onPress={() => startRound(round + 1)}>Neste runde</Button>
        )}
        {phase === 'result' && !suspense && won && isLastRound && (
          <Button
            onPress={() => {
              setAttempts(1);
              startRound(0);
            }}
          >
            Spill igjen
          </Button>
        )}
      </div>
    </div>
  );
};

const Door = ({
  w,
  open,
  frame,
  eyes,
  reveal,
  children,
}: {
  w: number;
  open: boolean;
  frame?: string;
  eyes: boolean;
  reveal: boolean;
  children: ReactNode;
}) => {
  const mid = w / 2;
  return (
    <>
      {/* frame */}
      <rect x={0} y={0} width={w} height={DOOR_H} fill={frame ?? '#5c3b23'} />
      {open ? (
        <g className={reveal ? styles.reveal : undefined}>
          <rect x={2} y={2} width={w - 4} height={DOOR_H - 2} fill="#2a1d14" />
          {children}
          {/* door leaf swung open, seen from the side */}
          <rect x={-3} y={1} width={3} height={DOOR_H - 1} fill="#8b5e3c" />
        </g>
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
          {eyes && (
            // Abakua peeks out through a crack in the door
            <g>
              <rect
                x={w - 4}
                y={2}
                width={2}
                height={DOOR_H - 2}
                fill="#2a1d14"
              />
              <rect x={w - 4} y={14} width={2} height={2} fill="#ffffff" />
              <rect x={w - 1} y={14} width={2} height={2} fill="#ffffff" />
              <rect x={w - 3} y={15} width={1} height={1} fill="#111111" />
              <rect x={w} y={15} width={1} height={1} fill="#111111" />
            </g>
          )}
        </>
      )}
    </>
  );
};

// A wooden shelf for the upper row of doors
const Shelf = () => (
  <>
    <rect x={0} y={SHELF} width={WIDTH} height={3} fill="#7f5539" />
    <rect x={0} y={SHELF + 3} width={WIDTH} height={1} fill="#5c3b23" />
    {[10, 50, 110, 150].map((x) => (
      <rect
        key={x}
        x={x - 1}
        y={SHELF + 4}
        width={2}
        height={4}
        fill="#5c3b23"
      />
    ))}
  </>
);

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
