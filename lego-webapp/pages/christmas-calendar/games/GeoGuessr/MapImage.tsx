import type { MouseEvent } from 'react';
import { MAP_IMAGE, type Point } from './locations';
import styles from './GeoGuessr.module.css';

type Props = {
  guess: Point | null;
  actual?: Point | null;
  onClick?: ((p: Point) => void) | null;
};

// Kartbildet med markører. Alle posisjoner er i 0–1 (andel av bredde/høyde),
// så det virker uansett hvor stort kartet vises.
export default function MapImage({ guess, actual, onClick }: Props) {
  function handleClick(e: MouseEvent<HTMLDivElement>) {
    if (!onClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onClick({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  }

  return (
    <div
      className={`${styles.map} ${onClick ? 'map--clickable' : ''}`}
      onClick={handleClick}
    >
      <img src={MAP_IMAGE} alt="Kart" draggable={false} />

      {/* Linje mellom gjett og fasit */}
      {guess && actual && (
        <svg
          className={`${styles.mapline}`}
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
        >
          <line
            x1={guess.x}
            y1={guess.y}
            x2={actual.x}
            y2={actual.y}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {guess && <Marker point={guess} className={`${styles.markerguess}`} />}
      {actual && <Marker point={actual} className={`${styles.markeractual}`} />}
    </div>
  );
}

function Marker({ point, className }: { point: Point; className: string }) {
  return (
    <div
      className={`${styles.marker} ${className}`}
      style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
    />
  );
}
