import { Button, ButtonGroup, Icon } from '@webkom/lego-bricks';
import cx from 'classnames';
import { Bot, Gift, Users } from 'lucide-react';
import { useState } from 'react';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import GameView from './GameView';
import styles from './JuleRts.module.css';
import KindIcon from './KindIcon';
import LeaderPicker from './LeaderPicker';
import Multiplayer from './Multiplayer';
import Scene from './Scene';
import { playAgainstBot, playLuke } from './match';
import { SPRITES } from './sprites';
import type { Kind } from './data';
import type { LeaderId } from './leaders';
import type { Match } from './match';

const STEPS: { kind: Kind; text: string }[] = [
  { kind: 'elf', text: 'Nissene henter ved og gull' },
  { kind: 'barracks', text: 'Bygg, tren soldater og ta eksamen' },
  { kind: 'base', text: 'Finn og knus fiendens verksted' },
];

type ModeProps = { onWin: () => void; onBack: () => void };

const Singleplayer = ({ onWin, onBack }: ModeProps) => {
  const [leader, setLeader] = useState<LeaderId>('rikke');
  const [match, setMatch] = useState<Match | null>(null);

  if (match) {
    return (
      <GameView match={match} onWin={onWin} onExit={() => setMatch(null)} />
    );
  }
  return (
    <div className={styles.menu}>
      <h2>Enspiller</h2>
      <LeaderPicker leader={leader} onPick={setLeader} />
      <ButtonGroup>
        <Button dark onPress={() => setMatch(playAgainstBot(leader))}>
          Start
        </Button>
        <Button onPress={onBack}>Tilbake</Button>
      </ButtonGroup>
    </div>
  );
};

const Luke = ({ onWin, onBack }: ModeProps) => {
  const [leader, setLeader] = useState<LeaderId>('rikke');
  const [match, setMatch] = useState<Match | null>(null);

  if (match) {
    return (
      <GameView match={match} onWin={onWin} onExit={() => setMatch(null)} />
    );
  }
  return (
    <div className={styles.menu}>
      <h2>Dagens luke</h2>
      <LeaderPicker leader={leader} onPick={setLeader} isSimple />
      <ButtonGroup>
        <Button dark onPress={() => setMatch(playLuke(leader))}>
          Start
        </Button>
        <Button onPress={onBack}>Tilbake</Button>
      </ButtonGroup>
    </div>
  );
};

type Props = {
  onComplete?: () => void;
};

const JuleRts = ({ onComplete }: Props) => {
  const [mode, setMode] = useState<'menu' | 'luke' | 'single' | 'multi'>(
    'menu',
  );
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);

  const onWin = () => onComplete?.();
  const onBack = () => setMode('menu');

  if (mode === 'luke') return <Luke onWin={onWin} onBack={onBack} />;
  if (mode === 'single') return <Singleplayer onWin={onWin} onBack={onBack} />;
  if (mode === 'multi' && currentUser && token) {
    return (
      <Multiplayer
        uid={Number(currentUser.id)}
        name={currentUser.username}
        token={token}
        onWin={onWin}
        onBack={onBack}
      />
    );
  }

  const canPlayOnline = Boolean(currentUser && token);

  return (
    <div className={styles.welcome}>
      <div className={styles.hero}>
        <Scene />
        <h2>Slaget om Juleskogen</h2>
      </div>
      <p>
        Fyr opp i peisen, bygg opp verkstedet ditt og samle en hær av abakuaer!
      </p>
      <ol className={styles.steps}>
        {STEPS.map(({ kind, text }) => (
          <li key={kind}>
            <KindIcon kind={kind} icons={SPRITES.rikke[0]} />
            {text}
          </li>
        ))}
      </ol>
      <div className={styles.modes}>
        <button
          type="button"
          className={cx(styles.mode, styles.luke)}
          onClick={() => setMode('luke')}
        >
          <Icon iconNode={<Gift />} size={32} />
          <strong>Dagens luke</strong>
          <span>Et kort og lett spill. Vinn for å fullføre luken!</span>
        </button>
        <button
          type="button"
          className={styles.mode}
          onClick={() => setMode('single')}
        >
          <Icon iconNode={<Bot />} size={32} />
          <strong>Enspiller</strong>
          <span>Hele spillet mot datamaskinen</span>
        </button>
        <button
          type="button"
          className={styles.mode}
          disabled={!canPlayOnline}
          onClick={() => setMode('multi')}
        >
          <Icon iconNode={<Users />} size={32} />
          <strong>Flerspiller</strong>
          <span>
            {canPlayOnline ? '2–4 spillere' : 'Logg inn for å spille mot andre'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default JuleRts;
