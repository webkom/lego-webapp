import { HeroPage } from '@webkom/lego-bricks';
import { ComponentType, useCallback, useRef } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import AbakuaHappy from '~/pages/christmas-calendar/games/AbakuaHappy/AbakuaHappy';
import Abaorbs from '~/pages/christmas-calendar/games/Abaorbs/Abaorbs';
import Bodegaen from '~/pages/christmas-calendar/games/Bodegaen/Bodegaen';
import IceTower from '~/pages/christmas-calendar/games/IceTower/IceTower';
import Inspera from '~/pages/christmas-calendar/games/Inspera/Inspera';
import SubwaySurfers from '~/pages/christmas-calendar/games/SubwaySurfers/SubwaySurfers';
import { updateChristmasSlots } from '~/redux/actions/UserActions';
import { useAppDispatch } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';

type GameProps = {
  onComplete: () => void;
};

const games: Record<string, ComponentType<GameProps>> = {
  '1': Inspera,
  '2': SubwaySurfers,
  '3': IceTower,
  '4': Abaorbs,
  '7': AbakuaHappy,
  '10': Bodegaen,
};

const GameDisplay = () => {
  const { gameId } = usePageContext().routeParams;
  const slot = Number(gameId);
  const Game = games[gameId];

  const dispatch = useAppDispatch();
  const currentUser = useCurrentUser();
  const completionRequested = useRef(false);

  const completeSlot = useCallback(() => {
    if (!currentUser || completionRequested.current) return;
    const completedSlots = currentUser.christmasSlots ?? [];
    // Already completed: no request, so no toast
    if (completedSlots.includes(slot)) return;

    completionRequested.current = true;
    dispatch(
      updateChristmasSlots({
        username: currentUser.username,
        slots: [...completedSlots, slot],
      }),
    ).catch(() => {
      // Allow another attempt if the request failed
      completionRequested.current = false;
    });
  }, [currentUser, dispatch, slot]);

  return (
    <HeroPage
      title={`Luke ${gameId}`}
      back={{ href: '/', label: 'Tilbake til forsiden' }}
    >
      <HeroPage.Section>
        <Game onComplete={completeSlot} />
      </HeroPage.Section>
    </HeroPage>
  );
};

export default GameDisplay;
