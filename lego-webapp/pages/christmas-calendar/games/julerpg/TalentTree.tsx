import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { Lock } from 'lucide-react';
import styles from './JuleRpg.module.css';
import { PxIcon } from './PixelIcon';
import { isCoreIcon } from './pixelIcons';
import {
  SPECS,
  TALENT_LEVELS,
  TALENT_TREES,
  canPick,
  isSkillRow,
  pickedUlt,
  ultFor,
} from './talents';
import type { Game } from './game';
import type { Talent } from './talents';

const ROW_H = 150;
const GAP = 22;
const KEYS = { s1: '1', s2: '2', s3: '3', ult: 'R' };

/** Says which R skill a talent needs when yours is a different one */
const needsNote = (talent: Talent, game: Game) =>
  talent.needs &&
  !talent.needs.includes(pickedUlt(game.c.cls, game.c.talents).id)
    ? `Krever ${talent.needs.map((id) => ultFor(game.c.cls, id).name).join(' eller ')}`
    : null;

export const TalentTree = ({ game }: { game: Game }) => {
  const { cls, level } = game.c;
  const tree = TALENT_TREES[cls];
  const specs = SPECS[cls];
  const lanes = specs.length;
  const picks = game.c.talents ?? [];
  const ult = pickedUlt(cls, picks).id;
  const levels = TALENT_LEVELS[cls];
  const lastLane = tree.reduce(
    (lane, row, r) =>
      !isSkillRow(row) && picks[r]
        ? row.findIndex((t) => t.id === picks[r])
        : lane,
    -1,
  );

  const state = (row: number, talent: Talent) => {
    const learned = picks[row] === talent.id;
    const available = canPick(cls, level, picks, talent);
    const closed =
      row < picks.length
        ? !learned
        : row === picks.length &&
          !!talent.from &&
          !talent.from.includes(picks[row - 1]);
    const off = !!talent.needs && !talent.needs.includes(ult);
    return cx(
      learned && styles.nodeOn,
      available && styles.nodeOpen,
      closed && styles.nodeShut,
      off && styles.nodeOff,
    );
  };

  const edges = tree.flatMap((row, r) =>
    row.flatMap((talent, i) =>
      (talent.from ?? []).map((from) => {
        const j = tree[r - 1].findIndex((t) => t.id === from);
        const lit = picks[r - 1] === from && picks[r] === talent.id;
        const open =
          picks[r - 1] === from &&
          picks.length === r &&
          canPick(cls, level, picks, talent);
        return (
          <line
            key={`${from}-${talent.id}`}
            x1={(j + 0.5) * 100}
            y1={r * ROW_H - GAP}
            x2={(i + 0.5) * 100}
            y2={r * ROW_H}
            className={cx(
              styles.edge,
              lit && styles.edgeOn,
              open && styles.edgeOpen,
            )}
          />
        );
      }),
    ),
  );

  return (
    <div className={styles.panelBody}>
      <div className={styles.talentTop}>
        <span className={styles.itemMeta}>
          Velg én per rad. Linjene viser hvor du kan gå videre. Rader med gull
          gir deg en ny ferdighet, og etter dem kan du bytte retning.
        </span>
        <span className={styles.tag}>{game.talentPoints} poeng igjen</span>
        <Button
          flat
          danger
          disabled={!game.canReset}
          onPress={() => game.resetTalents()}
        >
          Tilbakestill ({game.resetCost} g)
        </Button>
      </div>

      <div className={styles.treeScroll}>
        <div>
          <div
            className={styles.lanes}
            style={{
              gridTemplateColumns: `52px repeat(${lanes}, minmax(0, 1fr))`,
            }}
          >
            <span />
            {specs.map((spec, i) => (
              <div
                key={spec.name}
                className={cx(
                  styles.laneHead,
                  i === lastLane && styles.laneMine,
                )}
              >
                <strong>{spec.name}</strong>
                <span>{spec.text}</span>
              </div>
            ))}
          </div>

          <div className={styles.treeBody}>
            <div className={styles.treeLabels}>
              {tree.map((_, r) => (
                <span
                  key={r}
                  style={{ height: ROW_H }}
                  className={cx(
                    styles.laneLevel,
                    level < levels[r] && styles.laneLocked,
                  )}
                >
                  {level < levels[r] && <Lock size={11} />}
                  Nv {levels[r]}
                </span>
              ))}
            </div>
            <div className={styles.treeRows}>
              <svg
                className={styles.treeEdges}
                viewBox={`0 0 ${lanes * 100} ${tree.length * ROW_H}`}
                preserveAspectRatio="none"
                aria-hidden
              >
                {edges}
              </svg>
              {tree.map((row, r) =>
                isSkillRow(row) ? (
                  <div
                    key={r}
                    className={styles.hub}
                    style={{ height: ROW_H - GAP, marginBottom: GAP }}
                  >
                    <div className={styles.hubCards}>
                      {row.map((talent) => (
                        <button
                          key={talent.id}
                          type="button"
                          className={cx(styles.hubCard, state(r, talent))}
                          disabled={!canPick(cls, level, picks, talent)}
                          onClick={() => game.learnTalent(talent.id)}
                        >
                          {isCoreIcon(talent.id) ? (
                            <PxIcon core={talent.id} />
                          ) : (
                            <PxIcon icon={talent.icon} />
                          )}
                          <strong>
                            {talent.name}{' '}
                            <kbd className={styles.hubKey}>
                              {KEYS[talent.skill!.slot]}
                            </kbd>
                          </strong>
                          <span>{talent.text}</span>
                          <em>
                            Ventetid {talent.skill!.cd} s
                            {needsNote(talent, game) &&
                              ` · ${needsNote(talent, game)}`}
                          </em>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div
                    key={r}
                    className={styles.treeRow}
                    style={{
                      height: ROW_H,
                      paddingBottom: GAP,
                      gridTemplateColumns: `repeat(${lanes}, minmax(0, 1fr))`,
                    }}
                  >
                    {row.map((talent) => (
                      <button
                        key={talent.id}
                        type="button"
                        className={cx(styles.node, state(r, talent))}
                        disabled={!canPick(cls, level, picks, talent)}
                        onClick={() => game.learnTalent(talent.id)}
                      >
                        <span className={styles.nodeIcon}>
                          <PxIcon icon={talent.icon} />
                        </span>
                        <strong className={styles.nodeName}>
                          {talent.name}
                        </strong>
                        <span className={styles.nodeText}>{talent.text}</span>
                        {needsNote(talent, game) && (
                          <span className={styles.nodeNeeds}>
                            {needsNote(talent, game)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
