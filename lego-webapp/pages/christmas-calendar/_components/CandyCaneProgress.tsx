import { useId } from 'react';
import styles from './CandyCaneProgress.module.css';

type Props = {
  completed: number;
  total: number;
  className?: string;
};

const CANE_PATH = 'M12 12 H348 A18 18 0 0 1 348 48 H336';
const CANE_LENGTH = 336 + Math.PI * 18 + 12;

const CandyCaneProgress = ({ completed, total, className }: Props) => {
  const stripesId = useId();
  const clamped = Math.min(Math.max(completed, 0), total);
  const percent = total > 0 ? (clamped / total) * 100 : 0;

  return (
    <div className={`${styles.container} ${className ?? ''}`}>
      <svg
        className={styles.cane}
        viewBox="0 0 380 58"
        role="progressbar"
        aria-label="Fullførte luker"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} av ${total} luker fullført`}
      >
        <defs>
          <pattern
            id={stripesId}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="16" height="16" className={styles.stripeLight} />
            <rect width="8" height="16" className={styles.stripeRed} />
          </pattern>
        </defs>

        {/* Outline */}
        <path d={CANE_PATH} className={styles.outline} />
        {/* Empty track */}
        <path d={CANE_PATH} className={styles.track} />
        {/* Striped progress */}
        {percent > 0 && (
          <path
            d={CANE_PATH}
            strokeDasharray={`${(percent / 100) * CANE_LENGTH} ${CANE_LENGTH}`}
            stroke={`url(#${stripesId})`}
            className={styles.progress}
          />
        )}
      </svg>
      <span className={styles.label}>
        {clamped} / {total} luker fullført
      </span>
    </div>
  );
};

export default CandyCaneProgress;
