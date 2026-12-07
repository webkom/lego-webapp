import parseDateValue from '~/utils/parseDateValue';

export const getOpenDays = () => {
  return 24;
  const now = parseDateValue();
  return now.month() === 11 ? now.date() : 0;
};
