import { Button, ButtonGroup } from '@webkom/lego-bricks';
import { useEffect, useReducer, useRef, useState } from 'react';
import GameView from './GameView';
import styles from './JuleRts.module.css';
import KindIcon from './KindIcon';
import LeaderPicker from './LeaderPicker';
import { find, pickColors } from './game';
import { LEADERS } from './leaders';
import { MAX_PLAYERS, Session } from './session';
import { getSprites } from './sprites';

const REFRESH_MS = 250;

type Props = {
  uid: number;
  name: string;
  token: string;
  onWin: () => void;
  onBack: () => void;
};

const Multiplayer = ({ uid, name, token, onWin, onBack }: Props) => {
  const [session, setSession] = useState<Session | null>(null);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  // A renewed token must not end a game
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    const created = new Session(uid, name, tokenRef.current);
    setSession(created);
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      created.close();
    };
  }, [uid, name]);

  if (!session) return null;
  const { match, players, isHost } = session;
  const leave = () => {
    session.leave();
    refresh();
  };

  if (match) return <GameView match={match} onWin={onWin} onExit={leave} />;

  if (session.room) {
    const me = find(players, uid);
    const colors = pickColors(players.map((player) => player.leader));
    return (
      <div className={styles.menu}>
        <h2>
          Lobby ({players.length}/{MAX_PLAYERS})
        </h2>
        <ul className={styles.list}>
          {players.map((player, i) => (
            <li key={player.id}>
              <KindIcon
                kind="elf"
                icons={getSprites(player.leader, colors[i])[0]}
              />
              <strong>{player.name}</strong>
              <span>{LEADERS[player.leader].name}</span>
            </li>
          ))}
        </ul>
        {me ? (
          <LeaderPicker
            leader={me.leader}
            onPick={(leader) => {
              session.pickLeader(leader);
              refresh();
            }}
          />
        ) : (
          <p>Kobler til lobbyen…</p>
        )}
        <p>
          {!isHost
            ? 'Venter på at verten starter spillet.'
            : players.length < 2
              ? 'Venter på flere spillere. Dere må være minst to.'
              : 'Spillet kjører hos deg, så behold siden åpen til det er over.'}
        </p>
        <ButtonGroup>
          {isHost && (
            <Button
              dark
              disabled={players.length < 2}
              onPress={() => {
                session.start();
                refresh();
              }}
            >
              Start spillet
            </Button>
          )}
          <Button onPress={leave}>Forlat lobbyen</Button>
        </ButtonGroup>
      </div>
    );
  }

  const lobbies = [...session.lobbies.values()];
  return (
    <div className={styles.menu}>
      <h2>Flerspiller</h2>
      <p>2–4 spillere. Den siste med et verksted vinner.</p>
      {session.notice && <p role="status">{session.notice}</p>}
      {!session.connected && <p>Kobler til spillserveren…</p>}
      {session.connected && lobbies.length === 0 && (
        <p>Ingen åpne lobbyer akkurat nå.</p>
      )}
      <ul className={styles.list}>
        {lobbies.map((lobby) => (
          <li key={lobby.room}>
            <strong>{lobby.name}</strong>
            <span>
              {lobby.players}/{MAX_PLAYERS} spillere
            </span>
            <Button
              disabled={lobby.players >= MAX_PLAYERS}
              onPress={() => {
                session.join(lobby);
                refresh();
              }}
            >
              Bli med
            </Button>
          </li>
        ))}
      </ul>
      <ButtonGroup>
        <Button
          dark
          disabled={!session.connected}
          onPress={() => {
            session.create();
            refresh();
          }}
        >
          Lag en lobby
        </Button>
        <Button onPress={onBack}>Tilbake</Button>
      </ButtonGroup>
    </div>
  );
};

export default Multiplayer;
