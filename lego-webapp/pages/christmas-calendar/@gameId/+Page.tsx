import { HeroPage } from '@webkom/lego-bricks';
import { ComponentType, useCallback, useRef } from 'react';
import { useData } from 'vike-react/useData';
import { usePageContext } from 'vike-react/usePageContext';
import AbaRun from '~/pages/christmas-calendar/games/AbaRun/AbaRun';
import AbakuaDoors from '~/pages/christmas-calendar/games/AbakuaDoors/AbakuaDoors';
import AbakuaHappy from '~/pages/christmas-calendar/games/AbakuaHappy/AbakuaHappy';
import AbakuaWar from '~/pages/christmas-calendar/games/AbakuaWar/AbakuaWar';
import Abamountle from '~/pages/christmas-calendar/games/Abamountle/Abamountle';
import Abaorbs from '~/pages/christmas-calendar/games/Abaorbs/Abaorbs';
import Bodegaen from '~/pages/christmas-calendar/games/Bodegaen/Bodegaen';
import CircleSpin from '~/pages/christmas-calendar/games/CircleSpin/CircleSpin';
import GeoGuessr from '~/pages/christmas-calendar/games/GeoGuessr/GeoGuessr';
import IceTower from '~/pages/christmas-calendar/games/IceTower/IceTower';
import Inspera from '~/pages/christmas-calendar/games/Inspera/Inspera';
import JubQuiz from '~/pages/christmas-calendar/games/JubileumQuiz/JubileumQuiz';
import Julebrev from '~/pages/christmas-calendar/games/Julebrev/Julebrev';
import Julekroa from '~/pages/christmas-calendar/games/Julekroa/Julekroa';
import Melkekrigen from '~/pages/christmas-calendar/games/Melkekrigen/Melkekrigen';
import Melkeveien from '~/pages/christmas-calendar/games/Melkeveien/Melkeveien';
import Nattevakt from '~/pages/christmas-calendar/games/Nattevakt/Nattevakt';
import Pepperkakebyen from '~/pages/christmas-calendar/games/Pepperkakebyen/Pepperkakebyen';
import SnowballStand from '~/pages/christmas-calendar/games/SnowballStand/SnowballStand';
import SubwaySurfers from '~/pages/christmas-calendar/games/SubwaySurfers/SubwaySurfers';
import Timeline from '~/pages/christmas-calendar/games/Timeline/Timeline';
import ForsteEksamen from '~/pages/christmas-calendar/games/forsteeksamen/ForsteEksamen';
import JuleRpg from '~/pages/christmas-calendar/games/julerpg/JuleRpg';
import JuleRts from '~/pages/christmas-calendar/games/julerts/JuleRts';
import { updateChristmasSlots } from '~/redux/actions/UserActions';
import { useAppDispatch } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import { useFeatureFlag } from '~/utils/useFeatureFlag';
import type { Data } from './+data';

type GameProps = {
  onComplete: () => void;
};

const games: Record<string, ComponentType<GameProps>> = {
  '1': Inspera,
  '2': SubwaySurfers,
  '3': IceTower,
  '4': Abaorbs,
  '5': Timeline,
  '6': AbakuaDoors,
  '7': AbakuaHappy,
  '8': AbaRun,
  '9': CircleSpin,
  '10': Bodegaen,
  '11': Abamountle,
  '12': JuleRts,
  '13': AbakuaWar,
  '14': JuleRpg,
  '15': Julekroa,
  '16': Nattevakt,
  '17': SnowballStand,
  '18': ForsteEksamen,
  '19': GeoGuessr,
  '20': Pepperkakebyen,
  '21': JubQuiz,
  '22': Melkeveien,
  '23': Melkekrigen,
  '24': Julebrev,
};

const GameDisplay = () => {
  const { gameId } = usePageContext().routeParams;
  const slot = Number(gameId);
  const Game = games[gameId];
  const { isOpen } = useData<Data>();
  const override = useFeatureFlag('webkom-calendar-override');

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
        {!isOpen && !override ? (
          <p>Denne luken åpner {slot}. desember.</p>
        ) : !Game ? (
          <p>Det er ikke noe spill i denne luken ennå.</p>
        ) : (
          <>
            {!isOpen && (
              <p>
                Forhåndsvisning med webkom-calendar-override. Luken er ikke
                åpnet ennå, så fullføring lagres ikke.
              </p>
            )}
            <Game onComplete={isOpen ? completeSlot : () => {}} />
          </>
        )}
      </HeroPage.Section>
    </HeroPage>
  );
};

export default GameDisplay;
