import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { Check, Lock } from 'lucide-react';
import styles from './JuleRpg.module.css';
import {
  SPECS,
  TALENT_LEVELS,
  TALENT_TREES,
  canPick,
  isSharedRow,
} from './talents';
import type { Game } from './game';
import type { Talent } from './talents';

export const TalentTree = ({ game }: { game: Game }) => {
  const { cls, level } = game.c;
  const tree = TALENT_TREES[cls];
  const specs = SPECS[cls];
  const picks = game.c.talents ?? [];
  const lastLane = tree.reduce(
    (lane, row, r) =>
      !isSharedRow(row) && picks[r]
        ? row.findIndex((t) => t.id === picks[r])
        : lane,
    -1,
  );

  const card = (row: number, talent: Talent, linked = false) => {
    const learned = picks[row] === talent.id;
    const available = canPick(cls, level, picks, talent);
    const closed =
      row < picks.length
        ? !learned
        : row === picks.length &&
          !!talent.from &&
          !talent.from.includes(picks[row - 1]);
    return (
      <button
        key={talent.id}
        type="button"
        className={cx(
          styles.talent,
          linked && styles.linked,
          learned && styles.learned,
          available && styles.available,
          closed && styles.closed,
        )}
        disabled={!available}
        onClick={() => game.learnTalent(talent.id)}
      >
        <strong>
          {learned && <Check size={14} />}
          {talent.name}
        </strong>
        <span>{talent.text}</span>
      </button>
    );
  };

  return (
    <div className={styles.panelBody}>
      <div className={styles.talentTop}>
        <span className={styles.itemMeta}>
          Velg ett talent per rad. Felles rader samler grenene, og etter dem kan
          du bytte retning.
        </span>
        <span className={styles.tag}>{game.talentPoints} poeng igjen</span>
        <Button
          flat
          danger
          disabled={!picks.length || game.c.gold < game.resetCost}
          onPress={() => game.resetTalents()}
        >
          Tilbakestill ({game.resetCost} g)
        </Button>
      </div>
      <div
        className={styles.lanes}
        style={{ gridTemplateColumns: `52px repeat(${specs.length}, 1fr)` }}
      >
        <span />
        {specs.map((spec, i) => (
          <div
            key={spec.name}
            className={cx(styles.laneHead, i === lastLane && styles.laneMine)}
          >
            <strong>{spec.name}</strong>
            <span>{spec.text}</span>
          </div>
        ))}
        {tree.map((row, r) => {
          const lvl = TALENT_LEVELS[r];
          const label = (
            <span
              key={`lvl-${lvl}`}
              className={cx(styles.laneLevel, level < lvl && styles.laneLocked)}
            >
              {level < lvl && <Lock size={11} />}
              Nv {lvl}
            </span>
          );
          if (isSharedRow(row)) {
            return [
              label,
              <div key={`row-${r}`} className={styles.sharedRow}>
                <span className={styles.sharedLabel}>Felles</span>
                <div className={styles.sharedCards}>
                  {row.map((talent) => card(r, talent))}
                </div>
              </div>,
            ];
          }
          const linked = r > 0 && !isSharedRow(tree[r - 1]);
          return [label, ...row.map((talent) => card(r, talent, linked))];
        })}
      </div>
    </div>
  );
};
