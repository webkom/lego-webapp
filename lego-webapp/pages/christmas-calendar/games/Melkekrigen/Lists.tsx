import { Button } from '@webkom/lego-bricks';
import { useState } from 'react';
import styles from './Melkekrigen.module.css';
import { clock, duration, herdText, number } from './format';
import { barrowSprite, cowSprite, pailSprite, settlerSprite } from './render';
import { COW_IDS } from './rules';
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
  const { now, raids, incoming, pail } = world;
  const mine = world.me?.farms.some((f) => f.id === pail.place);
  return (
    <>
      {incoming.map((raid) => (
        <div key={raid.id} className={styles.alarm}>
          <strong>
            {raid.name} angriper {world.placeName(raid.target)}
          </strong>
          <span className={styles.time}>{duration(raid.arrive - now)}</span>
          <Button size="small" onPress={() => onDefend(raid.target)}>
            Tren kuer
          </Button>
        </div>
      ))}
      {(showPail || raids.length > 0) && (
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
        </div>
      )}
    </>
  );
};

export const reportTitle = (r: Report) => {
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

export const Ranking = ({ world, onShow }: ShowProps) => {
  const [byMilk, setByMilk] = useState(false);
  const rows = byMilk ? world.milkRanking : world.ranking;
  return (
    <>
      <div className={styles.sections}>
        <Button
          dark={!byMilk}
          aria-pressed={!byMilk}
          onPress={() => setByMilk(false)}
        >
          Flest nivåer
        </Button>
        <Button
          dark={byMilk}
          aria-pressed={byMilk}
          onPress={() => setByMilk(true)}
        >
          Mest melk
        </Button>
      </div>
      <p className={styles.note}>
        {byMilk
          ? 'De med mest melk akkurat nå. Send en speider for å se hvor mye de har.'
          : 'Nivåene på alle bygningene dine lagt sammen, på alle gårdene.'}
      </p>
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
    </>
  );
};
