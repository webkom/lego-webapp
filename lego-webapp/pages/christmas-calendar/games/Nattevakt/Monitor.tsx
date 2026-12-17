import { useEffect, useRef } from 'react';
import styles from './Nattevakt.module.css';
import { CAMS } from './data';
import { roomOf } from './game';
import { NightCow } from './sprites';
import type { Room } from './data';
import type { Night } from './game';

// Hvor rommene ligger på kartet (prosent), med vaktrommet nederst i midten
const MAP: Record<string, { x: number; y: number; w: number; h: number }> = {
  disk: { x: 36, y: 4, w: 28, h: 18 },
  sal: { x: 8, y: 28, w: 32, h: 22 },
  kjokken: { x: 60, y: 28, w: 32, h: 22 },
  kjol: { x: 2, y: 4, w: 26, h: 18 },
  gangV: { x: 20, y: 56, w: 16, h: 30 },
  gangH: { x: 64, y: 56, w: 16, h: 30 },
  dorV: { x: 22, y: 88, w: 17, h: 10 },
  dorH: { x: 61, y: 88, w: 17, h: 10 },
};

const ROOM_CLASS: Record<string, string> = {
  disk: styles.roomDisk,
  sal: styles.roomSal,
  kjokken: styles.roomKjokken,
  kjol: styles.roomKjol,
  gangV: styles.roomGang,
  gangH: styles.roomGang,
  dorV: styles.roomDor,
  dorH: styles.roomDor,
};

// Kornete bildestøy, tegnet på en liten canvas og skalert opp
const Static = ({ strength }: { strength: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(96, 54);
    const timer = window.setInterval(() => {
      for (let i = 0; i < image.data.length; i += 4) {
        const v = Math.random() * 255;
        image.data[i] = v;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    }, 70);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <canvas
      ref={canvas}
      width={96}
      height={54}
      className={styles.static}
      style={{ opacity: 0.12 + strength }}
      aria-hidden
    />
  );
};

type Props = { night: Night };

const Monitor = ({ night }: Props) => {
  const { state } = night;
  const cam = CAMS.find((c) => c.id === state.cam) ?? CAMS[0];
  const here = state.cows.filter((cow) => roomOf(cow) === state.cam);

  return (
    <div className={styles.monitor}>
      <div className={styles.feed}>
        <div className={`${styles.room} ${ROOM_CLASS[state.cam]}`}>
          <span className={styles.roomProps} />
          {here.map((cow, i) => (
            <span
              key={cow.id}
              className={styles.camCow}
              style={{ left: `${18 + i * 22}%`, zIndex: 5 - i }}
            >
              <NightCow id={cow.id} size="100%" facing={i % 2 ? -1 : 1} />
            </span>
          ))}
        </div>
        <Static strength={state.glitch > 0 ? 0.75 : 0} />
        <span className={styles.scanlines} />
        <span className={styles.camLabel}>
          <i className={styles.rec} /> {cam.label} · {cam.name}
        </span>
      </div>

      <div className={styles.map}>
        <span className={styles.mapTitle}>Abakuas julekro</span>
        {CAMS.map((c) => {
          const box = MAP[c.id];
          return (
            <button
              key={c.id}
              type="button"
              className={`${styles.mapRoom} ${c.id === state.cam ? styles.active : ''}`}
              style={{
                left: `${box.x}%`,
                top: `${box.y}%`,
                width: `${box.w}%`,
                height: `${box.h}%`,
              }}
              onClick={() => night.viewCam(c.id as Room)}
            >
              <b>{c.label}</b>
              <span>{c.name}</span>
            </button>
          );
        })}
        <span className={styles.mapYou}>DEG</span>
      </div>
    </div>
  );
};

export default Monitor;
