import { useEffect, useRef } from 'react';
import styles from './Melkekrigen.module.css';
import { runScene, startScene } from './scene';
import { FEET, SCENE_H, SCENE_W, drawWonder } from './wonderArt';
import type { WonderLook } from './wonderArt';

const WonderScene = (look: WonderLook) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lookRef = useRef(look);
  lookRef.current = look;

  useEffect(() => {
    const canvas = canvasRef.current!;
    return runScene(canvas, () => {
      const { ctx, w, h } = startScene(canvas, SCENE_W, SCENE_H);
      ctx.fillStyle = '#bcd6ec';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#eaf0f6';
      ctx.fillRect(0, FEET - 14, w, h);
      drawWonder(ctx, lookRef.current, performance.now() / 1000);
    });
  }, []);

  return <canvas ref={canvasRef} className={styles.colossus} aria-hidden />;
};

export default WonderScene;
