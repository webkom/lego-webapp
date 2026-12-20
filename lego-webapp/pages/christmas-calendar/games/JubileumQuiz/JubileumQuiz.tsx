import { useState, useRef, type FormEvent } from 'react';
import JubVideo from '~/pages/christmas-calendar/assets/JubVideo.mp4';
import styles from './JubileumQuiz.module.css';

const ANSWER = 'frimurerlogen';
const HINTS = [
  'Dette er et lokale Abakus har brukt før!',
  'Lokalet har ofte blitt brukt til immball...',
  'Første bokstav er F',
];

type Phase = 'playing' | 'guessing' | 'win';

type Props = {
  onComplete?: () => void;
};

const JubQuiz = ({ onComplete }: Props) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [phase, setPhase] = useState<Phase>('playing');
  const [guess, setGuess] = useState('');
  const [answeredCount, setAnsweredCount] = useState(0);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const guessed = String(guess).trim().toLowerCase();

    if (guessed === ANSWER) {
      setPhase('win');
      onCompleteRef.current?.();
    } else {
      setGuess('');
      setAnsweredCount((c) => c + 1);
    }
  }

  return (
    <div className={styles.quiz}>
      <h1>Hvor blir åpningsfesten?</h1>
      <video
        className={styles.video}
        controls
        onEnded={() => setPhase('guessing')}
      >
        <source src={JubVideo}></source>
      </video>
      <form className={styles.form} onSubmit={handleSubmit}>
        <input
          className={styles.input}
          type="text"
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          disabled={phase !== 'guessing'}
          placeholder="Gjett lokalet..."
          autoFocus
        ></input>
        <button className={styles.button} type="submit">
          Gjett
        </button>
      </form>
      {phase === 'guessing' && answeredCount > 0 && (
        <div>
          <p>Feil, prøv igjen. {HINTS[(answeredCount - 1) % 3]}</p>
        </div>
      )}
      {phase === 'win' && (
        <p>Bra jobbet!! Åpningsfesten kommer til å være på Frimurerlogen!</p>
      )}
    </div>
  );
};

export default JubQuiz;
