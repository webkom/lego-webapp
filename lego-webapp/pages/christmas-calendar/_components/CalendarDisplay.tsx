import { Flex } from '@webkom/lego-bricks';
import { navigate } from 'vike/client/router';
import { useCurrentUser } from '~/redux/slices/auth';
import utilStyles from '~/styles/utilities.module.css';
import styles from './CalendarDisplay.module.css';
import CandyCaneProgress from './CandyCaneProgress';
import calendarUrl from './Julekalender.svg?url';
import type { MouseEvent } from 'react';

const TOTAL_SLOTS = 24;

// vike only intercepts HTML <a>, not SVG <a> (tagName 'a' vs 'A')
const onDayClick = (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return;
  }
  e.preventDefault();
  navigate(e.currentTarget.getAttribute('href')!);
};

const DAY_POSITIONS = [
  [1248, 464],
  [135, 342],
  [564, 966],
  [1245, 132],
  [1168, 966],
  [514, 450],
  [60, 542],
  [200, 732],
  [1476, 721],
  [818, 142],
  [915, 459],
  [207, 133],
  [1229, 753],
  [1170, 320],
  [638, 306],
  [1492, 507],
  [392, 219],
  [700, 523],
  [1334, 632],
  [286, 487],
  [1082, 539],
  [405, 795],
  [613, 660],
  [892, 737],
];

const CalendarDisplay = ({
  className,
  openDays,
}: {
  className?: string;
  openDays: number;
}) => {
  const currentUser = useCurrentUser();
  const completedSlots = new Set(currentUser?.christmasSlots ?? []).size;

  return (
    <div className={`${styles.container} ${className ?? ''}`}>
      <h3 className={utilStyles.frontPageHeader}>Julekalender</h3>

      <div className={styles.calendar}>
        <img src={calendarUrl} alt="Julekalender" className={styles.image} />
        <svg viewBox="0 0 1600 1000" className={styles.overlay}>
          {DAY_POSITIONS.map(([x, y], i) => {
            const day = i + 1;
            const square = (
              <rect
                key={day}
                x={x + 18 * String(day).length - 50}
                y={y - 73}
                width={100}
                height={100}
              />
            );
            return day <= openDays ? (
              <a
                key={day}
                href={`/christmas-calendar/${day}`}
                aria-label={`Luke ${day}`}
                onClick={onDayClick}
              >
                {square}
              </a>
            ) : (
              square
            );
          })}
        </svg>
      </div>
      <Flex justifyContent="space-between" className={styles.creds}>
        <span className={styles.label}>Laget av de nye i Webkom</span>
        <span className={styles.label}>Grafisk av PR!</span>
      </Flex>
      {currentUser && (
        <CandyCaneProgress completed={completedSlots} total={TOTAL_SLOTS} />
      )}
    </div>
  );
};

export default CalendarDisplay;
