import {
  Activity,
  Anchor,
  Angry,
  ArrowDown,
  ArrowRight,
  Award,
  Axe,
  BatteryCharging,
  BatteryLow,
  Biohazard,
  Bomb,
  BrickWall,
  Castle,
  ChevronsRight,
  CircleDot,
  Clock,
  CloudHail,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Crosshair,
  Crown,
  Droplet,
  Droplets,
  Eye,
  EyeOff,
  FastForward,
  Feather,
  Flag,
  Flame,
  Footprints,
  Gauge,
  Gem,
  Ghost,
  Hammer,
  Hand,
  HandHeart,
  Heart,
  HeartCrack,
  HeartHandshake,
  HeartPulse,
  Hourglass,
  Infinity as InfinityIcon,
  Lamp,
  Lightbulb,
  Link,
  Lock,
  Magnet,
  Megaphone,
  Moon,
  Mountain,
  MountainSnow,
  Music,
  Orbit,
  Radar,
  Rainbow,
  Repeat,
  Repeat2,
  RotateCcw,
  RotateCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  ShieldPlus,
  Shrub,
  Skull,
  Smile,
  Snowflake,
  Sparkle,
  Sparkles,
  Split,
  Star,
  Sun,
  Sunset,
  Swords,
  Sword,
  Target,
  Thermometer,
  Timer,
  Tornado,
  Users,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import type { Cls, SkillKey } from './data';
import type { LucideIcon } from 'lucide-react';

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
  | 'dmg'
  | 'dr'
  | 'cdr'
  | 'maxCombo'
  | 'parryCombo'
  | 'parryWindow'
  | 'parryHeal'
  | 'parryExpose'
  | 'dodgeParry'
  | 'vanish'
  | 'dashCombo'
  | 'spinEvery'
  | 'spinCombo'
  | 'ultBuff'
  | 'ultFull'
  | 'ultEcho'
  | 'ultResetE'
  | 'huggCdr'
  | 'critResetE'
  | 'critHeal'
  | 'blockPower'
  | 'blockSpeed'
  | 'blockStrike'
  | 'blockReach'
  | 'perfectHeal'
  | 'perfectStun'
  | 'perfectResetE'
  | 'tauntHeal'
  | 'tauntPull'
  | 'tauntRange'
  | 'tauntStun'
  | 'tankSpin'
  | 'secondWind'
  | 'rage'
  | 'eStun'
  | 'eWeak'
  | 'eShock'
  | 'primarySlow'
  | 'stunnedDmg'
  | 'stunExpose'
  | 'stunTime'
  | 'dpTime'
  | 'dpPower'
  | 'dpHeal'
  | 'dpPull'
  | 'frostHeal'
  | 'frostRange'
  | 'frostLinger'
  | 'frostExpose'
  | 'frostStun'
  | 'frostIce'
  | 'pierce'
  | 'boltHeal'
  | 'boltSplit'
  | 'boltSpeed'
  | 'boltSlow'
  | 'boltWeak'
  | 'critShield'
  | 'exposePower'
  | 'exposeSpread'
  | 'weakPower'
  | 'weakHeal'
  | 'debuffTime'
  | 'blessTime'
  | 'blessUptime'
  | 'blessPower'
  | 'blessArmor'
  | 'blessRadius'
  | 'blessHeal'
  | 'thrallHeal'
  | 'thrallTime'
  | 'thrallBless'
  | 'thrallShots'
  | 'thrallWeak'
  | 'avalanche'
  | 'reviveFull'
  | `dmg:${SkillKey | 'spin' | 'dash'}`
  | `cd:${SkillKey}`;

export type Mods = Partial<Record<Mod, number>>;
export type SkillSlot = 's1' | 's2' | 's3';
export type Cond = 'ulting' | 'lowHp' | 'still' | 'fullCombo';
export type Trigger =
  | `cast:${SkillKey}`
  | 'crit'
  | 'parry'
  | 'perfectBlock'
  | 'dodge'
  | 'spin';
export type Proc = {
  on: Trigger;
  for: number;
  mods?: Mods;
  team?: boolean;
  /** Group shield as a share of each receiver's max HP */
  shield?: number;
};

export type Talent = {
  id: string;
  name: string;
  text: string;
  icon: LucideIcon;
  mods: Mods;
  /** Talents in the row above that lead here. Without it, any of them does */
  from?: string[];
  skill?: { slot: SkillSlot | 'ult'; cd: number };
  procs?: Proc[];
  while?: Partial<Record<Cond, Mods>>;
  /** Only does anything with one of these R skills */
  needs?: string[];
};

const LEVELS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];

const COMBO = ['sverdstorm', 'storhugg'];
const STORM = ['sverdstorm'];

type Extra = Pick<Talent, 'procs' | 'while' | 'needs'>;

const t = (
  id: string,
  name: string,
  text: string,
  icon: LucideIcon,
  mods: Mods = {},
  extra: Extra = {},
): Talent => ({ id, name, text, icon, mods, ...extra });

const on = (trigger: Trigger, time: number, mods: Mods): Proc[] => [
  { on: trigger, for: time, mods },
];

const team = (
  trigger: Trigger,
  time: number,
  mods: Mods,
  shield?: number,
): Proc[] => [{ on: trigger, for: time, mods, team: true, shield }];

const active = (
  slot: SkillSlot | 'ult',
  id: string,
  name: string,
  text: string,
  icon: LucideIcon,
  cd: number,
  extra: Extra = {},
): Talent => ({
  id,
  name,
  text,
  icon,
  mods: {},
  skill: { slot, cd },
  ...extra,
});

export const ULTS: Record<Cls, Talent[]> = {
  damage: [
    active(
      'ult',
      'sverdstorm',
      'Sverdstorm',
      'Bruk all combo på en stor serie med hugg. Krever minst 3 combo, og full combo gir garantert kritisk treff.',
      Tornado,
      3,
    ),
    active(
      'ult',
      'storhugg',
      'Storhugg',
      'Løft sverdet og slå ned med all combo i ett enormt hugg foran deg. Du står stille mens du lader. Krever minst 3 combo og blir alltid kritisk.',
      Axe,
      30,
    ),
    active(
      'ult',
      'kampform',
      'Kampform',
      '+25% skade, +20 teknikk, 15% mer kritisk skade og +25% angrepshastighet i 10 s, og alle ferdigheter lades 30% raskere. Du samler ikke combo.',
      Flame,
      60,
    ),
  ],
  tank: [
    active(
      'ult',
      'vern',
      'Guddommelig vern',
      'Gruppen rundt deg tar 75% mindre skade og kan ikke falle under 1 liv mens det varer.',
      ShieldPlus,
      45,
    ),
  ],
  healer: [
    active(
      'ult',
      'lysand',
      'Lysånd',
      'Kall på en lysånd som helbreder venner og skyter på fiender.',
      Sparkle,
      40,
    ),
    active(
      'ult',
      'snoskred',
      'Snøskred',
      'Et snøskred raser fremover og gjør stor skade på alt det treffer. Lammer fiender i 1 s.',
      MountainSnow,
      40,
    ),
  ],
};

export const isSkillRow = (row: Talent[]) => !!row[0].skill;

/** Classes with more than one R skill pick it in an extra row at level 10 */
const withChoice = (cls: Cls, rows: Talent[][]) =>
  ULTS[cls].length > 1
    ? [...rows.slice(0, 2), ULTS[cls], ...rows.slice(2)]
    : rows;

export const TALENT_LEVELS: Record<Cls, number[]> = {
  damage: [5, 10, ...LEVELS.slice(1)],
  tank: LEVELS,
  healer: [5, 10, ...LEVELS.slice(1)],
};

/** Each talent leads on in its own lane and into one neighbour, alternating sides */
const tree = (rows: Talent[][]) =>
  rows.map((row, r) => {
    const prev = rows[r - 1];
    if (!prev || isSkillRow(row) || isSkillRow(prev)) return row;
    return row.map((talent, i) => {
      const side = prev[i + (r % 2 ? -1 : 1)];
      return {
        ...talent,
        from: talent.from ?? [prev[i].id, ...(side ? [side.id] : [])],
      };
    });
  });

export const TALENT_TREES: Record<Cls, Talent[][]> = {
  damage: tree(
    withChoice('damage', [
      [
        t(
          'knusende',
          'Knusende slag',
          'Sverdstorm gjør 20% mer skade, og du tar 30% mindre skade mens den varer',
          Tornado,
          { 'dmg:ult': 0.2 },
          { while: { ulting: { dr: 0.3 } }, needs: STORM },
        ),
        t(
          'sto-hand',
          'Stø hånd',
          'Hugg gjør 12% mer skade og gir 10% fart i 2 s',
          Sword,
          { 'dmg:primary': 0.12 },
          { procs: on('cast:primary', 2, { speed: 0.1 }) },
        ),
        t(
          'skarp-egg',
          'Skarp egg',
          '+4 teknikk, og +15 teknikk i 2 s etter unnvik',
          Crosshair,
          { crit: 4 },
          { procs: on('dodge', 2, { crit: 15 }) },
        ),
        t(
          'fektemester',
          'Fektemester',
          'Motangrep varer 0,1 s lenger, og en vellykket parering helbreder 5% liv',
          Swords,
          { parryWindow: 0.1, parryHeal: 0.05 },
        ),
      ],
      [
        t(
          'oppladning',
          'Oppladning',
          'Opptil 12 combo',
          BatteryCharging,
          { maxCombo: 2 },
          { needs: COMBO },
        ),
        t('virvelstorm', 'Virvelstorm', 'Virvelvind gjør 30% mer skade', Wind, {
          'dmg:spin': 0.3,
        }),
        t(
          'skygge',
          'Skyggestøt',
          'Bakhold gjør 40% mer skade og lades 20% raskere',
          Ghost,
          { 'dmg:e': 0.4, 'cd:e': 0.2 },
        ),
        t(
          'gjengjeld',
          'Gjengjeld',
          'Etter en parering gjør du 25% mer skade i 4 s',
          Flame,
          {},
          { procs: on('parry', 4, { dmg: 0.25 }) },
        ),
      ],
      [
        t(
          'raseriladning',
          'Raseriladning',
          'Motangrep gir 3 ekstra combo',
          Zap,
          { parryCombo: 3 },
          { needs: COMBO },
        ),
        t(
          'blodtorst',
          'Blodtørst',
          '3% av skaden du gjør helbreder deg',
          Droplet,
          { lifesteal: 0.03 },
        ),
        t(
          'kritisk-masse',
          'Kritisk masse',
          'Kritiske treff gjør 25% mer skade',
          Target,
          { critDmg: 0.25 },
        ),
        t('motslag', 'Motslag', 'Motslaget gjør 60% mer skade', Repeat, {
          'dmg:secondary': 0.6,
        }),
      ],
      [
        active(
          's1',
          'kastekniv',
          'Kastekniv',
          'Kast en kniv som får fienden til å blø.',
          ArrowRight,
          6,
        ),
        active(
          's1',
          'kamprop',
          'Kamprop',
          '+20% skade og +20% angrepshastighet i 6 s.',
          Megaphone,
          20,
        ),
        active(
          's1',
          'sprang',
          'Sprang',
          'Hopp dit du sikter og snurr når du lander. +1 combo.',
          Footprints,
          12,
        ),
      ],
      [
        t(
          'etterskjelv',
          'Etterskjelv',
          'Etter Sverdstorm gjør du 20% mer skade i 4 s',
          Activity,
          { ultBuff: 0.2 },
          { needs: STORM },
        ),
        t(
          'jaget-vind',
          'Jaget vind',
          'Stormløp gjør 50% mer skade og gir 15% angrepshastighet i 4 s',
          ChevronsRight,
          { 'dmg:q': 0.5 },
          { procs: on('cast:q', 4, { haste: 15 }) },
        ),
        t(
          'blodig-egg',
          'Blodig egg',
          'Kritiske treff blør for 30% ekstra over 3 s',
          Droplets,
          { bleed: 0.3 },
        ),
        t(
          'seig-duellant',
          'Seig',
          '+10% liv, og under 35% liv tar du 20% mindre skade',
          HeartCrack,
          { hp: 0.1 },
          { while: { lowHp: { dr: 0.2 } } },
        ),
      ],
      [
        active(
          's2',
          'roykbombe',
          'Røykbombe',
          'Kast en røykbombe der du står. Du og venner inne i røyken kan ikke treffes i 2,2 s, og neste slag ditt blir kritisk.',
          Bomb,
          20,
        ),
        active(
          's2',
          'adrenalin',
          'Adrenalin',
          'Bruk 15% av livet ditt og få 5 combo.',
          HeartPulse,
          15,
          { needs: COMBO },
        ),
        active(
          's2',
          'forsvarsstilling',
          'Forsvarsstilling',
          '30% mindre skade tatt og 5% livstjeling i 8 s, men du går 20% saktere.',
          ShieldHalf,
          25,
        ),
      ],
      [
        t(
          'ekko',
          'Ekko',
          'Det siste hugget i Sverdstorm kommer en gang til',
          Repeat2,
          { ultEcho: 1 },
          { needs: STORM },
        ),
        t('stormfart', 'Stormfart', 'Stormløp lades 30% raskere', FastForward, {
          'cd:q': 0.3,
        }),
        t('jeger', 'Jeger', 'Kritiske treff lader Bakhold 1 s raskere', Eye, {
          critResetE: 1,
        }),
        t(
          'torst',
          'Tørst',
          '4% av skaden du gjør helbreder deg, dobbelt så mye under 35% liv',
          Moon,
          { lifesteal: 0.04 },
          { while: { lowHp: { lifesteal: 0.04 } } },
        ),
      ],
      [
        t(
          'fullt-trykk',
          'Fullt trykk',
          'Sverdstorm og Storhugg gjør 40% mer skade med full combo',
          Gauge,
          { ultFull: 0.4 },
          { needs: COMBO },
        ),
        t(
          'evig-virvel',
          'Evig virvel',
          'Hvert andre Hugg er Virvelvind',
          RotateCw,
          { spinEvery: 1 },
        ),
        t(
          'dodsstot',
          'Dødsstøt',
          '+4 teknikk og kritiske treff gjør 20% mer skade',
          Skull,
          { crit: 4, critDmg: 0.2 },
        ),
        t(
          'sidesteg',
          'Sidesteg',
          'Unnvik lades 30% raskere og gjør Motangrep klart',
          Footprints,
          { dodgeCd: 0.3, dodgeParry: 1 },
        ),
      ],
      [
        t(
          'stormhjerte',
          'Stormhjerte',
          'Sverdstorm gjør 25% mer skade, og du går 30% raskere i 4 s etterpå',
          HeartPulse,
          { 'dmg:ult': 0.25 },
          { procs: on('cast:ult', 5, { speed: 0.3 }), needs: STORM },
        ),
        t(
          'tornado',
          'Tornado',
          'Hugg gjør 10% og Virvelvind 25% mer skade',
          Tornado,
          { 'dmg:primary': 0.1, 'dmg:spin': 0.25 },
        ),
        t(
          'skyggesteg',
          'Skyggesteg',
          'Utfall gjør 60% mer skade og gir 1 combo',
          Ghost,
          { 'dmg:dash': 0.6, dashCombo: 1 },
        ),
        t(
          'utfordring',
          'Utfordring',
          'Fiender du treffer med motslaget blir utsatt',
          ShieldAlert,
          { parryExpose: 1 },
        ),
      ],
      [
        active(
          's3',
          'kutteserie',
          'Kutteserie',
          'Seks raske hugg foran deg over 1,5 s. Du tar 25% mindre skade imens.',
          Swords,
          20,
        ),
        active(
          's3',
          'nadestot',
          'Nådestøt',
          'Et kraftig stikk som gjør dobbel skade mot fiender under 30% liv.',
          Skull,
          30,
        ),
        active(
          's3',
          'skyggedans',
          'Skyggedans',
          'Hopp bak opptil tre fiender etter hverandre og stikk dem.',
          Ghost,
          30,
        ),
      ],
      [
        t(
          'dommedag',
          'Dommedag',
          'Sverdstorm lader Bakhold på nytt',
          Sunset,
          { ultResetE: 1 },
          { needs: STORM },
        ),
        t(
          'flyt',
          'Flyt',
          'Hugg som treffer lader Motangrep og Stormløp 0,3 s',
          Waves,
          { huggCdr: 0.3 },
        ),
        t('snikmorder', 'Snikmorder', 'Bakhold lades 30% raskere', Hourglass, {
          'cd:e': 0.3,
        }),
        t('stalnerver', 'Stålnerver', 'Motangrep varer 0,15 s lenger', Anchor, {
          parryWindow: 0.15,
        }),
      ],
      [
        t(
          'sverdkonge',
          'Sverdkonge',
          'Opptil 3 combo til, og full combo gjør 20% mer',
          Crown,
          { maxCombo: 3, ultFull: 0.2 },
          { needs: COMBO },
        ),
        t(
          'evig-flyt',
          'Evig flyt',
          '+10% angrepshastighet og Hugg gjør 10% mer',
          InfinityIcon,
          { haste: 10, 'dmg:primary': 0.1 },
        ),
        t(
          'kald-presisjon',
          'Kald presisjon',
          'Kritiske treff gjør 35% mer skade',
          Snowflake,
          { critDmg: 0.35 },
        ),
        t(
          'blodregn',
          'Blodregn',
          'Kritiske treff helbreder 2% liv',
          CloudRain,
          {
            critHeal: 0.02,
          },
        ),
      ],
      [
        t(
          'stormoye',
          'Stormøye',
          'Du gjør 15% mer skade når combo er full',
          Eye,
          {},
          { while: { fullCombo: { dmg: 0.15 } }, needs: COMBO },
        ),
        t(
          'kampand',
          'Kampånd',
          'Virvelvind som treffer gir 12% mer skade i 4 s',
          Flame,
          {},
          { procs: on('spin', 4, { dmg: 0.12 }) },
        ),
        t(
          'forsvinning',
          'Forsvinning',
          'Etter Bakhold kan ingen treffe deg i 0,3 s',
          EyeOff,
          { vanish: 1 },
        ),
        t(
          'seiglivet',
          'Seiglivet',
          'Under 30% liv får du 25% liv tilbake, en gang i minuttet',
          HeartHandshake,
          { secondWind: 0.25 },
        ),
      ],
      [
        t(
          'ragnarok',
          'Ragnarok',
          'Sverdstorm-ekkoet kommer to ganger til',
          Sparkles,
          { ultEcho: 2 },
          { needs: STORM },
        ),
        t(
          'uendelig',
          'Uendelig virvel',
          'Virvelvind gir 2 ekstra combo',
          Orbit,
          { spinCombo: 2 },
          { needs: COMBO },
        ),
        t(
          'henrettelse',
          'Blodbad',
          'Blødning fra kritiske treff gjør dobbel skade',
          Skull,
          { bleed: 0.3 },
        ),
        t(
          'mester',
          'Mester',
          'Motslaget gjør dobbel skade og gir 2 ekstra combo',
          Award,
          { 'dmg:secondary': 1, parryCombo: 2 },
        ),
      ],
    ]),
  ),
  tank: tree(
    withChoice('tank', [
      [
        t(
          'fjellvegg',
          'Fjellvegg',
          '+15% forsvar, og Hån gir gruppen 10% mindre skade tatt i 4 s',
          Mountain,
          { def: 0.15 },
          { procs: team('cast:q', 4, { dr: 0.1 }) },
        ),
        t(
          'torner',
          'Torner',
          'Blokkerte angrep slår tilbake for 50% angrep',
          Shrub,
          { blockStrike: 0.5 },
        ),
        t(
          'kampskjold',
          'Kampskjold',
          'Skjoldslag gjør 20% mer skade og gir 5% angrepshastighet i 3 s',
          Shield,
          { 'dmg:primary': 0.2 },
          { procs: on('cast:primary', 3, { haste: 5 }) },
        ),
        t('lammende', 'Lammende slag', 'Skjoldstøt lammer 0,5 s lenger', Zap, {
          eStun: 0.5,
        }),
      ],
      [
        t(
          'langt-vern',
          'Langt vern',
          'Guddommelig vern varer 3 s lenger',
          Clock,
          {
            dpTime: 3,
          },
        ),
        t('bastion', 'Bastion', 'Blokk stopper 25% mer', Castle, {
          blockPower: 0.25,
        }),
        t(
          'skjoldstorm',
          'Skjoldstorm',
          'Skjoldstøt gjør 30% mer skade og lades 30% raskere',
          Wind,
          { 'dmg:e': 0.3, 'cd:e': 0.3 },
        ),
        t(
          'isgrep',
          'Isgrep',
          'Skjoldslag gjør fiender 40% tregere i 2 s',
          Snowflake,
          { primarySlow: 0.4 },
        ),
      ],
      [
        t(
          'brolende-han',
          'Brølende hån',
          'Hån helbreder deg for 10% liv',
          Megaphone,
          { tauntHeal: 0.1 },
        ),
        t(
          'isskjold',
          'Isskjold',
          'Perfekt blokk helbreder 5% liv',
          ShieldCheck,
          {
            perfectHeal: 0.05,
          },
        ),
        t('hevn', 'Hevn', 'Hån gjør dobbel skade', Flame, { 'dmg:q': 1 }),
        t('lenke', 'Lenke', 'Hån drar fiender nærmere deg', Link, {
          tauntPull: 120,
        }),
      ],
      [
        active(
          's1',
          'skjoldkast',
          'Skjoldkast',
          'Kast skjoldet. Det spretter mellom tre fiender og håner dem.',
          Shield,
          10,
        ),
        active(
          's1',
          'kampfane',
          'Kampfane',
          'Sett ned en fane. Venner nær den tar 15% mindre skade i 8 s.',
          Flag,
          25,
        ),
        active(
          's1',
          'steinhud',
          'Steinhud',
          '40% mindre skade tatt i 5 s, og blokkerte slag gir energi tilbake.',
          Mountain,
          20,
        ),
      ],
      [
        t(
          'samhold',
          'Samhold',
          'Hån gir gruppen 10% mer skade i 6 s',
          Users,
          {},
          { procs: team('cast:q', 6, { dmg: 0.1 }) },
        ),
        t(
          'andre-vind',
          'Andre vind',
          'Under 30% liv får du 25% liv tilbake, en gang i minuttet',
          HeartPulse,
          { secondWind: 0.25 },
        ),
        t(
          'stormfang',
          'Stormfang',
          '+8% angrep og Skjoldstøt gjør 30% mer skade',
          Swords,
          { atk: 0.08, 'dmg:e': 0.3 },
        ),
        t(
          'svekkelse',
          'Svekkelse',
          'Fiender truffet av Skjoldstøt gjør 20% mindre skade i 6 s',
          ArrowDown,
          { eWeak: 0.2 },
        ),
      ],
      [
        active(
          's2',
          'lansestot',
          'Lansestøt',
          'Et langt stikk fremover som gjør fiender utsatt.',
          ArrowRight,
          12,
        ),
        active(
          's2',
          'krok',
          'Krok',
          'Dra fiendene foran deg inntil deg og lam dem i 1 s.',
          Magnet,
          15,
        ),
        active(
          's2',
          'fellesskjold',
          'Fellesskjold',
          'Venner rundt deg får et skjold på 15% av livet ditt i 6 s.',
          ShieldPlus,
          30,
        ),
      ],
      [
        t(
          'helbredende-vern',
          'Helbredende vern',
          'Guddommelig vern helbreder gruppen for 20% liv',
          HeartHandshake,
          { dpHeal: 0.2 },
        ),
        t(
          'motangrep',
          'Motangrep',
          'Perfekt blokk gir 30% mer skade i 4 s',
          Repeat,
          {},
          { procs: on('perfectBlock', 4, { dmg: 0.3 }) },
        ),
        t(
          'kampglede',
          'Kampglede',
          '+4 teknikk og +8% angrep, og kritiske treff gir 10% fart i 2 s',
          Smile,
          { crit: 4, atk: 0.08 },
          { procs: on('crit', 2, { speed: 0.1 }) },
        ),
        t(
          'utmattelse',
          'Utmattelse',
          'Lammede fiender tar 15% mer skade',
          BatteryLow,
          { stunnedDmg: 0.15 },
        ),
      ],
      [
        t(
          'skjoldbror',
          'Skjoldbror',
          'Blokk beskytter venner som står 50% lenger unna',
          ShieldHalf,
          { blockReach: 0.5 },
        ),
        t(
          'skjoldmur',
          'Skjoldmur',
          'Du går 60% raskere mens du blokkerer',
          BrickWall,
          { blockSpeed: 0.6 },
        ),
        t('tung-arm', 'Tung arm', 'Skjoldslag gjør 30% mer skade', Hammer, {
          'dmg:primary': 0.3,
        }),
        t('langt-grep', 'Langt grep', 'Hån når 150 lenger', Radar, {
          tauntRange: 150,
        }),
      ],
      [
        t(
          'ukuelig',
          'Ukuelig',
          'Guddommelig vern lades 15 s raskere og stopper 10% mer',
          ShieldPlus,
          { 'cd:ult': 0.33, dpPower: 0.1 },
        ),
        t(
          'bersersk',
          'Berserkskjold',
          '+2% skade for hver 10% liv du mangler',
          Angry,
          { rage: 1 },
        ),
        t('knusestot', 'Knusestøt', 'Skjoldstøt gjør 50% mer skade', Hammer, {
          'dmg:e': 0.5,
        }),
        t(
          'kjettinghan',
          'Kjettinghån',
          'Hån lammer fiender nær deg i 1 s',
          Lock,
          { tauntStun: 1 },
        ),
      ],
      [
        active(
          's3',
          'bakkeslag',
          'Bakkeslag',
          'Tre bølger ut fra deg som lammer fiender i 1 s.',
          Activity,
          30,
        ),
        active(
          's3',
          'raseri',
          'Raseri',
          '+30% skade og +20% angrepshastighet i 10 s, men du kan ikke blokkere.',
          Angry,
          45,
        ),
        active(
          's3',
          'samlingsrop',
          'Samlingsrop',
          'Gruppen gjør 20% mer skade, tar 20% mindre skade og får 10% angrepshastighet i 15 s, og fiender rundt deg går etter deg.',
          Megaphone,
          20,
        ),
      ],
      [
        t(
          'vernende-and',
          'Vernende ånd',
          'Guddommelig vern gir gruppen et skjold på 15% liv',
          Shield,
          {},
          { procs: team('cast:ult', 6, {}, 0.15) },
        ),
        t(
          'blodskjold',
          'Blodskjold',
          '4% av skaden du gjør helbreder deg',
          Droplet,
          { lifesteal: 0.04 },
        ),
        t('krigsherre', 'Krigsherre', '+12% angrep og +4 teknikk', Crown, {
          atk: 0.12,
          crit: 4,
        }),
        t('merket', 'Merket', 'Fiender du lammer blir utsatt', Target, {
          stunExpose: 1,
        }),
      ],
      [
        t(
          'jernhud',
          'Jernhud',
          '+20% forsvar og +10% liv, og Hån gir deg 20% mindre skade tatt i 4 s',
          Gem,
          { def: 0.2, hp: 0.1 },
          { procs: on('cast:q', 4, { dr: 0.2 }) },
        ),
        t(
          'hevnslag',
          'Hevnslag',
          'Perfekt blokk gjør Skjoldstøt klart',
          RotateCcw,
          { perfectResetE: 1 },
        ),
        t(
          'hammerfall',
          'Hammerfall',
          'Hvert tredje Skjoldslag knuser alt rundt deg og lammer',
          Hammer,
          { tankSpin: 1 },
        ),
        t(
          'tyngdekraft',
          'Tyngdekraft',
          'Guddommelig vern drar fiender inn og gjør dem tregere',
          Magnet,
          { dpPull: 1 },
        ),
      ],
      [
        t(
          'fane',
          'Fane',
          'Guddommelig vern gir gruppen 15% mer skade',
          Flag,
          {},
          { procs: team('cast:ult', 5, { dmg: 0.15 }) },
        ),
        t(
          'tornekappe',
          'Tornekappe',
          'Torner slår dobbelt så hardt, og +10% forsvar',
          Shrub,
          { blockStrike: 0.5, def: 0.1 },
        ),
        t(
          'sjokkbolge',
          'Sjokkbølge',
          'Skjoldstøt slår også ned alt rundt deg',
          Activity,
          { eShock: 1 },
        ),
        t(
          'isfengsel',
          'Isfengsel',
          'Perfekt blokk lammer den som slo i 1 s',
          Snowflake,
          { perfectStun: 1 },
        ),
      ],
      [
        t(
          'siste-skanse',
          'Siste skanse',
          'Guddommelig vern varer 3 s lenger, og gruppen får tilbake 2% liv i sekundet imens',
          Castle,
          { dpTime: 3 },
          { procs: team('cast:ult', 8, { regen: 0.02 }) },
        ),
        t(
          'uboyelig',
          'Ubøyelig',
          'Under 35% liv tar du 40% mindre skade',
          ShieldCheck,
          {},
          { while: { lowHp: { dr: 0.4 } } },
        ),
        t(
          'uten-vern',
          'Uten vern',
          '+15% angrep, men du tar 10% mer skade',
          Mountain,
          { atk: 0.15, dr: -0.1 },
        ),
        t('jerngrep', 'Jerngrep', 'Alle lammelser varer 50% lenger', Crown, {
          stunTime: 0.5,
        }),
      ],
    ]),
  ),
  healer: tree(
    withChoice('healer', [
      [
        t(
          'varme-hender',
          'Varme hender',
          'Du helbreder 10% mer, og 20% mer når du står stille',
          Hand,
          { heal: 0.1 },
          { while: { still: { heal: 0.2 } } },
        ),
        t('velsignet', 'Velsignet', 'Velsignelse varer 4 s lenger', Star, {
          blessTime: 4,
        }),
        t(
          'kald-bolt',
          'Kald bolt',
          'Isbolt gjør fiender 30% tregere i 2 s',
          Snowflake,
          { boltSlow: 0.3 },
        ),
        t(
          'isspiss',
          'Isspiss',
          'Isbolt gjør 15% mer skade og flyr 25% raskere',
          Sparkle,
          { 'dmg:primary': 0.15, boltSpeed: 0.25 },
        ),
      ],
      [
        t(
          'frostlindring',
          'Frostlindring',
          'Frostring helbreder 40% mer',
          Droplet,
          { frostHeal: 0.4 },
        ),
        t(
          'sterk-velsignelse',
          'Sterk velsignelse',
          'Velsignelse gir 10% ekstra skade',
          Sun,
          { blessPower: 0.1 },
        ),
        t('frostmerke', 'Frostmerke', 'Frostring gjør fiender utsatt', Target, {
          frostExpose: 1,
        }),
        t(
          'gjennombrudd',
          'Gjennombrudd',
          'Isbolt går gjennom fiender',
          ArrowRight,
          { pierce: 1 },
        ),
      ],
      [
        t('vid-ring', 'Vid ring', 'Frostring når 40 lenger', CircleDot, {
          frostRange: 40,
        }),
        t(
          'velsignede-hender',
          'Velsignede hender',
          'Velsignelse helbreder alle den treffer',
          HandHeart,
          { blessHeal: 1 },
        ),
        t(
          'svakhet',
          'Svakhet',
          'Fiender truffet av Isbolt gjør 15% mindre skade i 4 s',
          ArrowDown,
          { boltWeak: 0.15 },
        ),
        t('frostbitt', 'Frostbitt', 'Frostring gjør 60% mer skade', Flame, {
          'dmg:secondary': 0.6,
        }),
      ],
      [
        active(
          's1',
          'helende-bolge',
          'Helende bølge',
          'Helbred den svakeste vennen i nærheten kraftig.',
          HeartPulse,
          8,
        ),
        active(
          's1',
          'forbannelse',
          'Forbannelse',
          'Fiender foran deg blir svekket og utsatt i 6 s.',
          Skull,
          12,
        ),
        active(
          's1',
          'istapp',
          'Istapp',
          'En stor isbolt som går gjennom alle fiender.',
          Sparkle,
          6,
        ),
      ],
      [
        t(
          'livsband',
          'Livsbånd',
          'Isbolt helbreder den svakeste vennen for 30% av skaden',
          Link,
          { boltHeal: 0.3 },
        ),
        t(
          'vintervakt',
          'Vintervakt',
          'Velsignelse gir også 15% mindre skade tatt',
          Shield,
          { blessArmor: 0.15 },
        ),
        t('fastfrosset', 'Fastfrosset', 'Frostring lammer 1 s lenger', Lock, {
          frostStun: 1,
        }),
        t(
          'splintis',
          'Splintis',
          'Isbolt splintres i to når den treffer',
          Split,
          {
            boltSplit: 1,
          },
        ),
      ],
      [
        active(
          's2',
          'isskjold-gruppe',
          'Isskjold',
          'Venner rundt deg får et skjold på 20% liv i 6 s.',
          ShieldCheck,
          18,
        ),
        active(
          's2',
          'snofall',
          'Snøfall',
          'Snø faller der du sikter i 4 s, gjør skade og gjør fiender tregere.',
          CloudSnow,
          16,
        ),
        active(
          's2',
          'forfrysning',
          'Forfrysning',
          'Fienden du sikter på tar 25% mer skade fra alle i 8 s, i tillegg til Svekket. Knuser også rustningen: +3% skade per Forfrysning i 20 s, opptil 5 ganger.',
          Thermometer,
          20,
        ),
      ],
      [
        t(
          'rask-helbreder',
          'Rask helbreder',
          'Frostring lades 30% raskere',
          Timer,
          { 'cd:secondary': 0.3 },
        ),
        t(
          'kraftkilde',
          'Kraftkilde',
          'Velsignelse lades 30% raskere og gir deg 20% fart i 4 s',
          Zap,
          { 'cd:q': 0.3 },
          { procs: on('cast:q', 4, { speed: 0.2 }) },
        ),
        t(
          'dypfrost',
          'Dypfrost',
          'Utsatte fiender tar 10% mer skade',
          Thermometer,
          { exposePower: 0.1 },
        ),
        t('snostorm', 'Snøstorm', 'Isbolt lades 20% raskere', CloudSnow, {
          'cd:primary': 0.2,
        }),
      ],
      [
        t(
          'gjenfodsel',
          'Gjenfødsel',
          'Gjenoppliv lades dobbelt så raskt',
          RotateCcw,
          { 'cd:e': 0.5 },
        ),
        t(
          'lysvokter',
          'Lysvokter',
          'Lysånd velsigner venner i nærheten',
          Lightbulb,
          { thrallBless: 1 },
          { needs: ['lysand'] },
        ),
        t(
          'isflak',
          'Isflak',
          'Frostring legger igjen is som gjør fiender 50% tregere i 4 s',
          MountainSnow,
          { frostIce: 1 },
        ),
        t(
          'lysjeger',
          'Lysjeger',
          'Lysånd skyter dobbelt så ofte, og Snøskred gjør 40% mer skade',
          Crosshair,
          { thrallShots: 1, avalanche: 0.4 },
        ),
      ],
      [
        t(
          'lysfavn',
          'Lysåndens favn',
          'Lysånd helbreder 50% mer',
          Heart,
          { thrallHeal: 0.5 },
          { needs: ['lysand'] },
        ),
        t('nordlys', 'Nordlys', 'Velsignelse når 150 lenger', Rainbow, {
          blessRadius: 150,
        }),
        t(
          'kald-hand',
          'Kald hånd',
          'Svekkede fiender gjør 25% mindre skade',
          Hand,
          { weakPower: 0.25 },
        ),
        t(
          'iskaldt',
          'Iskaldt',
          '+6 teknikk og kritiske treff gjør 15% mer skade',
          Gem,
          { crit: 6, critDmg: 0.15 },
        ),
      ],
      [
        active(
          's3',
          'lysregn',
          'Lysregn',
          'Alle rundt deg blir helbredet over 5 s og renset.',
          CloudRain,
          40,
        ),
        active(
          's3',
          'isfall',
          'Isfall',
          'En isblokk faller der du sikter etter 1 s og lammer fiender.',
          CloudHail,
          30,
        ),
        active(
          's3',
          'dypfrys',
          'Dypfrys',
          'Fiender rundt deg fryser fast i 2 s, og gruppen får 20% angrepshastighet i 6 s.',
          Snowflake,
          45,
        ),
      ],
      [
        t(
          'full-gjenoppliving',
          'Full gjenoppliving',
          'Gjenoppliv gir fullt liv',
          HeartPulse,
          { reviveFull: 1 },
        ),
        t(
          'seierssang',
          'Seierssang',
          'Velsignelse gir 10% mer skade og varer mye lenger',
          Music,
          { blessPower: 0.1, blessUptime: 0.85 },
        ),
        t(
          'smitte',
          'Smitte',
          'Når en utsatt fiende dør, blir fiendene rundt den utsatt',
          Biohazard,
          { exposeSpread: 1 },
        ),
        t(
          'isstorm',
          'Isstorm',
          'Isbolt gjør 20% mer skade, og 30% mer i 4 s etter Frostring',
          CloudLightning,
          { 'dmg:primary': 0.2 },
          { procs: on('cast:secondary', 4, { 'dmg:primary': 0.3 }) },
        ),
      ],
      [
        t(
          'engel',
          'Engel',
          'Du helbreder 20% mer, og kritiske helbredelser gir et skjold på halve helbredelsen',
          Feather,
          { heal: 0.2, critShield: 0.5 },
        ),
        t(
          'krone',
          'Vinterkrone',
          'Velsignelse gir 10% mer skade og 10% mindre skade tatt',
          Crown,
          { blessPower: 0.1, blessArmor: 0.1 },
        ),
        t(
          'livsrov',
          'Livsrov',
          'Treff på svekkede fiender helbreder den svakeste vennen',
          HeartCrack,
          { weakHeal: 0.1 },
        ),
        t(
          'isdronning',
          'Isdronning',
          '+6 teknikk og kritiske treff gjør 20% mer',
          Crown,
          { crit: 6, critDmg: 0.2 },
        ),
      ],
      [
        t(
          'lysbronn',
          'Lysbrønn',
          'Lysånd helbreder 50% mer og blir 5 s lenger',
          Sparkles,
          { thrallHeal: 0.5, thrallTime: 5 },
          { needs: ['lysand'] },
        ),
        t('julelys', 'Julelys', 'Lysånd og Snøskred lades 25% raskere', Lamp, {
          'cd:ult': 0.25,
        }),
        t(
          'isand',
          'Isånd',
          'Lysånd og Snøskred svekker fiendene de treffer',
          Ghost,
          { thrallWeak: 0.15 },
        ),
        t('kuldegrep', 'Kuldegrep', 'Frostring gjør 50% mer skade', Snowflake, {
          'dmg:secondary': 0.5,
        }),
      ],
      [
        t(
          'varig-ring',
          'Varig ring',
          'Frostring legger igjen en sirkel som helbreder i 4 s',
          CircleDot,
          { frostLinger: 1 },
        ),
        t(
          'velsignet-haer',
          'Velsignet hær',
          'Velsignelse når 150 lenger og varer 4 s lenger',
          Users,
          { blessRadius: 150, blessTime: 4 },
        ),
        t(
          'evig-frost',
          'Evig frost',
          'Alt du legger på fiender varer dobbelt så lenge',
          Hourglass,
          { debuffTime: 1 },
        ),
        t('evig-vinter', 'Evig vinter', 'Isbolt splintres i fire', Snowflake, {
          boltSplit: 1,
        }),
      ],
    ]),
  ),
};

export const SPECS: Record<Cls, { name: string; text: string }[]> = {
  damage: [
    {
      name: 'Storm',
      text: 'Bygg combo og bruk den på Sverdstorm eller Storhugg',
    },
    { name: 'Flyt', text: 'Hugg og Virvelvind uten pause' },
    { name: 'Skygge', text: 'Kritiske treff, Bakhold og unnvik' },
    { name: 'Duellant', text: 'Parer, slå tilbake og hold deg i live' },
  ],
  tank: [
    { name: 'Vokter', text: 'Vern hele gruppen' },
    { name: 'Motstøt', text: 'Blokker, slå tilbake og klar deg selv' },
    { name: 'Knuser', text: 'Mer skade fra skjoldet' },
    { name: 'Kontroll', text: 'Lam, dra og gjør fiender trege' },
  ],
  healer: [
    { name: 'Helbreding', text: 'Hold gruppen i live' },
    { name: 'Støtte', text: 'Velsignelser og Lysånd' },
    { name: 'Forbannelse', text: 'Svekk og frys fiendene' },
    { name: 'Magiker', text: 'Isbolter og frost' },
  ],
};

export const talentById = (cls: Cls, id: string) =>
  TALENT_TREES[cls].flat().find((talent) => talent.id === id);

export const ultFor = (cls: Cls, id?: string) =>
  ULTS[cls].find((ult) => ult.id === id) ?? ULTS[cls][0];

export const usesCombo = (cls: Cls, picks: string[] = []) =>
  COMBO.includes(pickedUlt(cls, picks).id);

/** The row the next pick goes in, or null when the tree is done or locked by level */
export const openRow = (cls: Cls, level: number, picks: string[]) => {
  const row = picks.length;
  if (row >= TALENT_TREES[cls].length) return null;
  return level >= TALENT_LEVELS[cls][row] ? row : null;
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

/** Saved picks still form a legal path through the current tree */
export const validPicks = (cls: Cls, level: number, picks: string[]) =>
  picks.every((id, row) => {
    const talent = talentById(cls, id);
    return !!talent && canPick(cls, level, picks.slice(0, row), talent);
  });

export const RESET_COST_PER_LEVEL = 30;

const picked = (cls: Cls, picks: string[]) =>
  picks.flatMap((id) => talentById(cls, id) ?? []);

const memo = <T>(fn: (talents: Talent[]) => T) => {
  const cache = new Map<string, T>();
  return (cls: Cls, picks: string[] = []) => {
    const key = `${cls}:${picks.join(',')}`;
    let value = cache.get(key);
    if (value === undefined) {
      value = fn(picked(cls, picks));
      cache.set(key, value);
    }
    return value;
  };
};

export const talentMods = memo((talents) => {
  const mods: Mods = {};
  talents.forEach((talent) => {
    Object.entries(talent.mods).forEach(([mod, value]) => {
      mods[mod as Mod] = (mods[mod as Mod] ?? 0) + (value ?? 0);
    });
  });
  return mods;
});

/** Keyed so a re-trigger refreshes the buff instead of stacking it */
export const talentProcs = memo((talents) =>
  talents.flatMap((talent) =>
    (talent.procs ?? []).map((proc, i): [string, Proc] => [
      `${talent.id}:${i}`,
      proc,
    ]),
  ),
);

export const talentConds = memo((talents) =>
  talents.flatMap((talent) =>
    Object.entries(talent.while ?? {}).map(([cond, mods]): [Cond, Mods] => [
      cond as Cond,
      mods,
    ]),
  ),
);

export const pickedSkill = (
  cls: Cls,
  picks: string[],
  slot: SkillSlot | 'ult',
) => picked(cls, picks).find((talent) => talent.skill?.slot === slot);

/** Your R skill, falling back to the first choice until one is picked */
export const pickedUlt = (cls: Cls, picks: string[] = []) =>
  pickedSkill(cls, picks, 'ult') ?? ULTS[cls][0];
