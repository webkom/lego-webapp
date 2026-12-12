import styles from './JuleRts.module.css';
import KindIcon, { TypeIcon } from './KindIcon';
import { GRADES, STATS, TYPES } from './data';
import { GRADE_POWER, bonus, getStats, isUnlocked } from './game';
import { LEADERS } from './leaders';
import { getSprites } from './sprites';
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
  const { name, hint, hp, type, steady, seconds, grade = 0 } = STATS[kind];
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
        <strong>Krever {GRADES[grade].name}</strong>
      )}
    </>
  );
};

export const GradeInfo = ({ game, side }: { game: Game; side: Side }) => {
  const { leader, grade, color } = game.sides[side];
  const next = grade + 1;
  if (!GRADES[next]) return <span>Du går siste året.</span>;

  const { soldiers, special } = LEADERS[leader];
  const unlocked = [...soldiers, special].filter(
    (kind) => STATS[kind].grade === next,
  );
  const percent = Math.round((GRADE_POWER - 1) * 100);
  return (
    <>
      <strong>{GRADES[next].name}</strong>
      {GRADES[next].note && <span>{GRADES[next].note}</span>}
      <span>
        Alle gjør {percent}&nbsp;% mer skade og tåler {percent}&nbsp;% mer, og
        nissene jobber {percent}&nbsp;% raskere.
      </span>
      {unlocked.map((kind) => (
        <span key={kind} className={styles.beats}>
          <KindIcon kind={kind} icons={getSprites(leader, color)[next]} />
          Låser opp {STATS[kind].name}
        </span>
      ))}
    </>
  );
};
