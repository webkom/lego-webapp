import styles from './JuleRts.module.css';
import { STATS, TYPES } from './data';
import { TYPE_SPRITES } from './sprites';
import type { Kind, UnitType } from './data';
import type { Sprite } from './sprites';

type Props = { kind: Kind; icons: Record<Kind, Sprite> };

export const TypeIcon = ({ type }: { type: UnitType }) => (
  <img
    src={TYPE_SPRITES[type].src}
    alt={TYPES[type].name}
    className={styles.typeIcon}
  />
);

const KindIcon = ({ kind, icons }: Props) => {
  const { name, type } = STATS[kind];
  return (
    <span className={styles.kindIcon}>
      <img src={icons[kind].src} alt={name} />
      {type && <TypeIcon type={type} />}
    </span>
  );
};

export default KindIcon;
