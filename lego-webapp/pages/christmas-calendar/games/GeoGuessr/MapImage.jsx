import { MAP_IMAGE } from './locations'

// Kartbildet med markører. Alle posisjoner er i 0–1 (andel av bredde/høyde),
// så det virker uansett hvor stort kartet vises.
export default function MapImage({ guess, actual, onClick }) {
  function handleClick(e) {
    if (!onClick) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    onClick({ x, y })
  }

  return (
    <div className={`map ${onClick ? 'map--clickable' : ''}`} onClick={handleClick}>
      <img src={MAP_IMAGE} alt="Kart" draggable={false} />

      {/* Linje mellom gjett og fasit */}
      {guess && actual && (
        <svg className="map-line" viewBox="0 0 1 1" preserveAspectRatio="none">
          <line
            x1={guess.x} y1={guess.y} x2={actual.x} y2={actual.y}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {guess && <Marker point={guess} className="marker--guess" />}
      {actual && <Marker point={actual} className="marker--actual" />}
    </div>
  )
}

function Marker({ point, className }) {
  return (
    <div
      className={`marker ${className}`}
      style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
    />
  )
}
