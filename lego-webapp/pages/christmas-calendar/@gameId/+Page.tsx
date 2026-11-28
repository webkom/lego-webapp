import { HeroPage } from '@webkom/lego-bricks';
import { ComponentType } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import SubwaySurfers from '~/pages/christmas-calendar/games/SubwaySurfers';
import CircleSpin from '~/pages/christmas-calendar/games/CircleSpin';

const GameDisplay = () => {
  const { gameId } = usePageContext().routeParams;
  const games: Record<string, ComponentType> = {
    '3': SubwaySurfers,
    '4': CircleSpin,
  };
  const Game: ComponentType = games[gameId];

  return (
    <HeroPage title={`Slot ${gameId}`}>
      <Game />
    </HeroPage>
  );
};

export default GameDisplay;
