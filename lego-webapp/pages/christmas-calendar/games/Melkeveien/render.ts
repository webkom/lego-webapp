import {
  getAbakuaSprite,
  getBossHitSprite,
  getBossSprite,
  getEnemyHitSprite,
  getEnemySprite,
  getHazardSprite,
  getMilkShotSprite,
  getMoonSprite,
  getPickupSprite,
  getPlanetSprite,
} from './sprites';
import type { GameWorld, Platform } from './types';

export const getBottleRect = (height: number) => ({
  x: 12,
  y: height - 60,
  w: 30,
  h: 48,
});

const PX = 3;
const snap = (v: number) => Math.round(v / PX) * PX;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mixTuple = (
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
): [number, number, number] => {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k)),
  ];
};

const toRgb = (c: [number, number, number]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

const drawOutlinedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  size = 15,
  align: CanvasTextAlign = 'left',
) => {
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = align;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0d1526';
  ctx.strokeText(text, Math.round(x), Math.round(y));
  ctx.fillStyle = fill;
  ctx.fillText(text, Math.round(x), Math.round(y));
};

/** Draws a crisp 3px pixelated ring (matches Abakua's pixel grid instead of smooth vector arcs) */
const drawPixelRing = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  steps = 24,
  phase = 0,
  dashed = false,
) => {
  ctx.fillStyle = color;
  for (let i = 0; i < steps; i++) {
    if (dashed && i % 2 === 1) continue;
    const ang = phase + (i / steps) * Math.PI * 2;
    const px = snap(cx + Math.cos(ang) * radius);
    const py = snap(cy + Math.sin(ang) * radius);
    ctx.fillRect(px, py, PX, PX);
  }
};

/** Draws NTNU Hovedbygningen (Gløshaugen) as a clean, chunky background pixel silhouette */
const drawHovedbygningen = (
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
) => {
  const cx = snap(W / 2);
  const gy = Math.round(groundY);

  // Calm, cohesive 6-color night palette so it sits cleanly behind Abakua & ledges
  const stoneBack = '#344463';
  const stoneFront = '#46597d';
  const roof = '#285e63';
  const snow = '#dceeff';
  const win = '#f6d878';
  const door = '#1e2c47';

  // 1. Symmetrical main wings & pitched snowy copper roof
  ctx.fillStyle = stoneBack;
  ctx.fillRect(cx - 144, gy - 60, 288, 60);
  for (let r = 0; r < 5; r++) {
    const inset = r * 6;
    const ry = gy - 66 - r * 6;
    ctx.fillStyle = r === 4 ? snow : roof;
    ctx.fillRect(cx - 144 + inset, ry, 288 - inset * 2, 6);
  }

  // Simple glowing wing windows (2 per side, no busy frames/sills)
  ctx.fillStyle = win;
  for (const side of [-1, 1]) {
    for (const dx of [63, 84]) {
      const wx = side < 0 ? cx - dx - 6 : cx + dx;
      ctx.fillRect(wx, gy - 48, 6, 9);
      ctx.fillRect(wx, gy - 27, 6, 9);
    }
  }

  // 2. Twin outer gable pavilions
  for (const side of [-1, 1]) {
    const px = side < 0 ? cx - 147 : cx + 105;
    const pw = 42;
    const gc = px + pw / 2;
    ctx.fillStyle = stoneFront;
    ctx.fillRect(px, gy - 66, pw, 66);
    for (let r = 0; r < 6; r++) {
      const hw = Math.max(PX, 21 - r * PX);
      const ry = gy - 69 - r * PX;
      ctx.fillStyle = stoneFront;
      ctx.fillRect(gc - hw, ry, hw * 2, PX);
      ctx.fillStyle = snow;
      ctx.fillRect(gc - hw - PX, ry, PX * 2, PX);
      ctx.fillRect(gc + hw - PX, ry, PX * 2, PX);
    }
    ctx.fillStyle = win;
    ctx.fillRect(px + 9, gy - 48, 6, 9);
    ctx.fillRect(px + 27, gy - 48, 6, 9);
    ctx.fillRect(px + 9, gy - 27, 6, 9);
    ctx.fillRect(px + 27, gy - 27, 6, 9);
  }

  // 3. Iconic tall verdigris-copper central spire
  ctx.fillStyle = roof;
  ctx.fillRect(cx - 15, gy - 129, 30, 30);
  ctx.fillStyle = win;
  ctx.fillRect(cx - PX, gy - 120, PX * 2, 9);
  ctx.fillStyle = snow;
  ctx.fillRect(cx - 18, gy - 132, 36, PX);
  const spireWidths = [15, 12, 12, 9, 9, 6, 6, 3, 3, 3, 3];
  ctx.fillStyle = roof;
  spireWidths.forEach((hw, i) => {
    ctx.fillRect(cx - hw, gy - 135 - i * PX, hw * 2, PX);
  });
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(cx - PX, gy - 138 - spireWidths.length * PX, PX * 2, 6);

  // 4. Grand central gable, 3 hall windows & arched entrance
  ctx.fillStyle = stoneFront;
  ctx.fillRect(cx - 48, gy - 72, 96, 72);
  for (let r = 0; r < 10; r++) {
    const hw = Math.max(PX, 48 - r * 4.5);
    const shw = snap(hw);
    const ry = gy - 75 - r * PX;
    ctx.fillStyle = stoneFront;
    ctx.fillRect(cx - shw, ry, shw * 2, PX);
    ctx.fillStyle = snow;
    ctx.fillRect(cx - shw - PX, ry, PX * 2, PX);
    ctx.fillRect(cx + shw - PX, ry, PX * 2, PX);
  }

  // Rose window + 3 central hall windows
  ctx.fillStyle = win;
  ctx.fillRect(cx - 6, gy - 90, 12, 9);
  ctx.fillRect(cx - 30, gy - 57, 9, 15);
  ctx.fillRect(cx - 6, gy - 57, 12, 15);
  ctx.fillRect(cx + 21, gy - 57, 9, 15);

  // Simple arched entrance portal & 2 snowy steps
  ctx.fillStyle = door;
  ctx.fillRect(cx - 12, gy - 27, 24, 27);
  ctx.fillRect(cx - 9, gy - 30, 18, PX);
  ctx.fillStyle = win;
  ctx.fillRect(cx - 6, gy - 21, 12, 15);
  ctx.fillStyle = snow;
  ctx.fillRect(cx - 24, gy - 6, 48, PX);
  ctx.fillRect(cx - 30, gy - 3, 60, PX);
};

/** Draws a crisp 3px pixel-art snow-dusted spruce tree */
const drawPixelSpruce = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  tiers: number,
) => {
  const baseX = snap(cx);
  const baseY = Math.round(groundY);
  // Trunk
  ctx.fillStyle = '#5c3515';
  ctx.fillRect(baseX - PX, baseY - PX * 2, PX * 2, PX * 2);
  // Layered evergreen pixel tiers
  const totalRows = tiers * 3;
  for (let r = 0; r < totalRows; r++) {
    const tierFrac = (r % 3) + 1;
    const tierIdx = Math.floor(r / 3);
    const hw = (tierIdx + tierFrac) * PX;
    const y = baseY - PX * 2 - (totalRows - r) * PX;
    ctx.fillStyle = r < 3 ? '#eef7ff' : '#153054';
    ctx.fillRect(baseX - hw, y, hw * 2, PX);
    if (r >= 3 && r % 3 === 0) {
      ctx.fillStyle = '#dceeff';
      ctx.fillRect(baseX - hw, y, hw, PX);
    }
  }
};

const drawSky = (ctx: CanvasRenderingContext2D, w: GameWorld) => {
  const W = w.width;
  const H = w.height;
  const tSpace = Math.min(1, w.maxHeight / 5000);
  const tBoss = w.bossSkyBlend;

  const baseTop = mixTuple([18, 36, 74], [6, 10, 26], tSpace);
  const baseMid = mixTuple([32, 62, 112], [14, 24, 56], tSpace);
  const baseBot = mixTuple([62, 104, 154], [24, 42, 86], tSpace);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, toRgb(mixTuple(baseTop, [13, 23, 48], tBoss)));
  grad.addColorStop(0.6, toRgb(mixTuple(baseMid, [25, 41, 77], tBoss)));
  grad.addColorStop(1, toRgb(mixTuple(baseBot, [43, 32, 64], tBoss)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Diagonal Milky Way ("Melkeveien") star-milk nebula sweep (fades smoothly during boss fight)
  const nebulaVis = 1 - tBoss;
  if (nebulaVis > 0.02) {
    ctx.save();
    ctx.translate(W * 0.5, H * 0.45);
    ctx.rotate(-0.48);
    const band = ctx.createLinearGradient(0, -110, 0, 110);
    band.addColorStop(0, 'rgba(225, 242, 255, 0)');
    band.addColorStop(
      0.5,
      `rgba(235, 246, 255, ${((0.08 + tSpace * 0.1) * nebulaVis).toFixed(3)})`,
    );
    band.addColorStop(1, 'rgba(225, 242, 255, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(-W, -110, W * 2, 220);
    ctx.restore();
  }

  // Subtle aurora curtains between 900m and 3800m
  if (nebulaVis > 0.02 && w.maxHeight > 900 && w.maxHeight < 3800) {
    const fade =
      (w.maxHeight < 1500
        ? (w.maxHeight - 900) / 600
        : w.maxHeight > 3200
          ? (3800 - w.maxHeight) / 600
          : 1) * nebulaVis;
    for (let i = 0; i < 4; i++) {
      const ax = 30 + i * (W / 4) + Math.sin(w.time * 0.7 + i) * 24;
      const ag = ctx.createLinearGradient(0, 40, 0, 260);
      ag.addColorStop(0, 'rgba(74, 222, 128, 0)');
      ag.addColorStop(0.4, `rgba(74, 222, 128, ${(0.14 * fade).toFixed(3)})`);
      ag.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = ag;
      ctx.fillRect(snap(ax), 40, 72, 220);
    }
  }

  // Parallax twinkling 3px pixel stars
  for (let i = 0; i < 46; i++) {
    const sx = snap((i * 109 + 23) % W);
    const speed = i % 3 === 0 ? 0.22 : 0.11;
    const rawY = (i * 151 + 37 - w.cameraY * speed) % H;
    const sy = snap(rawY < 0 ? rawY + H : rawY);
    const twinkle = 0.45 + 0.55 * Math.sin(w.time * 3 + i * 1.7);
    const sz = i % 7 === 0 ? PX : PX;
    ctx.fillStyle = `rgba(255, 255, 255, ${(twinkle * (0.4 + tSpace * 0.6)).toFixed(2)})`;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Crisp 3px Pixel-Art Crescent Moon (0..4500m) -> Ringed Abakus Planet (4500m+)
  const moonX = W - 96;
  const moonY = 66;
  if (w.maxHeight < 4500) {
    ctx.drawImage(getMoonSprite(), moonX, moonY);
  } else {
    ctx.drawImage(getPlanetSprite(), moonX - 12, moonY);
  }

  // Soft drifting 3px winter snowflakes (0..1800m) or pixel shooting comet (2600m+)
  if (nebulaVis > 0.1 && w.maxHeight < 1800) {
    const snowA = Math.max(0, 1 - w.maxHeight / 1800) * 0.55 * nebulaVis;
    ctx.fillStyle = `rgba(243, 247, 251, ${snowA.toFixed(2)})`;
    for (let i = 0; i < 18; i++) {
      const sx =
        (((i * 73 + Math.sin(w.time * 1.4 + i) * 18 + w.time * 12) % W) + W) %
        W;
      const sy = (i * 91 + w.time * (28 + (i % 4) * 10)) % H;
      ctx.fillRect(Math.round(sx), Math.round(sy), PX, PX);
    }
  } else if (nebulaVis > 0.1 && w.maxHeight >= 2600) {
    const cycle = w.time % 4.5;
    if (cycle < 0.7) {
      const t = cycle / 0.7;
      const cx = lerp(W + 20, -40, t);
      const cy = lerp(70, 250, t);
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle =
          k === 0
            ? '#ffffff'
            : `rgba(254, 240, 138, ${(0.8 - k * 0.13).toFixed(2)})`;
        ctx.fillRect(snap(cx + k * 6), snap(cy - k * 2), PX, PX);
      }
    }
  }

  // Chunky 3px pixel clouds (low-mid altitude)
  if (w.maxHeight < 2200) {
    const alpha = Math.max(0, 1 - w.maxHeight / 2200) * 0.16;
    ctx.fillStyle = `rgba(240, 249, 255, ${alpha.toFixed(3)})`;
    for (let i = 0; i < 4; i++) {
      const cx = snap(((i * 190 + w.time * (8 + i * 3)) % (W + 140)) - 70);
      const rawY = (140 + i * 145 - w.cameraY * 0.3) % (H + 120);
      const cy = snap(rawY < -40 ? rawY + H + 120 : rawY);
      ctx.fillRect(cx + 12, cy - 9, 48, 9);
      ctx.fillRect(cx, cy, 78, 12);
      ctx.fillRect(cx + 6, cy + 12, 66, 6);
    }
  }

  // NTNU Hovedbygningen (Gløshaugen) + flanking snow-dusted pixel spruces at ground level
  const groundY = w.startY - w.cameraY + 14;
  if (groundY < H + 220) {
    drawHovedbygningen(ctx, W, groundY);

    // Snow-dusted spruces framing Gløshaugen's lawn outside the building wings
    const cx = snap(W / 2);
    for (let x = 21; x < W; x += 54) {
      if (Math.abs(x - cx) < 150) continue;
      const tiers = 3 + ((x * 7) % 2);
      drawPixelSpruce(ctx, x, groundY, tiers);
    }

    ctx.fillStyle = '#f3f7fb';
    ctx.fillRect(0, Math.round(groundY), W, 180);
    ctx.fillStyle = '#dbe5ef';
    ctx.fillRect(0, Math.round(groundY + 12), W, 168);
  }
};

/** 3px self-shaded pixel-art platforms matching Abakua & IceTower's exact aesthetic */
const drawPlatform = (
  ctx: CanvasRenderingContext2D,
  pl: Platform,
  sy: number,
) => {
  const spawn = pl.spawnAnim ?? 0;
  const scale = spawn > 0 ? 1 - spawn * 0.55 : 1;
  const fullW = Math.round(pl.w);
  const w = Math.max(12, Math.round(fullW * scale));
  const x = Math.round(pl.x + (fullW - w) / 2);
  const y = Math.round(sy + pl.bounceAnim * 5 + spawn * 10);
  const h = pl.h;

  ctx.save();
  if (spawn > 0) {
    ctx.globalAlpha = Math.max(0.25, 1 - spawn * 0.75);
  }

  if (pl.kind === 'trampoline') {
    // Self-shaded timber base + metallic springs + Abakua-red bouncy pad
    ctx.fillStyle = '#5c3515';
    ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = '#8a552a';
    ctx.fillRect(x + PX, y + 6, Math.max(0, w - PX * 2), h - 9);
    // Steel spring coils
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 12, y, PX * 2, 6);
    ctx.fillRect(x + w - 18, y, PX * 2, 6);
    // Abakua-red & white trampoline cap
    const capY = y - 6 + Math.round(pl.bounceAnim * 4);
    ctx.fillStyle = '#8e0f0c';
    ctx.fillRect(x + PX, capY, Math.max(0, w - PX * 2), 9);
    ctx.fillStyle = '#d1201b';
    ctx.fillRect(x + PX * 2, capY, Math.max(0, w - PX * 4), 6);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(x + 12, capY, Math.max(0, w - 24), PX);
  } else if (pl.kind === 'moving') {
    // IceTower-inspired icy crystal moving ledge (self-shaded, crisp 3px bevels)
    ctx.fillStyle = '#1e4b8c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + PX, y, Math.max(0, w - PX * 2), h - PX);
    ctx.fillStyle = '#9fd8f3';
    ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = '#f2fbff';
    ctx.fillRect(x + 6, y, 15, PX);
    ctx.fillRect(x + Math.max(24, w - 21), y, 9, PX);
  } else if (pl.kind === 'fragile') {
    // Cracked weathered dry plank (self-shaded tan + crisp 3px jagged split)
    ctx.fillStyle = '#7a5425';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#c9a063';
    ctx.fillRect(x + PX, y, Math.max(0, w - PX * 2), h - PX);
    ctx.fillStyle = '#e5c690';
    ctx.fillRect(x + PX, y, Math.max(0, w - PX * 2), PX);
    // Bold 3px dark zigzag crack
    const mid = x + Math.round(w * 0.48);
    ctx.fillStyle = '#3a220c';
    ctx.fillRect(mid - PX, y, PX, PX);
    ctx.fillRect(mid, y + PX, PX, PX);
    ctx.fillRect(mid - PX, y + PX * 2, PX, PX);
    ctx.fillRect(mid, y + PX * 3, PX, h - PX * 3);
    // Secondary crack notches
    ctx.fillStyle = '#5c3812';
    ctx.fillRect(x + Math.round(w * 0.24), y + PX, PX, PX * 2);
    ctx.fillRect(x + Math.round(w * 0.74), y + PX * 2, PX, PX * 2);
  } else if (w > 220) {
    // Boss Arena Deck: sturdy snow-capped timber bridge (3px pixel trim)
    ctx.fillStyle = '#472811';
    ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x, y + 6, w, h - 9);
    ctx.fillStyle = '#dbe5ef';
    ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = '#f3f7fb';
    ctx.fillRect(x, y, w, PX);
    ctx.fillStyle = '#472811';
    for (let sx = Math.max(0, x + 48); sx < x + w - 24; sx += 54) {
      ctx.fillRect(sx, y + 6, PX, h - 6);
    }
  } else {
    // Standard Snowy Timber Ledge (self-shaded warm brown + IceTower snow cap & icicles)
    ctx.fillStyle = '#5c3515';
    ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = '#8a552a';
    ctx.fillRect(x + PX, y + 6, Math.max(0, w - PX * 2), h - 9);
    ctx.fillStyle = '#dbe5ef';
    ctx.fillRect(x, y + PX, w, PX);
    ctx.fillStyle = '#f3f7fb';
    ctx.fillRect(x, y, w, PX);
    // Crisp 3px snow overhangs
    ctx.fillStyle = '#bfe8fa';
    ctx.fillRect(x + 9, y + 6, 6, PX);
    ctx.fillRect(x + 9, y + 9, PX, PX);
    if (w > 42) {
      ctx.fillRect(x + w - 21, y + 6, 9, PX);
      ctx.fillRect(x + w - 18, y + 9, PX, PX);
    }
  }

  ctx.restore();
};

const drawMilkBottleHud = (ctx: CanvasRenderingContext2D, w: GameWorld) => {
  const { x, y, w: bw, h: bh } = getBottleRect(w.height);
  const pct = Math.max(0, Math.min(1, w.player.milkTank / 100));
  const ready = pct >= 1;
  const bob = ready ? Math.round(Math.sin(w.time * 8) * 2) : 0;
  const by = y + bob;

  // Tapered pixel milk bottle silhouette (3px grid, matches Abakua)
  // 1. Cap (9..21)
  ctx.fillStyle = ready ? '#b45309' : '#8e0f0c';
  ctx.fillRect(x + 9, by, 12, 6);
  ctx.fillStyle = ready ? '#f2c94c' : '#d1201b';
  ctx.fillRect(x + 9, by, 12, PX);

  // 2. Narrow glass neck (9..21)
  ctx.fillStyle = '#3b6496';
  ctx.fillRect(x + 9, by + 6, 12, 6);
  ctx.fillStyle = 'rgba(13, 24, 46, 0.72)';
  ctx.fillRect(x + 12, by + 6, 6, 6);

  // 3. Angled bottle shoulders (3..27)
  ctx.fillStyle = '#3b6496';
  ctx.fillRect(x + 3, by + 12, bw - 6, 6);
  ctx.fillStyle = 'rgba(13, 24, 46, 0.72)';
  ctx.fillRect(x + 6, by + 12, bw - 12, 6);

  // 4. Main bottle body (0..30)
  ctx.fillStyle = ready ? '#f2c94c' : '#3b6496';
  ctx.fillRect(x, by + 18, bw, bh - 21);
  ctx.fillRect(x + PX, by + bh - PX, bw - PX * 2, PX);
  ctx.fillStyle = 'rgba(13, 24, 46, 0.78)';
  ctx.fillRect(x + PX, by + 18, bw - PX * 2, bh - 21);

  // 5. Creamy milk fill inside body & shoulders
  const bodyInnerH = bh - 21;
  const fillH = Math.round((bodyInnerH * pct) / PX) * PX;
  if (fillH > 0) {
    const fillTop = by + 18 + (bodyInnerH - fillH);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(x + PX, fillTop, bw - PX * 2, fillH);
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(x + PX, fillTop, bw - PX * 2, Math.max(PX, fillH - PX));
    // Soft foam crest at top of milk
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + PX, fillTop, bw - PX * 2, PX);
  }
  if (ready) {
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(x + 6, by + 12, bw - 12, 6);
  }

  // 6. Crisp pixel glass shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(x + 6, by + 21, PX, bh - 30);

  if (ready) {
    drawOutlinedText(
      ctx,
      'SVEIP NED!',
      x + bw + 8,
      by + bh - 12,
      '#f2c94c',
      12,
      'left',
    );
  }
};

/** Plain outlined arcade caption for first-run tutorial (no boxed SaaS tooltip or step dots) */
const drawTutorialHint = (ctx: CanvasRenderingContext2D, w: GameWorld) => {
  if (w.tutorialStep >= 3 || w.boss?.state === 'fighting') return;
  const mobile = w.width <= 420;
  const lines = [
    mobile ? 'Dra sidelengs for å styre' : 'Styr med A/D, piltaster eller dra',
    mobile ? 'Trykk for å sprute melk' : 'Trykk Space eller klikk for melk',
    mobile ? 'Full flaske: sveip ned!' : 'Full flaske: sveip ned eller E!',
  ];
  const text = lines[w.tutorialStep];
  if (!text) return;

  drawOutlinedText(ctx, text, w.width / 2, 82, '#fef08a', 12, 'center');
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const renderWorld = (
  ctx: CanvasRenderingContext2D,
  w: GameWorld,
  totalAbakuler: number,
  bestHeight: number,
) => {
  const W = w.width;
  const H = w.height;
  ctx.imageSmoothingEnabled = false;
  ctx.save();

  if (w.shakeTimer > 0 && !prefersReducedMotion()) {
    const mag = 5 * (w.shakeTimer / 0.35);
    ctx.translate(
      Math.round((Math.random() - 0.5) * mag * 2),
      Math.round((Math.random() - 0.5) * mag * 2),
    );
  }

  drawSky(ctx, w);

  for (const pl of w.platforms) {
    if (pl.broken) continue;
    const sy = pl.y - w.cameraY;
    if (sy < -30 || sy > H + 30) continue;
    drawPlatform(ctx, pl, sy);
  }

  for (const pk of w.pickups) {
    if (pk.collected) continue;
    const sy = pk.y - w.cameraY + Math.sin(pk.bob) * 4;
    if (sy < -32 || sy > H + 32) continue;
    const spr = getPickupSprite(pk.kind);
    ctx.drawImage(spr, Math.round(pk.x - 15), Math.round(sy - 15));
  }

  for (const e of w.enemies) {
    const sy = e.y - w.cameraY;
    if (sy < -50 || sy > H + 50) continue;
    const spr =
      e.hitFlash > 0 ? getEnemyHitSprite(e.kind) : getEnemySprite(e.kind);
    ctx.save();
    const cx = Math.round(e.x + e.w / 2);
    const cy = Math.round(sy + e.h / 2);
    ctx.translate(cx, cy);
    if (e.kind === 'flyer') {
      const flap = Math.sin(w.time * 16 + e.phase) * 0.1;
      ctx.rotate(flap);
      if (e.vx < 0) ctx.scale(-1, 1);
    } else if ((e.kind === 'thilde' || e.kind === 'thrower') && e.vx < 0) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(spr, -21, -21);
    ctx.restore();
    if (e.maxHp > 1) {
      ctx.fillStyle = '#0d182e';
      ctx.fillRect(Math.round(e.x + 6), Math.round(sy - 9), 27, 6);
      ctx.fillStyle = '#d1201b';
      ctx.fillRect(
        Math.round(e.x + 6),
        Math.round(sy - 9),
        Math.round(27 * (e.hp / e.maxHp)),
        PX,
      );
    }
  }

  if (w.boss) {
    const b = w.boss;
    const sy = b.y - w.cameraY;
    if (sy > -100 && sy < H + 100) {
      // Animate wings/tongue/sparks/propeller (folded/calm while perched, lively while flying/fighting)
      const frame: 0 | 1 =
        b.state === 'perched'
          ? b.kind === 'online'
            ? 1
            : Math.floor(w.time * 2) % 2 === 0
              ? 0
              : 1
          : Math.floor(w.time * (b.enraged ? 9 : 6)) % 2 === 0
            ? 0
            : 1;
      const spr =
        b.hitFlash > 0
          ? getBossHitSprite(b.kind, frame)
          : getBossSprite(b.kind, frame);
      const hitNudgeY = b.hitFlash > 0 ? -3 : 0;
      ctx.drawImage(spr, Math.round(b.x), Math.round(sy + hitNudgeY));
    }
  }

  for (const hz of w.hazards) {
    if (hz.kind === 'lightning_warn') {
      const pulse = Math.floor(w.time * 18) % 2 === 0;
      ctx.fillStyle = pulse
        ? 'rgba(250, 204, 21, 0.28)'
        : 'rgba(239, 68, 68, 0.22)';
      ctx.fillRect(snap(hz.x - hz.r), 0, snap(hz.r * 2), H);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(snap(hz.x - hz.r), 0, PX, H);
      ctx.fillRect(snap(hz.x + hz.r) - PX, 0, PX, H);
      drawOutlinedText(ctx, 'LYN!', hz.x, 70, '#fef08a', 13, 'center');
      continue;
    }

    if (hz.kind === 'lightning') {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.fillRect(snap(hz.x - hz.r), 0, snap(hz.r * 2), H);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(snap(hz.x - 6), 0, 12, H);
      // Crisp 3px stepped pixel lightning bolt zig-zag
      ctx.fillStyle = '#facc15';
      for (let ly = 0; ly <= H; ly += 18) {
        const zig =
          ((Math.floor(ly / 18) + Math.floor(w.time * 24)) % 2 === 0 ? -1 : 1) *
          9;
        ctx.fillRect(snap(hz.x + zig) - PX, ly, PX * 2, 18);
      }
      continue;
    }

    const sy = hz.y - w.cameraY;
    if (hz.kind === 'spark') {
      const sx = Math.round(hz.x - 6);
      const spy = Math.round(sy - 6);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(sx, spy, 12, 12);
      ctx.fillStyle = hz.color;
      ctx.fillRect(sx + PX, spy + PX, 6, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + PX, spy + PX, PX, PX);
      continue;
    }

    const hSpr = getHazardSprite(hz.kind, hz.color);
    ctx.save();
    ctx.translate(Math.round(hz.x), Math.round(sy));
    if (hz.spin) ctx.rotate(hz.spin);
    ctx.drawImage(hSpr, -18, -18);
    ctx.restore();
  }

  for (const s of w.shots) {
    const sy = s.y - w.cameraY;
    const spr = getMilkShotSprite(s.mega);
    ctx.drawImage(
      spr,
      Math.round(s.x - spr.width / 2),
      Math.round(sy - spr.height / 2),
    );
  }

  const p = w.player;
  const py = p.y - w.cameraY;
  const pcx = p.x + p.w / 2;
  const pcy = py + p.h / 2;

  if (p.magnetTimer > 0) {
    drawPixelRing(
      ctx,
      pcx,
      pcy,
      39,
      'rgba(242, 201, 76, 0.75)',
      24,
      w.time * 2,
      true,
    );
  }

  if (p.milkWaveTimer > 0) {
    drawPixelRing(ctx, pcx, pcy, 36, '#ffffff', 28, -w.time * 4, false);
    drawPixelRing(
      ctx,
      pcx,
      pcy,
      42,
      'rgba(186, 230, 253, 0.7)',
      24,
      w.time * 3,
      true,
    );
  }

  const isDying = w.phase === 'dying';
  const blink =
    w.phase === 'playing' &&
    p.invulnTimer > 0 &&
    Math.floor(w.time * 16) % 2 === 0;
  if (!blink) {
    const abakuSpr = getAbakuaSprite(
      p.facing,
      !isDying && p.shootAnim > 0,
      !isDying && p.rocketTimer > 0,
      !isDying && p.capeTimer > 0,
      isDying,
    );
    const stretch = isDying ? 0 : Math.max(-0.12, Math.min(0.14, -p.vy / 4800));
    ctx.save();
    ctx.translate(Math.round(pcx), Math.round(pcy));
    if (isDying) {
      ctx.rotate(p.dizzySpin);
    } else if (p.flipSpin > 0) {
      ctx.rotate((1 - p.flipSpin) * Math.PI * 2 * p.facing);
    }
    ctx.scale(1 - stretch * 0.6, 1 + stretch);
    ctx.drawImage(abakuSpr, -30, -28);
    ctx.restore();

    // Orbiting 3px pixel dizzy stars while tumbling down after getting hit
    if (isDying && p.knockedByHit) {
      for (let i = 0; i < 3; i++) {
        const ang = w.time * 9 + (i * Math.PI * 2) / 3;
        const sx = Math.round(pcx + Math.cos(ang) * 28);
        const sy = Math.round(pcy - 22 + Math.sin(ang) * 9);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(sx - 3, sy - 3, 9, 9);
        ctx.fillStyle = '#f2c94c';
        ctx.fillRect(sx, sy - 3, PX, 9);
        ctx.fillRect(sx - 3, sy, 9, PX);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, PX, PX);
      }
    }
  }

  if (p.shieldCharges > 0) {
    // Soft translucent cream-bubble (subtle & clean, doesn't clutter Abakua)
    ctx.fillStyle =
      p.shieldCharges >= 2
        ? 'rgba(224, 242, 254, 0.22)'
        : 'rgba(186, 230, 253, 0.14)';
    ctx.beginPath();
    ctx.arc(Math.round(pcx), Math.round(pcy), 28, 0, Math.PI * 2);
    ctx.fill();
    drawPixelRing(
      ctx,
      pcx,
      pcy,
      28,
      p.shieldCharges >= 2
        ? 'rgba(240, 249, 255, 0.7)'
        : 'rgba(186, 230, 253, 0.5)',
      28,
      0,
      false,
    );
    // Tiny bubble shine highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(Math.round(pcx - 15), Math.round(pcy - 18), 6, PX);
    ctx.fillRect(Math.round(pcx - 18), Math.round(pcy - 15), PX, 6);
  }

  for (const pt of w.particles) {
    const sy = pt.y - w.cameraY;
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    const sz = pt.size >= 5 ? 6 : PX;
    ctx.fillRect(Math.round(pt.x), Math.round(sy), sz, sz);
  }
  ctx.globalAlpha = 1;

  for (const fl of w.floats) {
    const sy = fl.y - w.cameraY;
    drawOutlinedText(ctx, fl.text, fl.x, sy, fl.color, 13, 'center');
  }

  for (const rp of w.ripples) {
    const t = 1 - rp.life / 0.28;
    drawPixelRing(
      ctx,
      rp.x,
      rp.y,
      6 + t * 18,
      `rgba(255, 255, 255, ${(1 - t).toFixed(2)})`,
      16,
      0,
      true,
    );
  }

  if (w.phase === 'playing') {
    const best = Math.max(bestHeight, w.maxHeight);
    drawOutlinedText(ctx, `${w.maxHeight}m`, 14, 28, '#ffffff', 22, 'left');
    if (w.boss?.state !== 'fighting') {
      drawOutlinedText(ctx, `Rekord ${best}m`, 14, 46, '#cfe8ff', 11, 'left');
    }

    const countStr = String(totalAbakuler);
    const beadX = W - 18 - countStr.length * 11 - 24;
    const beadSpr = getPickupSprite('bead');
    ctx.drawImage(beadSpr, beadX, 6, 24, 24);
    drawOutlinedText(ctx, countStr, W - 14, 25, '#fef08a', 18, 'right');
    if (w.combo > 1) {
      drawOutlinedText(
        ctx,
        `Kombo x${w.combo}`,
        W - 14,
        44,
        '#86efac',
        12,
        'right',
      );
    }

    drawMilkBottleHud(ctx, w);
    drawTutorialHint(ctx, w);
  }

  if (w.bossBannerTimer > 0) {
    drawOutlinedText(
      ctx,
      w.bossBannerText,
      W / 2,
      H * 0.36,
      '#f2c94c',
      22,
      'center',
    );
  }

  if (w.justWonBanner > 0) {
    drawOutlinedText(
      ctx,
      'Boss beseiret! Luke 22 fullført',
      W / 2,
      H * 0.25,
      '#86efac',
      18,
      'center',
    );
    drawOutlinedText(
      ctx,
      'Fortsett oppover for ny rekord',
      W / 2,
      H * 0.25 + 24,
      '#ffffff',
      13,
      'center',
    );
  }

  ctx.restore();
};
