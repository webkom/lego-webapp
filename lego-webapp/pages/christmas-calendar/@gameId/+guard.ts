import { render } from 'vike/abort';
import type { PageContextServer } from 'vike/types';

export const guard = (pageContext: PageContextServer) => {
  const day = Number(pageContext.routeParams.gameId);
  if (!Number.isInteger(day) || day < 1 || day > 24) throw render(404);
};
