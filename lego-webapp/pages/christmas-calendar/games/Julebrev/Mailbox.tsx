import cx from 'classnames';
import styles from './Julebrev.module.css';

type Props = {
  /** The flag is up when there is post in it */
  full: boolean;
  /** When a letter is on its way out, or has just been put in */
  busy?: 'out' | 'in';
};

const Mailbox = ({ full, busy }: Props) => (
  <svg
    className={cx(
      styles.mailbox,
      full && styles.full,
      busy === 'out' && styles.letOut,
      busy === 'in' && styles.letIn,
    )}
    viewBox="0 0 160 190"
    aria-hidden
  >
    <ellipse cx="80" cy="180" rx="52" ry="8" fill="#c3d3e8" />
    <rect x="72" y="100" width="16" height="80" fill="#6b4226" />
    <rect x="72" y="100" width="6" height="80" fill="#83553a" />
    <g className={styles.flag}>
      <rect x="133" y="36" width="5" height="42" fill="#d9a520" />
      <path d="M138 36 H158 L152 44 L158 52 H138Z" fill="#ffd166" />
    </g>
    <g className={styles.box}>
      <path
        d="M22 108 V60 Q22 28 54 28 H106 Q138 28 138 60 V108Z"
        fill="#c8232c"
      />
      <path d="M22 108 V60 Q22 28 54 28 Q34 34 34 62 V108Z" fill="#a51d26" />
      <rect x="46" y="56" width="80" height="9" rx="4.5" fill="#4b0c11" />
      <path className={styles.lid} d="M44 50 H128 V59 H44Z" fill="#e2434b" />
      <text
        x="86"
        y="92"
        textAnchor="middle"
        fontSize="17"
        fontWeight="bold"
        fontFamily="Georgia, serif"
        fill="#fff3dc"
      >
        JULEPOST
      </text>
      <path
        d="M20 56 Q18 22 54 20 H106 Q142 22 140 56 Q134 44 126 50 Q118 34 108 42 Q96 30 84 40 Q70 30 60 42 Q48 34 40 48 Q28 44 20 56Z"
        fill="#fff"
      />
    </g>
  </svg>
);

export default Mailbox;
