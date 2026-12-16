import cx from 'classnames';
import { useEffect, useRef, useState } from 'react';
import styles from './ForsteEksamen.module.css';
import { hint } from './npcs';
import { shuffle } from './questions';
import { sfx } from './sound';
import { spriteUrl } from './sprites';
import { clockText } from './state';
import type { Hat } from './sprites';
import type { Game } from './state';
import type { CSSProperties } from 'react';

type Move =
  | 'mHop'
  | 'mSpin'
  | 'mZoom'
  | 'mSway'
  | 'mDance'
  | 'mShake'
  | 'mSlip'
  | 'mSleep';
type Bg =
  | 'bgA3'
  | 'bgSnow'
  | 'bgNight'
  | 'bgParty'
  | 'bgKantina'
  | 'bgRoom'
  | 'bgExam'
  | 'bgSun'
  | 'bgCode';
type Actor = {
  c: string;
  h?: Hat;
  x: number;
  y: number;
  s?: number;
  m?: Move;
  dx?: number;
  dy?: number;
  dead?: boolean;
  snow?: boolean;
  flip?: boolean;
};
type Prop = { e: string; x: number; y: number; s?: number; m?: Move };
type Clip = {
  user: string;
  overlay: string;
  text: string;
  bg: Bg;
  cast: Actor[];
  props?: Prop[];
  video: boolean;
  tag: string;
  comments: [string, string][];
};

const RED = '#d1201b';
const BLUE = '#1e6fd9';
const GREEN = '#3c9a3c';
const PURPLE = '#8e44ad';
const ORANGE = '#e67e22';
const TEAL = '#16a085';
const PINK = '#ec407a';

const CLIPS: Clip[] = [
  {
    user: '@abakusmemes',
    overlay: 'Påmeldingen åpner 12:00:00\nKlokka: 11:59:58',
    text: 'Refresh-fingeren har trent hele høsten.',
    bg: 'bgRoom',
    cast: [{ c: RED, h: 'santa', x: 50, y: 58, m: 'mShake', dy: 1 }],
    props: [{ e: '💻', x: 50, y: 80, s: 54 }],
    video: true,
    tag: 'abakus',
    comments: [
      ['venteliste_vegard', 'fikk venteliste 112. med fiber.'],
      ['ida.dat', 'trykket 11:59:59 og fikk feilmelding 💀'],
      ['anonym_abakule', 'noen har et script. jeg VET det.'],
      ['mamma', 'Hva er påmelding? Kom og spis.'],
    ],
  },
  {
    user: '@ntnu.memes',
    overlay: 'Innlevering 23:59\nMeg, 23:58:',
    text: 'Leverte en tom PDF for å kjøpe tid.',
    bg: 'bgNight',
    cast: [{ c: BLUE, h: 'beanie', x: 50, y: 58, m: 'mShake', dy: 1 }],
    props: [
      { e: '💻', x: 50, y: 80, s: 54 },
      { e: '💦', x: 66, y: 42, s: 26, m: 'mHop' },
    ],
    video: true,
    tag: 'ntnu',
    comments: [
      ['studass_sindre', 'Vi ser tidsstempelet. Alltid.'],
      ['h4ck3rm4n', '23:59:59 er også i tide'],
      ['emma_k', 'øving 7 er fortsatt ikke levert, hilsen 4. klasse'],
    ],
  },
  {
    user: '@trondheimsliv',
    overlay: 'Trondheim i desember:\nsola går ned 14:30',
    text: 'Så sola sist i oktober. Savner henne.',
    bg: 'bgNight',
    cast: [{ c: PURPLE, h: 'earmuffs', x: 50, y: 64, m: 'mSleep', dy: 1 }],
    props: [{ e: '🕯️', x: 70, y: 74, s: 34 }],
    video: false,
    tag: 'trondheim',
    comments: [
      ['dvitamin_dag', 'tran er en personlighet nå'],
      ['bergenseren', 'her har vi regn i stedet. skål'],
      ['nordlending', '14:30?? luksus'],
    ],
  },
  {
    user: '@realfag.fails',
    overlay: 'Isen utenfor Realfagbygget.\nHele kullet ser på.',
    text: 'Landet det. Nesten.',
    bg: 'bgSnow',
    cast: [
      { c: ORANGE, x: 48, y: 66, m: 'mSlip' },
      { c: BLUE, h: 'beanie', x: 18, y: 58, s: 62, dx: 1 },
      { c: GREEN, h: 'santa', x: 84, y: 58, s: 62, dx: -1 },
    ],
    video: true,
    tag: 'gløshaugen',
    comments: [
      ['strøbilen', 'vi strør i mars'],
      ['tuva_lesesal', 'så det live. beklager at jeg lo så høyt'],
      ['ortoped_ola', 'sees på legevakta 👋'],
    ],
  },
  {
    user: '@atb_lidelser',
    overlay: 'AtB-appen: «2 min»\nAtB-appen 10 min senere: «2 min»',
    text: 'Bussen er en myte.',
    bg: 'bgSnow',
    cast: [{ c: TEAL, x: 50, y: 62, snow: true, m: 'mSleep' }],
    props: [{ e: '🚏', x: 76, y: 58, s: 48 }],
    video: true,
    tag: 'trondheim',
    comments: [
      ['gikk_til_sluppen', 'gikk hele veien. var der før bussen'],
      ['sjåføren', 'jeg kjørte forbi deg. beklager'],
      ['nattbuss_nina', 'trenger bare en billett og et nytt liv'],
    ],
  },
  {
    user: '@a3_lesesal',
    overlay: 'Folk som legger jakka på plassen 07:00\nog kommer 14:00',
    text: 'Jakka har lest mer enn meg.',
    bg: 'bgA3',
    cast: [{ c: RED, h: 'santa', x: 30, y: 60, m: 'mShake', dx: 1 }],
    props: [
      { e: '🪑', x: 66, y: 66, s: 64 },
      { e: '🧥', x: 66, y: 56, s: 44 },
    ],
    video: true,
    tag: 'a3',
    comments: [
      ['jakkeeieren', 'jeg var på forelesning?? 😤'],
      ['lesesal_loven', 'paragraf 1: jakka eier plassen'],
      ['sondre.ntnu', 'har sett den jakka der siden august'],
    ],
  },
  {
    user: '@kollokviegruppa',
    overlay: 'Kollokviegruppa:\n5 min faglig, 2 timer hyttetur-planlegging',
    text: 'Vi har ikke åpnet boka, men hytta er booket.',
    bg: 'bgKantina',
    cast: [
      { c: BLUE, x: 26, y: 56, s: 70, m: 'mHop', dx: 1 },
      { c: PINK, h: 'santa', x: 74, y: 56, s: 70, m: 'mSway', dx: -1 },
      { c: GREEN, h: 'antlers', x: 38, y: 74, s: 70, dy: -1 },
      { c: ORANGE, x: 62, y: 74, s: 70, dy: -1, m: 'mHop' },
    ],
    props: [{ e: '📚', x: 50, y: 64, s: 30 }],
    video: false,
    tag: 'kollokvie',
    comments: [
      ['mats_gruppe3', 'HVEM tar med grillen'],
      ['studass_sindre', 'kollokvie betyr ikke det dere tror'],
      ['hyttesjefen', 'vipps 400 innen fredag'],
    ],
  },
  {
    user: '@eksamensvakta',
    overlay: 'Folk som leverer etter 30 minutter:\ngeni eller ga opp?',
    text: 'Ingen mellomting.',
    bg: 'bgExam',
    cast: [
      { c: BLUE, x: 22, y: 50, s: 56, dy: -1 },
      { c: GREEN, x: 50, y: 50, s: 56, dy: -1 },
      { c: PINK, x: 78, y: 50, s: 56, dx: -1 },
      { c: ORANGE, h: 'beanie', x: 64, y: 76, m: 'mHop', dx: 1 },
    ],
    video: true,
    tag: 'eksamen',
    comments: [
      ['det_var_meg', 'ga opp. har kont i august ☀️'],
      ['vakt_gunn', 'vi vet aldri heller'],
      ['frida.m', 'han fikk A. jeg hater det her'],
    ],
  },
  {
    user: '@studentbudsjett',
    overlay: 'Brødskive med brunost,\ndag 47',
    text: 'Dagens i kantina koster 129. Jeg har 12.',
    bg: 'bgRoom',
    cast: [{ c: GREEN, h: 'beanie', x: 50, y: 60, m: 'mHop', dy: 1 }],
    props: [{ e: '🍞', x: 50, y: 82, s: 40 }],
    video: true,
    tag: 'studentliv',
    comments: [
      ['kantinedama', 'vi har baguett til 69, vennen'],
      ['brunost_fan', 'brunost er ikke mat, det er identitet'],
      ['lånekassen', 'neste utbetaling: 15. januar 😇'],
    ],
  },
  {
    user: '@samfundet.etter.tolv',
    overlay: '«Bare én rolig en på Samfundet»\nKlokka 04:00:',
    text: 'Kom hjem med en annen jakke.',
    bg: 'bgParty',
    cast: [
      { c: RED, h: 'santa', x: 28, y: 62, m: 'mDance' },
      { c: PURPLE, h: 'crown', x: 52, y: 58, m: 'mDance' },
      { c: TEAL, h: 'antlers', x: 76, y: 62, m: 'mDance' },
    ],
    video: true,
    tag: 'samfundet',
    comments: [
      ['rolig_rolf', 'rolig en = åtte'],
      ['nattbussen', 'vi ses kl 03 🚌'],
      ['mamma', 'Hvorfor er du våken?'],
    ],
  },
  {
    user: '@koding.på.hybelen',
    overlay: 'Når koden kjører\npå første forsøk',
    text: 'Noe er galt. Noe er veldig galt.',
    bg: 'bgCode',
    cast: [{ c: BLUE, h: 'beanie', x: 50, y: 62, m: 'mZoom', dx: 1 }],
    video: true,
    tag: 'koding',
    comments: [
      ['senior_dev', 'sjekk at du kjører riktig fil'],
      ['segfault_sara', 'min kjører ikke på femtiende forsøk heller'],
      ['git_gud', 'du glemte å lagre'],
    ],
  },
  {
    user: '@gruppeprosjektet',
    overlay: 'git push --force\n23:50, dagen før innlevering',
    text: 'Tre ukers arbeid. Borte.',
    bg: 'bgCode',
    cast: [
      { c: RED, h: 'santa', x: 50, y: 56, m: 'mShake' },
      { c: GREEN, x: 22, y: 74, s: 64, dead: true },
      { c: PINK, x: 78, y: 74, s: 64, dead: true },
    ],
    video: true,
    tag: 'git',
    comments: [
      ['gruppemedlem_2', 'jeg har ikke tilgitt deg'],
      ['webdev_william', 'git reflog. takk meg senere'],
      ['studass_sindre', 'dette er grunnen til at vi har branches'],
    ],
  },
  {
    user: '@trondheimsliv',
    overlay: 'Når sola titter fram i fem minutter\ni Trondheim',
    text: 'Alle stoppet. Ingen sa noe. Vi bare stod der.',
    bg: 'bgSun',
    cast: [
      { c: BLUE, x: 22, y: 66, s: 64, dy: -1, m: 'mHop' },
      { c: ORANGE, h: 'santa', x: 42, y: 70, s: 64, dy: -1 },
      { c: PURPLE, x: 62, y: 66, s: 64, dy: -1, m: 'mHop' },
      { c: TEAL, h: 'earmuffs', x: 82, y: 70, s: 64, dy: -1 },
    ],
    video: false,
    tag: 'trondheim',
    comments: [
      ['fotosyntese_frida', 'ladet opp til februar'],
      ['meteorologen', 'neste gang: april'],
      ['ole.a3', 'så det fra A3. det var vakkert'],
    ],
  },
  {
    user: '@pensum.politiet',
    overlay: 'Foreleser: «dette kommer ikke på eksamen»\nEksamen:',
    text: 'Han lyver hvert eneste år.',
    bg: 'bgExam',
    cast: [
      { c: PINK, h: 'santa', x: 50, y: 60, s: 120, m: 'mZoom', dead: true },
    ],
    video: true,
    tag: 'eksamen',
    comments: [
      ['kont_kari', 'det kom i fjor også'],
      ['foreleseren', 'jeg sa «antakelig ikke»'],
      ['eksamensvakt', '😐'],
    ],
  },
  {
    user: '@førsteklassing',
    overlay: 'Meg i fadderuka vs.\nmeg i eksamensuka',
    text: 'Samme person. Tre måneder senere.',
    bg: 'bgParty',
    cast: [
      { c: RED, h: 'crown', x: 28, y: 60, m: 'mDance' },
      { c: RED, x: 72, y: 66, m: 'mSleep', dy: 1 },
    ],
    props: [{ e: '📚', x: 72, y: 82, s: 34 }],
    video: true,
    tag: 'studentliv',
    comments: [
      ['fadder_thomas', 'vi ses i fadderuka neste år 😉'],
      ['ida.dat', 'fadderuka-meg hadde aldri hørt om Big O'],
      ['mamma', 'LES NÅ'],
    ],
  },
  {
    user: '@moholt.livet',
    overlay: 'Brannalarmen på Moholt\n03:00, 14 minus',
    text: 'Noen lagde toast igjen.',
    bg: 'bgSnow',
    cast: [
      { c: BLUE, x: 18, y: 64, s: 60, m: 'mShake' },
      { c: PINK, h: 'earmuffs', x: 38, y: 66, s: 60, m: 'mShake' },
      { c: GREEN, x: 58, y: 64, s: 60, m: 'mShake' },
      { c: ORANGE, h: 'santa', x: 78, y: 66, s: 60, m: 'mShake' },
    ],
    props: [{ e: '🍞', x: 50, y: 40, s: 30, m: 'mSpin' }],
    video: true,
    tag: 'moholt',
    comments: [
      ['toastmannen', 'beklager'],
      ['moholt_beboer', 'tredje gang denne uka'],
      ['brannvesenet', 'vi kjenner veien nå'],
    ],
  },
  {
    user: '@prof.dancer',
    overlay: 'Foreleseren min har TikTok',
    text: 'Han danser til ABBA. Han har 40k følgere. Jeg har 12.',
    bg: 'bgParty',
    cast: [{ c: '#455a64', h: 'crown', x: 50, y: 60, s: 120, m: 'mDance' }],
    video: true,
    tag: 'ntnu',
    comments: [
      ['algdat_fan', 'pensum: dansetrinn'],
      ['prof.dancer', 'vi sees på eksamen 😘'],
      ['student_23', 'kan aldri se på ham på samme måte'],
    ],
  },
  {
    user: '@grunderhuset',
    overlay: 'KI-kalkulatoren™\nGaranterer A*',
    text: 'Sponset · *ikke garantert. Bruk koden GAUTE10.',
    bg: 'bgKantina',
    cast: [{ c: '#455a64', h: 'beanie', x: 40, y: 60, m: 'mHop', dx: 1 }],
    props: [{ e: '🧮', x: 70, y: 62, s: 54, m: 'mSway' }],
    video: true,
    tag: 'reklame',
    comments: [
      ['lurt_lars', 'kjøpte den. den sa at 2+2 = fisk'],
      ['forbrukerrådet', 'vi ser på saken'],
      ['gaute', 'DM for samarbeid 🚀'],
    ],
  },
  {
    user: '@tiktok',
    overlay: 'Du har scrollet lenge.\nTa en pause?',
    text: 'Bare én video til først.',
    bg: 'bgNight',
    cast: [{ c: RED, h: 'santa', x: 50, y: 62, s: 110, m: 'mSleep', dy: 1 }],
    video: false,
    tag: 'pause',
    comments: [
      ['deg', 'nei'],
      ['også_deg', 'én til'],
      ['klokka', '👀'],
    ],
  },
  {
    user: '@studass_sindre',
    overlay: 'Ting studassen sa\nsom reddet eksamen min',
    text: '',
    bg: 'bgA3',
    cast: [{ c: TEAL, x: 50, y: 62, s: 110, m: 'mHop', dy: 1 }],
    video: true,
    tag: 'studytok',
    comments: [
      ['takknemlig_tor', 'dette kom på eksamen!!'],
      ['studass_sindre', 'kontortid fredag 10–12 🙂'],
      ['lat_lise', 'for langt, så ikke'],
    ],
  },
  {
    user: '@studass_sindre',
    overlay: 'Pensum på 15 sekunder.\nDel 9',
    text: '',
    bg: 'bgA3',
    cast: [{ c: TEAL, x: 50, y: 62, s: 110, m: 'mSway', dy: 1 }],
    video: true,
    tag: 'studytok',
    comments: [
      ['kont_kari', 'hvorfor er dette bedre enn forelesningen'],
      ['studass_sindre', 'fordi jeg sier det fortere 🙂'],
      ['emma_k', 'lagret. skal se senere. kommer aldri til å se senere'],
    ],
  },
];

const likes = (n: number) => `${((n * 37) % 900) + 12}k`;

const Stage = ({ clip }: { clip: Clip }) => (
  <div className={cx(styles.stage, styles[clip.bg])}>
    {clip.props?.map((p, i) => (
      <span
        key={`p${i}`}
        className={cx(styles.prop, p.m && styles[p.m])}
        style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: p.s ?? 40 }}
      >
        {p.e}
      </span>
    ))}
    {clip.cast.map((a, i) => (
      <span
        key={`a${i}`}
        className={styles.actor}
        style={{ left: `${a.x}%`, top: `${a.y}%`, width: a.s ?? 96 }}
      >
        <img
          className={cx(a.m && styles[a.m])}
          src={spriteUrl({
            color: a.c,
            hat: a.h ?? 'none',
            trim: '#f2f2f2',
            dx: a.dx ?? 0,
            dy: a.dy ?? 0,
            dead: a.dead,
            snow: a.snow,
          })}
          alt=""
        />
      </span>
    ))}
  </div>
);

export const Feed = ({ g }: { g: Game }) => {
  const [order] = useState(() => {
    const list = shuffle(CLIPS.map((_, i) => i));
    while (CLIPS[list[0]].tag === 'studytok') list.push(list.shift()!);
    return list;
  });
  const [i, setI] = useState(0);
  const [liked, setLiked] = useState<number[]>([]);
  const [tips, setTips] = useState<Record<number, string>>({});
  const [comments, setComments] = useState(false);
  const startY = useRef<number | null>(null);
  const tapAt = useRef(0);
  const [hearts, setHearts] = useState<
    { id: number; x: number; y: number; r: number }[]
  >([]);
  const lastAt = useRef(0);
  const id = order[i % order.length];
  const clip = CLIPS[id];

  const next = () => {
    if (comments || performance.now() - lastAt.current < 280) return;
    lastAt.current = performance.now();
    const n = i + 1;
    if (CLIPS[order[n % order.length]].tag === 'studytok') {
      const tip = Math.random() < 0.35 ? hint(g) : null;
      setTips((t) => ({
        ...t,
        [n]: tip ?? 'Visste du at du kunne lest i stedet for å se på dette?',
      }));
    }
    if (g.scroll) g.scroll.count += 1;
    sfx.swipe();
    sfx.clip(n);
    setI(n);
  };
  const like = () => {
    if (liked.includes(i)) return;
    setLiked([...liked, i]);
    sfx.like();
  };
  const toggleComments = () => {
    setComments((c) => !c);
    sfx.click();
  };
  const step = useRef({ next, like, toggleComments });
  step.current = { next, like, toggleComments };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ([' ', 'ArrowDown', 's', 'Enter'].includes(e.key)) step.current.next();
      else if (e.key === 'l' || e.key === 'ArrowRight') step.current.like();
      else if (e.key === 'c') step.current.toggleComments();
      else if (e.key === 'Escape' || e.key === 'q') g.stopScroll();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [g]);

  return (
    <div className={styles.tiktok}>
      <div className={styles.phoneBar}>
        <span>{clockText(g.d.clock)}</span>
        <span>
          Følger · <b>For deg</b>
        </span>
        <span>5G</span>
      </div>
      <div
        key={i}
        className={styles.clip}
        onWheel={(e) => e.deltaY > 15 && next()}
        onPointerDown={(e) => (startY.current = e.clientY)}
        onPointerUp={(e) => {
          const swiped =
            startY.current !== null && startY.current - e.clientY > 30;
          startY.current = null;
          if (swiped) return next();
          if ((e.target as HTMLElement).closest(`button, .${styles.comments}`))
            return;
          const now = performance.now();
          if (now - tapAt.current > 320) {
            tapAt.current = now;
            return;
          }
          tapAt.current = 0;
          const rect = e.currentTarget.getBoundingClientRect();
          const heart = {
            id: now,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            r: Math.random() * 40 - 20,
          };
          setHearts((h) => [...h, heart]);
          window.setTimeout(
            () => setHearts((h) => h.filter((x) => x !== heart)),
            900,
          );
          like();
        }}
      >
        <Stage clip={clip} />
        <i className={styles.shade} />
        {hearts.map((h) => (
          <span
            key={h.id}
            className={styles.tapHeart}
            style={{ left: h.x, top: h.y, '--r': `${h.r}deg` } as CSSProperties}
          >
            ♥
          </span>
        ))}
        <p className={styles.overlayText}>{clip.overlay}</p>
        {!clip.video && (
          <span className={styles.carousel}>
            <i />
            <i />
            <i />
          </span>
        )}
        <div className={styles.side}>
          <button type="button" onClick={like}>
            {liked.includes(i) ? '❤️' : '🤍'}
            <small>{likes(id + i)}</small>
          </button>
          <button type="button" onClick={toggleComments}>
            💬<small>{((id * 53) % 900) + 40}</small>
          </button>
          <span>
            ↗<small>Del</small>
          </span>
        </div>
        <div className={styles.caption}>
          <b>{clip.user}</b>
          <p>{tips[i] ?? clip.text}</p>
          <small>
            #{clip.tag} #fyp · ♫ originallyd – {clip.user}
          </small>
        </div>
        {clip.video && <i className={styles.progress} />}
        {comments && (
          <div className={styles.comments}>
            <header>
              <b>{((id * 53) % 900) + 40} kommentarer</b>
              <button type="button" onClick={toggleComments}>
                ✕
              </button>
            </header>
            {clip.comments.map(([name, text], k) => (
              <p key={name + k}>
                <b>{name}</b>
                {text}
                <small>♡ {((id + k * 7) * 31) % 400}</small>
              </p>
            ))}
          </div>
        )}
      </div>
      <div className={styles.feedActions}>
        <button type="button" onClick={next}>
          Neste ▼
        </button>
        <button type="button" onClick={() => g.stopScroll()}>
          Legg vekk mobilen
        </button>
      </div>
    </div>
  );
};
