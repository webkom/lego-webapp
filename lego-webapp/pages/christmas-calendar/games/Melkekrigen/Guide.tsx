import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import styles from './Melkekrigen.module.css';
import {
  barnSprite,
  drawBuilding,
  drawFence,
  drawTanks,
  wonderSprite,
} from './buildings';
import { cowSprite, pailSprite } from './render';
import { COWS, COW_IDS } from './rules';
import { bucket, drawFir, say, runScene, startScene } from './scene';
import type { Cow } from './rules';

const H = 100;
const GROUND = 84;

type Draw = (ctx: CanvasRenderingContext2D, w: number, now: number) => void;

const drawCow = (
  ctx: CanvasRenderingContext2D,
  cow: Cow,
  x: number,
  hop: number,
  size = 22,
) => {
  ctx.fillStyle = 'rgba(60, 85, 115, 0.2)';
  ctx.fillRect(x - size / 2 + 2, GROUND + 3, size - 4, 2);
  ctx.drawImage(
    cowSprite(cow),
    x - size / 2,
    GROUND + 4 - size - hop,
    size,
    size,
  );
};

const hopAt = (now: number, height = 4) => Math.abs(Math.sin(now * 8)) * height;

const PAGES: { title: string; text: string; draw: Draw }[] = [
  {
    title: 'Fjøset lager melk',
    text: 'Melken kommer av seg selv, også når du er borte. Når melketanken er full, stopper det.',
    draw: (ctx, w, now) => {
      drawBuilding(ctx, barnSprite(0, 4), w / 2 - 26, GROUND, 2);
      drawTanks(ctx, w / 2 + 14, GROUND - 4, 4, (now % 5) / 4.5, now);
      drawCow(ctx, 'raider', w / 2 + 58, 0);
    },
  },
  {
    title: 'Bruk melken',
    text: 'Oppgrader bygninger og tren kuer. Speideren spionerer, løperen er rask, angriperen er sterk i angrep og forsvareren i forsvar.',
    draw: (ctx, w, now) => {
      drawBuilding(
        ctx,
        barnSprite(0, 1 + (Math.floor(now / 1.2) % 10)),
        w / 2 - 68,
        GROUND,
        2,
      );
      COW_IDS.forEach((cow, i) => {
        const x = w / 2 - 22 + i * 35;
        drawCow(ctx, cow, x, Math.floor(now) % 4 === i ? hopAt(now) : 0);
        ctx.font = '600 6px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#25313d';
        ctx.fillText(COWS[cow].name, x, GROUND + 13);
      });
    },
  },
  {
    title: 'Stjel fra andre spillere',
    text: 'Trykk på en gård på kartet og send kuer. Melken er din først når kuene er hjemme igjen.',
    draw: (ctx, w, now) => {
      const from = w / 2 - 66;
      const to = w / 2 + 66;
      drawBuilding(ctx, barnSprite(0, 4), from, GROUND, 1.6);
      drawBuilding(ctx, barnSprite(1, 4), to, GROUND, 1.6);
      const t = (now % 5) / 5;
      const back = t > 0.5;
      const part = back ? 2 - t * 2 : t * 2;
      [0, 1].forEach((i) => {
        const x = from + 14 + (to - from - 28) * part + (i - 0.5) * 20;
        const hop = hopAt(now + i);
        drawCow(ctx, 'raider', x, hop);
        if (back) bucket(ctx, x - 3, GROUND - 21 - hop);
      });
    },
  },
  {
    title: 'Forsvar gården',
    text: 'Når en spiller angriper, får du et varsel og minst halvannet minutt til å trene kuer. 100 melk er alltid trygt.',
    draw: (ctx, w, now) => {
      const t = now % 4;
      const x = Math.max(w / 2 + 34, w - 14 - t * 40);
      drawBuilding(ctx, barnSprite(0, 4), w / 2 - 62, GROUND, 1.6);
      drawCow(ctx, 'guard', w / 2 - 14, t > 2 ? hopAt(now) : 0, 28);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w / 2 + 16, H);
      ctx.clip();
      drawFence(ctx, w, GROUND + 9, 4);
      ctx.restore();
      drawCow(ctx, 'raider', x, hopAt(now));
      if (t > 2) say(ctx, 'MØØ!', w / 2 - 20, GROUND - 42);
    },
  },
  {
    title: 'Ta Gullspannet',
    text: 'Gården som har Gullspannet, lager dobbelt så mye melk, men gjerdet hjelper ikke. Vinn over gården for å ta det. Alle kan se på kartet hvem som har det.',
    draw: (ctx, w, now) => {
      const x = w / 2 + 36;
      const glow = 38 + Math.sin(now * 3) * 3;
      drawBuilding(ctx, barnSprite(1, 8), x, GROUND, 1.6);
      const light = ctx.createRadialGradient(x, 66, 4, x, 66, glow);
      light.addColorStop(0, 'rgba(255, 205, 40, 0.8)');
      light.addColorStop(1, 'rgba(255, 205, 40, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(x - glow, 66 - glow, glow * 2, glow * 2);
      ctx.drawImage(pailSprite(), x - 12, GROUND - 22, 24, 26);
      [0, 1, 2].forEach((i) =>
        drawCow(
          ctx,
          i ? 'raider' : 'strong',
          w / 2 - 30 - i * 22,
          hopAt(now + i),
        ),
      );
    },
  },
  {
    title: 'Underverket er kommet',
    text: 'Bygg alene eller i en allianse på opptil 7. Du kan bygge fra 25. desember kl. 10:00. Lever melk for å bygge nivåene, og forsvar gården, for angrep kan rive det ned igjen. Først til nivå 15 vinner, men du kan fortsette å spille hvis du vil.',
    draw: (ctx, w, now) => {
      const level = Math.min(15, Math.floor((now % 10) * 2));
      ctx.drawImage(wonderSprite(level), w / 2 - 36, 3, 72, 95);
      drawCow(ctx, 'guard', w / 2 - 62, 0, 26);
      drawCow(ctx, 'raider', w / 2 + 52, hopAt(now));
      drawCow(ctx, 'strong', w / 2 + 78, hopAt(now + 1));
    },
  },
];

type GuideProps = {
  onDone: () => void;
  /** Start on the last page, which is the new one */
  showNew: boolean;
  onSeen: () => void;
};

const Guide = ({ onDone, showNew, onSeen }: GuideProps) => {
  const [page, setPage] = useState(showNew ? PAGES.length - 1 : 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { title, text, draw } = PAGES[page];
  const last = page === PAGES.length - 1;
  const seenRef = useRef(onSeen);
  seenRef.current = onSeen;

  useEffect(() => {
    if (last) seenRef.current();
  }, [last]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const paint = (now: number) => {
      const { ctx, w, h } = startScene(canvas, 200, H);
      ctx.fillStyle = '#bcd6ec';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(0, h - H);
      ctx.fillStyle = '#eef4fa';
      ctx.fillRect(0, 62, w, H);
      for (let x = 10, i = 0; x < w; x += 31, i++) {
        drawFir(ctx, x, 64, 16 + ((i * 7) % 11));
      }
      draw(ctx, w, now);
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paint(3.2);
      return;
    }
    const start = performance.now() / 1000;
    return runScene(canvas, (_, now) => paint(now - start));
  }, [draw]);

  return (
    <div className={styles.guide}>
      <canvas
        ref={canvasRef}
        className={styles.guideScene}
        aria-hidden="true"
      />
      <div className={styles.guideText} aria-live="polite">
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
      <div className={styles.guideNav}>
        <Button disabled={!page} onPress={() => setPage(page - 1)}>
          Tilbake
        </Button>
        <span className={styles.note}>
          {page + 1} av {PAGES.length}
        </span>
        <Button dark onPress={() => (last ? onDone() : setPage(page + 1))}>
          {last ? 'Ferdig' : 'Neste'}
        </Button>
      </div>
    </div>
  );
};

export default Guide;
