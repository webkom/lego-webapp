import { Button, Modal } from '@webkom/lego-bricks';
import { memo, useEffect, useRef, useState } from 'react';
import styles from './AbakuaSmash.module.css';
import { FIGHTER_LIST } from './fighters';
import { drawAbakuaFighter } from './render';
import type { FighterId, MoveKey } from './types';

const MOVE_GROUPS: {
  title: string;
  hint: string;
  moves: [MoveKey, string][];
}[] = [
  {
    title: 'Slag',
    hint: 'J',
    moves: [
      ['normalNeutral', 'Stå'],
      ['normalSide', 'Side'],
      ['normalUp', 'Opp'],
      ['normalDown', 'Ned'],
    ],
  },
  {
    title: 'Spesial',
    hint: 'K',
    moves: [
      ['powerNeutral', 'Stå'],
      ['powerSide', 'Side'],
      ['powerUp', 'Opp'],
      ['powerDown', 'Ned'],
    ],
  },
  {
    title: 'Kraftslag',
    hint: 'H, hold for å lade',
    moves: [
      ['smashSide', 'Side'],
      ['smashUp', 'Opp'],
      ['smashDown', 'Ned'],
    ],
  },
  {
    title: 'Superangrep',
    hint: 'K når du har superkraft',
    moves: [['super', 'Super']],
  },
];

export const FighterPortrait = memo(function FighterPortrait({
  org,
  px = 4,
  size = 76,
  altIndex = 0,
}: {
  org: FighterId;
  px?: number;
  size?: number;
  altIndex?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size - 4);
    drawAbakuaFighter(ctx, org, px, 1, altIndex);
  }, [org, px, size, altIndex]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={styles.portrait}
      aria-hidden
    />
  );
});

const MovesPage = ({ start }: { start: FighterId }) => {
  const [index, setIndex] = useState(
    FIGHTER_LIST.findIndex((f) => f.id === start),
  );
  const count = FIGHTER_LIST.length;
  const fighter = FIGHTER_LIST[index];
  const next = FIGHTER_LIST[(index + 1) % count];

  return (
    <div className={styles.movesPage} data-testid="smash-moves-drawer">
      <div className={styles.movesHeader}>
        <FighterPortrait org={fighter.id} px={3} size={56} />
        <div className={styles.grow}>
          <h4 className={styles.heading}>{fighter.name}</h4>
          <span className={styles.meta}>{fighter.archetype}</span>
        </div>
        <span className={styles.meta}>
          {index + 1} av {count}
        </span>
      </div>
      <div className={styles.movesGrid}>
        {MOVE_GROUPS.map(({ title, hint, moves }) => (
          <section key={title}>
            <h5 className={styles.moveGroup}>
              {title} <span className={styles.meta}>{hint}</span>
            </h5>
            {moves.map(([key, direction]) => (
              <div key={key} className={styles.moveRow}>
                <span className={styles.moveDirection}>{direction}</span>
                <div>
                  <strong>{fighter.moves[key].name}</strong>
                  <div className={styles.meta}>
                    {fighter.moves[key].description}
                  </div>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className={styles.movesNav}>
        <Button
          size="small"
          secondary
          onPress={() => setIndex((index - 1 + count) % count)}
        >
          Forrige
        </Button>
        <Button
          dark
          size="small"
          data-testid="moves-next"
          onPress={() => setIndex((index + 1) % count)}
        >
          Neste: {next.name}
        </Button>
      </div>
    </div>
  );
};

export const MovesModal = ({
  start,
  isOpen,
  onOpenChange,
}: {
  start: FighterId;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) => (
  <Modal
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    title="Angrep"
    contentClassName={styles.movesModal}
  >
    <MovesPage start={start} />
  </Modal>
);
