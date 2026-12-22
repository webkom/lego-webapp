import styles from './Melkekrigen.module.css';
import { duration } from './format';
import { cowSprite } from './render';
import { income, tankRoom } from './rules';
import { urlOf } from './scene';
import type { Cow, Farm } from './rules';

export const CowIcon = ({ cow }: { cow: Cow }) => (
  <img className={styles.cow} src={urlOf(cowSprite(cow))} alt="" />
);

/** A stat, compared with the best cow */
export const Meter = ({
  name,
  value,
  max,
}: {
  name: string;
  value: number;
  max: number;
}) => (
  <div>
    <dt>{name}</dt>
    <dd>
      <span className={styles.meter}>
        <span style={{ width: `${(value / max) * 100}%` }} />
      </span>
      {value}
    </dd>
  </div>
);

export const Wait = ({ farm, cost }: { farm: Farm; cost: number }) => {
  if (farm.milk >= cost) return null;
  const ms = ((cost - farm.milk) / income(farm)) * 60_000;
  return (
    <span className={styles.note}>
      {cost > tankRoom(farm)
        ? 'Du trenger en større melketank'
        : `Nok melk om ${duration(ms)}`}
    </span>
  );
};
