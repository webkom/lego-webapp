import cx from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './ForsteEksamen.module.css';
import {
  EXAM_END,
  LEAVE_AFTER,
  answer,
  askCalc,
  chatting,
  chooseSeb,
  hush,
  leave,
  peek,
  raiseHand,
  toiletTalk,
  whisper,
} from './exam';
import { BOOKS, PRACTICE, QUESTIONS, TOPIC_NAMES, shuffle } from './questions';
import { sfx } from './sound';
import { spriteUrl } from './sprites';
import { DAYS, EXAM_DAY, clockText } from './state';
import type { Question } from './questions';
import type { Dialog, Game } from './state';
import type { CSSProperties } from 'react';

const LETTERS = ['A', 'B', 'C', 'D'];

const GRADE_LINES: Record<string, string> = {
  A: 'Foreleseren vil ha deg som studass neste år.',
  B: 'Solid. Mamma kommer til å skryte av det på julaften.',
  C: 'Midt på treet, akkurat som alle andre. Perfekt.',
  D: 'Ikke pent, men bestått er bestått.',
  E: 'Får du E, er du med! Abakuen har klart sin første eksamen.',
};

export type Item = {
  label: string;
  hint?: string;
  disabled?: boolean;
  onSelect: () => void;
};

export const Menu = ({
  items,
  className,
}: {
  items: Item[];
  className?: string;
}) => {
  const [at, setAt] = useState(0);
  const list = useRef(items);
  list.current = items;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const n = list.current.length;
      if (e.key === 'ArrowDown' || e.key === 's') setAt((i) => (i + 1) % n);
      else if (e.key === 'ArrowUp' || e.key === 'w')
        setAt((i) => (i - 1 + n) % n);
      else if (['Enter', 'e', 'E', ' '].includes(e.key)) {
        setAt((i) => {
          const item = list.current[i];
          if (item && !item.disabled) {
            sfx.click();
            window.setTimeout(item.onSelect, 0);
          }
          return i;
        });
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  useEffect(() => setAt((i) => Math.min(i, items.length - 1)), [items.length]);
  return (
    <ul className={cx(styles.menu, className)}>
      {items.map((item, i) => (
        <li key={`${item.label}${i}`}>
          <button
            type="button"
            disabled={item.disabled}
            className={cx(i === at && styles.menuAt)}
            onPointerEnter={() => setAt(i)}
            onClick={() => {
              sfx.click();
              item.onSelect();
            }}
          >
            <span className={styles.cursor}>{i === at ? '▶' : ''}</span>
            <span>{item.label}</span>
            {item.hint && <small>{item.hint}</small>}
          </button>
        </li>
      ))}
    </ul>
  );
};

export const DialogBox = ({
  dialog,
  onClose,
}: {
  dialog: Dialog;
  onClose: () => void;
}) => {
  const [line, setLine] = useState(0);
  const [shown, setShown] = useState(0);
  const text = dialog.lines[line] ?? '';
  const done = shown >= text.length;
  const last = line >= dialog.lines.length - 1;
  const next = useRef(() => {});
  useEffect(() => {
    setLine(0);
    setShown(0);
  }, [dialog]);
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => {
      setShown((n) => n + 2);
      if (shown % 4 === 0) sfx.talk(dialog.pitch);
    }, 26);
    return () => window.clearTimeout(timer);
  }, [shown, done, dialog.pitch]);
  next.current = () => {
    if (!done) return setShown(text.length);
    if (!last) {
      setLine(line + 1);
      setShown(0);
      sfx.click();
      return;
    }
    if (!dialog.choices) onClose();
  };
  const choosing = done && last && !!dialog.choices;
  useEffect(() => {
    if (choosing) return;
    const key = (e: KeyboardEvent) => {
      if (!['Enter', 'e', 'E', ' '].includes(e.key)) return;
      e.preventDefault();
      next.current();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [choosing]);
  return (
    <div className={styles.talk}>
      {choosing && (
        <Menu
          className={styles.choiceBox}
          items={dialog.choices!.map((c) => ({
            label: c.label,
            onSelect: c.run,
          }))}
        />
      )}
      <div className={styles.box} onClick={() => next.current()}>
        <span className={styles.nameTab}>{dialog.name}</span>
        <p>{text.slice(0, shown)}</p>
        {done && !choosing && <span className={styles.arrow}>▼</span>}
      </div>
    </div>
  );
};

const Box = ({
  title,
  children,
  wide,
  onSkip,
}: {
  title?: string;
  children: React.ReactNode;
  wide?: boolean;
  onSkip?: () => void;
}) => (
  <div className={cx(styles.box, styles.panel, wide && styles.wide)}>
    {onSkip && (
      <button type="button" className={styles.skip} onClick={onSkip}>
        Spol fram
      </button>
    )}
    {title && <h3>{title}</h3>}
    {children}
  </div>
);

export const StudyMenu = ({ g, onClose }: { g: Game; onClose: () => void }) => {
  const uni = g.atUni;
  const owned = PRACTICE.filter((p) => g.d.practice.includes(p.id));
  return (
    <Box title={uni ? 'Plass på A3' : 'Pulten hjemme'} wide>
      <p className={styles.small}>
        {uni
          ? 'Stille, varmt, stikkontakt. Fem sider per økt.'
          : 'Hjemme er det sofa, kjøleskap og Netflix. Bare tre sider per økt.'}
        {g.d.energy < 30 && ' Du er så trøtt at du mister en side.'} Batteri:{' '}
        {Math.round(g.d.battery)} %
      </p>
      {g.lastScroll && <p className={styles.warning}>{g.lastScroll}</p>}
      <Menu
        items={[
          ...BOOKS.map((b) => ({
            label: b.name,
            hint: '1 t 30',
            onSelect: () => g.openBook(b),
          })),
          ...owned.map((p) => ({
            label: `${p.name}${g.d.practiceDone.includes(p.id) ? ' ✓' : ''}`,
            hint: uni ? '2 t' : '2 t, bare 3 oppg.',
            onSelect: () => g.openPractice(p),
          })),
          {
            label: g.d.studentweb
              ? 'Meldt til eksamen ✓'
              : 'Meld deg til eksamen (StudentWeb)',
            hint: '5 min',
            disabled: g.d.studentweb,
            onSelect: () => g.laptop('studentweb'),
          },
          {
            label: g.d.seb
              ? 'Safe Exam Browser ✓'
              : 'Installer Safe Exam Browser',
            hint: uni ? '20 min' : '60 min, treg wifi',
            disabled: g.d.seb,
            onSelect: () => g.laptop('seb'),
          },
          {
            label: g.d.windows ? 'Windows er oppdatert ✓' : 'Oppdater Windows',
            hint: '40 min',
            disabled: g.d.windows,
            onSelect: () => g.laptop('windows'),
          },
          {
            label: 'Scroll TikTok',
            hint: 'litt pause',
            onSelect: () => g.startScroll(),
          },
          { label: 'Reis deg', onSelect: onClose },
        ]}
      />
      {owned.length === 0 && (
        <p className={styles.small}>
          Ingen øvingseksamener ennå. Skriveren på A3 og folk du møter kan ha
          noen.
        </p>
      )}
    </Box>
  );
};

type Answered = { q: Question; right: boolean };

const guessed = (qs: Question[]): Answered[] =>
  qs.map((q) => ({ q, right: Math.random() < 0.6 }));

const Quiz = ({
  qs,
  title,
  onDone,
  onSkip,
}: {
  qs: Question[];
  title: string;
  onDone: (answers: Answered[]) => void;
  onSkip: () => void;
}) => {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answered[]>([]);
  const order = useMemo(() => qs.map(() => shuffle([0, 1, 2, 3])), [qs]);
  const q = qs[i];
  if (!q) {
    const right = answers.filter((a) => a.right).length;
    return (
      <Box title={title}>
        <p>
          Du fikk {right} av {qs.length} riktige. Alt du leste husker du til
          eksamen.
        </p>
        <Menu items={[{ label: 'Ferdig', onSelect: () => onDone(answers) }]} />
      </Box>
    );
  }
  return (
    <Box wide onSkip={onSkip}>
      <span className={styles.small}>
        {title} · {i + 1} av {qs.length} · {TOPIC_NAMES[q.t]}
      </span>
      <h3>{q.q}</h3>
      {picked === null ? (
        <Menu
          key={i}
          items={order[i].map((o, k) => ({
            label: `${LETTERS[k]}  ${q.a[o]}`,
            onSelect: () => {
              setPicked(o);
              if (o === q.c) sfx.right();
              else sfx.wrong();
              setAnswers([...answers, { q, right: o === q.c }]);
            },
          }))}
        />
      ) : (
        <>
          <p className={picked === q.c ? styles.rightText : styles.wrongText}>
            {picked === q.c ? 'Riktig!' : `Feil. Svaret var «${q.a[q.c]}».`}
          </p>
          <p className={styles.why}>{q.why}</p>
          <Menu
            key={`next${i}`}
            items={[
              {
                label: 'Neste',
                onSelect: () => {
                  setPicked(null);
                  setI(i + 1);
                  sfx.page();
                },
              },
            ]}
          />
        </>
      )}
    </Box>
  );
};

export const BookSession = ({ g }: { g: Game }) => {
  const [page, setPage] = useState(0);
  const study = g.study!;
  const skip = () => g.learned(guessed(study.qs), 'book');
  if (page < study.facts.length)
    return (
      <Box wide onSkip={skip}>
        <span className={styles.small}>
          {study.book.name} · side {page + 1} av {study.facts.length}
        </span>
        <h3>Visste du? · {TOPIC_NAMES[study.facts[page].t]}</h3>
        <p className={styles.fact}>{study.facts[page].why}</p>
        <Menu
          key={page}
          items={[
            {
              label:
                page === study.facts.length - 1 ? 'Test deg selv' : 'Bla om',
              onSelect: () => {
                sfx.page();
                setPage(page + 1);
              },
            },
          ]}
        />
      </Box>
    );
  return (
    <Quiz
      qs={study.qs}
      title={study.book.name}
      onDone={(a) => g.learned(a, 'book')}
      onSkip={skip}
    />
  );
};

export const PracticeSession = ({ g }: { g: Game }) => {
  const p = g.practice!;
  const skip = () => g.learned(guessed(p.qs), 'practice');
  return (
    <Quiz
      qs={p.qs}
      title={p.set.name}
      onDone={(a) => g.learned(a, 'practice')}
      onSkip={skip}
    />
  );
};

export const BusStop = ({ g, onClose }: { g: Game; onClose: () => void }) => {
  const [riding, setRiding] = useState<'sluppen' | 'byen' | null>(null);
  const options = g.busOptions;
  useEffect(() => {
    if (!riding) return;
    sfx.bus();
    const timer = window.setTimeout(() => g.ride(riding), 2600);
    return () => window.clearTimeout(timer);
  }, [riding, g]);
  if (riding)
    return (
      <Box
        title={
          riding === 'sluppen'
            ? `Buss ${g.nextLine} mot Sluppen`
            : 'Bussen mot sentrum'
        }
      >
        <div className={styles.road}>
          <i className={styles.bus} />
        </div>
        <p className={styles.small}>
          Bussen kom etter {g.busWait} min. Du fikk sitteplass. Et lite mirakel.
        </p>
      </Box>
    );
  if (g.d.place === 'sluppenUte')
    return (
      <Box title="Bussholdeplassen">
        <p>Du har eksamen! Det går ingen buss bort herfra før du har levert.</p>
        <Menu items={[{ label: 'Tilbake', onSelect: onClose }]} />
      </Box>
    );
  return (
    <Box title="Bussholdeplassen">
      <p className={styles.small}>
        {options.length
          ? `Neste buss om ${g.busWait} min.`
          : 'Ingen buss du trenger nå. Bussen til Samfundet går tirsdag fra 19:00, og bussen til Sluppen på eksamensdagen.'}
      </p>
      <Menu
        items={[
          ...options.map((o) => ({
            label: o.name,
            onSelect: () => setRiding(o.to),
          })),
          { label: 'Gå videre', onSelect: onClose },
        ]}
      />
    </Box>
  );
};

export const AlarmPanel = ({ g }: { g: Game }) => (
  <Box title="Vekkerklokka">
    <p className={styles.small}>
      {g.d.day + 1 === EXAM_DAY
        ? 'I morgen er det eksamen 09:00 på Sluppen. Bussen tar 15 min og går hvert tiende minutt. Dørene stenger 09:30.'
        : 'Når vil du stå opp i morgen? Jo tidligere, jo flere ledige plasser på A3.'}
    </p>
    <Menu
      items={[
        ...[6 * 60 + 30, 7 * 60 + 30, 8 * 60 + 15].map((t) => ({
          label: clockText(t),
          onSelect: () => g.setAlarm(t),
        })),
        { label: 'Ingen alarm', onSelect: () => g.setAlarm(null) },
      ]}
    />
  </Box>
);

export const WakeUp = ({ g }: { g: Game }) => {
  const [hold, setHold] = useState(0);
  const holding = useRef(false);
  const ringing = g.d.alarm !== null && !g.d.overslept && !g.alarmSilenced;
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (ringing) sfx.alarm();
    }, 700);
    return () => window.clearInterval(timer);
  }, [ringing]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHold((h) => {
        const next = holding.current ? h + 0.06 : Math.max(0, h - 0.1);
        if (next >= 1) {
          holding.current = false;
          window.setTimeout(() => g.getUp(), 0);
          return 0;
        }
        return next;
      });
    }, 50);
    const down = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e')
        holding.current = true;
    };
    const up = () => (holding.current = false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [g]);
  return (
    <Box>
      <span className={styles.small}>{DAYS[g.d.day]}</span>
      <h2 className={cx(styles.clock, ringing && styles.ringing)}>
        {clockText(g.d.clock)}
      </h2>
      <p>
        {g.lastScroll
          ? g.lastScroll
          : g.d.overslept
            ? 'Du sov tvers gjennom alarmen. Energidrikker og søvn er ikke venner.'
            : ringing
              ? 'BIIP BIIP BIIP! Senga er så varm ...'
              : 'Du våknet av deg selv. Ingen alarm.'}
      </p>
      {g.d.day === EXAM_DAY && (
        <p className={styles.warning}>
          Eksamen 09:00 på Sluppen. Dørene stenger 09:30.
        </p>
      )}
      <div className={styles.choices}>
        {ringing && (
          <button type="button" onClick={() => g.snooze()}>
            Slumre (+9 min)
          </button>
        )}
        <button type="button" onClick={() => g.startScroll()}>
          Scroll TikTok
        </button>
        <button
          type="button"
          className={styles.hold}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            holding.current = true;
          }}
          onPointerUp={() => (holding.current = false)}
          onPointerCancel={() => (holding.current = false)}
          onLostPointerCapture={() => (holding.current = false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <i style={{ width: `${hold * 100}%` }} />
          <span>Stå opp (hold inne)</span>
        </button>
      </div>
    </Box>
  );
};

const BEATS = 10;
const BPM = 124;

export const Dance = ({ g }: { g: Game }) => {
  const [start] = useState(() => performance.now() / 1000 + 1.2);
  const [now, setNow] = useState(performance.now() / 1000);
  const [hits, setHits] = useState<boolean[]>([]);
  const beat = 60 / BPM;
  useEffect(() => {
    let frame = 0;
    const loop = () => {
      setNow(performance.now() / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  const t = (now - start) / beat;
  const finished = t > BEATS + 1;
  const tap = () => {
    const i = Math.round(t);
    if (i < 0 || i >= BEATS || hits.length > i) return;
    const hit = Math.abs(t - i) < 0.22;
    sfx.beat(hit);
    setHits([...hits, ...Array(Math.max(0, i - hits.length)).fill(false), hit]);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === ' ' && tap();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const score = hits.filter(Boolean).length;
  if (finished)
    return (
      <Box
        title={
          score >= 7
            ? 'Du eide dansegulvet!'
            : score >= 4
              ? 'Helt grei dansing.'
              : 'Det så ... modig ut.'
        }
      >
        <p>
          {score} av {BEATS} i takt. {score >= 5 ? '+mot til eksamen' : ''}
        </p>
        <Menu
          items={[
            {
              label: 'Ferdig',
              onSelect: () => {
                g.d.mot = Math.min(3, g.d.mot + (score >= 5 ? 1 : 0));
                g.pass(60);
                g.d.energy = Math.max(0, g.d.energy - 8);
                g.mode = 'world';
              },
            },
          ]}
        />
      </Box>
    );
  const phase = t - Math.floor(t);
  return (
    <div
      className={cx(styles.box, styles.panel, styles.dance)}
      onPointerDown={tap}
    >
      <h3>Trykk i takt!</h3>
      <div className={styles.beat}>
        <i
          style={{
            transform: `scale(${1.6 - Math.min(1, Math.abs(phase - 0.5) * 2) * 0.6})`,
          }}
        />
      </div>
      <p className={styles.small}>
        {Math.max(0, BEATS - Math.max(0, Math.floor(t)))} slag igjen · {score}{' '}
        truffet. Trykk, tapp eller mellomrom.
      </p>
    </div>
  );
};

const SebInstaller = ({
  pct,
  slow,
  clock,
}: {
  pct: number;
  slow: boolean;
  clock: string;
}) => (
  <div className={cx(styles.installWindow, styles.sebInstaller)}>
    <header className={styles.setupTitle}>
      <span>Safe Exam Browser Setup</span>
      <span className={styles.setupClose}>×</span>
    </header>
    <div className={styles.setupBody}>
      <div className={styles.setupHead}>
        <span className={styles.sebIcon}>SEB</span>
        <div>
          <h3>Installerer Safe Exam Browser</h3>
          <p className={styles.small}>
            {slow ? 'Hjemme-wifien er for treg ...' : 'Kopierer filer ...'}
          </p>
        </div>
      </div>
      <div className={styles.setupBar}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <p className={styles.setupDetail}>
        {Math.round(pct)} % fullført ·{' '}
        {slow ? 'treg wifi, hold ut' : 'krever administratorpassord'}
      </p>
      <p className={styles.small}>Klokka er {clock}</p>
    </div>
  </div>
);

const WINDOWS_STEPS = [
  'Ser etter oppdateringer',
  'Laster ned oppdateringer',
  'Installerer oppdateringer',
];

const WindowsUpdate = ({
  pct,
  clock,
  onAbort,
  onShutdown,
}: {
  pct: number;
  clock: string;
  onAbort?: () => void;
  onShutdown?: () => void;
}) => {
  const stage = Math.min(3, Math.floor(pct / (100 / 3)) + 1);
  return (
    <div className={cx(styles.installWindow, styles.windowsUpdate)}>
      {onAbort && (
        <button
          type="button"
          className={styles.winClose}
          aria-label="Avbryt Windows-oppdateringen"
          onClick={onAbort}
        >
          ×
        </button>
      )}
      <div className={styles.winLogo} aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <h3>Oppdaterer Windows</h3>
      <p className={styles.installSub}>
        {stage} av 3 · {WINDOWS_STEPS[stage - 1]}
      </p>
      <div className={styles.winBar}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <strong className={styles.winPct}>{Math.round(pct)} %</strong>
      <p className={styles.installHint}>
        Ikke slå av datamaskinen. Klokka er {clock}
      </p>
      {onShutdown && (
        <button type="button" className={styles.winExit} onClick={onShutdown}>
          Slå av PC-en og gå
        </button>
      )}
    </div>
  );
};

export const InstallBar = ({ g }: { g: Game }) => {
  const job = g.install!;
  const done = g.time >= job.until;
  const slow = job.job === 'seb' && !g.atUni;
  const progress = Math.min(
    1,
    Math.max(0, (g.time - job.start) / (job.until - job.start)),
  );
  const pct = progress * 100;
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => g.finishInstall(), 500);
    return () => window.clearTimeout(timer);
  }, [done, g]);
  return job.job === 'seb' ? (
    <SebInstaller pct={pct} slow={slow} clock={clockText(g.d.clock)} />
  ) : (
    <WindowsUpdate
      pct={pct}
      clock={clockText(g.d.clock)}
      onAbort={() => g.abortInstall(false)}
      onShutdown={() => g.abortInstall(true)}
    />
  );
};

export const ExamScreen = ({ g }: { g: Game }) => {
  const e = g.exam!;
  if (e.seb === 'ask')
    return (
      <div className={cx(styles.laptop, styles.inspera)}>
        <h3>Laptopen er klar</h3>
        <div className={styles.examActions}>
          <button type="button" onClick={() => chooseSeb(g, true)}>
            Start Safe Exam Browser
          </button>
          <button type="button" onClick={() => chooseSeb(g, false)}>
            Åpne Inspera i nettleseren
          </button>
        </div>
      </div>
    );
  if (e.seb === 'install' || e.seb === 'update') {
    const pct = Math.min(
      100,
      Math.max(
        0,
        (1 - (e.setupUntil - g.time) / (e.seb === 'install' ? 4 : 3)) * 100,
      ),
    );
    return e.seb === 'install' ? (
      <SebInstaller pct={pct} slow={false} clock={clockText(g.d.clock)} />
    ) : (
      <WindowsUpdate pct={pct} clock={clockText(g.d.clock)} />
    );
  }
  if (g.time < e.crashUntil)
    return (
      <div className={cx(styles.installWindow, styles.windowsCrash)}>
        <span className={styles.crashFace}>:(</span>
        <h3>PC-en din fikk et problem og må starte på nytt</h3>
        <p>Windows-oppdateringen ble aldri fullført.</p>
        <p className={styles.installSub}>Inspera starter på nytt ...</p>
        <p className={styles.installHint}>Klokka er {clockText(g.d.clock)}</p>
      </div>
    );
  if (e.toilet)
    return (
      <div className={cx(styles.box, styles.panel)}>
        <h3>På do</h3>
        {e.toilet.chat ? (
          <>
            <p>
              En student i køen lener seg mot deg og hvisker: «Psst! Hva svarte
              du på oppgave 4?»
            </p>
            <Menu
              items={[
                { label: 'Hvisk svaret', onSelect: () => toiletTalk(g, true) },
                {
                  label: 'Stirr rett fram og si ingenting',
                  onSelect: () => toiletTalk(g, false),
                },
              ]}
            />
          </>
        ) : (
          <p>
            En vakt venter utenfor. Du vasker hendene grundig for å få litt
            pause.
          </p>
        )}
      </div>
    );
  const q = QUESTIONS[e.qs[e.current]];
  const picked = e.answers[e.current];
  const tired = g.d.energy < 25;
  const noisy = chatting(g);
  const order =
    tired && Math.floor(g.time / 3) % 2
      ? [...e.order[e.current]].reverse()
      : e.order[e.current];
  const seen = g.d.seen.includes(q.id);
  const left = Math.max(0, EXAM_END - g.d.clock);
  const peekAnswer = e.peek && g.time < e.peek.until ? e.peek : null;
  const neighbour = peekAnswer
    ? (peekAnswer.side === 'left' ? e.left : e.right)[e.current]
    : null;
  const shake = tired || noisy;
  return (
    <div
      className={cx(
        styles.laptop,
        styles.inspera,
        g.nausea > 0.02 && styles.examNausea,
      )}
      style={{ '--n': g.nausea, '--d': g.drowsy } as CSSProperties}
    >
      {g.drowsy > 0.15 && <i className={styles.eyelids} />}
      <header className={styles.examHead}>
        <span>Inspera · TDT4001 Datateknologi grunnkurs</span>
        <strong className={cx(left < 30 && styles.warning)}>
          {clockText(g.d.clock)} · {Math.floor(left / 60)} t{' '}
          {Math.floor(left % 60)} min igjen
        </strong>
      </header>
      <div className={styles.dots}>
        {e.qs.map((_, i) => (
          <button
            key={i}
            type="button"
            className={cx(
              i === e.current && styles.dotNow,
              e.answers[i] !== null && styles.dotDone,
            )}
            onClick={() => {
              e.current = i;
              sfx.click();
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div
        className={cx(
          styles.question,
          shake && styles.shake,
          noisy && styles.chatterBlur,
        )}
      >
        <h3>{q.q}</h3>
        <div className={styles.options}>
          {order.map((o, k) => (
            <button
              key={o}
              type="button"
              disabled={noisy || e.ruledOut[e.current].includes(o)}
              className={cx(
                picked === o && styles.chosen,
                e.ruledOut[e.current].includes(o) && styles.ruled,
              )}
              onClick={() => answer(g, o)}
            >
              <b>{LETTERS[k]}</b> {q.a[o]}
            </button>
          ))}
        </div>
        {seen && (
          <p
            className={cx(styles.memory, g.nausea > 0.05 && styles.drunkMemory)}
          >
            <b>Du husker fra lesingen:</b> {q.why}
          </p>
        )}
      </div>
      {neighbour !== null && peekAnswer && (
        <p className={styles.peek}>
          {peekAnswer.side === 'left' ? 'Frida' : 'Kåre'} har krysset av for «
          {q.a[neighbour]}»
        </p>
      )}
      {e.whisper && g.time < e.whisper.until && (
        <p className={styles.peek}>
          {e.whisper.side === 'left' ? 'Frida' : 'Kåre'} hvisker:{' '}
          {e.whisper.text}
        </p>
      )}
      {e.message && g.time - e.message.at < 3 && (
        <p className={styles.notice}>{e.message.text}</p>
      )}
      <div className={styles.meters}>
        <span>
          Mistanke{' '}
          <i className={styles.meter}>
            <b
              style={{
                width: `${Math.min(100, e.suspicion)}%`,
                background: '#e53935',
              }}
            />
          </i>
        </span>
        <span>
          Do-trang{' '}
          <i className={styles.meter}>
            <b style={{ width: `${e.need}%`, background: '#fbc02d' }} />
          </i>
        </span>
      </div>
      <div className={styles.examActions}>
        <button type="button" onClick={() => e.current > 0 && (e.current -= 1)}>
          ◂ Forrige
        </button>
        <button type="button" onClick={() => e.current < 9 && (e.current += 1)}>
          Neste ▸
        </button>
        <button type="button" onClick={() => peek(g, 'left')}>
          Kikk på Frida
        </button>
        <button type="button" onClick={() => peek(g, 'right')}>
          Kikk på Kåre
        </button>
        <button type="button" onClick={() => whisper(g, 'left')}>
          Hvisk til Frida
        </button>
        <button type="button" onClick={() => whisper(g, 'right')}>
          Hvisk til Kåre
        </button>
        {g.d.aiCalc && (
          <button type="button" onClick={() => askCalc(g)}>
            Spør KI-kalkulatoren
          </button>
        )}
        <button type="button" onClick={() => raiseHand(g)}>
          ✋ Rekk opp hånda
        </button>
        {noisy && (
          <button
            type="button"
            className={styles.danger}
            onClick={() => hush(g)}
          >
            Hysj!
          </button>
        )}
        <button
          type="button"
          className={styles.danger}
          onClick={() => leave(g)}
        >
          Lever og gå {g.d.clock < LEAVE_AFTER ? '(lov fra 09:30)' : ''}
        </button>
      </div>
    </div>
  );
};

export const ResultScreen = ({
  g,
  onAgain,
  onRestart,
}: {
  g: Game;
  onAgain: () => void;
  onRestart: () => void;
}) => {
  const r = g.result!;
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    sfx.drumroll();
    const timer = window.setTimeout(() => {
      setRevealed(true);
      if (r.passed) sfx.passed();
      else sfx.failed();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [r]);
  if (!revealed)
    return (
      <Box>
        <h3>Sensuren er klar ...</h3>
      </Box>
    );
  const slept = g.d.sleptHours.map((h) => `${h} t`).join(' og ');
  return (
    <Box>
      <img
        className={styles.resultSprite}
        src={spriteUrl({
          color: '#d1201b',
          hat: 'santa',
          trim: '#f2f2f2',
          dx: 0,
          dy: 1,
          dead: !r.passed,
        })}
        alt=""
      />
      <h2 className={r.passed ? styles.pass : styles.fail}>
        {r.passed ? `Bestått! ${r.grade}` : 'Ikke bestått'}
      </h2>
      <p>{r.reason ?? `${r.score} av 10 riktige. ${GRADE_LINES[r.grade]}`}</p>
      <ul className={styles.recap}>
        <li>Lesøkter: {g.d.studied}</li>
        <li>
          Ting du husket: {g.d.seen.length} av {QUESTIONS.length}
        </li>
        <li>Søvn: {slept || 'nesten ingen'}</li>
        <li>Penger igjen: {g.d.money} kr</li>
      </ul>
      <Menu
        items={[
          ...(!r.passed
            ? [{ label: 'Prøv eksamensdagen igjen', onSelect: onAgain }]
            : []),
          {
            label: r.passed ? 'Spill igjen' : 'Start uka på nytt',
            onSelect: onRestart,
          },
        ]}
      />
    </Box>
  );
};

export const Splash = ({ onStart }: { onStart: () => void }) => {
  useEffect(() => {
    const key = () => onStart();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onStart]);
  return (
    <div className={styles.splash} onClick={onStart}>
      <div className={styles.snowfall} />
      <h1>
        Abakuas
        <br />
        første eksamen
      </h1>
      <div className={styles.splashArt}>
        <img
          src={spriteUrl({
            color: '#d1201b',
            hat: 'santa',
            trim: '#f2f2f2',
            dx: 0,
            dy: 1,
          })}
          alt=""
          className={styles.hero}
        />
        <span className={styles.paper}>TDT4001</span>
        <span className={styles.sweat}>💦</span>
      </div>
      <p className={styles.blink}>Trykk for å starte</p>
    </div>
  );
};
