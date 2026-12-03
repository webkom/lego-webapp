import { useState, type FormEvent } from 'react';
import styles from './Abaorbs.module.css';
import type { ListCategory } from './Abaorbs';
import type { BoardProps } from './AbaorbsPuzzles';

const normalize = (value: string) =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export default function ListBoard({
  category,
  solved,
  onAnswer,
}: BoardProps<ListCategory>) {
  const [input, setInput] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const remaining = category.answers.length - solved.length;
  const finished = remaining === 0;
  const found = category.answers.filter((a) => solved.includes(a.text));

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2000);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const guess = normalize(input);
    if (!guess) return;

    const match = category.answers.find((a) =>
      [a.text, ...(a.aliases ?? [])].some((v) => normalize(v) === guess),
    );

    if (match && solved.includes(match.text)) {
      flash(`Du har allerede funnet ${match.text}.`);
    } else if (match) {
      onAnswer(match.text, true);
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      flash(`«${input.trim()}» er ikke riktig.`);
      onAnswer(input.trim(), false);
    }
    setInput('');
  };

  return (
    <>
      {finished ? (
        <p className={styles.completeMessage}>Du fant alle sammen!</p>
      ) : (
        <form className={styles.listForm} onSubmit={submit}>
          <input
            className={
              shake ? `${styles.listInput} ${styles.shake}` : styles.listInput
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`${remaining} ${category.placeholder}`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className={styles.listSubmit}
            aria-label="Send inn"
          >
            ↵
          </button>
        </form>
      )}
      <p className={styles.listMessage}>{message ?? ' '}</p>
      <div className={styles.chips}>
        {found.map((a) => (
          <span key={a.text} className={`${styles.listChip} ${styles.pop}`}>
            {a.text}
          </span>
        ))}
      </div>
      <div className={styles.listSpacer} />
    </>
  );
}
