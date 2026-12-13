import styles from './Nattevakt.module.css';
import { NightCow } from './sprites';
import type { Side } from './data';
import type { Night } from './game';

type Props = {
  night: Night;
  // Hvor du ser: 0 = helt til venstre, 1 = helt til høyre
  pan: number;
  // Tilfeldig verdi fra spill-løkka, brukes til å få lyset til å flimre
  flicker: number;
};

const SIDES: Side[] = ['V', 'H'];

const Office = ({ night, pan, flicker }: Props) => {
  const { state } = night;
  const out = state.phase === 'powerout';
  const eyes =
    out &&
    state.powerout.t >= state.powerout.eyesAt &&
    Math.sin(state.powerout.t * 9) > -0.3;

  return (
    <div
      className={styles.office}
      style={{ transform: `translateX(${-pan * 37.5}%)` }}
    >
      <div className={styles.officeWall}>
        {/* Plakater på veggen */}
        <span className={styles.posterEmployee}>
          <b>Månedens ansatt</b>
          <NightCow id="abaku" size={70} glow={false} />
        </span>
        <span className={styles.posterReadme}>
          <b>readme</b>
          <i>Nattevakt søkes</i>
        </span>
        <span className={styles.calendar}>
          <b>Desember</b>
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} className={i < 15 ? styles.crossed : ''} />
          ))}
        </span>
      </div>

      {SIDES.map((side) => {
        const lit = state.lights[side] && flicker > 0.12;
        const visitor = night.atDoor(side);
        const distant = night.inHall(side);
        return (
          <div
            key={side}
            className={`${styles.doorway} ${side === 'V' ? styles.left : styles.right}`}
          >
            {/* Gangen utenfor døra. Bare synlig når lyset er på */}
            <span className={`${styles.hall} ${lit ? styles.lit : ''}`}>
              {/* Lenger ute i gangen: liten og langt unna */}
              {lit && distant && (
                <span className={styles.distant}>
                  <NightCow
                    id={distant.id}
                    size="100%"
                    facing={side === 'V' ? 1 : -1}
                  />
                </span>
              )}
              {/* Rett i døra: stor og rett foran deg */}
              {lit && visitor && (
                <span className={styles.visitor}>
                  <NightCow
                    id={visitor.id}
                    size="100%"
                    facing={side === 'V' ? 1 : -1}
                  />
                </span>
              )}
              {side === 'V' && eyes && (
                <span className={styles.eyes}>
                  <i />
                  <i />
                </span>
              )}
            </span>
            <span
              className={`${styles.shutter} ${state.doors[side] ? styles.closed : ''}`}
            />
          </div>
        );
      })}

      {/* Vinduer ved siden av dørene: her ser du ut selv om døra er lukket */}
      {SIDES.map((side) => {
        const lit = state.lights[side] && flicker > 0.12;
        const visitor = night.atDoor(side);
        return (
          <div
            key={side}
            className={`${styles.window} ${side === 'V' ? styles.windowLeft : styles.windowRight}`}
          >
            <span className={`${styles.pane} ${lit ? styles.lit : ''}`}>
              {/* Kua som står rett utenfor døra kikker inn */}
              {lit && visitor && (
                <span
                  className={`${styles.peek} ${side === 'V' ? styles.peekLeft : styles.peekRight}`}
                >
                  <NightCow
                    id={visitor.id}
                    size="100%"
                    facing={side === 'V' ? 1 : -1}
                  />
                </span>
              )}
            </span>
            {/* Sprossene og et lite gjenskinn ligger oppå kua */}
            <span className={styles.glass} />
          </div>
        );
      })}

      {/* Knappene ved hver dør */}
      {SIDES.map((side) => (
        <div
          key={side}
          className={`${styles.panel} ${side === 'V' ? styles.panelLeft : styles.panelRight}`}
        >
          <button
            type="button"
            className={`${styles.doorButton} ${state.doors[side] ? styles.on : ''}`}
            onClick={() => night.toggleDoor(side)}
            disabled={out}
          >
            DØR
          </button>
          <button
            type="button"
            className={`${styles.lightButton} ${state.lights[side] ? styles.on : ''}`}
            onPointerDown={() => night.setLight(side, true)}
            onPointerUp={() => night.setLight(side, false)}
            onPointerLeave={() => night.setLight(side, false)}
            disabled={out}
          >
            LYS
          </button>
        </div>
      ))}

      {/* Skrivebordet med vifte, kaffe og papirer */}
      <div className={styles.desk}>
        <span className={styles.fan}>
          <span className={`${styles.blades} ${out ? styles.stopped : ''}`} />
        </span>
        <span className={styles.screen} />
        <span className={styles.coffee} />
        <span className={styles.papers} />
      </div>

      {out && <span className={styles.blackout} />}
    </div>
  );
};

export default Office;
