import styles from './Julekroa.module.css';
import { Abaku, Cow } from './parts';
import { Slip } from './ui';
import type { Ticket } from './game';

// Hvor lenge lappen blir stående mens gjesten forteller hva de vil ha
const WRITING_TIME = 4.5;
const QUEUE_SLOTS = 3;
const WAIT_SLOTS = 5;

type Props = {
  lobby: Ticket[];
  waiting: Ticket[];
  lastOrder: { ticket: Ticket; at: number } | null;
  time: number;
  onTakeOrder: () => void;
};

// Et lite juletre i hjørnet, med kuler i Abakus-farger
const Tree = () => (
  <svg viewBox="0 0 80 110" className={styles.tree} aria-hidden>
    <rect
      x="34"
      y="92"
      width="12"
      height="14"
      fill="#6b4a2b"
      stroke="#2a1a10"
      strokeWidth="3"
    />
    <path
      d="M40 6 L70 52 L56 52 L76 92 L4 92 L24 52 L10 52 Z"
      fill="#2f7a3a"
      stroke="#2a1a10"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M40 0 l4 8 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6 l8 -1 Z"
      fill="#ffcf3a"
      stroke="#2a1a10"
      strokeWidth="2"
    />
    <circle
      cx="32"
      cy="44"
      r="4"
      fill="#e21617"
      stroke="#2a1a10"
      strokeWidth="2"
    />
    <circle
      cx="50"
      cy="66"
      r="4"
      fill="#ffcf3a"
      stroke="#2a1a10"
      strokeWidth="2"
    />
    <circle
      cx="26"
      cy="78"
      r="4"
      fill="#2482eb"
      stroke="#2a1a10"
      strokeWidth="2"
    />
    <circle
      cx="58"
      cy="84"
      r="4"
      fill="#e21617"
      stroke="#2a1a10"
      strokeWidth="2"
    />
  </svg>
);

const Counter = ({ lobby, waiting, lastOrder, time, onTakeOrder }: Props) => {
  const writing = lastOrder && time - lastOrder.at < WRITING_TIME;

  return (
    <div className={styles.scene}>
      <div className={styles.wall}>
        <span className={styles.garland} />
        <span className={`${styles.window} ${styles.windowLeft}`} />
        <span className={styles.door}>
          <span className={styles.wreath} />
        </span>
        <span className={styles.sign}>Abakus' julekro</span>
      </div>
      <div className={styles.floor} />
      <Tree />

      {/* Abaku står innerst til venstre bak disken */}
      <div className={styles.chef}>
        <Abaku size={120} />
      </div>
      <div className={styles.desk}>
        <span className={styles.bell} />
      </div>

      {lobby.length > 0 && !writing && (
        <button
          type="button"
          className={styles.takeOrder}
          onClick={onTakeOrder}
        >
          Ta bestilling
        </button>
      )}

      {/* Køen: nye gjester kommer inn døra og går bort til disken */}
      {lobby.slice(0, QUEUE_SLOTS).map((ticket, i) => (
        <div
          key={ticket.id}
          className={styles.guest}
          style={{ left: `${34 + i * 14}%`, zIndex: 10 - i }}
        >
          <Cow guest={ticket.guest} size={i ? 120 : 140} facing={-1} />
        </div>
      ))}
      {lobby.length > QUEUE_SLOTS && (
        <span className={styles.more}>+{lobby.length - QUEUE_SLOTS} i kø</span>
      )}

      {/* De som har bestilt venter borte ved vinduet */}
      <div className={styles.waitingArea}>
        {waiting.slice(0, WAIT_SLOTS).map((ticket) => (
          <Cow key={ticket.id} guest={ticket.guest} size={60} facing={-1} />
        ))}
      </div>

      {/* Bestillingen skrives ned på en lapp mens gjesten snakker */}
      {writing && lastOrder && (
        <div className={styles.writing} key={lastOrder.ticket.id}>
          <Slip ticket={lastOrder.ticket} large writing />
        </div>
      )}

      {!lobby.length && !writing && (
        <span className={styles.empty}>Ingen i kø akkurat nå</span>
      )}
    </div>
  );
};

export default Counter;
