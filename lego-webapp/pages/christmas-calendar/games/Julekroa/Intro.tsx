import { Button } from '@webkom/lego-bricks';
import { useEffect, useState } from 'react';
import { KroHouse } from './House';
import styles from './Julekroa.module.css';
import { GUESTS } from './data';
import { Abaku, Cow } from './parts';

/*
 * Introen:
 * 1. Tittel med «Start spillet»
 * 2. Du skriver inn navnet ditt
 * 3. Abaku kjører julemiddag-bilen fram og parkerer på plassen med navnet ditt
 * 4. Kroa er mørk, men det ligger en lapp på disken
 * 5. Lappen fra Gamle-Geir, så starter spillet
 */

// Gamle-Geir fra Bodegaen har drevet kroa i førti år
const GEIR = GUESTS.find((guest) => guest.org === 'backup') ?? GUESTS[0];

const MAX_NAME = 16;

type Phase = 'title' | 'name' | 'drive' | 'dark' | 'note';

// Hvor lenge filmscenene varer før de går videre av seg selv (sekunder)
const SECONDS: Partial<Record<Phase, number>> = { drive: 9, dark: 4.5 };
const NEXT: Partial<Record<Phase, Phase>> = { drive: 'dark', dark: 'note' };

const Snow = () => (
  <span className={styles.snow} aria-hidden>
    {Array.from({ length: 40 }, (_, i) => (
      <i
        key={i}
        style={{
          left: `${(i * 37) % 100}%`,
          animationDelay: `${-(i % 10) * 0.7}s`,
          animationDuration: `${5 + (i % 4)}s`,
        }}
      />
    ))}
  </span>
);

const Wheel = ({ x }: { x: number }) => (
  <g className={styles.wheel} style={{ transformOrigin: `${x}px 92px` }}>
    <circle cx={x} cy="92" r="15" fill="#222" stroke="#111" strokeWidth="3" />
    <circle cx={x} cy="92" r="6" fill="#bbb" />
    <path
      d={`M${x - 11} 92 H${x + 11} M${x} 81 V103`}
      stroke="#bbb"
      strokeWidth="3"
    />
  </g>
);

// Varebilen sett fra siden, med førerhuset til høyre.
// Brukes også i introen til Nattevakt
export const Van = () => (
  <span className={styles.van}>
    <svg viewBox="0 0 220 110" aria-hidden>
      <path
        d="M6 26 Q6 14 18 14 L150 14 L150 92 L6 92 Z"
        fill="#fffaf0"
        stroke="#2a1a10"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M150 30 L188 30 Q200 30 206 44 L214 64 L214 92 L150 92 Z"
        fill="#e21617"
        stroke="#2a1a10"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M158 38 L186 38 Q194 38 198 48 L202 60 L158 60 Z"
        fill="#9fd0f0"
        stroke="#2a1a10"
        strokeWidth="3"
      />
      <rect x="6" y="66" width="144" height="8" fill="#2f7a3a" />
      <text
        x="78"
        y="44"
        textAnchor="middle"
        fontSize="18"
        fontWeight="900"
        fill="#e21617"
        fontFamily="sans-serif"
      >
        JULEMIDDAG
      </text>
      <text
        x="78"
        y="60"
        textAnchor="middle"
        fontSize="11"
        fontWeight="800"
        fill="#2a1a10"
        fontFamily="sans-serif"
      >
        levert på døra
      </text>
      <rect x="208" y="70" width="8" height="8" fill="#ffd34a" />
      <Wheel x={42} />
      <Wheel x={180} />
    </svg>
    {/* Abaku ser ut av vinduet i førerhuset */}
    <span className={styles.driver}>
      <Abaku size={34} />
    </span>
  </span>
);

type Props = {
  name: string;
  onDone: (name: string) => void;
};

const Intro = ({ name: savedName, onDone }: Props) => {
  const [phase, setPhase] = useState<Phase>('title');
  const [name, setName] = useState(savedName);
  const shown = name.trim() || 'Abaku';

  // Filmscenene går videre av seg selv når tiden er ute
  useEffect(() => {
    const seconds = SECONDS[phase];
    const next = NEXT[phase];
    if (!seconds || !next) return;
    const timer = window.setTimeout(() => setPhase(next), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const film = phase === 'drive' || phase === 'dark';
  const submit = () => {
    if (name.trim()) setPhase('drive');
  };

  return (
    <div className={styles.game}>
      <div
        className={`${styles.cinema} ${film ? '' : styles.still}`}
        onClick={() => {
          const next = NEXT[phase];
          if (next) setPhase(next);
        }}
        role="presentation"
      >
        {phase === 'title' && (
          <div className={`${styles.shot} ${styles.titleCard}`}>
            <Snow />
            <h2 className={`${styles.outlined} ${styles.titleBig}`}>
              Abakuas julekro
            </h2>
            <Button dark size="large" onPress={() => setPhase('name')}>
              Start spillet
            </Button>
          </div>
        )}

        {phase === 'name' && (
          <div className={`${styles.shot} ${styles.nameCard}`}>
            <div className={styles.nameTop}>
              <span className={styles.namePlate}>Abakuas julekro</span>
            </div>
            <div className={styles.nameForm}>
              <label htmlFor="julekro-navn" className={styles.nameLabel}>
                Skriv inn navnet ditt:
              </label>
              <input
                id="julekro-navn"
                className={styles.nameInput}
                value={name}
                maxLength={MAX_NAME}
                autoComplete="off"
                autoFocus
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
              <div className={styles.nameButtons}>
                <Button size="large" onPress={() => setPhase('title')}>
                  Avbryt
                </Button>
                <Button
                  dark
                  size="large"
                  disabled={!name.trim()}
                  onPress={submit}
                >
                  OK
                </Button>
              </div>
            </div>
          </div>
        )}

        {phase === 'drive' && (
          <div className={`${styles.shot} ${styles.street}`}>
            <Snow />
            <span className={styles.moon} />
            <KroHouse />
            <span className={styles.streetGround} />
            {/* Parkeringsplassen, med navnet ditt på skiltet */}
            <span className={styles.parking} />
            <span className={styles.parkingSign}>
              <b>P</b>
              <span>{shown}</span>
            </span>
            <Van />
            <span className={styles.walker}>
              <Abaku size={72} />
            </span>
            <p className={`${styles.caption} ${styles.captionTop}`}>
              En sen kveld i desember. {shown} parkerer julemiddag-bilen utenfor
              kroa.
            </p>
          </div>
        )}

        {phase === 'dark' && (
          <div className={`${styles.shot} ${styles.darkRoom}`}>
            <span className={styles.moonbeam} />
            <span className={styles.darkDesk}>
              <span className={styles.darkNote} />
            </span>
            <span className={styles.darkAbaku}>
              <Abaku size={120} />
            </span>
            <p className={styles.caption}>
              Kroa er mørk og stille. Men på disken ligger det en lapp …
            </p>
          </div>
        )}

        {phase === 'note' && (
          <div className={`${styles.shot} ${styles.noteShot}`}>
            <span className={styles.hoof} />
            <div className={styles.note}>
              <span className={styles.noteHead}>
                <span>Abakuas</span>
                <i />
                <span>julekro</span>
              </span>
              <span className={styles.noteName}>Til {shown}</span>
              <span className={styles.noteLine}>Jeg har tatt juleferie!</span>
              <span className={styles.noteLine}>
                Pass på kroa mens jeg er borte.
              </span>
              <span className={styles.noteLine}>
                Kyrne gleder seg til julematen, så gjør en god jobb!
              </span>
              <span className={styles.noteSign}>
                <span>Gamle-Geir</span>
                <Cow guest={GEIR} size={56} facing={-1} />
              </span>
            </div>
            <span className={styles.noteButton}>
              <Button dark size="large" onPress={() => onDone(shown)}>
                Slå på lyset
              </Button>
            </span>
          </div>
        )}

        {film && (
          <button
            type="button"
            className={styles.skip}
            onClick={(e) => {
              e.stopPropagation();
              setPhase('note');
            }}
          >
            Hopp over ⏭
          </button>
        )}
      </div>
    </div>
  );
};

export default Intro;
