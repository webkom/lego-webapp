import cx from 'classnames';
import styles from './JuleRts.module.css';
import KindIcon, { TypeIcon } from './KindIcon';
import { STATS, TYPES } from './data';
import { LEADERS, LEADER_IDS } from './leaders';
import { SPRITES } from './sprites';
import type { UnitType } from './data';
import type { LeaderId } from './leaders';

type Props = {
  leader: LeaderId;
  onPick: (leader: LeaderId) => void;
  /** Only the leaders, without their units and buildings */
  isSimple?: boolean;
};

const LeaderPicker = ({ leader, onPick, isSimple = false }: Props) => {
  const { soldiers, special } = LEADERS[leader];
  const icons = SPRITES[leader][0];
  return (
    <>
      <div className={styles.leaders}>
        {LEADER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={leader === id}
            className={cx(styles.skill, leader === id && styles.learned)}
            onClick={() => onPick(id)}
          >
            <KindIcon kind="elf" icons={SPRITES[id][0]} />
            <strong>{LEADERS[id].name}</strong>
            <span>{LEADERS[id].description}</span>
          </button>
        ))}
      </div>
      {!isSimple && (
        <>
          <div className={styles.leaders}>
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
      )}
    </>
  );
};

export default LeaderPicker;
