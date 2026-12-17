import { useEffect, useRef, useState } from 'react';
import styles from './Julekroa.module.css';
import { MAINS, SIDES } from './data';
import { LADLE, findSpot, overPlate } from './game';
import {
  DROP_COLORS,
  Food,
  GameButton,
  Ladle,
  Teaspoon,
  PlateView,
  sideEntries,
} from './parts';
import type { SideId } from './data';
import type { Dish, Kitchen, Ticket } from './game';
import type { PointerEvent as ReactPointerEvent } from 'react';

// Hvor ofte det renner ut en dråpe mens du heller (millisekunder)
// En full øse (45 dråper) helles på omtrent ett sekund
const POUR_EVERY = 24;
// Beveger du fingeren mindre enn dette, regnes det som et klikk
const CLICK = 6;

type Drag =
  | { kind: 'new'; side: SideId }
  | { kind: 'move'; side: SideId; piece: number }
  | { kind: 'pour'; side: SideId };

type Point = { x: number; y: number };

// Øsa brukes til det som øses. Resten helles rett fra skåla eller flaska
const LADLED: SideId[] = ['saus', 'smor'];

type Props = {
  kitchen: Kitchen;
  dish: Dish | null;
  waitingDishes: number;
  ticket: Ticket | null;
  sides: SideId[];
  onServe: (dish: Dish) => void;
};

const Toppings = ({
  kitchen,
  dish,
  waitingDishes,
  ticket,
  sides,
  onServe,
}: Props) => {
  const plate = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const pointerRef = useRef<Point | null>(null);
  const startRef = useRef<Point>({ x: 0, y: 0 });
  // Det som skal skje når du slipper. Ligger i en ref så vindus-lytterne
  // alltid bruker nyeste versjon (med riktig tallerken)
  const finishRef = useRef<(end: Point) => void>(() => {});

  // Fra skjermkoordinater til tallerkenens 0-1-koordinater
  const toPlate = (point: Point) => {
    const rect = plate.current?.getBoundingClientRect();
    if (!rect) return { x: -1, y: -1 };
    return {
      x: (point.x - rect.left) / rect.width,
      y: (point.y - rect.top) / rect.height,
    };
  };

  const stop = () => {
    dragRef.current = null;
    setDrag(null);
    setPointer(null);
    pointerRef.current = null;
  };

  /*
   * Mens du drar, lytter vi på hele vinduet i stedet for på knappen du
   * startet på. Da slipper du riktig uansett hvor pekeren er, og vi er ikke
   * avhengige av «pointer capture», som er ustabilt i Safari og på styreflate.
   */
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const point = { x: e.clientX, y: e.clientY };
      pointerRef.current = point;
      setPointer(point);
    };
    const up = (e: PointerEvent) => {
      finishRef.current({ x: e.clientX, y: e.clientY });
      stop();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
    };
  }, [drag]);

  // Mens du holder øsa over tallerkenen, renner det jevnt ut til den er tom
  useEffect(() => {
    if (drag?.kind !== 'pour' || !dish) return;
    const timer = window.setInterval(() => {
      if (!pointerRef.current) return;
      const at = toPlate(pointerRef.current);
      const spread = 0.03;
      kitchen.pour(
        dish.id,
        at.x + (Math.random() - 0.5) * spread,
        at.y + (Math.random() - 0.5) * spread,
      );
    }, POUR_EVERY);
    return () => window.clearInterval(timer);
  }, [drag, dish, kitchen]);

  if (!dish) {
    return (
      <div className={styles.toppings}>
        <p className={styles.emptyShelf}>
          Varmeovnen er tom. Stek noe på kjøkkenet først.
        </p>
      </div>
    );
  }

  const pointerMoved = () =>
    !!pointerRef.current &&
    Math.hypot(
      pointerRef.current.x - startRef.current.x,
      pointerRef.current.y - startRef.current.y,
    ) > CLICK;

  finishRef.current = (end: Point) => {
    const current = dragRef.current;
    if (!current) return;
    const moved =
      Math.hypot(end.x - startRef.current.x, end.y - startRef.current.y) >
      CLICK;
    const at = toPlate(end);
    if (current.kind === 'new') {
      if (moved) {
        kitchen.placePiece(dish.id, current.side, at.x, at.y);
        return;
      }
      // Et vanlig klikk legger biten på en ledig plass foran hovedretten
      kitchen.placePiece(
        dish.id,
        current.side,
        0.3 + Math.random() * 0.4,
        0.72 + Math.random() * 0.1,
      );
    } else if (current.kind === 'move' && moved) {
      // Dras biten utenfor tallerkenen, forsvinner den
      kitchen.movePiece(dish.id, current.piece, at.x, at.y);
    }
  };

  // Du starter å dra fra en skål eller en bit på tallerkenen
  const dragProps = (next: Drag) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const point = { x: e.clientX, y: e.clientY };
      startRef.current = point;
      pointerRef.current = point;
      dragRef.current = next;
      if (next.kind === 'pour') kitchen.lift(dish.id, next.side);
      setDrag(next);
      setPointer(point);
    },
  });

  const at = pointer ? toPlate(pointer) : null;
  const hovering = !!at && overPlate(at.x, at.y);

  // Viser hvor biten havner hvis du slipper nå (spillet flytter den til
  // nærmeste ledige plass, så det er greit å se det på forhånd)
  const preview =
    drag && drag.kind !== 'pour' && at && hovering && pointerMoved()
      ? {
          side: drag.side,
          ...findSpot(
            dish.pieces.filter(
              (p) => drag.kind !== 'move' || p.id !== drag.piece,
            ),
            at.x,
            at.y,
          ),
        }
      : null;

  return (
    <div className={styles.toppings}>
      {/* Fast tilbehør dras på én og én, flytende helles over tallerkenen */}
      <div className={styles.binColumn}>
        {(['piece', 'pour'] as const).map((kind) => {
          const group = sides.filter((side) => SIDES[side].kind === kind);
          if (!group.length) return null;
          const pour = kind === 'pour';
          return (
            <div
              key={kind}
              className={`${styles.bins} ${pour ? styles.liquidBins : ''}`}
            >
              {group.map((side) => (
                <button
                  key={side}
                  type="button"
                  className={`${styles.bin} ${pour ? styles.pourBin : ''}`}
                  {...dragProps(
                    pour ? { kind: 'pour', side } : { kind: 'new', side },
                  )}
                >
                  <span className={styles.bowl}>
                    <Food id={side} size={40} />
                  </span>
                  <span>{SIDES[side].name}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <div className={styles.plateColumn}>
        <div className={styles.counterTop}>
          <PlateView
            dish={dish}
            size="min(340px, 100%)"
            plateRef={plate}
            lifted={drag?.kind === 'move' ? drag.piece : null}
            preview={preview}
            pieceHandlers={(piece, side) =>
              dragProps({ kind: 'move', side, piece })
            }
          />
        </div>
        <div className={styles.plateActions}>
          <GameButton variant="danger" onClick={() => kitchen.trash(dish.id)}>
            Kast
          </GameButton>
          <GameButton onClick={() => kitchen.clearSides(dish.id)}>
            Tøm tilbehør
          </GameButton>
          {waitingDishes > 0 && (
            <GameButton onClick={() => kitchen.nextDish()}>
              Neste tallerken ({waitingDishes})
            </GameButton>
          )}
        </div>
      </div>

      <div className={`${styles.bigTicket} ${styles.slip} ${styles.slipLarge}`}>
        {ticket ? (
          <>
            <span className={styles.slipNo}>#{ticket.id}</span>
            <strong>{ticket.guest.name}</strong>
            <span className={styles.ticketMain}>
              <Food id={ticket.order.main} size={32} />
              {MAINS[ticket.order.main].name}
            </span>
            {/* Bare det gjesten vil ha. Du må selv telle det du har lagt på */}
            {sideEntries(ticket.order).map(([side, n]) => (
              <span key={side}>
                <Food id={side} size={24} />
                {SIDES[side].kind === 'piece' ? `${n} ` : ''}
                {SIDES[side].name.toLowerCase()}
              </span>
            ))}
            <GameButton variant="primary" large onClick={() => onServe(dish)}>
              Server til {ticket.guest.name.split('-')[0]}
            </GameButton>
          </>
        ) : (
          <span className={styles.muted}>
            Trykk på lappen til gjesten som skal ha denne tallerkenen.
          </span>
        )}
      </div>

      {drag && pointer && (
        <span
          className={`${styles.ghost} ${
            drag.kind === 'pour'
              ? hovering
                ? drag.side === 'ketchup'
                  ? styles.squeezing
                  : styles.pouring
                : ''
              : hovering
                ? styles.carried
                : pointerMoved()
                  ? styles.nope
                  : ''
          }`}
          style={{ left: pointer.x, top: pointer.y }}
          aria-hidden
        >
          {drag.kind === 'pour' ? (
            LADLED.includes(drag.side) ? (
              <Ladle
                fill={(dish.ladle?.left ?? 0) / LADLE}
                color={DROP_COLORS[drag.side] ?? '#6b3f1f'}
              />
            ) : drag.side === 'tyttebaer' ? (
              // Tyttebær tas fra glasset med en teskje
              <Teaspoon fill={(dish.ladle?.left ?? 0) / LADLE} />
            ) : (
              <Food id={drag.side} size={64} />
            )
          ) : (
            <Food id={drag.side} size={56} />
          )}
          {drag.kind === 'pour' && hovering && (dish.ladle?.left ?? 0) > 0 && (
            <span
              className={styles.stream}
              style={{ background: DROP_COLORS[drag.side] }}
            />
          )}
        </span>
      )}
    </div>
  );
};

export default Toppings;
