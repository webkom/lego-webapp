import { mulberry } from '../engine/math';
import styles from './Julebrev.module.css';
import type { CSSProperties } from 'react';

const random = mulberry(24);
const between = (lo: number, hi: number) => lo + random() * (hi - lo);

const STARS = Array.from({ length: 45 }, () => ({
  x: between(0, 800),
  y: between(0, 260),
  r: between(0.7, 2),
  delay: between(0, 4),
}));

const FLAKES = Array.from({ length: 40 }, () => ({
  left: `${between(0, 100)}%`,
  '--size': `${between(3, 8)}px`,
  '--drift': `${between(-40, 40)}px`,
  '--fall': `${between(8, 18)}s`,
  animationDelay: `${between(-18, 0)}s`,
  opacity: between(0.4, 0.95),
}));

const LIGHTS = ['#ffd166', '#ff6b6b', '#7fd1ff', '#ffd166', '#ff9ff3'];
const BULBS = [
  [-12, -92],
  [10, -84],
  [-22, -58],
  [2, -54],
  [24, -50],
  [-34, -24],
  [-10, -20],
  [14, -18],
  [36, -14],
];

const Spruce = ({
  x,
  y,
  scale,
  lit = false,
}: {
  x: number;
  y: number;
  scale: number;
  lit?: boolean;
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect x="-6" y="-8" width="12" height="20" fill="#3d2718" />
    <path
      d="M0 -140 L26 -92 H15 L38 -52 H24 L52 -4 H-52 L-24 -52 H-38 L-15 -92 H-26Z"
      fill={lit ? '#1f5a41' : '#173d3a'}
    />
    <path
      d="M0 -140 L12 -118 Q0 -112 -12 -118Z M-26 -92 L-15 -92 L-20 -101Z M26 -92 L15 -92 L20 -101Z M-38 -52 H-24 L-30 -64Z M38 -52 H24 L30 -64Z"
      fill="#e8f1fa"
    />
    {lit && (
      <>
        {BULBS.map(([bx, by], i) => (
          <circle
            key={i}
            className={styles.bulb}
            style={{ animationDelay: `${(i % 3) * 0.7}s` }}
            cx={bx}
            cy={by}
            r="4"
            fill={LIGHTS[i % LIGHTS.length]}
          />
        ))}
        <path
          className={styles.topStar}
          d="M0 -160 l5 10 11 1.5 -8 8 2 11 -10-5 -10 5 2-11 -8-8 11-1.5Z"
          fill="#ffd166"
        />
      </>
    )}
  </g>
);

/** Christmas Eve outside a cabin, always behind everything else */
const Scene = () => (
  <div className={styles.scene} aria-hidden>
    <svg viewBox="0 0 800 560" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="julebrev-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1733" />
          <stop offset="0.6" stopColor="#23407a" />
          <stop offset="1" stopColor="#5b6fae" />
        </linearGradient>
        <radialGradient id="julebrev-glow">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="-1200" width="800" height="1201" fill="#0b1733" />
      <rect width="800" height="560" fill="url(#julebrev-sky)" />
      {STARS.map((s, i) => (
        <circle
          key={i}
          className={styles.star}
          style={{ animationDelay: `${s.delay}s` }}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#fff"
        />
      ))}
      <circle cx="640" cy="90" r="62" fill="#fdf3d0" opacity="0.12" />
      <circle cx="640" cy="90" r="38" fill="#fdf3d0" />

      <path
        d="M0 380 L120 270 L210 340 L330 240 L470 350 L590 260 L800 370 V560 H0Z"
        fill="#2c4478"
      />
      <path
        d="M330 240 L372 273 L345 268 L325 285 L300 265Z M120 270 L150 294 L124 290 L98 291Z M590 260 L632 282 L598 280 L560 283Z"
        fill="#dbe7f7"
      />
      {[20, 75, 300, 350, 400, 455, 505, 740, 790].map((x, i) => (
        <Spruce key={x} x={x} y={395} scale={0.45 + (i % 3) * 0.1} />
      ))}
      <path d="M0 395 Q200 350 420 392 T800 375 V560 H0Z" fill="#c9d9ef" />

      <circle cx="180" cy="385" r="150" fill="url(#julebrev-glow)" />
      <g transform="translate(90 290)">
        <g className={styles.smoke} fill="#dfe7f5">
          <circle cx="140" cy="-20" r="7" />
          <circle cx="146" cy="-36" r="10" />
          <circle cx="156" cy="-56" r="13" />
        </g>
        <rect x="128" y="-8" width="22" height="42" fill="#6a4a3f" />
        <rect x="124" y="-13" width="30" height="8" rx="4" fill="#f4f9ff" />
        <rect x="10" y="45" width="160" height="82" fill="#a3262c" />
        <path
          d="M10 60 H170 M10 76 H170 M10 92 H170 M10 108 H170"
          stroke="#861c22"
          strokeWidth="2"
        />
        <path d="M-8 52 L90 -14 L188 52Z" fill="#a3262c" />
        <path
          d="M-14 56 L90 -20 L194 56 L184 60 L90 -4 L-4 60Z"
          fill="#f4f9ff"
        />
        <g fill="#ffd98a" stroke="#fff" strokeWidth="4">
          <rect x="28" y="66" width="36" height="32" />
          <rect x="116" y="66" width="36" height="32" />
          <circle cx="90" cy="28" r="9" />
        </g>
        <path
          d="M46 66 V98 M28 82 H64 M134 66 V98 M116 82 H152"
          stroke="#fff"
          strokeWidth="3"
        />
        <rect
          x="76"
          y="72"
          width="28"
          height="55"
          fill="#2d4f3e"
          stroke="#fff"
          strokeWidth="4"
        />
        <circle
          cx="90"
          cy="88"
          r="7"
          fill="none"
          stroke="#7cc08d"
          strokeWidth="4"
        />
        <circle cx="90" cy="95" r="2.5" fill="#e0352b" />
      </g>
      <Spruce x={650} y={450} scale={1.35} lit />
      <path d="M0 430 Q230 400 430 445 T800 435 V560 H0Z" fill="#eaf2fc" />
      <path d="M0 500 Q260 465 520 505 T800 490 V560 H0Z" fill="#fff" />
    </svg>
    <div className={styles.snow}>
      {FLAKES.map((flake, i) => (
        <i key={i} style={flake as CSSProperties} />
      ))}
    </div>
  </div>
);

export default Scene;
