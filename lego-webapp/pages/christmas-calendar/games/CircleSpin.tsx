import jsx from 'react';
import { useEffect, useState, useRef } from 'react';
import './CircleSpin.css';
import { preview } from 'vite';
import { set } from 'lodash-es';

type Props = {
  onComplete?: () => void;
};

const TestFunc  = ({ onComplete }: Props) => {
  let [rotationSpeed, setRotationSpeed] = useState(150);
  let [angle, setAngle] = useState(0);
  let Timestamp = Date.now();
  let [areaAPos, setAreaAPos] = useState(0);
  let [areaBPos, setAreaBPos] = useState(180);
  let [areaASize, setAreaASize] = useState(40);
  let [areaBSize, setAreaBSize] = useState(40);
  let [points, setPoints] = useState(0)
  let [lives, setLives] = useState(3)
  let TOTAL_DEG = 360;
  let REQUIRED_POINTS = 17
  let LOSE_TEXT = "Du fikk for få poeng :("
  let WIN_TEXT = "Du klarte det! :)"
  let [endText, setEndText] = useState("")
  let [showEndText, setShowEndText] = useState(`hidden`)
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let animationId: number;

    const DeltaTime = (prevTime) => {
      let dt = Date.now() - prevTime;
      return dt;
    };

    const SpinWheel = () => {
      if (lives <= 0) {
        if (points < REQUIRED_POINTS) {
          setEndText(LOSE_TEXT)
        } else {
          setEndText(WIN_TEXT)
        }
        setShowEndText(`visible`)
        return
      }
      setAngle(
        (prev) =>
          (prev + DeltaTime(Timestamp) * rotationSpeed/1000) % 360,
      );
      
      animationId = requestAnimationFrame(SpinWheel);
    };

    animationId = requestAnimationFrame(SpinWheel);

    return () => {
      cancelAnimationFrame(animationId);
    };
    Timestamp = Date.now();
  });

  const CheckHit = () => {
    if (
      (TOTAL_DEG - angle) % TOTAL_DEG >= areaAPos &&
      (TOTAL_DEG - angle) % TOTAL_DEG <= (areaAPos + areaASize) % TOTAL_DEG
    ) {
      setAreaAPos(Math.floor(Math.random() * 90));
      setAreaASize((prev) => prev * 0.98);
      setRotationSpeed((prev) => prev + (Math.abs(prev)/prev)*15);
      setPoints((prev) => prev+1);
    } else if (
      (TOTAL_DEG - angle) % TOTAL_DEG >= areaBPos &&
      (TOTAL_DEG - angle) % TOTAL_DEG <= (areaBPos + areaBSize) % TOTAL_DEG
    ) {
      setAreaBPos(Math.floor(Math.random() * 90 + 180));
      setAreaBSize((prev) => prev * 0.98);
      setRotationSpeed((prev) => prev + (Math.abs(prev)/prev)*15);
      setPoints((prev) => prev+1);
    } else if (lives > 0) {
      setLives((prev)=> prev-1)
    }
    if (points >= REQUIRED_POINTS && lives >= 0) {
      onCompleteRef.current?.();
    }
    console.log('Click');
    setRotationSpeed((prev) => -prev);
  };

  return (
    <div className="frame">
    <div className="pointer"></div>
      <div className="wheel">
        <div
          className="circle"
          style={{
            transform: `rotate(${angle + areaAPos}deg)`,
            background: `conic-gradient(var(--lego-red-color) 0deg, var(--lego-red-color) ${areaASize}deg, transparent ${areaASize}deg, transparent 360deg)`,
          }}
        ></div>
        <div
          className="circle"
          style={{
            transform: `rotate(${angle + areaBPos}deg)`,
            background: `conic-gradient(var(--lego-red-color) 0deg, var(--lego-red-color) ${areaBSize}deg, transparent ${areaBSize}deg, transparent 360deg)`,
          }}
        ></div>
        <div className="circle2"></div>
      </div>
      <div className='stats'>Poeng: {points}/{REQUIRED_POINTS}</div>
      <div className='stats'>Liv: {lives}</div>
      <button className='button' onPointerDown={CheckHit}>Trykk</button>
      <div className='endscreen' style={{visibility: `${showEndText}`}}>{endText}<br></br>Poeng: {points}/{REQUIRED_POINTS}<br></br>Last inn på nytt for å prøve igjen</div>
      <div className='infoMessage'>Trykk på knappen når en rød platform er under den grå pilen</div>
    </div>
  );
};

export default TestFunc;