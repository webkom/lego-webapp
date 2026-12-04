import styles from './Timeline.module.css';
import { ABAKU } from '../IceTower/iceTowerSprites';
import { useState, useRef, type SubmitEvent } from 'react';

const POINTS_TO_WIN = 500

type Question = { text: string; year: number };
type Phase = 'guessing' | 'walking' | 'result'

const questions: Question[] = [
    {text : 'Abakus, da med navnet "Kompjutern", opprettes', year: 1977},
    {text : 'readme bytter fra A4-format til dagens format', year: 2014},
    {text : 'Listingløpet gjennomføres for første gang', year: 1984},
    {text : 'Webkom opprettes', year: 2000},
    {text : 'O, store leder Oskar Larsen blir født', year: 2003},
    {text : 'Abakus bytter navn fra Kompjutern', year: 1987},
    {text : 'Komtek-studentene inkluderes i Abakus', year: 2002},
    
];

function yearToPercent(year: number, min: number, max: number): number {
    const range = max - min;
    const distanceFromStart = year - min;
    const percentage = (distanceFromStart / range) * 100;
    return percentage
}

function score(guess: number, answer: number): number {
    const yearsOff = Math.abs(guess - answer)
    const points = 100 - (yearsOff*5)
    return Math.max(points, 0);

}

type Props = {
  onComplete?: () => void;
};

const Timeline = ({ onComplete }: Props) => {
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;

    const min = 1976
    const max = 2026
    const step = 10

    const years: number[] = [];
    for (let i = min; i <= max; i += step) {
        years.push(i);
    }

    const [currentYear, setCurrentYear] = useState(1990);
    const [guess, setGuess] = useState('');
    const [phase, setPhase] = useState<Phase>('guessing');
    const [index, setIndex] = useState(0);
    const question = questions[index];
    const [total, setTotal] = useState(0);

    function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const guessedYear = Number(guess);
        if (guessedYear < min || guessedYear > max) {
            return;
        }
        if (guessedYear === currentYear) {
            finishRound(guessedYear);
        } else {
            setPhase('walking');
            setCurrentYear(guessedYear);
        }
    }

    function handleNext() {
        setIndex(index + 1);
        setPhase('guessing');
        setGuess('');
    }

    function finishRound(year: number) {
        setTotal(total + score(year, question.year));
        setPhase('result');

        if (isLastQuestion && total >= POINTS_TO_WIN) {
            onCompleteRef.current?.();
        }
    }

    const difference = Math.abs(currentYear - question.year);
    const isLastQuestion = index === questions.length -1;

    return (
        <div className={styles.game}>  
        <h1 className={styles.header}>Tidslinje-spillet</h1>
        <p className={styles.question}>{question.text}</p>
            <div className={styles.timeline}>
                <div
                    className={styles.abaku}
                    onTransitionEnd={() => {finishRound(currentYear); setPhase('result'); setTotal(total + score(currentYear, question.year))}}
                    style={{
                        backgroundImage: ABAKU.down,
                        left: `${yearToPercent(currentYear, min, max)}%`,
                    }}>
                </div>
                {years.map((y) => (
                    <span key={y} className={styles.marker} style={{ left: `${yearToPercent(y, min, max)}%` }}>
                        {y}
                    </span>
                ))}
            </div>
            <form className={styles.form} onSubmit={handleSubmit}>
                <input
                    type="number"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    disabled={phase !== 'guessing'}
                    placeholder='Gjett et årstall...'
                />
                <button type="submit" disabled={phase !== 'guessing'}>Gjett</button>
            </form>
            {phase === 'result' && isLastQuestion && (
                <div>
                    <p>Du fikk {total} poeng!</p>
                    <button type="button" onClick={() => {setIndex(0); setGuess(''); setPhase('guessing'); setTotal(0)}}>Spill på nytt</button>
                </div>
            )}
            {phase === 'result' && !isLastQuestion && (
                <div>
                    <p>Det rette årstallet var {question.year}. Du var {difference} år unna!</p>
                    <p>Du fikk {score(currentYear, question.year)} poeng!</p>
                    <button type="button" onClick={handleNext}>Neste</button>
                </div>
            )}
            <p className={styles.pointsInfo}>Samle {POINTS_TO_WIN} poeng for å vinne :)</p>
        </div>
    )
}

export default Timeline;