import { useState } from 'react'
import MapImage from './MapImage'
import { LOCATIONS, ROUNDS } from './locations'
import './GeoGuessr.css'

const MAX_SCORE = 5000
const rounds = Math.min(ROUNDS, LOCATIONS.length)

// Avstand mellom to punkter (0–1-koordinater)
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// Treff på prikken = 5000. Poengene faller raskt med avstanden.
// Øk 0.15 for et snillere spill, senk for et strengere.
function score(dist) {
  return Math.round(MAX_SCORE * Math.exp(-dist / 0.15))
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, rounds)
}

export default function App() {
  const [order, setOrder] = useState(() => shuffle(LOCATIONS))
  const [round, setRound] = useState(0)
  const [guess, setGuess] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [scores, setScores] = useState([])
  const [finished, setFinished] = useState(false)

  const location = order[round]
  const total = scores.reduce((a, b) => a + b, 0)

  function submit() {
    setScores((s) => [...s, score(distance(guess, location))])
    setRevealed(true)
  }

  function next() {
    if (round + 1 >= rounds) {
      setFinished(true)
      return
    }
    setRound(round + 1)
    setGuess(null)
    setRevealed(false)
  }

  function restart() {
    setOrder(shuffle(LOCATIONS))
    setRound(0)
    setGuess(null)
    setRevealed(false)
    setScores([])
    setFinished(false)
  }

  if (finished) {
    return (
      <div className="center">
        <div className="card">
          <h1>Ferdig!</h1>
          <p className="big">{total} / {rounds * MAX_SCORE}</p>
          <ol>
            {order.map((loc, i) => (
              <li key={i}>{loc.name ?? `Bilde ${i + 1}`}: {scores[i]} poeng</li>
            ))}
          </ol>
          <button onClick={restart}>Spill igjen</button>
        </div>
      </div>
    )
  }

  return (
    <div className="game">
      <header className="hud">
        <span>Runde {round + 1} / {rounds}</span>
        <span>Poeng: {total}</span>
      </header>

      <main className="layout">
        <section className="photo">
          <img src={location.image} alt="Hvor er dette?" />
        </section>

        <section className="side">
          <MapImage
            guess={guess}
            actual={revealed ? location : null}
            onClick={revealed ? null : setGuess}
          />

          {!revealed ? (
            <button disabled={!guess} onClick={submit}>
              {guess ? 'Gjett' : 'Klikk på kartet'}
            </button>
          ) : (
            <div className="result">
              <p>
                {location.name && <><strong>{location.name}</strong> – </>}
                {scores[round]} poeng
              </p>
              <button onClick={next}>
                {round + 1 >= rounds ? 'Se resultat' : 'Neste'}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}