import { useState, useRef } from 'react';
import styles from './GeoGuessr.module.css';
import MapImage from './MapImage';
import { LOCATIONS, ROUNDS, type Point, type Location } from './locations';

type Props = {
  onComplete?: () => void;
};

const MAX_SCORE = 5000;
const rounds = Math.min(ROUNDS, LOCATIONS.length);

// Avstand mellom to punkter (0–1-koordinater)
function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Treff på prikken = 5000. Poengene faller raskt med avstanden.
// Øk 0.2 for et snillere spill, senk for et strengere.
function score(dist: number): number {
  return Math.round(MAX_SCORE * Math.exp(-dist / 0.2));
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, rounds);
}

const GeoGuessr = ({ onComplete }: Props) => {
  const [order, setOrder] = useState<Location[]>(() => shuffle(LOCATIONS));
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState<Point | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const location = order[round];
  const total = scores.reduce((a, b) => a + b, 0);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  function submit() {
    if (!guess) return;
    setScores((s) => [...s, score(distance(guess, location))]);
    setRevealed(true);
  }

  function next() {
    if (round + 1 >= rounds) {
      setFinished(true);
      if (total >= 18000) {
        onCompleteRef.current?.();
      }
      return;
    }
    setRound(round + 1);
    setGuess(null);
    setRevealed(false);
  }

  function restart() {
    setOrder(shuffle(LOCATIONS));
    setRound(0);
    setGuess(null);
    setRevealed(false);
    setScores([]);
    setFinished(false);
  }

  if (finished) {
    return (
      <div className={styles.center}>
        <div className={styles.card}>
          <h1>Poeng:</h1>
          <p className={styles.big}>
            {total} / {rounds * MAX_SCORE * 0.72}
          </p>
          <ol>
            {order.map((loc, i) => (
              <li key={i}>
                {loc.name ?? `Bilde ${i + 1}`}: {scores[i]} poeng
              </li>
            ))}
          </ol>
          <button onClick={restart}>Spill igjen</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.game}>
      <header className={styles.hud}>
        <span>
          Runde {round + 1} / {rounds}
        </span>
        <span>Poeng: {total}</span>
        <span>Poengkrav: 18000 </span>
      </header>

      <main className={styles.layout}>
        <section className={styles.photo}>
          <img src={location.image} alt="Hvor er dette?" />
        </section>

        <section className={styles.side}>
          <MapImage
            guess={guess}
            actual={revealed ? location : null}
            onClick={revealed ? null : setGuess}
          />

          {!revealed ? (
            <button disabled={!guess} onClick={submit}>
              {guess ? 'Gjett' : 'Klikk på kartet'}
            </button>
          ) : (
            <div className={styles.result}>
              <p>
                {location.name && (
                  <>
                    <strong>{location.name}</strong> –{' '}
                  </>
                )}
                {scores[round]} poeng
              </p>
              <button onClick={next}>
                {round + 1 >= rounds ? 'Se resultat' : 'Neste'}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default GeoGuessr;
