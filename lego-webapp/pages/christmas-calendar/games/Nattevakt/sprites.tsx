import { useEffect, useRef } from 'react';
import { drawFighter } from '~/pages/christmas-calendar/games/Bodegaen/pit';
import { ARMS_UP } from '~/pages/christmas-calendar/games/Bodegaen/sprites';
import {
  ABAKU_PALETTE,
  ABAKU_ROWS,
} from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import styles from './Nattevakt.module.css';
import { cowById } from './data';
import type { CowId } from './data';

/*
 * Hvem som kan tegnes: kuene som går rundt om natta, pluss Abaku (det er deg,
 * spilleren) og Gamle-Geir, som ringer deg i introen.
 */
export type Who = CowId | 'abaku' | 'geir';

// null = Abaku, som tegnes rett fra pikselradene i IceTower
const orgOf = (who: Who) => {
  if (who === 'abaku') return null;
  if (who === 'geir') return 'backup';
  return cowById(who).org;
};

const CANVAS = 80;
const PX = 4;

/*
 * Kuene tegnes som i Bodegaen, men om natta får de lysende røde pupiller.
 * scary = armene i været, som når de hopper fram i jumpscaren.
 */
const drawCow = (
  ctx: CanvasRenderingContext2D,
  id: Who,
  facing: 1 | -1,
  scary: boolean,
  glow: boolean,
) => {
  const org = orgOf(id);
  ctx.save();
  ctx.translate(CANVAS / 2, 76);
  if (org) {
    drawFighter(ctx, org, PX, facing, { armsUp: scary });
  } else {
    // Abaku selv har ikke noe antrekk, så han tegnes rett fra pikselradene
    (scary ? ARMS_UP : ABAKU_ROWS).forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const color = ABAKU_PALETTE[row[c]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect((c - 8) * PX, (r - 16) * PX, PX, PX);
      }
    });
  }
  if (!glow && !org) {
    // Abaku sine pikselrader har bare hvite øyne, så han får svarte pupiller
    ctx.fillStyle = '#1a1a1a';
    for (const left of [3, 10]) {
      ctx.fillRect((left + 1 - 8) * PX, (6 - 16) * PX, PX, PX * 2);
    }
  }
  if (glow) {
    // Røde pupiller midt i øynene, med litt glød rundt
    ctx.shadowColor = '#ff2020';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff3030';
    for (const left of [3, 10]) {
      ctx.fillRect((left + 1 - 8) * PX, (6 - 16) * PX, PX, PX);
    }
  }
  ctx.restore();
};

export const NightCow = ({
  id,
  size,
  facing = 1,
  scary = false,
  glow = true,
  className,
}: {
  id: Who;
  size: number | string;
  facing?: 1 | -1;
  scary?: boolean;
  glow?: boolean;
  className?: string;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS, CANVAS);
    drawCow(ctx, id, facing, scary, glow);
  }, [id, facing, scary, glow]);
  return (
    <canvas
      ref={canvas}
      className={`${styles.cow} ${className ?? ''}`}
      width={CANVAS}
      height={CANVAS}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
};
