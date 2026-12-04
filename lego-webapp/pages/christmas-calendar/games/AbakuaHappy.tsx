import { Button, Icon } from '@webkom/lego-bricks';
import cx from 'classnames';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from 'lucide-react';
import { useRef, useState } from 'react';
import styles from './AbakuaHappy.module.css';
import {
  ActContext,
  Hot,
  ITEMS,
  LOCKS,
  ROOMS,
  Sprite,
  abakuaRows,
} from './abakuaRooms';
import type { ItemId } from './abakuaRooms';

type Props = {
  onComplete?: () => void;
};

const AbakuaHappy = ({ onComplete }: Props) => {
  const [roomIndex, setRoomIndex] = useState(0);
  const [unlocked, setUnlocked] = useState(0);
  const [flags, setFlags] = useState<string[]>([]);
  const [inventory, setInventory] = useState<ItemId[]>([]);
  const [selected, setSelected] = useState<ItemId | null>(null);
  const [message, setMessage] = useState(ROOMS[0].intro);
  const [lock, setLock] = useState<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const room = ROOMS[roomIndex];
  const has = (flag: string) => flags.includes(flag);
  const solved = (index: number) => has(`solved:${index}`);
  const done = solved(ROOMS.length - 1);

  const act = (hotspot: string) => {
    if (done) return;
    const rule = room.rules.find(
      (r) =>
        r.hotspot === hotspot &&
        (r.item ? r.item === selected : selected === null) &&
        (r.needs ?? []).every(has) &&
        !(r.not ?? []).some(has),
    );
    if (!rule) {
      if (hotspot === 'abakua' && !selected) {
        setMessage(done ? 'Abakua er superglad!' : room.sad);
      } else {
        setMessage('Ingenting skjer.');
      }
      return;
    }
    if (rule.lock) {
      setMessage(rule.message);
      setLock(rule.lock);
      return;
    }
    const gained = rule.gain ?? [];
    setInventory((items) => [
      ...items.filter((item) => !(rule.consume && item === selected)),
      ...gained,
    ]);
    if (rule.item) setSelected(null);
    commit(
      [
        ...flags.filter((f) => !(rule.unset ?? []).includes(f)),
        ...(rule.set ?? []),
        ...gained.map((item) => `got:${item}`),
      ],
      rule.message,
      rule.solve,
    );
  };

  const commit = (next: string[], message: string, solve = false) => {
    const goal = room.goal;
    if (
      goal &&
      !solved(roomIndex) &&
      goal.needs.every((f) => next.includes(f))
    ) {
      next = [...next, ...(goal.set ?? [])];
      message = goal.message;
      solve = true;
    }
    if (solve) next = [...next, `solved:${roomIndex}`];
    setFlags(next);
    setMessage(message);
    if (!solve) return;
    setUnlocked((u) => Math.max(u, Math.min(roomIndex + 1, ROOMS.length - 1)));
    if (roomIndex === ROOMS.length - 1) {
      setMessage(`${message} Abakua er superglad! Luken er fullført.`);
      onCompleteRef.current?.();
    }
  };

  const goTo = (index: number) => {
    setRoomIndex(index);
    setSelected(null);
    setLock(null);
    setMessage(
      ROOMS[index].intro + (solved(index) ? '' : ` ${ROOMS[index].sad}`),
    );
  };

  const unlock = (code: string) => {
    if (!lock) return;
    if (code !== LOCKS[lock].code) {
      setMessage('Feil kode. Låsen rikker seg ikke.');
      return;
    }
    commit([...flags, ...LOCKS[lock].set], LOCKS[lock].message);
    setLock(null);
  };

  const happy = done;
  const face = abakuaRows(happy, has('sweaterOn'), has('lueOn'));
  const [ax, ay] = room.abakua;

  return (
    <div className={styles.game}>
      <div className={styles.header}>
        <Button
          onPress={() => goTo(roomIndex - 1)}
          disabled={roomIndex === 0}
          aria-label="Forrige rom"
        >
          <Icon iconNode={<ChevronLeft />} size={20} />
        </Button>
        <strong>Rom: {room.name}</strong>
        <Button
          onPress={() => goTo(roomIndex + 1)}
          disabled={roomIndex >= unlocked || !solved(roomIndex)}
          aria-label="Neste rom"
        >
          <Icon iconNode={<ChevronRight />} size={20} />
        </Button>
      </div>

      <div className={styles.sceneWrap}>
        <ActContext.Provider value={act}>
          <svg
            viewBox="0 0 160 100"
            className={styles.scene}
            shapeRendering="crispEdges"
          >
            <room.Scene has={has} />
            <Hot id="abakua" label="Abakua">
              <g className={happy ? styles.hop : undefined}>
                <Sprite rows={face} x={ax} y={ay} s={1.5} />
                {!happy && (
                  <>
                    <rect
                      className={styles.tear}
                      x={ax + 6}
                      y={ay + 13.5}
                      width={1.5}
                      height={1.5}
                      fill="#5cc8ff"
                    />
                    <rect
                      className={cx(styles.tear, styles.tearLate)}
                      x={ax + 16.5}
                      y={ay + 13.5}
                      width={1.5}
                      height={1.5}
                      fill="#5cc8ff"
                    />
                  </>
                )}
                {happy && (
                  <path
                    className={styles.heart}
                    d={`M${ax + 22} ${ay + 2}h2v1h2v-1h2v3h-1v1h-1v1h-2v-1h-1v-1h-1z`}
                    fill="#ff4d6d"
                  />
                )}
              </g>
            </Hot>
          </svg>
        </ActContext.Provider>

        {lock && <CodeLock onSubmit={unlock} onClose={() => setLock(null)} />}
      </div>

      <div className={styles.dialog} aria-live="polite">
        {message}
      </div>

      <div className={styles.inventory} aria-label="Ryggsekk">
        {inventory.length === 0 && (
          <span className={styles.empty}>Ryggsekken er tom</span>
        )}
        {inventory.map((item) => (
          <button
            key={item}
            type="button"
            className={cx(styles.item, selected === item && styles.selected)}
            aria-pressed={selected === item}
            aria-label={ITEMS[item].name}
            title={ITEMS[item].name}
            onClick={() => {
              setSelected(selected === item ? null : item);
              setMessage(
                selected === item
                  ? 'Du legger bort tingen.'
                  : `Du holder ${ITEMS[item].name.toLowerCase()}.`,
              );
            }}
          >
            <svg viewBox="0 0 16 16" shapeRendering="crispEdges">
              {ITEMS[item].icon}
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
};

const CodeLock = ({
  onSubmit,
  onClose,
}: {
  onSubmit: (code: string) => void;
  onClose: () => void;
}) => {
  const [digits, setDigits] = useState([0, 0]);
  const turn = (i: number, delta: number) =>
    setDigits(digits.map((d, j) => (j === i ? (d + delta + 10) % 10 : d)));

  return (
    <div className={styles.lock} role="dialog" aria-label="Kodelås">
      <div className={styles.wheels}>
        {digits.map((d, i) => (
          <div key={i} className={styles.wheel}>
            <button
              type="button"
              aria-label={`Siffer ${i + 1} opp`}
              onClick={() => turn(i, 1)}
            >
              <Icon iconNode={<ChevronUp />} size={20} />
            </button>
            <span className={styles.digit}>{d}</span>
            <button
              type="button"
              aria-label={`Siffer ${i + 1} ned`}
              onClick={() => turn(i, -1)}
            >
              <Icon iconNode={<ChevronDown />} size={20} />
            </button>
          </div>
        ))}
      </div>
      <div className={styles.lockActions}>
        <Button onPress={() => onSubmit(digits.join(''))}>Åpne</Button>
        <Button onPress={onClose}>Lukk</Button>
      </div>
    </div>
  );
};

export default AbakuaHappy;
