import { createContext, useContext } from 'react';
import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import styles from './AbakuaHappy.module.css';
import type { KeyboardEvent, ReactNode } from 'react';

export type ItemId =
  | 'studentkort'
  | 'svamp'
  | 'hdmi'
  | 'kaffebonner'
  | 'kopp'
  | 'vannkopp'
  | 'kaffe'
  | 'julegenser'
  | 'gavekort'
  | 'suppe'
  | 'billett'
  | 'brodskive'
  | 'lue';

export type Rule = {
  hotspot: string;
  item?: ItemId;
  needs?: string[];
  not?: string[];
  message: string;
  gain?: ItemId[];
  consume?: boolean;
  set?: string[];
  unset?: string[];
  lock?: string;
  solve?: boolean;
};

export type SceneProps = {
  has: (flag: string) => boolean;
};

export type Room = {
  name: string;
  intro: string;
  sad: string;
  abakua: [number, number];
  goal?: { needs: string[]; set?: string[]; message: string };
  rules: Rule[];
  Scene: (props: SceneProps) => ReactNode;
};

const Px = ({
  x,
  y,
  w = 1,
  h = 1,
  c,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  c: string;
}) => <rect x={x} y={y} width={w} height={h} fill={c} />;

const Txt = ({
  x,
  y,
  c = '#fff',
  size = 4,
  children,
}: {
  x: number;
  y: number;
  c?: string;
  size?: number;
  children: ReactNode;
}) => (
  <text x={x} y={y} fill={c} fontSize={size} fontFamily="monospace">
    {children}
  </text>
);

export const ActContext = createContext<(hotspot: string) => void>(() => {});

export const Hot = ({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) => {
  const act = useContext(ActContext);
  return (
    <g
      className={styles.hot}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => act(id)}
      onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          act(id);
        }
      }}
    >
      {children}
    </g>
  );
};

const withPixels = (rows: string[], pixels: [number, number, string][]) => {
  const grid = rows.map((row) => row.split(''));
  for (const [r, c, ch] of pixels) grid[r][c] = ch;
  return grid.map((row) => row.join(''));
};

const FACE_PALETTE = {
  ...ABAKU_PALETTE,
  B: '#5cc8ff',
  P: '#ff8fa3',
  G: '#1f7a3a',
  w: '#ffffff',
  h: '#2c5aa0',
};

const SAD = withPixels(ABAKU_ROWS, [
  [7, 4, 'K'],
  [7, 11, 'K'],
  [4, 3, 'K'],
  [4, 4, 'K'],
  [3, 5, 'K'],
  [3, 10, 'K'],
  [4, 11, 'K'],
  [4, 12, 'K'],
  [8, 4, 'B'],
  [8, 11, 'B'],
  [11, 6, 'K'],
  [11, 7, 'K'],
  [11, 8, 'K'],
  [11, 9, 'K'],
  [12, 5, 'K'],
  [12, 10, 'K'],
]);

const eyesClosed: [number, number, string][] = [3, 4, 5, 10, 11, 12].flatMap(
  (c): [number, number, string][] => [
    [5, c, 'R'],
    [6, c, 'R'],
    [7, c, 'R'],
  ],
);

const HAPPY = withPixels(ABAKU_ROWS, [
  ...eyesClosed,
  [6, 3, 'K'],
  [5, 4, 'K'],
  [6, 5, 'K'],
  [6, 10, 'K'],
  [5, 11, 'K'],
  [6, 12, 'K'],
  [8, 3, 'P'],
  [8, 12, 'P'],
  [10, 5, 'K'],
  [11, 6, 'K'],
  [11, 7, 'K'],
  [11, 8, 'K'],
  [11, 9, 'K'],
  [10, 10, 'K'],
]);

const withSweater = (rows: string[]) =>
  rows.map((row, r) =>
    r < 12 || r > 14
      ? row
      : row
          .split('')
          .map((ch, c) => (ch === '.' ? ch : (r + c) % 4 === 0 ? 'w' : 'G'))
          .join(''),
  );

const withHat = (rows: string[]) =>
  withPixels(rows, [
    ...[4, 5, 6, 7, 8, 9, 10, 11].flatMap((c): [number, number, string][] => [
      [1, c, 'h'],
      [2, c, 'h'],
    ]),
    ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c): [number, number, string] => [
      3,
      c,
      'w',
    ]),
    [0, 7, 'w'],
    [0, 8, 'w'],
  ]);

export const abakuaRows = (happy: boolean, sweater: boolean, hat: boolean) => {
  let rows = happy ? HAPPY : SAD;
  if (sweater) rows = withSweater(rows);
  if (hat) rows = withHat(rows);
  return rows;
};

export const Sprite = ({
  rows,
  x,
  y,
  s,
}: {
  rows: string[];
  x: number;
  y: number;
  s: number;
}) => (
  <g>
    {rows.flatMap((row, r) => {
      const rects: ReactNode[] = [];
      let c = 0;
      while (c < row.length) {
        const ch = row[c];
        let run = 1;
        while (row[c + run] === ch) run++;
        const fill = FACE_PALETTE[ch as keyof typeof FACE_PALETTE];
        if (fill) {
          rects.push(
            <rect
              key={`${r}-${c}`}
              x={x + c * s}
              y={y + r * s}
              width={run * s + 0.05}
              height={s + 0.05}
              fill={fill}
            />,
          );
        }
        c += run;
      }
      return rects;
    })}
  </g>
);

export const ITEMS: Record<ItemId, { name: string; icon: ReactNode }> = {
  studentkort: {
    name: 'Studentkort',
    icon: (
      <>
        <Px x={1} y={4} w={14} h={9} c="#f4f4f4" />
        <Px x={1} y={4} w={14} h={2} c="#1e6fd9" />
        <Px x={2} y={7} w={4} h={5} c="#c8a27a" />
        <Px x={7} y={8} w={6} h={1} c="#555" />
        <Px x={7} y={10} w={4} h={1} c="#555" />
      </>
    ),
  },
  svamp: {
    name: 'Tavlesvamp',
    icon: (
      <>
        <Px x={2} y={6} w={12} h={6} c="#f2c94c" />
        <Px x={2} y={4} w={12} h={2} c="#5a3b22" />
        <Px x={4} y={8} w={1} h={1} c="#d9a82a" />
        <Px x={9} y={9} w={1} h={1} c="#d9a82a" />
      </>
    ),
  },
  hdmi: {
    name: 'HDMI-kabel',
    icon: (
      <>
        <Px x={2} y={3} w={5} h={4} c="#222" />
        <Px x={3} y={2} w={3} h={1} c="#9aa" />
        <Px x={4} y={7} w={1} h={5} c="#222" />
        <Px x={4} y={12} w={8} h={1} c="#222" />
        <Px x={11} y={8} w={1} h={4} c="#222" />
        <Px x={9} y={5} w={5} h={4} c="#222" />
        <Px x={10} y={4} w={3} h={1} c="#9aa" />
      </>
    ),
  },
  kaffebonner: {
    name: 'Kaffebønner',
    icon: (
      <>
        <Px x={3} y={3} w={10} h={11} c="#8b5a2b" />
        <Px x={3} y={3} w={10} h={2} c="#5c3a1a" />
        <Px x={6} y={8} w={4} h={3} c="#d1201b" />
      </>
    ),
  },
  kopp: {
    name: 'Kopp',
    icon: (
      <>
        <Px x={3} y={5} w={8} h={8} c="#f4f4f4" />
        <Px x={11} y={7} w={2} h={4} c="#f4f4f4" />
        <Px x={3} y={5} w={8} h={1} c="#ccc" />
        <Px x={5} y={8} w={4} h={2} c="#d1201b" />
      </>
    ),
  },
  vannkopp: {
    name: 'Kopp med vann',
    icon: (
      <>
        <Px x={3} y={5} w={8} h={8} c="#f4f4f4" />
        <Px x={11} y={7} w={2} h={4} c="#f4f4f4" />
        <Px x={4} y={5} w={6} h={2} c="#5cc8ff" />
      </>
    ),
  },
  kaffe: {
    name: 'Kaffe',
    icon: (
      <>
        <Px x={3} y={6} w={8} h={8} c="#f4f4f4" />
        <Px x={11} y={8} w={2} h={4} c="#f4f4f4" />
        <Px x={4} y={6} w={6} h={2} c="#5c3a1a" />
        <Px x={5} y={2} w={1} h={3} c="#ccc" />
        <Px x={8} y={1} w={1} h={3} c="#ccc" />
      </>
    ),
  },
  julegenser: {
    name: 'Julegenser',
    icon: (
      <>
        <Px x={4} y={3} w={8} h={11} c="#1f7a3a" />
        <Px x={1} y={4} w={3} h={7} c="#1f7a3a" />
        <Px x={12} y={4} w={3} h={7} c="#1f7a3a" />
        <Px x={4} y={7} w={8} h={2} c="#d1201b" />
        <Px x={5} y={7} w={1} h={1} c="#fff" />
        <Px x={8} y={8} w={1} h={1} c="#fff" />
        <Px x={11} y={7} w={1} h={1} c="#fff" />
      </>
    ),
  },
  gavekort: {
    name: 'Element-gavekort',
    icon: (
      <>
        <Px x={2} y={4} w={12} h={8} c="#fff3c4" />
        <Px x={4} y={6} w={8} h={1} c="#8a7a4a" />
        <Px x={4} y={8} w={5} h={1} c="#8a7a4a" />
        <Px x={11} y={9} w={2} h={2} c="#d1201b" />
      </>
    ),
  },
  suppe: {
    name: 'Grønnsakssuppe',
    icon: (
      <>
        <Px x={2} y={8} w={12} h={4} c="#f4f4f4" />
        <Px x={4} y={12} w={8} h={2} c="#f4f4f4" />
        <Px x={3} y={8} w={10} h={2} c="#e08a2e" />
        <Px x={5} y={8} w={1} h={1} c="#3c9a3c" />
        <Px x={9} y={9} w={1} h={1} c="#3c9a3c" />
        <Px x={6} y={4} w={1} h={3} c="#ccc" />
        <Px x={9} y={3} w={1} h={3} c="#ccc" />
      </>
    ),
  },
  billett: {
    name: 'Samfundet-billett',
    icon: (
      <>
        <Px x={1} y={5} w={14} h={7} c="#c0392b" />
        <Px x={10} y={5} w={1} h={7} c="#f4f4f4" />
        <Px x={3} y={7} w={5} h={1} c="#f4f4f4" />
        <Px x={3} y={9} w={4} h={1} c="#f4f4f4" />
      </>
    ),
  },
  brodskive: {
    name: 'Brødskive',
    icon: (
      <>
        <Px x={3} y={3} w={10} h={11} c="#c8873a" />
        <Px x={4} y={4} w={8} h={9} c="#f3d9a4" />
      </>
    ),
  },
  lue: {
    name: 'Lue',
    icon: (
      <>
        <Px x={3} y={6} w={10} h={6} c="#2c5aa0" />
        <Px x={2} y={11} w={12} h={2} c="#fff" />
        <Px x={7} y={3} w={2} h={3} c="#fff" />
      </>
    ),
  },
};

export const LOCKS: Record<
  string,
  { code: string; set: string[]; message: string }
> = {
  r1: {
    code: '17',
    set: ['drawerOpen'],
    message: 'Klikk! Skuffen gled opp.',
  },
  bybro: {
    code: '13',
    set: ['gateOpen'],
    message: 'Låsen spretter opp!',
  },
};

const DISHES = [
  { id: 'kjottkaker', name: 'Kjøttkaker', price: 79 },
  { id: 'suppe', name: 'Grønnsakssuppe', price: 49 },
  { id: 'pastasalat', name: 'Pastasalat', price: 55 },
  { id: 'polse', name: 'Pølse i brød', price: 39 },
];
const PICKS = DISHES.map((d) => `pick:${d.id}`);

const R1: Room = {
  name: 'R1',
  intro: 'R1 på Gløshaugen. Forelesningen skulle startet for lenge siden…',
  sad: 'Abakua gråter og ser opp mot det tomme lerretet.',
  abakua: [24, 53],
  rules: [
    {
      hotspot: 'sponge',
      not: ['got:svamp'],
      gain: ['svamp'],
      message: 'Du tar tavlesvampen.',
    },
    {
      hotspot: 'ledge',
      message: 'Kritt-stumper i alle farger.',
    },
    {
      hotspot: 'lectern',
      message: 'Et kateter.',
    },
    {
      hotspot: 'seat-card',
      not: ['got:studentkort'],
      gain: ['studentkort'],
      message: 'Under setet ligger et glemt studentkort!',
    },
    {
      hotspot: 'seat-card',
      message: 'Bare tyggis.',
    },
    {
      hotspot: 'seat-a',
      message: 'Bare tyggis.',
    },
    {
      hotspot: 'seat-b',
      message: 'En glemt vott.',
    },
    {
      hotspot: 'seat-c',
      message: 'Noen har risset «Abakus» i setet.',
    },
    {
      hotspot: 'backpack',
      message: 'En sekk full av pensumbøker.',
    },
    {
      hotspot: 'bottle',
      message: 'En halvfull vannflaske.',
    },
    {
      hotspot: 'lamp',
      message: 'Lysrørene flimrer.',
    },
    {
      hotspot: 'drawer',
      needs: ['drawerOpen'],
      not: ['got:hdmi'],
      gain: ['hdmi'],
      message: 'I skuffen ligger en HDMI-kabel!',
    },
    {
      hotspot: 'drawer',
      needs: ['drawerOpen'],
      message: 'Tom.',
    },
    {
      hotspot: 'drawer',
      lock: 'r1',
      message: 'Skuffen er låst.',
    },
    {
      hotspot: 'board',
      item: 'svamp',
      consume: true,
      set: ['boardClean'],
      message: 'Du visker bort kritt-rotet. Det står noe under!',
    },
    {
      hotspot: 'board',
      needs: ['boardClean'],
      message:
        'Tavla: «Koden er antall luker i julekalenderen minus dagens luke.»',
    },
    {
      hotspot: 'board',
      message: 'Tavla er full av utvisket kritt.',
    },
    {
      hotspot: 'projector',
      item: 'hdmi',
      consume: true,
      set: ['projectorOn'],
      solve: true,
      message:
        'Projektoren lyser opp! Forelesningen kan starte, men Abakua er fortsatt lei seg.',
    },
    {
      hotspot: 'projector',
      message: 'Projektoren er av.',
    },
    {
      hotspot: 'clock',
      message: 'Klokka er kvart over. Akademisk kvarter.',
    },
    {
      hotspot: 'door',
      message: 'Døra ut. Ikke nå, Abakua trenger deg.',
    },
    {
      hotspot: 'bin',
      message: 'Søppelbøtta er full av tomme energidrikker.',
    },
    {
      hotspot: 'radiator',
      message: 'En radiator. Varm og koselig.',
    },
  ],
  Scene: ({ has }) => (
    <>
      <Px x={0} y={0} w={160} h={78} c="#d9cbb0" />
      <Px x={0} y={78} w={160} h={22} c="#8a5a3c" />
      <Hot id="board" label="Tavle">
        <Px x={5} y={8} w={58} h={32} c="#6b4a2b" />
        <Px x={7} y={10} w={54} h={28} c="#2f5d3a" />
        {has('boardClean') ? (
          <>
            <Txt x={10} y={17}>
              Koden =
            </Txt>
            <Txt x={10} y={24}>
              luker i kalenderen
            </Txt>
            <Txt x={10} y={31}>
              minus dagens luke
            </Txt>
          </>
        ) : (
          <>
            <Px x={11} y={14} w={20} h={2} c="#a9c4ae" />
            <Px x={14} y={19} w={30} h={3} c="#8fb096" />
            <Px x={30} y={13} w={22} h={2} c="#a9c4ae" />
            <Px x={12} y={26} w={36} h={3} c="#8fb096" />
            <Px x={40} y={31} w={16} h={2} c="#a9c4ae" />
          </>
        )}
      </Hot>
      <Hot id="ledge" label="Krittlist">
        <Px x={5} y={40} w={58} h={2} c="#5c3a1a" />
        <Px x={12} y={39} w={3} h={1} c="#fff" />
        <Px x={20} y={39} w={2} h={1} c="#f2c94c" />
      </Hot>
      {!has('got:svamp') && (
        <Hot id="sponge" label="Tavlesvamp">
          <Px x={48} y={37} w={7} h={3} c="#f2c94c" />
          <Px x={48} y={36} w={7} h={1} c="#5a3b22" />
        </Hot>
      )}
      <Px x={76} y={0} w={1} h={6} c="#444" />
      <Hot id="projector" label="Projektor">
        <Px x={70} y={6} w={14} h={7} c="#3a3a40" />
        <Px
          x={82}
          y={8}
          w={3}
          h={3}
          c={has('projectorOn') ? '#fff7a8' : '#777'}
        />
      </Hot>
      <Px x={92} y={6} w={62} h={36} c="#bbb" />
      <Px
        x={93}
        y={7}
        w={60}
        h={34}
        c={has('projectorOn') ? '#d1201b' : '#f0f0f0'}
      />
      {has('projectorOn') && (
        <>
          <Txt x={98} y={22} size={6}>
            JULE-
          </Txt>
          <Txt x={98} y={31} size={6}>
            KALENDER!
          </Txt>
        </>
      )}
      <Hot id="lectern" label="Kateter">
        <Px x={64} y={52} w={26} h={26} c="#7a4f2e" />
        <Px x={62} y={50} w={30} h={3} c="#5c3a1a" />
      </Hot>
      <Hot id="drawer" label="Skuff">
        {has('drawerOpen') ? (
          <>
            <Px x={66} y={60} w={22} h={7} c="#4a2e18" />
            <Px x={66} y={66} w={22} h={2} c="#a0703f" />
          </>
        ) : (
          <>
            <Px x={68} y={58} w={18} h={7} c="#a0703f" />
            <Px x={76} y={60} w={3} h={3} c="#d4af37" />
          </>
        )}
      </Hot>
      <Hot id="clock" label="Klokke">
        <Px x={74} y={22} w={8} h={8} c="#f4f4f4" />
        <Px x={77} y={23} w={1} h={4} c="#222" />
        <Px x={77} y={26} w={3} h={1} c="#222" />
      </Hot>
      <Hot id="door" label="Dør">
        <Px x={118} y={46} w={20} h={32} c="#7a4f2e" />
        <Px x={134} y={62} w={2} h={2} c="#d4af37" />
      </Hot>
      <Hot id="bin" label="Søppelbøtte">
        <Px x={102} y={66} w={9} h={12} c="#4a5560" />
        <Px x={101} y={65} w={11} h={2} c="#333" />
      </Hot>
      <Hot id="radiator" label="Radiator">
        <Px x={2} y={62} w={18} h={12} c="#e8e8e8" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Px key={i} x={4 + i * 3} y={63} w={1} h={10} c="#bdbdbd" />
        ))}
      </Hot>
      {[0, 1].map((row) =>
        Array.from({ length: 10 }, (_, i) => (
          <Hot
            key={`${row}-${i}`}
            id={
              row === 1 && i === 6
                ? 'seat-card'
                : `seat-${'abc'[(row + i) % 3]}`
            }
            label="Sete"
          >
            <Px
              x={4 + i * 16 + row * 4}
              y={84 + row * 8}
              w={12}
              h={7}
              c={row ? '#7c2222' : '#9b2d2d'}
            />
          </Hot>
        )),
      )}
      <Hot id="backpack" label="Sekk">
        <Px x={50} y={68} w={9} h={10} c="#1e6fd9" />
        <Px x={52} y={66} w={5} h={2} c="#164f9c" />
        <Px x={51} y={72} w={7} h={3} c="#164f9c" />
      </Hot>
      <Hot id="bottle" label="Vannflaske">
        <Px x={86} y={44} w={3} h={6} c="#9fd8f3" />
        <Px x={86} y={43} w={3} h={1} c="#1e6fd9" />
      </Hot>
      <Hot id="lamp" label="Taklampe">
        <Px x={20} y={0} w={18} h={2} c="#fffbe0" />
        <Px x={120} y={0} w={18} h={2} c="#fffbe0" />
      </Hot>
    </>
  ),
};

const KONTORET: Room = {
  name: 'Abakus-kontoret',
  intro: 'Abakus-kontoret. Her skal det være julekos!',
  sad: 'Abakua gråter og stirrer på en tom kopp.',
  abakua: [124, 53],
  rules: [
    {
      hotspot: 'reader',
      item: 'studentkort',
      set: ['cabinetOpen'],
      message: 'Kortleseren piper grønt. Skapet åpnes!',
    },
    {
      hotspot: 'reader',
      message: 'En kortleser.',
    },
    {
      hotspot: 'cabinet',
      needs: ['cabinetOpen'],
      not: ['got:kaffebonner'],
      gain: ['kaffebonner'],
      message: 'I skapet står en pose kaffebønner.',
    },
    {
      hotspot: 'cabinet',
      needs: ['cabinetOpen'],
      message: 'Gamle Abakus-gensere.',
    },
    {
      hotspot: 'cabinet',
      message: 'Skapet er låst.',
    },
    {
      hotspot: 'cup',
      not: ['got:kopp'],
      gain: ['kopp'],
      message: 'Du tar en Abakus-kopp.',
    },
    {
      hotspot: 'shelf',
      message: 'Permer med referater fra 2009.',
    },
    {
      hotspot: 'sweater',
      not: ['got:julegenser'],
      gain: ['julegenser'],
      message: 'En julegenser! Den tar vi med.',
    },
    {
      hotspot: 'coatrack',
      message: 'En knagg.',
    },
    {
      hotspot: 'poster-red',
      not: ['got:gavekort'],
      gain: ['gavekort'],
      message:
        'Plakat: «Julebord 13. desember». Bak den henger et gavekort til Element!',
    },
    {
      hotspot: 'poster-red',
      message: 'Plakat: «Julebord 13. desember»',
    },
    {
      hotspot: 'poster-white',
      message: 'Plakat: «Bedpres med gratis pizza!»',
    },
    {
      hotspot: 'poster-blue',
      message: 'Lapp: «Husk å vaske koppen din.»',
    },
    {
      hotspot: 'noticeboard',
      message: 'En oppslagstavle av kork.',
    },
    {
      hotspot: 'laptop',
      message: 'En laptop med 47 faner åpne.',
    },
    {
      hotspot: 'fridge',
      message: 'Tre gamle yoghurter og en lapp: «IKKE RØR»',
    },
    {
      hotspot: 'sink',
      item: 'kopp',
      consume: true,
      gain: ['vannkopp'],
      message: 'Du fyller koppen med vann.',
    },
    {
      hotspot: 'sink',
      message: 'En vask full av skitne kopper.',
    },
    {
      hotspot: 'machine',
      item: 'kaffebonner',
      consume: true,
      set: ['beansIn'],
      message: 'Du heller bønnene i kaffemaskinen.',
    },
    {
      hotspot: 'machine',
      item: 'vannkopp',
      needs: ['beansIn'],
      consume: true,
      gain: ['kaffe'],
      message: 'Brrrr… Maskinen lager en kopp nydelig kaffe!',
    },
    {
      hotspot: 'machine',
      item: 'vannkopp',
      message: 'Ingenting skjer.',
    },
    {
      hotspot: 'machine',
      needs: ['beansIn'],
      message: 'Maskinen surrer.',
    },
    {
      hotspot: 'machine',
      message: 'En kaffemaskin.',
    },
    {
      hotspot: 'abakua',
      item: 'kaffe',
      consume: true,
      solve: true,
      message: 'Abakua drikker kaffen, men smiler ikke ennå.',
    },
    {
      hotspot: 'sofa',
      message: 'Kontorsofaen. Den har sett mye.',
    },
    {
      hotspot: 'poster',
      message: 'En plakat: «Eksamensforelesning i R1 fredag kl. 10.15!»',
    },
    {
      hotspot: 'plant',
      message: 'En plante som lever på kaffegrut.',
    },
  ],
  Scene: ({ has }) => (
    <>
      <Px x={0} y={0} w={160} h={78} c="#ece6da" />
      <Px x={0} y={30} w={160} h={3} c="#d1201b" />
      <Px x={0} y={78} w={160} h={22} c="#6d7b8a" />
      <Hot id="noticeboard" label="Oppslagstavle">
        <Px x={6} y={8} w={32} h={22} c="#b58a5a" />
      </Hot>
      <Hot id="poster-red" label="Rød plakat">
        <Px x={9} y={11} w={10} h={13} c="#d1201b" />
      </Hot>
      <Hot id="poster-white" label="Hvit plakat">
        <Px x={22} y={10} w={12} h={8} c="#f4f4f4" />
      </Hot>
      <Hot id="poster-blue" label="Blå lapp">
        <Px x={22} y={20} w={10} h={7} c="#7fb3e6" />
      </Hot>
      <Hot id="shelf" label="Hylle">
        <Px x={44} y={22} w={28} h={2} c="#7a4f2e" />
        <Px x={46} y={12} w={4} h={10} c="#1e6fd9" />
        <Px x={51} y={13} w={4} h={9} c="#f2c94c" />
        <Px x={56} y={12} w={4} h={10} c="#3c9a3c" />
      </Hot>
      {!has('got:kopp') && (
        <Hot id="cup" label="Kopp">
          <Px x={64} y={17} w={5} h={5} c="#f4f4f4" />
          <Px x={69} y={18} w={1} h={3} c="#f4f4f4" />
        </Hot>
      )}
      <Hot id="cabinet" label="Skap">
        <Px x={44} y={40} w={24} h={38} c="#9aa3ab" />
        <Px x={56} y={40} w={1} h={38} c="#7a828a" />
      </Hot>
      <Hot id="reader" label="Kortleser">
        <Px x={60} y={50} w={5} h={7} c="#333" />
        <Px
          x={61}
          y={51}
          w={3}
          h={2}
          c={has('cabinetOpen') ? '#3ce05c' : '#e04040'}
        />
      </Hot>
      <Px x={72} y={58} w={54} h={20} c="#b0a28c" />
      <Px x={72} y={56} w={54} h={3} c="#8a7d68" />
      <Hot id="sink" label="Vask">
        <Px x={76} y={52} w={18} h={5} c="#c7d0d6" />
        <Px x={83} y={44} w={2} h={8} c="#8c959b" />
        <Px x={83} y={44} w={6} h={2} c="#8c959b" />
      </Hot>
      <Hot id="machine" label="Kaffemaskin">
        <Px x={100} y={36} w={16} h={20} c="#262626" />
        <Px x={102} y={38} w={12} h={4} c="#d1201b" />
        <Px x={105} y={46} w={6} h={8} c="#555" />
        {has('beansIn') && <Px x={103} y={39} w={2} h={2} c="#3ce05c" />}
      </Hot>
      <Hot id="poster" label="Plakat">
        <Px x={84} y={8} w={40} h={16} c="#d1201b" />
        <Px x={88} y={12} w={32} h={2} c="#fff" />
        <Px x={88} y={17} w={20} h={2} c="#fff" />
      </Hot>
      <Hot id="sofa" label="Sofa">
        <Px x={4} y={58} w={36} h={8} c="#8e0f0c" />
        <Px x={4} y={66} w={36} h={10} c="#b0201b" />
        <Px x={2} y={62} w={4} h={14} c="#8e0f0c" />
        <Px x={38} y={62} w={4} h={14} c="#8e0f0c" />
      </Hot>
      <Hot id="plant" label="Plante">
        <Px x={119} y={50} w={6} h={6} c="#8d5524" />
        <Px x={117} y={42} w={10} h={8} c="#3c9a3c" />
        <Px x={120} y={39} w={4} h={4} c="#2e7d32" />
      </Hot>
      <Hot id="coatrack" label="Knagg">
        <Px x={155} y={18} w={3} h={60} c="#5c3a1a" />
        <Px x={151} y={18} w={9} h={2} c="#5c3a1a" />
      </Hot>
      {!has('got:julegenser') && (
        <Hot id="sweater" label="Genser">
          <Px x={150} y={20} w={9} h={16} c="#1f7a3a" />
          <Px x={150} y={26} w={9} h={3} c="#d1201b" />
        </Hot>
      )}
      <Hot id="laptop" label="Laptop">
        <Px x={16} y={60} w={10} h={5} c="#9aa3ab" />
        <Px x={17} y={61} w={8} h={3} c="#5cc8ff" />
      </Hot>
      <Hot id="fridge" label="Kjøleskap">
        <Px x={98} y={60} w={16} h={17} c="#e0e0e0" />
        <Px x={110} y={64} w={2} h={6} c="#9e9e9e" />
      </Hot>
    </>
  ),
};

const ELEMENT: Room = {
  name: 'Element',
  intro: 'Element. Det lukter mat!',
  sad: 'Abakua gråter: «Jeg har bare 60 kr, jeg spiser ikke kjøtt, og jeg fryser…»',
  abakua: [6, 53],
  rules: [
    {
      hotspot: 'bread',
      not: ['got:brodskive'],
      gain: ['brodskive'],
      message: 'Du tar en brødskive fra kurven.',
    },
    {
      hotspot: 'bread',
      message: 'Brødkurven er tom.',
    },
    {
      hotspot: 'tray-ticket',
      not: ['got:billett'],
      gain: ['billett'],
      message: 'Under brettet ligger en billett til Samfundet!',
    },
    {
      hotspot: 'tray-ticket',
      message: 'Et tomt brett.',
    },
    {
      hotspot: 'tray',
      message: 'Et brett med rester av taco.',
    },
    {
      hotspot: 'table',
      message: 'Et bord med kaffeflekker.',
    },
    {
      hotspot: 'chair',
      message: 'En stol. Den vipper litt.',
    },
    {
      hotspot: 'microwave',
      message: 'Mikrobølgeovnen. Kø på fem personer.',
    },
    ...DISHES.map(
      (dish): Rule => ({
        hotspot: `dish-${dish.id}`,
        set: ['picked', `pick:${dish.id}`],
        unset: PICKS,
        message: `Du velger ${dish.name} (${dish.price} kr).`,
      }),
    ),
    {
      hotspot: 'cashier',
      item: 'gavekort',
      needs: ['pick:suppe'],
      consume: true,
      gain: ['suppe'],
      message: 'Kassa tar gavekortet og gir deg en dampende grønnsakssuppe.',
    },
    {
      hotspot: 'cashier',
      item: 'gavekort',
      needs: ['picked'],
      message: 'Abakua rister på hodet.',
    },
    {
      hotspot: 'cashier',
      item: 'gavekort',
      message: '«Hva skal det være?»',
    },
    {
      hotspot: 'cashier',
      message: '«Hva skal det være?»',
    },
    {
      hotspot: 'abakua',
      item: 'suppe',
      consume: true,
      solve: true,
      message: 'Abakua spiser suppa, men han er fortsatt lei seg.',
    },
    {
      hotspot: 'windows',
      message: 'Snøen laver ned over Gløshaugen.',
    },
    {
      hotspot: 'plant',
      message: 'En plastplante. Ganske overbevisende.',
    },
    {
      hotspot: 'bin',
      message: 'Restavfall, papir og plast. Sorter riktig!',
    },
    {
      hotspot: 'fridge',
      message: 'Brusautomaten er tom. Typisk.',
    },
  ],
  Scene: ({ has }) => (
    <>
      <Px x={0} y={0} w={160} h={78} c="#cfd8dc" />
      <Hot id="windows" label="Vinduer">
        {[0, 1, 2, 3].map((i) => (
          <Px key={i} x={84 + i * 18} y={6} w={14} h={22} c="#9fc3d6" />
        ))}
      </Hot>
      <Px x={0} y={78} w={160} h={22} c="#9e9e9e" />
      <Px x={6} y={6} w={68} h={42} c="#222" />
      <Txt x={10} y={13} size={4.5}>
        MENY
      </Txt>
      {DISHES.map((dish, i) => (
        <Hot
          key={dish.id}
          id={`dish-${dish.id}`}
          label={`${dish.name}, ${dish.price} kr`}
        >
          <Px
            x={8}
            y={16 + i * 7}
            w={64}
            h={6}
            c={has(`pick:${dish.id}`) ? '#3a5a3a' : '#222'}
          />
          <Txt x={10} y={20.5 + i * 7} size={4}>
            {dish.name}
          </Txt>
          <Txt x={58} y={20.5 + i * 7} size={4}>
            {`${dish.price},-`}
          </Txt>
        </Hot>
      ))}
      <Px x={80} y={46} w={78} h={32} c="#b0bec5" />
      <Px x={80} y={44} w={78} h={3} c="#78909c" />
      <Hot id="fridge" label="Brusautomat">
        <Px x={88} y={30} w={16} h={14} c="#1e6fd9" />
        <Px x={90} y={32} w={12} h={8} c="#9fc3d6" />
      </Hot>
      <Hot id="plant" label="Plante">
        <Px x={38} y={70} w={8} h={8} c="#8d5524" />
        <Px x={35} y={58} w={14} h={12} c="#3c9a3c" />
      </Hot>
      <Hot id="bin" label="Sorteringsstasjon">
        <Px x={54} y={62} w={6} h={16} c="#455a64" />
        <Px x={60} y={62} w={6} h={16} c="#1e6fd9" />
        <Px x={66} y={62} w={6} h={16} c="#3c9a3c" />
      </Hot>
      <Hot id="cashier" label="Kasse">
        <Px x={130} y={34} w={18} h={11} c="#37474f" />
        <Px x={132} y={36} w={14} h={4} c="#8bc34a" />
      </Hot>
      <Hot id="table" label="Bord">
        <Px x={28} y={84} w={60} h={4} c="#8d6e63" />
        <Px x={32} y={88} w={3} h={12} c="#6d4c41" />
        <Px x={80} y={88} w={3} h={12} c="#6d4c41" />
      </Hot>
      <Hot id="tray" label="Brett">
        <Px x={30} y={80} w={14} h={4} c="#e57373" />
      </Hot>
      <Hot id="tray-ticket" label="Brett">
        <Px x={48} y={80} w={14} h={4} c="#81c784" />
      </Hot>
      <Hot id="tray" label="Brett">
        <Px x={66} y={80} w={14} h={4} c="#64b5f6" />
      </Hot>
      {[44, 62].map((x) => (
        <Hot key={x} id="chair" label="Stol">
          <Px x={x} y={90} w={7} h={2} c="#455a64" />
          <Px x={x} y={92} w={1} h={8} c="#455a64" />
          <Px x={x + 6} y={92} w={1} h={8} c="#455a64" />
        </Hot>
      ))}
      <Hot id="microwave" label="Mikrobølgeovn">
        <Px x={106} y={35} w={16} h={9} c="#eceff1" />
        <Px x={108} y={37} w={9} h={5} c="#37474f" />
      </Hot>
      <Hot id="bread" label="Brødkurv">
        <Px x={150} y={40} w={8} h={4} c="#8d5524" />
        {!has('got:brodskive') && <Px x={151} y={38} w={6} h={2} c="#f3d9a4" />}
      </Hot>
    </>
  ),
};

const BYBRO: Room = {
  name: 'Gamle Bybro',
  intro: 'Gamle Bybro. Lykkens portal er rett der borte.',
  sad: 'Abakua gråter og fryser på hodet.',
  abakua: [22, 36],
  goal: {
    needs: ['gateOpen', 'lueOn'],
    message:
      'Lykkens portal er åpen. Abakua går gjennom, men han er fortsatt lei seg.',
  },
  rules: [
    {
      hotspot: 'gull',
      item: 'brodskive',
      consume: true,
      set: ['gullGone'],
      message: 'Måken napper brødskiva og flyr. Den slipper en blå lue!',
    },
    {
      hotspot: 'gull',
      message: 'Måken skriker og holder fast i en blå lue.',
    },
    {
      hotspot: 'hat',
      not: ['got:lue'],
      gain: ['lue'],
      message: 'Det er Abakuas lue!',
    },
    {
      hotspot: 'abakua',
      item: 'lue',
      consume: true,
      set: ['lueOn'],
      message: 'Abakua tar på seg lua.',
    },
    {
      hotspot: 'padlock',
      lock: 'bybro',
      message: 'En kodelås. Det er risset inn: «Når er julebordet?»',
    },
    {
      hotspot: 'gate',
      needs: ['gateOpen', 'lueOn'],
      message: 'Veien til Samfundet er åpen.',
    },
    {
      hotspot: 'gate',
      needs: ['gateOpen'],
      message: 'Abakua nøler. Det er iskaldt.',
    },
    {
      hotspot: 'gate',
      message: 'Porten er låst.',
    },
    {
      hotspot: 'houses',
      message: 'Bryggene langs Nidelva.',
    },
    {
      hotspot: 'cathedral',
      message: 'Nidarosdomen i det fjerne.',
    },
    {
      hotspot: 'river',
      message: 'Nidelva er iskald.',
    },
    {
      hotspot: 'locks',
      message: 'Hundrevis av kjærlighetslåser.',
    },
    {
      hotspot: 'lamp',
      message: 'En gammel gatelykt.',
    },
  ],
  Scene: ({ has }) => (
    <>
      <Px x={0} y={0} w={160} h={60} c="#24345a" />
      {[
        [10, 6],
        [48, 10],
        [96, 4],
        [140, 12],
      ].map(([x, y]) => (
        <Px key={`${x}-${y}`} x={x} y={y} w={1} h={1} c="#fff" />
      ))}
      <Hot id="houses" label="Bryggene">
        <Px x={0} y={24} w={16} h={32} c="#e0b13a" />
        <Px x={16} y={20} w={14} h={36} c="#b8402e" />
        <Px x={30} y={26} w={14} h={30} c="#d98c3a" />
        <Px x={44} y={22} w={14} h={34} c="#efe3c2" />
        {[4, 20, 34, 48].map((x) => (
          <Px key={x} x={x} y={32} w={4} h={4} c="#ffd76a" />
        ))}
      </Hot>
      <Hot id="cathedral" label="Nidarosdomen">
        <Px x={70} y={24} w={22} h={32} c="#5d6678" />
        <Px x={79} y={8} w={4} h={16} c="#5d6678" />
        <Px x={78} y={30} w={6} h={6} c="#9fb0c4" />
      </Hot>
      <Hot id="river" label="Nidelva">
        <Px x={0} y={56} w={160} h={44} c="#2f5f7f" />
        <Px x={20} y={84} w={10} h={2} c="#e8f1f8" />
        <Px x={90} y={90} w={14} h={2} c="#e8f1f8" />
        <Px x={130} y={80} w={8} h={2} c="#e8f1f8" />
      </Hot>
      {[20, 50, 80, 110].map((x) => (
        <Px key={x} x={x} y={66} w={4} h={14} c="#4a2e18" />
      ))}
      <Px x={0} y={60} w={120} h={6} c="#7a4f2e" />
      <Px x={0} y={48} w={118} h={2} c="#a83232" />
      {Array.from({ length: 10 }, (_, i) => (
        <Px key={i} x={2 + i * 12} y={48} w={2} h={12} c="#a83232" />
      ))}
      <Hot id="locks" label="Hengelåser">
        {[86, 90, 94, 104, 108].map((x, i) => (
          <Px
            key={x}
            x={x}
            y={52}
            w={2}
            h={2}
            c={['#d4af37', '#d1201b', '#5cc8ff', '#3c9a3c', '#ff8fa3'][i]}
          />
        ))}
      </Hot>
      {!has('gullGone') && (
        <Hot id="gull" label="Måke">
          <Px x={66} y={40} w={10} h={6} c="#f4f4f4" />
          <Px x={68} y={41} w={6} h={3} c="#9aa3ab" />
          <Px x={74} y={37} w={4} h={4} c="#f4f4f4" />
          <Px x={78} y={38} w={3} h={1} c="#f2c94c" />
          <Px x={76} y={38} w={1} h={1} c="#111" />
          <Px x={68} y={46} w={1} h={2} c="#f2c94c" />
          <Px x={72} y={46} w={1} h={2} c="#f2c94c" />
          <Px x={79} y={39} w={4} h={3} c="#2c5aa0" />
        </Hot>
      )}
      {has('gullGone') && !has('got:lue') && (
        <Hot id="hat" label="Lue">
          <Px x={66} y={56} w={8} h={4} c="#2c5aa0" />
          <Px x={65} y={59} w={10} h={1} c="#fff" />
        </Hot>
      )}
      <Hot id="lamp" label="Gatelykt">
        <Px x={100} y={30} w={2} h={30} c="#333" />
        <Px x={97} y={26} w={8} h={5} c="#ffe08a" />
      </Hot>
      <Px x={116} y={20} w={44} h={6} c="#a83232" />
      <Px x={120} y={26} w={6} h={40} c="#f4f4f4" />
      <Px x={150} y={26} w={6} h={40} c="#f4f4f4" />
      <Hot id="gate" label="Lykkens portal">
        <Px
          x={126}
          y={34}
          w={24}
          h={32}
          c={has('gateOpen') ? '#cfd8dc' : '#5c3a1a'}
        />
        {!has('gateOpen') &&
          [130, 136, 142].map((x) => (
            <Px key={x} x={x} y={34} w={2} h={32} c="#3a2412" />
          ))}
      </Hot>
      {!has('gateOpen') && (
        <Hot id="padlock" label="Hengelås">
          <Px x={136} y={48} w={5} h={5} c="#d4af37" />
          <Px x={137} y={46} w={3} h={2} c="#9a7d1f" />
        </Hot>
      )}
    </>
  ),
};

const SAMFUNDET: Room = {
  name: 'Samfundet',
  intro: 'Det røde runde huset. Julefesten er i gang!',
  sad: 'Abakua gråter og ser lengselsfullt mot døra.',
  abakua: [30, 58],
  goal: {
    needs: ['idShown', 'ticketShown', 'sweaterOn'],
    set: ['doorOpen'],
    message: '«Legitimasjon, billett og julegenser. Velkommen inn!»',
  },
  rules: [
    {
      hotspot: 'bouncer',
      item: 'studentkort',
      set: ['idShown'],
      message: '«Legitimasjon i orden.»',
    },
    {
      hotspot: 'bouncer',
      item: 'billett',
      consume: true,
      set: ['ticketShown'],
      message: '«Fin billett!»',
    },
    {
      hotspot: 'bouncer',
      needs: ['idShown', 'ticketShown'],
      message: '«Dresscode i kveld er julegenser.»',
    },
    {
      hotspot: 'bouncer',
      needs: ['ticketShown'],
      message: '«Legitimasjon, takk.»',
    },
    {
      hotspot: 'bouncer',
      needs: ['idShown'],
      message: '«Billett, takk.»',
    },
    {
      hotspot: 'bouncer',
      message: '«Billett og legitimasjon, takk.»',
    },
    {
      hotspot: 'tree',
      message: 'Et juletre med blinkende lys.',
    },
    {
      hotspot: 'sign',
      message: 'Plakat: «Julefest i kveld!»',
    },
    {
      hotspot: 'abakua',
      item: 'julegenser',
      consume: true,
      set: ['sweaterOn'],
      message: 'Abakua tar på seg julegenseren. Så fin!',
    },
    {
      hotspot: 'door',
      needs: ['doorOpen'],
      message: 'Musikk, gløgg og julefest!',
    },
    {
      hotspot: 'door',
      message: 'Dørene er stengt.',
    },
    {
      hotspot: 'snowman',
      message: 'En snømann med Abakus-skjerf.',
    },
    {
      hotspot: 'lamp',
      message: 'En gatelykt som blinker litt.',
    },
    {
      hotspot: 'bike',
      message: 'En sykkel begravd i snø.',
    },
    {
      hotspot: 'windows',
      message: 'Det er fullt av folk der inne.',
    },
  ],
  Scene: ({ has }) => (
    <>
      <Px x={0} y={0} w={160} h={100} c="#1b2440" />
      {[
        [12, 8],
        [40, 14],
        [70, 5],
        [120, 10],
        [148, 20],
        [6, 30],
        [150, 40],
        [100, 3],
      ].map(([x, y]) => (
        <Px key={`${x}-${y}`} x={x} y={y} w={1} h={1} c="#fff" />
      ))}
      <Px x={50} y={14} w={60} h={4} c="#a93226" />
      <Px x={42} y={18} w={76} h={4} c="#b83a2d" />
      <Px x={36} y={22} w={88} h={60} c="#c0392b" />
      <Hot id="windows" label="Vinduer">
        {[0, 1, 2, 3, 4].map((i) => (
          <Px key={i} x={44 + i * 16} y={30} w={8} h={10} c="#ffd76a" />
        ))}
      </Hot>
      <Txt x={56} y={50} size={6}>
        SAMFUNDET
      </Txt>
      <Hot id="door" label="Dør">
        <Px
          x={70}
          y={56}
          w={20}
          h={26}
          c={has('doorOpen') ? '#ffd76a' : '#3a1410'}
        />
        {has('doorOpen') && (
          <>
            <Px x={74} y={60} w={2} h={4} c="#d1201b" />
            <Px x={82} y={62} w={2} h={4} c="#1f7a3a" />
          </>
        )}
      </Hot>
      <Hot id="sign" label="Plakat">
        <Px x={40} y={44} w={12} h={9} c="#f4f4f4" />
        <Px x={42} y={46} w={8} h={1} c="#d1201b" />
        <Px x={42} y={49} w={6} h={1} c="#1b2440" />
      </Hot>
      <Hot id="bouncer" label="Dørvakt">
        <Px x={96} y={54} w={8} h={8} c="#f1c27d" />
        <Px x={95} y={53} w={10} h={3} c="#222" />
        <Px x={93} y={62} w={14} h={14} c="#111" />
        <Px x={95} y={76} w={4} h={6} c="#222" />
        <Px x={101} y={76} w={4} h={6} c="#222" />
        <Px x={99} y={58} w={1} h={1} c="#000" />
      </Hot>
      <Px x={0} y={82} w={160} h={18} c="#eef3f8" />
      <Hot id="tree" label="Juletre">
        <Px x={117} y={62} w={4} h={4} c="#2e7d32" />
        <Px x={114} y={66} w={10} h={6} c="#2e7d32" />
        <Px x={111} y={72} w={16} h={8} c="#2e7d32" />
        <Px x={118} y={80} w={2} h={3} c="#6d4c41" />
        <Px x={118} y={60} w={2} h={2} c="#f2c94c" />
        <Px x={115} y={74} w={1} h={1} c="#d1201b" />
        <Px x={122} y={68} w={1} h={1} c="#5cc8ff" />
      </Hot>
      <Hot id="snowman" label="Snømann">
        <Px x={130} y={72} w={14} h={12} c="#fff" />
        <Px x={133} y={64} w={8} h={8} c="#fff" />
        <Px x={133} y={71} w={8} h={2} c="#d1201b" />
        <Px x={135} y={66} w={1} h={1} c="#222" />
        <Px x={138} y={66} w={1} h={1} c="#222" />
      </Hot>
      <Hot id="lamp" label="Gatelykt">
        <Px x={152} y={44} w={2} h={40} c="#333" />
        <Px x={149} y={40} w={8} h={5} c="#ffe08a" />
      </Hot>
      <Hot id="bike" label="Sykkel">
        <Px x={4} y={80} w={6} h={6} c="#222" />
        <Px x={18} y={80} w={6} h={6} c="#222" />
        <Px x={7} y={77} w={14} h={2} c="#c0392b" />
        <Px x={6} y={76} w={18} h={2} c="#fff" />
      </Hot>
      {has('doorOpen') &&
        Array.from({ length: 24 }, (_, i) => (
          <Px
            key={i}
            x={(i * 37) % 156}
            y={(i * 23) % 70}
            w={2}
            h={2}
            c={['#d1201b', '#f2c94c', '#3c9a3c', '#5cc8ff'][i % 4]}
          />
        ))}
    </>
  ),
};

export const ROOMS: Room[] = [R1, KONTORET, ELEMENT, BYBRO, SAMFUNDET];
