import { useEffect, useRef } from 'react';
import { clamp, distance, mulberry, nearest, pick, rand } from '../engine/math';
import { drawBar } from '../engine/scenery';
import styles from './Melkekrigen.module.css';
import {
  barnSprite,
  drawBuilding,
  drawDecor,
  drawFence,
  drawLights,
  drawTanks,
  tanksWidth,
  stallSprite,
  tierOf,
} from './buildings';
import { cowLine } from './cowTalk';
import { duration } from './format';
import { cowSprite, pailSprite } from './render';
import {
  BUILDING_IDS,
  COW_IDS,
  DECOR,
  DECOR_SPOTS,
  MAX_LEVEL,
  income,
  queueEnd,
  stallCount,
  stallLevel,
  tankRoom,
} from './rules';
import {
  DETAIL,
  drawFir,
  say,
  runScene,
  startScene,
  createLayer,
} from './scene';
import { moo } from './sound';
import { landAt, tonesOf } from './terrain';
import { FEET, SCENE_W, drawWonder, lookOf } from './wonderArt';
import type { Building, Cow, Farm } from './rules';
import type { World } from './world';

const H = 200;
const MIN_W = 215;
const YARD_TOP = 104;
/** A farm with a wonder is seen from further away */
const WONDER_ZOOM = 1.5;
const WONDER_TOP = YARD_TOP + 2;
const WONDER_END = WONDER_TOP + FEET;
const MAX_PER_KIND = 10;
const DECOR_TOP = YARD_TOP + 34;
const POP_SECONDS = 2;
const SECONDS_PER_MOO = 18;

const random = mulberry(9);
const FIRS = Array.from({ length: 22 }, () => ({
  x: random(),
  y: 62 + random() * 14,
  size: 16 + Math.floor(random() * 14),
})).sort((a, b) => a.y - b.y);
const TRACKS = Array.from({ length: 60 }, () => ({
  x: random(),
  y: random(),
}));

const STARS = Array.from({ length: 40 }, () => ({
  x: random(),
  y: random() * 42,
}));
const FLAKES = Array.from({ length: 45 }, () => ({
  x: random(),
  y: random(),
  speed: 9 + random() * 10,
}));

const HILL_TOP = 30;
const FENCE_ROOM = 36;
const DECOR_W = 54;
const DECOR_H = 56;
const DECOR_GROUND = 54;
const DECOR_FPS = 10;
/** Snowman, hay, wood, churns, sign, sledge and statue */
const STILL = [0, 4, 7, 9, 11, 12, 17];
const decorLayers = DECOR_SPOTS.map(
  () => null as ReturnType<typeof createLayer> | null,
);

const drawDecorFast = (
  ctx: CanvasRenderingContext2D,
  id: number,
  x: number,
  bottom: number,
  now: number,
) => {
  const layer = (decorLayers[id] ??= createLayer(DECOR_W, DECOR_H));
  const beat = STILL.includes(id) ? 0 : Math.floor(now * DECOR_FPS);
  const art = layer(String(beat), (to) =>
    drawDecor(to, id, DECOR_W / 2, DECOR_GROUND, beat / DECOR_FPS),
  );
  ctx.drawImage(art, x - DECOR_W / 2, bottom - DECOR_GROUND, DECOR_W, DECOR_H);
};

type Walker = {
  cow: Cow;
  x: number;
  y: number;
  toX: number;
  toY: number;
  wait: number;
  mooUntil: number;
  line: { text: string; color: string };
};

type Pop = { text: string; on: Building; at: number };

const cowSize = (cow: Cow) =>
  cow === 'guard' || cow === 'strong' ? 26 : cow === 'raider' ? 20 : 17;

const speak = (cow: Walker, volume?: number) => {
  moo(cowSize(cow.cow), volume);
  cow.line = cowLine();
  cow.mooUntil = performance.now() / 1000 + 1.2 + cow.line.text.length * 0.05;
};

const inTraining = (farm: Farm) =>
  farm.queue.reduce((sum, batch) => sum + batch.n, 0);

const label = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size = 7,
) => {
  ctx.font = `600 ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#25313d';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
};

type Props = {
  world: World;
  farm: Farm;
  /** Someone else's farm, where the levels are secret */
  visiting?: boolean;
  /** The decoration that is being moved */
  placing: number | null;
  onPlace: (x: number, y: number) => void;
  onOpen: (section: 'buildings' | 'cows' | 'decor') => void;
};

const FarmScene = ({
  world,
  farm,
  visiting = false,
  placing,
  onPlace,
  onOpen,
}: Props) => {
  const worldRef = useRef(world);
  worldRef.current = world;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const farmRef = useRef(farm);
  farmRef.current = farm;
  const placingRef = useRef(placing);
  placingRef.current = placing;
  const herdRef = useRef<Walker[]>([]);
  const sizeRef = useRef({ w: MIN_W, h: H });

  useEffect(() => {
    if (placing !== null || visiting) {
      canvasRef.current?.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      });
    }
  }, [placing, visiting]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const [ground] = tonesOf(landAt(farmRef.current));
    const wonderHere = () => worldRef.current.wonderAt(farmRef.current.id);
    const spotIn = (w: number, h: number) => {
      const x = rand(12, w - 12);
      const below = wonderHere() && Math.abs(x - w / 2) < SCENE_W / 2 + 10;
      return { x, y: rand(below ? WONDER_END + 24 : YARD_TOP + 30, h - 34) };
    };

    let before = farmRef.current;
    let settled = false;
    let pops: Pop[] = [];

    const notice = (f: Farm, now: number) => {
      BUILDING_IDS.forEach((on) => {
        if (f[on] <= before[on]) return;
        const level = on === 'barn' ? stallLevel(f.barn) : f[on];
        pops.push({ text: `Nivå ${level}`, on, at: now });
      });
      const made = (income(f) * (f.at - before.at)) / 60_000;
      const gain = Math.round(f.milk - before.milk - made);
      if (gain >= 5) {
        pops.push({
          text: `+${gain.toLocaleString('nb-NO')} melk`,
          on: 'tank',
          at: now,
        });
      }
      pops = pops.filter((pop) => now - pop.at < POP_SECONDS);
    };

    const syncHerd = (w: number, h: number) => {
      const trained = inTraining(farmRef.current) < inTraining(before);
      COW_IDS.forEach((cow) => {
        const wanted = Math.min(MAX_PER_KIND, farmRef.current.cows[cow]);
        const have = herdRef.current.filter((c) => c.cow === cow);
        have.slice(wanted).forEach((extra) => {
          herdRef.current = herdRef.current.filter((c) => c !== extra);
        });
        for (let i = have.length; i < wanted; i++) {
          const to = spotIn(w, h);
          const from = !settled
            ? to
            : trained
              ? { x: w * 0.78, y: YARD_TOP + 8 }
              : { x: -14, y: to.y };
          herdRef.current.push({
            cow,
            ...from,
            toX: to.x,
            toY: to.y,
            wait: rand(0, 4),
            mooUntil: 0,
            line: { text: '', color: '' },
          });
        }
      });
      settled = true;
    };

    let layers = {
      w: 0,
      h: 0,
      back: createLayer(1, 1),
      front: createLayer(1, 1),
    };

    return runScene(canvas, (dt, now) => {
      const wonder = wonderHere();
      const zoom = wonder ? WONDER_ZOOM : 1;
      const { ctx, w, h } = startScene(canvas, MIN_W * zoom, H * zoom);
      if (layers.w !== w || layers.h !== h) {
        layers = { w, h, back: createLayer(w, h), front: createLayer(w, h) };
      }
      const f = farmRef.current;
      sizeRef.current = { w, h };
      if (!visiting) notice(f, now);
      syncHerd(w, h);
      before = f;

      const hour = new Date().getHours();
      const night = hour < 8 || hour >= 16;
      ctx.fillStyle = night ? '#2b2f5e' : '#bcd6ec';
      ctx.fillRect(0, 0, w, 72);
      if (night) {
        for (let x = 0; x < w; x += 3) {
          const y = 16 + Math.sin(x / 30 + now * 0.3) * 7;
          const tall = 14 + Math.sin(x / 11 + now * 0.7) * 5;
          ctx.fillStyle = 'rgba(94, 224, 160, 0.22)';
          ctx.fillRect(x, y, 3, tall);
          ctx.fillStyle = 'rgba(94, 224, 160, 0.3)';
          ctx.fillRect(x, y + tall * 0.6, 3, tall * 0.4);
        }
        STARS.forEach((star, i) => {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + Math.sin(now * 2 + i) * 0.4})`;
          ctx.fillRect(Math.floor(star.x * w), Math.floor(star.y), 1, 1);
        });
      }
      ctx.fillStyle = night ? '#fdf3c8' : '#ffe27a';
      ctx.beginPath();
      ctx.arc(w * 0.5, 18, 8, 0, Math.PI * 2);
      ctx.fill();
      const dairyX = Math.round(Math.max(38, w * 0.2));
      const barnX = Math.round(w * 0.78);
      const stalls = stallCount(f.barn);
      const stall = stallLevel(f.barn);
      const look = [night, f.color, f.dairy, f.barn, f.tank, f.fence].join();
      const back = layers.back(look, (ctx) => {
        ctx.fillStyle = night ? '#6f7fae' : '#d6e6f3';
        for (let x = 0; x < w; x += 2) {
          const y = Math.round(
            44 + Math.sin(x / 38) * 8 + Math.sin(x / 13) * 2,
          );
          ctx.fillRect(x, y, 2, 40);
        }
        FIRS.forEach((t) => drawFir(ctx, Math.floor(t.x * w), t.y, t.size));
        ctx.fillStyle = ground;
        ctx.fillRect(0, 72, w, h);
        ctx.fillStyle = 'rgba(60, 85, 115, 0.14)';
        TRACKS.forEach((d) =>
          ctx.fillRect(
            Math.floor(d.x * w),
            YARD_TOP + d.y * (h - YARD_TOP),
            5,
            1,
          ),
        );

        drawFence(ctx, w, 84, f.fence);

        drawBuilding(ctx, barnSprite(f.color, f.dairy), dairyX, YARD_TOP, 2);
        [-28, 20].slice(0, stalls - 1).forEach((dx) => {
          const done = stallSprite(MAX_LEVEL);
          drawBuilding(ctx, done, barnX + dx, YARD_TOP - 8, 1.5);
        });
        drawBuilding(ctx, stallSprite(stall), barnX, YARD_TOP, 2);
        if (night) {
          ctx.fillStyle = 'rgba(38, 40, 105, 0.2)';
          ctx.fillRect(0, 62, w, h);
        }
      });
      const strip = (image: HTMLCanvasElement, top: number, tall: number) =>
        ctx.drawImage(
          image,
          0,
          top * DETAIL,
          w * DETAIL,
          tall * DETAIL,
          0,
          top,
          w,
          tall,
        );
      strip(back, HILL_TOP, h - HILL_TOP);
      const smoke = (now * 0.5) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.8 - smoke * 0.8})`;
      const pipes = [[], [14], [-22, -10], [-22, -10]][
        Math.min(3, tierOf(stall))
      ];
      const pipeTop = YARD_TOP - [0, 50, 58, 66][Math.min(3, tierOf(stall))];
      pipes.forEach((x) =>
        ctx.fillRect(
          barnX + x + smoke * 5,
          pipeTop - 4 - smoke * 14,
          4 + smoke * 3,
          4 + smoke * 3,
        ),
      );
      const tankX = dairyX + 36;
      const tankMid = tankX + tanksWidth(f.tank) / 2;
      if (!visiting) {
        drawTanks(ctx, tankX, YARD_TOP - 4, f.tank, f.milk / tankRoom(f), now);
      }
      const [batch] = f.queue;
      if (batch) {
        const part = clamp(
          (worldRef.current.now - batch.from) / batch.each,
          0,
          1,
        );
        drawBar(ctx, barnX, YARD_TOP - 74, 40, part, '#3f9b52');
        const { now: time } = worldRef.current;
        label(ctx, duration(queueEnd(f, time) - time), barnX, YARD_TOP - 78);
      }

      herdRef.current.forEach((c) => {
        const left = Math.hypot(c.toX - c.x, c.toY - c.y);
        if (left > 1) {
          const step = Math.min(
            left,
            dt * (c.cow === 'guard' || c.cow === 'strong' ? 7 : 13),
          );
          c.x += ((c.toX - c.x) / left) * step;
          c.y += ((c.toY - c.y) / left) * step;
          return;
        }
        c.wait -= dt;
        if (c.wait > 0) return;
        const next = spotIn(w, h);
        c.toX = clamp(next.x, c.x - 70, c.x + 70);
        c.toY = next.y;
        c.wait = rand(1, 6);
      });
      if (herdRef.current.length && Math.random() < dt / SECONDS_PER_MOO) {
        speak(pick(herdRef.current), 0.07);
      }
      const drawCow = (c: Walker) => {
        const size = cowSize(c.cow);
        const walking = Math.hypot(c.toX - c.x, c.toY - c.y) > 1;
        const moo = c.mooUntil > now;
        const hop = moo
          ? Math.abs(Math.sin(now * 10)) * 7
          : walking
            ? Math.abs(Math.sin(now * 8 + c.wait)) * 2
            : 0;
        ctx.fillStyle = 'rgba(60, 85, 115, 0.2)';
        ctx.fillRect(c.x - size / 2 + 2, c.y - 1, size - 4, 2);
        ctx.drawImage(
          cowSprite(c.cow),
          c.x - size / 2,
          c.y - size - hop,
          size,
          size,
        );
      };
      const spotY = (y: number) => DECOR_TOP + ((h - 24 - DECOR_TOP) * y) / 100;
      const items = f.decor
        .filter((id) => id < DECOR_SPOTS.length)
        .map((id) => {
          const x = Math.round((f.spots[id].x / 100) * w);
          const y = Math.round(spotY(f.spots[id].y));
          return { y, draw: () => drawDecorFast(ctx, id, x, y, now) };
        });
      if (f.pail) {
        const x = Math.round(wonder ? w / 2 + SCENE_W / 2 + 18 : w * 0.6);
        const y = wonder ? WONDER_END : YARD_TOP + 46;
        items.push({
          y,
          draw: () => {
            const light = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 34);
            light.addColorStop(0, 'rgba(255, 205, 40, 0.7)');
            light.addColorStop(1, 'rgba(255, 205, 40, 0)');
            ctx.fillStyle = light;
            ctx.fillRect(x - 34, y - 48, 68, 68);
            ctx.drawImage(pailSprite(), x - 12, y - 26, 24, 26);
            const shine = (now * 14) % 46;
            ctx.fillStyle = '#ffffff';
            if (shine < 18) ctx.fillRect(x - 9 + shine, y - 11, 2, 2);
          },
        });
      }
      if (wonder) {
        items.push({
          y: WONDER_END,
          draw: () => {
            ctx.save();
            ctx.translate(Math.round((w - SCENE_W) / 2), WONDER_TOP);
            drawWonder(ctx, lookOf(wonder, worldRef.current.now), now);
            ctx.restore();
          },
        });
      }
      [
        ...items,
        ...herdRef.current.map((c) => ({ y: c.y, draw: () => drawCow(c) })),
      ]
        .sort((a, b) => a.y - b.y)
        .forEach((thing) => thing.draw());

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      FLAKES.forEach((flake) => {
        const x = flake.x * w + Math.sin(now + flake.y * 9) * 5;
        ctx.fillRect(x, (flake.y * h + now * flake.speed) % h, 1.5, 1.5);
      });

      const front = layers.front(look, (ctx) => {
        label(ctx, `Fjøs (${f.dairy})`, dairyX, YARD_TOP + 11);
        if (!visiting) {
          label(ctx, `Melketank (${f.tank})`, tankMid, YARD_TOP + 11);
          label(
            ctx,
            stalls > 1 ? `${stalls} staller (${stall})` : `Stall (${stall})`,
            barnX,
            YARD_TOP + 11,
          );
        }
        drawFence(ctx, w, h - 3, f.fence);
        if (!visiting) label(ctx, `Gjerde (${f.fence})`, w / 2, h - 14);
      });
      strip(front, YARD_TOP, 16);
      strip(front, h - FENCE_ROOM, FENCE_ROOM);
      if (f.decor.includes(DECOR_SPOTS.length)) drawLights(ctx, w, now);
      const middle = {
        dairy: dairyX,
        tank: tankMid,
        barn: barnX,
        fence: w / 2,
      };
      pops.forEach(({ text, on, at }) => {
        const part = (now - at) / POP_SECONDS;
        const x = middle[on];
        const y = on === 'fence' ? h - 20 : YARD_TOP - 26;
        ctx.fillStyle = `rgba(255, 255, 255, ${1 - part})`;
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2;
          const out = 14 + part * 26;
          ctx.fillRect(
            x + Math.cos(angle) * out,
            y + Math.sin(angle) * out * 0.7,
            4,
            4,
          );
        }
        label(ctx, text, clamp(x, 30, w - 30), y - part * 22, 11);
      });
      const moving = placingRef.current;
      if (moving !== null) {
        label(
          ctx,
          `Trykk der du vil ha: ${DECOR[moving].name.toLowerCase()}`,
          w / 2,
          YARD_TOP + 26,
          9,
        );
      }
      herdRef.current
        .filter((c) => c.mooUntil > now)
        .forEach((c) => say(ctx, c.line.text, c.x - 6, c.y - 40, c.line.color));
    });
  }, [visiting]);

  const onClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const { w, h } = sizeRef.current;
    const x = ((event.clientX - box.left) / box.width) * w;
    const y = ((event.clientY - box.top) / box.height) * h;
    if (placing !== null) {
      const part = (y - DECOR_TOP) / (h - 24 - DECOR_TOP);
      onPlace(
        Math.round(clamp((x / w) * 100, 5, 95)),
        Math.round(clamp(part * 100, 0, 100)),
      );
      return;
    }
    const at = { x, y: y + 10 };
    const cow = nearest(herdRef.current, at);
    if (cow && distance(cow, at) < 18) {
      speak(cow);
      return;
    }
    if (y < YARD_TOP + 14) onOpen(x < w / 2 ? 'buildings' : 'cows');
    else if (y > h - 24) onOpen('buildings');
  };

  return (
    <canvas
      ref={canvasRef}
      className={styles.farmScene}
      role="img"
      aria-label={
        visiting
          ? `${farm.name} med pynt og kuer`
          : 'Gården din med fjøs, melketank, stall, gjerde og kuer'
      }
      onClick={onClick}
    />
  );
};

export default FarmScene;
