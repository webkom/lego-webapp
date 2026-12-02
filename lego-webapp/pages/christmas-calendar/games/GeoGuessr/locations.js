import map from './images/GlosKart.png'

// Kartet ditt: legg bildefilen i public/ og skriv filnavnet her.
export const MAP_IMAGE = map

const images = import.meta.glob('./images/places/*.{jpg,jpeg,png,webp,JPG}', {
  eager: true,
  import: 'default',
})

// Bildene dine: legg dem i public/bilder/.
// x og y er posisjonen på kartet, fra 0 til 1:
//   x = 0 er venstre kant, x = 1 er høyre kant
//   y = 0 er toppen,       y = 1 er bunnen
// Finn koordinatene ved å åpne http://localhost:5173/?rediger
// og klikke på kartet.
const KOORDINATER = {
  'abakus.jpg': {x: 0.494, y: 0.789, name: 'Abakus kontoret' },
  'asbest.jpg': {x: 0.302, y: 0.476, name: 'Dør på it-bygget' },
  'bjork.jpg': {x: 0.392, y: 0.225, name: 'Björkelangen' },
  'bro.jpg': {x: 0.505, y: 0.608, name: '3D printet bro' },
  'carPort.jpg': {x: 0.277, y: 0.508, name: 'Vareinntak elektrobygget' },
  'elektro.jpg': {x: 0.311, y: 0.268, name: 'Inngang elektrobygget' },
  'hoved.jpg': {x: 0.263, y: 0.010, name: 'Hovedbygget' },
  'lampe.jpg': {x: 0.227, y: 0.084, name: 'Lampe utenfor hovedbygget' },
  'ohma.jpg': {x: 0.277, y: 0.215, name: 'Ohma elektra' },
  'statue.jpg': {x: 0.441, y: 0.562, name: 'Statue vest for Sentralbygg 1' },
  'sykkelJail.jpg': {x: 0.425, y: 0.506, name: 'Sykkelbokser nær sentralbygginngang' },
  'tre.jpg': {x: 0.326, y: 0.197, name: 'Juletre ved hovedbygget' },
}

export const LOCATIONS = Object.entries(bilder)
  .map(([sti, url]) => {
    const filnavn = sti.split('/').pop()
    const pos = KOORDINATER[filnavn]
    if (!pos) {
      console.warn(`Mangler koordinater for ${filnavn}`)
      return null
    }
    return { image: url, ...pos }
  })
  .filter(Boolean)

// Antall runder per spill (maks antall bilder du har)
export const ROUNDS = 3
