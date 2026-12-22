import { useEffect, useRef } from 'react';
import styles from './Melkekrigen.module.css';
import {
  barnSprite,
  drawBuilding,
  drawDecor,
  drawFence,
  drawLights,
  drawTanks,
  stallSprite,
  tanksWidth,
} from './buildings';
import type { Building } from './rules';

const W = 80;
const H = 74;
const GROUND = 68;
const DECOR_SCALE = [
  2, 1.7, 1.6, 1.2, 2, 2, 1.8, 2, 1.7, 2, 2, 1.8, 2, 1.8, 1.7, 2, 1.2, 1.7,
];

type Props = {
  kind: Building | 'decor';
  level?: number;
  color?: number;
  /** How full the tank is, from 0 to 1 */
  fill?: number;
  /** Which decoration */
  id?: number;
};

/** A small picture of a building or a decoration, as it looks on the farm */
const Art = (props: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(props);

  useEffect(() => {
    const {
      kind,
      level = 1,
      color = 0,
      fill = 0,
      id = 0,
    }: Props = JSON.parse(key);
    const ctx = canvasRef.current!.getContext('2d')!;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#bcd6ec';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#eef4fa';
    ctx.fillRect(0, 50, W, H);
    if (kind === 'dairy') {
      drawBuilding(ctx, barnSprite(color, level), W / 2, GROUND, 2);
    } else if (kind === 'barn') {
      drawBuilding(ctx, stallSprite(level), W / 2, GROUND, 2);
    } else if (kind === 'tank') {
      ctx.translate(W / 2, GROUND - 5);
      ctx.scale(1.3, 1.3);
      drawTanks(ctx, -tanksWidth(level) / 2, 0, level, fill, 0.1);
    } else if (kind === 'fence') {
      drawFence(ctx, W, GROUND - 4, level);
    } else if (id < DECOR_SCALE.length) {
      const scale = DECOR_SCALE[id];
      ctx.translate(id === 3 ? 26 : W / 2, GROUND);
      ctx.scale(scale, scale);
      drawDecor(ctx, id, 0, 0, 0);
    } else {
      drawFence(ctx, W, 64, 2);
      ctx.translate(0, -20);
      drawLights(ctx, W, 0);
    }
  }, [key]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.art}
      width={W * 2}
      height={H * 2}
      aria-hidden="true"
    />
  );
};

export default Art;
