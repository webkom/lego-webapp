import styles from './CalendarDisplay.module.css';
import calendarUrl from './Julekalender.svg?url';
import utilStyles from '~/styles/utilities.module.css';

const CalendarDisplay = ({ className }: { className?: string }) => (
  <div className={`${styles.container} ${className ?? ''}`}>
    <h3 className={utilStyles.frontPageHeader}>
        Julekalender
    </h3>
    <img src={calendarUrl} alt="Julekalender" className={styles.image} />
  </div>
);

export default CalendarDisplay;