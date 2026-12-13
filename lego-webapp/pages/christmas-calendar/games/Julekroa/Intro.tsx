import { Button } from '@webkom/lego-bricks';
import { useEffect, useState } from 'react';
import styles from './Julekroa.module.css';
import { GUESTS } from './data';
import { Abaku, Cow } from './parts';
import type { ReactNode } from 'react';

const GEIR = GUESTS.find((guest) => guest.org === 'backup') ?? GUESTS[0];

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

const Newspaper = ({ small }: { small?: boolean }) => (
  <span className={small ? styles.paperSmall : styles.newspaper}>
    <span className={styles.masthead}>readme</span>
    {!small && (
      <>
        <span className={styles.dateline}>
          Mandag 30. november · Nr. 47 · Kr 25,–
        </span>
        <span className={styles.headline}>Rekordmange kuer i kø for ribbe</span>
        <span className={styles.columns}>
          <span className={styles.lines} />
          <span className={styles.lines} />
        </span>
        <span className={styles.ads}>
          <span className={styles.ad}>
            <b>SELGES</b> Kalkulator, lite brukt. Kun brukt til eksamen.
          </span>
          <span className={`${styles.ad} ${styles.theAd}`}>
            <b>KOKK SØKES</b> til julekroa! Må tåle varme, lange køer og
            lutefisk. Ingen erfaring nødvendig. Start mandag.
            {/* Den røde tusjsirkelen tegnes rundt annonsen */}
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
            <b>TAPT</b> Én hanske. Venstre. Finner kan beholde den høyre.
          </span>
          <span className={styles.ad}>
            <b>KJØPES</b> Ribbe. Mye ribbe. Ring etter kl. 16.
          </span>
        </span>
      </>
    )}
  </span>
);

type Scene = { seconds: number; caption: string; picture: ReactNode };

const SCENES: Scene[] = [
  {
    seconds: 4.5,
    caption: 'Desember. Abaku var blakk, sulten og helt uten planer for jula.',
    picture: (
      <div className={`${styles.shot} ${styles.home}`}>
        <span className={styles.homeWindow}>
          <Snow />
        </span>
        <span className={styles.homeAbaku}>
          <Abaku size={150} />
        </span>
        <span className={styles.homeTable} />
        <span className={styles.homePaper}>
          <Newspaper small />
        </span>
        <span className={styles.mug}>
          <i />
          <i />
        </span>
      </div>
    ),
  },
  {
    seconds: 5,
    caption: 'Men så, nederst på side sju …',
    picture: (
      <div className={`${styles.shot} ${styles.closeUp}`}>
        <Newspaper />
      </div>
    ),
  },
  {
    seconds: 4,
    caption: 'Abaku løp gjennom snøen uten å stoppe for noe.',
    picture: (
      <div className={`${styles.shot} ${styles.street}`}>
        <Snow />
        <span className={styles.facade}>
          <span className={styles.facadeSign}>Julekroa</span>
          <span className={styles.facadeWindow} />
          <span className={styles.facadeDoor} />
          <span className={`${styles.facadeWindow} ${styles.right}`} />
        </span>
        <span className={styles.streetGround} />
        <span className={styles.runner}>
          <Abaku size={96} />
        </span>
      </div>
    ),
  },
  {
    seconds: 8.5,
    caption: 'Gamle-Geir hadde stått bak disken i førti år.',
    picture: (
      <div className={`${styles.shot} ${styles.handover}`}>
        <span className={styles.wall}>
          <span className={styles.garland} />
        </span>
        <span className={styles.floor} />
        <span className={styles.handAbaku}>
          <Abaku size={140} />
        </span>
        <span className={styles.handGeir}>
          <Cow guest={GEIR} size={170} facing={-1} />
        </span>
        <span
          className={`${styles.say} ${styles.sayRight}`}
          style={{ animationDelay: '0.4s' }}
        >
          Så kjekt at du vil føre tradisjonen videre. Kyrne gleder seg til vår
          julemat, så sørg for at du gjør en god jobb nå.
        </span>
        <span className={styles.key} aria-hidden>
          🔑
        </span>
        <span
          className={`${styles.say} ${styles.sayLeft}`}
          style={{ animationDelay: '4s' }}
        >
          Når begynner jeg?
        </span>
        <span
          className={`${styles.say} ${styles.sayRight} ${styles.sayLow}`}
          style={{ animationDelay: '5.8s' }}
        >
          Nå. Det står kuer i kø.
        </span>
      </div>
    ),
  },
];

type Props = {
  onDone: () => void;
};

const Intro = ({ onDone }: Props) => {
  const [scene, setScene] = useState(0);
  const finished = scene >= SCENES.length;

  // Hver scene går videre av seg selv når tiden er ute
  useEffect(() => {
    if (finished) return;
    const timer = window.setTimeout(
      () => setScene((previous) => previous + 1),
      SCENES[scene].seconds * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [scene, finished]);

  return (
    <div className={styles.game}>
      <div
        className={styles.cinema}
        onClick={() => !finished && setScene((previous) => previous + 1)}
        role="presentation"
      >
        {finished ? (
          <div className={`${styles.shot} ${styles.titleCard}`}>
            <Snow />
            <span className={styles.titleSmall}>Webkom presenterer</span>
            <h2 className={`${styles.outlined} ${styles.titleBig}`}>
              Abakuas julekro
            </h2>
            <Button dark size="large" onPress={onDone}>
              Start uka
            </Button>
          </div>
        ) : (
          // key gjør at animasjonene starter på nytt for hver scene
          <div key={scene} className={styles.sceneWrap}>
            {SCENES[scene].picture}
            <p className={styles.caption}>{SCENES[scene].caption}</p>
          </div>
        )}
        {!finished && (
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
        )}
      </div>
    </div>
  );
};

export default Intro;
