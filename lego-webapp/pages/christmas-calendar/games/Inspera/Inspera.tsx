import cx from 'classnames';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Menu,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import { useCurrentUser } from '~/redux/slices/auth';
import styles from './Inspera.module.css';
import type { ReactNode } from 'react';

const EXAM_TITLE = 'Luke 1 H26, ABA6767 Julekalender Grunnkurs';
const TASK_TITLE = 'Mystisk funksjon';
const TASK_CODE = `def myst(tall1, tall2, nr):
    for i in range(2, nr):
        nytt = tall1 + tall2
        tall1 = tall2
        tall2 = nytt
    return nytt`;
const OPTIONS = ['5', '8.0', '8', '13.0', '13'];
const CORRECT_OPTION = 2;

type View = 'overview' | 'info' | 'task' | 'submit';
const VIEW_ORDER: View[] = ['overview', 'info', 'task', 'submit'];

type Props = {
  onComplete?: () => void;
};

const Inspera = ({ onComplete }: Props) => {
  const [view, setView] = useState<View>('overview');
  const [answer, setAnswer] = useState<number | null>(null);
  const [flagged, setFlagged] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [submittedAnswer, setSubmittedAnswer] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const user = useCurrentUser();

  const answered = answer !== null;
  const viewIndex = VIEW_ORDER.indexOf(view);

  const goTo = (next: View) => {
    setView(next);
    setConfirming(false);
  };

  const submit = () => {
    setConfirming(false);
    setSubmitted(true);
    setSubmittedAnswer(answer);
    if (answer === CORRECT_OPTION) onComplete?.();
  };

  const retry = () => {
    setSubmitted(false);
    setSubmittedAnswer(null);
    setAnswer(null);
    setFlagged(false);
    goTo('overview');
  };

  return (
    <div className={styles.inspera}>
      <header className={styles.topBar}>
        <span className={styles.candidate}>{user?.id}</span>
        <span className={styles.topIcons}>
          <Wifi size={24} strokeWidth={2.5} />
          <Menu size={26} strokeWidth={2.5} />
        </span>
      </header>

      <main className={styles.main}>
        {view === 'overview' && (
          <Overview answered={answered} flagged={flagged} goTo={goTo} />
        )}
        {view === 'info' && <InfoPage />}
        {view === 'task' && (
          <TaskPage
            answer={answer}
            setAnswer={submitted ? undefined : setAnswer}
            flagged={flagged}
            toggleFlag={() => setFlagged((f) => !f)}
          />
        )}
        {view === 'submit' && (
          <SubmitPage
            answered={answered}
            submitted={submitted}
            correct={submittedAnswer === CORRECT_OPTION}
            confirming={confirming}
            setConfirming={setConfirming}
            submit={submit}
            retry={retry}
            goTo={goTo}
          />
        )}
      </main>

      <div className={styles.arrows}>
        <button
          type="button"
          aria-label="Forrige"
          className={styles.arrow}
          disabled={viewIndex === 0}
          onClick={() => goTo(VIEW_ORDER[viewIndex - 1])}
        >
          <ChevronLeft size={34} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label="Neste"
          className={styles.arrow}
          disabled={viewIndex === VIEW_ORDER.length - 1}
          onClick={() => goTo(VIEW_ORDER[viewIndex + 1])}
        >
          <ChevronRight size={34} strokeWidth={1.5} />
        </button>
      </div>

      <nav className={styles.bottomBar}>
        <button
          type="button"
          aria-label="Oversikt"
          className={cx(
            styles.navOverview,
            view === 'overview' && styles.active,
          )}
          onClick={() => goTo('overview')}
        >
          <ListOrdered size={24} />
        </button>
        <button
          type="button"
          aria-label="Informasjon"
          className={cx(
            styles.navItem,
            styles.navAnswered,
            view === 'info' && styles.active,
          )}
          onClick={() => goTo('info')}
        >
          <span className={styles.infoIcon}>i</span>
        </button>
        <button
          type="button"
          aria-label="Oppgave 1"
          className={cx(
            styles.navItem,
            answered && styles.navAnswered,
            view === 'task' && styles.active,
          )}
          onClick={() => goTo('task')}
        >
          1
          {flagged && (
            <Bookmark
              size={12}
              fill="currentColor"
              className={styles.navFlag}
            />
          )}
        </button>
        <span className={styles.navFill} />
        <button
          type="button"
          aria-label="Lever"
          className={cx(styles.navSubmit, view === 'submit' && styles.active)}
          onClick={() => goTo('submit')}
        >
          <Check size={26} strokeWidth={3.5} />
        </button>
      </nav>
    </div>
  );
};

const Overview = ({
  answered,
  flagged,
  goTo,
}: {
  answered: boolean;
  flagged: boolean;
  goTo: (view: View) => void;
}) => (
  <>
    <div className={styles.overviewHeader}>
      <h1 className={styles.examTitle}>{EXAM_TITLE}</h1>
      <div className={styles.tabs}>
        <span className={cx(styles.tab, styles.tabActive)}>
          Alle oppgaver (1)
        </span>
        <span className={styles.tab}>Ikke besvart ({answered ? 0 : 1})</span>
      </div>
    </div>
    <div className={styles.content}>
      <TaskTable
        section="Informasjon"
        rows={[
          {
            number: <span className={styles.infoIcon}>i</span>,
            title: 'Velkommen til webkom sin julekalender!',
            type: 'Informasjon eller ressurser',
            onClick: () => goTo('info'),
          },
        ]}
      />
      <TaskTable
        section="Kodeforståelse"
        rows={[
          {
            number: '1',
            title: TASK_TITLE,
            type: 'Flervalg',
            flagged,
            onClick: () => goTo('task'),
          },
        ]}
      />
    </div>
  </>
);

type Row = {
  number: ReactNode;
  title: string;
  type: string;
  flagged?: boolean;
  onClick: () => void;
};

const TaskTable = ({ section, rows }: { section: string; rows: Row[] }) => (
  <section className={styles.table}>
    <div className={styles.tableSection}>{section}</div>
    <div className={cx(styles.tableRow, styles.tableHead)}>
      <span>Oppgave</span>
      <span>Tittel</span>
      <span>Oppgavetype</span>
    </div>
    {rows.map((row) => (
      <button
        type="button"
        key={row.title}
        className={cx(styles.tableRow, styles.tableBody)}
        onClick={row.onClick}
      >
        <span className={styles.tableNumber}>{row.number}</span>
        <span>
          {row.title}
          {row.flagged && (
            <Bookmark
              size={14}
              fill="currentColor"
              className={styles.inlineFlag}
            />
          )}
        </span>
        <span>{row.type}</span>
      </button>
    ))}
  </section>
);

const InfoPage = () => (
  <div className={styles.content}>
    <article className={styles.question}>
      <h2 className={styles.questionTitle}>
        Velkommen til Webkom sin julekalender!
      </h2>
      <div className={styles.questionBody}>
        <p>
          Kom tilbake hver dag frem til jul for nye luker og utfordringer.
          Fullfør alle 24 for å vinne det eksklusive julekalendertrofeet!
        </p>
        <p>
          Tillatte hjelpemidler: Ingen. Lykke til, og god jul!{' '}
          <span aria-hidden>🎄</span>
        </p>
      </div>
    </article>
  </div>
);

const TaskPage = ({
  answer,
  setAnswer,
  flagged,
  toggleFlag,
}: {
  answer: number | null;
  setAnswer?: (answer: number | null) => void;
  flagged: boolean;
  toggleFlag: () => void;
}) => (
  <div className={styles.content}>
    <article className={styles.question}>
      <div className={styles.questionHeader}>
        <div>
          <div className={styles.questionNumber}>Oppgave 1</div>
          <h2 className={styles.questionTitle}>{TASK_TITLE}</h2>
        </div>
        <button
          type="button"
          className={cx(styles.flagButton, flagged && styles.flagged)}
          onClick={toggleFlag}
          aria-pressed={flagged}
        >
          <Bookmark size={18} fill={flagged ? 'currentColor' : 'none'} />
          {flagged ? 'Flagget' : 'Flagg oppgave'}
        </button>
      </div>
      <div className={styles.questionBody}>
        <pre className={styles.code}>{TASK_CODE}</pre>
        <p>Gitt funksjonen over, hva skrives ut når følgende kode kjøres?</p>
        <pre className={styles.code}>print(myst(0,1,7))</pre>
        <p className={styles.choose}>Velg ett alternativ:</p>
        <div className={styles.options} role="radiogroup">
          {OPTIONS.map((option, index) => (
            <label
              key={option}
              className={cx(
                styles.option,
                answer === index && styles.optionSelected,
                !setAnswer && styles.optionDisabled,
              )}
            >
              <input
                type="radio"
                name="myst"
                checked={answer === index}
                disabled={!setAnswer}
                onChange={() => setAnswer?.(index)}
              />
              <span className={styles.radio} />
              {option}
            </label>
          ))}
        </div>
        {answer !== null && setAnswer && (
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => setAnswer(null)}
          >
            Fjern svar
          </button>
        )}
      </div>
    </article>
  </div>
);

const SubmitPage = ({
  answered,
  submitted,
  correct,
  confirming,
  setConfirming,
  submit,
  retry,
  goTo,
}: {
  answered: boolean;
  submitted: boolean;
  correct: boolean;
  confirming: boolean;
  setConfirming: (confirming: boolean) => void;
  submit: () => void;
  retry: () => void;
  goTo: (view: View) => void;
}) => {
  if (submitted) {
    return (
      <div className={styles.content}>
        <article className={cx(styles.question, styles.submitCard)}>
          <div className={styles.submittedIcon}>
            <Check size={40} strokeWidth={3} />
          </div>
          <h2 className={styles.submitTitle}>Besvarelsen din er levert</h2>
          <p>
            {EXAM_TITLE}
            <br />
            Levert{' '}
            {new Date().toLocaleString('nb-NO', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
          </p>
          <div
            className={cx(
              styles.result,
              correct ? styles.resultPass : styles.resultFail,
            )}
          >
            <strong>Resultat: {correct ? '1' : '0'} / 1 poeng</strong>
            <span>
              {correct
                ? 'Gratulerer, du har bestått! Luken er fullført.'
                : 'Ikke bestått. Prøv igjen – kanskje Python-tolken i hodet trenger en kopp gløgg?'}
            </span>
          </div>
          {!correct && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={retry}
            >
              Start nytt forsøk
            </button>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className={styles.content}>
      <article className={cx(styles.question, styles.submitCard)}>
        <h2 className={styles.submitTitle}>Lever besvarelse</h2>
        <p>{EXAM_TITLE}</p>
        <div className={styles.status}>
          <div>
            <span className={styles.statusNumber}>{answered ? 1 : 0}</span>
            <span>Besvart</span>
          </div>
          <div>
            <span className={styles.statusNumber}>{answered ? 0 : 1}</span>
            <span>Ikke besvart</span>
          </div>
        </div>
        {!answered && (
          <p className={styles.warning}>
            Du har ikke besvart alle oppgavene.{' '}
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => goTo('task')}
            >
              Gå til oppgave 1
            </button>
          </p>
        )}
        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => setConfirming(true)}
        >
          Lever nå
        </button>
      </article>

      {confirming && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modal} role="dialog" aria-modal="true">
            <h3>Er du sikker på at du vil levere?</h3>
            <p>Når du har levert, kan du ikke lenger endre besvarelsen din.</p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setConfirming(false)}
              >
                Avbryt
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={submit}
              >
                Lever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inspera;
