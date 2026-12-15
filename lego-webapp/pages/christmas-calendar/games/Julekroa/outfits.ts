/*
 * Klær og frisyrer til Abaku. Bare for moro skyld: de gir ingen bonus.
 *
 * Abaku er tegnet i et rutenett på 16 x 16 piksler (ABAKU_ROWS i IceTower).
 * Hver ting her er tegnet i det samme rutenettet og legges oppå:
 *   .  = ingenting, Abaku synes gjennom
 *   _  = visk ut (for eksempel hornene når han har gevir)
 *   bokstav = en farge fra palette
 */

export type OutfitSlot = 'hode' | 'ansikt' | 'kropp';

export type OutfitId =
  | 'nisselue'
  | 'strikkelue'
  | 'kokkelue'
  | 'krone'
  | 'gevir'
  | 'sleik'
  | 'afro'
  | 'hanekam'
  | 'lugg'
  | 'solbriller'
  | 'briller'
  | 'skjegg'
  | 'genser'
  | 'forkle'
  | 'sloyfe'
  | 'skjerf';

export type Outfit = {
  id: OutfitId;
  name: string;
  slot: OutfitSlot;
  price: number;
  // Radene starter på rad `top` i rutenettet til Abaku
  top: number;
  rows: string[];
  palette: Record<string, string>;
};

export const SLOT_NAMES: Record<OutfitSlot, string> = {
  hode: 'Luer og frisyrer',
  ansikt: 'Ansikt',
  kropp: 'Klær',
};

const RED = '#c4161c';
const WHITE = '#f7f7f7';
const GREEN = '#2f7a3a';
const GOLD = '#f2c230';
const BLACK = '#1a1a1a';

export const OUTFITS: Outfit[] = [
  {
    id: 'nisselue',
    name: 'Nisselue',
    slot: 'hode',
    price: 40,
    top: 0,
    rows: [
      '..........RRRWW.',
      '.....RRRRRRRRWW.',
      '...RRRRRRRRRR...',
      '..WWWWWWWWWWWW..',
    ],
    palette: { R: RED, W: WHITE },
  },
  {
    id: 'strikkelue',
    name: 'Strikkelue',
    slot: 'hode',
    price: 50,
    top: 0,
    rows: [
      '.......WW.......',
      '.....GGGGGG.....',
      '....GWGWGWGW....',
      '..GGGGGGGGGGGG..',
    ],
    palette: { G: GREEN, W: WHITE },
  },
  {
    id: 'kokkelue',
    name: 'Kokkelue',
    slot: 'hode',
    price: 60,
    top: 0,
    rows: [
      '.....WWWWWW.....',
      '....WWWWWWWW....',
      '.....WWWWWW.....',
      '....HHHHHHHH....',
    ],
    palette: { W: WHITE, H: '#c9c9c9' },
  },
  {
    id: 'gevir',
    name: 'Reinsdyrgevir',
    slot: 'hode',
    price: 80,
    top: 0,
    rows: ['.B_B........B_B.', '..BB_......._BB.', '...BB......BB...'],
    palette: { B: '#7a4a24' },
  },
  {
    id: 'krone',
    name: 'Krone',
    slot: 'hode',
    price: 150,
    top: 1,
    rows: ['....Y..YY..Y....', '....YYYYYYYY....', '....YYRYYRYY....'],
    palette: { Y: GOLD, R: '#2482eb' },
  },
  {
    id: 'lugg',
    name: 'Lugg',
    slot: 'hode',
    price: 45,
    top: 3,
    rows: ['...LLLLLLLLLL...', '..LL.LLLL.LLL...'],
    palette: { L: '#f0d27a' },
  },
  {
    id: 'sleik',
    name: 'Sleik',
    slot: 'hode',
    price: 70,
    top: 2,
    rows: ['.....KKKKKK.....', '...KKKKKKKKKK...', '...KKK..........'],
    palette: { K: BLACK },
  },
  {
    id: 'hanekam',
    name: 'Hanekam',
    slot: 'hode',
    price: 75,
    top: 0,
    rows: [
      '.......GG.......',
      '.......GG.......',
      '.......GG.......',
      '.......GG.......',
    ],
    palette: { G: '#43d16b' },
  },
  {
    id: 'afro',
    name: 'Afro',
    slot: 'hode',
    price: 90,
    top: 0,
    rows: [
      '....NNNNNNNN....',
      '...NNNNNNNNNN...',
      '..NNNNNNNNNNNN..',
      '..NNNNNNNNNNNN..',
      '..NN........NN..',
    ],
    palette: { N: '#4a2a14' },
  },
  {
    id: 'briller',
    name: 'Runde briller',
    slot: 'ansikt',
    price: 50,
    top: 4,
    rows: [
      '..YYYYY..YYYYY..',
      '..Y...Y..Y...Y..',
      '..Y...YYYY...Y..',
      '..Y...Y..Y...Y..',
      '..YYYYY..YYYYY..',
    ],
    palette: { Y: GOLD },
  },
  {
    id: 'solbriller',
    name: 'Solbriller',
    slot: 'ansikt',
    price: 70,
    top: 5,
    rows: ['...KWK....KWK...', '..KKKKKKKKKKKK..', '...KKK....KKK...'],
    palette: { K: BLACK, W: '#8a8a8a' },
  },
  {
    id: 'skjegg',
    name: 'Nisseskjegg',
    slot: 'ansikt',
    price: 90,
    top: 9,
    rows: [
      '..W..........W..',
      '..WW........WW..',
      '..WWWWWWWWWWWW..',
      '...WWWWWWWWWW...',
      '....WWWWWWWW....',
      '......WWWW......',
    ],
    palette: { W: WHITE },
  },
  {
    id: 'sloyfe',
    name: 'Sløyfe',
    slot: 'kropp',
    price: 40,
    top: 12,
    rows: ['.....Y.KK.Y.....', '.....YYKKYY.....'],
    palette: { Y: GOLD, K: BLACK },
  },
  {
    id: 'skjerf',
    name: 'Skjerf',
    slot: 'kropp',
    price: 60,
    top: 12,
    rows: ['..GWGWGWGWGWGW..', '..........GW....', '..........WG....'],
    palette: { G: GREEN, W: WHITE },
  },
  {
    id: 'forkle',
    name: 'Kokkeforkle',
    slot: 'kropp',
    price: 70,
    top: 12,
    rows: ['.....W....W.....', '....WWWWWWWW....', '....WWWWWWWW....'],
    palette: { W: WHITE },
  },
  {
    id: 'genser',
    name: 'Julegenser',
    slot: 'kropp',
    price: 120,
    top: 13,
    rows: ['..GGWGGRGGWGGG..', '...GWGG..GGWG...'],
    palette: { G: GREEN, W: WHITE, R: RED },
  },
];

export const outfitById = (id: OutfitId) =>
  OUTFITS.find((outfit) => outfit.id === id) ?? OUTFITS[0];

export const isOutfit = (id: unknown): id is OutfitId =>
  OUTFITS.some((outfit) => outfit.id === id);

// Det Abaku har på seg nå: maks én ting per plass
export type Worn = Partial<Record<OutfitSlot, OutfitId>>;

// Rekkefølgen tingene tegnes i: klær nederst, så ansiktet, og hodet øverst
export const DRAW_ORDER: OutfitSlot[] = ['kropp', 'ansikt', 'hode'];
