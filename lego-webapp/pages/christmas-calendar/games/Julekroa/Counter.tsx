import { DecorArt } from './DecorArt';
import styles from './Julekroa.module.css';
import { Abaku, Cow } from './parts';
import { Slip } from './ui';
import type { Placed } from './decor';
import type { Ticket } from './game';
import type { CSSProperties, ReactNode } from 'react';

// Hvor lenge lappen blir stående mens gjesten forteller hva de vil ha
const WRITING_TIME = 4.5;
const QUEUE_SLOTS = 3;
const WAIT_SLOTS = 5;

// Gulvet går fra bunnen og opp til hit (prosent av høyden på kroa)
export const FLOOR_TOP = 42;

/*
 * Pynt på veggen havner bak disken. Pynt på gulvet havner foran,
 * og jo lenger ned (nærmere deg) den står, jo mer foran havner den.
 */
export const decorStyle = ({ x, y }: Placed): CSSProperties => ({
  left: `${x}%`,
  bottom: `${y}%`,
  zIndex: y > FLOOR_TOP ? 1 : 5 + Math.round(FLOOR_TOP - y),
});

// Selve rommet: vegg, gulv, disk, Abaku og pynten. Brukes også når du pynter
export const Room = ({ children }: { children?: ReactNode }) => (
  <>
    <div className={styles.wall}>
      <span className={styles.garland} />
      <span className={`${styles.window} ${styles.windowLeft}`} />
      <span className={styles.door} />
      <span className={styles.sign}>Abakuas julekro</span>
    </div>
    <div className={styles.floor} />
    {/* Den røde matta foran disken, der gjesten som bestiller står */}
    <span className={styles.mat} />

    {/* Disken står innerst til venstre, med Abaku bak */}
    <div className={styles.chef}>
      <Abaku size={110} />
    </div>
    <div className={styles.desk}>
      <span className={styles.deskTop} />
      <span className={styles.bell} />
    </div>
    {children}
  </>
);

export const DecorLayer = ({ placed }: { placed: Placed[] }) => (
  <>
    {placed.map((item) => (
      <span key={item.id} className={styles.decor} style={decorStyle(item)}>
        <DecorArt id={item.id} />
      </span>
    ))}
  </>
);

type Props = {
  lobby: Ticket[];
  waiting: Ticket[];
  lastOrder: { ticket: Ticket; at: number } | null;
  time: number;
  placed: Placed[];
  onTakeOrder: () => void;
};

const Counter = ({
  lobby,
  waiting,
  lastOrder,
  time,
  placed,
  onTakeOrder,
}: Props) => {
  const writing = lastOrder && time - lastOrder.at < WRITING_TIME;
  // Står spillkonsollen ute, samles de som venter foran TV-en og spiller
  const tv = placed.find((item) => item.id === 'konsoll');

  return (
    <div className={styles.scene}>
      <Room>
        <DecorLayer placed={placed} />
      </Room>

      {lobby.length > 0 && !writing && (
        <button
          type="button"
          className={styles.takeOrder}
          onClick={onTakeOrder}
        >
          Ta bestilling
        </button>
      )}

      {/* Køen: nye gjester kommer inn døra og stiller seg bak hverandre */}
      {lobby.slice(0, QUEUE_SLOTS).map((ticket, i) => (
        <div
          key={ticket.id}
          className={styles.guest}
          style={{ left: `${22 + i * 16}%`, zIndex: 60 - i }}
        >
          <Cow guest={ticket.guest} size={i ? 120 : 140} facing={-1} />
        </div>
      ))}
      {lobby.length > QUEUE_SLOTS && (
        <span className={styles.more}>+{lobby.length - QUEUE_SLOTS} i kø</span>
      )}

      {/* De som har bestilt venter innerst ved vinduet */}
      <div
        className={`${styles.waitingArea} ${tv ? styles.gaming : ''}`}
        style={tv ? { left: `${tv.x}%`, right: 'auto' } : undefined}
      >
        {waiting.slice(0, WAIT_SLOTS).map((ticket, i) => (
          <span
            key={ticket.id}
            className={styles.waiter}
            style={{ animationDelay: `${i * 0.13}s` }}
          >
            <Cow guest={ticket.guest} size={60} facing={i % 2 ? 1 : -1} />
            {tv && <span className={styles.controller} />}
          </span>
        ))}
      </div>

      {/* Bestillingen skrives ned på en lapp mens gjesten snakker */}
      {writing && lastOrder && (
        <div className={styles.writing} key={lastOrder.ticket.id}>
          <Slip ticket={lastOrder.ticket} large writing />
        </div>
      )}
    </div>
  );
};

export default Counter;
