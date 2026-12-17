import { createContext, useContext, useEffect, useRef } from 'react';
import { drawFighter } from '~/pages/christmas-calendar/games/Bodegaen/pit';
import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import styles from './Julekroa.module.css';
import { SIDES } from './data';
import { COVER, MAIN_Y, onMain } from './game';
import { DRAW_ORDER, outfitById } from './outfits';
import { ICONS } from './sprites';
import type { Guest, MainId, Order, SideId } from './data';
import type { Dish } from './game';
import type { Worn } from './outfits';
import type { ReactNode, Ref } from 'react';

// Kuene tegnes i 80x80 og skaleres opp med CSS, så de forblir like som i Bodegaen
const CANVAS = 80;
const PX = 4;

export const Cow = ({
  guest,
  size,
  facing = 1,
  dead = false,
}: {
  guest: Guest;
  size: number;
  facing?: 1 | -1;
  dead?: boolean;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS, CANVAS);
    ctx.save();
    // Litt luft over hodet, så hatter og horn ikke kuttes
    ctx.translate(CANVAS / 2, 76);
    drawFighter(ctx, guest.org, PX, facing, { dead });
    ctx.restore();
  }, [guest, facing, dead]);
  return (
    <canvas
      ref={canvas}
      className={styles.cow}
      width={CANVAS}
      height={CANVAS}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
};

// Det Abaku har på seg. Settes én gang øverst i spillet, så slipper vi å
// sende klærne ned til hvert eneste sted han dukker opp
export const WornContext = createContext<Worn>({});

// Abaku selv, akkurat som i IceTower, med blikket mot kundene.
// worn lar butikken vise ham med andre klær enn de han har på seg
export const Abaku = ({ size, worn }: { size: number; worn?: Worn }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useContext(WornContext);
  const outfit = worn ?? current;
  // En enkel tekst som bare endrer seg når klærne endrer seg
  const key = DRAW_ORDER.map((slot) => outfit[slot] ?? '').join('|');
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 64, 64);
    ABAKU_ROWS.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const pupil = r === 6 && (c === 5 || c === 12);
        const color = pupil ? ABAKU_PALETTE.K : ABAKU_PALETTE[row[c]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(c * 4, r * 4, 4, 4);
      }
    });
    // Klærne tegnes oppå, i samme rutenett
    for (const slot of DRAW_ORDER) {
      const id = outfit[slot];
      if (!id) continue;
      const { top, rows, palette } = outfitById(id);
      rows.forEach((row, i) => {
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.') continue;
          const x = c * 4;
          const y = (top + i) * 4;
          if (ch === '_') {
            ctx.clearRect(x, y, 4, 4);
          } else {
            ctx.fillStyle = palette[ch];
            ctx.fillRect(x, y, 4, 4);
          }
        }
      });
    }
    // outfit leses gjennom key, så vi tegner bare på nytt når klærne endres
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <canvas
      ref={canvas}
      className={styles.cow}
      width={64}
      height={64}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
};

/*
 * Rå mat er blek, perfekt mat har ingen filter, og så blir den mørkere
 * og mørkere til den er svart. progress er andel av perfekt steketid.
 */
export const cookFilter = (progress: number) => {
  if (progress < 0.9) {
    const raw = 1 - progress / 0.9;
    return `saturate(${1 - raw * 0.7}) brightness(${1 + raw * 0.25})`;
  }
  if (progress <= 1.1) return 'none';
  const over = Math.min(1, (progress - 1.1) / 0.3);
  return `brightness(${1 - over * 0.7}) saturate(${1 - over * 0.5})`;
};

export const Food = ({
  id,
  size = 28,
  progress,
}: {
  id: MainId | SideId;
  size?: number | string;
  progress?: number;
}) => (
  <span
    className={styles.food}
    style={{
      backgroundImage: ICONS[id],
      width: size,
      height: size,
      filter: progress === undefined ? undefined : cookFilter(progress),
    }}
    aria-hidden
  />
);

// Tilbehøret i en bestilling. Det flytende står alltid nederst
export const sideEntries = (order: Order) =>
  (Object.entries(order.sides) as [SideId, number][]).sort(
    ([a], [b]) =>
      Number(SIDES[a].kind === 'pour') - Number(SIDES[b].kind === 'pour'),
  );

export const DROP_COLORS: Partial<Record<SideId, string>> = {
  saus: '#6b3f1f',
  ketchup: '#c81917',
  smor: '#f2c94c',
  tyttebaer: '#9c1530',
};

// Teskje med tyttebær. fill er hvor mye som er igjen (0 til 1)
export const Teaspoon = ({ fill }: { fill: number }) => (
  <svg viewBox="0 0 100 100" width={64} height={64} aria-hidden>
    <path
      d="M40 52 L94 20"
      stroke="#2a1a10"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <path
      d="M40 52 L94 20"
      stroke="#d9dee4"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <ellipse
      cx="26"
      cy="58"
      rx="20"
      ry="12"
      fill="#c7ced6"
      stroke="#2a1a10"
      strokeWidth="3"
    />
    {/* Bærene i skjeen blir færre etter hvert som du legger dem på */}
    {[
      [18, 56],
      [28, 52],
      [34, 60],
      [22, 63],
    ]
      .slice(0, Math.ceil(fill * 4))
      .map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="5"
          fill="#d8203a"
          stroke="#2a1a10"
          strokeWidth="1.2"
        />
      ))}
  </svg>
);

// Øsa du heller sausen med. fill går fra 1 (full) til 0 (tom)
export const Ladle = ({ fill, color }: { fill: number; color: string }) => (
  <svg viewBox="0 0 100 100" width={72} height={72} aria-hidden>
    <defs>
      <clipPath id="ladle-bowl">
        <path d="M14 46 C14 76 62 76 62 46 Z" />
      </clipPath>
    </defs>
    <path
      d="M58 48 L92 10"
      stroke="#2a1a10"
      strokeWidth="9"
      strokeLinecap="round"
    />
    <path
      d="M58 48 L92 10"
      stroke="#d9dee4"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M14 46 C14 76 62 76 62 46 Z"
      fill="#c7ced6"
      stroke="#2a1a10"
      strokeWidth="3"
    />
    <rect
      x="10"
      y={46 + (1 - fill) * 24}
      width="56"
      height="30"
      fill={color}
      clipPath="url(#ladle-bowl)"
    />
    <ellipse
      cx="38"
      cy="46"
      rx="24"
      ry="6"
      fill="none"
      stroke="#2a1a10"
      strokeWidth="3"
    />
  </svg>
);

// Tallerkenen er tegnet på skrå: en ellipse der høyden er TILT av bredden
export const TILT = 0.62;
const PIECE = 0.17;

type PlateViewProps = {
  dish: Dish;
  size: number | string;
  plateRef?: Ref<HTMLDivElement>;
  lifted?: number | null;
  // Der biten du drar vil havne hvis du slipper nå
  preview?: { side: SideId; x: number; y: number } | null;
  pieceHandlers?: (piece: number, side: SideId) => object;
};

export const PlateView = ({
  dish,
  size,
  plateRef,
  lifted,
  preview,
  pieceHandlers,
}: PlateViewProps) => {
  // Bitene lengst bak tegnes først, og blir litt mindre (perspektiv)
  const scale = (y: number) => 0.85 + 0.3 * y;
  const pieces = [...dish.pieces].sort((a, b) => a.y - b.y);
  const potatoes = dish.pieces.filter((p) => p.side === 'poteter');

  return (
    <div ref={plateRef} className={styles.plate} style={{ width: size }}>
      {dish.drops.map((drop, i) => {
        // Havner sausen på en potet, ligger den oppå poteten
        const potato = potatoes.find(
          (p) => Math.hypot(p.x - drop.x, p.y - drop.y) < COVER,
        );
        const lift = potato ? (PIECE * scale(potato.y) * 0.4) / TILT : 0;
        // Ligger dråpen oppå hovedretten, tegnes den foran den
        const z = potato
          ? Math.round(potato.y * 100) + 11
          : onMain(drop.x, drop.y)
            ? Math.round(MAIN_Y * 100) + 11
            : 1;
        return (
          <span
            key={i}
            className={styles.drop}
            style={{
              left: `${drop.x * 100}%`,
              top: `${(drop.y - lift) * 100}%`,
              background: DROP_COLORS[drop.side],
              zIndex: z,
            }}
          />
        );
      })}
      <span
        className={styles.mainOnPlate}
        style={{
          top: `${MAIN_Y * 100}%`,
          zIndex: Math.round(MAIN_Y * 100) + 10,
        }}
      >
        <Food id={dish.main} size="100%" progress={dish.progress} />
      </span>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={`${styles.piece} ${lifted === piece.id ? styles.lifted : ''}`}
          style={{
            left: `${piece.x * 100}%`,
            top: `${piece.y * 100}%`,
            width: `${PIECE * 100 * scale(piece.y)}%`,
            zIndex: Math.round(piece.y * 100) + 10,
          }}
          {...(pieceHandlers ? pieceHandlers(piece.id, piece.side) : {})}
        >
          <Food id={piece.side} size="100%" />
        </span>
      ))}
      {preview && (
        <span
          className={`${styles.piece} ${styles.preview}`}
          style={{
            left: `${preview.x * 100}%`,
            top: `${preview.y * 100}%`,
            width: `${PIECE * 100 * scale(preview.y)}%`,
            zIndex: Math.round(preview.y * 100) + 10,
          }}
        >
          <Food id={preview.side} size="100%" />
        </span>
      )}
    </div>
  );
};

// Knapper i spillet, stilt med fargene og radiusene fra styles/variables.css
export const GameButton = ({
  variant = 'neutral',
  large,
  disabled,
  onClick,
  children,
}: {
  variant?: 'primary' | 'danger' | 'neutral';
  large?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    className={`${styles.button} ${styles[variant]} ${large ? styles.large : ''}`}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </button>
);
