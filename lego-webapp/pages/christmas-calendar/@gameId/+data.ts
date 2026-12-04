import { getOpenDays } from '~/pages/christmas-calendar/utils';
import type { PageContextServer } from 'vike/types';

export const data = (pageContext: PageContextServer) => ({
  isOpen: Number(pageContext.routeParams.gameId) <= getOpenDays(),
});

export type Data = ReturnType<typeof data>;
