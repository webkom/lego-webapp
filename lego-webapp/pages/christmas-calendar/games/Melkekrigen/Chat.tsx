import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import { TextInput } from '~/components/Form';
import styles from './Melkekrigen.module.css';
import { clock } from './format';
import { PixelIcon } from './icons';
import { pailSprite } from './render';
import { urlOf } from './scene';
import { chatFits } from './world';
import type { ChatLine, World } from './world';

const BUBBLE_MS = 9000;

const newsStyle = ({ news }: ChatLine) =>
  news ? `${styles.news} ${news === 'pail' ? styles.pailNews : ''}` : '';

const LineText = ({ line: { news, name, text } }: { line: ChatLine }) => (
  <>
    {news === 'pail' && <img src={urlOf(pailSprite())} alt="" />}
    {news === 'wonder' && <PixelIcon name="wonder" />}
    <span>
      <strong>{name}</strong> {text}
    </span>
  </>
);

const Chat = ({ world }: { world: World }) => {
  const [open, setOpen] = useState(false);
  const [wantsTeam, setWantsTeam] = useState(false);
  const [seen, setSeen] = useState(() => ({ all: world.now, team: world.now }));
  const [text, setText] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const inTeam = Boolean(world.team?.name);
  const toTeam = wantsTeam && inTeam;
  const { chat, teamChat } = world;
  const lines = toTeam ? teamChat : chat;
  const lastId = lines.at(-1)?.id;
  const newLines = chat.filter((line) => line.at > seen.all);
  const newTeamLines = teamChat.filter((line) => line.at > seen.team);
  const unread = newLines.length + newTeamLines.length;
  const last = [...newLines, ...newTeamLines]
    .sort((a, b) => a.at - b.at)
    .at(-1);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId, open, toTeam]);

  const markSeen = () =>
    setSeen({ ...seen, [toTeam ? 'team' : 'all']: world.now });
  const toggle = () => {
    if (open) {
      markSeen();
    } else if (inTeam && newTeamLines.length) {
      setWantsTeam(true);
      setSeen({ ...seen, team: world.now });
    } else {
      markSeen();
    }
    setOpen(!open);
  };
  const choose = (team: boolean) => {
    const { now } = world;
    setSeen({
      all: toTeam && team ? seen.all : now,
      team: toTeam || team ? now : seen.team,
    });
    setWantsTeam(team);
  };

  if (!open) {
    return (
      <div className={styles.chatClosed}>
        <Button
          className={styles.square}
          aria-label={unread ? `Chat, ${unread} nye` : 'Chat'}
          onPress={toggle}
        >
          <PixelIcon name="chat" />
          {unread > 0 && <span className={styles.badge}>{unread}</span>}
        </Button>
        {last && world.now - last.at < BUBBLE_MS && (
          <p key={last.id} className={`${styles.bubble} ${newsStyle(last)}`}>
            <LineText line={last} />
          </p>
        )}
      </div>
    );
  }

  return (
    <section className={styles.chat} aria-label="Chat">
      {inTeam && (
        <div className={styles.channels}>
          {[false, true].map((team) => {
            const fresh = (team ? newTeamLines : newLines).length;
            return (
              <Button
                key={String(team)}
                size="small"
                dark={team === toTeam}
                aria-pressed={team === toTeam}
                onPress={() => choose(team)}
              >
                {team ? 'Alliansen' : 'Alle'}
                {team !== toTeam && fresh > 0 && ` (${fresh})`}
              </Button>
            );
          })}
        </div>
      )}
      <ul ref={listRef} className={styles.chatLines} aria-live="polite">
        {!lines.length && <li>Ingen har skrevet noe ennå.</li>}
        {lines.map((line) => (
          <li key={line.id} className={newsStyle(line)}>
            {!line.news && <time>{clock(line.at)}</time>}{' '}
            <LineText line={line} />
            {line.news && <time>{clock(line.at)}</time>}
          </li>
        ))}
      </ul>
      <form
        className={styles.chatForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (world.say(text, toTeam)) setText('');
        }}
      >
        <TextInput
          aria-label="Chatmelding"
          placeholder={toTeam ? 'Skriv til alliansen' : 'Skriv til alle'}
          value={text}
          onChange={(event) => {
            if (chatFits(event.target.value)) setText(event.target.value);
          }}
        />
        <Button dark submit disabled={!text.trim() || !world.connected}>
          Send
        </Button>
        <Button onPress={toggle}>Lukk</Button>
      </form>
    </section>
  );
};

export default Chat;
