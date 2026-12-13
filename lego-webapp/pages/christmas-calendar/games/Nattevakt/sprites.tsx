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

const CANVAS = 80;
const PX = 4;

/*
 * Kuene tegnes som i Bodegaen, men om natta får de lysende røde pupiller.
 * scary = armene i været, som når de hopper fram i jumpscaren.
 */
const drawCow = (
  ctx: CanvasRenderingContext2D,
  id: CowId,
  facing: 1 | -1,
  scary: boolean,
  glow: boolean,
) => {
  const spec = cowById(id);
  ctx.save();
  ctx.translate(CANVAS / 2, 76);
  if (spec.org) {
    drawFighter(ctx, spec.org, PX, facing, { armsUp: scary });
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
  id: CowId;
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

// Den ukjente personen i introen: bare en svart silhuett med hette
export const Shadow = ({ size }: { size: number }) => (
  <svg
    viewBox="0 0 60 120"
    width={size * 0.5}
    height={size}
    className={styles.shadow}
    aria-hidden
  >
    <path
      d="M30 4 C44 4 48 18 46 30 C52 34 56 44 56 60 L54 92 L46 92 L44 118 L34 118 L32 94 L28 94 L26 118 L16 118 L14 92 L6 92 L4 60 C4 44 8 34 14 30 C12 18 16 4 30 4 Z"
      fill="#050505"
    />
    <circle cx="25" cy="24" r="1.4" fill="#cfd6dd" opacity=".7" />
    <circle cx="35" cy="24" r="1.4" fill="#cfd6dd" opacity=".7" />
  </svg>
);
