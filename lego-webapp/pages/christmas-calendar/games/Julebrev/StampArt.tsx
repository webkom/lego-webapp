import cx from 'classnames';
import styles from './Julebrev.module.css';
import type { Stamp } from './mailbag';
import type { ReactNode } from 'react';

export const STAMP_NAMES: Record<Stamp, string> = {
  nisse: 'Nisse',
  gran: 'Juletre',
  stjerne: 'Stjerne',
  hjerte: 'Julekurv',
  pepperkake: 'Pepperkake',
};

const ART: Record<Stamp, { color: string; art: ReactNode }> = {
  nisse: {
    color: '#2f6b4f',
    art: (
      <>
        <path d="M11 27 Q12 11 25 9 L22 13 Q29 19 29 27Z" fill="#c8232c" />
        <circle cx="25.5" cy="9.5" r="2.5" fill="#fff" />
        <path d="M12 28 Q12 43 20 45 Q28 43 28 28Z" fill="#fff" />
        <path d="M14 28 H26 V32 Q20 36 14 32Z" fill="#f3c9a5" />
        <rect x="10" y="25" width="20" height="4" rx="2" fill="#fff" />
        <circle cx="17.5" cy="31" r="1" fill="#222" />
        <circle cx="22.5" cy="31" r="1" fill="#222" />
        <circle cx="20" cy="33.5" r="1.6" fill="#e07a5f" />
      </>
    ),
  },
  gran: {
    color: '#a51d26',
    art: (
      <>
        <rect x="18" y="38" width="4" height="6" fill="#6b4226" />
        <path
          d="M20 11 L27 21 H24 L30 30 H26 L32 39 H8 L14 30 H10 L16 21 H13Z"
          fill="#3f8f5f"
        />
        <path
          d="M20 7 l1.5 3 3.5.500 -2.5 2.5 .500 3.5 -3-1.7 -3 1.7 .500-3.5 -2.5-2.5 3.5-.500Z"
          fill="#ffd166"
        />
        <circle cx="17" cy="25" r="1.5" fill="#ffd166" />
        <circle cx="23" cy="28" r="1.5" fill="#ff8a80" />
        <circle cx="15" cy="35" r="1.5" fill="#ff8a80" />
        <circle cx="25" cy="36" r="1.5" fill="#ffd166" />
      </>
    ),
  },
  stjerne: {
    color: '#1f3a68',
    art: (
      <>
        <path
          d="M20 10 L23.5 21 H35 L25.7 28 L29 39 L20 32.3 L11 39 L14.3 28 L5 21 H16.5Z"
          fill="#ffd166"
        />
        <circle cx="8" cy="12" r="1" fill="#fff" />
        <circle cx="32" cy="13" r="1.3" fill="#fff" />
        <circle cx="33" cy="42" r="1" fill="#fff" />
        <circle cx="7" cy="41" r="1.3" fill="#fff" />
      </>
    ),
  },
  hjerte: {
    color: '#f4e7d3',
    art: (
      <>
        <path
          d="M14 22 Q20 2 26 22"
          fill="none"
          stroke="#c8232c"
          strokeWidth="2"
        />
        <g transform="translate(20 41) rotate(-135)">
          <path d="M0 0 H14 V9 A7 7 0 0 1 14 14 H0Z" fill="#c8232c" />
          <path d="M0 0 H14 V14 H0Z" fill="#c8232c" />
          <path d="M14 0 A7 7 0 0 1 14 14Z" fill="#c8232c" />
          <path d="M0 14 A7 7 0 0 0 14 14Z" fill="#fff" />
          <path
            d="M0 0H4.67V4.67H0Z M9.33 0H14V4.67H9.33Z M4.67 4.67H9.33V9.33H4.67Z M0 9.33H4.67V14H0Z M9.33 9.33H14V14H9.33Z"
            fill="#fff"
          />
        </g>
      </>
    ),
  },
  pepperkake: {
    color: '#3b7a8c',
    art: (
      <>
        <g fill="#a9642c">
          <circle cx="20" cy="16" r="6.5" />
          <rect x="8" y="22" width="24" height="6.5" rx="3.25" />
          <rect x="14" y="20" width="12" height="16" rx="4" />
          <rect x="13" y="31" width="6.5" height="13" rx="3.25" />
          <rect x="20.5" y="31" width="6.5" height="13" rx="3.25" />
        </g>
        <circle cx="17.8" cy="15" r="1" fill="#fff" />
        <circle cx="22.2" cy="15" r="1" fill="#fff" />
        <path
          d="M17 18 Q20 20.5 23 18"
          fill="none"
          stroke="#fff"
          strokeLinecap="round"
        />
        <circle cx="20" cy="26" r="1.2" fill="#c8232c" />
        <circle cx="20" cy="31" r="1.2" fill="#c8232c" />
      </>
    ),
  },
};

const StampArt = ({
  stamp,
  className,
}: {
  stamp: Stamp;
  className?: string;
}) => (
  <span className={cx(styles.stamp, className)}>
    <svg
      viewBox="0 0 40 50"
      role="img"
      aria-label={`Frimerke: ${STAMP_NAMES[stamp]}`}
    >
      <rect width="40" height="50" fill={ART[stamp].color} />
      {ART[stamp].art}
    </svg>
  </span>
);

export default StampArt;
