import { clamp, mulberry } from '../engine/math';
import { drawBar } from '../engine/scenery';
import { WONDER_H, drawFence } from './buildings';
import { cowSprite, leaderScale, leaderSprite } from './render';
import { COW_IDS, WONDER_LEVELS, herdSize } from './rules';
import { drawFir, say } from './scene';
import { FEET, SCENE_W, drawWonder } from './wonderArt';
import type { Outfit } from './render';
import type { Herd } from './rules';
import type { LiveBattle } from './world';

export const FIGHT_AT = 1.8;

/** When the fight is decided, the top level of Melkeunderverket falls and the winners go home. Big battles last longer */
export const timesOf = ({ wonder, attackers, defenders }: LiveBattle) => {
  const smallest = Math.min(herdSize(attackers), herdSize(defenders));
  const loot = wonder
    ? FIGHT_AT + 4 + 5 * Math.min(1, smallest / 250)
    : FIGHT_AT + 2.8;
  return { loot, collapse: loot + 1.8, leave: loot + 2.2 };
};

/** One blow: leans back, throws itself forward and swings */
export const strike = (t: number, chance: number) => {
  const p = (t * 1.5 + chance) % 1;
  if (p < 0.4) {
    const back = Math.sin((p / 0.4) * (Math.PI / 2));
    return { reach: -0.3 * back, lean: -0.35 * back, swing: 0 };
  }
  if (p < 0.55) {
    const out = (p - 0.4) / 0.15;
    return { reach: -0.3 + 0.95 * out, lean: -0.35 + 0.85 * out, swing: out };
  }
  const rest = 1 - (p - 0.55) / 0.45;
  return { reach: 0.65 * rest, lean: 0.5 * rest, swing: 0 };
};

/** The arc after a sword */
export const drawSwing = (
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  side: number,
  swing: number,
) => {
  if (!swing) return;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const angle = -1.3 + (i / 5) * 2.4 * swing;
    const thick = size * (0.08 + i * 0.016);
    ctx.fillRect(
      x + side * Math.cos(angle) * size * 0.75 - thick / 2,
      y + Math.sin(angle) * size * 0.65 - thick / 2,
      thick,
      thick,
    );
  }
};

type Ctx = CanvasRenderingContext2D;

type Formation = {
  /** If someone stands there, counted from the front and from the middle */
  stands: (column: number, row: number) => boolean;
  /** How many columns further back that row stands */
  behind?: (row: number) => number;
};

const mod = (n: number, by: number) => ((n % by) + by) % by;

const FORMATIONS: Formation[] = [
  // Greek phalanx
  { stands: () => true },
  // Oblique phalanx from Thebes
  { stands: () => true, behind: (row) => row * 0.5 },
  // Wedge
  { stands: () => true, behind: (row) => Math.abs(row) * 0.9 },
  // Pincer, with the wings first
  { stands: () => true, behind: (row) => -Math.abs(row) * 0.7 },
  // Roman maniples in a checkerboard
  {
    stands: (column, row) =>
      mod(row, 7) < 6 && (column + (mod(row, 14) < 7 ? 0 : 5)) % 10 < 7,
  },
  // Testudo
  { stands: (column, row) => mod(row, 9) < 7 && column % 10 < 8 },
];

type Soldier = {
  outfit: Outfit;
  attacks: boolean;
  /** Distance from the front line */
  back: number;
  y: number;
  /** When it falls */
  falls: number;
  chance: number;
  /** The distance from the front line right now, it closes up when someone in front falls */
  at: number;
  /** Where it was when it fell */
  fell?: { x: number; y: number };
};

const FRONT_ROWS_FALL_FIRST = 2.5;

const lineUp = (
  cows: Herd,
  lost: Herd,
  outfit: Outfit | null,
  formation: Formation,
  size: number,
  field: number,
  attacks: boolean,
  random: () => number,
  { from, lasts, wins }: { from: number; lasts: number; wins: boolean },
): Soldier[] => {
  const outfits = [...COW_IDS]
    .reverse()
    .flatMap((cow) => Array.from({ length: cows[cow] }, () => outfit ?? cow));
  const rows = clamp(
    Math.floor(field / (size * 0.44)),
    1,
    Math.ceil(Math.sqrt(outfits.length * 2.2)),
  );
  const spots: { back: number; y: number }[] = [];
  for (let column = 0; spots.length < outfits.length; column++) {
    for (let r = 0; r < rows && spots.length < outfits.length; r++) {
      const row = r - Math.floor(rows / 2);
      if (!formation.stands(column, row)) continue;
      spots.push({
        back: (column + (formation.behind?.(row) ?? 0)) * size * 0.62,
        y: (r - (rows - 1) / 2) * size * 0.44,
      });
    }
  }
  const nearest = spots.reduce((min, s) => Math.min(min, s.back), Infinity);
  const soldiers = spots.map(({ back, y }, i) => ({
    outfit: outfits[i],
    attacks,
    back: back - nearest,
    y,
    falls: Infinity,
    chance: random(),
    at: back - nearest,
  }));
  const fallen = herdSize(lost);
  const order = (i: number) =>
    (i / soldiers.length) * FRONT_ROWS_FALL_FIRST + soldiers[i].chance;
  soldiers
    .map((_, i) => i)
    .sort((a, b) => order(a) - order(b))
    .slice(0, fallen)
    .forEach((i, nr) => {
      const part = nr / fallen;
      soldiers[i].falls = from + lasts * (wins ? part ** 0.8 : part ** 0.6);
    });
  return soldiers;
};

type Armies = {
  key: string;
  size: number;
  soldiers: Soldier[];
  /** Everyone in the same line, from the front */
  lines: Soldier[][];
  drawnAt: number;
};

let armies: Armies = { key: '', size: 0, soldiers: [], lines: [], drawnAt: 0 };

const armiesOf = (battle: LiveBattle, w: number, field: number) => {
  const key = `${battle.id}-${battle.at}-${w}-${field}`;
  if (armies.key === key) return armies;
  const deepest = w * 0.43;
  const lasts = timesOf(battle).loot - FIGHT_AT - 0.5;
  const from = FIGHT_AT + 0.2;
  for (let size = 17; size >= 3; size -= 0.5) {
    const random = mulberry(battle.id * 7919);
    const first = Math.floor(random() * FORMATIONS.length);
    const step = 1 + Math.floor(random() * (FORMATIONS.length - 1));
    const theirs = FORMATIONS[first];
    const ours = FORMATIONS[(first + step) % FORMATIONS.length];
    const soldiers = [
      ...lineUp(
        battle.attackers,
        battle.lost,
        battle.leader ? 'warrior' : null,
        theirs,
        size,
        field,
        true,
        random,
        { from, lasts, wins: battle.won },
      ),
      ...lineUp(
        battle.defenders,
        battle.killed,
        null,
        ours,
        size,
        field,
        false,
        random,
        { from, lasts, wins: !battle.won },
      ),
    ].sort((a, b) => a.y - b.y);
    armies = { key, size, soldiers, lines: [], drawnAt: -Infinity };
    if (soldiers.every((s) => s.back < deepest)) break;
  }
  const lines = new Map<string, Soldier[]>();
  armies.soldiers.forEach((s) => {
    const line = `${s.attacks}-${s.y}`;
    lines.set(line, [...(lines.get(line) ?? []), s]);
  });
  armies.lines = [...lines.values()].map((line) =>
    line.sort((a, b) => a.back - b.back),
  );
  return armies;
};

const lying = new Map<Outfit, HTMLCanvasElement>();
const fallenSprite = (outfit: Outfit) => {
  const known = lying.get(outfit);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.globalAlpha = 0.5;
  ctx.translate(16, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(cowSprite(outfit), 0, 0);
  lying.set(outfit, canvas);
  return canvas;
};

const drawCollapse = (ctx: Ctx, level: number, since: number) => {
  const middle = SCENE_W / 2;
  const top = FEET - 22 - (86 * level) / WONDER_LEVELS;
  for (let i = 0; i < 26; i++) {
    const side = ((i * 7) % 11) - 5;
    const y = top + since * since * 150 - ((i * 5) % 9) * since * 6;
    ctx.fillStyle = ['#d1201b', '#8f1512', '#8a96a3'][i % 3];
    ctx.fillRect(
      middle + side * (5 + since * 7),
      Math.min(y, FEET - 3),
      4 + (i % 3),
      4,
    );
    ctx.fillStyle = `rgba(214, 220, 228, ${0.8 - since * 0.55})`;
    const size = 7 + since * 12;
    ctx.fillRect(
      middle + side * (4 + since * 9) - size / 2,
      FEET - 4 - ((i * 3) % 7) * since * 4 - size / 2,
      size,
      size,
    );
  }
};

const drawStatue = (
  ctx: Ctx,
  x: number,
  foot: number,
  scale: number,
  battle: LiveBattle,
  t: number,
) => {
  const { wonder, won } = battle;
  if (!wonder) return;
  const { loot, collapse } = timesOf(battle);
  const { level, from, to } = wonder;
  const hacked = won && level > 0;
  const part = hacked
    ? clamp((t - loot - 0.6) / (collapse - loot - 0.6), 0, 1)
    : 0;
  const since = t - collapse;
  const fallen = hacked && to === 0 && since > 0;
  const shakes = (part > 0 && part < 1) || (fallen && since < 0.5);
  const health = fallen ? 1 : from + (to - from) * part;
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(scale, scale);
  ctx.translate(-SCENE_W / 2 + (shakes ? Math.sin(t * 55) * 1.2 : 0), -FEET);
  drawWonder(
    ctx,
    {
      level: fallen ? level - 1 : level,
      cows: 6,
      health,
      started: true,
      slain: won ? Math.max(0, t - loot - 0.5) : 0,
    },
    Math.max(0, t),
  );
  if (level > 0 && t < (won ? collapse : loot)) {
    drawBar(ctx, SCENE_W / 2, FEET - WONDER_H - 9, 60, health, '#3f9b52');
  }
  if (fallen && since < 1.4) drawCollapse(ctx, level, since);
  ctx.restore();
};

const drawDust = (ctx: Ctx, x: number, y: number, field: number, t: number) => {
  for (let i = 0; i < 46; i++) {
    const age = (t * 1.4 + i * 0.37) % 1;
    const size = 3 + age * 9;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.75 - age * 0.7})`;
    ctx.fillRect(
      x + Math.sin(i * 5.1) * (6 + age * 20) - size / 2,
      y + (((i * 17) % 46) / 45 - 0.5) * field - age * 9 - size / 2,
      size,
      size,
    );
  }
};

const SNOWBALL_EVERY = 1.3;

/** Those at the back throw snowballs over the others */
const drawSnowballs = (
  ctx: Ctx,
  front: number,
  middle: number,
  field: number,
  size: number,
  t: number,
  many: number,
) => {
  for (let i = 0; i < many; i++) {
    const time = t / SNOWBALL_EVERY + i / many;
    const p = time % 1;
    const throwNr = Math.floor(time) * 31 + i;
    const side = i % 2 ? 1 : -1;
    const from = front + side * (28 + ((throwNr * 37) % 90));
    const to = front - side * (8 + ((throwNr * 53) % 80));
    const lane = middle + (((throwNr * 71) % 97) / 96 - 0.5) * field;
    if (p > 0.85) {
      const burst = (p - 0.85) / 0.15;
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - burst})`;
      const wide = size * (0.5 + burst);
      ctx.fillRect(to - wide / 2, lane - size * 0.6 - wide / 2, wide, wide);
      continue;
    }
    const part = p / 0.85;
    const x = from + (to - from) * part;
    const y = lane - size * 0.6 - Math.sin(part * Math.PI) * field * 0.62;
    const ball = Math.max(2, size * 0.32);
    ctx.fillStyle = '#7f9fbd';
    ctx.fillRect(x - ball / 2, y - ball / 2, ball + 0.8, ball + 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - ball / 2, y - ball / 2, ball, ball);
  }
};

const FLIGHT = 0.75;
/** How often the general stamps */
const STAMP_EVERY = 1.5;

const smooth = (n: number) => n * n * (3 - 2 * n);

/** What is in the middle of the screen, from 0 to 1 across the scene */
export type BattleCamera = { zoom: number; x: number; y: number };

/** The whole armies in front of Melkeunderverket. The time is below 0 until they start to walk */
export const drawWonderBattle = (
  ctx: Ctx,
  w: number,
  h: number,
  battle: LiveBattle,
  t: number,
  camera: BattleCamera,
) => {
  const { won, leader } = battle;
  const horizon = Math.round(h * 0.5);
  const foot = Math.round(h * 0.6);
  const field = Math.round(h * 0.34);
  const middle = h * 0.815;
  const front = w / 2;
  const scale = (h * 0.4) / WONDER_H;
  const top = h * 0.18;
  const { size, soldiers, lines } = armiesOf(battle, w, field);

  ctx.fillStyle = '#bcd6ec';
  ctx.fillRect(0, 0, w, h);
  const { loot, leave } = timesOf(battle);
  const fight = clamp((t - FIGHT_AT) / (loot - FIGHT_AT), 0, 1);
  const fighting = fight > 0 && fight < 1;
  const after = Math.max(0, t - loot);
  const leaving = Math.max(0, t - leave);
  const stamp = leader && fighting ? (t - FIGHT_AT) % STAMP_EVERY : STAMP_EVERY;
  const stamped = clamp((stamp - 0.45) / 0.4, 0, 1);
  const shaking = stamp > 0.45 && stamp < 0.65;

  const zoom =
    1 +
    0.6 * (1 - smooth(clamp((t + 1.7) / 1.6, 0, 1))) +
    0.05 * smooth(clamp(fight * 1.6, 0, 1)) * (1 - clamp(after, 0, 1));
  const wins = won ? 1 : -1;
  const swings =
    Math.sin(fight * 13 + battle.id) * Math.sin(fight * Math.PI) * w * 0.05;
  const push = swings + wins * fight ** 4 * w * 0.07;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x * w, -camera.y * h);
  ctx.translate(front, top + (shaking ? Math.sin(t * 70) * 1.3 : 0));
  ctx.scale(zoom, zoom);
  ctx.translate(-front, -top);

  ctx.fillStyle = '#eef4fa';
  ctx.fillRect(0, horizon, w, h);
  for (let x = 4, i = 0; x < w; x += 17, i++) {
    drawFir(ctx, x, horizon + 2, 13 + ((i * 7) % 12));
  }
  drawFence(ctx, w, horizon + 9, battle.fence);
  drawStatue(ctx, front, foot, scale, battle, t);

  const lineAt = (y: number) =>
    front +
    push +
    (fighting
      ? Math.sin(t * 1.7 + y * 0.11) * size * Math.min(1, fight * 6)
      : 0);
  const march = clamp(t / FIGHT_AT, 0, 1);
  const away = (1 - march * march) * w * 0.55;

  const passed = t - armies.drawnAt;
  const jumped = passed < 0 || passed > 0.5;
  armies.drawnAt = t;
  lines.forEach((line) => {
    let standing = 0;
    line.forEach((s) => {
      if (t >= s.falls) return;
      const goal = line[standing++].back;
      s.at = jumped ? goal : s.at + (goal - s.at) * Math.min(1, passed * 5);
    });
  });

  const placeOf = (attacks: boolean, at: number, y: number, chance: number) => {
    const line = lineAt(y) + (attacks ? -1 : 1) * (size * 0.55 + at);
    if (!attacks) return { x: line + (won ? after * w * 0.4 : 0), y };
    if (!won) return { x: line - away - after * w * 0.35, y };
    const run = smooth(clamp(after / 1.2 - chance * 0.3, 0, 1));
    const goal = front + (chance - 0.5) * SCENE_W * scale * 1.15;
    const goalY = foot + 3 - middle + (y / field + 0.5) * field * 0.45;
    return {
      x: line - away + (goal - line) * run - leaving * w * 0.45,
      y: y + (goalY - y) * run,
    };
  };

  const drawTurned = (
    sprite: HTMLCanvasElement,
    x: number,
    y: number,
    big: number,
    angle: number,
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(sprite, -big / 2, -big / 2, big, big);
    ctx.restore();
  };

  const flying: Soldier[] = [];
  const landsAt = ({ attacks, chance, fell }: Soldier) => ({
    x: fell!.x + (attacks ? -1 : 1) * size * (0.6 + chance * 2.2),
    y: fell!.y,
  });
  soldiers.forEach((s) => {
    if (t < s.falls) {
      s.fell = undefined;
      return;
    }
    s.fell ??= placeOf(s.attacks, s.at, s.y, s.chance);
    if (t - s.falls < FLIGHT) {
      flying.push(s);
      return;
    }
    const { x, y } = landsAt(s);
    ctx.drawImage(
      fallenSprite(s.outfit),
      x - size / 2,
      middle + y - size,
      size,
      size,
    );
  });

  soldiers.forEach(({ outfit, attacks, at, y, falls, chance }) => {
    if (t >= falls) return;
    const side = attacks ? 1 : -1;
    const spot = placeOf(attacks, at, y, chance);
    const bottom = middle + spot.y;
    const hacks =
      won && attacks && after > 1 && leaving === 0 && Boolean(battle.wonder);
    if ((fighting && at < size * 2.2) || hacks) {
      const { reach, lean, swing } = strike(t, chance);
      const facing = hacks && spot.x > front ? -1 : side;
      const x = spot.x + facing * reach * size;
      drawTurned(cowSprite(outfit), x, bottom - size / 2, size, facing * lean);
      drawSwing(ctx, x, bottom - size / 2, size, facing, swing);
      return;
    }
    const beat = t * 9 + chance * 6.3;
    const walks = attacks ? t > 0 : after > 0;
    const hop = fighting || walks ? Math.abs(Math.sin(beat)) * size * 0.25 : 0;
    ctx.drawImage(
      cowSprite(outfit),
      spot.x - size / 2 + (fighting ? Math.sin(beat * 0.7) * size * 0.12 : 0),
      bottom - size - hop,
      size,
      size,
    );
  });

  if (leader && (won || !after)) {
    const big = clamp(size * 3.4, 24, 40) * leaderScale(leader);
    const spot = placeOf(true, 0, field * 0.2, 0.3);
    const jump = fighting
      ? Math.sin(clamp(stamp / 0.45, 0, 1) * Math.PI) * big * 0.7
      : t > 0
        ? Math.abs(Math.sin(t * 7)) * 3
        : 0;
    const bottom = middle + spot.y;
    if (stamped > 0 && stamped < 1) {
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - stamped})`;
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        const puff = size * (0.9 - stamped * 0.4);
        ctx.fillRect(
          spot.x + Math.cos(angle) * stamped * big * 1.5 - puff / 2,
          bottom + Math.sin(angle) * stamped * big * 0.6 - puff / 2,
          puff,
          puff,
        );
      }
    }
    ctx.drawImage(
      leaderSprite(leader),
      spot.x - big / 2,
      bottom - big - jump,
      big,
      big,
    );
  }

  flying.forEach((s) => {
    const part = (t - s.falls) / FLIGHT;
    const lands = landsAt(s);
    const side = s.attacks ? -1 : 1;
    const high = size * (1 + s.chance * 3) * Math.sin(part * Math.PI);
    drawTurned(
      cowSprite(s.outfit),
      s.fell!.x + (lands.x - s.fell!.x) * part,
      middle + lands.y - size / 2 - high,
      size,
      side * part * (Math.PI / 2 + (s.chance > 0.5 ? Math.PI * 2 : 0)),
    );
    if (part > 0.2) return;
    ctx.fillStyle = '#ffd84d';
    const spark = size * (0.3 + part * 2);
    ctx.fillRect(
      s.fell!.x - spark / 2,
      middle + lands.y - size * 0.6,
      spark,
      1,
    );
    ctx.fillRect(
      s.fell!.x - 0.5,
      middle + lands.y - size * 0.6 - spark / 2,
      1,
      spark,
    );
  });

  if (fighting) {
    const many = Math.round(
      clamp(Math.sqrt(soldiers.length) * 1.3, 2, 60) *
        clamp((1 - fight) * 4, 0, 1),
    );
    drawSnowballs(ctx, front + push, middle, field, size, t, many);
    drawDust(ctx, front + push, middle, field, t);
    const turn = Math.floor(t * 2.5);
    say(
      ctx,
      ['MØØ!', 'BONK!', 'KLONK!', 'MØØØØ!'][turn % 4],
      front + push + (turn % 2 ? 18 : -46),
      middle - field / 2 + ((turn * 29) % Math.round(field * 0.7)) - 8,
    );
  }
  ctx.restore();
};
