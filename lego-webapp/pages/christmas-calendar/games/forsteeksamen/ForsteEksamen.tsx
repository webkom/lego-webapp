import { useState } from 'react';
import GameView from './GameView';
import { Game } from './state';

type Props = { onComplete?: () => void };

const ForsteEksamen = ({ onComplete }: Props) => {
  const [game] = useState(() => new Game());
  return <GameView game={game} onPassed={() => onComplete?.()} />;
};

export default ForsteEksamen;
