import map from './images/GlosKart.png'
import image1 from './images/eksempel1.svg'
import image2 from './images/eksempel2.svg'
import image3 from './images/eksempel3.svg'

// Kartet ditt: legg bildefilen i public/ og skriv filnavnet her.
export const MAP_IMAGE = map

// Bildene dine: legg dem i public/bilder/.
// x og y er posisjonen på kartet, fra 0 til 1:
//   x = 0 er venstre kant, x = 1 er høyre kant
//   y = 0 er toppen,       y = 1 er bunnen
// Finn koordinatene ved å åpne http://localhost:5173/?rediger
// og klikke på kartet.
export const LOCATIONS = [
  { image: image1, x: 0.25, y: 0.36, name: 'Ved innsjøen' },
  { image: image2, x: 0.74, y: 0.5, name: 'Ørkenen' },
  { image: image3, x: 0.3, y: 0.7, name: 'Sørkysten' },
]

// Antall runder per spill (maks antall bilder du har)
export const ROUNDS = 3
