/** The index of a player */
export type Side = number;
export type Resource = 'wood' | 'gold';
export type Cost = Record<Resource, number>;

export type UnitKind =
  | 'elf'
  | 'robot'
  | 'drone'
  | 'hacker'
  | 'runner'
  | 'reindeer'
  | 'snowman'
  | 'swordsman'
  | 'goat'
  | 'sprayer'
  | 'miner'
  | 'bear'
  | 'witch';
export type BuildingKind =
  | 'base'
  | 'house'
  | 'barracks'
  | 'storage'
  | 'wall'
  | 'mast'
  | 'cannon'
  | 'bar'
  | 'fortress';
export type Kind = UnitKind | BuildingKind;

/** Every leader can build these, and one building of its own */
export const BUILDINGS: BuildingKind[] = [
  'house',
  'barracks',
  'storage',
  'wall',
];

export type UnitType = 'foot' | 'hunter' | 'archer';

/** Soldiers deal double damage to the type they beat */
export const TYPES: Record<
  UnitType,
  { name: string; plural: string; beats: UnitType }
> = {
  foot: { name: 'fotsoldat', plural: 'fotsoldater', beats: 'hunter' },
  hunter: { name: 'jager', plural: 'jagere', beats: 'archer' },
  archer: { name: 'skytter', plural: 'skyttere', beats: 'foot' },
};

type Stats = {
  name: string;
  /** What is special about it, as the rest of a sentence about it */
  hint: string;
  radius: number;
  hp: number;
  damage: number;
  range: number;
  speed: number;
  cost: Cost;
  /** Time to train, or for one elf to build */
  seconds: number;
  /** The grade it is unlocked in, if it is not the first one */
  grade?: number;
  type?: UnitType;
  /** Takes no double damage */
  steady?: boolean;
  /** Walks over walls */
  flies?: boolean;
  /** Slows down whoever it hits */
  slows?: boolean;
  /** Also hits enemies this close to the target */
  splash?: number;
  /** Damage to buildings is multiplied by this */
  siege?: number;
  /** How much it heals a friend nearby every second */
  heals?: number;
};

const building = { damage: 0, range: 0, speed: 0 };
const foot = { type: 'foot', radius: 10, range: 16 } as const;
// Each age unlocks the type that beats the one before it
const archer = { type: 'archer', radius: 10, grade: 1 } as const;
const hunter = { type: 'hunter', radius: 10, range: 16, grade: 2 } as const;

export const STATS: Record<Kind, Stats> = {
  elf: {
    name: 'Nisse',
    hint: 'henter ved og gull og bygger',
    radius: 10,
    hp: 25,
    damage: 2,
    range: 16,
    speed: 60,
    cost: { wood: 40, gold: 0 },
    seconds: 5,
  },

  // Robot-Rikke
  robot: {
    ...foot,
    name: 'Julerobot',
    hint: 'tåler mye, men er treg',
    hp: 85,
    damage: 9,
    speed: 52,
    cost: { wood: 70, gold: 0 },
    seconds: 8,
  },
  drone: {
    ...hunter,
    name: 'Drone',
    hint: 'flyr fort, også over murer',
    hp: 75,
    damage: 9,
    speed: 110,
    cost: { wood: 45, gold: 25 },
    seconds: 7,
  },
  hacker: {
    ...archer,
    name: 'Hacker',
    hint: 'gjør fiender trege',
    hp: 32,
    damage: 7,
    range: 100,
    speed: 54,
    cost: { wood: 45, gold: 20 },
    seconds: 7,
    slows: true,
  },
  mast: {
    name: 'Radiomast',
    hint: 'skyter langt og gjør fiender trege',
    grade: 1,
    radius: 18,
    hp: 300,
    damage: 7,
    range: 180,
    speed: 0,
    cost: { wood: 60, gold: 40 },
    seconds: 12,
    slows: true,
  },

  // Sprint-Sondre
  runner: {
    ...foot,
    name: 'Løper',
    hint: 'er billig og rask å trene',
    hp: 36,
    damage: 5,
    speed: 62,
    cost: { wood: 35, gold: 0 },
    seconds: 4,
  },
  reindeer: {
    ...hunter,
    name: 'Reinsdyr',
    hint: 'er raskt og sterkt',
    hp: 85,
    damage: 9,
    speed: 95,
    cost: { wood: 50, gold: 25 },
    seconds: 8,
  },
  snowman: {
    ...archer,
    name: 'Snømann',
    hint: 'kaster hardt og langt',
    hp: 34,
    damage: 6,
    range: 100,
    speed: 54,
    cost: { wood: 45, gold: 20 },
    seconds: 7,
  },
  cannon: {
    name: 'Startkanon',
    hint: 'treffer flere fiender samtidig',
    grade: 1,
    radius: 18,
    hp: 350,
    damage: 7,
    range: 140,
    speed: 0,
    cost: { wood: 60, gold: 40 },
    seconds: 12,
    splash: 40,
  },

  // Vors-Vilde
  swordsman: {
    ...foot,
    name: 'Sabrerer',
    hint: 'slår hardt',
    hp: 53,
    damage: 10,
    speed: 60,
    cost: { wood: 65, gold: 0 },
    seconds: 7,
  },
  goat: {
    ...hunter,
    name: 'Julebukk',
    hint: 'knuser bygninger',
    hp: 80,
    damage: 8,
    speed: 85,
    cost: { wood: 55, gold: 25 },
    seconds: 8,
    siege: 2,
  },
  sprayer: {
    ...archer,
    name: 'Gløggspruter',
    hint: 'spruter på flere fiender samtidig',
    hp: 30,
    damage: 6,
    range: 85,
    speed: 54,
    cost: { wood: 50, gold: 25 },
    seconds: 8,
    splash: 28,
  },
  bar: {
    name: 'Gløggbar',
    hint: 'helbreder venner i nærheten',
    grade: 1,
    radius: 20,
    hp: 350,
    damage: 0,
    range: 150,
    speed: 0,
    cost: { wood: 60, gold: 40 },
    seconds: 12,
    heals: 15,
  },

  // Bygge-Bjørn
  miner: {
    ...foot,
    name: 'Gruvearbeider',
    hint: 'tar aldri dobbel skade',
    hp: 76,
    damage: 9,
    speed: 54,
    cost: { wood: 70, gold: 0 },
    seconds: 8,
    steady: true,
  },
  bear: {
    ...hunter,
    name: 'Isbjørn',
    hint: 'er dyr, men tåler mest av alle',
    hp: 125,
    damage: 11,
    speed: 78,
    cost: { wood: 65, gold: 35 },
    seconds: 10,
  },
  witch: {
    ...archer,
    name: 'Heks',
    hint: 'helbreder venner med trylledrikk',
    hp: 34,
    damage: 7,
    range: 85,
    speed: 56,
    cost: { wood: 45, gold: 20 },
    seconds: 7,
    heals: 6,
  },
  fortress: {
    name: 'Festning',
    hint: 'skyter hardt og tåler mye',
    grade: 1,
    radius: 18,
    hp: 600,
    damage: 10,
    range: 130,
    speed: 0,
    cost: { wood: 70, gold: 45 },
    seconds: 14,
  },

  base: {
    name: 'Verksted',
    hint: 'må beskyttes',
    radius: 34,
    hp: 1000,
    damage: 10,
    range: 120,
    speed: 0,
    cost: { wood: 0, gold: 0 },
    seconds: 60,
  },
  house: {
    ...building,
    name: 'Hytte',
    hint: 'gir plass til flere abakuaer',
    radius: 20,
    hp: 250,
    cost: { wood: 50, gold: 0 },
    seconds: 8,
  },
  barracks: {
    ...building,
    name: 'Kaserne',
    hint: 'trener soldater',
    radius: 26,
    hp: 500,
    cost: { wood: 100, gold: 0 },
    seconds: 12,
  },
  storage: {
    ...building,
    name: 'Lager',
    hint: 'lar nissene levere ved og gull nærmere',
    radius: 20,
    hp: 250,
    cost: { wood: 60, gold: 0 },
    seconds: 8,
  },
  wall: {
    ...building,
    name: 'Mur',
    hint: 'stopper fiender. Dra for å bygge en hel rad',
    radius: 12,
    hp: 150,
    cost: { wood: 5, gold: 0 },
    seconds: 1.5,
  },
};

/**
 * The grades are school years. The first is free, and every year makes everything
 * on that side stronger. 4. klasse is skipped, as everyone is on exchange
 */
type Grade = {
  name: string;
  gold: number;
  /** Shown before taking the exam */
  note?: string;
  /** What everyone is told when a side reaches it */
  news?: string;
};

export const GRADES: Grade[] = [
  { name: '1. klasse', gold: 0 },
  { name: '2. klasse', gold: 80 },
  { name: '3. klasse', gold: 160 },
  {
    name: '5. klasse',
    gold: 240,
    note: '4. klasse tar du på utveksling, så du kommer hjem rett til 5. klasse.',
    news: 'kom hjem fra utveksling og begynte i 5. klasse',
  },
];
