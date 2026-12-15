import { useEffect, useMemo, useState } from 'react';
import { Van } from '~/pages/christmas-calendar/games/Julekroa/Intro';
import styles from './Nattevakt.module.css';
import { NightCow } from './sprites';
import type { ReactNode } from 'react';

/*
 * Introen: du (Abaku) kjører hjem fra julekroa i jobbilen og setter deg i
 * sofaen. Så ringer Gamle-Geir: noe mystisk skjedde på kroa i går natt, og
 * han trenger en nattevakt. Du kjører tilbake og går inn på kontoret.
 * Trykk for å gå videre.
 */
type Scene = { seconds: number; caption: string; picture: ReactNode };

// Stua hjemme: sofaen, en lampe og et vindu med snø
const LivingRoom = ({ children }: { children?: ReactNode }) => (
  <div className={`${styles.shot} ${styles.livingRoom}`}>
    <span className={styles.homeWindow} />
    <span className={styles.lamp} />
    <span className={styles.sofa}>
      <span className={styles.sofaBack} />
      <span className={styles.sofaSeat} />
    </span>
    <span className={styles.sofaCow}>
      <NightCow id="abaku" size={120} glow={false} />
    </span>
    <span className={styles.coffeeTable} />
    {children}
  </div>
);

const scenesFor = (name: string): Scene[] => [
  {
    seconds: 4.5,
    caption: `En sen kveld i desember. ${name} kjører hjem etter en lang dag på julekroa.`,
    picture: (
      <div className={`${styles.shot} ${styles.nightStreet}`}>
        <span className={styles.moon} />
        <span className={styles.home}>
          <span className={styles.homeLight} />
        </span>
        <span className={styles.ground} />
        <span className={styles.vanLane}>
          <Van />
        </span>
      </div>
    ),
  },
  {
    seconds: 4,
    caption: `Endelig hjemme. ${name} synker ned i sofaen.`,
    picture: <LivingRoom />,
  },
  {
    seconds: 3,
    caption: 'Da ringer telefonen.',
    picture: (
      <LivingRoom>
        <span className={styles.phone}>
          <span className={styles.phoneScreen}>Gamle-Geir</span>
        </span>
        <span className={styles.ring}>RING RING</span>
      </LivingRoom>
    ),
  },
  {
    seconds: 7,
    caption: '',
    picture: (
      <div className={`${styles.shot} ${styles.callShot}`}>
        <span className={styles.caller}>
          <NightCow id="geir" size={150} glow={false} />
        </span>
        <p className={styles.callBubble}>
          Hei {name}, det er Geir. Det skjedde noe mystisk på julekroa i går
          natt. Jeg trenger en nattevakt, og du er den eneste jeg stoler på. Kan
          du ta vakta i natt?
        </p>
      </div>
    ),
  },
  {
    seconds: 4.5,
    caption: `${name} kjører tilbake til kroa. Det lyser fortsatt i ett av vinduene.`,
    picture: (
      <div className={`${styles.shot} ${styles.nightStreet}`}>
        <span className={styles.moon} />
        <span className={styles.kro}>
          <span className={styles.kroSign}>Abakuas julekro</span>
          <span className={styles.kroWindow} />
          <span className={styles.kroDoor} />
        </span>
        <span className={styles.ground} />
        <span className={styles.vanLane}>
          <Van />
        </span>
      </div>
    ),
  },
  {
    seconds: 4,
    caption: `${name} låser seg inn på kontoret.`,
    picture: (
      <div className={`${styles.shot} ${styles.doorShot}`}>
        <span className={styles.bigDoor}>
          <span className={styles.doorPlate}>Kontor</span>
          <span className={styles.knob} />
        </span>
      </div>
    ),
  },
];

type Props = { name: string; onDone: () => void };

const Intro = ({ name, onDone }: Props) => {
  const [scene, setScene] = useState(0);
  const scenes = useMemo(() => scenesFor(name), [name]);

  useEffect(() => {
    if (scene >= scenes.length) {
      onDone();
      return;
    }
    const timer = window.setTimeout(
      () => setScene((previous) => previous + 1),
      scenes[scene].seconds * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [scene, scenes, onDone]);

  if (scene >= scenes.length) return null;

  return (
    <div
      className={styles.cinema}
      onClick={() => setScene((previous) => previous + 1)}
      role="presentation"
    >
      <div key={scene} className={styles.sceneWrap}>
        {scenes[scene].picture}
        {scenes[scene].caption && (
          <p className={styles.caption}>{scenes[scene].caption}</p>
        )}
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
