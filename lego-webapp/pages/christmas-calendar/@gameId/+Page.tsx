import { HeroPage } from '@webkom/lego-bricks';
import { ComponentType } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import SubwaySurfers from '~/pages/christmas-calendar/games/SubwaySurfers';
import CircleSpin from '~/pages/christmas-calendar/games/CircleSpin';
import GeoGuessr from '~/pages/christmas-calendar/games/GeoGuessr/GeoGuessr';

const GameDisplay = () => {
  const { gameId } = usePageContext().routeParams;
  const games: Record<string, ComponentType> = {
    '3': SubwaySurfers,
    '4': CircleSpin,
    '5': GeoGuessr,
  };
  const Game: ComponentType = games[gameId];

  return (
    <HeroPage title={`Slot ${gameId}`}>
      <Game />
    </HeroPage>
  );
};

export default GameDisplay;
