import { useMemo, useState, type CSSProperties } from 'react';
import styles from './Abaorbs.module.css';
import ListBoard from './AbaorbsList';
import SortBoard from './AbaorbsSort';
import type { Category, MatchCategory, Progress } from './Abaorbs';

type Side = 'left' | 'right';

type Props = {
  category: Category;
  progress: Progress;
  onUpdate: (next: Progress) => void;
  onBack: () => void;
  icons: string[];
};

export type BoardProps<C extends Category> = {
  category: C;
  solved: string[];
  missed: Progress['missed'];
  onAnswer: (key: string, correct: boolean, guess?: string) => void;
};

export const MAX_MISTAKES = 3;

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function categorySize(category: Category): number {
  if (category.type === 'match') return category.pairs.length;
  if (category.type === 'sort') return category.items.length;
  return category.answers.length;
}

export function orbFills(progress: Progress, total: number): number[] {
  const locked = progress.mistakes >= MAX_MISTAKES;
  return [0, 1, 2].map((i) => {
    if (i < progress.orbs) return 1;
    if (locked) return 0;
    return Math.min(Math.max((progress.solved.length * 3) / total - i, 0), 1);
  });
}

export function CategoryOrbs({
  fills,
  icons,
}: {
  fills: number[];
  icons: string[];
}) {
  return (
    <div className={styles.smallOrbs}>
      {fills.map((f, i) =>
        icons[i] ? (
          <img
            key={i}
            src={icons[i]}
            alt=""
            className={`${styles.smallOrbIcon} ${styles.pop}`}
          />
        ) : (
          <span
            key={i}
            className={styles.smallOrb}
            style={{ '--fill': `${f * 360}deg` } as CSSProperties}
          />
        ),
      )}
    </div>
  );
}

export function Hearts({ mistakes }: { mistakes: number }) {
  return (
    <div className={styles.hearts}>
      {Array.from({ length: MAX_MISTAKES }, (_, i) => (
        <span
          key={i}
          className={
            i < MAX_MISTAKES - mistakes
              ? styles.heart
              : `${styles.heart} ${styles.lost}`
          }
        >
          ♥
        </span>
      ))}
    </div>
  );
}

function MatchBoard({ category, solved, onAnswer }: BoardProps<MatchCategory>) {
  const leftOrder = useMemo(
    () => shuffle(category.pairs.map((p) => p.left)),
    [category.pairs],
  );
  const rightOrder = useMemo(
    () => shuffle(category.pairs.map((p) => p.right)),
    [category.pairs],
  );
  const [selected, setSelected] = useState<{
    side: Side;
    value: string;
  } | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);

  const solvedPairs = category.pairs.filter((p) => solved.includes(p.left));
  const solvedRights = solvedPairs.map((p) => p.right);
  const remainingLeft = leftOrder.filter(
    (v) =>
      !solved.includes(v) &&
      !(selected?.side === 'left' && selected.value === v),
  );
  const remainingRight = rightOrder.filter(
    (v) =>
      !solvedRights.includes(v) &&
      !(selected?.side === 'right' && selected.value === v),
  );
  const finished = solved.length === category.pairs.length;

  const pick = (side: Side, value: string) => {
    if (!selected || selected.side === side) {
      setSelected({ side, value });
      return;
    }
    const left = side === 'left' ? value : selected.value;
    const right = side === 'right' ? value : selected.value;
    const pair = category.pairs.find((p) => p.left === left);
    const correct = !!pair && pair.right === right;
    setSelected(null);
    if (!correct) {
      setWrong([left, right]);
      setTimeout(() => setWrong([]), 500);
    }
    onAnswer(left, correct);
  };

  const chip = (side: Side, value: string) => (
    <button
      key={value}
      className={
        wrong.includes(value) ? `${styles.chip} ${styles.shake}` : styles.chip
      }
      onClick={() => pick(side, value)}
    >
      {value}
    </button>
  );

  const slot = (side: Side, label: string) =>
    selected?.side === side ? (
      <button
        className={`${styles.chip} ${styles.selected}`}
        onClick={() => setSelected(null)}
      >
        {selected.value}
      </button>
    ) : (
      <span className={styles.slotLabel}>{label}</span>
    );

  return (
    <>
      {finished ? (
        <p className={styles.completeMessage}>Alle parene er funnet!</p>
      ) : (
        <>
          <div className={styles.chips}>
            {remainingLeft.map((v) => chip('left', v))}
          </div>
          <div className={styles.matchRow}>
            <div>{slot('left', category.leftLabel)}</div>
            <span className={styles.connector}>{category.connector}</span>
            <div>{slot('right', category.rightLabel)}</div>
          </div>
          <div className={styles.chips}>
            {remainingRight.map((v) => chip('right', v))}
          </div>
        </>
      )}

      <div className={styles.solvedList}>
        {[...solvedPairs].reverse().map((p) => (
          <div key={p.left} className={styles.solvedCard}>
            <h3>
              {p.left} <span>{category.connector}</span> {p.right}
            </h3>
            {p.note && <p>{p.note}</p>}
          </div>
        ))}
      </div>
    </>
  );
}

export default function Puzzle({
  category,
  progress,
  onUpdate,
  onBack,
  icons,
}: Props) {
  const locked = progress.mistakes >= MAX_MISTAKES;
  const total = categorySize(category);
  const finished = progress.solved.length + progress.missed.length === total;

  const answer = (key: string, correct: boolean, guess?: string) => {
    if (correct) {
      const solved = [...progress.solved, key];
      const orbs = locked
        ? progress.orbs
        : Math.floor((solved.length * 3) / total);
      onUpdate({ ...progress, solved, orbs });
    } else {
      onUpdate({
        ...progress,
        mistakes: progress.mistakes + 1,
        missed:
          guess === undefined
            ? progress.missed
            : [...progress.missed, { key, guess }],
      });
    }
  };

  return (
    <main
      className={styles.puzzle}
      style={{ '--accent': category.color } as CSSProperties}
    >
      <div className={styles.puzzleTop}>
        <div>
          <h2>{category.title}</h2>
          <p>{category.description}</p>
        </div>
        <div className={styles.categoryStatus}>
          <CategoryOrbs fills={orbFills(progress, total)} icons={icons} />
          <Hearts mistakes={progress.mistakes} />
        </div>
      </div>
      <p className={styles.hint}>{category.hint}</p>

      {locked && !finished && (
        <p className={styles.lockedMessage}>
          Tom for hjerter. Du beholder orbene dine, men kan ikke få flere her.
        </p>
      )}

      {category.type === 'match' ? (
        <MatchBoard
          category={category}
          solved={progress.solved}
          missed={progress.missed}
          onAnswer={answer}
        />
      ) : category.type === 'list' ? (
        <ListBoard
          category={category}
          solved={progress.solved}
          missed={progress.missed}
          onAnswer={answer}
        />
      ) : (
        <SortBoard
          category={category}
          solved={progress.solved}
          missed={progress.missed}
          onAnswer={answer}
        />
      )}

      <button className={styles.actionButton} onClick={onBack}>
        ← hjem
      </button>
    </main>
  );
}
