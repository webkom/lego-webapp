import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef } from 'react';
import { clamp, distance } from '../engine/math';
import styles from './Melkekrigen.module.css';
import { FIGHT_AT, drawSwing, drawWonderBattle, strike, timesOf } from './army';
import { barnSprite, drawBuilding, drawFence, drawTanks } from './buildings';
import { number } from './format';
import { cowSprite, leaderScale, leaderSprite } from './render';
import { COW_IDS, LEADERS, herdSize } from './rules';
import { bucket, drawFir, say, runScene, startScene } from './scene';
import { play } from './sound';
import type { BattleCamera } from './army';
import type { Outfit } from './render';
import type { Cow, Herd, Leader } from './rules';
import type { Sound } from './sound';
import type { LiveBattle, World } from './world';
import type { Vec } from '../engine/math';

const H = 130;
const GROUND = 104;
const MAX_COWS = 7;
const INTRO = 2.2;
/** Battles by Melkeunderverket are seen from further away */
const WONDER_VIEW = { w: 330, h: 300 };
const MAX_ZOOM = 7;
/** Where the armies meet */
const THE_CLASH = { x: 0.5, y: 1 };

type Fighter = { cow: Outfit | Leader; falls: boolean };

const isLeader = (cow: Outfit | Leader): cow is Leader => cow in LEADERS;

/** A small group that looks like the herd, with the ones that fall last */
const lineUp = (herd: Herd, lost: Herd) => {
  const total = herdSize(herd);
  const scale = Math.min(1, MAX_COWS / Math.max(1, total));
  const cows: Cow[] = COW_IDS.flatMap((cow) =>
    Array.from({ length: Math.ceil(herd[cow] * scale) }, () => cow),
  );
  const fallen = Math.round(
    (cows.length * herdSize(lost)) / Math.max(1, total),
  );
  return cows.map((cow, i) => ({ cow, falls: i >= cows.length - fallen }));
};

const drawBattle = (
  ctx: CanvasRenderingContext2D,
  w: number,
  battle: LiveBattle,
  t: number,
) => {
  const { loot, leave } = timesOf(battle);
  const attackers: Fighter[] = lineUp(battle.attackers, battle.lost);
  const defenders = lineUp(battle.defenders, battle.killed);
  const front = w * 0.5;

  ctx.fillStyle = '#bcd6ec';
  ctx.fillRect(0, 0, w, H);
  ctx.fillStyle = '#eef4fa';
  ctx.fillRect(0, 66, w, H);
  for (let x = 8, i = 0; x < w; x += 27, i++) {
    drawFir(ctx, x, 68, 16 + ((i * 7) % 13));
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(w * 0.58, 0, w, H);
  ctx.clip();
  drawFence(ctx, w, 80, battle.fence);
  ctx.restore();
  drawBuilding(
    ctx,
    barnSprite(battle.color, battle.barn),
    w - 38,
    GROUND - 8,
    2,
  );
  const emptied = battle.won ? clamp((t - loot) / 2, 0, 1) * 0.6 : 0;
  drawTanks(ctx, w - 94, GROUND - 12, 1, 0.8 - emptied, t);

  const fighting = t > FIGHT_AT && t < loot;
  const drawOne = (
    cow: Outfit | Leader,
    x: number,
    lane: number,
    hop: number,
    fall: number,
    side: number,
  ) => {
    const hits = fighting && !fall && strike(t, (lane * 0.37) % 1);
    const size = isLeader(cow)
      ? 40 * leaderScale(cow)
      : ['guard', 'strong', 'warrior'].includes(cow)
        ? 28
        : 21;
    const y = GROUND + (lane % 3) * 8;
    ctx.save();
    ctx.globalAlpha = 1 - clamp(fall - 1, 0, 1);
    const flies = clamp(fall / 0.6, 0, 1);
    x += hits ? hits.reach * 14 * side : -side * flies * 24;
    hop += Math.sin(flies * Math.PI) * 26;
    ctx.fillStyle = 'rgba(60, 85, 115, 0.2)';
    ctx.fillRect(x - size / 2 + 2, y, size - 4, 2);
    ctx.translate(x, y - size / 2 - hop);
    ctx.rotate(
      hits ? side * hits.lean : -side * flies * (Math.PI / 2 + Math.PI * 2),
    );
    ctx.drawImage(
      isLeader(cow) ? leaderSprite(cow) : cowSprite(cow),
      -size / 2,
      -size / 2,
      size,
      size,
    );
    if (hits) drawSwing(ctx, 0, 0, size, side, hits.swing);
    ctx.restore();
    return y - size - hop;
  };

  const fallTime = (i: number) => Math.max(0, t - FIGHT_AT - 1 - i * 0.2);

  const guards: Fighter[] = battle.abakua
    ? [...defenders, { cow: 'abakua', falls: false }]
    : defenders;
  guards.forEach(({ cow, falls }, i) => {
    const come = clamp((t - 0.6) / (FIGHT_AT - 0.6), 0, 1);
    const beaten = battle.won && t > loot;
    const x = w - 50 + (front + 16 + i * 9 - (w - 50)) * come;
    const flee = beaten && !falls ? (t - loot) * 26 : 0;
    const hop = flee ? Math.abs(Math.sin(t * 9 + i)) * 5 : 0;
    drawOne(cow, x + flee, i, hop, falls ? fallTime(i) : 0, -1);
  });

  attackers.forEach(({ cow, falls }, i) => {
    const start = -20 - i * 12;
    const spot = front - 14 - i * 9;
    const tank = w - 104 - (i % 4) * 9;
    let x = start + (spot - start) * clamp(t / FIGHT_AT, 0, 1);
    if (battle.won && !falls && t > loot) {
      x += (tank - spot) * clamp((t - loot) / 1.1, 0, 1);
    }
    const carries = battle.loot > 0 && t > loot + 1.5 && cow !== 'speider';
    if (battle.won && t > leave) x -= (t - leave) * w * 0.42;
    if (!battle.won && !falls && t > loot) x -= (t - loot) * w * 0.3;
    const hop = fighting ? 0 : Math.abs(Math.sin(t * 9 + i * 1.7)) * 5;
    const top = drawOne(
      cow,
      x,
      i,
      falls && fallTime(i) ? 0 : hop,
      falls ? fallTime(i) : 0,
      1,
    );
    if (battle.won && !falls && carries) bucket(ctx, x - 3, top - 5);
  });

  if (fighting) {
    for (let i = 0; i < 16; i++) {
      const age = (t * 1.5 + i / 16) % 1;
      const angle = i * 2.4;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 - age * 0.8})`;
      const size = 5 + age * 9;
      ctx.fillRect(
        front + Math.cos(angle) * age * 34 - size / 2,
        GROUND - 6 + Math.sin(angle) * age * 16 - size / 2,
        size,
        size,
      );
    }
    if (Math.floor(t * 3) % 2) say(ctx, 'MØØ!', front - 34, GROUND - 48);
    else say(ctx, 'BONK!', front + 12, GROUND - 42);
  }
  if (battle.won && battle.loot > 0 && t > loot + 0.8 && t < leave) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i++) {
      const age = (t * 1.7 + i / 12) % 1;
      const side = ((i * 7) % 11) - 5;
      ctx.fillRect(
        w - 86 + side * age * 5,
        GROUND - 26 - Math.sin(age * Math.PI) * 22,
        2,
        3,
      );
    }
  }
};

const resultText = ({
  mine,
  won,
  loot,
  pail,
  leader,
  wonder,
  ally,
}: LiveBattle) => {
  const broke = won && wonder && wonder.level > 0 && !wonder.to;
  const hurt = won && wonder && wonder.level > 0;
  if (leader) {
    return won
      ? `${LEADERS[leader]} ${broke ? 'rev ned et nivå' : 'skadet underverket'}!`
      : `Dere stoppet ${LEADERS[leader]}!`;
  }
  if (broke) return mine ? 'Du rev ned et nivå!' : 'Underverket mistet et nivå';
  if (pail) return mine ? 'Du tok Gullspannet!' : 'De tok Gullspannet!';
  if (wonder && !mine && !won) return 'Dere stoppet angrepet!';
  if (hurt) {
    const milk = loot ? ` og stjal ${number(loot)} melk` : '';
    return `${mine ? 'Du' : 'De'} skadet underverket${milk}!`;
  }
  if (mine) {
    if (!won) return 'Du tapte';
    return loot
      ? `Du stjal ${number(loot)} melk!`
      : 'Du vant, men fant ingen melk';
  }
  if (!won) return 'Du stoppet angrepet!';
  if (ally) return `De stjal ${number(loot)} melk`;
  return loot
    ? `Du tapte ${number(loot)} melk`
    : 'Du tapte, men mistet ingen melk';
};

const armiesText = ({ attackers, defenders, leader, known }: LiveBattle) => {
  const came = herdSize(attackers);
  const met = number(herdSize(defenders));
  if (!known) return 'Ingen kom hjem og kunne si hvor mange som forsvarte';
  return `${number(came)} ${leader ? 'krigere' : came === 1 ? 'ku' : 'kuer'} angrep, ${met} forsvarte`;
};

/** `at` is the point on the screen that stays in place, from 0 to 1 */
const zoomBy = (
  camera: { current: BattleCamera },
  factor: number,
  at: Vec = { x: 0.5, y: 0.5 },
) => {
  const { zoom, x, y } = camera.current;
  const next = clamp(zoom * factor, 1, MAX_ZOOM);
  const edge = 0.5 / next;
  const keep = (middle: number, spot: number) =>
    clamp(middle + (spot - 0.5) * (1 / zoom - 1 / next), edge, 1 - edge);
  camera.current = { zoom: next, x: keep(x, at.x), y: keep(y, at.y) };
};

const BattleScene = ({
  world,
  battle,
  onClose,
}: {
  world: World;
  battle: LiveBattle;
  onClose: () => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const battleRef = useRef(battle);
  battleRef.current = battle;
  const cameraRef = useRef<BattleCamera>({ zoom: 1, x: 0.5, y: 0.5 });
  const pointers = useRef(new Map<number, Vec>());

  const zoomIn = () => {
    zoomBy(
      cameraRef,
      1.7,
      cameraRef.current.zoom === 1 ? THE_CLASH : undefined,
    );
  };
  const pan = (dx: number, dy: number) => {
    const { zoom, x, y } = cameraRef.current;
    cameraRef.current = { zoom, x: x - dx / zoom, y: y - dy / zoom };
    zoomBy(cameraRef, 1);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const box = event.currentTarget.getBoundingClientRect();
    const spread = () => {
      const [a, b] = [...pointers.current.values()];
      return b ? distance(a, b) : 0;
    };
    const before = spread();
    const now = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, now);
    const after = spread();
    const count = pointers.current.size;
    pan(
      (now.x - last.x) / box.width / count,
      (now.y - last.y) / box.height / count,
    );
    if (!before || !after) return;
    const [a, b] = [...pointers.current.values()];
    zoomBy(cameraRef, after / before, {
      x: ((a.x + b.x) / 2 - box.left) / box.width,
      y: ((a.y + b.y) / 2 - box.top) / box.height,
    });
  };
  const letGo = (event: React.PointerEvent<HTMLCanvasElement>) =>
    pointers.current.delete(event.pointerId);
  const times = timesOf(battle);
  const resultAt = battle.wonder && battle.won ? times.collapse : times.loot;
  const done = (world.now - battle.at) / 1000 > INTRO + resultAt;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const shown = { ...cameraRef.current };
    return runScene(canvas, (dt) => {
      const view = battleRef.current.wonder ? WONDER_VIEW : { w: 230, h: H };
      const { ctx, w, h } = startScene(canvas, view.w, view.h);
      const time = (world.now - battleRef.current.at) / 1000 - INTRO;
      if (battleRef.current.wonder) {
        const { zoom, x, y } = cameraRef.current;
        const part = Math.min(1, dt * 14);
        shown.zoom += (zoom - shown.zoom) * part;
        const edge = 0.5 / shown.zoom;
        shown.x = clamp(shown.x + (x - shown.x) * part, edge, 1 - edge);
        shown.y = clamp(shown.y + (y - shown.y) * part, edge, 1 - edge);
        drawWonderBattle(ctx, w, h, battleRef.current, time, shown);
        return;
      }
      ctx.fillStyle = '#bcd6ec';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(0, h - H);
      drawBattle(ctx, w, battleRef.current, Math.max(0, time));
    });
  }, [world]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const onWheel = (event: WheelEvent) => {
      if (!battleRef.current.wonder) return;
      event.preventDefault();
      const box = canvas.getBoundingClientRect();
      zoomBy(cameraRef, event.deltaY > 0 ? 1 / 1.15 : 1.15, {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
      });
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const { at, mine, won, pail, wonder } = battleRef.current;
    const { loot } = timesOf(battleRef.current);
    const blows = Math.floor((loot - FIGHT_AT) / 0.4);
    const left = (seconds: number) => at + (INTRO + seconds) * 1000 - world.now;
    const later = (seconds: number, sound: Sound) =>
      left(seconds) >= 0
        ? [window.setTimeout(() => play(sound), left(seconds))]
        : [];
    const timers = [
      ...later(0, 'send'),
      ...Array.from({ length: blows }, (_, i) => i).flatMap((i) =>
        later(FIGHT_AT + i * 0.4 + (i % 3) * 0.05, 'hit'),
      ),
      ...(wonder && won ? [0.5, 0.8, 1.1, 1.4, 1.6] : []).flatMap((s) =>
        later(loot + s, 'hit'),
      ),
      ...later(loot, mine !== won ? 'lose' : pail ? 'pail' : 'win'),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [world]);

  return (
    <div className={styles.battle}>
      <canvas
        ref={canvasRef}
        className={`${styles.battleScene} ${battle.wonder ? styles.battleMap : ''}`}
        aria-hidden="true"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          });
        }}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      />
      <strong
        className={`${styles.battleTitle} ${battle.wonder ? styles.wonderTitle : ''}`}
        aria-live="polite"
      >
        <span key={String(done)}>
          {done ? resultText(battle) : battle.title}
          {done && <small>{armiesText(battle)}</small>}
        </span>
      </strong>
      <div className={styles.battleClose}>
        {battle.wonder && (
          <>
            <Button
              className={styles.square}
              aria-label="Zoom inn"
              onPress={zoomIn}
            >
              +
            </Button>
            <Button
              className={styles.square}
              aria-label="Zoom ut"
              onPress={() => zoomBy(cameraRef, 1 / 1.7)}
            >
              -
            </Button>
          </>
        )}
        <Button size="small" onPress={onClose}>
          Lukk
        </Button>
      </div>
    </div>
  );
};

export default BattleScene;
