import cx from 'classnames';
import styles from './Julebrev.module.css';
import type { CSSProperties } from 'react';

const COUNT = 16;
const COLORS = ['#ffd166', '#fff8ea', '#ff8a80', '#9fe0b8'];

const SPARKS = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2;
  const reach = 90 + (i % 3) * 45;
  return {
    '--x': `${Math.round(Math.cos(angle) * reach)}px`,
    '--y': `${Math.round(Math.sin(angle) * reach)}px`,
    color: COLORS[i % COLORS.length],
    fontSize: `${0.9 + (i % 3) * 0.4}rem`,
  } as CSSProperties;
});

/** A burst of stars. The class decides where and when */
const Sparks = ({ className }: { className: string }) => (
  <span className={cx(styles.sparks, className)} aria-hidden>
    {SPARKS.map((style, i) => (
      <i key={i} style={style}>
        ★
      </i>
    ))}
  </span>
);

export default Sparks;
