import { FROZEN, PizzaBox, Scraps } from './Box';
import styles from './Julekroa.module.css';
import { MAINS } from './data';
import { BURNT, TEARS } from './game';
import { Food, GameButton } from './parts';
import type { MainId } from './data';
import type { Kitchen } from './game';

// Det grønne feltet på klokka: fra 0.95 til 1.05 av perfekt steketid
const ZONE = { from: 0.95, to: 1.05 };
// Klokka går 300 grader fra rå (nederst til venstre) til brent (nederst til høyre)
const SWEEP = 300;
const RADIUS = 30;

const angleOf = (progress: number) =>
  -SWEEP / 2 + (Math.min(progress, BURNT) / BURNT) * SWEEP;

// Et punkt på sirkelen, der 0 grader er rett opp
const polar = (deg: number, r = RADIUS) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: 40 + Math.cos(rad) * r, y: 40 + Math.sin(rad) * r };
};

const arc = (from: number, to: number) => {
  const a = polar(from);
  const b = polar(to);
  const large = to - from > 180 ? 1 : 0;
  return `M${a.x} ${a.y} A${RADIUS} ${RADIUS} 0 ${large} 1 ${b.x} ${b.y}`;
};

// Den runde stekeklokka, som i Papa's
const Dial = ({ progress }: { progress: number }) => {
  const needle = polar(angleOf(progress), RADIUS - 6);
  return (
    <svg viewBox="0 0 80 80" className={styles.dial} aria-hidden>
      <circle
        cx="40"
        cy="40"
        r="37"
        fill="#fffaf0"
        stroke="#2a1a10"
        strokeWidth="3"
      />
      <path
        d={arc(-SWEEP / 2, SWEEP / 2)}
        stroke="#d9dee4"
        strokeWidth="9"
        fill="none"
      />
      <path
        d={arc(angleOf(1.05), SWEEP / 2)}
        stroke="#e21617"
        strokeWidth="9"
        fill="none"
      />
      <path
        d={arc(angleOf(ZONE.from), angleOf(ZONE.to))}
        stroke="#17c964"
        strokeWidth="11"
        fill="none"
      />
      <line
        x1="40"
        y1="40"
        x2={needle.x}
        y2={needle.y}
        stroke="#2a1a10"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="40" cy="40" r="5" fill="#2a1a10" />
    </svg>
  );
};

type Props = {
  kitchen: Kitchen;
  mains: MainId[];
};

const Ovens = ({ kitchen, mains }: Props) => {
  const { state } = kitchen;
  const full = state.ovens.every(Boolean);
  const chilled = mains.filter((main) => !MAINS[main].boxed);
  const frozen = mains.filter((main) => MAINS[main].boxed);

  return (
    <div className={styles.kitchen}>
      <div className={styles.cold}>
        {/* Kjølerommet: rå mat du kan sette inn, uavhengig av lappene */}
        <div className={styles.fridge}>
          <strong>Kjølerom</strong>
          <div className={styles.rawList}>
            {chilled.map((main) => (
              <button
                key={main}
                type="button"
                className={styles.raw}
                disabled={full}
                onClick={() => kitchen.bake(main)}
              >
                <Food id={main} size={52} progress={0} />
                <span>{MAINS[main].name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Fryseren: Grandiosa ligger i eske og må rives ut på benken */}
        {frozen.length > 0 && (
          <div className={styles.freezer}>
            <strong>Fryser</strong>
            <div className={styles.rawList}>
              {frozen.map((main) => (
                <button
                  key={main}
                  type="button"
                  className={styles.raw}
                  disabled={!!state.box}
                  onClick={() => kitchen.bake(main)}
                >
                  <PizzaBox tears={0} size={64} />
                  <span>{MAINS[main].name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {state.box && (
          <div className={styles.bench}>
            {state.box.tears < TEARS ? (
              <button
                type="button"
                className={styles.boxButton}
                aria-label="Riv opp esken"
                onClick={() => kitchen.tear()}
              >
                <PizzaBox tears={state.box.tears} size={150} />
                <Scraps tears={state.box.tears} />
              </button>
            ) : (
              <button
                type="button"
                className={styles.boxButton}
                disabled={full}
                onClick={() => kitchen.bakeUnboxed()}
              >
                <span
                  className={styles.food}
                  style={{ backgroundImage: FROZEN, width: 120, height: 120 }}
                />
                <Scraps tears={TEARS} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className={styles.ovens}>
        {state.ovens.map((oven, slot) => {
          if (!oven) {
            return (
              <div key={slot} className={styles.oven}>
                <span className={styles.ovenDials}>
                  <i />
                  <i />
                </span>
                <span className={styles.ovenWindow} />
                <span className={styles.ovenLabel}>Ledig</span>
              </div>
            );
          }
          const burnt = oven.progress >= BURNT;
          return (
            <div
              key={slot}
              className={`${styles.oven} ${burnt ? styles.burnt : ''}`}
            >
              <span className={styles.ovenDials}>
                <i className={styles.lit} />
                <i className={styles.lit} />
              </span>
              <span className={`${styles.ovenWindow} ${styles.on}`}>
                <Food id={oven.main} size={68} progress={oven.progress} />
              </span>
              <Dial progress={oven.progress} />
              <GameButton
                variant={burnt ? 'danger' : 'primary'}
                onClick={() => kitchen.takeOut(slot)}
              >
                {burnt ? 'Brent! Ta ut' : 'Ta ut'}
              </GameButton>
            </div>
          );
        })}
      </div>

      {/* Varmeovnen: det som er stekt, i den rekkefølgen det kom ut */}
      <div className={styles.warmer}>
        <strong>Varmeovnen</strong>
        {state.shelf.length === 0 ? (
          <span className={styles.muted}>Tomt</span>
        ) : (
          state.shelf.map((dish, i) => (
            <span
              key={dish.id}
              className={`${styles.shelfDish} ${i === 0 ? styles.first : ''}`}
            >
              <Food id={dish.main} size={44} progress={dish.progress} />
            </span>
          ))
        )}
      </div>
    </div>
  );
};

export default Ovens;
