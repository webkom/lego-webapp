import { useEffect, useState } from 'react';
import styles from './Nattevakt.module.css';
import { Shadow } from './sprites';
import type { ReactNode } from 'react';

/*
 * Introen: en ukjent person leser readme, sirkler rundt en annonse,
 * går til kroa i mørket og åpner døra. Trykk for å gå videre.
 */
type Scene = { seconds: number; caption: string; picture: ReactNode };

const SCENES: Scene[] = [
  {
    seconds: 4,
    caption: 'Et sted på Gløshaugen, sent en kveld.',
    picture: (
      <div className={`${styles.shot} ${styles.dimRoom}`}>
        <span className={styles.lamp} />
        <span className={styles.reader}>
          <Shadow size={220} />
        </span>
        <span className={styles.heldPaper}>readme</span>
      </div>
    ),
  },
  {
    seconds: 5.5,
    caption: '…',
    picture: (
      <div className={`${styles.shot} ${styles.paperShot}`}>
        <div className={styles.paper}>
          <span className={styles.masthead}>readme</span>
          <span className={styles.paperLines} />
          <span className={styles.ads}>
            <span className={styles.ad}>
              <b>SELGES</b> Lite brukt nisselue. Lukter litt.
            </span>
            <span className={`${styles.ad} ${styles.theAd}`}>
              <b>NATTEVAKT SØKES</b> til Abakuas julekro. Kl. 00–06. God lønn.
              Ingen spørsmål. Ikke åpne fryseren.
              <svg
                viewBox="0 0 200 120"
                preserveAspectRatio="none"
                className={styles.circle}
                aria-hidden
              >
                <path
                  d="M100 8 C160 6 194 30 192 60 C190 96 150 114 98 112 C44 110 8 92 8 60 C8 26 50 8 112 12"
                  fill="none"
                  stroke="#d61a1a"
                  strokeWidth="5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
            <span className={styles.ad}>
              <b>SAVNET</b> Kokk fra julekroa. Sist sett ved fryseren.
            </span>
          </span>
        </div>
      </div>
    ),
  },
  {
    seconds: 4.5,
    caption: 'Kroa var stengt. Men det lyste fortsatt i ett av vinduene.',
    picture: (
      <div className={`${styles.shot} ${styles.nightStreet}`}>
        <span className={styles.moon} />
        <span className={styles.kro}>
          <span className={styles.kroSign}>Abakuas julekro</span>
          <span className={styles.kroWindow} />
          <span className={styles.kroDoor} />
        </span>
        <span className={styles.ground} />
        <span className={styles.walker}>
          <Shadow size={130} />
        </span>
      </div>
    ),
  },
  {
    seconds: 4,
    caption: 'Døra var ikke låst.',
    picture: (
      <div className={`${styles.shot} ${styles.doorShot}`}>
        <span className={styles.bigDoor}>
          <span className={styles.knob} />
        </span>
        <span className={styles.creak} />
      </div>
    ),
  },
];

type Props = { onDone: () => void };

const Intro = ({ onDone }: Props) => {
  const [scene, setScene] = useState(0);

  useEffect(() => {
    if (scene >= SCENES.length) {
      onDone();
      return;
    }
    const timer = window.setTimeout(
      () => setScene((previous) => previous + 1),
      SCENES[scene].seconds * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [scene, onDone]);

  if (scene >= SCENES.length) return null;

  return (
    <div
      className={styles.cinema}
      onClick={() => setScene((previous) => previous + 1)}
      role="presentation"
    >
      <div key={scene} className={styles.sceneWrap}>
        {SCENES[scene].picture}
        <p className={styles.caption}>{SCENES[scene].caption}</p>
      </div>
      <button
        type="button"
        className={styles.skip}
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
      >
        Hopp over ⏭
      </button>
    </div>
  );
};

export default Intro;
