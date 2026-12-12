import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { useEffect, useState } from 'react';
import styles from './JuleRpg.module.css';
import { ItemSprite } from './PixelIcon';
import { RARITY_COLORS, RARITY_NAMES, isGear } from './data';
import type { Item, Rarity } from './data';
import type { CSSProperties } from 'react';

const ORDER = Object.keys(RARITY_NAMES) as Rarity[];

/** Shakes the sack, bursts it in the colour of the best item and pops the items out */
export const LootReveal = ({
  sack,
  items,
  onDone,
}: {
  sack: Item;
  items: Item[];
  onDone: () => void;
}) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(true), 750);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) {
    return (
      <div className={styles.lootStage}>
        <span className={cx(styles.lootSack, styles.lootShaking)}>
          <ItemSprite item={sack} size={96} />
        </span>
        <p className={styles.itemMeta}>Åpner…</p>
      </div>
    );
  }

  const best = items.reduce<Rarity>(
    (top, item) =>
      ORDER.indexOf(item.rarity) > ORDER.indexOf(top) ? item.rarity : top,
    'common',
  );
  return (
    <div
      className={styles.lootStage}
      style={{ '--burst': RARITY_COLORS[best] } as CSSProperties}
    >
      <div className={styles.lootBurst} />
      <div className={styles.lootItems}>
        {items.map((item, i) => (
          <div
            key={item.id}
            className={cx(
              styles.lootItem,
              item.rarity === best && styles.lootBest,
            )}
            style={
              {
                '--rarity': RARITY_COLORS[item.rarity],
                '--delay': `${0.25 + i * 0.3}s`,
              } as CSSProperties
            }
          >
            <ItemSprite item={item} size={48} />
            <strong style={{ color: RARITY_COLORS[item.rarity] }}>
              {item.name}
              {(item.amount ?? 1) > 1 && ` ×${item.amount}`}
            </strong>
            <span className={styles.itemMeta}>
              {RARITY_NAMES[item.rarity]}
              {isGear(item) && ` · nivå ${item.level}`}
            </span>
          </div>
        ))}
      </div>
      <p className={styles.itemMeta}>Lagt i ryggsekken.</p>
      <Button onPress={onDone}>Ferdig</Button>
    </div>
  );
};
