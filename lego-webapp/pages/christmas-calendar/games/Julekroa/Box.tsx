import boxImage from '~/pages/christmas-calendar/assets/grandiosa.jpg';
import styles from './Julekroa.module.css';
import { grandiosa, toUrl } from './sprites';
import type { CSSProperties } from 'react';

// Den frosne pizzaen, slik den ser ut når den er ute av esken
export const FROZEN = toUrl(grandiosa(true));

/*
 * Hvor mye av lokket som er igjen for hver rift. Kantene er hakkete,
 * så det ser revet ut. Det som er klippet bort, viser innsiden av esken.
 */
const LID: string[] = [
  'none',
  'polygon(0 34%, 7% 29%, 13% 35%, 20% 24%, 27% 30%, 33% 19%, 40% 24%, 46% 11%, 52% 15%, 57% 0, 100% 0, 100% 100%, 0 100%)',
  'polygon(0 80%, 9% 74%, 17% 81%, 26% 72%, 35% 79%, 44% 70%, 53% 78%, 62% 69%, 71% 77%, 80% 70%, 89% 78%, 100% 72%, 100% 100%, 0 100%)',
];

/*
 * Esken på skrå: bildet ditt er lokket, og en rød kant under gir tykkelse.
 * tears: 0 = hel, 1 = revet i hjørnet, 2 = lokket er nesten borte.
 */
export const PizzaBox = ({ tears, size }: { tears: number; size: number }) => (
  <span className={styles.box} style={{ width: size }} aria-hidden>
    <span className={styles.boxTop}>
      {/* Innsiden: papp, og den frosne pizzaen i plast */}
      <span className={styles.boxInside}>
        <span
          className={styles.food}
          style={{ backgroundImage: FROZEN, width: '86%', height: '86%' }}
        />
      </span>
      <img
        className={styles.boxLid}
        src={boxImage}
        alt=""
        draggable={false}
        style={{ clipPath: LID[Math.min(tears, LID.length - 1)] }}
      />
    </span>
    <span className={styles.boxFront} />
  </span>
);

// Pappbiter som flyr når du river i esken. key-en sørger for ny animasjon hver gang
export const Scraps = ({ tears }: { tears: number }) =>
  tears > 0 ? (
    <span className={styles.scraps} key={tears} aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--dx': `${(i - 2.5) * 22}px`,
              '--dy': `${-30 - (i % 3) * 14}px`,
              '--spin': `${i * 70}deg`,
              background: i % 2 ? '#c8202a' : '#c9a577',
            } as CSSProperties
          }
        />
      ))}
    </span>
  ) : null;
