import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import { TextInput } from '~/components/Form';
import styles from './Melkekrigen.module.css';
import { clock } from './format';
import { PixelIcon } from './icons';
import { chatFits } from './world';
import type { World } from './world';

const BUBBLE_MS = 9000;

const Chat = ({ world }: { world: World }) => {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => world.now);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const last = world.chat.at(-1);
  const lastId = last?.id;
  const unread = world.chat.filter((line) => line.at > seen).length;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lastId, open]);

  const toggle = () => {
    setSeen(world.now);
    setOpen(!open);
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
        {last && unread > 0 && world.now - last.at < BUBBLE_MS && (
          <p key={last.id} className={styles.bubble}>
            <strong>{last.name}</strong> {last.text}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className={styles.chat} aria-label="Chat">
      <ul ref={listRef} className={styles.chatLines} aria-live="polite">
        {!world.chat.length && <li>Ingen har skrevet noe ennå.</li>}
        {world.chat.map((line) => (
          <li key={line.id}>
            <time>{clock(line.at)}</time> <strong>{line.name}</strong>{' '}
            {line.text}
          </li>
        ))}
      </ul>
      <form
        className={styles.chatForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (world.say(text)) setText('');
        }}
      >
        <TextInput
          aria-label="Chatmelding"
          placeholder="Skriv til alle"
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
