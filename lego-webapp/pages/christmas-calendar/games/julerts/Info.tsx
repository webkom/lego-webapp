import styles from './JuleRts.module.css';
import KindIcon, { TypeIcon } from './KindIcon';
import { AGES, STATS, TYPES } from './data';
import { FACTIONS } from './factions';
import { AGE_POWER, bonus, getStats, isUnlocked } from './game';
import { SPRITES } from './sprites';
import type { Kind, Side, UnitType } from './data';
import type { Entity, Game } from './game';
import type { ReactNode } from 'react';

const Versus = ({ label, type }: { label: string; type: UnitType }) => (
  <span className={styles.beats}>
    {label} mot
    <TypeIcon type={type} />
    {TYPES[type].plural}
  </span>
);

type KindInfoProps = {
  game: Game;
  side: Side;
  kind: Kind;
  /** One on the map, and not just the kind in general */
  entity?: Entity;
};

export const KindInfo = ({ game, side, kind, entity }: KindInfoProps) => {
  const { name, hint, hp, type, steady, seconds, age = 0 } = STATS[kind];
  const weakness = (Object.keys(TYPES) as UnitType[]).find(
    (other) => TYPES[other].beats === type,
  );
  const stats = getStats(game, side, kind);
  const life = Math.ceil(stats.hp);
  const time =
    seconds / (stats.speed ? bonus(game, side, 'training', kind) : 1);
  const rows: [string, ReactNode][] = [
    ['Liv', entity ? `${Math.ceil((entity.hp / hp) * life)}/${life}` : life],
    ['Skade', stats.damage && `${Math.round(stats.damage)} i sekundet`],
    ['Helbreder', stats.heals && `${Math.round(stats.heals)} i sekundet`],
    ['Rekkevidde', Math.round(stats.range)],
    ['Fart', Math.round(stats.speed)],
    ['Tid', !entity && `${Math.ceil(time)} s`],
  ];

  return (
    <>
      <strong>
        {name}
        {type && ` (${TYPES[type].name})`}
      </strong>
      <span className={styles.sentence}>{hint}.</span>
      {type && <Versus label="God" type={TYPES[type].beats} />}
      {type && weakness && !steady && <Versus label="Svak" type={weakness} />}
      <dl className={styles.stats}>
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {!entity && !isUnlocked(game, side, kind) && (
        <strong>Krever {AGES[age].name}</strong>
      )}
    </>
  );
};

export const AgeInfo = ({ game, side }: { game: Game; side: Side }) => {
  const { faction, age } = game.sides[side];
  const next = age + 1;
  if (!AGES[next]) return <span>Du har nådd den siste alderen.</span>;

  const { soldiers, special } = FACTIONS[faction];
  const unlocked = [...soldiers, special].filter(
    (kind) => STATS[kind].age === next,
  );
  const percent = Math.round((AGE_POWER - 1) * 100);
  return (
    <>
      <strong>{AGES[next].name}</strong>
      <span>
        Alle gjør {percent}&nbsp;% mer skade og tåler {percent}&nbsp;% mer, og
        nissene jobber {percent}&nbsp;% raskere.
      </span>
      {unlocked.map((kind) => (
        <span key={kind} className={styles.beats}>
          <KindIcon kind={kind} icons={SPRITES[faction][next]} />
          Låser opp {STATS[kind].name}
        </span>
      ))}
    </>
  );
};
