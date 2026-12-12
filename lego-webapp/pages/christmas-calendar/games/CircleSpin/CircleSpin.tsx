import { useEffect, useState, useRef } from 'react';
import styles from './CircleSpin.module.css';

type Props = {
  onComplete?: () => void;
};

const CircleSpin = ({ onComplete }: Props) => {
  const [rotationSpeed, setRotationSpeed] = useState(150);
  const [angle, setAngle] = useState(0);
  let Timestamp = Date.now();
  const [areaAPos, setAreaAPos] = useState(0);
  const [areaBPos, setAreaBPos] = useState(180);
  const [areaASize, setAreaASize] = useState(40);
  const [areaBSize, setAreaBSize] = useState(40);
  const [points, setPoints] = useState(0);
  const [lives, setLives] = useState(3);
  const TOTAL_DEG = 360;
  const REQUIRED_POINTS = 17;
  const LOSE_TEXT = 'Du fikk for få poeng :(';
  const WIN_TEXT = 'Du klarte det! :)';
  const [endText, setEndText] = useState('');
  const [showEndText, setShowEndText] = useState({
    visibility: 'hidden',
  } as React.CSSProperties);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let animationId: number;

    const DeltaTime = (prevTime) => {
      const dt = Date.now() - prevTime;
      return dt;
    };

    const SpinWheel = () => {
      if (lives <= 0) {
        if (points < REQUIRED_POINTS) {
          setEndText(LOSE_TEXT);
        } else {
          setEndText(WIN_TEXT);
        }
        setShowEndText({ visibility: 'visible' } as React.CSSProperties);
        return;
      }
      setAngle(
        (prev) => (prev + (DeltaTime(Timestamp) * rotationSpeed) / 1000) % 360,
      );

      animationId = requestAnimationFrame(SpinWheel);
    };

    animationId = requestAnimationFrame(SpinWheel);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('keydown', onKeyDown);
    };
    Timestamp = Date.now();
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      e.preventDefault();
      CheckHit();
    }
  };

  const CheckHit = () => {
    if (lives == 0) {
      ResetGame();
      return null;
    }
    if (
      (TOTAL_DEG - angle) % TOTAL_DEG >= areaAPos &&
      (TOTAL_DEG - angle) % TOTAL_DEG <= (areaAPos + areaASize) % TOTAL_DEG
    ) {
      setAreaAPos(Math.floor(Math.random() * 90));
      setAreaASize((prev) => prev * 0.98);
      setRotationSpeed((prev) => prev + (Math.abs(prev) / prev) * 15);
      setPoints((prev) => prev + 1);
    } else if (
      (TOTAL_DEG - angle) % TOTAL_DEG >= areaBPos &&
      (TOTAL_DEG - angle) % TOTAL_DEG <= (areaBPos + areaBSize) % TOTAL_DEG
    ) {
      setAreaBPos(Math.floor(Math.random() * 90 + 180));
      setAreaBSize((prev) => prev * 0.98);
      setRotationSpeed((prev) => prev + (Math.abs(prev) / prev) * 15);
      setPoints((prev) => prev + 1);
    } else if (lives > 0) {
      setLives((prev) => prev - 1);
    }
    if (points == REQUIRED_POINTS && lives > 0) {
      onCompleteRef.current?.();
    }
    console.log('Click');
    setRotationSpeed((prev) => -prev);
  };

  const ResetGame = () => {
    setRotationSpeed(150);
    setAngle(0);
    setPoints(0);
    setLives(3);
    setAreaAPos(0);
    setAreaBPos(180);
    setAreaASize(40);
    setAreaBSize(40);
    setShowEndText({ visibility: 'hidden' } as React.CSSProperties);
  };

  return (
    <div className={styles.frame}>
      <div className={styles.pointer}></div>
      <div className={styles.wheel}>
        <div
          className={styles.circle}
          style={{
            transform: `rotate(${angle + areaAPos}deg)`,
            background: `conic-gradient(yellow 0deg, yellow ${areaASize}deg, transparent ${areaASize}deg, transparent 360deg)`,
          }}
        ></div>
        <div
          className={styles.circle}
          style={{
            transform: `rotate(${angle + areaBPos}deg)`,
            background: `conic-gradient(yellow 0deg, yellow ${areaBSize}deg, transparent ${areaBSize}deg, transparent 360deg)`,
          }}
        ></div>
        <div
          className={styles.circle2}
          style={{ transform: `rotate(${-angle}deg)` }}
        ></div>
      </div>
      <div className={styles.stats}>
        Poeng: {points}/{REQUIRED_POINTS}
      </div>
      <div className={styles.stats}>Liv: {lives}</div>
      <button className={styles.button} onPointerDown={CheckHit}>
        Trykk
      </button>
      <div className={styles.endscreen} style={showEndText}>
        {endText}
        <br></br>Poeng: {points}/{REQUIRED_POINTS}
        <br></br>Trykk på knappen eller mellomrom for å prøve igjen!
      </div>
      <div className={styles.infoMessage}>
        Fjern den gule snøen fra Webkom-logoen!<br></br>Bruk knappen eller
        mellomrom
      </div>
    </div>
  );
};

export default CircleSpin;
