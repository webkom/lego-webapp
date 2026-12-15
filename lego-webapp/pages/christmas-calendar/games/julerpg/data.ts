import { clamp, mulberry, pick, rand } from '../engine/math';
import type { Vec } from '../engine/math';

export type Cls = 'tank' | 'healer' | 'damage';
export type SkillKey =
  | 'primary'
  | 'secondary'
  | 'q'
  | 'e'
  | 'ult'
  | 'dodge'
  | 's1'
  | 's2'
  | 's3';
export type BaseSkill = Exclude<SkillKey, 'dodge' | 's1' | 's2' | 's3'>;
export type Rarity =
  | 'common'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'celestial'
  | 'divine';
export type ArmorSlot = 'head' | 'chest' | 'legs' | 'feet';
export type Slot = 'weapon' | ArmorSlot | 'charm';
export type WeaponClass = 'sword' | 'staff' | 'shield';
export type MobKind =
  | 'snomann'
  | 'pepperkake'
  | 'isnisse'
  | 'soldat'
  | 'frostvarg'
  | 'julegolem'
  | 'mekadrone'
  | 'troll'
  | 'trollunge'
  | 'nordlys'
  | 'lysvette'
  | 'villvarg'
  | 'steinjotul';
export type SetId =
  | 'snofnugg'
  | 'vintervakt'
  | 'frostskog'
  | 'isfjell'
  | 'mekanisk'
  | 'troll'
  | 'pepperkake'
  | 'evig'
  | 'arena';
export type RegionId =
  | 'start'
  | 'town'
  | 'skog'
  | 'hauger'
  | 'myra'
  | 'fjell'
  | 'dalen'
  | 'troll'
  | 'nordlys'
  | 'skumring'
  | 'grotter'
  | 'tinde'
  | 'villmark';
export type RaidKind =
  | 'abakua'
  | 'mecha'
  | 'bakeri'
  | 'troll'
  | 'dragon6'
  | 'dragon20'
  | 'hjort'
  | 'redet';
export type DragonKind = 'frost' | 'ember' | 'storm' | 'aurora';

export type ItemStats = {
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
  block: number;
};

export type Item = {
  id: string;
  type: 'weapon' | 'armor' | 'charm' | 'material' | 'scroll' | 'lootbag';
  slot: Slot | null;
  wclass: WeaponClass | null;
  rarity: Rarity;
  name: string;
  level: number;
  upgrade: number;
  fails?: number;
  set?: SetId;
  base?: ItemStats;
  /** Random bonus stats rolled on top of the item's intrinsic stats */
  bonus?: ItemStats;
  intrinsic?: ItemStats;
  /** Material stack size, or scroll count */
  amount?: number;
  /** Dungeon that dropped the item */
  source?: RaidKind;
  /** Material kind for material items */
  material?: MaterialKind;
  contents?: Item[];
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
  block?: number;
  cls?: Cls;
};

export const SLOT_LABEL = (item: Item) =>
  item.type === 'material'
    ? 'Materiale'
    : item.type === 'scroll'
      ? 'Skriftrull'
      : item.type === 'lootbag'
        ? 'Sekk'
        : SLOT_NAMES[item.slot ?? 'charm'];

export const OVERWORLD = { w: 13800, h: 7900 };
export const TOWN = { x: 300, y: 3200, w: 1000, h: 1500 };
export type VillagerRole =
  | 'general'
  | 'weapons'
  | 'armor'
  | 'raids'
  | 'arena'
  | 'names'
  | 'bank';

export const isShopRole = (role: VillagerRole) =>
  role === 'general' || role === 'weapons' || role === 'armor';
// Placed in front of the four town houses, not inside them.
export const VILLAGERS: {
  id: string;
  name: string;
  role: VillagerRole;
  x: number;
  y: number;
  color: string;
}[] = [
  {
    id: 'kjopmann',
    name: 'Kjøpmann',
    role: 'general',
    x: TOWN.x + TOWN.w / 2 - 200,
    y: TOWN.y + TOWN.h - 60,
    color: '#8e44ad',
  },
  {
    id: 'smed',
    name: 'Smed',
    role: 'weapons',
    x: TOWN.x + TOWN.w / 2 + 200,
    y: TOWN.y + TOWN.h - 90,
    color: '#e67e22',
  },
  {
    id: 'healer',
    name: 'Healer',
    role: 'armor',
    x: TOWN.x + TOWN.w / 2 - 195,
    y: TOWN.y + TOWN.h / 2 - 90,
    color: '#3c9a3c',
  },
  {
    id: 'raidmester',
    name: 'Raidmester',
    role: 'raids',
    x: TOWN.x + TOWN.w / 2 + 205,
    y: TOWN.y + TOWN.h / 2 - 80,
    color: '#f2c94c',
  },
  {
    id: 'arenamester',
    name: 'Arenamester',
    role: 'arena',
    x: TOWN.x + TOWN.w / 2 + 395,
    y: TOWN.y + TOWN.h / 2 + 455,
    color: '#d1201b',
  },
  {
    id: 'bankier',
    name: 'Bankier',
    role: 'bank',
    x: TOWN.x + TOWN.w / 2 + 135,
    y: TOWN.y + TOWN.h / 2 - 500,
    color: '#f2c94c',
  },
  {
    id: 'navnemester',
    name: 'Navnemester',
    role: 'names',
    x: TOWN.x + TOWN.w / 2 - 405,
    y: TOWN.y + TOWN.h / 2 + 630,
    color: '#1e6fd9',
  },
  {
    id: 'hjort',
    name: 'Nordlyshjorten',
    role: 'raids',
    x: 4730,
    y: 4000,
    color: '#5fe0a0',
  },
];
/** The small arena in the south-east of town, next to the Arenamester */
export const TOWN_ARENA = {
  x: TOWN.x + TOWN.w / 2 + 395,
  y: TOWN.y + TOWN.h / 2 + 560,
  r: 72,
};
export const SPAWN = { x: 800, y: 3950 };

/** Walking routes for town folk, relative to the town centre */
const TOWN_PATHS: Record<string, [number, number][]> = {
  ring: [
    [-370, -360],
    [370, -360],
    [370, 370],
    [-370, 370],
  ],
  north: [
    [-470, -470],
    [470, -470],
  ],
  south: [
    [-470, 640],
    [470, 640],
  ],
  tree: [
    [-95, -20],
    [95, -20],
    [95, 140],
    [-95, 140],
  ],
  gate: [
    [380, 20],
    [470, -10],
  ],
};

export const TOWN_FOLK: {
  name: string;
  path: string;
  offset: number;
  speed: number;
  lines: string[];
}[] = [
  {
    name: 'Ola',
    path: 'ring',
    offset: 0,
    speed: 46,
    lines: [
      'Snømennene i Juleskogen er sterkere enn de ser ut.',
      'Jeg handler alltid hos Kjøpmannen før jeg drar ut.',
    ],
  },
  {
    name: 'Kari',
    path: 'ring',
    offset: 0.34,
    speed: 40,
    lines: [
      'Raidmesteren finner en gruppe til deg om du ikke vil gå alene.',
      'Det er trygt her i byen. Ingen kan angripe deg.',
    ],
  },
  {
    name: 'Per',
    path: 'ring',
    offset: 0.68,
    speed: 52,
    lines: [
      'Jeg mistet sverdet mitt i Frostmyra. Ikke gå dit alene.',
      'Har du sett de falne eventyrerne ute i villmarka? Stakkars dem.',
    ],
  },
  {
    name: 'Ingrid',
    path: 'north',
    offset: 0.1,
    speed: 38,
    lines: [
      'Smeden har nye våpen hver dag. Ta en titt!',
      'Gamle ting kan du selge i butikken for litt gull.',
    ],
  },
  {
    name: 'Nils',
    path: 'north',
    offset: 0.6,
    speed: 44,
    lines: [
      'Det sies at Trollkongen bor i en hule langt øst.',
      'Lengre ut i verden blir fiendene sterkere.',
    ],
  },
  {
    name: 'Sigrid',
    path: 'south',
    offset: 0.3,
    speed: 42,
    lines: [
      'Velkommen til Julebyen!',
      'Auksjonshuset ligger midt i byen, rett under treet.',
    ],
  },
  {
    name: 'Lars',
    path: 'south',
    offset: 0.85,
    speed: 36,
    lines: [
      'Unnvik og angrip med en gang, så får du et utfall.',
      'Talenttreet åpner nye evner på nivå 20, 30 og 50.',
    ],
  },
  {
    name: 'Marit',
    path: 'tree',
    offset: 0.5,
    speed: 30,
    lines: [
      'Treet blir pyntet på nytt hver kveld.',
      'God jul! Har du fått noe fint i år?',
    ],
  },
  {
    name: 'Torbjørn',
    path: 'gate',
    offset: 0.2,
    speed: 24,
    lines: [
      'Juleskogen ligger rett øst for porten. Lykke til!',
      'Jeg passer på porten. Ingenting kommer inn uten at jeg vet det.',
    ],
  },
];

/** Where a town walker is at time t; two-point paths are walked back and forth */
export const folkPath = (i: number, t: number) => {
  const folk = TOWN_FOLK[i];
  const pts = TOWN_PATHS[folk.path];
  const loop = [...pts, pts[0]];
  const lengths = loop
    .slice(1)
    .map((p, n) => Math.hypot(p[0] - loop[n][0], p[1] - loop[n][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let d = (t * folk.speed + folk.offset * total) % total;
  const cx = TOWN.x + TOWN.w / 2;
  const cy = TOWN.y + TOWN.h / 2;
  for (let n = 0; n < lengths.length; n++) {
    if (d <= lengths[n]) {
      const [ax, ay] = loop[n];
      const [bx, by] = loop[n + 1];
      const k = d / lengths[n];
      return {
        x: cx + ax + (bx - ax) * k,
        y: cy + ay + (by - ay) * k,
        ang: Math.atan2(by - ay, bx - ax),
      };
    }
    d -= lengths[n];
  }
  return { x: cx + loop[0][0], y: cy + loop[0][1], ang: 0 };
};
export const ARENA = { x: 600, y: 600, r: 540, w: 1200, h: 1200 };
export const DUEL_ARENA_R = 380;

export type DuelMode = '1v1' | '3v3' | '5v5';
export type ArenaKind = 'arena3' | 'arena5';
export const ARENA_DEFS: Record<
  ArenaKind,
  { size: number; mode: DuelMode; name: string }
> = {
  arena3: { size: 3, mode: '3v3', name: '3v3-arena' },
  arena5: { size: 5, mode: '5v5', name: '5v5-arena' },
};
export const isArenaKind = (kind: string): kind is ArenaKind =>
  kind in ARENA_DEFS;
export const ARENA_RADIUS: Record<DuelMode, number> = {
  '1v1': DUEL_ARENA_R,
  '3v3': 440,
  '5v5': 520,
};
/** Ærestegn: buying an arena piece, and raising one by two levels */
export const HONOR_PIECE = 10;
export const HONOR_WEAPON = 15;
export const HONOR_PER_LEVELS = 2;
/** Front of the AUKSJON building in the town centre */
export const AUCTION_HOUSE = {
  x: TOWN.x + TOWN.w / 2,
  y: TOWN.y + TOWN.h / 2 + 232,
};
export const AUCTION_RADIUS = 130;

export const MECHA_HAZARDS = [
  { x: ARENA.x, y: ARENA.y - 300, r: 58 },
  { x: ARENA.x, y: ARENA.y + 300, r: 58 },
  { x: ARENA.x - 250, y: ARENA.y, r: 58 },
  { x: ARENA.x + 250, y: ARENA.y, r: 58 },
];

export const MECHA_BELTS = [
  { x: ARENA.x - 150, y: ARENA.y - 160, w: 300, h: 70, dx: 120, dy: 0 },
  { x: ARENA.x - 150, y: ARENA.y + 90, w: 300, h: 70, dx: -120, dy: 0 },
];

export const MECHA_OBSTACLES = [
  { x: ARENA.x - 340, y: ARENA.y - 250, r: 46 },
  { x: ARENA.x + 340, y: ARENA.y - 250, r: 46 },
  { x: ARENA.x - 340, y: ARENA.y + 210, r: 46 },
  { x: ARENA.x + 340, y: ARENA.y + 210, r: 46 },
];

export const MAX_LEVEL = 70;
export const xpNext = (level: number) =>
  Math.max(
    20,
    Math.round(
      220 * Math.pow(1.06, level - 1) * Math.min(1, (level / 12) ** 2),
    ),
  );
export const BASE_HP: Record<Cls, number> = {
  tank: 220,
  healer: 150,
  damage: 160,
};
export const SPEED = 220;
export const BLOCK_SPEED = 90;
/** Bump when deploying, so players still on older code are asked to reload */
export const GAME_VERSION = 4;

export const INVENTORY_SIZE = 32;
export const BANK_SIZE = 64;
export const MAX_LISTINGS = 8;
export const DODGE_CD = 2.8;
export const DODGE_CHARGES = 2;
export const DODGE_WINDOW = 1.5;
export const RESPAWN_DELAY = 4;

export const CLASS_COLORS: Record<Cls, string> = {
  tank: '#4fa3ff',
  healer: '#43a047',
  damage: '#e5533d',
};

export const RAID_MAX_PLAYERS = 20;

export const CLASS_NAMES: Record<Cls, string> = {
  tank: 'Skjold-ku',
  healer: 'Helbreder',
  damage: 'Sverd-ku',
};

export const CLASS_INFO: Record<Cls, string> = {
  tank: 'Skjold. Tåler mye, holder bossen på seg og verner hele gruppen.',
  healer: 'Stav. Helbreder, styrker gruppen og kaller frem en Lysånd.',
  damage: 'Sverd. Bygger combo og slipper den løs i Sverdstorm.',
};

export const CLASS_WEAPON: Record<Cls, WeaponClass> = {
  tank: 'shield',
  healer: 'staff',
  damage: 'sword',
};

export const SKILLS: Record<Cls, Record<BaseSkill, [string, number]>> = {
  damage: {
    primary: ['Hugg', 0.45],
    secondary: ['Motangrep', 10],
    q: ['Stormløp', 7],
    e: ['Bakhold', 10],
    ult: ['Sverdstorm', 3],
  },
  tank: {
    primary: ['Skjoldslag', 0.6],
    secondary: ['Blokk', 0],
    q: ['Hån', 12],
    e: ['Skjoldstøt', 9],
    ult: ['Guddommelig vern', 45],
  },
  healer: {
    primary: ['Isbolt', 0.5],
    secondary: ['Frostring', 13.6],
    q: ['Velsignelse', 25],
    e: ['Gjenoppliv', 20],
    ult: ['Lysånd', 40],
  },
};

export const ULT_LEVEL = 10;
export const MAX_COMBO = 10;
export const ULT_MIN_COMBO = 3;
export const ULT_WINDUP = 0.55;
// [seconds after cast, share of the total damage]
export const ULT_HITS: [number, number][] = [
  [0.55, 0.15],
  [0.67, 0.15],
  [0.79, 0.2],
  [0.97, 0.5],
];

export const COLORS = [
  '#d1201b',
  '#e67e22',
  '#f2c94c',
  '#3c9a3c',
  '#16a085',
  '#1e6fd9',
  '#5c6bc0',
  '#8e44ad',
  '#e91e8c',
  '#8d6e63',
  '#78909c',
  '#37474f',
];
export const TRIMS = [
  '#2e7d32',
  '#c62828',
  '#1565c0',
  '#eceff1',
  '#f2c94c',
  '#6a1b9a',
  '#263238',
];
export const ACCESSORIES = ['none', 'scarf', 'bell', 'bowtie'] as const;
export type Accessory = (typeof ACCESSORIES)[number];
export const ACCESSORY_NAMES: Record<Accessory, string> = {
  none: 'Ingen',
  scarf: 'Skjerf',
  bell: 'Bjelle',
  bowtie: 'Sløyfe',
};
export const HATS = [
  'none',
  'antlers',
  'santa',
  'beanie',
  'crown',
  'earmuffs',
  'halo',
] as const;
export type Hat = (typeof HATS)[number];
export const HAT_NAMES: Record<Hat, string> = {
  none: 'Ingen',
  antlers: 'Reinsdyrgevir',
  santa: 'Nisselue',
  beanie: 'Topplue',
  crown: 'Krone',
  earmuffs: 'Øreklokker',
  halo: 'Glorie',
};
export const FACES = ['none', 'shades', 'glasses', 'rudolf', 'grumpy'] as const;
export type Face = (typeof FACES)[number];
export const FACE_NAMES: Record<Face, string> = {
  none: 'Vanlig',
  shades: 'Solbriller',
  glasses: 'Briller',
  rudolf: 'Rudolfnese',
  grumpy: 'Gretten',
};
export type Looks = {
  color: string;
  accessory: Accessory;
  hat: Hat;
  face: Face;
  trim: string;
};
export const DEFAULT_LOOKS: Looks = {
  color: COLORS[0],
  accessory: 'scarf',
  hat: 'none',
  face: 'none',
  trim: TRIMS[0],
};

export const ARMOR_SLOTS: ArmorSlot[] = ['head', 'chest', 'legs', 'feet'];
export const SLOT_NAMES: Record<Slot, string> = {
  weapon: 'Våpen',
  head: 'Hode',
  chest: 'Kropp',
  legs: 'Bein',
  feet: 'Føtter',
  charm: 'Smykke',
};

export const RARITY_NAMES: Record<Rarity, string> = {
  common: 'Vanlig',
  rare: 'Sjelden',
  epic: 'Episk',
  legendary: 'Legendarisk',
  mythic: 'Mytisk',
  celestial: 'Himmelsk',
  divine: 'Guddommelig',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#cfd8dc',
  rare: '#4fa3ff',
  epic: '#b46bff',
  legendary: '#ff9f1a',
  mythic: '#ff4d6d',
  celestial: '#00e5ff',
  divine: '#ffe27a',
};

const WEAPON_NAMES: Record<WeaponClass, Record<Rarity, string>> = {
  sword: {
    common: 'Pepperkakesverd',
    rare: 'Sukkerstang-sabel',
    epic: 'Nordlyssverd',
    legendary: 'Rudolfs Horn',
    mythic: 'Mecha-Abakuas Jernhorn',
    celestial: 'Abakuas Stjernesverd',
    divine: 'Ørnesverd',
  },
  staff: {
    common: 'Granbar-stav',
    rare: 'Istapp-stav',
    epic: 'Stjerneskudd-stav',
    legendary: 'Julestjernen',
    mythic: 'Mecha-Abakuas Reaktorstav',
    celestial: 'Abakuas Stjernevandrer',
    divine: 'Ørnestav',
  },
  shield: {
    common: 'Pepperkakeskjold',
    rare: 'Isflak-skjold',
    epic: 'Nordpol-skjold',
    legendary: 'Nissens Portskjold',
    mythic: 'Mecha-Abakuas Kjerneskjold',
    celestial: 'Abakuas Evighetsskjold',
    divine: 'Ørneskjold',
  },
};

const ARMOR_NAMES: Record<ArmorSlot, Record<Rarity, string>> = {
  head: {
    common: 'Strikket lue',
    rare: 'Nisselue',
    epic: 'Frostkrone',
    legendary: 'Julenissens lue',
    mythic: 'Mecha-Abakuas Sensorkrone',
    celestial: 'Abakuas Stjernekrone',
    divine: 'Ørnekrone',
  },
  chest: {
    common: 'Strikkegenser',
    rare: 'Julegenser',
    epic: 'Nordlysrustning',
    legendary: 'Julenissens frakk',
    mythic: 'Mecha-Abakuas Reaktorhjerne',
    celestial: 'Abakuas Evighetsbrystning',
    divine: 'Ørnebrynje',
  },
  legs: {
    common: 'Ullbukse',
    rare: 'Termobukse',
    epic: 'Isbrynjebukse',
    legendary: 'Julenissens bukse',
    mythic: 'Mecha-Abakuas Jernbein',
    celestial: 'Abakuas Stjernebukse',
    divine: 'Ørnebukse',
  },
  feet: {
    common: 'Tøfler',
    rare: 'Vinterstøvler',
    epic: 'Snøfnugg-støvler',
    legendary: 'Julenissens støvler',
    mythic: 'Mecha-Abakuas Servostøvler',
    celestial: 'Abakuas Evighetsstøvler',
    divine: 'Ørnestøvler',
  },
};

const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.3,
  epic: 1.6,
  legendary: 2,
  mythic: 2.4,
  celestial: 2.8,
  divine: 4.6,
};
const LEVEL_PREFIX = [
  'Enkel',
  'Snødekt',
  'Frostskåret',
  'Isfjell',
  'Kanel',
  'Sammensatt',
  'Evig',
];
export const levelNamePrefix = (level: number) =>
  LEVEL_PREFIX[
    Math.max(0, Math.min(LEVEL_PREFIX.length - 1, Math.floor((level - 1) / 10)))
  ];
const BONUS_ROLLS: Record<Rarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  mythic: 4,
  celestial: 5,
  divine: 5,
};

export const itemClass = (item: Item): Cls | null =>
  item.type === 'charm'
    ? (item.cls ?? null)
    : item.type === 'weapon'
      ? ((Object.keys(CLASS_WEAPON) as Cls[]).find(
          (cls) => CLASS_WEAPON[cls] === item.wclass,
        ) ?? null)
      : null;

export const isGear = (item: Item) =>
  item.type === 'weapon' || item.type === 'armor' || item.type === 'charm';

export const MAX_UPGRADE = 9;
export const DIVINE_MAX_UPGRADE = 5;
const DIVINE_CHANCES = [40, 30, 20, 12, 8];
const FIRST_RISKY_UPGRADE = 6;
export const maxUpgrade = (item: Item) =>
  item.rarity === 'divine' ? DIVINE_MAX_UPGRADE : MAX_UPGRADE;
export const canUpgrade = (item: Item) =>
  (item.type === 'weapon' ||
    item.type === 'armor' ||
    (item.type === 'charm' && item.source === 'hjort')) &&
  (item.upgrade ?? 0) < maxUpgrade(item);
const UPGRADE_BASE_COST: Record<Rarity, number> = {
  common: 10,
  rare: 20,
  epic: 40,
  legendary: 80,
  mythic: 120,
  celestial: 200,
  divine: 320,
};
const UPGRADE_RARITY_PENALTY: Record<Rarity, number> = {
  common: 0,
  rare: 2,
  epic: 4,
  legendary: 6,
  mythic: 9,
  celestial: 12,
  divine: 0,
};

export const FAIL_STACK_BONUS = 2;

export const upgradeCost = (item: Item) => {
  const level = item.level ?? 1;
  return Math.round(
    UPGRADE_BASE_COST[item.rarity] *
      (1 + level * 0.12 + level * level * 0.004) *
      ((item.upgrade ?? 0) + 1) ** 1.25,
  );
};

export const upgradeChance = (item: Item) =>
  Math.min(100, baseUpgradeChance(item) + FAIL_STACK_BONUS * (item.fails ?? 0));

export const baseUpgradeChance = (item: Item) => {
  const target = (item.upgrade ?? 0) + 1;
  if (item.rarity === 'divine') return DIVINE_CHANCES[target - 1] ?? 5;
  if (target < FIRST_RISKY_UPGRADE) return 100;
  const t =
    (target - FIRST_RISKY_UPGRADE) / (MAX_UPGRADE - FIRST_RISKY_UPGRADE);
  const levelPenalty = Math.min(20, Math.round((item.level - 1) * 0.3));
  return Math.max(
    5,
    Math.round(80 - Math.pow(t, 1.35) * 45) -
      UPGRADE_RARITY_PENALTY[item.rarity] -
      levelPenalty,
  );
};

const UPGRADE_STAT_GAIN = 0.06;

export const statsAt = (item: Item, upgrade: number): ItemStats => {
  const base = item.base ?? item;
  const mult = 1 + UPGRADE_STAT_GAIN * upgrade;
  const grow = (value: number) =>
    value > 0 ? Math.max(value + upgrade, Math.round(value * mult)) : 0;
  return {
    atk: grow(base.atk),
    def: grow(base.def),
    hp: grow(base.hp),
    crit: grow(base.crit),
    haste: grow(base.haste),
    block: grow(base.block || expectedBlock(item)),
  };
};

const refreshItemStats = (item: Item) => {
  if (!item.base) return;
  Object.assign(item, statsAt(item, item.upgrade ?? 0));
};

// Older saves already had the old compounding +10% stats applied.
export const normalizeItemUpgrade = (item: Item) => {
  if (!item.base) {
    const factor = Math.pow(1.1, item.upgrade ?? 0);
    item.base = {
      atk: Math.round(item.atk / factor),
      def: Math.round(item.def / factor),
      hp: Math.round(item.hp / factor),
      crit: Math.round(item.crit / factor),
      haste: Math.round(item.haste / factor),
      block: Math.round((item.block ?? 0) / factor),
    };
  }
  refreshItemStats(item);
};

export const applyUpgrade = (item: Item) => {
  if ((item.upgrade ?? 0) >= maxUpgrade(item)) return;
  normalizeItemUpgrade(item);
  item.upgrade = (item.upgrade ?? 0) + 1;
  refreshItemStats(item);
};

export const NAME_MAX = 16;
export const cleanName = (value: unknown) => {
  if (typeof value !== 'string') return '';
  const name = value
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX);
  return name.length >= 2 ? name : '';
};

export const newId = () => Math.random().toString(36).slice(2, 12);

export type MaterialKind = RaidKind | 'himmelsplint' | 'tindehjerte';

export const MATERIAL_NAMES: Record<MaterialKind, string> = {
  himmelsplint: 'Himmelsplint',
  tindehjerte: 'Tindehjerte',
  abakua: 'Isslottkjerne',
  mecha: 'Mekatannhjul',
  bakeri: 'Pepperkakedeig',
  troll: 'Trollstein',
  dragon6: 'Dragekrystall',
  dragon20: 'Stjernedragekrystall',
  hjort: 'Nordlyskrystall',
  redet: 'Tindehjerte',
};

/** Randomized amount in each boss loot bag */
export const MATERIAL_AMOUNTS: Record<RaidKind, [number, number]> = {
  abakua: [1, 3],
  mecha: [2, 4],
  bakeri: [2, 4],
  troll: [2, 5],
  dragon6: [3, 6],
  dragon20: [4, 8],
  hjort: [4, 8],
  redet: [1, 1],
};

const RARITY_MATERIAL_COST: Partial<Record<Rarity, number>> = {
  legendary: 1,
  mythic: 2,
  celestial: 3,
};

/** Both Vinterdragen raids drop the same crystal */
export const DRAGON_MATERIAL: RaidKind = 'dragon6';

/**
 * Which raid material the next upgrade needs. Epic gear needs Pepperkakedeig from +7.
 * Pepperkakebakeriet and Nordlyshallen gear uses its own;
 * otherwise legendary uses Isslottkjerne, celestial and dragon gear uses Dragekrystall, and mythic
 * weapons use Mekatannhjul to +6 then Trollstein, while mythic armor is gold only to +6,
 * Mekatannhjul for +7 and +8 and Trollstein for +9.
 */
export const upgradeMaterials = (item: Item) => {
  if (
    item.type === 'charm'
      ? item.source !== 'hjort'
      : item.type !== 'weapon' && item.type !== 'armor'
  )
    return null;
  const target = (item.upgrade ?? 0) + 1;
  if (item.rarity === 'epic')
    return target >= 7 ? { kind: 'bakeri' as MaterialKind, amount: 1 } : null;
  if (item.rarity === 'divine')
    return { kind: 'himmelsplint' as MaterialKind, amount: 3 };
  const amount = RARITY_MATERIAL_COST[item.rarity];
  if (!amount) return null;
  const kind: RaidKind | null =
    item.source === 'bakeri' || item.source === 'hjort'
      ? item.source
      : item.rarity === 'celestial' || isDragonRaidSource(item.source)
        ? DRAGON_MATERIAL
        : item.rarity === 'legendary'
          ? 'abakua'
          : item.type === 'weapon'
            ? target <= 6
              ? 'mecha'
              : 'troll'
            : target <= 6
              ? null
              : target <= 8
                ? 'mecha'
                : 'troll';
  return kind ? { kind: kind as MaterialKind, amount } : null;
};

const isDragonRaidSource = (source?: RaidKind) =>
  source === 'dragon6' || source === 'dragon20';

export const materialSource = (kind: MaterialKind) =>
  kind === 'himmelsplint'
    ? 'Ekspert-raids'
    : kind === 'tindehjerte'
      ? 'Det forbannede redet'
      : RAID_DEFS[kind].name;

export const makeMaterial = (kind: MaterialKind, amount: number): Item => ({
  id: newId(),
  type: 'material',
  slot: null,
  wclass: null,
  material: kind,
  rarity: 'rare',
  name: MATERIAL_NAMES[kind],
  level: 1,
  upgrade: 0,
  amount: Math.max(1, Math.round(amount)),
  atk: 0,
  def: 0,
  hp: 0,
  crit: 0,
  haste: 0,
});

export const countMaterial = (inventory: Item[], kind: MaterialKind) =>
  inventory.reduce(
    (sum, item) =>
      item.type === 'material' && item.material === kind
        ? sum + (item.amount ?? 1)
        : sum,
    0,
  );

/** Returns a new inventory with `amount` material consumed, or null if short */
export const consumeMaterial = (
  inventory: Item[],
  kind: MaterialKind,
  amount: number,
) => {
  if (countMaterial(inventory, kind) < amount) return null;
  let left = amount;
  const next: Item[] = [];
  for (const item of inventory) {
    if (left <= 0 || item.type !== 'material' || item.material !== kind) {
      next.push(item);
      continue;
    }
    const have = item.amount ?? 1;
    if (have <= left) {
      left -= have;
      continue;
    }
    next.push({ ...item, amount: have - left });
    left = 0;
  }
  return next;
};

export const RARITY_ORDER: Rarity[] = [
  'common',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'celestial',
  'divine',
];

export const makeLootBag = (source: RaidKind, contents: Item[]): Item => ({
  id: newId(),
  type: 'lootbag',
  slot: null,
  wclass: null,
  source,
  contents,
  rarity: contents.reduce<Rarity>(
    (best, item) =>
      RARITY_ORDER.indexOf(item.rarity) > RARITY_ORDER.indexOf(best)
        ? item.rarity
        : best,
    'rare',
  ),
  name: 'Tyvegodssekk',
  level: 1,
  upgrade: 0,
  atk: 0,
  def: 0,
  hp: 0,
  crit: 0,
  haste: 0,
});

export const UPGRADE_SCROLL_NAME = 'Smedens skriftrull';

export const makeUpgradeScroll = (): Item => ({
  id: newId(),
  type: 'scroll',
  slot: null,
  wclass: null,
  rarity: 'legendary',
  name: UPGRADE_SCROLL_NAME,
  level: 1,
  upgrade: 0,
  amount: 1,
  atk: 0,
  def: 0,
  hp: 0,
  crit: 0,
  haste: 0,
});

const rollStat = (base: number, rarity: Rarity) =>
  Math.max(1, Math.round(base * RARITY_MULT[rarity] * rand(0.85, 1.15)));

const emptyStats = (): ItemStats => ({
  atk: 0,
  def: 0,
  hp: 0,
  crit: 0,
  haste: 0,
  block: 0,
});

const rollBonuses = (rarity: Rarity, level: number): ItemStats => {
  const bonus = emptyStats();
  for (let i = 0; i < BONUS_ROLLS[rarity]; i++) {
    const stat = pick(['atk', 'def', 'hp', 'crit', 'haste'] as const);
    const spread = rand(0.7, 1.3);
    if (stat === 'atk') bonus.atk += Math.round(1 + level * 0.4 * spread);
    if (stat === 'def') bonus.def += Math.round(1 + level * 0.2 * spread);
    if (stat === 'hp') bonus.hp += Math.round(5 + level * 2 * spread);
    if (stat === 'crit')
      bonus.crit += Math.round(rand(1, 3) * RARITY_MULT[rarity]);
    if (stat === 'haste')
      bonus.haste += Math.round(rand(2, 4) * RARITY_MULT[rarity]);
  }
  return bonus;
};

const addBonusStats = (item: Item, bonus: ItemStats) => {
  item.atk += bonus.atk;
  item.def += bonus.def;
  item.hp += bonus.hp;
  item.crit += bonus.crit;
  item.haste += bonus.haste;
};

const addBonuses = (item: Item) => {
  item.intrinsic = {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
    block: item.block ?? 0,
  };
  const bonus = rollBonuses(item.rarity, item.level);
  item.bonus = bonus;
  addBonusStats(item, bonus);
  item.base = {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
    block: item.block ?? 0,
  };
  return item;
};

/** Reconstruct a legacy item's pre-bonus stats from its creation formula */
const intrinsicStats = (item: Item): ItemStats => {
  if (item.intrinsic) return item.intrinsic;
  const mult = RARITY_MULT[item.rarity];
  if (item.type === 'weapon') {
    return {
      atk: Math.round(
        (3 + item.level * 2.4 + item.level * item.level * 0.012) * mult,
      ),
      def: 0,
      hp: 0,
      crit: 0,
      haste: 0,
      block:
        item.wclass === 'shield' ? Math.round(blockBase(item.level) * mult) : 0,
    };
  }
  if (item.type === 'armor') {
    return {
      atk: 0,
      def: Math.round(
        (1 + item.level * 0.3 + item.level * item.level * 0.002) * mult,
      ),
      hp: Math.round(
        (5 + item.level * 2.5 + item.level * item.level * 0.03) * mult,
      ),
      crit: 0,
      haste: 0,
      block: 0,
    };
  }
  const stats = item.base ?? {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
    block: item.block ?? 0,
  };
  return subtractStats(stats, item.bonus ?? emptyStats());
};

export const canReroll = (item: Item) =>
  isGear(item) && BONUS_ROLLS[item.rarity] > 0;

export const rerollItem = (item: Item) => {
  if (!canReroll(item)) return false;
  const intrinsic = intrinsicStats(item);
  const bonus = rollBonuses(item.rarity, item.level);
  item.intrinsic = intrinsic;
  item.bonus = bonus;
  Object.assign(item, intrinsic);
  addBonusStats(item, bonus);
  item.base = {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
    block: item.block ?? intrinsic.block,
  };
  const current = statsAt(item, item.upgrade ?? 0);
  item.atk = current.atk;
  item.def = current.def;
  item.hp = current.hp;
  item.crit = current.crit;
  item.haste = current.haste;
  item.block = current.block;
  return true;
};

export const rerollCost = (item: Item) =>
  Math.max(100, Math.round(upgradeCost(item) * 0.6));

const subtractStats = (a: ItemStats, b: ItemStats): ItemStats => ({
  atk: Math.max(0, a.atk - b.atk),
  def: Math.max(0, a.def - b.def),
  hp: Math.max(0, a.hp - b.hp),
  crit: Math.max(0, a.crit - b.crit),
  haste: Math.max(0, a.haste - b.haste),
  block: Math.max(0, a.block - b.block),
});

/** Bonus stat contribution at the item's current upgrade level */
export const itemBonusStats = (item: Item): ItemStats => {
  if (!isGear(item)) return emptyStats();
  const raw =
    item.bonus ??
    subtractStats(
      item.base ?? {
        atk: item.atk,
        def: item.def,
        hp: item.hp,
        crit: item.crit,
        haste: item.haste,
        block: item.block ?? 0,
      },
      intrinsicStats(item),
    );
  const upgrade = item.upgrade ?? 0;
  const mult = 1 + UPGRADE_STAT_GAIN * upgrade;
  const grow = (value: number) =>
    value > 0 ? Math.max(value + upgrade, Math.round(value * mult)) : 0;
  return {
    atk: grow(raw.atk),
    def: grow(raw.def),
    hp: grow(raw.hp),
    crit: grow(raw.crit),
    haste: grow(raw.haste),
    block: grow(raw.block),
  };
};

export const itemBaseStats = (item: Item): ItemStats => {
  const current = statsAt(item, item.upgrade ?? 0);
  return subtractStats(current, itemBonusStats(item));
};

export const gearLevel = (level: number) =>
  level < 5 ? 1 : Math.floor(level / 5) * 5;

export const makeWeapon = (
  wclass: WeaponClass,
  rarity: Rarity,
  rolledLevel = 1,
  source?: RaidKind,
): Item => {
  const level = gearLevel(rolledLevel);
  return addBonuses({
    id: newId(),
    type: 'weapon',
    slot: 'weapon',
    wclass,
    rarity,
    source,
    level,
    upgrade: 0,
    name: `${levelNamePrefix(level)} ${WEAPON_NAMES[wclass][rarity]}`,
    atk: rollStat(3 + level * 2.4 + level * level * 0.012, rarity),
    def: 0,
    hp: 0,
    crit: 0,
    haste: 0,
    block: wclass === 'shield' ? rollStat(blockBase(level), rarity) : 0,
  });
};

export const makeArmor = (
  slot: ArmorSlot,
  rarity: Rarity,
  rolledLevel = 1,
): Item => {
  const level = gearLevel(rolledLevel);
  return addBonuses({
    id: newId(),
    type: 'armor',
    slot,
    wclass: null,
    rarity,
    level,
    upgrade: 0,
    name: `${levelNamePrefix(level)} ${ARMOR_NAMES[slot][rarity]}`,
    atk: 0,
    def: rollStat(1 + level * 0.3 + level * level * 0.002, rarity),
    hp: rollStat(5 + level * 2.5 + level * level * 0.03, rarity),
    crit: 0,
    haste: 0,
  });
};

export type SetBonus = {
  pieces: number;
  /** More damage to players and less damage from players */
  pvp?: number;
  atk?: number;
  def?: number;
  hp?: number;
  crit?: number;
  haste?: number;
  text: string;
};
export type SetDef = {
  id: SetId;
  name: string;
  rarity: Rarity;
  bonuses: SetBonus[];
  pieces: Record<ArmorSlot, string>;
};

const bandSet = (
  id: SetId,
  name: string,
  rarity: Rarity,
  bonuses: SetBonus[],
): SetDef => ({
  id,
  name,
  rarity,
  bonuses,
  pieces: {
    head: `${name} hjelm`,
    chest: `${name} bryst`,
    legs: `${name} bukse`,
    feet: `${name} støvler`,
  },
});

export const SETS: Record<SetId, SetDef> = {
  snofnugg: bandSet('snofnugg', 'Snøfnuggpansring', 'rare', [
    { pieces: 2, def: 6, hp: 50, text: '+6 forsvar, +50 liv' },
    { pieces: 4, atk: 6, haste: 4, text: '+6 angrep, +4% angrepshastighet' },
  ]),
  vintervakt: bandSet('vintervakt', 'Vintervakt', 'epic', [
    { pieces: 2, def: 10, hp: 80, text: '+10 forsvar, +80 liv' },
    { pieces: 4, atk: 12, crit: 5, text: '+12 angrep, +5 teknikk' },
  ]),
  frostskog: bandSet('frostskog', 'Frostskogens vakt', 'epic', [
    { pieces: 2, atk: 14, text: '+14 angrep' },
    { pieces: 4, def: 14, crit: 8, text: '+14 forsvar, +8 teknikk' },
  ]),
  isfjell: bandSet('isfjell', 'Isfjellets panser', 'legendary', [
    { pieces: 2, def: 18, hp: 130, text: '+18 forsvar, +130 liv' },
    { pieces: 4, atk: 20, crit: 10, text: '+20 angrep, +10 teknikk' },
  ]),
  mekanisk: bandSet('mekanisk', 'Mekanisk kjerne', 'legendary', [
    { pieces: 2, haste: 8, text: '+8% angrepshastighet' },
    { pieces: 4, atk: 22, crit: 12, text: '+22 angrep, +12 teknikk' },
  ]),
  troll: bandSet('troll', 'Trollkongens panser', 'mythic', [
    { pieces: 2, def: 20, hp: 150, text: '+20 forsvar, +150 liv' },
    {
      pieces: 4,
      atk: 26,
      crit: 12,
      haste: 6,
      text: '+26 angrep, +12 teknikk, +6% angrepshastighet',
    },
  ]),
  pepperkake: bandSet('pepperkake', 'Pepperkakerustning', 'mythic', [
    { pieces: 2, def: 16, hp: 140, text: '+16 forsvar, +140 liv' },
    {
      pieces: 4,
      atk: 22,
      crit: 10,
      haste: 5,
      text: '+22 angrep, +10 teknikk, +5% angrepshastighet',
    },
  ]),
  arena: {
    id: 'arena',
    name: 'Arenarustning',
    rarity: 'legendary',
    bonuses: [
      { pieces: 2, def: 18, hp: 130, text: '+18 forsvar, +130 liv' },
      {
        pieces: 4,
        atk: 18,
        crit: 8,
        pvp: 0.1,
        text: '+18 angrep, +8 teknikk, 10% mer skade mot spillere og 10% mindre skade fra spillere',
      },
    ],
    pieces: {
      head: 'Arenahjelm',
      chest: 'Arenabrynje',
      legs: 'Arenabukse',
      feet: 'Arenastøvler',
    },
  },
  evig: bandSet('evig', 'Evig vinter', 'celestial', [
    { pieces: 2, atk: 24, text: '+24 angrep' },
    {
      pieces: 4,
      def: 24,
      hp: 200,
      crit: 14,
      text: '+24 forsvar, +200 liv, +14 teknikk',
    },
  ]),
};

export const makeSetItem = (setId: SetId, slot: ArmorSlot, level: number) => {
  const def = SETS[setId];
  const item = makeArmor(slot, def.rarity, level);
  item.name = def.pieces[slot];
  item.set = setId;
  return item;
};

const ARENA_WEAPON_NAMES: Record<WeaponClass, string> = {
  sword: 'Arenasverd',
  shield: 'Arenaskjold',
  staff: 'Arenastav',
};

/** The arena weapon for a class; it counts as a piece of Arenarustning */
export const makeArenaWeapon = (wclass: WeaponClass, level: number) => {
  const item = makeWeapon(wclass, 'legendary', level);
  item.name = ARENA_WEAPON_NAMES[wclass];
  item.set = 'arena';
  return item;
};

/** Rebuilds an arena piece at a new level, keeping its +N upgrades */
export const relevelItem = (item: Item, level: number) => {
  if (!item.set || !item.slot) return;
  const fresh =
    item.type === 'weapon' && item.wclass
      ? makeArenaWeapon(item.wclass, level)
      : item.type === 'armor'
        ? makeSetItem(item.set, item.slot as ArmorSlot, level)
        : null;
  if (!fresh) return;
  normalizeItemUpgrade(fresh);
  Object.assign(item, {
    ...fresh,
    id: item.id,
    upgrade: item.upgrade ?? 0,
    fails: item.fails,
  });
  refreshItemStats(item);
};

export const relevelCost = (item: Item, level: number) =>
  Math.max(1, Math.ceil((level - item.level) / HONOR_PER_LEVELS));

export const setPieceCount = (items: (Item | null)[], setId: SetId) =>
  items.filter((item) => item?.set === setId).length;

const LEVEL_SETS: SetId[] = [
  'snofnugg',
  'vintervakt',
  'frostskog',
  'isfjell',
  'mekanisk',
  'troll',
  'evig',
];
export const setForLevel = (level: number): SetId =>
  LEVEL_SETS[
    Math.max(0, Math.min(LEVEL_SETS.length - 1, Math.floor((level - 1) / 10)))
  ];

const RARITY_PRICE_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.8,
  epic: 3,
  legendary: 5,
  mythic: 8,
  celestial: 12,
  divine: 18,
};

export const vendorBuyPrice = (item: Item) =>
  Math.max(
    1,
    Math.round(
      (10 + item.level * 3 + item.level * item.level * 0.08) *
        RARITY_PRICE_MULT[item.rarity] *
        (1 + (item.upgrade ?? 0) * 0.2),
    ),
  );

export const vendorSellPrice = (item: Item) => {
  if (item.type === 'material') return 10 * (item.amount ?? 1);
  if (item.type === 'scroll') return 500;
  return Math.max(1, Math.round(vendorBuyPrice(item) * 0.35));
};

export const makeVendorStock = (
  level: number,
  cls: Cls,
  role: VillagerRole,
) => {
  const offsets = [0, 0, -2, 2, -4, 0, 4, -2];
  return offsets.map((offset, i) => {
    const itemLevel = Math.max(1, Math.min(MAX_LEVEL, level + offset));
    const rarity: Rarity = i % 3 === 0 ? 'rare' : 'common';
    if (role === 'weapons' || (role === 'general' && i < 3))
      return makeWeapon(CLASS_WEAPON[cls], rarity, itemLevel);
    return makeArmor(pick(ARMOR_SLOTS), rarity, itemLevel);
  });
};

export const activeSetBonuses = (items: (Item | null)[]) => {
  const result = { atk: 0, def: 0, hp: 0, crit: 0, haste: 0, pvp: 0 };
  (Object.keys(SETS) as SetId[]).forEach((setId) => {
    const count = setPieceCount(items, setId);
    SETS[setId].bonuses.forEach((bonus) => {
      if (count < bonus.pieces) return;
      result.atk += bonus.atk ?? 0;
      result.def += bonus.def ?? 0;
      result.hp += bonus.hp ?? 0;
      result.crit += bonus.crit ?? 0;
      result.haste += bonus.haste ?? 0;
      result.pvp += bonus.pvp ?? 0;
    });
  });
  return result;
};

const lootOdds = (level: number): [Rarity, number][] => {
  const t = Math.max(0, Math.min(1, (level - 1) / (MAX_LEVEL - 1)));
  return [
    ['common', Math.max(6, 80 - t * 72)],
    ['rare', 18 + t * 12],
    ['epic', 2 + t * 28],
    ['legendary', t * 30],
    ['mythic', Math.max(0, (t - 0.35) * 26)],
    ['celestial', Math.max(0, (t - 0.7) * 18)],
  ];
};

const pickRarity = (odds: [Rarity, number][]) => {
  let roll = Math.random() * odds.reduce((sum, [, w]) => sum + w, 0);
  for (const [rarity, weight] of odds) {
    roll -= weight;
    if (roll < 0) return rarity;
  }
  return odds[0][0];
};

const anyWeaponClass = () => pick(Object.values(CLASS_WEAPON));

export const rollMobLoot = (mobLevel: number) => {
  if (Math.random() < 0.03)
    return makeSetItem(setForLevel(mobLevel), pick(ARMOR_SLOTS), mobLevel);
  const rarity = pickRarity(lootOdds(mobLevel));
  return Math.random() < 0.4
    ? makeWeapon(anyWeaponClass(), rarity, mobLevel)
    : makeArmor(pick(ARMOR_SLOTS), rarity, mobLevel);
};

const CHARMS: {
  cls: Cls;
  name: string;
  atk: number;
  def: number;
  hp: number;
  crit: number;
  haste: number;
}[] = [
  {
    cls: 'tank',
    name: 'Nissens julestjerne',
    atk: 0,
    def: 12,
    hp: 160,
    crit: 0,
    haste: 0,
  },
  {
    cls: 'healer',
    name: 'Engleklokke',
    atk: 12,
    def: 0,
    hp: 60,
    crit: 0,
    haste: 12,
  },
  {
    cls: 'damage',
    name: 'Rudolfs røde nese',
    atk: 6,
    def: 0,
    hp: 0,
    crit: 14,
    haste: 8,
  },
];

export const CHARM_DROP_MOB = 0.015;
export const CHARM_DROP_BOSS = 0.2;
export const CHARM_BREAK = 0.5;

export const makeAuroraCharm = (cls: Cls) =>
  makeClassCharm(cls, 'Nordlysstjerne', 1.3, 'hjort');

/** Urelgen's prize: a little better than a normal charm, below Nordlysstjerne */
export const makeUrelgenCharm = (cls: Cls) =>
  makeClassCharm(cls, 'Urelgens gevir', 1.15);

const makeClassCharm = (
  cls: Cls,
  name: string,
  mult: number,
  source?: RaidKind,
): Item => {
  const charm = CHARMS.find((c) => c.cls === cls) ?? CHARMS[0];
  const level = HJORT.level;
  const scale = (value: number) =>
    Math.round(value * (0.5 + level / 20) * mult);
  return addBonuses({
    id: newId(),
    type: 'charm',
    slot: 'charm',
    wclass: null,
    cls: charm.cls,
    rarity: 'mythic',
    level,
    upgrade: 0,
    name,
    source,
    atk: scale(charm.atk),
    def: scale(charm.def),
    hp: scale(charm.hp),
    crit: scale(charm.crit),
    haste: scale(charm.haste),
  });
};

export const makeCharm = (rolledLevel: number): Item => {
  const level = gearLevel(rolledLevel);
  const charm = pick(CHARMS);
  const scale = (value: number) =>
    value ? Math.round(value * (0.5 + level / 20) * rand(0.85, 1.15)) : 0;
  return addBonuses({
    id: newId(),
    type: 'charm',
    slot: 'charm',
    wclass: null,
    cls: charm.cls,
    rarity: 'legendary',
    level,
    upgrade: 0,
    name: charm.name,
    atk: scale(charm.atk),
    def: scale(charm.def),
    hp: scale(charm.hp),
    crit: scale(charm.crit),
    haste: scale(charm.haste),
  });
};

/** Himmelsplint from each hard mode clear */
const HARD_SPLINTS: Partial<Record<RaidKind, [number, number]>> = {
  mecha: [2, 4],
  troll: [2, 4],
  dragon6: [3, 5],
  hjort: [3, 5],
  redet: [6, 10],
  bakeri: [2, 4],
};

export const ASCEND_COST = { himmelsplint: 10, tindehjerte: 1, gold: 400000 };

/** A level 80 Himmelsk piece at +9 can be raised to Guddommelig +0 */
export const canAscend = (item: Item) =>
  (item.type === 'weapon' || item.type === 'armor') &&
  item.rarity === 'celestial' &&
  item.level >= 80 &&
  (item.upgrade ?? 0) >= MAX_UPGRADE;

export const ascendItem = (item: Item) => {
  if (!canAscend(item)) return;
  normalizeItemUpgrade(item);
  const ratio = RARITY_MULT.divine / RARITY_MULT.celestial;
  const old = intrinsicStats(item);
  const intrinsic = {
    ...old,
    atk: Math.round(old.atk * ratio),
    def: Math.round(old.def * ratio),
    hp: Math.round(old.hp * ratio),
    block: Math.round(old.block * ratio),
  };
  item.rarity = 'divine';
  item.upgrade = 0;
  item.fails = 0;
  item.intrinsic = intrinsic;
  Object.assign(item, intrinsic);
  addBonusStats(item, item.bonus ?? emptyStats());
  item.base = {
    atk: item.atk,
    def: item.def,
    hp: item.hp,
    crit: item.crit,
    haste: item.haste,
    block: item.block ?? 0,
  };
  item.name =
    item.type === 'weapon' && item.wclass
      ? WEAPON_NAMES[item.wclass].divine
      : ARMOR_NAMES[item.slot as ArmorSlot].divine;
  refreshItemStats(item);
};

export const rollBossLoot = (kind: RaidKind, first: boolean, hard = false) => {
  const dragon = isDragonRaid(kind) || kind === 'redet';
  const level = dragon
    ? VINTERDRAGEN.level
    : kind === 'mecha'
      ? 45
      : kind === 'bakeri'
        ? 50
        : kind === 'troll'
          ? 55
          : kind === 'hjort'
            ? HJORT.level
            : BOSS.level;
  const setId = kind === 'bakeri' ? 'pepperkake' : setForLevel(level);
  const rarity = dragon
    ? 'celestial'
    : kind !== 'abakua'
      ? 'mythic'
      : 'legendary';
  const items: Item[] = [
    makeSetItem(setId, pick(ARMOR_SLOTS), level),
    makeWeapon(anyWeaponClass(), rarity, level, kind),
  ];
  if (first || hard || Math.random() < 0.35)
    items.push(makeSetItem(setId, pick(ARMOR_SLOTS), level));
  const [lo, hi] = MATERIAL_AMOUNTS[kind];
  items.push(
    kind === 'redet'
      ? makeMaterial('tindehjerte', first ? 2 : 1)
      : makeMaterial(
          dragon ? DRAGON_MATERIAL : kind,
          rand(lo, hi) * (hard ? 2 : 1),
        ),
  );
  const splints = hard ? HARD_SPLINTS[kind] : undefined;
  if (splints) items.push(makeMaterial('himmelsplint', rand(...splints)));
  return items;
};

export const MOB_TYPES: Record<
  MobKind,
  { name: string; hp: number; dmg: number; speed: number }
> = {
  snomann: { name: 'Sint snømann', hp: 70, dmg: 9, speed: 90 },
  pepperkake: { name: 'Pepperkakemann', hp: 140, dmg: 12, speed: 120 },
  isnisse: { name: 'Isnisse', hp: 190, dmg: 16, speed: 135 },
  soldat: { name: 'Pepperkakesoldat', hp: 260, dmg: 15, speed: 125 },
  frostvarg: { name: 'Frostvarg', hp: 230, dmg: 18, speed: 145 },
  julegolem: { name: 'Julegolem', hp: 420, dmg: 24, speed: 85 },
  mekadrone: { name: 'Mechadrone', hp: 300, dmg: 20, speed: 140 },
  troll: { name: 'Troll', hp: 520, dmg: 28, speed: 80 },
  trollunge: { name: 'Trollunge', hp: 260, dmg: 20, speed: 135 },
  nordlys: { name: 'Nordlysvesen', hp: 260, dmg: 22, speed: 160 },
  lysvette: { name: 'Lysvette', hp: 420, dmg: 31, speed: 150 },
  villvarg: { name: 'Villvarg', hp: 330, dmg: 34, speed: 175 },
  steinjotul: { name: 'Steinjotul', hp: 900, dmg: 40, speed: 75 },
};

export const mobXp = (mobLevel: number, playerLevel: number) => {
  const diff = Math.max(-25, Math.min(15, mobLevel - playerLevel));
  return Math.max(1, Math.round((16 + 9 * mobLevel) * Math.pow(1.06, diff)));
};

export const mobGold = (level: number): [number, number] => {
  const base = Math.round(3 + 1.5 * level + 0.06 * level * level);
  return [base, Math.round(base * 1.6)];
};

export const mobStats = (kind: MobKind, level: number) => {
  const t = level - 1;
  return {
    hp: Math.round(MOB_TYPES[kind].hp * (1 + 0.62 * t + 0.012 * t * t)),
    dmg: MOB_TYPES[kind].dmg * (1 + 0.42 * t + 0.007 * t * t),
    xp: mobXp(level, level),
    gold: mobGold(level),
  };
};

export type Region = {
  id: RegionId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  safe: boolean;
  levels: [number, number] | null;
  /** The side you walk in from; mobs get stronger the further in you go */
  entry: 'w' | 'n' | 's' | 'e';
  ground: string;
  accent: string;
  decor:
    | 'town'
    | 'trees'
    | 'hills'
    | 'marsh'
    | 'mountain'
    | 'candy'
    | 'shadow'
    | 'aurora'
    | 'cave'
    | 'peak';
  /** Which mob lives where, as a share of the way in */
  mobs: { kind: MobKind; from: number; to: number }[];
};

const region = (
  id: RegionId,
  name: string,
  rect: [number, number, number, number],
  levels: [number, number],
  entry: Region['entry'],
  decor: Region['decor'],
  ground: string,
  accent: string,
  mobs: Region['mobs'],
): Region => {
  const [x, y, w, h] = rect;
  return {
    id,
    name,
    x,
    y,
    w,
    h,
    safe: false,
    levels,
    entry,
    ground,
    accent,
    decor,
    mobs,
  };
};

export const REGIONS: Region[] = [
  {
    id: 'town',
    name: 'Julebyen',
    ...TOWN,
    safe: true,
    levels: null,
    entry: 'w',
    ground: '#c9c2b8',
    accent: '#b8b0a4',
    decor: 'town',
    mobs: [],
  },
  region(
    'skog',
    'Juleskogen',
    [1300, 3100, 2800, 1700],
    [1, 10],
    'w',
    'trees',
    '#eef3f8',
    '#dbe5ef',
    [
      { kind: 'snomann', from: 0, to: 0.55 },
      { kind: 'pepperkake', from: 0.55, to: 1 },
    ],
  ),
  region(
    'hauger',
    'Snøhaugene',
    [1500, 800, 2600, 2300],
    [10, 20],
    's',
    'hills',
    '#f1f5fa',
    '#d5e2ee',
    [
      { kind: 'pepperkake', from: 0, to: 0.45 },
      { kind: 'frostvarg', from: 0.45, to: 1 },
    ],
  ),
  region(
    'myra',
    'Frostmyra',
    [1500, 4800, 2600, 2300],
    [10, 20],
    'n',
    'marsh',
    '#e4eef4',
    '#c3d8e4',
    [
      { kind: 'isnisse', from: 0, to: 0.55 },
      { kind: 'soldat', from: 0.55, to: 1 },
    ],
  ),
  region(
    'fjell',
    'Frostfjellene',
    [4100, 300, 3000, 2600],
    [20, 34],
    'w',
    'mountain',
    '#e3edf7',
    '#b7cfe2',
    [
      { kind: 'frostvarg', from: 0, to: 0.5 },
      { kind: 'julegolem', from: 0.5, to: 1 },
    ],
  ),
  region(
    'dalen',
    'Pepperkakedalen',
    [4100, 5000, 3000, 2600],
    [20, 34],
    'w',
    'candy',
    '#f3ebe3',
    '#e2cdb8',
    [
      { kind: 'soldat', from: 0, to: 0.5 },
      { kind: 'mekadrone', from: 0.5, to: 1 },
    ],
  ),
  region(
    'troll',
    'Trollskogen',
    [5300, 2900, 2600, 2100],
    [34, 48],
    'w',
    'shadow',
    '#a9bda3',
    '#8ea686',
    [
      { kind: 'trollunge', from: 0, to: 0.5 },
      { kind: 'troll', from: 0.5, to: 1 },
    ],
  ),
  region(
    'nordlys',
    'Nordlysplatået',
    [7100, 300, 2800, 2600],
    [48, 60],
    'w',
    'aurora',
    '#dce8f5',
    '#b9d2e9',
    [
      { kind: 'nordlys', from: 0, to: 0.6 },
      { kind: 'frostvarg', from: 0.6, to: 1 },
    ],
  ),
  region(
    'grotter',
    'Isgrottene',
    [7100, 5000, 2800, 2600],
    [48, 60],
    'w',
    'cave',
    '#9c98ad',
    '#857f9b',
    [
      { kind: 'julegolem', from: 0, to: 0.5 },
      { kind: 'troll', from: 0.5, to: 1 },
    ],
  ),
  region(
    'tinde',
    'Abakuas tinde',
    [7900, 2900, 2600, 2100],
    [60, 70],
    'w',
    'peak',
    '#cfd2dd',
    '#b3b8c8',
    [
      { kind: 'mekadrone', from: 0, to: 0.5 },
      { kind: 'julegolem', from: 0.5, to: 1 },
    ],
  ),
  region(
    'skumring',
    'Nordlysskogen',
    [4160, 3150, 1140, 1700],
    [70, 80],
    'e',
    'shadow',
    '#7d89ad',
    '#68739a',
    [{ kind: 'lysvette', from: 0, to: 1 }],
  ),
  region(
    'villmark',
    'Villmarka',
    [10500, 300, 3000, 7300],
    [76, 85],
    'w',
    'mountain',
    '#8a8f94',
    '#73787e',
    [
      { kind: 'villvarg', from: 0, to: 0.5 },
      { kind: 'steinjotul', from: 0.5, to: 1 },
    ],
  ),
  region(
    'start',
    'Treningsleiren',
    [300, 1900, 1000, 750],
    [1, 1],
    'w',
    'town',
    '#eef3f8',
    '#dbe5ef',
    [],
  ),
];

export const regionById = (id: RegionId) =>
  REGIONS.find((r) => r.id === id) ?? REGIONS[0];

/** How far into a region a point is, from 0 at the entrance to 1 at the far end */
export const regionDepth = (r: Region, x: number, y: number) => {
  const t =
    r.entry === 'w'
      ? (x - r.x) / r.w
      : r.entry === 'e'
        ? 1 - (x - r.x) / r.w
        : r.entry === 'n'
          ? (y - r.y) / r.h
          : 1 - (y - r.y) / r.h;
  return Math.max(0, Math.min(1, t));
};

export const levelAt = (r: Region, x: number, y: number) => {
  if (!r.levels) return 1;
  const [lo, hi] = r.levels;
  return Math.round(lo + (hi - lo) * regionDepth(r, x, y));
};

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// Bends every border so no area is a box, but stays straight next to the town
const warpScale = (x: number, y: number) => {
  const dx = Math.max(TOWN.x - x, 0, x - (TOWN.x + TOWN.w));
  const dy = Math.max(TOWN.y - y, 0, y - (TOWN.y + TOWN.h));
  return smooth((Math.hypot(dx, dy) - 150) / 450);
};

const warpX = (x: number, y: number) =>
  warpScale(x, y) *
  (130 * Math.sin(y * 0.0021 + 1.3) + 60 * Math.sin(y * 0.0067 + 0.4));

const warpY = (x: number, y: number) =>
  warpScale(x, y) *
  (130 * Math.sin(x * 0.0019 + 2.2) + 60 * Math.sin(x * 0.0071 + 5.1));

const inBox = (r: Region, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

const owner = (x: number, y: number): Region | null => {
  const exact = REGIONS.find(
    (r) => (r.safe || r.id === 'start') && inBox(r, x, y),
  );
  if (exact) return exact;
  const wx = x + warpX(x, y);
  const wy = y + warpY(x, y);
  return (
    REGIONS.find((r) => !r.safe && r.id !== 'start' && inBox(r, wx, wy)) ?? null
  );
};

export const insideShape = (r: Region, x: number, y: number) =>
  owner(x, y) === r;

/** Where two regions meet, with a few crossings if a river, ridge or woods is in the way */
export const PORTALS: { a: RegionId; b: RegionId; x: number; y: number }[] =
  REGIONS.flatMap((a, i) =>
    REGIONS.slice(i + 1).flatMap((b) => {
      const spots = (from: number, to: number) => {
        const length = to - from;
        if (length < 300) return [];
        return (length > 1700 ? [0.3, 0.72] : [0.5]).map(
          (t) => from + length * t,
        );
      };
      if (a.x + a.w === b.x || b.x + b.w === a.x) {
        const edge = a.x + a.w === b.x ? b.x : a.x;
        return spots(Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)).map(
          (y) => ({ a: a.id, b: b.id, x: edge - warpX(edge, y), y }),
        );
      }
      if (a.y + a.h === b.y || b.y + b.h === a.y) {
        const edge = a.y + a.h === b.y ? b.y : a.y;
        return spots(Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)).map(
          (x) => ({ a: a.id, b: b.id, x, y: edge - warpY(x, edge) }),
        );
      }
      return [];
    }),
  );

export type BarrierKind = 'river' | 'ridge' | 'woods';

const BARRIERS: Partial<Record<string, BarrierKind>> = {
  'skog|hauger': 'woods',
  'skog|myra': 'river',
  'hauger|fjell': 'ridge',
  'myra|dalen': 'river',
  'fjell|troll': 'ridge',
  'dalen|troll': 'woods',
  'troll|grotter': 'ridge',
  'fjell|nordlys': 'ridge',
  'dalen|grotter': 'river',
  'troll|skumring': 'woods',
};

const barrierFor = (a: RegionId, b: RegionId) =>
  BARRIERS[`${a}|${b}`] ?? BARRIERS[`${b}|${a}`];

export const bridgeAt = (p: { a: RegionId; b: RegionId }) =>
  barrierFor(p.a, p.b) === 'river';

const barrierObstacles = (a: Region, b: Region) => {
  const kind = barrierFor(a.id, b.id);
  if (!kind) return [];
  const gaps = PORTALS.filter(
    (p) => (p.a === a.id && p.b === b.id) || (p.a === b.id && p.b === a.id),
  );
  const list: { x: number; y: number; r: number; kind: BarrierKind }[] = [];
  const push = (x: number, y: number) => {
    if (gaps.some((g) => Math.hypot(g.x - x, g.y - y) < 190)) return;
    list.push({ x, y, r: kind === 'river' ? 70 : 62, kind });
  };
  if (a.x + a.w === b.x || b.x + b.w === a.x) {
    const edge = a.x + a.w === b.x ? b.x : a.x;
    const top = Math.max(a.y, b.y);
    const bottom = Math.min(a.y + a.h, b.y + b.h);
    for (let y = top - 40; y <= bottom + 40; y += 60)
      push(edge - warpX(edge, y), y);
  } else if (a.y + a.h === b.y || b.y + b.h === a.y) {
    const edge = a.y + a.h === b.y ? b.y : a.y;
    const left = Math.max(a.x, b.x);
    const right = Math.min(a.x + a.w, b.x + b.w);
    for (let x = left - 40; x <= right + 40; x += 60)
      push(x, edge - warpY(x, edge));
  }
  return list;
};

const outlineCache = new Map<RegionId, Vec[]>();

/** The edge of a region's ground, traced outwards from the middle */
export const regionOutline = (r: Region): Vec[] => {
  const cached = outlineCache.get(r.id);
  if (cached) return cached;
  const c = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  const reach = Math.hypot(r.w, r.h);
  const points = Array.from({ length: 240 }, (_, i) => {
    const a = (i / 240) * Math.PI * 2;
    let lo = 0;
    let hi = reach;
    for (let k = 0; k < 14; k++) {
      const mid = (lo + hi) / 2;
      if (insideShape(r, c.x + Math.cos(a) * mid, c.y + Math.sin(a) * mid))
        lo = mid;
      else hi = mid;
    }
    return { x: c.x + Math.cos(a) * lo, y: c.y + Math.sin(a) * lo };
  });
  outlineCache.set(r.id, points);
  return points;
};

export const neighbours = (id: RegionId) =>
  PORTALS.filter((p) => p.a === id || p.b === id).map((p) =>
    p.a === id ? p.b : p.a,
  );

const center = (r: Region) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Paths from every opening of a region to its middle */
export const ROADS: { region: RegionId; from: Vec; to: Vec }[] =
  REGIONS.flatMap((r) =>
    PORTALS.filter((p) => p.a === r.id || p.b === r.id).map((p) => ({
      region: r.id,
      from: { x: p.x, y: p.y },
      to: center(r),
    })),
  );

const segmentDistance = (p: Vec, a: Vec, b: Vec) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len
    ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len))
    : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

export const nearRoad = (r: Region, p: Vec, margin: number) =>
  ROADS.some(
    (road) =>
      road.region === r.id && segmentDistance(p, road.from, road.to) < margin,
  );

export type GateDef = {
  id: string;
  region: RegionId;
  guardianName: string;
  spawn: { x: number; y: number };
  kind: MobKind;
  level: number;
  hp: number;
};

export const GATES: GateDef[] = [
  {
    id: 'vakt-troll',
    region: 'troll',
    guardianName: 'Skogvokteren',
    spawn: { x: 6200, y: 3950 },
    kind: 'troll',
    level: 42,
    hp: 40000,
  },
  {
    id: 'vakt-nordlys',
    region: 'nordlys',
    guardianName: 'Nordlysvokteren',
    spawn: { x: 7500, y: 1600 },
    kind: 'nordlys',
    level: 54,
    hp: 70000,
  },
  {
    id: 'vakt-grotter',
    region: 'grotter',
    guardianName: 'Grottevokteren',
    spawn: { x: 7500, y: 6300 },
    kind: 'julegolem',
    level: 54,
    hp: 70000,
  },
  {
    id: 'vakt-tinde',
    region: 'tinde',
    guardianName: 'Tindevokteren',
    spawn: { x: 8300, y: 3950 },
    kind: 'julegolem',
    level: 66,
    hp: 120000,
  },
  {
    id: 'vakt-villmark',
    region: 'villmark',
    guardianName: 'Villmarksvokteren',
    spawn: { x: 10750, y: 3950 },
    kind: 'steinjotul',
    level: 76,
    hp: 300000,
  },
];

export type Obstacle = { x: number; y: number; r: number; kind?: BarrierKind };

const OBSTACLE_SIZE: Record<Region['decor'], [number, number, number]> = {
  town: [0, 0, 0],
  trees: [24, 50, 100],
  hills: [16, 70, 130],
  marsh: [24, 70, 160],
  mountain: [34, 80, 180],
  candy: [26, 40, 85],
  shadow: [38, 60, 120],
  aurora: [24, 40, 95],
  cave: [32, 50, 130],
  peak: [34, 80, 170],
};

const obstacleCache = new Map<RegionId, Obstacle[]>();

/** Rocks, lakes and thickets you cannot walk through, the same for every player */
export const obstaclesIn = (id: RegionId): Obstacle[] => {
  const cached = obstacleCache.get(id);
  if (cached) return cached;
  const index = REGIONS.findIndex((r) => r.id === id);
  const r = REGIONS[index];
  {
    const [count, min, max] = OBSTACLE_SIZE[r.decor];
    const random = mulberry(index * 7919 + 17);
    const keepClear: Vec[] = [
      ...GATES.filter((g) => g.region === r.id).map((g) => g.spawn),
      ...VILLAGERS.filter((v) => insideShape(r, v.x, v.y)),
      ...BAM_TYPES.filter((b) => b.region === r.id).flatMap((b) => b.lairs),
      ...(r.id === 'villmark'
        ? [
            ...VILLMARK_FIRES,
            ...VILLMARK_ORES,
            VILLMARK_RACE.start,
            ...VILLMARK_RACE.checkpoints,
          ]
        : []),
    ];
    const list: Obstacle[] = [];
    for (let tries = 0; list.length < count && tries < count * 20; tries++) {
      const radius = min + random() * (max - min);
      const spot = {
        x: r.x + radius + 60 + random() * (r.w - 2 * radius - 120),
        y: r.y + radius + 60 + random() * (r.h - 2 * radius - 120),
      };
      if (!insideShape(r, spot.x, spot.y)) continue;
      if (nearRoad(r, spot, radius + 110)) continue;
      if (
        keepClear.some(
          (p) => Math.hypot(p.x - spot.x, p.y - spot.y) < radius + 250,
        )
      )
        continue;
      if (
        list.some(
          (o) => Math.hypot(o.x - spot.x, o.y - spot.y) < o.r + radius + 40,
        )
      )
        continue;
      list.push({ ...spot, r: radius });
    }
    REGIONS.forEach((other) => {
      if (other !== r) list.push(...barrierObstacles(r, other));
    });
    obstacleCache.set(id, list);
    return list;
  }
};

export const regionAt = (x: number, y: number): Region =>
  owner(x, y) ?? REGIONS[0];

const insideRegion = (x: number, y: number) => owner(x, y) !== null;

export const isBlocked = (x: number, y: number) =>
  obstaclesIn(regionAt(x, y).id).some(
    (o) => Math.hypot(o.x - x, o.y - y) < o.r,
  );

export const isWalkable = (x: number, y: number) =>
  insideRegion(x, y) && !isBlocked(x, y);

export const isTown = (x: number, y: number) => regionAt(x, y).safe;

export const randomSpotInRegion = (r: Region) => {
  for (let i = 0; i < 40; i++) {
    const spot = {
      x: r.x + 100 + Math.random() * (r.w - 200),
      y: r.y + 100 + Math.random() * (r.h - 200),
    };
    if (isWalkable(spot.x, spot.y)) return spot;
  }
  return center(r);
};

const MOB_SPACING = 380;

export type MobSpawn = { kind: MobKind; lvl: number; x: number; y: number };

const spawnCache = new Map<RegionId, MobSpawn[]>();

/** Fixed mob camps, spread out so you can fight one or two at a time */
export const mobSpawns = (id: RegionId): MobSpawn[] => {
  const cached = spawnCache.get(id);
  if (cached) return cached;
  const index = REGIONS.findIndex((r) => r.id === id);
  const r = REGIONS[index];
  const lairs = BAM_TYPES.flatMap((b) => b.lairs);
  {
    const random = mulberry(index * 104729 + 3);
    const spawns: MobSpawn[] = [];
    spawnCache.set(id, spawns);
    if (!r.mobs.length) return spawns;
    for (let y = r.y + 160; y < r.y + r.h - 120; y += MOB_SPACING) {
      for (let x = r.x + 160; x < r.x + r.w - 120; x += MOB_SPACING) {
        const spot = {
          x: x + (random() - 0.5) * 160,
          y: y + (random() - 0.5) * 160,
        };
        if (!isWalkable(spot.x, spot.y) || nearRoad(r, spot, 90)) continue;
        if (
          GATES.some(
            (g) => Math.hypot(g.spawn.x - spot.x, g.spawn.y - spot.y) < 300,
          )
        )
          continue;
        if (lairs.some((l) => Math.hypot(l.x - spot.x, l.y - spot.y) < 350))
          continue;
        if (VILLAGERS.some((v) => Math.hypot(v.x - spot.x, v.y - spot.y) < 450))
          continue;
        if (PORTALS.some((p) => Math.hypot(p.x - spot.x, p.y - spot.y) < 280))
          continue;
        const depth = regionDepth(r, spot.x, spot.y);
        const kind =
          r.mobs.find((m) => depth >= m.from && depth <= m.to)?.kind ??
          r.mobs[0].kind;
        spawns.push({ kind, lvl: levelAt(r, spot.x, spot.y), ...spot });
      }
    }
    spawnCache.set(id, spawns);
    return spawns;
  }
};

export type BamDef = {
  id: string;
  name: string;
  region: RegionId;
  level: number;
  hp: number;
  dmg: number;
  speed: number;
  radius: number;
  respawn: number;
  color: string;
  /** Fixed places in its biome where it can appear */
  lairs: Vec[];
  /** Runs from players instead of fighting */
  flee?: boolean;
  /** Every hit counts as 1, whatever its damage */
  hits?: boolean;
  /** Seconds it stays before it slips away */
  lifetime?: number;
};

export const BAM_PVP_RADIUS = 900;

/** Campfires in Villmarka: rest by one for Bålvarme */
export const VILLMARK_FIRES = [
  { x: 11200, y: 2300 },
  { x: 12900, y: 1300 },
  { x: 12300, y: 5600 },
  { x: 11300, y: 5000 },
];

/** Glowing Stjernemalm rocks that can be mined for gold */
export const VILLMARK_ORES = [
  { x: 10950, y: 900 },
  { x: 11600, y: 1100 },
  { x: 12400, y: 700 },
  { x: 13200, y: 2200 },
  { x: 12100, y: 2800 },
  { x: 11200, y: 3200 },
  { x: 13100, y: 3600 },
  { x: 11900, y: 4700 },
  { x: 12900, y: 5000 },
  { x: 10900, y: 6100 },
  { x: 12600, y: 6600 },
  { x: 13200, y: 7100 },
];

/** Villmarksløpet: start by the entrance, then every checkpoint in order */
export const VILLMARK_RACE = {
  start: { x: 10950, y: 3600 },
  checkpoints: [
    { x: 11600, y: 2000 },
    { x: 12800, y: 900 },
    { x: 13100, y: 3200 },
    { x: 12500, y: 5300 },
    { x: 11500, y: 6800 },
    { x: 11000, y: 4600 },
  ],
};

export const FIRE_R = 120;
export const ORE_R = 90;
export const RACE_R = 90;

export const BAM_TYPES: BamDef[] = [
  {
    id: 'frostbjorn',
    name: 'Frostbjørnen',
    region: 'fjell',
    level: 30,
    hp: 240000,
    dmg: 1000,
    speed: 105,
    radius: 900,
    respawn: 600,
    color: '#8fd4ff',
    lairs: [
      { x: 4900, y: 900 },
      { x: 6400, y: 800 },
      { x: 6300, y: 2200 },
    ],
  },
  {
    id: 'pepperkakekonge',
    name: 'Pepperkakekongen',
    region: 'dalen',
    level: 32,
    hp: 300000,
    dmg: 1100,
    speed: 95,
    radius: 900,
    respawn: 720,
    color: '#c97a3a',
    lairs: [
      { x: 4900, y: 7000 },
      { x: 6300, y: 7000 },
      { x: 6400, y: 5700 },
    ],
  },
  {
    id: 'isdrage',
    name: 'Isdragen',
    region: 'grotter',
    level: 56,
    hp: 900000,
    dmg: 2900,
    speed: 110,
    radius: 900,
    respawn: 840,
    color: '#7ad7ff',
    lairs: [
      { x: 8200, y: 6900 },
      { x: 9300, y: 6200 },
      { x: 8800, y: 5500 },
    ],
  },
  {
    id: 'nordlysjotnen',
    name: 'Nordlysjotnen',
    region: 'tinde',
    level: 68,
    hp: 1600000,
    dmg: 4500,
    speed: 90,
    radius: 900,
    respawn: 900,
    color: '#b46bff',
    lairs: [
      { x: 9200, y: 3300 },
      { x: 9800, y: 4500 },
      { x: 9000, y: 4600 },
    ],
  },
  {
    id: 'urelgen',
    name: 'Urelgen',
    region: 'villmark',
    level: 85,
    hp: 60_000_000,
    dmg: 3500,
    speed: 80,
    radius: 900,
    respawn: 1200,
    color: '#a1887f',
    lairs: [
      { x: 11900, y: 1500 },
      { x: 12700, y: 4200 },
      { x: 11700, y: 6400 },
    ],
  },
  {
    id: 'gullrein',
    name: 'Gullreinen',
    region: 'villmark',
    level: 80,
    hp: 10,
    dmg: 0,
    speed: 200,
    radius: 900,
    respawn: 600,
    color: '#ffd54f',
    lairs: [
      { x: 11300, y: 1600 },
      { x: 12700, y: 2400 },
      { x: 11800, y: 3800 },
      { x: 13000, y: 4400 },
      { x: 11600, y: 5800 },
      { x: 12800, y: 7000 },
    ],
    flee: true,
    hits: true,
    lifetime: 120,
  },
];

const blockBase = (level: number) => 6 + 2.2 * level + 0.01 * level * level;

const expectedBlock = (item: Item) =>
  item.wclass === 'shield'
    ? Math.round(blockBase(item.level) * RARITY_MULT[item.rarity])
    : 0;

export const shieldPower = (shield: Item | null) =>
  shield?.wclass === 'shield' ? shield.block || expectedBlock(shield) : 0;

export const BLOCK_ENERGY = 100;
export const BLOCK_DRAIN = 8;
export const BLOCK_HIT_COST = 9;
export const BLOCK_MIN_START = 15;
export const BLOCK_REGEN = 30;
export const BLOCK_REGEN_DELAY = 1;
export const PERFECT_BLOCK_WINDOW = 0.2;

/** Shield quality relative to an on-level rare shield, weakened by level difference */
export const blockStats = (
  power: number,
  level: number,
  attackerLevel: number,
  maxHp: number,
) => {
  const raw = power / (blockBase(level) * RARITY_MULT.rare);
  // Better shields still block more, but rarity and item level no longer stack up to near-immunity
  const quality = raw > 1 ? Math.sqrt(raw) : raw;
  const edge = clamp(Math.pow(1.07, level - attackerLevel), 0.4, 1.6);
  return {
    threshold: maxHp * 0.08 * quality * edge,
    reduction: Math.min(0.9, 0.35 + 0.3 * quality * edge),
    edge,
  };
};

export const blockedDamage = (
  damage: number,
  stats: ReturnType<typeof blockStats>,
  perfect: boolean,
) => {
  const threshold = stats.threshold * (perfect ? 2 : 1);
  const reduction = perfect
    ? Math.min(1, stats.reduction + 0.45 * stats.edge)
    : stats.reduction;
  return Math.max(0, damage - threshold) * (1 - reduction);
};

const angleDiff = (a: number, b: number) =>
  ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI;

export const isBackAttack = (
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  targetAng: number,
) =>
  Math.abs(angleDiff(Math.atan2(ay - ty, ax - tx), targetAng + Math.PI)) <
  Math.PI / 3;

export const BACK_CRIT_CHANCE = 20;
export const BACK_CRIT_MULT = 1.8;
export const BOSS = {
  name: 'Ond Abakua',
  level: 30,
  hp: 440000,
  dmgScale: 5,
  speed: 115,
  timeLimit: 360,
  mechanics: [0.7, 0.35],
  enrageAt: 0.25,
  shrinks: [
    [0.8, 440],
    [0.6, 360],
    [0.3, 280],
  ] as [number, number][],
};

export const MECHA = {
  name: 'Mecha-Abakua',
  level: 50,
  hp: 1_950_000,
  dmgScale: 11,
  speed: 120,
  timeLimit: 540,
  maxPlayers: 6,
  turretHp: 3000,
  coreHp: 8000,
  splitHp: 9000,
  mechanics: [0.7, 0.4],
};

export const TROLL = {
  name: 'Trollkongen',
  level: 58,
  hp: 3_800_000,
  dmgScale: 9,
  speed: 90,
  maxPlayers: 5,
  burrowEvery: 45,
  shareEvery: 28,
  goblinHp: 1,
  goblinEvery: 40,
  goblinSpeed: 6.5,
  goblinStun: 2,
  goblinStunCd: 4,
  rockEvery: 35,
  rockR: 55,
  rockSpeed: 520,
  greedDmg: 0.1,
  greedSpeed: 0.08,
};

export const HJORT = {
  name: 'Nordlyshjorten',
  level: 80,
  hp: 6_000_000,
  dmgScale: 23,
  speed: 110,
  maxPlayers: 5,
  unlockLevel: 65,
  cycle: 25,
  channel: 4,
  rings: [160, 330, 540],
  swing: 2.2,
  stackDmg: 0.12,
  stackSpeed: 0.12,
  bleedTick: 0.015,
  bleedTime: 8,
  bleedMax: 5,
  vetter: 6,
  vetteLevel: 75,
};

export const REDET = {
  name: 'Tindeørnen',
  level: 90,
  hp: 45_600_000,
  maxPlayers: 5,
  minLevel: 65,
  /** Reach of each Dobbelklo claw */
  claw: 340,
  /** Vingeslag: inside this radius is the inner colour */
  wing: 260,
  collapse: 150,
};

export const HJORT_COLORS = ['#5fe0a0', '#4fa3ff', '#b77bff'];
export const HJORT_COLOR_NAMES = ['Grønn', 'Blå', 'Lilla'];

export const BAKERI = {
  level: 48,
  hp: 680_000,
  dmgScale: 7,
  speed: 100,
  bosses: ['Deigmesteren', 'Glasurheksa', 'Ovnen'],
  hardHp: [9_200_000, 10_500_000, 13_100_000],
  shieldHp: 25000,
};

export const VINTERDRAGEN = {
  name: 'Vinterdragen',
  level: 80,
  hp6: 8_800_000,
  hp20: 36_750_000,
  dragonHp6: 920_000,
  dragonHp20: 1_530_000,
  sealHp6: 370_000,
  sealHp20: 610_000,
  dmgScale6: 30,
  dmgScale20: 35,
  timeLimit6: 720,
  timeLimit20: 900,
};

export const DRAGONS: Record<
  DragonKind,
  { name: string; body: string; wing: string; accent: string }
> = {
  frost: {
    name: 'Frostdragen',
    body: '#d8f6ff',
    wing: '#7fd8ff',
    accent: '#4fa3ff',
  },
  ember: {
    name: 'Emberdragen',
    body: '#ffb38a',
    wing: '#ff7043',
    accent: '#ffd54f',
  },
  storm: {
    name: 'Stormdragen',
    body: '#c9b6ff',
    wing: '#8e6bff',
    accent: '#f2c94c',
  },
  aurora: {
    name: 'Nordlysdragen',
    body: '#b8ffdf',
    wing: '#5fe0c0',
    accent: '#ff8fe0',
  },
};

export const DRAGON_POSITIONS: Record<DragonKind, { x: number; y: number }> = {
  frost: { x: ARENA.x - 360, y: ARENA.y - 250 },
  ember: { x: ARENA.x + 360, y: ARENA.y - 250 },
  storm: { x: ARENA.x - 360, y: ARENA.y + 250 },
  aurora: { x: ARENA.x + 360, y: ARENA.y + 250 },
};

export const SEAL_POSITIONS: Record<DragonKind, { x: number; y: number }> = {
  frost: { x: ARENA.x - 220, y: ARENA.y - 160 },
  ember: { x: ARENA.x + 220, y: ARENA.y - 160 },
  storm: { x: ARENA.x - 220, y: ARENA.y + 160 },
  aurora: { x: ARENA.x + 220, y: ARENA.y + 160 },
};

export const COVER_POSITIONS = [
  { x: ARENA.x - 380, y: ARENA.y },
  { x: ARENA.x + 380, y: ARENA.y },
  { x: ARENA.x, y: ARENA.y - 380 },
  { x: ARENA.x, y: ARENA.y + 380 },
  { x: ARENA.x - 260, y: ARENA.y + 340 },
  { x: ARENA.x + 260, y: ARENA.y - 340 },
];

export const isDragonRaid = (kind: RaidKind) =>
  kind === 'dragon6' || kind === 'dragon20';

export type HardDef = {
  /** Boss level in hard mode; minibosses and adds are a little lower */
  level: number;
  hp: number;
  timeLimit: number;
  /** Recommended gear score */
  gear: number;
  /** Gear score needed to queue; a group of friends can still start it */
  minGear: number;
  maxPlayers?: number;
  mini?: { name: string; hp: number };
};

/** Hard mode: hits are a share of max health, so three unblocked hits kill anyone */
export const HARD = {
  level: 65,
  hit: 0.35,
  dmg: 1.6,
  oneshot: 1.5,
  cover: 1.1,
  wall: 0.33,
  addHp: 2,
  berserkEvery: 20,
  berserkStep: 0.25,
  pause: 10,
  dragonHp: 3.9,
  /** Bosses ready their next attack this much sooner */
  haste: 1.3,
};

export const RAID_DEFS: Record<
  RaidKind,
  {
    name: string;
    level: number;
    recommended: [number, number];
    maxPlayers: number;
    timeLimit: number;
    hp: number;
    xp: number;
    gear: number;
    hard?: HardDef;
    hardOnly?: boolean;
    minLevel?: number;
  }
> = {
  abakua: {
    name: BOSS.name,
    level: BOSS.level,
    recommended: [10, 20],
    maxPlayers: 4,
    timeLimit: BOSS.timeLimit,
    hp: BOSS.hp,
    xp: 4000,
    gear: 25,
  },
  mecha: {
    name: MECHA.name,
    level: MECHA.level,
    recommended: [25, 40],
    maxPlayers: MECHA.maxPlayers,
    timeLimit: MECHA.timeLimit,
    hp: MECHA.hp,
    xp: 3500,
    gear: 45,
    hard: {
      level: 75,
      hp: 32_800_000,
      timeLimit: 1080,
      gear: 82,
      minGear: 72,
      maxPlayers: 5,
      mini: { name: 'Vaktroboten', hp: 8_200_000 },
    },
  },
  bakeri: {
    name: 'Pepperkakebakeriet',
    level: BAKERI.level,
    recommended: [40, 50],
    maxPlayers: 3,
    timeLimit: Infinity,
    hp: BAKERI.hp,
    hard: {
      level: 70,
      hp: 9_200_000,
      timeLimit: 360,
      gear: 80,
      minGear: 70,
    },
    xp: 4200,
    gear: 55,
  },
  troll: {
    name: TROLL.name,
    level: TROLL.level,
    recommended: [45, 60],
    maxPlayers: TROLL.maxPlayers,
    timeLimit: Infinity,
    hp: TROLL.hp,
    xp: 5000,
    gear: 62,
    hard: {
      level: 80,
      hp: 32_800_000,
      timeLimit: 1080,
      gear: 85,
      minGear: 75,
      mini: { name: 'Steinvokteren', hp: 8_200_000 },
    },
  },
  dragon6: {
    name: `${VINTERDRAGEN.name} (6 spillere)`,
    level: VINTERDRAGEN.level,
    recommended: [60, 70],
    maxPlayers: 6,
    timeLimit: VINTERDRAGEN.timeLimit6,
    hp: VINTERDRAGEN.hp6,
    xp: 21000,
    gear: 80,
    hard: {
      level: 90,
      hp: VINTERDRAGEN.hp6 * HARD.dragonHp,
      timeLimit: 1320,
      gear: 90,
      minGear: 80,
      mini: { name: 'Frostormen', hp: 12_300_000 },
    },
  },
  dragon20: {
    name: `${VINTERDRAGEN.name} (20 spillere)`,
    level: VINTERDRAGEN.level,
    recommended: [60, 70],
    maxPlayers: 20,
    timeLimit: VINTERDRAGEN.timeLimit20,
    hp: VINTERDRAGEN.hp20,
    xp: 24000,
    gear: 85,
  },
  hjort: {
    name: HJORT.name,
    level: HJORT.level,
    recommended: [HJORT.unlockLevel, 70],
    minLevel: HJORT.unlockLevel,
    maxPlayers: HJORT.maxPlayers,
    timeLimit: Infinity,
    hp: HJORT.hp,
    xp: 22000,
    gear: 85,
    hard: {
      level: 85,
      hp: 36_800_000,
      timeLimit: 1080,
      gear: 88,
      minGear: 78,
      mini: { name: 'Nordlysuglen', hp: 9_000_000 },
    },
  },
  redet: {
    name: 'Det forbannede redet',
    level: REDET.level,
    recommended: [70, 70],
    maxPlayers: REDET.maxPlayers,
    timeLimit: Infinity,
    hp: REDET.hp,
    xp: 30000,
    gear: 95,
    hardOnly: true,
    minLevel: REDET.minLevel,
    hard: {
      level: 95,
      hp: REDET.hp,
      timeLimit: 420,
      gear: 92,
      minGear: 82,
      mini: { name: 'Vokterørnen', hp: 11_500_000 },
    },
  },
};

export type HmWave = { kind: MobKind; count: number; name?: string }[];

/** The corridor between the miniboss and the boss: three waves each */
export const HM_PATHS: Partial<
  Record<RaidKind, { name: string; waves: HmWave[] }>
> = {
  mecha: {
    name: 'Kabelgangen',
    waves: [
      [{ kind: 'mekadrone', count: 4 }],
      [
        { kind: 'mekadrone', count: 3 },
        { kind: 'julegolem', count: 1 },
      ],
      [
        { kind: 'mekadrone', count: 4 },
        { kind: 'julegolem', count: 2 },
      ],
    ],
  },
  troll: {
    name: 'Gruvesjakten',
    waves: [
      [{ kind: 'trollunge', count: 5 }],
      [
        { kind: 'trollunge', count: 3 },
        { kind: 'troll', count: 2 },
      ],
      [
        { kind: 'troll', count: 3 },
        { kind: 'trollunge', count: 3 },
      ],
    ],
  },
  hjort: {
    name: 'Lysstien',
    waves: [
      [{ kind: 'nordlys', count: 4 }],
      [{ kind: 'lysvette', count: 3 }],
      [
        { kind: 'lysvette', count: 3 },
        { kind: 'nordlys', count: 3 },
      ],
    ],
  },
  dragon6: {
    name: 'Frostkløfta',
    waves: [
      [{ kind: 'frostvarg', count: 4 }],
      [{ kind: 'isnisse', count: 4 }],
      [
        { kind: 'frostvarg', count: 3 },
        { kind: 'julegolem', count: 2 },
      ],
    ],
  },
  redet: {
    name: 'Klippestien',
    waves: [
      [{ kind: 'frostvarg', count: 4, name: 'Ørneunge' }],
      [
        { kind: 'steinjotul', count: 2 },
        { kind: 'frostvarg', count: 2, name: 'Ørneunge' },
      ],
      [
        { kind: 'steinjotul', count: 3 },
        { kind: 'frostvarg', count: 3, name: 'Ørneunge' },
      ],
    ],
  },
};

/** Pepperkakebakeriet has a corridor after each of its first two bosses */
const BAKERI_PATHS: { name: string; waves: HmWave[] }[] = [
  {
    name: 'Melgangen',
    waves: [
      [{ kind: 'pepperkake', count: 4 }],
      [
        { kind: 'soldat', count: 3 },
        { kind: 'pepperkake', count: 2 },
      ],
      [{ kind: 'soldat', count: 4 }],
    ],
  },
  {
    name: 'Sukkergangen',
    waves: [
      [{ kind: 'soldat', count: 4 }],
      [
        { kind: 'isnisse', count: 3 },
        { kind: 'soldat', count: 2 },
      ],
      [
        { kind: 'isnisse', count: 4 },
        { kind: 'soldat', count: 2 },
      ],
    ],
  },
];

export const pathOf = (kind: RaidKind, stage = 0) =>
  kind === 'bakeri' ? BAKERI_PATHS[stage] : HM_PATHS[kind];

/** The corridor is a long strip across the arena */
export const PATH = { w: 960, h: 360 };

/** Level of a raid's boss, scaled up in hard mode */
export const raidLevel = (kind: RaidKind, hard: boolean) =>
  (hard && RAID_DEFS[kind].hard?.level) || RAID_DEFS[kind].level;

export const raidMaxPlayers = (kind: RaidKind, hard: boolean) =>
  (hard && RAID_DEFS[kind].hard?.maxPlayers) || RAID_DEFS[kind].maxPlayers;

export const raidXp = (kind: RaidKind, players: number) => {
  const def = RAID_DEFS[kind];
  return Math.round(
    def.xp * clamp(def.maxPlayers / Math.max(1, players), 1, 2),
  );
};
