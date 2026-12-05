import cx from 'classnames';
import { useEffect, useRef } from 'react';
import styles from './JuleRpg.module.css';
import { ghostSprite, itemSprite } from './pixelArt';
import type { Item, Slot } from './data';

export const ItemSprite = ({
  item,
  slot,
  size = 34,
}: {
  item: Item | null;
  slot?: Slot | null;
  size?: number;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    const sprite = item ? itemSprite(item) : slot ? ghostSprite(slot) : null;
    if (sprite) ctx.drawImage(sprite, 0, 0);
  }, [item, slot]);
  if (!item && !slot) return null;
  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      className={cx(styles.pixelSprite, !item && styles.itemSpriteGhost)}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
};
