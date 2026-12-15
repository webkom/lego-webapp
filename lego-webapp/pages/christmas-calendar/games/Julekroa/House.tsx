import styles from './Julekroa.module.css';

/*
 * Julekroa sett utenfra: et rødmalt trehus med stående panel, hvite
 * hjørnebord, snø på taket og lyslenke under takskjegget. Kroa er stengt,
 * men adventsstjernene i vinduene og lyktene ved døra står alltid på.
 *
 * Døra står midt på huset, så Abaku kan gå rett inn (se .walker i CSS-en).
 */

const INK = '#2a1a10';
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const };

// Snøkanten på taket: en bølgete linje som henger litt ned
const roofSnow = () => {
  let path = 'M26 48 L374 48 L388 92';
  for (let x = 388; x > 12; x -= 16) {
    path += ` Q${x - 8} ${x % 32 ? 104 : 98} ${x - 16} 92`;
  }
  return `${path} Z`;
};

const Window = ({ x }: { x: number }) => (
  <g>
    <rect x={x} y="166" width="76" height="66" fill="#1d2a3a" {...line} />
    {/* Gjenskinn fra stjerna i glasset */}
    <circle cx={x + 38} cy="196" r="30" fill="rgb(255 210 120 / 18%)" />
    <rect
      x={x + 4}
      y="170"
      width="68"
      height="58"
      fill="none"
      stroke="#fffaf0"
      strokeWidth="6"
    />
    <path
      d={`M${x + 38} 170 V228 M${x + 4} 199 H${x + 72}`}
      stroke="#fffaf0"
      strokeWidth="5"
    />
    {/* Adventsstjerne som henger i vinduet */}
    <line
      x1={x + 38}
      y1="170"
      x2={x + 38}
      y2="184"
      stroke={INK}
      strokeWidth="1.5"
    />
    <path
      className={styles.glow}
      transform={`translate(${x + 38} 194)`}
      d="M0 -11 L3 -3 L11 -3 L5 2 L7 10 L0 5 L-7 10 L-5 2 L-11 -3 L-3 -3 Z"
      fill="#ffe08a"
      stroke="#c4161c"
      strokeWidth="1.5"
    />
    {/* Snø på vinduskarmen */}
    <rect
      x={x - 6}
      y="232"
      width="88"
      height="9"
      rx="4"
      fill="#fff"
      {...line}
      strokeWidth={2}
    />
  </g>
);

const Lantern = ({ x }: { x: number }) => (
  <g>
    <circle
      cx={x}
      cy="246"
      r="20"
      fill="rgb(255 200 90 / 25%)"
      className={styles.flicker}
    />
    <path
      d={`M${x - 8} 232 L${x + 8} 232 L${x + 5} 228 L${x - 5} 228 Z`}
      fill={INK}
    />
    <rect
      x={x - 8}
      y="232"
      width="16"
      height="24"
      fill="#ffd36a"
      {...line}
      strokeWidth={2.5}
    />
    <path
      d={`M${x} 232 V256 M${x - 8} 244 H${x + 8}`}
      stroke={INK}
      strokeWidth="1.5"
    />
    <rect x={x - 10} y="256" width="20" height="4" fill={INK} />
  </g>
);

// Lyspærene i lyslenka, langs takskjegget
const BULBS = Array.from({ length: 18 }, (_, i) => 34 + i * 19.5);

export const KroHouse = () => (
  <span className={styles.house}>
    <svg viewBox="0 0 400 300" aria-hidden>
      <defs>
        <pattern
          id="panel"
          width="14"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <rect width="14" height="10" fill="#a4281e" />
          <rect width="2" height="10" fill="#7c1d16" />
        </pattern>
      </defs>

      {/* Pipe med røyk */}
      <rect x="296" y="18" width="28" height="44" fill="#7a3a2a" {...line} />
      <rect
        x="292"
        y="12"
        width="36"
        height="9"
        rx="3"
        fill="#fff"
        {...line}
        strokeWidth={2}
      />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx="310"
          cy="4"
          r={7 + i * 2}
          fill="rgb(220 225 235 / 45%)"
          className={styles.smoke}
          style={{ animationDelay: `${i * 1.1}s` }}
        />
      ))}

      {/* Tak med snø */}
      <path d="M2 128 L30 46 L370 46 L398 128 Z" fill="#3a2f2a" {...line} />
      <path d={roofSnow()} fill="#fff" {...line} strokeWidth={2.5} />

      {/* Rødmalt vegg med stående panel og hvite hjørnebord */}
      <rect
        x="20"
        y="124"
        width="360"
        height="176"
        fill="url(#panel)"
        {...line}
      />
      <rect
        x="20"
        y="124"
        width="12"
        height="176"
        fill="#fffaf0"
        {...line}
        strokeWidth={2}
      />
      <rect
        x="368"
        y="124"
        width="12"
        height="176"
        fill="#fffaf0"
        {...line}
        strokeWidth={2}
      />
      <rect
        x="12"
        y="120"
        width="376"
        height="10"
        fill="#fffaf0"
        {...line}
        strokeWidth={2}
      />

      {/* Lyslenke som henger i små buer */}
      <path
        d={BULBS.reduce(
          (d, x, i) => (i ? `${d} Q${x - 10} 146 ${x} 138` : `M${x} 138`),
          '',
        )}
        fill="none"
        stroke={INK}
        strokeWidth="1.5"
      />
      {BULBS.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="139"
          r="3.5"
          fill="#ffe08a"
          className={styles.twinkle}
          style={{ animationDelay: `${(i % 4) * 0.35}s` }}
        />
      ))}

      <Window x={58} />
      <Window x={266} />

      {/* Skiltet over døra, med en liten lampe */}
      <rect
        x="138"
        y="152"
        width="124"
        height="28"
        rx="4"
        fill="#6b4426"
        {...line}
      />
      <text
        x="200"
        y="171"
        textAnchor="middle"
        fontSize="14"
        fontWeight="900"
        fill="#ffe9a8"
        fontFamily="Georgia, serif"
      >
        Abakuas julekro
      </text>

      {/* Døra med krans */}
      <rect
        x="170"
        y="190"
        width="60"
        height="104"
        fill="#fffaf0"
        {...line}
        strokeWidth={2}
      />
      <rect x="176" y="196" width="48" height="98" fill="#2f5a3a" {...line} />
      <rect
        x="180"
        y="202"
        width="40"
        height="36"
        fill="none"
        stroke="#24452d"
        strokeWidth="3"
      />
      <rect
        x="180"
        y="246"
        width="40"
        height="40"
        fill="none"
        stroke="#24452d"
        strokeWidth="3"
      />
      <circle cx="216" cy="248" r="3" fill="#ffcf3a" />
      <circle
        cx="200"
        cy="222"
        r="12"
        fill="none"
        stroke="#2f7a3a"
        strokeWidth="7"
      />
      <circle
        cx="200"
        cy="222"
        r="12"
        fill="none"
        stroke={INK}
        strokeWidth="1.5"
      />
      <path d="M200 234 l-6 -4 v8 Z M200 234 l6 -4 v8 Z" fill="#e21617" />
      {/* Svart når Abaku åpner døra og går inn */}
      <rect
        x="176"
        y="196"
        width="48"
        height="98"
        fill="#05070a"
        className={styles.doorOpening}
      />

      <Lantern x={154} />
      <Lantern x={246} />

      {/* Trapp med snø */}
      <rect
        x="160"
        y="292"
        width="80"
        height="8"
        fill="#9aa3ad"
        {...line}
        strokeWidth={2}
      />

      {/* Spark som står lent mot veggen */}
      <g transform="translate(316 248)">
        <path
          d="M0 50 L44 50 Q50 50 50 44"
          fill="none"
          stroke="#555"
          strokeWidth="3"
        />
        <path
          d="M6 50 L6 30 L30 30 L30 50"
          fill="none"
          stroke="#8a5a32"
          strokeWidth="4"
        />
        <path
          d="M30 30 L34 0 M24 2 L42 2"
          fill="none"
          stroke="#8a5a32"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>

      {/* Snøfonner langs grunnmuren */}
      {[40, 100, 290, 356].map((x) => (
        <ellipse key={x} cx={x} cy="298" rx="30" ry="8" fill="#fff" />
      ))}
    </svg>
  </span>
);
