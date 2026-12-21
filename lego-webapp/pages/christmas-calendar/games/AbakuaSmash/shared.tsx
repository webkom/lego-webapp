import { Modal } from '@webkom/lego-bricks';
import { useEffect, useRef } from 'react';
import styles from './AbakuaSmash.module.css';
import { drawAbakuaFighter } from './render';
import type { FighterDef, FighterId, MoveKey } from './types';

const MOVE_ORDER: { key: MoveKey; label: string }[] = [
  { key: 'normalNeutral', label: 'Slag' },
  { key: 'normalSide', label: 'Side + Slag' },
  { key: 'normalUp', label: 'Opp + Slag' },
  { key: 'normalDown', label: 'Ned + Slag' },
  { key: 'smashSide', label: 'Side + Kraftslag' },
  { key: 'smashUp', label: 'Opp + Kraftslag' },
  { key: 'smashDown', label: 'Ned + Kraftslag' },
  { key: 'powerNeutral', label: 'Spesial' },
  { key: 'powerSide', label: 'Side + Spesial' },
  { key: 'powerUp', label: 'Opp + Spesial (redning)' },
  { key: 'powerDown', label: 'Ned + Spesial' },
];

export const FighterPortrait = ({
  org,
  px = 4,
  size = 76,
  altIndex = 0,
}: {
  org: FighterId;
  px?: number;
  size?: number;
  altIndex?: number;
}) => {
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
};

export const MovesModal = ({
  fighters,
  isOpen,
  onOpenChange,
}: {
  fighters: FighterDef[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) => (
  <Modal
    isOpen={isOpen}
    onOpenChange={onOpenChange}
    title="Angrep"
    contentClassName={styles.movesModal}
  >
    <div className={styles.movesGrid} data-testid="smash-moves-drawer">
      {fighters.map((f) => (
        <div key={f.id}>
          <h4 className={styles.heading}>{f.name}</h4>
          {MOVE_ORDER.map(({ key, label }) => (
            <div key={key} className={styles.moveRow}>
              <div className={styles.moveRowHeader}>
                <strong>{f.moves[key].name}</strong>
                <span className={styles.meta}>{label}</span>
              </div>
              <span className={styles.meta}>{f.moves[key].description}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  </Modal>
);
