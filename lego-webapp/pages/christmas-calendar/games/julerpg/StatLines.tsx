import cx from 'classnames';
import styles from './JuleRpg.module.css';
import { itemBaseStats, itemBonusStats } from './data';
import type { Item, ItemStats } from './data';

export type StatKey = keyof ItemStats;

export const STAT_COLORS: Record<StatKey, string> = {
  atk: '#e5533d',
  def: '#4fa3ff',
  hp: '#43a047',
  crit: '#e0a800',
  haste: '#17a2b8',
  block: '#7e9cb8',
};

export const ROLLED_COLOR = '#d16bd9';

export const STAT_NAMES: [StatKey, string][] = [
  ['atk', 'Angrep'],
  ['def', 'Forsvar'],
  ['hp', 'Liv'],
  ['crit', 'Teknikk'],
  ['haste', 'Angreps­hastighet'],
  ['block', 'Blokk'],
];

export const statValue = (key: StatKey, value: number) =>
  `${value}${key === 'haste' ? '%' : ''}`;

/** The item's own stats in their stat colors, then its rolled stats in one shared color */
export const StatLines = ({
  item,
  compare,
  tiles,
}: {
  item: Item;
  compare?: Item | null;
  tiles?: boolean;
}) => {
  const base = itemBaseStats(item);
  const rolled = itemBonusStats(item);
  const lines = [
    ...STAT_NAMES.filter(([key]) => base[key] > 0).map(([key, label]) => ({
      key,
      label,
      value: base[key],
      rolled: false,
    })),
    ...STAT_NAMES.filter(([key]) => rolled[key] > 0).map(([key, label]) => ({
      key,
      label,
      value: rolled[key],
      rolled: true,
    })),
  ];
  const diffShown = new Set<StatKey>();
  const diffFor = (key: StatKey) => {
    if (!compare || diffShown.has(key)) return 0;
    diffShown.add(key);
    return (item[key] ?? 0) - (compare[key] ?? 0);
  };
  const Wrap = tiles ? 'div' : 'span';
  return (
    <Wrap className={tiles ? styles.detailStats : styles.stats}>
      {lines.map(({ key, label, value, rolled: isRolled }) => {
        const diff = diffFor(key);
        const color = isRolled ? ROLLED_COLOR : STAT_COLORS[key];
        return tiles ? (
          <div
            key={`${key}-${isRolled}`}
            className={cx(isRolled && styles.rolledTile)}
          >
            <span>{label}</span>
            <strong style={{ color }}>+{statValue(key, value)}</strong>
            {diff !== 0 && (
              <em className={diff > 0 ? styles.diffUp : styles.diffDown}>
                {diff > 0 ? `+${diff}` : diff}
              </em>
            )}
          </div>
        ) : (
          <span key={`${key}-${isRolled}`} style={{ color }}>
            +{statValue(key, value)} {label.replace('­', '').toLowerCase()}
          </span>
        );
      })}
    </Wrap>
  );
};

/** Stat by stat: this item, what you wear, and the difference */
export const CompareTable = ({
  item,
  compare,
}: {
  item: Item;
  compare: Item;
}) => (
  <div className={styles.statCompare}>
    <span />
    <span className={styles.statCompareHead}>Denne</span>
    <span className={styles.statCompareHead}>På deg</span>
    <span />
    {STAT_NAMES.filter(
      ([key]) => (item[key] ?? 0) > 0 || (compare[key] ?? 0) > 0,
    ).map(([key, label]) => {
      const mine = item[key] ?? 0;
      const theirs = compare[key] ?? 0;
      const diff = mine - theirs;
      return [
        <span key={`${key}-label`} style={{ color: STAT_COLORS[key] }}>
          {label}
        </span>,
        <span key={`${key}-mine`}>{statValue(key, mine)}</span>,
        <span key={`${key}-theirs`}>{statValue(key, theirs)}</span>,
        <span
          key={`${key}-diff`}
          className={
            diff > 0 ? styles.diffUp : diff < 0 ? styles.diffDown : undefined
          }
        >
          {diff > 0 ? `+${diff}` : diff < 0 ? diff : ''}
        </span>,
      ];
    })}
  </div>
);
