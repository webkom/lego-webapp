import { getOpenDays } from '~/pages/christmas-calendar/utils';

export const data = () => ({ openDays: getOpenDays() });

export type Data = ReturnType<typeof data>;
