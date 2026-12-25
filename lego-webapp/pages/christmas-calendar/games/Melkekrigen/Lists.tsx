import { Button } from '@webkom/lego-bricks';
import { Fragment, useState } from 'react';
import styles from './Melkekrigen.module.css';
import StatsView from './Stats';
import { emblemOf, emblemSprite } from './emblem';
import { clock, duration, herdText, number, percent } from './format';
import {
  barrowSprite,
  cowSprite,
  leaderSprite,
  pailSprite,
  settlerSprite,
} from './render';
import { ABAKUA, COW_IDS, LEADERS, WONDER_LEVELS, herdSize } from './rules';
import { urlOf } from './scene';
import { aliveIn } from './sim';
import type { Herd } from './rules';
import type { Raid, Report } from './sim';
import type { World } from './world';

const raidPicture = (raid: Raid) => {
  if (raid.kind === 'settle') return urlOf(settlerSprite());
  const cow = [...COW_IDS].reverse().find((id) => aliveIn(raid)[id] > 0);
  return urlOf(cow ? cowSprite(cow) : barrowSprite(raid.milk ?? 0));
};

type ShowProps = { world: World; onShow: (place: string) => void };

/** Everything that is on its way, and on the map who has Gullspannet */
export const Movements = ({
  world,
  showPail,
  onShow,
  onDefend,
}: ShowProps & { showPail: boolean; onDefend: (farmId: string) => void }) => {
  const { now, raids, mateRaids, incoming, pail } = world;
  const mine = world.me?.farms.some((f) => f.id === pail.place);
  return (
    <>
      {incoming.map((raid) => (
        <div key={raid.id} className={styles.alarm}>
          {raid.leader && <img src={urlOf(leaderSprite(raid.leader))} alt="" />}
          <div>
            <strong>
              {raid.leader
                ? `${LEADERS[raid.leader]} skal rive Melkeunderverket`
                : `${raid.name} fra ${world.farmName(raid.farm)} angriper ${world.placeName(raid.target)}`}
            </strong>
            {raid.leader && (
              <span>
                {number(raid.cows.strong)} krigere på vei til{' '}
                {world.placeName(raid.target)}
              </span>
            )}
          </div>
          <span className={styles.time}>{duration(raid.arrive - now)}</span>
          {world.allyWonder(raid.target) ? (
            <Button size="small" onPress={() => onShow(raid.target)}>
              Send forsvar
            </Button>
          ) : (
            <Button size="small" onPress={() => onDefend(raid.target)}>
              Tren kuer
            </Button>
          )}
        </div>
      ))}
      {(showPail || raids.length + mateRaids.length > 0) && (
        <div className={styles.strip}>
          {showPail && (
            <Button
              className={styles.chip}
              aria-label={`Vis Gullspannet på kartet. ${mine ? 'Du' : pail.name} har det`}
              onPress={() => onShow(pail.place)}
            >
              <img src={urlOf(pailSprite())} alt="" />
              <span>
                Gullspannet
                <strong>
                  {pail.coming
                    ? `på vei til ${mine ? 'deg' : pail.name}`
                    : mine
                      ? 'er ditt'
                      : pail.name}
                  {!pail.coming &&
                    pail.since > 0 &&
                    ` ${duration(now - pail.since)}`}
                </strong>
              </span>
            </Button>
          )}
          {raids.map((raid) => (
            <Button
              key={raid.id}
              className={styles.chip}
              disabled={raid.kind === 'settle'}
              onPress={() => onShow(raid.target)}
            >
              <img src={raidPicture(raid)} alt="" />
              <span>
                {raid.kind === 'settle'
                  ? 'Ny gård'
                  : raid.result
                    ? `Hjem fra ${world.placeName(raid.target)}`
                    : raid.kind === 'milk'
                      ? `${number(raid.milk ?? 0)} melk til ${world.placeName(raid.target)}`
                      : raid.kind === 'help'
                        ? `Hjelp til ${world.placeName(raid.target)}`
                        : raid.kind === 'scout'
                          ? `Speider på ${world.placeName(raid.target)}`
                          : `Angriper ${world.placeName(raid.target)}`}
                <strong>
                  {duration(
                    (raid.result ? raid.result.home : raid.arrive) - now,
                  )}
                </strong>
              </span>
            </Button>
          ))}
          {mateRaids.map((raid) => (
            <Button
              key={raid.id}
              className={styles.chip}
              onPress={() => onShow(raid.target)}
            >
              <img src={raidPicture(raid)} alt="" />
              <span>
                {world.playerName(raid.uid)} sender{' '}
                {raid.kind === 'milk'
                  ? `${number(raid.milk ?? 0)} melk`
                  : herdText(raid.cows)}{' '}
                til underverket
                <strong>{duration(raid.arrive - now)}</strong>
              </span>
            </Button>
          ))}
        </div>
      )}
    </>
  );
};

export const reportTitle = (world: World, r: Report) => {
  const abakua = r.kind === 'defence' && r.place === ABAKUA.id;
  const from = abakua ? r.name : `${r.name} fra ${world.farmName(r.place)}`;
  const mine = world.farmName(r.farm);
  if (r.broke) {
    return r.kind === 'defence'
      ? `${from} rev ned et nivå av Melkeunderverket på ${mine}`
      : `Du rev ned et nivå av Melkeunderverket hos ${r.name}`;
  }
  if (r.pail) {
    const milk = r.loot ? ` og ${number(r.loot)} melk` : '';
    return r.kind === 'defence'
      ? `${from} tok Gullspannet${milk} fra ${mine}`
      : `Du tok Gullspannet${milk} fra ${r.name}`;
  }
  if (r.kind === 'settle') return `${r.name} er bygget`;
  if (r.kind === 'milk') return `${r.name} fikk ${number(r.loot)} melk`;
  if (r.kind === 'scout') {
    return r.won
      ? `Du speidet på ${r.name}`
      : `Speiderne kom aldri hjem fra ${r.name}`;
  }
  if (r.kind === 'caught')
    return `${from} prøvde å speide på ${mine}, men ble stoppet`;
  if (r.kind === 'defence') {
    if (r.loot) return `${from} stjal ${number(r.loot)} melk fra ${mine}`;
    if (abakua && !r.won) return `${from} skadet Melkeunderverket på ${mine}`;
    return r.won
      ? `${from} angrep ${mine}, men ble stoppet`
      : `${from} vant over kuene på ${mine}, men fant ingen melk`;
  }
  if (!r.won) return `Du tapte mot ${r.name}`;
  return `Du stjal ${number(r.loot)} melk fra ${r.name}`;
};

const BattleFacts = ({ report: r }: { report: Report }) => {
  const attacked = r.kind === 'raid';
  const text = (group: Herd, warriors: boolean) =>
    warriors ? `${number(group.strong)} krigere` : herdText(group);
  const sides = [
    {
      title: 'Angrep',
      cows: r.came,
      lost: attacked ? r.lost : r.killed,
      warriors: r.kind === 'defence' && r.place === ABAKUA.id,
    },
    {
      title: 'Forsvar',
      cows: r.met,
      lost: attacked ? r.killed : r.lost,
      warriors: false,
    },
  ];
  return (
    <dl className={styles.battleFacts}>
      {sides.map(({ title, cows, lost, warriors }) => (
        <Fragment key={title}>
          <dt>{title}</dt>
          {cows ? (
            <>
              <dd>{text(cows, warriors)}</dd>
              <dd className={styles.fallen}>
                {herdSize(cows) > 0 &&
                  `Mistet ${herdSize(lost) ? text(lost, warriors) : 'ingen'}`}
              </dd>
            </>
          ) : (
            <dd>Ingen kom hjem og kunne si hvor mange de var</dd>
          )}
        </Fragment>
      ))}
      {r.wonder && r.wonder.level > 0 && (
        <>
          <dt>Underverk</dt>
          <dd>
            {r.broke
              ? `Falt fra nivå ${r.wonder.level} til ${r.wonder.level - 1}`
              : `Nivå ${r.wonder.level}, ${percent(r.wonder.to)} styrke igjen`}
            {!r.broke && (
              <div className={`${styles.meter} ${styles.health}`}>
                <span style={{ width: `${r.wonder.to * 100}%` }} />
              </div>
            )}
          </dd>
        </>
      )}
    </dl>
  );
};

const REPORTS_PER_PAGE = 10;

export const Reports = ({ world, onShow }: ShowProps) => {
  const [others, setOthers] = useState(false);
  const [page, setPage] = useState(0);
  const reports = world.reports.filter(
    (r) => !others || r.kind === 'defence' || r.kind === 'caught',
  );
  const pages = Math.max(1, Math.ceil(reports.length / REPORTS_PER_PAGE));
  const first = page * REPORTS_PER_PAGE;
  return (
    <>
      <div className={styles.sections}>
        {[false, true].map((only) => (
          <Button
            key={String(only)}
            dark={others === only}
            aria-pressed={others === only}
            onPress={() => {
              setOthers(only);
              setPage(0);
            }}
          >
            {only ? 'Fra andre' : 'Alle'}
          </Button>
        ))}
      </div>
      {!reports.length && <p>Ingen hendelser ennå.</p>}
      <ul className={`${styles.list} ${styles.reports}`}>
        {reports.slice(first, first + REPORTS_PER_PAGE).map((r) => (
          <li key={`${r.id}-${r.kind}`}>
            <div>
              <strong>{reportTitle(world, r)}</strong>
              {r.found && (
                <span className={styles.note}>
                  {number(r.found.milk)} melk, {herdText(r.found.cows)}
                  {r.found.wonder !== undefined &&
                    `. Melkeunderverket er på nivå ${r.found.wonder}`}
                </span>
              )}
              {r.kind === 'scout' && !r.won && (
                <span className={styles.note}>Du sendte for få speidere.</span>
              )}
              {r.kind === 'caught' && (
                <span className={styles.note}>
                  Det kom {herdText(r.killed)}.
                </span>
              )}
              {(r.kind === 'raid' || r.kind === 'defence') && (
                <BattleFacts report={r} />
              )}
              {r.place && (
                <Button size="small" onPress={() => onShow(r.place!)}>
                  Vis på kartet
                </Button>
              )}
            </div>
            <span className={styles.time}>{clock(r.at)}</span>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className={styles.guideNav}>
          <Button disabled={!page} onPress={() => setPage(page - 1)}>
            Nyere
          </Button>
          <span>
            Side {page + 1} av {pages}
          </span>
          <Button
            disabled={page + 1 >= pages}
            onPress={() => setPage(page + 1)}
          >
            Eldre
          </Button>
        </div>
      )}
    </>
  );
};

const RANKINGS = [
  ['wonder', 'Underverk'],
  ['levels', 'Nivåer'],
  ['milk', 'Melk'],
] as const;

const RANKING_TEXT = {
  wonder: 'Høyeste nivå på Melkeunderverket. Først til nivå 15 vinner.',
  levels: 'Nivåene på alle bygningene dine lagt sammen, på alle gårdene.',
  milk: 'De med mest melk akkurat nå. Send en speider for å se hvor mye de har.',
};

const WonderRanking = ({ world, onShow }: ShowProps) => {
  const { teams } = world;
  if (!teams.length) return <p>Ingen har laget en allianse ennå.</p>;
  return (
    <ol className={styles.teams}>
      {teams.map((team) => {
        const level = team.wonder?.level ?? 0;
        return (
          <li key={team.id}>
            <span className={styles.emblem}>
              {team.name && (
                <img src={urlOf(emblemSprite(emblemOf(team)))} alt="" />
              )}
            </span>
            <div>
              <strong className={styles.name}>
                {team.rank}. {world.teamName(team)}
              </strong>
              {world.isWinner(team) && (
                <strong className={styles.won}>Vant</strong>
              )}
              <span className={styles.note}>
                {team.name
                  ? `Medlemmer: ${team.members.map((id) => world.playerName(id)).join(', ')}`
                  : 'Bygger alene'}
              </span>
              <div className={`${styles.meter} ${styles.health}`}>
                <span style={{ width: `${(level / WONDER_LEVELS) * 100}%` }} />
              </div>
              <strong>
                {team.wonder
                  ? `Nivå ${level} av ${WONDER_LEVELS}`
                  : 'Har ikke begynt å bygge'}
              </strong>
            </div>
            {team.wonder && (
              <Button
                size="small"
                aria-label={`Vis ${world.teamName(team)} på kartet`}
                onPress={() => onShow(team.wonder!.farm)}
              >
                Vis
              </Button>
            )}
          </li>
        );
      })}
    </ol>
  );
};

export const Ranking = ({ world, onShow }: ShowProps) => {
  const [by, setBy] = useState<keyof typeof RANKING_TEXT | 'awards'>('wonder');
  const rows = by === 'milk' ? world.milkRanking : world.ranking;
  return (
    <>
      <div className={world.ended ? styles.statTabs : styles.sections}>
        {RANKINGS.map(([id, title]) => (
          <Button
            key={id}
            dark={by === id}
            aria-pressed={by === id}
            onPress={() => setBy(id)}
          >
            {title}
          </Button>
        ))}
        {world.ended && (
          <Button
            dark={by === 'awards'}
            aria-pressed={by === 'awards'}
            onPress={() => setBy('awards')}
          >
            Priser
          </Button>
        )}
      </div>
      {by !== 'awards' && <p className={styles.note}>{RANKING_TEXT[by]}</p>}
      {by === 'awards' ? (
        <StatsView world={world} />
      ) : by === 'wonder' ? (
        <WonderRanking world={world} onShow={onShow} />
      ) : (
        <ol className={styles.list}>
          {rows
            .filter((row) => row.rank <= 20 || row.uid === world.uid)
            .map((row) => (
              <li
                key={row.uid}
                className={row.uid === world.uid ? styles.self : undefined}
              >
                <span>
                  {row.rank}. {row.name}
                </span>
                <span className={styles.time}>{row.levels}</span>
                <Button
                  size="small"
                  aria-label={`Vis ${row.name} på kartet`}
                  onPress={() => onShow(row.place)}
                >
                  Vis
                </Button>
              </li>
            ))}
        </ol>
      )}
    </>
  );
};
