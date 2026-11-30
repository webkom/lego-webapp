import { HeroPage } from '@webkom/lego-bricks';
import { ComponentType } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import SubwaySurfers from '~/pages/christmas-calendar/games/SubwaySurfers';

const games: Record<string, ComponentType> = {
  '1': SubwaySurfers,
};

const GameDisplay = () => {
  const { gameId } = usePageContext().routeParams;
  const Game = games[gameId];

  return (
    <HeroPage title={`Luke ${gameId}`}>
      {Game ? <Game /> : <p>Det er ikke noe her ennå</p>}
    </HeroPage>
  );
};

export default GameDisplay;
