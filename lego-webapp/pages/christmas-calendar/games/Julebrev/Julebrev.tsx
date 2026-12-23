import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { useEffect, useReducer, useRef, useState } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import Envelope from './Envelope';
import styles from './Julebrev.module.css';
import Mailbox from './Mailbox';
import Scene from './Scene';
import Sparks from './Sparks';
import StampArt, { STAMP_NAMES } from './StampArt';
import { BORDER_NAMES, borderColors } from './borders';
import {
  BORDERS,
  DEFAULT_TITLE,
  MAX_LENGTH,
  MAX_LETTERS,
  MIN_LENGTH,
  NAME_LENGTH,
  NO_NAME,
  STAMPS,
  TITLE_LENGTH,
  cleanText,
  fits,
} from './mailbag';
import { PostOffice } from './postOffice';
import { readSeen, writeSeen } from './seen';
import type { Border, Draft } from './mailbag';
import type { ReactNode } from 'react';

/** These have to match the animations in the css */
const OPEN_MS = 4500;
const SEND_MS = 4900;

type Phase = 'outside' | 'opening' | 'reading' | 'writing' | 'sending' | 'sent';

type Shown = Draft & {
  id: string;
  kind: 'own' | 'random' | 'santa';
};

/** For the very first one, and for those who are not logged in */
const SANTA: Shown = {
  id: 'webkom',
  kind: 'santa',
  title: DEFAULT_TITLE,
  name: 'Julehilsen fra alle i webkom',
  stamp: 'nisse',
  border: 'jul',
  text: 'Takk for at du har åpnet luker hele desember! Nå er det bare én ting igjen. Skriv noen gode ord til en annen, så har de et brev å åpne når de kommer hit.\n\nHa en riktig god jul!',
};

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const newId = (uid: number) =>
  `${uid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const Paper = ({
  border,
  children,
}: {
  border: Border;
  children: ReactNode;
}) => (
  <div className={styles.paper} style={borderColors(border)}>
    <div className={styles.sheetText}>{children}</div>
  </div>
);

type Props = {
  onComplete?: () => void;
};

const Julebrev = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = currentUser ? Number(currentUser.id) : 0;
  const firstName = currentUser?.firstName || 'deg';
  const slot = Number(usePageContext().routeParams.gameId);
  const recorded = Boolean(currentUser?.christmasSlots?.includes(slot));
  const guest = !token || !uid;

  const [phase, setPhase] = useState<Phase>('outside');
  const [shown, setShown] = useState<Shown | null>(null);
  const [draft, setDraft] = useState<Draft>({
    title: DEFAULT_TITLE,
    text: '',
    name: currentUser ? `Julehilsen fra ${currentUser.fullName}` : '',
    stamp: STAMPS[0],
    border: BORDERS[0],
  });
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const office = useRef<PostOffice | null>(null);
  /** Kept until the letter has arrived, so trying again never makes two */
  const draftId = useRef<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!token || !uid) return;
    setSeen(readSeen(uid));
    const next = new PostOffice(token, uid);
    next.onChange = redraw;
    office.current = next;
    return () => {
      next.close();
      office.current = null;
    };
  }, [token, uid]);

  const post = office.current;
  const ready = guest || Boolean(post?.synced && post.connected);
  const written = post?.written.length ?? 0;
  const own = post?.received;
  const canWrite = !guest && written < MAX_LETTERS;
  // Someone wrote a letter while you only had the one from Santa
  const newPost = !guest && !own && Boolean(post?.unread);
  /** You have opened every letter there is for you */
  const empty =
    Boolean(post?.synced) &&
    !newPost &&
    !post?.unseen(seen).length &&
    (Boolean(post?.hasPost) || seen.has(SANTA.id));

  // Also when the letter was written earlier, but never got saved on the profile
  useEffect(() => {
    if (written > 0 && !recorded) onCompleteRef.current?.();
  }, [written, recorded]);

  // The animations play in the css, and this moves on when they are over
  useEffect(() => {
    if (phase !== 'opening' && phase !== 'sending') return;
    const opening = phase === 'opening';
    const timer = window.setTimeout(
      () => setPhase(opening ? 'reading' : 'sent'),
      reducedMotion() ? 0 : opening ? OPEN_MS : SEND_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'reading') paper.current?.focus({ preventScroll: true });
    if (phase !== 'outside') root.current?.scrollIntoView({ block: 'nearest' });
  }, [phase]);

  const change = (changes: Partial<Draft>) =>
    setDraft((previous) => ({ ...previous, ...changes }));

  const open = (letter: Shown) => {
    if (!guest) {
      const opened = new Set(seen).add(letter.id);
      setSeen(opened);
      writeSeen(uid, opened);
    }
    setShown(letter);
    setPhase('opening');
  };

  /** Your own letter first, and random ones when you have answered it */
  const fetchLetter = async () => {
    if (!post) {
      open(SANTA);
      return;
    }
    setBusy(true);
    const letter =
      written && !newPost ? await post.draw(seen) : await post.receive(seen);
    setBusy(false);
    // Left the page while waiting
    if (office.current !== post) return;
    if (letter) {
      open({ ...letter, kind: letter.reader === uid ? 'own' : 'random' });
    } else if (!post.hasPost && !seen.has(SANTA.id)) {
      open(SANTA);
    } else {
      // Nothing left, so back to the mailbox that says it is empty
      setPhase('outside');
    }
  };

  const send = async () => {
    if (!post || busy || !fits(draft.text)) return;
    draftId.current ??= newId(uid);
    setBusy(true);
    setFailed(false);
    const arrived = await post.send(draftId.current, draft);
    setBusy(false);
    if (office.current !== post) return;
    if (!arrived) {
      setFailed(true);
      return;
    }
    draftId.current = null;
    change({ text: '' });
    setPhase('sending');
  };

  const write = () => {
    setFailed(false);
    setPhase('writing');
  };

  const length = cleanText(draft.text).length;

  const message = () => {
    if (!guest && post?.synced && !post.connected) {
      return 'Mistet kontakten med postkontoret. Prøver igjen …';
    }
    if (phase === 'opening') return 'Det er noe i postkassen …';
    if (phase === 'sending') return 'Brevet ditt er på vei!';
    if (phase === 'writing') {
      return 'Skriv noe hyggelig til den neste som åpner luken. Du bestemmer selv tittel, signatur og farger.';
    }
    if (phase === 'sent') {
      return 'Brevet er postet, og luken er fullført. God jul!';
    }
    if (phase === 'reading') {
      if (guest) return 'Logg inn for å få et ekte brev og skrive et selv.';
      if (newPost) return 'Nå har det kommet et ekte brev til deg!';
      if (shown?.kind === 'own' && !written) {
        return 'Du er den aller første som leser dette brevet. Nå er det din tur til å skrive et til noen andre!';
      }
      if (shown?.kind === 'random') return 'Et tilfeldig brev fra postsekken.';
      return written
        ? 'Dette er brevet du fikk.'
        : 'Skriv et brev til noen andre for å fullføre luken.';
    }
    if (!ready) return 'Henter posten …';
    if (empty) {
      return written
        ? 'Du har åpnet alle brevene som er her nå. Kom gjerne tilbake senere, det kan komme flere!'
        : 'Du har åpnet alle brevene som er her nå. Skriv et til noen andre for å fullføre luken.';
    }
    if (written) {
      return 'Takk for brevet du skrev! Du kan trekke et tilfeldig brev, eller lese ditt eget igjen.';
    }
    return 'Det er julaften, og noen har skrevet et brev til deg. Les det, og skriv et til noen andre.';
  };

  const again = (
    <>
      {newPost && (
        <Button dark isPending={busy} onPress={fetchLetter}>
          Åpne det nye brevet
        </Button>
      )}
      {written > 0 && !newPost && (
        <Button isPending={busy} onPress={fetchLetter}>
          {phase === 'outside' && empty ? 'Se etter nye brev' : 'Trekk et brev'}
        </Button>
      )}
      {(written > 0 || empty) &&
        own &&
        (phase === 'outside' || shown?.id !== own.id) && (
          <Button onPress={() => open({ ...own, kind: 'own' })}>
            Les brevet ditt
          </Button>
        )}
    </>
  );

  const moving = phase === 'opening' || phase === 'sending';

  return (
    <div ref={root} className={styles.game}>
      <div className={styles.dialog} role="status">
        <strong>{phase === 'sent' ? 'God jul!' : 'Julebrevet'}</strong>
        <p>{message()}</p>
      </div>

      <div className={styles.stage}>
        <Scene />
        {phase !== 'reading' && phase !== 'writing' && (
          <Mailbox
            full={phase === 'outside' && ready && !empty}
            busy={
              phase === 'opening'
                ? 'out'
                : phase === 'sending'
                  ? 'in'
                  : undefined
            }
          />
        )}

        {phase === 'outside' && (
          <div className={styles.sky}>
            <strong className={styles.title}>
              {empty ? 'Postkassen er tom' : 'Du har fått post!'}
            </strong>
            <div className={styles.choices}>
              {empty && canWrite && (
                <Button dark={!written} onPress={write}>
                  {written ? 'Skriv et til' : 'Skriv et brev'}
                </Button>
              )}
              {written > 0 || empty ? (
                again
              ) : (
                <Button
                  dark
                  size="large"
                  disabled={!ready}
                  isPending={busy}
                  onPress={fetchLetter}
                >
                  Åpne brevet
                </Button>
              )}
            </div>
          </div>
        )}

        {moving && (
          <Envelope
            way={phase === 'opening' ? 'open' : 'send'}
            to={phase === 'opening' ? firstName : 'Den neste i luken'}
            stamp={(phase === 'opening' && shown ? shown : draft).stamp}
            border={(phase === 'opening' && shown ? shown : draft).border}
          />
        )}

        {phase === 'reading' && shown && (
          <div
            ref={paper}
            tabIndex={-1}
            className={styles.desk}
            role="group"
            aria-label={`Brev: ${shown.title}`}
          >
            <Paper border={shown.border}>
              <p className={styles.greeting}>{shown.title}</p>
              <p className={styles.body}>{shown.text}</p>
              <p className={styles.signature}>{shown.name}</p>
            </Paper>
          </div>
        )}

        {phase === 'writing' && (
          <div className={styles.desk}>
            <Paper border={draft.border}>
              <input
                className={cx(styles.line, styles.greeting)}
                aria-label="Tittel"
                placeholder={DEFAULT_TITLE}
                value={draft.title}
                maxLength={TITLE_LENGTH}
                disabled={busy}
                onChange={(e) => change({ title: e.target.value })}
              />
              <textarea
                autoFocus
                className={styles.input}
                aria-label="Brevet ditt"
                placeholder="Jeg håper du får en riktig fin jul …"
                value={draft.text}
                maxLength={MAX_LENGTH}
                rows={9}
                disabled={busy}
                onChange={(e) => change({ text: e.target.value })}
              />
              <span className={styles.count}>
                {length < MIN_LENGTH
                  ? `Minst ${MIN_LENGTH} tegn`
                  : `${draft.text.length}/${MAX_LENGTH}`}
              </span>
              <input
                className={cx(styles.line, styles.signature)}
                aria-label="Signatur"
                placeholder={NO_NAME}
                value={draft.name}
                maxLength={NAME_LENGTH}
                disabled={busy}
                onChange={(e) => change({ name: e.target.value })}
              />
            </Paper>
          </div>
        )}

        {phase === 'sent' && (
          <div className={styles.sky}>
            <strong className={cx(styles.title, styles.merry)}>God jul!</strong>
            <Sparks className={styles.merrySparks} />
          </div>
        )}
      </div>

      {phase === 'writing' && (
        <>
          <div className={styles.options}>
            <fieldset className={styles.option} disabled={busy}>
              <legend>Farge rundt brevet</legend>
              {BORDERS.map((b) => (
                <label key={b} className={cx(styles.choice, styles.color)}>
                  <input
                    type="radio"
                    name="farge"
                    checked={b === draft.border}
                    aria-label={BORDER_NAMES[b]}
                    onChange={() => change({ border: b })}
                  />
                  <span className={styles.swatch} style={borderColors(b)} />
                </label>
              ))}
            </fieldset>
            <fieldset className={styles.option} disabled={busy}>
              <legend>Frimerke</legend>
              {STAMPS.map((s) => (
                <label key={s} className={styles.choice}>
                  <input
                    type="radio"
                    name="frimerke"
                    checked={s === draft.stamp}
                    aria-label={STAMP_NAMES[s]}
                    onChange={() => change({ stamp: s })}
                  />
                  <StampArt stamp={s} />
                </label>
              ))}
            </fieldset>
          </div>
          {failed && (
            <p className={styles.error} role="alert">
              Brevet kom ikke frem. Teksten din er her fortsatt, så prøv en gang
              til.
            </p>
          )}
          <div className={styles.choices}>
            <Button
              disabled={busy}
              onPress={() => setPhase(shown ? 'reading' : 'outside')}
            >
              Tilbake
            </Button>
            <Button
              dark
              disabled={!ready || !fits(draft.text)}
              isPending={busy}
              onPress={send}
            >
              Lim igjen og send
            </Button>
          </div>
        </>
      )}

      {(phase === 'reading' || phase === 'sent') && (
        <div className={styles.choices}>
          {canWrite && (
            <Button dark={!written && !newPost} onPress={write}>
              {written ? 'Skriv et til' : 'Skriv et brev'}
            </Button>
          )}
          {again}
        </div>
      )}
    </div>
  );
};

export default Julebrev;
