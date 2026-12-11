import type { Cls, SkillKey } from './data';

export type Mod =
  | 'hp'
  | 'atk'
  | 'def'
  | 'crit'
  | 'haste'
  | 'speed'
  | 'gold'
  | 'dodgeCd'
  | 'regen'
  | 'heal'
  | 'lifesteal'
  | 'critDmg'
  | 'bleed'
  | 'maxCombo'
  | 'parryCombo'
  | 'parryWindow'
  | 'killCombo'
  | 'killResetQ'
  | 'spinEvery'
  | 'spinCombo'
  | 'ultBuff'
  | 'ultFull'
  | 'ultEcho'
  | 'ultResetE'
  | 'huggCdr'
  | 'backstabCrit'
  | 'executeBackstab'
  | 'executeCrit'
  | 'critResetE'
  | 'critHeal'
  | 'blockPower'
  | 'blockSpeed'
  | 'blockStrike'
  | 'perfectHeal'
  | 'chargeTaunt'
  | 'stunTime'
  | 'tauntHeal'
  | 'tankSpin'
  | 'secondWind'
  | 'rage'
  | 'dpTime'
  | 'dpPower'
  | 'dpHeal'
  | 'frostHeal'
  | 'frostRange'
  | 'freeze'
  | 'pierce'
  | 'boltHeal'
  | 'boltSplit'
  | 'blessTime'
  | 'blessPower'
  | 'blessArmor'
  | 'blessRadius'
  | 'blessHeal'
  | 'thrallHeal'
  | 'thrallTime'
  | 'thrallBless'
  | 'thrallShots'
  | 'reviveFull'
  | 'critFreeze'
  | `dmg:${SkillKey | 'spin'}`
  | `cd:${SkillKey}`;

export type Talent = {
  id: string;
  name: string;
  text: string;
  mods: Partial<Record<Mod, number>>;
  /** Talents in the row above that lead here. Without it, any of them does */
  from?: string[];
};

export const TALENT_LEVELS = [
  5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70,
];

const talent = (
  id: string,
  name: string,
  text: string,
  mods: Talent['mods'],
  from?: string,
): Talent => ({ id, name, text, mods, from: from ? [from] : undefined });

const sturdy: Talent[] = [
  talent('seig', 'Seig', '+12% liv', { hp: 0.12 }),
  talent('rask', 'Rask', '+8% angrepsfart', { haste: 8 }),
  talent('lettbent', 'Lettbent', '+10% fart når du går', { speed: 0.1 }),
];

const steady: Talent[] = [
  talent('vedvarende', 'Vedvarende', '+10% angrep', { atk: 0.1 }),
  talent('panser', 'Panser', '+15% forsvar', { def: 0.15 }),
  talent('gullnese', 'Gullnese', '+25% gull fra fiender', { gold: 0.25 }),
];

const seasoned: Talent[] = [
  talent('unnvikende', 'Unnvikende', 'Unnvik lades 40% raskere', {
    dodgeCd: 0.4,
  }),
  talent('juleand', 'Juleånd', 'Du får tilbake 1,5% liv i sekundet', {
    regen: 0.015,
  }),
  talent('nissekraft', 'Nissekraft', '+5 teknikk og +6% angrepsfart', {
    crit: 5,
    haste: 6,
  }),
];

export const TALENT_TREES: Record<Cls, Talent[][]> = {
  damage: [
    [
      talent('knusende', 'Knusende slag', 'Sverdstorm gjør 20% mer skade', {
        'dmg:ult': 0.2,
      }),
      talent('sto-hand', 'Stø hånd', 'Hugg gjør 12% mer skade', {
        'dmg:primary': 0.12,
      }),
      talent('skarp-egg', 'Skarp egg', '+4 teknikk', { crit: 4 }),
    ],
    [
      talent(
        'oppladning',
        'Oppladning',
        'Opptil 12 combo',
        { maxCombo: 2 },
        'knusende',
      ),
      talent(
        'virvelstorm',
        'Virvelstorm',
        'Virvelvind gjør 30% mer skade',
        { 'dmg:spin': 0.3 },
        'sto-hand',
      ),
      talent(
        'skygge',
        'Skyggestøt',
        'Bakhold treffer alltid kritisk',
        { backstabCrit: 1 },
        'skarp-egg',
      ),
    ],
    [
      talent(
        'raseriladning',
        'Raseriladning',
        'Motangrep gir 3 ekstra combo',
        { parryCombo: 3 },
        'oppladning',
      ),
      talent(
        'blodtorst',
        'Blodtørst',
        '3% av skaden du gjør helbreder deg',
        { lifesteal: 0.03 },
        'virvelstorm',
      ),
      talent(
        'kritisk-masse',
        'Kritisk masse',
        'Kritiske treff gjør 25% mer skade',
        { critDmg: 0.25 },
        'skygge',
      ),
    ],
    sturdy,
    [
      talent('drapsrus', 'Drapsrus', 'Når du dreper en fiende får du 2 combo', {
        killCombo: 2,
      }),
      talent(
        'jaget-vind',
        'Jaget vind',
        'Når du dreper en fiende lades Stormløp på nytt',
        { killResetQ: 1 },
      ),
      talent(
        'blodig-egg',
        'Blodig egg',
        'Kritiske treff blør for 30% ekstra over 3 s',
        { bleed: 0.3 },
      ),
    ],
    [
      talent(
        'etterskjelv',
        'Etterskjelv',
        'Etter Sverdstorm gjør du 20% mer skade i 4 s',
        { ultBuff: 0.2 },
        'drapsrus',
      ),
      talent(
        'stormfart',
        'Stormfart',
        'Stormløp lades 30% raskere',
        { 'cd:q': 0.3 },
        'jaget-vind',
      ),
      talent(
        'jeger',
        'Jeger',
        'Kritiske treff lader Bakhold 1 s raskere',
        { critResetE: 1 },
        'blodig-egg',
      ),
    ],
    [
      talent(
        'ekko',
        'Ekko',
        'Det siste hugget i Sverdstorm kommer en gang til',
        { ultEcho: 1 },
        'etterskjelv',
      ),
      talent(
        'stalnerver',
        'Stålnerver',
        'Motangrep varer 0,15 s lenger',
        { parryWindow: 0.15 },
        'stormfart',
      ),
      talent(
        'dodsstot',
        'Dødsstøt',
        'Treff mot fiender under 30% liv er alltid kritiske',
        { executeCrit: 1 },
        'jeger',
      ),
    ],
    steady,
    [
      talent(
        'fullt-trykk',
        'Fullt trykk',
        'Sverdstorm med full combo gjør 40% mer skade',
        { ultFull: 0.4 },
      ),
      talent('evig-virvel', 'Evig virvel', 'Hvert andre Hugg er Virvelvind', {
        spinEvery: 1,
      }),
      talent('kniv-i-ryggen', 'Kniv i ryggen', 'Bakhold gjør 50% mer skade', {
        'dmg:e': 0.5,
      }),
    ],
    [
      talent(
        'stormhjerte',
        'Stormhjerte',
        'Sverdstorm gjør 25% mer skade',
        { 'dmg:ult': 0.25 },
        'fullt-trykk',
      ),
      talent(
        'tornado',
        'Tornado',
        'Hugg gjør 10% og Virvelvind 25% mer skade',
        { 'dmg:primary': 0.1, 'dmg:spin': 0.25 },
        'evig-virvel',
      ),
      talent(
        'blodregn',
        'Blodregn',
        'Kritiske treff helbreder 2% liv',
        { critHeal: 0.02 },
        'kniv-i-ryggen',
      ),
    ],
    [
      talent(
        'dommedag',
        'Dommedag',
        'Sverdstorm lader Bakhold på nytt',
        { ultResetE: 1 },
        'stormhjerte',
      ),
      talent(
        'flyt',
        'Flyt',
        'Hugg som treffer lader Motangrep og Stormløp 0,3 s',
        { huggCdr: 0.3 },
        'tornado',
      ),
      talent(
        'snikmorder',
        'Snikmorder',
        'Bakhold lades 40% raskere',
        { 'cd:e': 0.4 },
        'blodregn',
      ),
    ],
    seasoned,
    [
      talent(
        'sverdkonge',
        'Sverdkonge',
        'Opptil 3 combo til, og full combo gjør 20% mer',
        { maxCombo: 3, ultFull: 0.2 },
      ),
      talent(
        'evig-flyt',
        'Evig flyt',
        '+10% angrepsfart og Hugg gjør 10% mer',
        { haste: 10, 'dmg:primary': 0.1 },
      ),
      talent(
        'kald-presisjon',
        'Kald presisjon',
        'Kritiske treff gjør 35% mer skade',
        { critDmg: 0.35 },
      ),
    ],
    [
      talent(
        'ragnarok',
        'Ragnarok',
        'Sverdstorm-ekkoet kommer to ganger til',
        { ultEcho: 2 },
        'sverdkonge',
      ),
      talent(
        'uendelig',
        'Uendelig virvel',
        'Virvelvind gir 2 ekstra combo',
        { spinCombo: 2 },
        'evig-flyt',
      ),
      talent(
        'henrettelse',
        'Henrettelse',
        'Bakhold dreper vanlige fiender under 15% liv',
        { executeBackstab: 1 },
        'kald-presisjon',
      ),
    ],
  ],
  tank: [
    [
      talent('fjellvegg', 'Fjellvegg', '+15% forsvar', { def: 0.15 }),
      talent('kampskjold', 'Kampskjold', 'Skjoldslag gjør 20% mer skade', {
        'dmg:primary': 0.2,
      }),
    ],
    [
      talent(
        'bastion',
        'Bastion',
        'Blokk stopper 25% mer',
        { blockPower: 0.25 },
        'fjellvegg',
      ),
      talent(
        'skjoldstorm',
        'Skjoldstorm',
        'Skjoldstøt gjør 30% mer skade og lades 30% raskere',
        { 'dmg:e': 0.3, 'cd:e': 0.3 },
        'kampskjold',
      ),
    ],
    [
      talent(
        'isskjold',
        'Isskjold',
        'Perfekt blokk helbreder 5% liv',
        { perfectHeal: 0.05 },
        'bastion',
      ),
      talent(
        'hevn',
        'Hevn',
        'Hån gjør dobbel skade',
        { 'dmg:q': 1 },
        'skjoldstorm',
      ),
    ],
    sturdy,
    [
      talent(
        'torner',
        'Torner',
        'Blokkerte angrep slår tilbake for 50% angrep',
        { blockStrike: 0.5 },
      ),
      talent(
        'stormfang',
        'Stormfang',
        'Skjoldstøt håner og lammer 1 s lenger',
        { chargeTaunt: 1, stunTime: 1 },
      ),
    ],
    [
      talent(
        'andre-vind',
        'Andre vind',
        'Under 30% liv får du 25% liv tilbake, en gang i minuttet',
        { secondWind: 0.25 },
        'torner',
      ),
      talent(
        'kampglede',
        'Kampglede',
        '+4 teknikk og +8% angrep',
        { crit: 4, atk: 0.08 },
        'stormfang',
      ),
    ],
    [
      talent(
        'skjoldmur',
        'Skjoldmur',
        'Du går 60% raskere mens du blokkerer',
        { blockSpeed: 0.6 },
        'andre-vind',
      ),
      talent(
        'tung-arm',
        'Tung arm',
        'Skjoldslag gjør 30% mer skade',
        { 'dmg:primary': 0.3 },
        'kampglede',
      ),
    ],
    steady,
    [
      talent('brolende-han', 'Brølende hån', 'Hån helbreder deg for 10% liv', {
        tauntHeal: 0.1,
      }),
      talent('knusestot', 'Knusestøt', 'Skjoldstøt gjør 50% mer skade', {
        'dmg:e': 0.5,
      }),
    ],
    [
      talent(
        'langt-vern',
        'Langt vern',
        'Guddommelig vern varer 3 s lenger',
        { dpTime: 3 },
        'brolende-han',
      ),
      talent(
        'bersersk',
        'Berserkskjold',
        '+2% skade for hver 10% liv du mangler',
        { rage: 1 },
        'knusestot',
      ),
    ],
    [
      talent(
        'helbredende-vern',
        'Helbredende vern',
        'Guddommelig vern helbreder gruppen for 20% liv',
        { dpHeal: 0.2 },
        'langt-vern',
      ),
      talent(
        'blodskjold',
        'Blodskjold',
        '4% av skaden du gjør helbreder deg',
        { lifesteal: 0.04 },
        'bersersk',
      ),
    ],
    seasoned,
    [
      talent('jernhud', 'Jernhud', '+20% forsvar og +10% liv', {
        def: 0.2,
        hp: 0.1,
      }),
      talent('krigsherre', 'Krigsherre', '+12% angrep og +4 teknikk', {
        atk: 0.12,
        crit: 4,
      }),
    ],
    [
      talent(
        'ukuelig',
        'Ukuelig',
        'Guddommelig vern lades 15 s raskere og stopper 70%',
        { 'cd:ult': 0.33, dpPower: 0.1 },
        'jernhud',
      ),
      talent(
        'hammerfall',
        'Hammerfall',
        'Hvert tredje Skjoldslag knuser alt rundt deg og lammer',
        { tankSpin: 1 },
        'krigsherre',
      ),
    ],
  ],
  healer: [
    [
      talent('varme-hender', 'Varme hender', 'Du helbreder 15% mer', {
        heal: 0.15,
      }),
      talent('velsignet', 'Velsignet', 'Velsignelse varer 4 s lenger', {
        blessTime: 4,
      }),
      talent('isspiss', 'Isspiss', 'Isbolt gjør 15% mer skade', {
        'dmg:primary': 0.15,
      }),
    ],
    [
      talent(
        'frostlindring',
        'Frostlindring',
        'Frostring helbreder 40% mer',
        { frostHeal: 0.4 },
        'varme-hender',
      ),
      talent(
        'sterk-velsignelse',
        'Sterk velsignelse',
        'Velsignelse gir 10% ekstra skade',
        { blessPower: 0.1 },
        'velsignet',
      ),
      talent(
        'gjennombrudd',
        'Gjennombrudd',
        'Isbolt går gjennom fiender',
        { pierce: 1 },
        'isspiss',
      ),
    ],
    [
      talent(
        'vid-ring',
        'Vid ring',
        'Frostring når 40 lenger',
        { frostRange: 40 },
        'frostlindring',
      ),
      talent(
        'velsignede-hender',
        'Velsignede hender',
        'Velsignelse helbreder alle den treffer',
        { blessHeal: 1 },
        'sterk-velsignelse',
      ),
      talent(
        'frostbitt',
        'Frostbitt',
        'Frostring gjør 60% mer skade og fryser i 2 s',
        { 'dmg:secondary': 0.6, freeze: 1 },
        'gjennombrudd',
      ),
    ],
    sturdy,
    [
      talent(
        'livsband',
        'Livsbånd',
        'Isbolt helbreder den svakeste vennen for 30% av skaden',
        { boltHeal: 0.3 },
      ),
      talent(
        'vintervakt',
        'Vintervakt',
        'Velsignelse gir også 15% mindre skade tatt',
        { blessArmor: 0.15 },
      ),
      talent('splintis', 'Splintis', 'Isbolt splintres i to når den treffer', {
        boltSplit: 1,
      }),
    ],
    [
      talent(
        'rask-helbreder',
        'Rask helbreder',
        'Frostring lades 30% raskere',
        { 'cd:secondary': 0.3 },
        'livsband',
      ),
      talent(
        'kraftkilde',
        'Kraftkilde',
        'Velsignelse lades 30% raskere',
        { 'cd:q': 0.3 },
        'vintervakt',
      ),
      talent(
        'snostorm',
        'Snøstorm',
        'Isbolt lades 20% raskere',
        { 'cd:primary': 0.2 },
        'splintis',
      ),
    ],
    [
      talent(
        'lang-and',
        'Lang ånd',
        'Lysånd blir 5 s lenger',
        { thrallTime: 5 },
        'rask-helbreder',
      ),
      talent(
        'lysvokter',
        'Lysvokter',
        'Lysånd velsigner venner i nærheten',
        { thrallBless: 1 },
        'kraftkilde',
      ),
      talent(
        'lysjeger',
        'Lysjeger',
        'Lysånd skyter dobbelt så ofte',
        { thrallShots: 1 },
        'snostorm',
      ),
    ],
    steady,
    [
      talent('lysfavn', 'Lysåndens favn', 'Lysånd helbreder 50% mer', {
        thrallHeal: 0.5,
      }),
      talent('nordlys', 'Nordlys', 'Velsignelse når 150 lenger', {
        blessRadius: 150,
      }),
      talent('iskaldt', 'Iskaldt', 'Kritiske treff fryser fienden i 1 s', {
        critFreeze: 1,
      }),
    ],
    [
      talent(
        'gjenfodsel',
        'Gjenfødsel',
        'Gjenoppliv lades dobbelt så raskt',
        { 'cd:e': 0.5 },
        'lysfavn',
      ),
      talent(
        'seierssang',
        'Seierssang',
        'Velsignelse gir 10% mer skade og varer 3 s lenger',
        { blessPower: 0.1, blessTime: 3 },
        'nordlys',
      ),
      talent(
        'isstorm',
        'Isstorm',
        'Isbolt gjør 20% mer skade',
        { 'dmg:primary': 0.2 },
        'iskaldt',
      ),
    ],
    [
      talent(
        'full-gjenoppliving',
        'Full gjenoppliving',
        'Gjenoppliv gir fullt liv',
        { reviveFull: 1 },
        'gjenfodsel',
      ),
      talent(
        'julelys',
        'Julelys',
        'Lysånd lades 25% raskere',
        { 'cd:ult': 0.25 },
        'seierssang',
      ),
      talent(
        'kuldegrep',
        'Kuldegrep',
        'Frostring gjør 50% mer skade',
        { 'dmg:secondary': 0.5 },
        'isstorm',
      ),
    ],
    seasoned,
    [
      talent('engel', 'Engel', 'Du helbreder 20% mer', { heal: 0.2 }),
      talent(
        'krone',
        'Vinterkrone',
        'Velsignelse gir 10% mer skade og 10% mindre skade tatt',
        { blessPower: 0.1, blessArmor: 0.1 },
      ),
      talent(
        'isdronning',
        'Isdronning',
        '+6 teknikk og kritiske treff gjør 20% mer',
        { crit: 6, critDmg: 0.2 },
      ),
    ],
    [
      talent(
        'lysbronn',
        'Lysbrønn',
        'Lysånd helbreder 50% mer og blir 5 s lenger',
        { thrallHeal: 0.5, thrallTime: 5 },
        'engel',
      ),
      talent(
        'velsignet-haer',
        'Velsignet hær',
        'Velsignelse når 150 lenger og varer 4 s lenger',
        { blessRadius: 150, blessTime: 4 },
        'krone',
      ),
      talent(
        'evig-vinter',
        'Evig vinter',
        'Isbolt splintres i fire',
        { boltSplit: 1 },
        'isdronning',
      ),
    ],
  ],
};

export const SPECS: Record<Cls, { name: string; text: string }[]> = {
  damage: [
    { name: 'Burst', text: 'Bygg combo og knus med Sverdstorm' },
    { name: 'Jevn', text: 'Hugg og Virvelvind hele tiden' },
    { name: 'Kritisk', text: 'Kritiske treff og Bakhold' },
  ],
  tank: [
    { name: 'Vern', text: 'Tål alt og vern gruppen' },
    { name: 'Kamp', text: 'Mer skade fra skjoldet' },
  ],
  healer: [
    { name: 'Helbreding', text: 'Hold gruppen i live' },
    { name: 'Støtte', text: 'Velsignelser og Lysånd' },
    { name: 'Skade', text: 'Isbolter og frost' },
  ],
};

export const isSharedRow = (row: Talent[]) =>
  row === sturdy || row === steady || row === seasoned;

export const talentById = (cls: Cls, id: string) =>
  TALENT_TREES[cls].flat().find((t) => t.id === id);

/** The row the next pick goes in, or null when the tree is done or locked by level */
export const openRow = (cls: Cls, level: number, picks: string[]) => {
  const row = picks.length;
  if (row >= TALENT_TREES[cls].length) return null;
  return level >= TALENT_LEVELS[row] ? row : null;
};

export const canPick = (
  cls: Cls,
  level: number,
  picks: string[],
  talent: Talent,
) => {
  const row = openRow(cls, level, picks);
  if (row === null || !TALENT_TREES[cls][row].includes(talent)) return false;
  return !talent.from || talent.from.includes(picks[row - 1]);
};

export const RESET_COST_PER_LEVEL = 30;

const cache = new Map<string, Partial<Record<Mod, number>>>();

export const talentMods = (cls: Cls, picks: string[] = []) => {
  const key = `${cls}:${picks.join(',')}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const mods: Partial<Record<Mod, number>> = {};
  picks.forEach((id) => {
    const talent = talentById(cls, id);
    Object.entries(talent?.mods ?? {}).forEach(([mod, value]) => {
      mods[mod as Mod] = (mods[mod as Mod] ?? 0) + (value ?? 0);
    });
  });
  cache.set(key, mods);
  return mods;
};
