import { useEffect, useState } from 'react';
import styles from './ForsteEksamen.module.css';
import { sfx } from './sound';
import { spriteUrl } from './sprites';
import type { Hat } from './sprites';
import type { ReactNode } from 'react';

const INK = '#14141c';

type Look = {
  color?: string;
  hat?: Hat;
  trim?: string;
  dx?: number;
  dy?: number;
  dead?: boolean;
};

/** The real Abakua sprite from the game, pixelated up as big as we like. */
const Abaku = ({
  x,
  y,
  size,
  color = '#d1201b',
  hat = 'santa',
  trim = '#f2f2f2',
  dx = 0,
  dy = 0,
  dead,
}: Look & { x: number; y: number; size: number }) => (
  <image
    href={spriteUrl({ color, hat, trim, dx, dy, dead })}
    x={x}
    y={y}
    width={size}
    height={size}
    style={{ imageRendering: 'pixelated' }}
  />
);

const Shot = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 900 700"
    preserveAspectRatio="xMidYMid slice"
    shapeRendering="crispEdges"
  >
    {children}
  </svg>
);

const Px = ({
  x,
  y,
  w,
  h,
  c,
  o,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  c: string;
  o?: number;
}) => <rect x={x} y={y} width={w} height={h} fill={c} opacity={o} />;

const Label = ({
  x,
  y,
  size,
  fill = INK,
  children,
}: {
  x: number;
  y: number;
  size: number;
  fill?: string;
  children: ReactNode;
}) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontFamily="monospace"
    fontSize={size}
    fontWeight="900"
    fill={fill}
  >
    {children}
  </text>
);

const DiscoBall = ({ x, y }: { x: number; y: number }) => {
  const rows = [
    '....hhhh....',
    '..hhHhhHhh..',
    '.hHhhHhhHhh.',
    'hhHhhHhhHhhh',
    'hHhhHhhHhhHh',
    'hhHhhHhhHhhh',
    'hHhhHhhHhhHh',
    'hhHhhHhhHhhh',
    'hHhhHhhHhhHh',
    '.hhHhhHhhHh.',
    '..hhHhhHhh..',
    '....hhhh....',
  ];
  return (
    <g transform={`translate(${x} ${y})`}>
      {rows.map((row, r) =>
        [...row].map((ch, c) =>
          ch === '.' ? null : (
            <rect
              key={`${r}-${c}`}
              x={c * 6}
              y={r * 6}
              width="6"
              height="6"
              fill={
                (r * 3 + c * 5) % 4 === 0
                  ? '#ffffff'
                  : (r + c) % 3 === 0
                    ? '#90a4ae'
                    : '#cfd8dc'
              }
            />
          ),
        ),
      )}
    </g>
  );
};

const Speaker = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <Px x={0} y={0} w={120} h={170} c="#1d1d27" />
    <Px x={8} y={8} w={104} h={154} c="#2e2e3b" />
    <Px x={30} y={20} w={60} h={60} c="#12121a" />
    <Px x={42} y={32} w={36} h={36} c="#424257" />
    <Px x={50} y={40} w={20} h={20} c="#12121a" />
    <Px x={22} y={96} w={76} h={54} c="#12121a" />
    <Px x={36} y={108} w={48} h={30} c="#424257" />
    <Px x={50} y={116} w={20} h={14} c="#ff4fd8" />
  </g>
);

const Can = ({ x, y, c = '#ef5350' }: { x: number; y: number; c?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <Px x={0} y={0} w={24} h={44} c={c} />
    <Px x={4} y={0} w={16} h={8} c="#cfd8dc" />
    <Px x={0} y={20} w={24} h={8} c="#ffffff" />
  </g>
);

const Note = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <Px x={0} y={20} w={16} h={12} c={c} />
    <Px x={10} y={0} w={6} h={24} c={c} />
    <Px x={16} y={0} w={10} h={6} c={c} />
  </g>
);

const PartyScene = () => (
  <Shot>
    <Px x={0} y={0} w={900} h={700} c="#1f0d3d" />
    <Px x={0} y={0} w={900} h={64} c="#0d061f" />
    <Px x={0} y={448} w={900} h={252} c="#120a24" />
    <Px x={0} y={448} w={900} h={8} c="#0b0518" />
    {Array.from({ length: 4 }, (_, i) => (
      <Px key={i} x={0} y={496 + i * 52} w={900} h={4} c="#1a1033" />
    ))}

    {/* String lights */}
    <Px x={0} y={46} w={900} h={4} c="#2b1a4a" />
    {Array.from({ length: 10 }, (_, i) => (
      <Px
        key={i}
        x={30 + i * 90}
        y={50}
        w={12}
        h={16}
        c={['#ff4fd8', '#ffe082', '#4dd0e1'][i % 3]}
      />
    ))}

    {/* Disco ball and marquee, centered */}
    <Px x={458} y={0} w={6} h={44} c="#90a4ae" />
    <DiscoBall x={426} y={40} />
    <Px x={300} y={116} w={300} h={84} c="#0b0518" />
    <Px x={310} y={126} w={280} h={64} c="#2a114f" />
    {Array.from({ length: 7 }, (_, i) => (
      <g key={i}>
        <Px x={316 + i * 42} y={119} w={8} h={6} c="#ffe082" />
        <Px x={316 + i * 42} y={191} w={8} h={6} c="#ffe082" />
      </g>
    ))}
    <Label x={450} y={172} size={44} fill="#ffd54f">
      ABAKUS
    </Label>

    {/* Dance floor */}
    <Px x={126} y={536} w={648} h={124} c="#0b0518" />
    {Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 16 }, (_, c) => (
        <Px
          key={`${r}-${c}`}
          x={130 + c * 40}
          y={540 + r * 29}
          w={36}
          h={25}
          c={(r + c) % 2 === 0 ? '#2c1256' : '#1c0c38'}
        />
      )),
    )}

    {/* Speakers on the floor, aligned with the crowd */}
    <Speaker x={28} y={390} />
    <Speaker x={752} y={390} />

    {/* The crowd, all standing on the same floor line */}
    <Abaku
      x={160}
      y={432}
      size={128}
      color="#3c9a3c"
      hat="antlers"
      trim="#ffe082"
      dy={-1}
    />
    <Abaku x={332} y={324} size={236} hat="santa" trim="#f2f2f2" dy={-1} />
    <Abaku
      x={612}
      y={432}
      size={128}
      color="#8e44ad"
      hat="beanie"
      trim="#ba68c8"
      dx={-1}
    />

    {/* Matching music notes on either side */}
    <Note x={282} y={300} c="#ffe082" />
    <Note x={592} y={300} c="#4dd0e1" />
  </Shot>
);

const RealizationScene = () => (
  <Shot>
    {/* Hybel wall and plank floor */}
    <Px x={0} y={0} w={900} h={700} c="#c9b79c" />
    <Px x={0} y={0} w={900} h={18} c="#9c8a70" />
    <Px x={0} y={480} w={900} h={220} c="#b98b5a" />
    {Array.from({ length: 11 }, (_, i) => (
      <Px key={i} x={0} y={488 + i * 20} w={900} h={4} c="#a87a4b" />
    ))}

    {/* Window with Monday morning */}
    <Px x={44} y={84} w={208} h={228} c="#3b3b46" />
    <Px x={56} y={96} w={184} h={204} c="#9fd3f5" />
    <Px x={56} y={96} w={184} h={52} c="#cceeff" />
    <Px x={196} y={116} w={24} h={24} c="#fff3b0" />
    <Px x={72} y={250} w={152} h={50} c="#ffffff" />
    <Px x={56} y={186} w={184} h={6} c="#3b3b46" />
    <Px x={144} y={96} w={6} h={204} c="#3b3b46" />
    <Px x={40} y={76} w={20} h={244} c="#c62828" />
    <Px x={236} y={76} w={20} h={244} c="#c62828" />
    <Px x={40} y={76} w={216} h={12} c="#c62828" />

    {/* Calendar, centered over the bed */}
    <Px x={320} y={48} w={260} h={252} c="#282830" />
    <Px x={328} y={56} w={244} h={236} c="#f8f8f0" />
    <Px x={328} y={56} w={244} h={44} c="#c62828" />
    <Label x={450} y={86} size={24} fill="#ffffff">
      ONSDAG
    </Label>
    {Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => (
        <Px
          key={`${r}-${c}`}
          x={350 + c * 34}
          y={112 + r * 26}
          w={30}
          h={22}
          c={r === 1 && c === 4 ? '#ffcdd2' : '#e3e3e8'}
        />
      )),
    )}
    <Px x={482} y={142} w={6} h={30} c="#c62828" />
    <Px x={514} y={142} w={6} h={30} c="#c62828" />
    <Px x={486} y={140} w={36} h={6} c="#c62828" />
    <Px x={486} y={168} w={36} h={6} c="#c62828" />
    <Px x={328} y={224} w={244} h={56} c="#ffe082" />
    <Label x={450} y={246} size={20} fill="#c62828">
      2 DAGER
    </Label>
    <Label x={450} y={268} size={20} fill="#c62828">
      IGJEN!
    </Label>
    <Px x={360} y={38} w={12} h={12} c="#282830" />
    <Px x={528} y={38} w={12} h={12} c="#282830" />

    {/* Bed with hungover Abakua */}
    <Px x={240} y={430} w={420} h={40} c="#6d4c41" />
    <Px x={244} y={384} w={40} h={66} c="#8d6e63" />
    <Px x={616} y={404} w={40} h={46} c="#8d6e63" />
    <Px x={252} y={412} w={396} h={92} c="#f2ece0" />
    <Px x={282} y={396} w={140} h={44} c="#ffffff" />
    <Abaku x={362} y={314} size={176} hat="none" dead dx={0} dy={0} />
    <Px x={252} y={474} w={396} h={30} c="#cfd8dc" />
    {/* Santa hat on the headboard */}
    <Px x={236} y={378} w={56} h={10} c="#f2f2f2" />
    <Px x={244} y={354} w={36} h={24} c="#d1201b" />
    <Px x={272} y={346} w={18} h={12} c="#d1201b" />
    <Px x={284} y={342} w={12} h={12} c="#f2f2f2" />

    {/* Nightstand, alarm and cans */}
    <Px x={676} y={456} w={128} h={144} c="#c9a06a" />
    <Px x={676} y={456} w={128} h={14} c="#a07645" />
    <Px x={694} y={494} w={92} h={36} c="#b98b5a" />
    <rect
      x={700}
      y={396}
      width={68}
      height={60}
      fill="#ffd54f"
      stroke={INK}
      strokeWidth="6"
    />
    <Px x={710} y={404} w={48} h={28} c="#fffbe6" />
    <Px x={716} y={408} w={6} h={14} c="#c62828" />
    <Px x={732} y={404} w={6} h={20} c="#c62828" />
    <Label x={734} y={386} size={18} fill="#c62828">
      BIIIP!
    </Label>
    <Can x={588} y={620} />
    <Can x={616} y={620} c="#42a5f5" />
    <Can x={644} y={620} />
  </Shot>
);

const SprintScene = () => (
  <Shot>
    {/* Winter sky and snow */}
    <Px x={0} y={0} w={900} h={200} c="#1c56a0" />
    <Px x={0} y={200} w={900} h={140} c="#2a6fbf" />
    <Px x={0} y={340} w={900} h={100} c="#4c94d8" />
    <Px x={0} y={440} w={900} h={40} c="#9fcbf0" />
    <Px x={0} y={480} w={900} h={220} c="#eef3fa" />
    <Px x={0} y={480} w={900} h={12} c="#d5e0ee" />
    <Px x={0} y={580} w={900} h={8} c="#d5e0ee" />
    <Px x={0} y={660} w={900} h={8} c="#d5e0ee" />

    {/* Two matching campus buildings */}
    {[
      { x: 84, c: '#8f4a3a' },
      { x: 626, c: '#8d9ba8' },
    ].map(({ x, c }) => (
      <g key={x}>
        <Px x={x} y={300} w={190} h={180} c={c} />
        <Px x={x - 8} y={286} w={206} h={16} c="#f4f8ff" />
        {Array.from({ length: 3 }, (_, r) =>
          Array.from({ length: 3 }, (_, col) => (
            <Px
              key={`${r}-${col}`}
              x={x + 28 + col * 52}
              y={320 + r * 46}
              w={28}
              h={28}
              c={(r + col) % 3 === 0 ? '#ffe082' : '#81d4fa'}
            />
          )),
        )}
      </g>
    ))}

    {/* Snowflakes in an even grid */}
    {[
      [120, 120],
      [300, 120],
      [600, 120],
      [780, 120],
      [210, 210],
      [690, 210],
    ].map(([x, y], i) => (
      <Px key={i} x={x} y={y} w={10} h={10} c="#ffffff" />
    ))}

    {/* Abakua sprinting, planted on the snow line */}
    <Px x={348} y={472} w={204} h={10} c="#c9d7e8" />
    <Abaku
      x={348}
      y={276}
      size={204}
      hat="santa"
      trim="#f2f2f2"
      dx={1}
      dy={0}
    />
  </Shot>
);

const StudyScene = () => (
  <Shot>
    <Px x={0} y={0} w={900} h={700} c="#111a2e" />
    <Px x={0} y={0} w={900} h={48} c="#0a1120" />

    {/* Bookshelf */}
    <Px x={40} y={80} w={208} h={360} c="#2a2030" />
    {Array.from({ length: 4 }, (_, shelf) => (
      <g key={shelf}>
        <Px x={48} y={90 + shelf * 88} w={192} h={72} c="#1b1420" />
        {Array.from({ length: 8 }, (_, i) => (
          <Px
            key={i}
            x={54 + i * 23}
            y={102 + shelf * 88 + (i % 3) * 6}
            w={18}
            h={58 - (i % 3) * 6}
            c={
              ['#c62828', '#2e7d32', '#1565c0', '#f9a825', '#6a1b9a'][
                (i + shelf) % 5
              ]
            }
          />
        ))}
        <Px x={44} y={164 + shelf * 88} w={202} h={12} c="#4a3840" />
      </g>
    ))}

    {/* Night window */}
    <Px x={680} y={80} w={176} h={192} c="#2c3a50" />
    <Px x={692} y={92} w={152} h={168} c="#0b1830" />
    <Px x={764} y={118} w={32} h={32} c="#fff3b0" />
    <Px x={824} y={148} w={6} h={6} c="#ffffff" />
    <Px x={716} y={188} w={6} h={6} c="#ffffff" />
    <Px x={800} y={222} w={6} h={6} c="#ffffff" />
    <Px x={764} y={92} w={6} h={168} c="#2c3a50" />
    <Px x={692} y={170} w={152} h={6} c="#2c3a50" />

    {/* Clock */}
    <Px x={452} y={84} w={136} h={72} c="#282830" />
    <Px x={462} y={92} w={116} h={56} c="#f8f8f0" />
    <Label x={520} y={130} size={28} fill="#c62828">
      03:00
    </Label>

    {/* Desk, drawing Abakua behind it and the desk top in front */}
    <Px x={160} y={500} w={580} h={32} c="#6d4c41" />
    <Px x={160} y={532} w={580} h={14} c="#4e342e" />
    <Px x={192} y={546} w={26} h={154} c="#4e342e" />
    <Px x={682} y={546} w={26} h={154} c="#4e342e" />

    <Abaku
      x={376}
      y={308}
      size={196}
      hat="santa"
      trim="#f2f2f2"
      dx={0}
      dy={1}
    />
    <Px x={160} y={480} w={580} h={22} c="#6d4c41" />
    <Px x={160} y={502} w={580} h={8} c="#4e342e" />

    {/* Stepped lamp light */}
    {Array.from({ length: 8 }, (_, i) => {
      const half = 22 + i * 15;
      return (
        <Px
          key={i}
          x={524 - half}
          y={334 + i * 20}
          w={half * 2}
          h={20}
          c="#ffe082"
          o={0.14}
        />
      );
    })}
    {/* Desk lamp */}
    <Px x={700} y={360} w={12} h={126} c="#78889c" />
    <Px x={676} y={486} w={60} h={14} c="#78889c" />
    <Px x={672} y={334} w={68} h={28} c="#90a4ae" />
    <Px x={684} y={358} w={44} h={12} c="#ffd54f" />

    {/* Open books and notes */}
    <Px x={352} y={486} w={196} h={20} c="#f8f8f0" />
    <Px x={352} y={478} w={98} h={10} c="#e3e8ee" />
    <Px x={450} y={478} w={98} h={10} c="#e3e8ee" />
    {[366, 386, 406, 424, 464, 484, 504, 522].map((x, i) => (
      <Px key={x} x={x} y={486 - (i % 2) * 2} w={14} h={4} c="#90a4ae" />
    ))}
    {/* Book stack */}
    <Px x={192} y={464} w={96} h={18} c="#c62828" />
    <Px x={202} y={446} w={80} h={18} c="#1565c0" />
    <Px x={198} y={428} w={88} h={18} c="#2e7d32" />
    <Px x={210} y={410} w={64} h={18} c="#f9a825" />
    {/* Coffee cups */}
    <Px x={308} y={444} w={28} h={38} c="#f2f2f2" />
    <Px x={308} y={444} w={28} h={8} c="#8d6e63" />
    <Px x={594} y={454} w={28} h={28} c="#f2f2f2" />
    <Px x={594} y={454} w={28} h={8} c="#8d6e63" />

    {/* Sticky notes */}
    {[
      [82, 208, '#ffe082'],
      [126, 232, '#ffab91'],
      [628, 304, '#a5d6a7'],
    ].map(([x, y, c], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <Px x={0} y={0} w={40} h={40} c={c as string} />
        <Px x={8} y={12} w={24} h={4} c="#5d4037" />
        <Px x={8} y={22} w={18} h={4} c="#5d4037" />
      </g>
    ))}
  </Shot>
);

const ExamScene = () => (
  <Shot>
    <Px x={0} y={0} w={900} h={700} c="#cfd8dc" />
    <Px x={0} y={0} w={900} h={44} c="#90a4ae" />
    <Px x={0} y={440} w={900} h={260} c="#dfe3e6" />
    {Array.from({ length: 6 }, (_, i) => (
      <Px
        key={i}
        x={0}
        y={440 + i * 44}
        w={900}
        h={42}
        c={i % 2 === 0 ? '#d8dee2' : '#dfe3e6'}
      />
    ))}
    <Px x={0} y={428} w={900} h={12} c="#90a4ae" />

    {/* Two matching exam hall windows */}
    {[88, 588].map((x) => (
      <g key={x}>
        <Px x={x} y={140} w={224} h={188} c="#78909c" />
        <Px x={x + 10} y={150} w={204} h={168} c="#bfe4ff" />
        <Px x={x + 10} y={262} w={204} h={56} c="#e8f6ff" />
        <Px x={x + 106} y={150} w={8} h={168} c="#78909c" />
        <Px x={x + 10} y={238} w={204} h={8} c="#78909c" />
      </g>
    ))}

    {/* Clock */}
    <Px x={384} y={44} w={132} h={80} c="#282830" />
    <Px x={394} y={52} w={112} h={64} c="#f8f8f0" />
    <Label x={450} y={98} size={34} fill="#c62828">
      09:00
    </Label>

    {/* Abakua at the exam desk */}
    <Abaku
      x={350}
      y={280}
      size={200}
      hat="santa"
      trim="#f2f2f2"
      dx={0}
      dy={1}
    />
    <Px x={290} y={472} w={320} h={60} c="#a1887f" />
    <Px x={290} y={472} w={320} h={8} c="#bcaaa4" />
    <Px x={290} y={532} w={320} h={16} c="#6d4c41" />
    <Px x={312} y={548} w={22} h={110} c="#5d4037" />
    <Px x={566} y={548} w={22} h={110} c="#5d4037" />

    {/* Exam paper centered on the desk */}
    <rect
      x={405}
      y={488}
      width={90}
      height={36}
      fill="#f8f8f0"
      stroke={INK}
      strokeWidth="4"
    />
    <Px x={405} y={488} w={90} h={10} c="#c62828" />
    <Label x={450} y={514} size={12} fill={INK}>
      TDT4001
    </Label>
  </Shot>
);

const SCENES: { title: string; text: string; picture: ReactNode }[] = [
  {
    title: 'Førsteåret',
    text: 'Abakua hadde akkurat begynt på NTNU. Nye venner, billige unnskyldninger og en fest for hver anledning. Å lese kunne vente.',
    picture: <PartyScene />,
  },
  {
    title: 'Panikk',
    text: 'Mandag morgen. Vondt i hodet, tomme bokser overalt, og kalenderen skriker: EKSAMEN ER OM TO DAGER!',
    picture: <RealizationScene />,
  },
  {
    title: 'Hjelp!',
    text: 'TDT4001. Onsdag kl. 09:00. Sluppen. Han har ikke åpnet boka. Ikke engang kjøpt den. Panikken er ekte.',
    picture: <SprintScene />,
  },
  {
    title: 'Krisemaksimering',
    text: 'To dager igjen. Alt pensum, tre bokstaver og altfor lite søvn. Abakua gambler alt på at hjernen holder.',
    picture: <StudyScene />,
  },
  {
    title: 'Eksamen',
    text: 'Onsdag kl. 09:00. Sluppen. TDT4001 ligger på pulten. Hvordan i all verden skal dette gå?',
    picture: <ExamScene />,
  },
];

const Cutscene = ({ onDone }: { onDone: () => void }) => {
  const [i, setI] = useState(0);
  const last = i + 1 >= SCENES.length;
  const next = () => {
    sfx.page();
    if (last) onDone();
    else setI(i + 1);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter' && e.key.toLowerCase() !== 'e')
        return;
      e.preventDefault();
      sfx.page();
      if (last) onDone();
      else setI(i + 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [i, last, onDone]);
  const scene = SCENES[i];
  return (
    <div className={styles.cutscene} onClick={next}>
      <div key={i} className={styles.cutsceneShot}>
        {scene.picture}
      </div>
      <button
        type="button"
        className={styles.cutsceneSkip}
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
      >
        Hopp over
      </button>
      <div className={styles.cutsceneCaption}>
        <span className={styles.cutsceneCount}>
          {i + 1} / {SCENES.length}
        </span>
        <h2>{scene.title}</h2>
        <p>{scene.text}</p>
        <span className={styles.cutsceneNext}>
          {last ? 'Trykk for å begynne' : 'Trykk for å fortsette'} ▸
        </span>
      </div>
    </div>
  );
};

export default Cutscene;
