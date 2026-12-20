import cx from 'classnames';
import { useEffect, useRef } from 'react';
import styles from './Pepperkakebyen.module.css';
import { SPRITE_H, SPRITE_W, framesOf } from './art';
import type { Design } from './figure';

type Props = {
  design: Design;
  name: string;
  title: string;
  caught?: boolean;
};

/** A gingerbread person, big enough to see every dot of icing */
const Poster = ({ design, name, title, caught = false }: Props) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
    ctx.drawImage(framesOf(design)[0], 0, 0);
  }, [design]);

  return (
    <figure className={cx(styles.poster, caught && styles.caught)}>
      <span className={styles.posterTitle}>{title}</span>
      <canvas
        ref={ref}
        className={styles.posterArt}
        width={SPRITE_W}
        height={SPRITE_H}
        role="img"
        aria-label={`Pepperkakemannen til ${name}`}
      />
      <figcaption className={styles.posterName}>{name}</figcaption>
      {caught && <span className={styles.stamp}>Tatt!</span>}
    </figure>
  );
};

export default Poster;
