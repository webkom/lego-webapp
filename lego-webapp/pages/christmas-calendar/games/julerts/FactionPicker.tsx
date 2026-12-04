import cx from 'classnames';
import styles from './JuleRts.module.css';
import KindIcon, { TypeIcon } from './KindIcon';
import { STATS, TYPES } from './data';
import { FACTIONS, FACTION_IDS } from './factions';
import { SPRITES } from './sprites';
import type { UnitType } from './data';
import type { FactionId } from './factions';

type Props = {
  faction: FactionId;
  /** Picked by other players */
  taken?: FactionId[];
  onPick: (faction: FactionId) => void;
};

const FactionPicker = ({ faction, taken = [], onPick }: Props) => {
  const { soldiers, special } = FACTIONS[faction];
  const icons = SPRITES[faction][0];
  return (
    <>
      <div className={styles.factions}>
        {FACTION_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={faction === id}
            className={cx(styles.skill, faction === id && styles.learned)}
            disabled={taken.includes(id)}
            onClick={() => onPick(id)}
          >
            <KindIcon kind="elf" icons={SPRITES[id][0]} />
            <strong>{FACTIONS[id].name}</strong>
            <span>{FACTIONS[id].description}</span>
          </button>
        ))}
      </div>
      <div className={styles.factions}>
        {[...soldiers, special].map((kind) => (
          <span key={kind} className={styles.unit}>
            <KindIcon kind={kind} icons={icons} />
            <strong>{STATS[kind].name}</strong>
            <span>{STATS[kind].hint}</span>
          </span>
        ))}
      </div>
      <ul className={styles.types}>
        {(Object.keys(TYPES) as UnitType[]).map((type) => (
          <li key={type} className={styles.beats}>
            <TypeIcon type={type} />
            <span className={styles.sentence}>
              {TYPES[type].plural} er gode mot
            </span>
            <TypeIcon type={TYPES[type].beats} />
            {TYPES[TYPES[type].beats].plural}
          </li>
        ))}
      </ul>
    </>
  );
};

export default FactionPicker;
