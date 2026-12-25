import { Button } from '@webkom/lego-bricks';
import { useEffect, useState } from 'react';
import { TextInput } from '~/components/Form';
import styles from './Melkekrigen.module.css';
import { wonderSprite } from './buildings';
import { emblemOf, emblemSprite } from './emblem';
import { clock, duration, herdText, number, percent } from './format';
import { COWS, WONDER_LEVELS, herdSize } from './rules';
import { urlOf } from './scene';
import { favouriteCow, timeText } from './tally';
import type { Award, Series, Stats, Tally, TeamStats } from './tally';
import type { World } from './world';

const TABS = [
  ['players', 'Spillere'],
  ['teams', 'Allianser'],
  ['all', 'Hele spillet'],
  ['moments', 'Høydepunkter'],
] as const;

const BUILDINGS = {
  dairy: 'Fjøs',
  tank: 'Melketank',
  barn: 'Stall',
  fence: 'Gjerde',
};

const FIRST_AWARDS = 6;
/** When many share a place */
const MOST_SHOWN = 5;
const MOMENTS_PER_PAGE = 15;

const day = (at: number) =>
  new Date(at).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' });
const when = (at: number) => `${day(at)} kl. ${clock(at)}`;
const share = (part: number, all: number) => percent(all ? part / all : 0);
const busiest = (hours: number[]) => {
  const hour = hours.indexOf(Math.max(...hours));
  return `Mellom kl. ${hour} og ${hour + 1}`;
};

type Fact = [name: string, value: string | number];

const Facts = ({ title, rows }: { title?: string; rows: Fact[] }) => (
  <section>
    {title && <h4 className={styles.heading}>{title}</h4>}
    <dl className={styles.numbers}>
      {rows
        .filter(([, value]) => value !== '')
        .map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{typeof value === 'number' ? number(value) : value}</dd>
          </div>
        ))}
    </dl>
  </section>
);

const GRAPH_W = 300;
const GRAPH_H = 90;
const EDGE = 5;

/** `flip` puts 1st place on top */
const Graph = ({
  title,
  series: { from, step, values },
  end,
  unit,
  flip = false,
}: {
  title: string;
  series: Series;
  end: number;
  unit: string;
  flip?: boolean;
}) => {
  const [at, setAt] = useState<number | null>(null);
  if (values.length < 2) return null;
  const last = values.length - 1;
  const top = Math.max(1, ...values);
  const low = flip ? 1 : 0;
  const x = (i: number) => EDGE + (i / last) * (GRAPH_W - 2 * EDGE);
  const y = (n: number) => {
    const part = (n - low) / Math.max(1, top - low);
    return EDGE + (flip ? part : 1 - part) * (GRAPH_H - 2 * EDGE);
  };
  const shown = at === null ? last : Math.min(at, last);
  const timeOf = (i: number) => (i === last ? end : from + i * step);
  const text = (n: number) => (flip ? `${n}. ${unit}` : `${number(n)} ${unit}`);
  const point = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const part = ((event.clientX - box.left) / box.width) * GRAPH_W - EDGE;
    const i = Math.round((part / (GRAPH_W - 2 * EDGE)) * last);
    setAt(Math.max(0, Math.min(last, i)));
  };
  return (
    <figure className={styles.graph}>
      <figcaption>
        <strong>{title}</strong>
        <span>
          {when(timeOf(shown))}: {text(values[shown])}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${GRAPH_W} ${GRAPH_H}`}
        role="img"
        aria-label={`${title}, fra ${text(values[0])} til ${text(values[last])}`}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setAt(null)}
      >
        <line x1={EDGE} x2={GRAPH_W - EDGE} y1={y(top)} y2={y(top)} />
        <line x1={EDGE} x2={GRAPH_W - EDGE} y1={y(low)} y2={y(low)} />
        <polyline points={values.map((n, i) => `${x(i)},${y(n)}`).join(' ')} />
        <circle cx={x(shown)} cy={y(values[shown])} r={4} />
      </svg>
      <div className={styles.graphEnds}>
        <span>{day(from)}</span>
        <span>
          {flip ? `Lavest: ${top}. ${unit}` : `Høyest: ${number(top)}`}
        </span>
        <span>{day(end)}</span>
      </div>
    </figure>
  );
};

const AwardRow = ({ award, uid }: { award: Award; uid: number }) => (
  <li>
    <span className={styles.note}>{award.title}</span>
    {award.top.slice(0, MOST_SHOWN).map((t, i) => (
      <div
        key={t.uid}
        className={i ? styles.runnerUp : styles.first}
        aria-current={t.uid === uid || undefined}
      >
        <span>
          {t.rank}. {t.name}
        </span>
        <span>{t.text}</span>
      </div>
    ))}
    {award.top.length > MOST_SHOWN && (
      <span className={styles.note}>
        og {award.top.length - MOST_SHOWN} til
      </span>
    )}
  </li>
);

const Player = ({ stats, player: t }: { stats: Stats; player: Tally }) => {
  const offset = stats.series.milk.values.length + 1 - t.places.length;
  const won = stats.awards.flatMap(({ title, top }) =>
    top
      .filter((o) => o.uid === t.uid)
      .map((o): Fact => [title, `${o.rank}. plass`]),
  );
  return (
    <>
      <Facts
        rows={[
          ['Plass på nivåer', `${t.place}. av ${stats.players.length}`],
          ['Nivåer til slutt', t.levels],
          ['Gårder', t.farms],
          ['Travleste time', busiest(t.hours)],
          ['Handlinger', t.actions],
        ]}
      />
      <Graph
        title="Plassering"
        series={{
          ...stats.series.milk,
          from: stats.from + Math.max(0, offset) * stats.series.milk.step,
          values: t.places,
        }}
        end={stats.end}
        unit="plass"
        flip
      />
      <Facts
        title="Melk"
        rows={[
          ['Produsert', t.produced],
          ['Stjålet fra andre', t.stolen],
          ['Mistet til andre', t.robbed],
          ['Brukt på bygninger', t.spent.buildings],
          ['Brukt på kuer', t.spent.cows],
          ['Brukt på pynt', t.spent.decor],
          ['Brukt på nye gårder', t.spent.farms],
          ['Levert til Melkeunderverket', t.delivered],
          ['Igjen til slutt', t.milk],
        ]}
      />
      <Facts
        title="Kamper"
        rows={[
          ['Angrep', t.attacks],
          ['Vunnet', `${number(t.wins)} (${share(t.wins, t.attacks)})`],
          ['Ble angrepet', t.attacked],
          ['Stoppet', `${number(t.stopped)} (${share(t.stopped, t.attacked)})`],
          ['Kuer slått', t.slain],
          ['Underverknivåer revet', t.torn],
          ['Angrep oftest', t.favourite],
          ['Største rival', t.rival],
          ['Beste angrep', t.best],
          ['Verste tap', t.worst],
        ]}
      />
      <Facts
        title="Kuer"
        rows={[
          ['Trent', herdText(t.trained)],
          ['Mistet', herdText(t.fallen)],
          ['Sendt til alliansen', t.helped],
          ['Gårder speidet', t.scouted],
          ['Speidere tatt', t.caught],
          ['Gått til sammen', `${number(t.walked)} ruter`],
        ]}
      />
      <Facts
        title="Gullspannet"
        rows={[
          ['Tatt', `${number(t.pails)} ${t.pails === 1 ? 'gang' : 'ganger'}`],
          ['Hatt det i', timeText(t.pailMs)],
        ]}
      />
      {won.length > 0 && <Facts title="Priser" rows={won} />}
    </>
  );
};

const Players = ({ stats, uid }: { stats: Stats; uid: number }) => {
  const [chosen, setChosen] = useState(uid);
  const [search, setSearch] = useState('');
  const player = stats.players.find((t) => t.uid === chosen);
  if (player) {
    return (
      <>
        <div className={styles.guideNav}>
          <strong className={styles.name}>{player.name}</strong>
          <Button size="small" onPress={() => setChosen(-1)}>
            Alle spillere
          </Button>
        </div>
        <Player stats={stats} player={player} />
      </>
    );
  }
  const wanted = search.trim().toLowerCase();
  const found = stats.players.filter((t) =>
    t.name.toLowerCase().includes(wanted),
  );
  return (
    <>
      <TextInput
        aria-label="Søk etter spiller"
        placeholder="Søk etter spiller"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {!found.length && <p className={styles.text}>Fant ingen spillere.</p>}
      <ol className={styles.list}>
        {found.map((t) => (
          <li key={t.uid} className={t.uid === uid ? styles.self : undefined}>
            <span>
              {t.place}. {t.name}
            </span>
            <span className={styles.time}>{number(t.levels)} nivåer</span>
            <Button
              size="small"
              aria-label={`Vis ${t.name}`}
              onPress={() => setChosen(t.uid)}
            >
              Vis
            </Button>
          </li>
        ))}
      </ol>
    </>
  );
};

const TeamCard = ({ stats, team: t }: { stats: Stats; team: TeamStats }) => {
  const members = t.team.members.flatMap(
    (id) => stats.players.find((p) => p.uid === id) ?? [],
  );
  const stolen = members.reduce((sum, m) => sum + m.stolen, 0);
  const delivered = Object.values(t.delivered).reduce((a, b) => a + b, 0);
  const most = Math.max(1, ...members.map((m) => t.delivered[m.uid] ?? 0));
  return (
    <li>
      <div className={styles.head}>
        {t.team.name && (
          <img
            className={styles.bigEmblem}
            src={urlOf(emblemSprite(emblemOf(t.team)))}
            alt=""
          />
        )}
        <strong className={styles.name}>
          {t.name}
          {t.team === stats.winner.team && <em className={styles.won}>Vant</em>}
        </strong>
      </div>
      <Facts
        rows={[
          [
            'Melkeunderverket',
            `Nivå ${t.team.wonder?.level ?? 0} av ${WONDER_LEVELS}`,
          ],
          ['Nivåer bygget', t.built],
          ['Nivåer mistet', t.lost],
          ['Melk levert', delivered],
          ['Angrep på underverket', t.attacked],
          ['Stoppet', `${number(t.stopped)} (${share(t.stopped, t.attacked)})`],
          ['Melk stjålet av medlemmene', stolen],
        ]}
      />
      <ul className={styles.members}>
        {members.map((m) => (
          <li key={m.uid}>
            <strong>{m.name}</strong>
            <div className={`${styles.meter} ${styles.health}`}>
              <span
                style={{
                  width: `${((t.delivered[m.uid] ?? 0) / most) * 100}%`,
                }}
              />
            </div>
            <span className={styles.note}>
              Leverte {number(t.delivered[m.uid] ?? 0)} melk, sendte{' '}
              {number(t.helped[m.uid] ?? 0)} forsvarere og vant {number(m.wins)}{' '}
              angrep
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
};

const Everyone = ({ stats }: { stats: Stats }) => {
  const { all, series, end } = stats;
  const cow = COWS[favouriteCow(all.trained)];
  return (
    <>
      <Graph
        title="Melk på alle gårdene"
        series={series.milk}
        end={end}
        unit="melk"
      />
      <Graph title="Kuer" series={series.cows} end={end} unit="kuer" />
      <Graph
        title="Angrep i timen"
        series={series.attacks}
        end={end}
        unit="angrep"
      />
      <Facts
        title="Spillet"
        rows={[
          ['Varte i', duration(end - stats.from)],
          ['Spillere', stats.players.length],
          ['Gårder', all.farms],
          ['Handlinger', all.actions],
          ['Meldinger i chatten', all.chats],
          ['Travleste time', busiest(all.hours)],
        ]}
      />
      <Facts
        title="Melk"
        rows={[
          ['Produsert', all.produced],
          ['Stjålet', all.stolen],
          ['Brukt på bygninger', all.buildings],
          ['Brukt på kuer', all.cows],
          ['Brukt på pynt', all.decor],
          ['Levert til underverk', all.delivered],
        ]}
      />
      <Facts
        title="Kamper"
        rows={[
          ['Angrep', all.attacks],
          ['Vunnet', `${number(all.wins)} (${share(all.wins, all.attacks)})`],
          ['Angrep fra Abakua', all.abakua.attacks],
          ['Abakua vant', all.abakua.wins],
          ['Kuer falt', herdSize(all.fallen)],
        ]}
      />
      <Facts
        title="Mest populært"
        rows={[
          [
            'Ku',
            `${cow.name}, ${number(Math.max(...Object.values(all.trained)))} trent`,
          ],
          [
            'Bygning',
            `${BUILDINGS[all.building[0]]}, ${number(all.building[1])} nivåer bygget`,
          ],
          [
            'Pynt',
            `${all.decoration}, kjøpt ${number(all.decorations)} ganger`,
          ],
          ['Kuer trent', herdSize(all.trained)],
          ['Kuene gikk til sammen', `${number(all.walked)} ruter`],
        ]}
      />
    </>
  );
};

const Moments = ({ stats }: { stats: Stats }) => {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(stats.moments.length / MOMENTS_PER_PAGE);
  return (
    <>
      <ol className={styles.moments}>
        {stats.moments
          .slice(page * MOMENTS_PER_PAGE, (page + 1) * MOMENTS_PER_PAGE)
          .map(({ at, text }, i) => (
            <li key={i}>
              <span className={styles.note}>{when(at)}</span>
              {text}
            </li>
          ))}
      </ol>
      {pages > 1 && (
        <div className={styles.guideNav}>
          <Button disabled={!page} onPress={() => setPage(page - 1)}>
            Forrige
          </Button>
          <span>
            Side {page + 1} av {pages}
          </span>
          <Button
            disabled={page + 1 >= pages}
            onPress={() => setPage(page + 1)}
          >
            Neste
          </Button>
        </div>
      )}
    </>
  );
};

const Advanced = ({ stats, uid }: { stats: Stats; uid: number }) => {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('players');
  return (
    <>
      <div className={styles.statTabs}>
        {TABS.map(([id, title]) => (
          <Button
            key={id}
            dark={tab === id}
            aria-pressed={tab === id}
            onPress={() => setTab(id)}
          >
            {title}
          </Button>
        ))}
      </div>
      {tab === 'players' && <Players stats={stats} uid={uid} />}
      {tab === 'teams' && (
        <ol className={styles.allTeams}>
          {stats.teams.map((team) => (
            <TeamCard key={team.team.id} stats={stats} team={team} />
          ))}
        </ol>
      )}
      {tab === 'all' && <Everyone stats={stats} />}
      {tab === 'moments' && <Moments stats={stats} />}
    </>
  );
};

const Compact = ({ stats, uid }: { stats: Stats; uid: number }) => {
  const [all, setAll] = useState(false);
  const { winner, awards } = stats;
  const me = stats.players.find((t) => t.uid === uid);
  const mine = awards.flatMap(({ title, top }) =>
    top.filter((t) => t.uid === uid).map((t) => `${title} (${t.rank}. plass)`),
  );
  return (
    <>
      <div className={styles.winner}>
        <img src={urlOf(wonderSprite(WONDER_LEVELS))} alt="" />
        <div>
          {winner.team?.name && (
            <img
              className={styles.bigEmblem}
              src={urlOf(emblemSprite(emblemOf(winner.team)))}
              alt=""
            />
          )}
          <strong className={styles.name}>{winner.name} vant</strong>
          <p className={styles.note}>
            {winner.team?.name && `${winner.members.join(', ')}. `}
            Melkeunderverket sto ferdig {when(stats.end)}.
          </p>
        </div>
      </div>
      {me && (
        <>
          <Facts
            title="Du"
            rows={[
              ['Plass på nivåer', `${me.place}. av ${stats.players.length}`],
              ['Melk produsert', me.produced],
              ['Melk stjålet', me.stolen],
              ['Angrep vunnet', me.wins],
              ['Nivåer bygget', me.built],
              ['Kuer mistet', herdSize(me.fallen)],
            ]}
          />
          {mine.length > 0 && (
            <p className={styles.text}>
              Du er blant de tre beste i: {mine.join(', ')}.
            </p>
          )}
        </>
      )}
      <section>
        <h4 className={styles.heading}>Priser</h4>
        <ul className={styles.awards}>
          {(all ? awards : awards.slice(0, FIRST_AWARDS)).map((award) => (
            <AwardRow key={award.title} award={award} uid={uid} />
          ))}
        </ul>
      </section>
      {!all && awards.length > FIRST_AWARDS && (
        <Button onPress={() => setAll(true)}>
          Vis alle {awards.length} prisene
        </Button>
      )}
    </>
  );
};

const StatsView = ({ world }: { world: World }) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [advanced, setAdvanced] = useState(false);

  useEffect(() => {
    let open = true;
    world.stats().then((result) => {
      if (open) setStats(result);
    });
    return () => {
      open = false;
    };
  }, [world]);

  if (!stats) return <p className={styles.text}>Teller opp…</p>;
  return (
    <div className={styles.statistics}>
      {advanced ? (
        <Advanced stats={stats} uid={world.uid} />
      ) : (
        <Compact stats={stats} uid={world.uid} />
      )}
      <Button dark={!advanced} onPress={() => setAdvanced(!advanced)}>
        {advanced ? 'Tilbake til prisene' : 'Avansert statistikk'}
      </Button>
    </div>
  );
};

export default StatsView;
