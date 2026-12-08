import { PageContainer } from '@webkom/lego-bricks';
import { Helmet } from 'react-helmet-async';
import { useData } from 'vike-react/useData';
import CalendarDisplay from '~/pages/christmas-calendar/_components/CalendarDisplay';
import type { Data } from './+data';

const ChristmasCalendarOverview = () => {
  const { openDays } = useData<Data>();

  return (
    <PageContainer card={false}>
      <Helmet title="Julekalender" />
      <CalendarDisplay openDays={openDays} />
    </PageContainer>
  );
};

export default ChristmasCalendarOverview;
