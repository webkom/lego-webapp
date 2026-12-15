import styles from './Julekroa.module.css';
import { Abaku, Cow, GameButton, PlateView } from './parts';
import { Coin, Stars } from './ui';
import type { Result } from './game';

// Det gjesten sier, fra best til verst
const reaction = (result: Result) => {
  if (result.dead) return '…';
  if (result.wrongMain) return 'Dette er jo ikke det jeg bestilte!';
  // Ribbe som ikke har stått lenge nok i ovnen får seig svor
  if (
    result.dish.main === 'ribbe' &&
    result.dish.progress < 1 &&
    result.cook < 90
  ) {
    return 'Svoren var ikke sprø nok.';
  }
  if (result.total >= 90) return 'Fantastisk! Akkurat som hos mormor.';
  if (result.total >= 75) return 'Nam, dette var godt!';
  if (result.total >= 50) return 'Hmm. Det får gå.';
  return 'Æsj. Jeg vil ha pengene tilbake.';
};

const ROWS: { key: 'wait' | 'cook' | 'plate'; label: string }[] = [
  { key: 'wait', label: 'Venting' },
  { key: 'cook', label: 'Steking' },
  { key: 'plate', label: 'Tilbehør' },
];

type Props = {
  result: Result;
  onContinue: () => void;
};

const Review = ({ result, onContinue }: Props) => {
  const { ticket, dish, dead } = result;

  return (
    <div className={styles.scene}>
      <div className={styles.wall}>
        <span className={styles.garland} />
        <span className={`${styles.window} ${styles.windowRight}`} />
      </div>
      <div className={styles.floor} />

      {/* Abaku stikker hodet ut fra kjøkkenet for å se hvordan det gikk */}
      <div className={styles.peek}>
        <Abaku size={150} />
      </div>

      <div className={`${styles.desk} ${styles.wideDesk}`}>
        <div className={styles.servedPlate}>
          <PlateView dish={dish} size={210} />
        </div>
      </div>

      <div className={`${styles.critic} ${dead ? styles.fallen : ''}`}>
        <Cow guest={ticket.guest} size={170} facing={-1} dead={dead} />
      </div>

      <div className={styles.review}>
        <strong className={styles.outlined}>{ticket.guest.name}</strong>
        <em className={styles.quote}>«{reaction(result)}»</em>
        {dead ? (
          <p className={styles.deadNote}>
            Lutefisken var ikke stekt nok. {ticket.guest.name} overlevde ikke
            måltidet.
          </p>
        ) : (
          ROWS.map(({ key, label }, i) => (
            <span key={key} className={styles.reviewRow}>
              <span>{label}</span>
              <span className={styles.reviewBar}>
                <span
                  style={{
                    width: `${result[key]}%`,
                    animationDelay: `${0.3 + i * 0.5}s`,
                  }}
                />
              </span>
              <b>{result[key]}</b>
            </span>
          ))
        )}
        {!dead && <Stars score={result.total} />}
        <span className={styles.reviewTotal}>
          {result.total} poeng
          <span className={styles.tip}>
            <Coin size={26} />+{result.tip} kr
          </span>
        </span>
        <GameButton variant="primary" onClick={onContinue}>
          Fortsett
        </GameButton>
      </div>
    </div>
  );
};

export default Review;
