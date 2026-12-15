import kukerPaaSal from '~/pages/christmas-calendar/assets/Kukerpaasal.webp';
import anneborg from '~/pages/christmas-calendar/assets/anneborg.webp';
import haengen from '~/pages/christmas-calendar/assets/haengen.webp';
import ki from '~/pages/christmas-calendar/assets/ki.webp';
import nykantine from '~/pages/christmas-calendar/assets/nykantine.webp';
import paaHjemmekontor from '~/pages/christmas-calendar/assets/paahjemmekontor.webp';
import readmeIcon from '~/pages/christmas-calendar/assets/readme.webp';
import sjelefred from '~/pages/christmas-calendar/assets/sjelefred.webp';
import styles from './Julekroa.module.css';
import { decorById } from './decor';
import type { DecorId } from './decor';
import type { ReactNode } from 'react';

/*
 * Tegningene av julepynten. Alle er små SVG-er med samme tykke, mørke
 * strek som resten av kroa, så de passer inn ved siden av kuene.
 */

const INK = '#2a1a10';
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const };

const Tree = () => (
  <svg viewBox="0 0 80 110">
    <rect x="34" y="92" width="12" height="14" fill="#6b4a2b" {...line} />
    <path
      d="M40 6 L70 52 L56 52 L76 92 L4 92 L24 52 L10 52 Z"
      fill="#2f7a3a"
      {...line}
    />
    <path
      d="M40 0 l4 8 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6 l8 -1 Z"
      fill="#ffcf3a"
      {...line}
      strokeWidth={2}
    />
    {[
      [32, 44, '#e21617'],
      [50, 66, '#ffcf3a'],
      [26, 78, '#2482eb'],
      [58, 84, '#e21617'],
    ].map(([cx, cy, fill]) => (
      <circle
        key={`${cx}`}
        cx={cx}
        cy={cy}
        r="4"
        fill={fill as string}
        {...line}
        strokeWidth={2}
      />
    ))}
  </svg>
);

const Wreath = () => (
  <svg viewBox="0 0 60 66">
    <circle cx="30" cy="30" r="22" fill="none" stroke={INK} strokeWidth="17" />
    <circle
      cx="30"
      cy="30"
      r="22"
      fill="none"
      stroke="#2f7a3a"
      strokeWidth="11"
    />
    {/* Små blader og bær rundt hele kransen */}
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return (
        <circle
          key={i}
          cx={30 + Math.cos(a) * 22}
          cy={30 + Math.sin(a) * 22}
          r={i % 3 === 0 ? 3 : 2.5}
          fill={i % 3 === 0 ? '#e21617' : '#4f9a4a'}
        />
      );
    })}
    <path
      d="M30 50 L18 44 L18 58 Z M30 50 L42 44 L42 58 Z M30 50 L24 64 M30 50 L36 64"
      fill="#e21617"
      {...line}
      strokeWidth={2.5}
    />
  </svg>
);

const Star = () => (
  <svg viewBox="0 0 54 80" className={styles.glow}>
    <line x1="27" y1="0" x2="27" y2="18" stroke={INK} strokeWidth="2" />
    <path
      d="M27 14 L33 34 L52 34 L37 46 L43 66 L27 54 L11 66 L17 46 L2 34 L21 34 Z"
      fill="#fff6d8"
      {...line}
    />
    <path
      d="M27 26 L30 36 L40 37 L32 43 L35 53 L27 47 L19 53 L22 43 L14 37 L24 36 Z"
      fill="#e21617"
    />
    <path d="M24 66 L27 78 L30 66" fill="#e21617" {...line} strokeWidth={2} />
  </svg>
);

// Lysene i adventsstaken: x-posisjon og hvor høyt de står
const CANDLES = [
  [12, 40],
  [24, 31],
  [36, 22],
  [48, 13],
  [60, 22],
  [72, 31],
  [84, 40],
];

const Candlestick = () => (
  <svg viewBox="0 0 96 66" className={styles.glow}>
    <path
      d="M4 62 L4 52 L18 52 L18 43 L30 43 L30 34 L42 34 L42 25 L54 25 L54 34 L66 34 L66 43 L78 43 L78 52 L92 52 L92 62 Z"
      fill="#8a5a32"
      {...line}
    />
    {CANDLES.map(([x, y]) => (
      <g key={x}>
        <rect
          x={x - 3}
          y={y}
          width="6"
          height="12"
          fill="#fffaf0"
          {...line}
          strokeWidth={2}
        />
        <ellipse
          cx={x}
          cy={y - 5}
          rx="3.5"
          ry="5"
          fill="#ffd34a"
          {...line}
          strokeWidth={2}
        />
      </g>
    ))}
  </svg>
);

const Reindeer = () => (
  <svg viewBox="0 0 110 110">
    {/* Gevir med små lys */}
    <path
      d="M78 30 L70 8 M74 18 L64 12 M78 30 L92 10 M87 18 L98 16"
      fill="none"
      stroke="#6b4a2b"
      strokeWidth="5"
      strokeLinecap="round"
    />
    {[
      [70, 8],
      [64, 12],
      [92, 10],
      [98, 16],
    ].map(([cx, cy]) => (
      <circle
        key={cx}
        cx={cx}
        cy={cy}
        r="3"
        fill="#ffd34a"
        className={styles.glow}
      />
    ))}
    {/* Bein */}
    {[24, 36, 62, 74].map((x) => (
      <rect
        key={x}
        x={x}
        y="70"
        width="8"
        height="34"
        fill="#8a5a32"
        {...line}
      />
    ))}
    {/* Kropp, hals og hode */}
    <ellipse cx="50" cy="66" rx="36" ry="18" fill="#a8693a" {...line} />
    <path d="M70 58 L76 34 L86 36 L84 62 Z" fill="#a8693a" {...line} />
    <ellipse cx="86" cy="34" rx="14" ry="10" fill="#a8693a" {...line} />
    <circle cx="99" cy="36" r="5" fill="#e21617" {...line} strokeWidth={2} />
    <circle cx="84" cy="30" r="2.5" fill={INK} />
    <path
      d="M14 60 l-8 -6"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
    />
    {/* Rødt halsbånd med bjelle */}
    <path d="M72 52 L84 54" stroke="#e21617" strokeWidth="5" />
    <circle cx="78" cy="58" r="3.5" fill="#ffcf3a" {...line} strokeWidth={2} />
  </svg>
);

const Nisse = () => (
  <svg viewBox="0 0 64 92">
    {/* Grå kofte og bukse */}
    <path d="M14 56 L50 56 L54 86 L10 86 Z" fill="#8c8c8c" {...line} />
    <rect
      x="12"
      y="84"
      width="16"
      height="6"
      rx="2"
      fill="#3a2a1a"
      {...line}
      strokeWidth={2}
    />
    <rect
      x="36"
      y="84"
      width="16"
      height="6"
      rx="2"
      fill="#3a2a1a"
      {...line}
      strokeWidth={2}
    />
    {/* Ansikt, skjegg og den røde lua */}
    <circle cx="32" cy="40" r="13" fill="#f5c9a0" {...line} />
    <path
      d="M18 42 Q32 72 46 42 Q40 50 32 50 Q24 50 18 42 Z"
      fill="#fff"
      {...line}
      strokeWidth={2.5}
    />
    <circle cx="32" cy="42" r="3" fill="#e88a7a" />
    <circle cx="27" cy="37" r="1.8" fill={INK} />
    <circle cx="37" cy="37" r="1.8" fill={INK} />
    <path
      d="M16 32 Q30 -6 54 20 L46 30 Q32 24 16 32 Z"
      fill="#e21617"
      {...line}
    />
    <circle cx="54" cy="22" r="4" fill="#fff" {...line} strokeWidth={2} />
    {/* Grøtbollen med smørøye */}
    <path
      d="M20 66 L44 66 Q42 80 32 80 Q22 80 20 66 Z"
      fill="#4a8ad6"
      {...line}
      strokeWidth={2.5}
    />
    <ellipse
      cx="32"
      cy="66"
      rx="12"
      ry="3.5"
      fill="#f4ecd4"
      {...line}
      strokeWidth={2}
    />
    <circle cx="32" cy="65.5" r="2" fill="#ffcf3a" />
  </svg>
);

const Poster = () => (
  <svg viewBox="0 0 66 86">
    <rect x="3" y="3" width="60" height="80" fill="#fffaf0" {...line} />
    <rect x="3" y="3" width="60" height="22" fill="#e21617" {...line} />
    <text
      x="33"
      y="19"
      textAnchor="middle"
      fontSize="11"
      fontWeight="900"
      fill="#fff"
      fontFamily="sans-serif"
    >
      JULEBORD
    </text>
    {/* En liten ribbe på et fat */}
    <ellipse
      cx="33"
      cy="50"
      rx="20"
      ry="8"
      fill="#fff"
      {...line}
      strokeWidth={2}
    />
    <path d="M20 48 Q33 30 46 48 Z" fill="#b5652e" {...line} strokeWidth={2} />
    <path
      d="M26 44 L28 36 M33 42 L33 33 M40 44 L38 36"
      stroke="#fbe2b4"
      strokeWidth="2"
    />
    <rect x="14" y="66" width="38" height="4" fill="#caa" />
    <rect x="18" y="74" width="30" height="3" fill="#caa" />
  </svg>
);

const Gingerbread = () => (
  <svg viewBox="0 0 72 70">
    <rect x="10" y="30" width="52" height="36" fill="#b5652e" {...line} />
    <path d="M4 34 L36 6 L68 34 Z" fill="#8a4a20" {...line} />
    {/* Melisglasur langs taket */}
    <path
      d="M8 32 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0"
      fill="none"
      stroke="#fff"
      strokeWidth="3"
    />
    <rect
      x="30"
      y="44"
      width="12"
      height="22"
      rx="5"
      fill="#6b3a18"
      {...line}
      strokeWidth={2}
    />
    <rect
      x="15"
      y="40"
      width="10"
      height="10"
      fill="#ffd34a"
      {...line}
      strokeWidth={2}
    />
    <rect
      x="47"
      y="40"
      width="10"
      height="10"
      fill="#ffd34a"
      {...line}
      strokeWidth={2}
    />
    {[
      [20, 22, '#e21617'],
      [36, 16, '#2f7a3a'],
      [52, 22, '#e21617'],
    ].map(([cx, cy, fill]) => (
      <circle key={`${cx}`} cx={cx} cy={cy} r="3" fill={fill as string} />
    ))}
  </svg>
);

const Table = () => (
  <svg viewBox="0 0 110 74">
    <defs>
      <pattern id="duk" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#fff" />
        <rect width="5" height="5" fill="#d93a32" />
        <rect x="5" y="5" width="5" height="5" fill="#d93a32" />
      </pattern>
    </defs>
    <rect x="16" y="34" width="8" height="38" fill="#6b4a2b" {...line} />
    <rect x="86" y="34" width="8" height="38" fill="#6b4a2b" {...line} />
    <path d="M4 26 L106 26 L100 50 L10 50 Z" fill="url(#duk)" {...line} />
    <rect x="4" y="20" width="102" height="8" rx="3" fill="#fff" {...line} />
    {/* Telys */}
    <rect
      x="49"
      y="10"
      width="12"
      height="9"
      fill="#e9eef3"
      {...line}
      strokeWidth={2}
    />
    <ellipse
      cx="55"
      cy="6"
      rx="3"
      ry="4.5"
      fill="#ffd34a"
      className={styles.glow}
    />
  </svg>
);

const Chair = () => (
  <svg viewBox="0 0 50 82">
    <rect x="8" y="4" width="34" height="40" rx="4" fill="#a8693a" {...line} />
    <rect x="14" y="12" width="22" height="6" fill="#8a5a32" />
    <rect x="14" y="24" width="22" height="6" fill="#8a5a32" />
    <rect x="4" y="44" width="42" height="10" rx="2" fill="#c07a44" {...line} />
    <rect x="7" y="54" width="7" height="26" fill="#8a5a32" {...line} />
    <rect x="36" y="54" width="7" height="26" fill="#8a5a32" {...line} />
  </svg>
);

const Heart = () => (
  <svg viewBox="0 0 40 52">
    <defs>
      <clipPath id="hjerte">
        <path d="M20 50 L4 30 A10 10 0 0 1 20 16 A10 10 0 0 1 36 30 Z" />
      </clipPath>
    </defs>
    <path d="M14 18 Q20 2 26 18" fill="none" stroke="#e21617" strokeWidth="3" />
    {/* Fletningen: rutemønster vridd 45 grader inni hjerteformen */}
    <g clipPath="url(#hjerte)">
      <rect x="0" y="10" width="40" height="42" fill="#fff" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect
          key={i}
          x={-10 + i * 10}
          y="0"
          width="5"
          height="70"
          fill="#e21617"
          transform="rotate(45 20 32)"
        />
      ))}
    </g>
    <path
      d="M20 50 L4 30 A10 10 0 0 1 20 16 A10 10 0 0 1 36 30 Z"
      fill="none"
      {...line}
    />
  </svg>
);

// Ekte readme-forsider fra kalenderens assets-mappe
const ISSUES = [kukerPaaSal, anneborg, haengen, ki, nykantine, sjelefred];
// Forsidene er 620 x 714 piksler
const COVER_RATIO = 714 / 620;

const Issue = ({
  x,
  y,
  w,
  src,
}: {
  x: number;
  y: number;
  w: number;
  src: string;
}) => (
  <g>
    <image
      href={src}
      x={x}
      y={y}
      width={w}
      height={w * COVER_RATIO}
      preserveAspectRatio="xMidYMid slice"
    />
    <rect
      x={x}
      y={y}
      width={w}
      height={w * COVER_RATIO}
      fill="none"
      stroke={INK}
      strokeWidth="1.5"
    />
  </g>
);

// Juleutgaven med nissen i snøkula, i gullramme
const ReadmeFrame = () => (
  <svg viewBox="0 0 58 64">
    <rect x="2" y="2" width="54" height="60" rx="3" fill="#d9a531" {...line} />
    <Issue x={7} y={7} w={44} src={paaHjemmekontor} />
  </svg>
);

const ReadmeStack = () => (
  <svg viewBox="0 0 50 40">
    {[0, 1, 2, 3].map((i) => (
      <rect
        key={i}
        x={4 + (i % 2) * 3}
        y={30 - i * 6}
        width="42"
        height="7"
        fill={i % 2 ? '#2a2a28' : '#1d1d1b'}
        {...line}
        strokeWidth={2}
      />
    ))}
    {/* Øverste utgave med logoen */}
    <image href={readmeIcon} x="18" y="6" width="10" height="10" />
    <rect x="30" y="9" width="12" height="3" fill="#fff" />
  </svg>
);

const ReadmeStand = () => (
  <svg viewBox="0 0 62 96">
    <rect x="6" y="2" width="50" height="90" rx="3" fill="#8a5a32" {...line} />
    {/* Tre hyller med to utgaver hver, litt omlagt */}
    {[4, 34, 64].map((y, shelf) => (
      <g key={y}>
        <Issue x={11} y={y} w={22} src={ISSUES[shelf * 2]} />
        <Issue x={30} y={y + 2} w={22} src={ISSUES[shelf * 2 + 1]} />
        <rect x="8" y={y + 26} width="46" height="4" fill="#6b4426" />
      </g>
    ))}
    <rect
      x="4"
      y="90"
      width="54"
      height="5"
      fill="#6b4426"
      {...line}
      strokeWidth={2}
    />
  </svg>
);

// En håndkontroll som ligger på benken
const Gamepad = ({ x, color }: { x: number; color: string }) => (
  <g>
    <rect
      x={x}
      y="67"
      width="22"
      height="9"
      rx="4"
      fill={color}
      {...line}
      strokeWidth={2}
    />
    <path
      d={`M${x + 5} 71.5 h4 M${x + 7} 69.5 v4`}
      stroke="#fff"
      strokeWidth="1.5"
    />
    <circle cx={x + 15} cy="70.5" r="1.3" fill="#fff" />
    <circle cx={x + 18} cy="72.5" r="1.3" fill="#fff" />
  </g>
);

// TV på en benk, med en slåssekamp mellom to kuer på skjermen
const Console = () => (
  <svg viewBox="0 0 120 104">
    <rect x="4" y="2" width="112" height="70" rx="5" fill="#222" {...line} />
    <svg x="10" y="8" width="100" height="58" viewBox="0 0 100 58">
      <rect width="100" height="58" fill="#7cc4ef" />
      <circle cx="80" cy="12" r="7" fill="#ffe08a" />
      {/* Plattformen de slåss på */}
      <rect x="14" y="42" width="72" height="6" fill="#5b8a3a" />
      <rect x="18" y="48" width="64" height="4" fill="#3f6a28" />
      <g className={styles.fightA}>
        <rect x="30" y="28" width="12" height="14" fill="#c4161c" />
        <rect x="31" y="25" width="3" height="4" fill="#fff" />
        <rect x="38" y="25" width="3" height="4" fill="#fff" />
        <rect x="33" y="31" width="2" height="2" fill="#111" />
        <rect x="38" y="31" width="2" height="2" fill="#111" />
      </g>
      <g className={styles.fightB}>
        <rect x="58" y="28" width="12" height="14" fill="#2482eb" />
        <rect x="59" y="25" width="3" height="4" fill="#fff" />
        <rect x="66" y="25" width="3" height="4" fill="#fff" />
        <rect x="60" y="31" width="2" height="2" fill="#111" />
        <rect x="65" y="31" width="2" height="2" fill="#111" />
      </g>
      <path
        className={styles.pow}
        d="M50 22 l3 6 l6 -2 l-3 6 l5 4 l-7 0 l-2 6 l-3 -6 l-6 2 l3 -6 l-5 -4 l7 0 Z"
        fill="#ffcf3a"
        stroke="#e21617"
        strokeWidth="1"
      />
      <text
        x="20"
        y="57"
        fontSize="6"
        fontWeight="900"
        fill="#c4161c"
        fontFamily="sans-serif"
      >
        47%
      </text>
      <text
        x="66"
        y="57"
        fontSize="6"
        fontWeight="900"
        fill="#1f5fbf"
        fontFamily="sans-serif"
      >
        112%
      </text>
    </svg>
    {/* Benken med selve konsollen */}
    <rect x="8" y="74" width="104" height="10" fill="#8a5a32" {...line} />
    <rect x="44" y="76" width="32" height="6" rx="2" fill="#333" />
    {/* En rød og en blå håndkontroll, én på hver side av konsollen */}
    <Gamepad x={16} color="#e21617" />
    <Gamepad x={82} color="#2482eb" />
    <rect
      x="14"
      y="84"
      width="8"
      height="18"
      fill="#6b4426"
      {...line}
      strokeWidth={2}
    />
    <rect
      x="98"
      y="84"
      width="8"
      height="18"
      fill="#6b4426"
      {...line}
      strokeWidth={2}
    />
  </svg>
);

const ART: Record<DecorId, () => ReactNode> = {
  juletre: Tree,
  krans: Wreath,
  stjerne: Star,
  adventsstake: Candlestick,
  reinsdyr: Reindeer,
  nisse: Nisse,
  plakat: Poster,
  pepperkakehus: Gingerbread,
  bord: Table,
  stol: Chair,
  julehjerte: Heart,
  readmeramme: ReadmeFrame,
  readmestabel: ReadmeStack,
  readmestativ: ReadmeStand,
  konsoll: Console,
};

// scale lar butikken og lageret vise tingene litt mindre eller større
export const DecorArt = ({
  id,
  scale = 1,
}: {
  id: DecorId;
  scale?: number;
}) => {
  const Art = ART[id];
  return (
    <span
      className={styles.decorArt}
      style={{ width: decorById(id).width * scale }}
      aria-hidden
    >
      <Art />
    </span>
  );
};
