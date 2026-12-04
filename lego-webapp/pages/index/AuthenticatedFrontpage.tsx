import { Flex, Icon, PageContainer } from '@webkom/lego-bricks';
import { usePreparedEffect } from '@webkom/react-prepare';
import { ChevronDown, ChevronUp } from 'lucide-react';
import moment from 'moment-timezone';
import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useData } from 'vike-react/useData';
import Banner from '~/components/Banner';
import HsSectionContent from '~/components/HsSection/HsSection';
import Poll from '~/components/Poll';
import RandomQuote from '~/components/RandomQuote';
import CalendarDisplay from '~/pages/christmas-calendar/_components/CalendarDisplay';
// import CompactEvents from '~/pages/index/_components/CompactEvents';
import FrontpageSpotlight from '~/pages/index/_components/FrontpageSpotlight';
import ArticleItem from '~/pages/index/_components/authenticated/ArticleItem';
import FrontpageEventItem from '~/pages/index/_components/authenticated/FrontpageEventItem';
import LatestReadme from '~/pages/index/_components/authenticated/LatestReadme';
// import UpcomingRegistrations from '~/pages/index/_components/authenticated/UpcomingRegistrations';
import { fetchCurrentPrivateBanner } from '~/redux/actions/BannerActions';
import { fetchData, fetchReadmes } from '~/redux/actions/FrontpageActions';
import { fetchRandomQuote } from '~/redux/actions/QuoteActions';
import { useAppDispatch, useAppSelector } from '~/redux/hooks';
import { selectArticles } from '~/redux/slices/articles';
import { useIsLoggedIn } from '~/redux/slices/auth';
import { selectCurrentPrivateBanner } from '~/redux/slices/banner';
import {
  addArticleType,
  addEventType,
  selectFeaturedItems,
  selectFrontpageEvents,
} from '~/redux/slices/frontpage';
import { selectPinnedPoll } from '~/redux/slices/polls';
import { selectRandomQuote } from '~/redux/slices/quotes';
import utilStyles from '~/styles/utilities.module.css';
import { guardLogin } from '~/utils/replaceUnlessLoggedIn';
import styles from './AuthenticatedFrontpage.module.css';
import { itemUrl, renderMeta } from './utils';
import type { Data } from './+data';
import type { EntityId } from '@reduxjs/toolkit';

const EVENTS_TO_SHOW = 9;
const ARTICLES_TO_SHOW = 2;

const AuthenticatedFrontpage = () => {
  const [eventsToShow, setEventsToShow] = useState(EVENTS_TO_SHOW);
  const [articlesToShow, setArticlesToShow] = useState(ARTICLES_TO_SHOW);

  const showMore = () => {
    setEventsToShow(eventsToShow + 6);
    setArticlesToShow(articlesToShow + 2);
  };

  const featuredId = useAppSelector(selectFeaturedItems)[0]?.id;
  const shouldFetchQuote = useAppSelector(selectRandomQuote) === undefined;
  const loggedIn = useIsLoggedIn();
  const { openDays } = useData<Data>();

  const dispatch = useAppDispatch();

  usePreparedEffect(
    'fetchIndex',
    () =>
      Promise.allSettled([
        loggedIn && shouldFetchQuote && dispatch(fetchRandomQuote()),
        dispatch(fetchReadmes(loggedIn ? 4 : 2)),
        dispatch(fetchData()),
      ]),
    [loggedIn, shouldFetchQuote],
  );

  usePreparedEffect(
    'fetchCurrentPrivateBanner',
    () => dispatch(fetchCurrentPrivateBanner()),
    [],
  );

  const currentPrivateBanner = useAppSelector((state) =>
    selectCurrentPrivateBanner(state),
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    //Need timeout because without page scrolls to botton of events not to top of page
    setTimeout(() => {
      setArticlesToShow(ARTICLES_TO_SHOW);
      setEventsToShow(EVENTS_TO_SHOW);
    }, 200);
  };

  const readMe = (
    <Flex className={styles.readMe}>
      <LatestReadme expandedInitially={false} />
    </Flex>
  );

  return (
    <PageContainer card={false}>
      <Helmet title="Hjem" />
      {currentPrivateBanner && (
        <Banner
          header={currentPrivateBanner.header}
          subHeader={currentPrivateBanner.subheader}
          link={currentPrivateBanner.link}
          color={currentPrivateBanner.color}
          countdownEndDate={currentPrivateBanner.countdownEndDate || undefined}
          countdownEndMessage={
            currentPrivateBanner.countdownEndMessage || undefined
          }
        />
      )}
      <section className={styles.wrapper}>
        <CalendarDisplay
          className={styles.calendarDisplay}
          openDays={openDays}
        />
        {/* <CompactEvents className={styles.compactEvents} /> */}
        {/* <UpcomingRegistrationsSection /> */}
        <Events pinnedId={featuredId} numberToShow={eventsToShow} />
        <FrontpageSpotlight style={{ gridArea: 'pinned' }} />
        <PollItem />
        <QuoteItem />
        {readMe}
        <HSSection />
        <Articles pinnedId={featuredId} numberToShow={articlesToShow} />
      </section>

      <ShowMoreButton
        eventsToShow={eventsToShow}
        showMore={showMore}
        scrollToTop={scrollToTop}
      />
    </PageContainer>
  );
};

const Events = ({
  pinnedId,
  numberToShow,
}: {
  pinnedId: EntityId;
  numberToShow: number;
}) => {
  const allEvents = useAppSelector(selectFrontpageEvents);
  const fetching = useAppSelector(
    (state) => state.frontpage.fetching || state.events.fetching,
  );

  const shownEvents = useMemo(
    () =>
      allEvents
        .filter((item) => item.id !== pinnedId)
        .filter((item) => moment(item.startTime).isAfter(moment()))
        .sort((a, b) => moment(a.startTime).diff(moment(b.startTime)))
        .slice(0, numberToShow)
        .map(addEventType),
    [allEvents, pinnedId, numberToShow],
  );

  return (
    <Flex column className={styles.events}>
      <a href="/events">
        <h3 className={utilStyles.frontPageHeader}>Arrangementer</h3>
      </a>

      <Flex column gap="var(--spacing-md)">
        {fetching && !shownEvents.length
          ? Array.from({ length: EVENTS_TO_SHOW }).map((_, index) => (
              <FrontpageEventItem key={index} url="" meta={<></>} />
            ))
          : shownEvents.map((event) => (
              <FrontpageEventItem
                key={event.id}
                item={event}
                url={itemUrl(event)}
                meta={renderMeta(event)}
              />
            ))}
      </Flex>
    </Flex>
  );
};

const HSSection = () => {
  return (
    <Flex column className={styles.hovedstyret}>
      <h3 className={utilStyles.frontPageHeader}>Hovedstyret</h3>
      <HsSectionContent />
    </Flex>
  );
};

const Articles = ({
  pinnedId,
  numberToShow,
}: {
  pinnedId: EntityId;
  numberToShow: number;
}) => {
  const allArticles = useAppSelector(selectArticles);
  const fetching = useAppSelector(
    (state) => state.frontpage.fetching || state.articles.fetching,
  );

  const shownArticles = useMemo(
    () =>
      allArticles
        .filter((article) => !article.tags.includes('weekly'))
        .filter((article) => article.id !== pinnedId)
        .sort((a, b) => moment(b.createdAt).diff(moment(a.createdAt)))
        .slice(0, numberToShow)
        .map(addArticleType),
    [allArticles, pinnedId, numberToShow],
  );

  return (
    <Flex column className={styles.articles}>
      <a href="/articles">
        <h3 className={utilStyles.frontPageHeader}>Artikler</h3>
      </a>

      <Flex column gap="var(--spacing-md)">
        {fetching && !shownArticles.length
          ? Array.from({ length: ARTICLES_TO_SHOW }).map((_, index) => (
              <ArticleItem key={index} url="" meta={<></>} />
            ))
          : shownArticles.map((article) => (
              <ArticleItem
                key={article.id}
                item={article}
                url={itemUrl(article)}
                meta={renderMeta(article)}
              />
            ))}
      </Flex>
    </Flex>
  );
};

// const UpcomingRegistrationsSection = () => (
//   <Flex column className={styles.registrations}>
//     <a href="/events">
//       <h3 className={utilStyles.frontPageHeader}>Påmeldinger</h3>
//     </a>

//     <UpcomingRegistrations />
//   </Flex>
// );

const PollItem = () => {
  const poll = useAppSelector(selectPinnedPoll);
  const fetching = useAppSelector(
    (state) => state.frontpage.fetching || state.polls.fetching,
  );

  return (
    (fetching || poll) && (
      <Flex column className={styles.poll}>
        <a href="/polls">
          <h3 className={utilStyles.frontPageHeader}>Avstemning</h3>
        </a>

        <Poll poll={poll} />
      </Flex>
    )
  );
};

const QuoteItem = () => (
  <Flex column className={styles.quote}>
    <a href="/quotes">
      <h3 className={utilStyles.frontPageHeader}>Overhørt</h3>
    </a>

    <RandomQuote />
  </Flex>
);

const ShowMoreButton = ({
  eventsToShow,
  showMore,
  scrollToTop,
}: {
  eventsToShow: number;
  showMore: () => void;
  scrollToTop: () => void;
}) => {
  const events = useAppSelector(selectFrontpageEvents);

  return (
    <div className={styles.showMore} data-test-id="frontpage-show-more">
      {events.length > eventsToShow && (
        <Icon onPress={showMore} iconNode={<ChevronDown />} size={30} />
      )}

      {events.length < eventsToShow && (
        <Icon onPress={scrollToTop} iconNode={<ChevronUp />} size={30} />
      )}
    </div>
  );
};

export default guardLogin(AuthenticatedFrontpage);
