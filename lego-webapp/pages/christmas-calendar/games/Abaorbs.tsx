import { useEffect, useRef, useState, type CSSProperties } from 'react';
import abaCageImage from '../assets/AbaCage.webp';
import abaTekImage from '../assets/AbaTek.webp';
import drawCallImage from '../assets/DrawCall.webp';
import fullScreenImage from '../assets/FullScreen.webp';
import arrkomIcon from '../assets/arrkom.webp';
import backupIcon from '../assets/backup.webp';
import ossSomSpiserBananImage from '../assets/bananspisere.webp';
import bankomIcon from '../assets/bankom.webp';
import bedkomIcon from '../assets/bedkom.webp';
import fagkomIcon from '../assets/fagkom.webp';
import hsIcon from '../assets/ikon_hs.webp';
import koskomIcon from '../assets/koskom.webp';
import labambaIcon from '../assets/labamba.webp';
import prIcon from '../assets/pr.webp';
import readmeIcon from '../assets/readme.webp';
import revyIcon from '../assets/revy.webp';
import webkomIcon from '../assets/webkom.webp';
import abaKretsImage from '../assets/AbaKrets.webp';
import abaRapImage from '../assets/AbaRap.webp';
import abaPlaenkImage from '../assets/AbaPlænk.webp';
import abaKortImage from '../assets/AbaKort.webp';
import abaKaraokeImage from '../assets/AbaKaraoke.webp';
import styles from './Abaorbs.module.css';
import Puzzle, {
  CategoryOrbs,
  Hearts,
  categorySize,
  orbFills,
} from './AbaorbsPuzzles';

export type Progress = {
  solved: string[];
  mistakes: number;
  orbs: number;
  icons: number[];
  missed: { key: string; guess: string }[];
};

const TITLE = 'AbaOrbs';
const ORBS_TO_WIN = 6;

const ORB_ICONS = [
  { name: 'Webkom', src: webkomIcon },
  { name: 'PR', src: prIcon },
  { name: 'readme', src: readmeIcon },
  { name: 'LaBamba', src: labambaIcon },
  { name: 'Koskom', src: koskomIcon },
  { name: 'Arrkom', src: arrkomIcon },
  { name: 'Bedkom', src: bedkomIcon },
  { name: 'Fagkom', src: fagkomIcon },
  { name: 'Bankom', src: bankomIcon },
  { name: 'Revy', src: revyIcon },
  { name: 'Backup', src: backupIcon },
  { name: 'HS', src: hsIcon },
];

export const categories: Category[] = [
  {
    id: 'yellow',
    type: 'match',
    title: 'Opphavshistorier',
    description: 'Koble hvert kjente uttrykk til opphavet sitt.',
    hint: 'Finn historien eller tradisjonen bak den kjente betydningen.',
    leftLabel: 'Uttrykk',
    connector: 'kommer fra',
    rightLabel: 'Opphav',
    color: 'var(--lego-red-color)',
    pairs: [
      {
        left: 'Gå på limpinnen',
        right: 'Fuglefangst',
        note: 'Fugler ble fanget med pinner smurt inn med klebrig lim.',
      },
      {
        left: 'Kaste inn håndkleet',
        right: 'Boksing',
        note: 'Hjørnet kaster inn et håndkle for å gi opp kampen på vegne av bokseren.',
      },
      {
        left: 'Tjuvstarte',
        right: 'Løp',
        note: 'En løper som starter før startskuddet, har tjuvstartet.',
      },
      {
        left: 'Bryte isen',
        right: 'Skipsfart',
        note: 'Små skip brøt opp isen så større skip kunne komme fram.',
      },
      {
        left: 'Begrave stridsøksen',
        right: 'Fredsseremonier',
        note: 'Våpen ble begravet for å markere slutten på en konflikt.',
      },
      {
        left: 'Få blod på tann',
        right: 'Jakt',
        note: 'Rovdyr og jakthunder som har smakt blod, blir ivrigere etter mer.',
      },
    ],
  },
  {
    id: 'green',
    type: 'list',
    title: 'Revygruppene',
    description: 'Skriv inn alle gruppene i Revyen.',
    hint: 'Store og små bokstaver spiller ingen rolle.',
    placeholder: 'igjen …',
    color: 'var(--lego-red-color)',
    answers: [
      { text: 'Arring' },
      { text: 'Band' },
      { text: 'Dans' },
      { text: 'Kostyme', aliases: ['Kostymer'] },
      { text: 'Manus' },
      { text: 'PR-revy', aliases: ['PR'] },
      { text: 'Scene' },
      { text: 'Skuespill', aliases: ['Skuespiller', 'Skuespillere'] },
      { text: 'Sosial' },
      { text: 'Teknikk' },
    ],
  },
  {
    id: 'blue',
    type: 'sort',
    title: 'Interessegrupper',
    description: 'Sorter interessegruppene i ekte og oppdiktede.',
    hint: 'Noen finnes i dag, noen er lagt ned, og noen har aldri eksistert. Kanskje du blir inspirert til å gjennopplive en gammel en? Eller starte en ny?',
    color: 'var(--lego-red-color)',
    groups: ['Ekte', 'Oppdiktet'],
    items: [
      {
        text: 'AbaPlænk',
        image: abaPlaenkImage,
        group: 'Oppdiktet',
        note: 'Oppdiktet! Men planken på LaBamba tar ikke seg selv.',
      },
      {
        text: 'FullScreen',
        image: fullScreenImage,
        group: 'Ekte',
        note: 'Inaktiv. En gruppe for å arrangere filmvisning og bringe litt mer filmmagi inn i den triste og grå studenthverdagen.',
      },
      {
        text: 'AbaTek',
        image: abaTekImage,
        group: 'Ekte',
        note: 'Abakus interessegruppe for alle typer teknikere! Gruppen er åpen for alle som ønsker å jobbe med teknikk, uavhengig av erfaring.',
      },
      {
        text: 'AbaKrets',
        image: abaKretsImage,
        group: 'Oppdiktet',
        note: 'Har aldri funnes!',
      },
      {
        text: 'AbaRap',
        image: abaRapImage,
        group: 'Oppdiktet',
        note: 'Aldri eksistert, hva rimer på "Abakus"?',
      },
      {
        text: 'Oss som spiser banan',
        image: ossSomSpiserBananImage,
        group: 'Ekte',
        note: 'Inaktiv. Vi spiser bananer og koser oss!',
      },
      {
        text: 'AbaKort',
        image: abaKortImage,
        group: 'Oppdiktet',
        note: 'Oppdiktet! Men Abakus Pokerklubb har eksistert.',
      },
      {
        text: 'AbaCage',
        image: abaCageImage,
        group: 'Ekte',
        note: 'Spill cageball tidlig på søndager med oss, med eller uten hæng. Rist deg løs på søndagsmorgenen med litt cageball.',
      },
      {
        text: 'DrawCall',
        image: drawCallImage,
        group: 'Ekte',
        note: 'Inaktiv. En gruppe for de som liker å tegne.',
      },
      {
        text: 'AbaKaraoke',
        image: abaKaraokeImage,
        group: 'Oppdiktet',
        note: 'Har aldri funnes, utrolig nok!',
      },
    ],
  },
  {
    id: 'purple',
    type: 'match',
    title: 'Sitater',
    description: 'Koble hvert sitat til den som sa det.',
    hint: 'Alle sitatene er hentet fra Abakus sin sitatside.',
    leftLabel: 'Sitat',
    connector: 'ble sagt av',
    rightLabel: 'Hvem',
    color: 'var(--lego-red-color)',
    pairs: [
      {
        left: 'Jeg vet ikke hva forskjell på frontend og backend er. Jeg skriver bare alt i samme HTML fil',
        right: 'Mannen som skal på intervju på onsdag',
      },
      {
        left: 'Som plan B må jeg jo bare finne meg en gård å ta over!',
        right: 'Femteklassing (uten odel) stresset over arbeidslivet i vente',
      },
      {
        left: 'Det må jo være kaffe, rumpe, dass, plask…',
        right: 'Konteker som fortvilt prøver å løse utgavens konkurranse',
      },
      {
        left: 'Trust me, jeg er noe av det bedre du kan få fra Bærum',
        right: '5 klasse backer',
      },
      {
        left: 'Du har mange venner da, selv om du ikke har så mange studiepoeng',
        right: 'William om anonym Nestleder',
      },
      {
        left: 'Jeg tror ikke du får A, for jeg er mye smartere enn deg og jeg tror jeg får B',
        right: 'Han som kjenner andreklassejentene',
      },
      {
        left: 'Ctrl-z my balls',
        right: 'Hørt på vors før julebord',
      },
      {
        left: 'Oppriktig, jeg vil gjerne inspisere ballene dine',
        right: '4 klassing på guttedoen på julebord',
      },
    ],
  },
];

function emptyProgress(): Record<string, Progress> {
  return Object.fromEntries(
    categories.map((c) => [
      c.id,
      { solved: [], mistakes: 0, orbs: 0, icons: [], missed: [] },
    ]),
  );
}

const STORAGE_KEY = 'abaorbs-progress-v1';

type Saved = {
  progress: Record<string, Partial<Progress>>;
  orbCount: number;
};

function loadSaved(): { progress: Record<string, Progress>; orbCount: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    const base = emptyProgress();
    const progress = Object.fromEntries(
      categories.map((c) => {
        const keys =
          c.type === 'match'
            ? c.pairs.map((p) => p.left)
            : c.type === 'sort'
              ? c.items.map((i) => i.text)
              : c.answers.map((a) => a.text);
        const merged = { ...base[c.id], ...saved.progress?.[c.id] };
        return [
          c.id,
          {
            ...merged,
            solved: merged.solved.filter((k) => keys.includes(k)),
            missed: merged.missed.filter((m) => keys.includes(m.key)),
          },
        ];
      }),
    );
    return {
      progress,
      orbCount: Math.min(saved.orbCount ?? 0, ORB_ICONS.length),
    };
  } catch {
    return null;
  }
}

type Props = {
  onComplete?: () => void;
};

export default function Abaorbs({ onComplete }: Props) {
  const [progress, setProgress] =
    useState<Record<string, Progress>>(emptyProgress);
  const [orbCount, setOrbCount] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const saved = loadSaved();
    if (saved) {
      setProgress(saved.progress);
      setOrbCount(saved.orbCount);
      if (saved.orbCount >= ORBS_TO_WIN) onCompleteRef.current?.();
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, orbCount }));
    } catch {
      return;
    }
  }, [progress, orbCount, loaded]);

  const openCategory = categories.find((c) => c.id === openId);

  const handleUpdate = (id: string, next: Progress) => {
    const gained = next.orbs - progress[id].orbs;
    const nextCount = Math.min(orbCount + gained, ORB_ICONS.length);
    const newIcons = Array.from(
      { length: nextCount - orbCount },
      (_, i) => orbCount + i,
    );
    setProgress({
      ...progress,
      [id]: { ...next, icons: [...next.icons, ...newIcons] },
    });
    if (gained > 0) {
      setOrbCount(nextCount);
      if (orbCount < ORBS_TO_WIN && nextCount >= ORBS_TO_WIN) {
        setShowWin(true);
        onCompleteRef.current?.();
      }
    }
  };

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <span className={styles.headerSide} />
        <h1 className={styles.title} onClick={() => setOpenId(null)}>
          {TITLE}
        </h1>
        <button
          className={`${styles.iconButton} ${styles.headerSide}`}
          onClick={() => setShowHelp(true)}
          aria-label="Slik spiller du"
        >
          ?
        </button>
      </header>

      <div className={styles.orbRow}>
        {ORB_ICONS.map((icon, i) =>
          i < orbCount ? (
            <img
              key={icon.name}
              src={icon.src}
              alt={icon.name}
              title={icon.name}
              className={`${styles.orbIcon} ${styles.pop}`}
            />
          ) : (
            <span key={icon.name} className={styles.bigOrb} />
          ),
        )}
      </div>

      {openCategory ? (
        <Puzzle
          icons={progress[openCategory.id].icons.map((i) => ORB_ICONS[i].src)}
          category={openCategory}
          progress={progress[openCategory.id]}
          onUpdate={(p) => handleUpdate(openCategory.id, p)}
          onBack={() => setOpenId(null)}
        />
      ) : (
        <main className={styles.categoryList}>
          {categories.map((c) => {
            const p = progress[c.id];
            return (
              <button
                key={c.id}
                className={styles.categoryCard}
                style={{ '--accent': c.color } as CSSProperties}
                onClick={() => setOpenId(c.id)}
              >
                <div className={styles.categoryText}>
                  <h2>{c.title}</h2>
                  <p>{c.description}</p>
                </div>
                <div className={styles.categoryStatus}>
                  <CategoryOrbs
                    fills={orbFills(p, categorySize(c))}
                    icons={p.icons.map((i) => ORB_ICONS[i].src)}
                  />
                  <Hearts mistakes={p.mistakes} />
                </div>
              </button>
            );
          })}
        </main>
      )}

      {showHelp && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setShowHelp(false)}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button
              className={styles.modalClose}
              onClick={() => setShowHelp(false)}
            >
              ×
            </button>
            <h2>Slik spiller du</h2>
            <p>
              Velg en kategori, trykk på et element og deretter på det som hører
              sammen med det.
            </p>
            <p>
              Hver kategori har tre orber. Løs en tredjedel av parene for å få
              den første orben, to tredjedeler for den andre og alle for den
              tredje.
            </p>
            <p>
              Hvert feil svar koster et hjerte. Etter tre feil i en kategori
              beholder du orbene du har, men du kan ikke få flere der.
            </p>
            <p>
              Orbene deles ut i en fast rekkefølge, uansett hvilken kategori du
              får dem i. Den siste får bare de som klarer alt.
            </p>
            <p>Samle {ORBS_TO_WIN} orber for å vinne.</p>
          </div>
        </div>
      )}

      {showWin && (
        <div className={styles.modalBackdrop} onClick={() => setShowWin(false)}>
          <div
            className={`${styles.modal} ${styles.win}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.orbRow}>
              {ORB_ICONS.slice(0, orbCount).map((icon, i) => (
                <img
                  key={icon.name}
                  src={icon.src}
                  alt={icon.name}
                  title={icon.name}
                  className={`${styles.orbIcon} ${styles.pop}`}
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
            <h2>Du vant!</h2>
            <p>Du samlet {orbCount} orber.</p>
            <div className={styles.modalActions}>
              <button
                className={styles.actionButton}
                onClick={() => setShowWin(false)}
              >
                Spill videre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export type Pair = {
  left: string;
  right: string;
  note?: string;
};

export type SortItem = {
  text: string;
  group: string;
  note?: string;
  image?: string;
};

type BaseCategory = {
  id: string;
  title: string;
  description: string;
  hint: string;
  color: string;
};

export type MatchCategory = BaseCategory & {
  type: 'match';
  leftLabel: string;
  connector: string;
  rightLabel: string;
  pairs: Pair[];
};

export type SortCategory = BaseCategory & {
  type: 'sort';
  groups: string[];
  items: SortItem[];
};

export type ListAnswer = {
  text: string;
  aliases?: string[];
};

export type ListCategory = BaseCategory & {
  type: 'list';
  placeholder: string;
  answers: ListAnswer[];
};

export type Category = MatchCategory | SortCategory | ListCategory;
