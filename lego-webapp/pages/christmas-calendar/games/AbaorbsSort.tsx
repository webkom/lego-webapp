import { useState } from 'react';
import styles from './Abaorbs.module.css';
import type { SortCategory } from './Abaorbs';
import type { BoardProps } from './AbaorbsPuzzles';

export default function SortBoard({
  category,
  solved,
  missed,
  onAnswer,
}: BoardProps<SortCategory>) {
  const order = category.items;
  const [openItem, setOpenItem] = useState<string | null>(null);

  const guessFor = (text: string) => missed.find((m) => m.key === text)?.guess;
  const isDone = (text: string) =>
    solved.includes(text) || guessFor(text) !== undefined;
  const finished = category.items.every((i) => isDone(i.text));

  const remaining = (group: string) =>
    category.items.filter((i) => i.group === group && !isDone(i.text)).length;

  const choose = (text: string, group: string) => {
    const item = category.items.find((i) => i.text === text);
    const correct = item?.group === group;
    setOpenItem(null);
    onAnswer(text, correct, correct ? undefined : group);
  };

  return (
    <>
      {finished && <p className={styles.completeMessage}>Alt er sortert!</p>}
      <div className={styles.sortList}>
        {order.map((item) => {
          const guess = guessFor(item.text);
          const isSolved = isDone(item.text);
          const isOpen = openItem === item.text && !isSolved;
          return (
            <div key={item.text} className={styles.sortRow}>
              <div
                className={
                  isSolved
                    ? styles.sortRowHead
                    : `${styles.sortRowHead} ${styles.sortTappable}`
                }
                onMouseEnter={() => !isSolved && setOpenItem(item.text)}
                onMouseLeave={() => setOpenItem(null)}
                onClick={() => !isSolved && setOpenItem(item.text)}
              >
                <span className={styles.sortName}>
                  {item.image && (
                    <img src={item.image} alt="" className={styles.sortImage} />
                  )}
                  {item.text}
                </span>
                {isSolved && guess === undefined && (
                  <span className={`${styles.groupBadge} ${styles.pop}`}>
                    {item.group}
                  </span>
                )}
                {guess !== undefined && (
                  <span
                    className={`${styles.groupBadge} ${styles.missedBadge} ${styles.pop}`}
                  >
                    <s className={styles.wrongGuess}>{guess}</s>
                    <span>→</span>
                    <span>{item.group}</span>
                    <span className={styles.brokenHeart}>♡</span>
                  </span>
                )}
                {isOpen && (
                  <div
                    className={styles.groupButtons}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {category.groups.map((group) => {
                      const left = remaining(group);
                      return (
                        <div key={group} className={styles.groupOption}>
                          <button
                            className={styles.groupButton}
                            disabled={left === 0}
                            onClick={() => choose(item.text, group)}
                          >
                            {group}
                          </button>
                          <span className={styles.groupCount}>
                            <strong>{left}</strong> igjen
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              {isSolved && item.note && (
                <p className={styles.sortNote}>{item.note}</p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
