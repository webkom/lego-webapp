import styles from './Julekroa.module.css';
import { MAINS, SIDES } from './data';
import { Cow, Food, sideEntries } from './parts';
import type { Ticket } from './game';

/*
 * Bestillingslappen, som i Papa's: høy og smal, med nummer øverst,
 * gjesten, og én rad per ting. Brukes på tråden, i tilbehør og ved disken.
 */
type SlipProps = {
  ticket: Ticket;
  large?: boolean;
  // Tingene dukker opp én og én, som om lappen blir skrevet
  writing?: boolean;
  selected?: boolean;
  // Andel av tålmodigheten som er brukt opp (0-1+)
  waited?: number;
  onClick?: () => void;
};

export const Slip = ({
  ticket,
  large,
  writing,
  selected,
  waited,
  onClick,
}: SlipProps) => {
  const { order, guest } = ticket;
  const rows = [
    { id: order.main, label: MAINS[order.main].name, n: 1 },
    ...sideEntries(order).map(([side, n]) => ({
      id: side,
      label: SIDES[side].name,
      n,
    })),
  ];
  const body = (
    <>
      <span className={styles.slipNo}>#{ticket.id}</span>
      <span className={styles.slipGuest}>
        <Cow guest={guest} size={large ? 34 : 24} />
        <b>{guest.name.split('-')[0]}</b>
      </span>
      <span className={styles.slipRows}>
        {rows.map((row, i) => (
          <span
            key={row.id}
            className={`${styles.slipRow} ${writing ? styles.written : ''}`}
            style={writing ? { animationDelay: `${0.3 + i * 0.35}s` } : {}}
          >
            <Food id={row.id} size={large ? (i ? 34 : 46) : i ? 22 : 30} />
            {large && <span className={styles.slipLabel}>{row.label}</span>}
            {row.n > 1 && <b className={styles.slipCount}>×{row.n}</b>}
          </span>
        ))}
      </span>
      {waited !== undefined && (
        <span className={styles.patience}>
          <span
            style={{
              width: `${Math.min(100, waited * 100)}%`,
              background:
                waited < 0.5
                  ? 'var(--color-green-6)'
                  : waited < 1
                    ? 'var(--color-orange-6)'
                    : 'var(--lego-red-color)',
            }}
          />
        </span>
      )}
    </>
  );
  const className = `${styles.slip} ${large ? styles.slipLarge : ''} ${
    selected ? styles.selected : ''
  }`;
  return onClick ? (
    <button type="button" className={className} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
};

export const Coin = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
    <circle
      cx="20"
      cy="20"
      r="17"
      fill="#e8b923"
      stroke="#2a1a10"
      strokeWidth="3"
    />
    <circle
      cx="20"
      cy="20"
      r="11"
      fill="none"
      stroke="#b8860b"
      strokeWidth="2"
    />
    <text
      x="20"
      y="25"
      textAnchor="middle"
      fontSize="13"
      fontWeight="900"
      fill="#7a5a08"
    >
      kr
    </text>
  </svg>
);

// Fem stjerner der antall fylte følger poengene
export const Stars = ({ score }: { score: number }) => {
  const filled = Math.round(score / 20);
  return (
    <span className={styles.stars} aria-label={`${filled} av 5 stjerner`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          className={i < filled ? styles.starOn : styles.starOff}
          style={{ animationDelay: `${1.8 + i * 0.12}s` }}
        >
          ★
        </span>
      ))}
    </span>
  );
};

// Ikonene i stasjonslinja nederst
export const StationIcon = ({
  id,
}: {
  id: 'disk' | 'kjokken' | 'tilbehor';
}) => {
  const line = {
    stroke: '#2a1a10',
    strokeWidth: 3,
    strokeLinejoin: 'round' as const,
  };
  if (id === 'disk') {
    return (
      <svg viewBox="0 0 40 40" width={30} height={30} aria-hidden>
        <path
          d="M6 30 C6 18 12 12 20 12 C28 12 34 18 34 30 Z"
          fill="#ffcf3a"
          {...line}
        />
        <rect
          x="3"
          y="30"
          width="34"
          height="5"
          rx="2"
          fill="#c9a227"
          {...line}
        />
        <circle cx="20" cy="9" r="3" fill="#ffcf3a" {...line} />
      </svg>
    );
  }
  if (id === 'kjokken') {
    return (
      <svg viewBox="0 0 40 40" width={30} height={30} aria-hidden>
        <rect
          x="4"
          y="6"
          width="32"
          height="30"
          rx="4"
          fill="#9aa5b1"
          {...line}
        />
        <rect
          x="9"
          y="16"
          width="22"
          height="14"
          rx="2"
          fill="#ff9a3c"
          {...line}
        />
        <circle cx="12" cy="11" r="2" fill="#2a1a10" />
        <circle cx="20" cy="11" r="2" fill="#2a1a10" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" width={30} height={30} aria-hidden>
      <ellipse cx="20" cy="26" rx="17" ry="9" fill="#fff" {...line} />
      <ellipse cx="20" cy="24" rx="9" ry="5" fill="#d98c86" {...line} />
      <circle cx="11" cy="24" r="3" fill="#f0cf6a" {...line} />
      <circle cx="29" cy="24" r="3" fill="#f0cf6a" {...line} />
    </svg>
  );
};
