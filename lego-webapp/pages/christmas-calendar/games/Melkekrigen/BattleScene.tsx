import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef } from 'react';
import { clamp } from '../engine/math';
import styles from './Melkekrigen.module.css';
import { barnSprite, drawBuilding, drawFence, drawTanks } from './buildings';
import { number } from './format';
import { abakuaSprite, cowSprite } from './render';
import { COW_IDS, herdSize } from './rules';
import { bucket, drawFir, say, runScene, startScene } from './scene';
import { play } from './sound';
import type { Cow, Herd } from './rules';
import type { Sound } from './sound';
import type { LiveBattle, World } from './world';

const H = 130;
const GROUND = 104;
const MAX_COWS = 7;
const INTRO = 2.2;
const FIGHT_AT = 1.8;
const LOOT_AT = 4.6;
const LEAVE_AT = 6.8;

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
  const attackers = lineUp(battle.attackers, battle.lost);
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
  const emptied = battle.won ? clamp((t - LOOT_AT) / 2, 0, 1) * 0.6 : 0;
  drawTanks(ctx, w - 94, GROUND - 12, 1, 0.8 - emptied, t);

  const drawOne = (
    cow: Cow | 'abakua',
    x: number,
    lane: number,
    hop: number,
    fall: number,
  ) => {
    const size =
      cow === 'abakua' ? 40 : cow === 'guard' || cow === 'strong' ? 28 : 21;
    const y = GROUND + (lane % 3) * 8;
    ctx.save();
    ctx.globalAlpha = 1 - clamp(fall - 1, 0, 1);
    ctx.fillStyle = 'rgba(60, 85, 115, 0.2)';
    ctx.fillRect(x - size / 2 + 2, y, size - 4, 2);
    ctx.translate(x, y - size / 2 - hop);
    ctx.rotate(clamp(fall * 2, 0, 1) * (Math.PI / 2));
    ctx.drawImage(
      cow === 'abakua' ? abakuaSprite() : cowSprite(cow),
      -size / 2,
      -size / 2,
      size,
      size,
    );
    ctx.restore();
    return y - size - hop;
  };

  const fighting = t > FIGHT_AT && t < LOOT_AT;
  const fallTime = (i: number) => Math.max(0, t - FIGHT_AT - 1 - i * 0.2);

  const guards: { cow: Cow | 'abakua'; falls: boolean }[] = battle.abakua
    ? [...defenders, { cow: 'abakua', falls: false }]
    : defenders;
  guards.forEach(({ cow, falls }, i) => {
    const come = clamp((t - 0.6) / (FIGHT_AT - 0.6), 0, 1);
    const beaten = battle.won && t > LOOT_AT;
    const lunge = fighting ? Math.sin(t * 11 + i * 2) * 7 : 0;
    const x = w - 50 + (front + 16 + i * 9 - (w - 50)) * come + lunge;
    const flee = beaten && !falls ? (t - LOOT_AT) * 26 : 0;
    const hop = fighting || flee ? Math.abs(Math.sin(t * 9 + i)) * 5 : 0;
    drawOne(cow, x + flee, i, hop, falls ? fallTime(i) : 0);
  });

  attackers.forEach(({ cow, falls }, i) => {
    const start = -20 - i * 12;
    const spot = front - 14 - i * 9;
    const tank = w - 104 - (i % 4) * 9;
    let x = start + (spot - start) * clamp(t / FIGHT_AT, 0, 1);
    if (fighting) x += Math.sin(t * 12 + i) * 7;
    if (battle.won && !falls && t > LOOT_AT) {
      x += (tank - spot) * clamp((t - LOOT_AT) / 1.1, 0, 1);
    }
    const carries = battle.loot > 0 && t > LOOT_AT + 1.5 && cow !== 'speider';
    if (battle.won && t > LEAVE_AT) x -= (t - LEAVE_AT) * w * 0.42;
    const hop = Math.abs(Math.sin(t * 9 + i * 1.7)) * 5;
    const top = drawOne(
      cow,
      x,
      i,
      falls && fallTime(i) ? 0 : hop,
      falls ? fallTime(i) : 0,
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
  if (battle.won && battle.loot > 0 && t > LOOT_AT + 0.8 && t < LEAVE_AT) {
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

const resultText = ({ mine, won, loot, pail }: LiveBattle) => {
  if (pail) return mine ? 'Du tok Gullspannet!' : 'De tok Gullspannet!';
  if (mine) {
    if (!won) return 'Du tapte';
    return loot
      ? `Du stjal ${number(loot)} melk!`
      : 'Du vant, men fant ingen melk';
  }
  if (!won) return 'Du stoppet angrepet!';
  return loot
    ? `Du tapte ${number(loot)} melk`
    : 'Du tapte, men mistet ingen melk';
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
  const done = (world.now - battle.at) / 1000 > INTRO + LOOT_AT;

  useEffect(() => {
    const canvas = canvasRef.current!;
    return runScene(canvas, () => {
      const { ctx, w, h } = startScene(canvas, 230, H);
      ctx.fillStyle = '#bcd6ec';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(0, h - H);
      const time = (world.now - battleRef.current.at) / 1000 - INTRO;
      drawBattle(ctx, w, battleRef.current, Math.max(0, time));
    });
  }, [world]);

  useEffect(() => {
    const { at, mine, won, pail } = battleRef.current;
    const left = (seconds: number) => at + (INTRO + seconds) * 1000 - world.now;
    const later = (seconds: number, sound: Sound) =>
      left(seconds) >= 0
        ? [window.setTimeout(() => play(sound), left(seconds))]
        : [];
    const timers = [
      ...later(0, 'send'),
      ...[0, 0.4, 0.75, 1.2, 1.6, 2.1, 2.5].flatMap((s) =>
        later(FIGHT_AT + s, 'hit'),
      ),
      ...later(LOOT_AT, mine !== won ? 'lose' : pail ? 'pail' : 'win'),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [world]);

  return (
    <div className={styles.battle}>
      <canvas
        ref={canvasRef}
        className={styles.battleScene}
        aria-hidden="true"
      />
      <strong className={styles.battleTitle} aria-live="polite">
        <span key={String(done)}>
          {done ? resultText(battle) : battle.title}
        </span>
      </strong>
      <div className={styles.battleClose}>
        <Button size="small" onPress={onClose}>
          Lukk
        </Button>
      </div>
    </div>
  );
};

export default BattleScene;
