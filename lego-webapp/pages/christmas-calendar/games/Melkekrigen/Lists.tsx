import { Button } from '@webkom/lego-bricks';
import { useState } from 'react';
import styles from './Melkekrigen.module.css';
import { emblemSprite } from './emblem';
import { clock, duration, herdText, number, percent } from './format';
import { barrowSprite, cowSprite, pailSprite, settlerSprite } from './render';
import { COW_IDS, WONDER_HEALTH, WONDER_LEVELS } from './rules';
import { urlOf } from './scene';
import type { Raid, Report } from './sim';
import type { World } from './world';

const raidPicture = (raid: Raid) => {
  if (raid.kind === 'settle') return urlOf(settlerSprite());
  const cow = [...COW_IDS].reverse().find((id) => raid.cows[id] > 0);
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
          <strong>
            {raid.name} angriper {world.placeName(raid.target)}
          </strong>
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

export const reportTitle = (r: Report) => {
  if (r.broke) {
    return r.kind === 'defence'
      ? `${r.name} rev ned et nivå av Melkeunderverket`
      : `Du rev ned et nivå av Melkeunderverket hos ${r.name}`;
  }
  if (r.pail) {
    const milk = r.loot ? ` og ${number(r.loot)} melk` : '';
    return r.kind === 'defence'
      ? `${r.name} tok Gullspannet${milk} fra deg`
      : `Du tok Gullspannet${milk} fra ${r.name}`;
  }
  if (r.kind === 'settle') return `${r.name} er bygget`;
  if (r.kind === 'milk') return `${r.name} fikk ${number(r.loot)} melk`;
  if (r.kind === 'scout') {
    return r.won
      ? `Du speidet på ${r.name}`
      : `Speiderne kom aldri hjem fra ${r.name}`;
  }
  if (r.kind === 'caught') return `Du stoppet speiderne til ${r.name}`;
  if (r.kind === 'defence') {
    if (r.loot) return `${r.name} stjal ${number(r.loot)} melk fra deg`;
    return r.won
      ? `Du stoppet angrepet fra ${r.name}`
      : `${r.name} vant over kuene dine, men fant ingen melk`;
  }
  if (!r.won) return `Du tapte mot ${r.name}`;
  return `Du stjal ${number(r.loot)} melk fra ${r.name}`;
};

export const Reports = ({ world, onShow }: ShowProps) => {
  const reports = world.me?.reports ?? [];
  if (!reports.length) return <p>Ingen hendelser ennå.</p>;
  return (
    <ul className={`${styles.list} ${styles.reports}`}>
      {reports.map((r) => (
        <li key={`${r.id}-${r.kind}`}>
          <div>
            <strong>{reportTitle(r)}</strong>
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
            {(r.kind === 'raid' || r.kind === 'defence') && (
              <span className={styles.note}>
                Du mistet {herdText(r.lost)}. Motstanderen mistet{' '}
                {herdText(r.killed)}.
              </span>
            )}
            {r.damage && !r.broke && (
              <span className={styles.note}>
                Melkeunderverket mistet {percent(r.damage / WONDER_HEALTH)}{' '}
                styrke.
              </span>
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
      {teams.map((team, i) => {
        const level = team.wonder?.level ?? 0;
        return (
          <li key={team.id}>
            <span className={styles.emblem}>
              {team.name && (
                <img src={urlOf(emblemSprite(team.emblem ?? 0))} alt="" />
              )}
            </span>
            <div>
              <strong className={styles.name}>
                {i + 1}. {world.teamName(team)}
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
  const [by, setBy] = useState<keyof typeof RANKING_TEXT>('wonder');
  const rows = by === 'milk' ? world.milkRanking : world.ranking;
  return (
    <>
      <div className={styles.sections}>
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
      </div>
      <p className={styles.note}>{RANKING_TEXT[by]}</p>
      {by === 'wonder' ? (
        <WonderRanking world={world} onShow={onShow} />
      ) : (
        <ol className={styles.list}>
          {rows
            .map((row, i) => ({ ...row, rank: i + 1 }))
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
