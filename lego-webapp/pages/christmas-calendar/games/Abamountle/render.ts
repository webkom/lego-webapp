import { ABAKU_PALETTE, ABAKU_ROWS } from '../IceTower/iceTowerSprites';
import { AWNING, COUNTER } from '../SnowballStand/sprites';
import { HEIGHT, ROUNDS, WIDTH } from './game';
import {
  BEER_HANDLE_PTS,
  BEER_R_BODY,
  BEER_R_FOAM,
  BEER_SIDES,
  BEER_Y_BOT,
  BEER_Y_MID,
  BEER_Y_TOP,
  BRICK_VERTS,
  MEDAL_R,
  MEDAL_T,
  MEDAL_Y,
  RIBBON_TIP,
  RIBBON_TOP,
  RIBBON_W,
  CUBE_VERTS,
  STUD_CENTERS,
  STUD_H,
  STUD_R,
  makeRing,
  ribbonBottom,
  rotateEuler,
} from './geometry';
import { GLASS_FLOOR, glassRadius } from './glass';
import type { Item, State } from './game';
import type { Vec3 } from './geometry';
import type { Sprite } from '../SnowballStand/sprites';

// Canvas backing store is this many times the logical WIDTH × HEIGHT, so the
// 3D pieces get real detail while pixel-art sprites stay crisp.
export const RENDER_SCALE = 2;

const CAM_DIST = 6.6;
const FOCAL = 360;
const PITCH = 0.28;
const GLASS_CENTER_X = Math.round(WIDTH * 0.54);
const GLASS_BASE_Y = Math.round(HEIGHT * 0.85);
const COUNTER_Y = HEIGHT - 22;

const RING_SEGMENTS = 36;
const FLAKES = 22;

// Normalized light vector from upper-left-front
const LIGHT_LEN = Math.hypot(-0.45, 0.75, 0.55);
const LIGHT = {
  x: -0.45 / LIGHT_LEN,
  y: 0.75 / LIGHT_LEN,
  z: 0.55 / LIGHT_LEN,
};

type Projected = { sx: number; sy: number; zCam: number; scale: number };
type Flake = { x: number; y: number; speed: number; sway: number };

// Abaku with pupils looking right, toward the glass (dy = -1 looks up-right)
const abakuRows = (dy: number) =>
  ABAKU_ROWS.map((row, r) =>
    r === 6 + dy
      ? [...row].map((ch, c) => (c === 5 || c === 12 ? 'K' : ch)).join('')
      : row,
  );

const bake = ({ palette, rows }: Sprite) => {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!palette[ch]) return;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
};

const paintBackdrop = () => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Winter night sky behind the bar/stand
  const sky = ctx.createLinearGradient(0, 0, 0, COUNTER_Y);
  sky.addColorStop(0, '#16283a');
  sky.addColorStop(1, '#22364b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, COUNTER_Y);

  // Crisp 1px stars
  const stars: [number, number][] = [
    [22, 28],
    [54, 42],
    [90, 22],
    [136, 32],
    [198, 24],
    [238, 38],
    [262, 58],
    [32, 74],
    [252, 92],
  ];
  ctx.fillStyle = '#dbe5ef';
  for (const [sx, sy] of stars) {
    ctx.fillRect(sx, sy, 1, 1);
  }

  // Abakus awning along the top edge
  const awning = bake(AWNING);
  for (let x = 0; x < WIDTH; x += awning.width) {
    ctx.drawImage(awning, x, 0);
  }

  // Wooden Kontoret / LaBamba bar counter across the bottom
  const counter = bake(COUNTER);
  const counterStep = counter.width;
  for (let x = 0; x < WIDTH; x += counterStep) {
    ctx.drawImage(counter, x, COUNTER_Y, counterStep, HEIGHT - COUNTER_Y);
  }

  // Subtle dark trim under the counter top
  ctx.fillStyle = '#1a2028';
  ctx.fillRect(0, COUNTER_Y - 1, WIDTH, 1);

  return canvas;
};

// Outward CCW faces when viewed from outside (+Y is index 4)
const CUBE_FACES: {
  indices: [number, number, number, number];
  normal: Vec3;
  isTop?: boolean;
  isBottom?: boolean;
}[] = [
  { indices: [4, 5, 6, 7], normal: { x: 0, y: 0, z: 1 } }, // +Z
  { indices: [1, 0, 3, 2], normal: { x: 0, y: 0, z: -1 } }, // -Z
  { indices: [5, 1, 2, 6], normal: { x: 1, y: 0, z: 0 } }, // +X
  { indices: [0, 4, 7, 3], normal: { x: -1, y: 0, z: 0 } }, // -X
  { indices: [7, 6, 2, 3], normal: { x: 0, y: 1, z: 0 }, isTop: true }, // +Y
  { indices: [0, 1, 5, 4], normal: { x: 0, y: -1, z: 0 }, isBottom: true }, // -Y
];

// Round LEGO studs: base/top rings on the brick's top face
const STUD_SEGMENTS = 12;
const STUD_RINGS = STUD_CENTERS.map((c) => ({
  center: { x: c.x, y: c.y + STUD_H, z: c.z },
  base: makeRing(STUD_SEGMENTS, STUD_R, c.y, c.x, c.z),
  top: makeRing(STUD_SEGMENTS, STUD_R, c.y + STUD_H, c.x, c.z),
}));

const MEDAL_SEGMENTS = 16;
const METALS = [
  { color: '#efb300', light: '#ffd966', dark: '#a57800' }, // gold
  { color: '#c8d4e0', light: '#f2f2f2', dark: '#8a9bae' }, // silver
  { color: '#c27a3a', light: '#e09a5a', dark: '#7d4a1e' }, // bronze
];

// Ribbon stripes as [x0, x1, kind]: dark edge, committee color, white middle
const RIBBON_STRIPES: [number, number, 'edge' | 'main' | 'white'][] = [
  [-RIBBON_W, -0.4, 'edge'],
  [-0.4, -0.13, 'main'],
  [-0.13, 0.13, 'white'],
  [0.13, 0.4, 'main'],
  [0.4, RIBBON_W, 'edge'],
];

const ribbonBand = (x0: number, x1: number, z: number): Vec3[] => [
  { x: x0, y: RIBBON_TOP, z },
  { x: x1, y: RIBBON_TOP, z },
  { x: x1, y: ribbonBottom(x1), z },
  ...(x0 < 0 && x1 > 0 ? [{ x: 0, y: RIBBON_TIP, z }] : []),
  { x: x0, y: ribbonBottom(x0), z },
];

const medalDisc = (r: number, z: number, cy = MEDAL_Y): Vec3[] =>
  Array.from({ length: MEDAL_SEGMENTS }, (_, i) => {
    const a = (i / MEDAL_SEGMENTS) * Math.PI * 2;
    return { x: Math.cos(a) * r, y: cy + Math.sin(a) * r, z };
  });

const BEER_RING_BOT = makeRing(BEER_SIDES, BEER_R_BODY, BEER_Y_BOT);
const BEER_RING_MID = makeRing(BEER_SIDES, BEER_R_BODY, BEER_Y_MID);
const BEER_RING_FOAM_MID = makeRing(BEER_SIDES, BEER_R_FOAM, BEER_Y_MID);
const BEER_RING_TOP = makeRing(BEER_SIDES, BEER_R_FOAM, BEER_Y_TOP);
const BEER_SIDE_NORMALS: Vec3[] = Array.from({ length: BEER_SIDES }, (_, i) => {
  const a = ((i + 0.5) / BEER_SIDES) * Math.PI * 2;
  return { x: Math.cos(a), y: 0, z: -Math.sin(a) };
});

const faceWinding = (a: Projected, b: Projected, c: Projected) =>
  (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx);

const shadeNdotL = (normal: Vec3, item: Item, yaw: number) => {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(PITCH);
  const sp = Math.sin(PITCH);
  const rn = rotateEuler(normal, item.rx, item.ry, item.rz);
  const wx = rn.x * cy + rn.z * sy;
  const wz = -rn.x * sy + rn.z * cy;
  const wy = rn.y * cp - wz * sp;
  const wzCam = rn.y * sp + wz * cp;
  return wx * LIGHT.x + wy * LIGHT.y + wzCam * LIGHT.z;
};

const fillPoly = (
  ctx: CanvasRenderingContext2D,
  pts: Projected[],
  fill: string,
  stroke?: string,
  lineWidth = 1,
) => {
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].sx, pts[i].sy);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const lerpPt = (a: Projected, b: Projected, t: number) => ({
  sx: a.sx + (b.sx - a.sx) * t,
  sy: a.sy + (b.sy - a.sy) * t,
  zCam: a.zCam,
  scale: a.scale,
});

const bilerpPt = (
  p0: Projected,
  p1: Projected,
  p2: Projected,
  p3: Projected,
  u: number,
  v: number,
) => lerpPt(lerpPt(p0, p1, u), lerpPt(p3, p2, u), v);

export const createRenderer = (
  ctx: CanvasRenderingContext2D,
  reducedMotion: boolean,
) => {
  const backdrop = paintBackdrop();
  const abakuLook = bake({ palette: ABAKU_PALETTE, rows: abakuRows(0) });
  const abakuLookUp = bake({ palette: ABAKU_PALETTE, rows: abakuRows(-1) });
  const flakes: Flake[] = Array.from({ length: FLAKES }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * COUNTER_Y,
    speed: 8 + Math.random() * 12,
    sway: Math.random() * Math.PI * 2,
  }));

  let time = 0;
  // Height the camera orbits around; set per glass at the start of draw()
  let pivotY = 1.26;

  const projectPoint = (
    wx: number,
    wy: number,
    wz: number,
    yaw: number,
  ): Projected => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const rx = wx * cy + wz * sy;
    const rz = -wx * sy + wz * cy;

    const shiftedY = wy - pivotY;
    const cp = Math.cos(PITCH);
    const sp = Math.sin(PITCH);
    const py = shiftedY * cp - rz * sp;
    const pz = shiftedY * sp + rz * cp;

    const zCam = CAM_DIST - pz;
    const scale = FOCAL / Math.max(0.5, zCam);
    const baseOffsetY = (pivotY * FOCAL) / CAM_DIST;

    return {
      sx: GLASS_CENTER_X + rx * scale,
      sy: GLASS_BASE_Y - baseOffsetY - py * scale,
      zCam,
      scale,
    };
  };

  const projectLocal = (item: Item, local: Vec3, yaw: number): Projected => {
    const r = rotateEuler(
      {
        x: local.x * item.halfSize,
        y: local.y * item.halfSize,
        z: local.z * item.halfSize,
      },
      item.rx,
      item.ry,
      item.rz,
    );
    return projectPoint(item.x + r.x, item.y + r.y, item.z + r.z, yaw);
  };

  const ringPoints = (y: number, radius: number, yaw: number) =>
    Array.from({ length: RING_SEGMENTS + 1 }, (_, i) => {
      const a = (i / RING_SEGMENTS) * Math.PI * 2;
      return projectPoint(Math.cos(a) * radius, y, Math.sin(a) * radius, yaw);
    });

  const drawRingSplit = (
    pts: Projected[],
    frontHalf: boolean,
    strokeStyle: string,
    lineWidth: number,
  ) => {
    const center = pts.reduce((acc, p) => acc + p.zCam, 0) / pts.length;
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    let drawing = false;
    for (let i = 0; i < pts.length - 1; i++) {
      const midZ = (pts[i].zCam + pts[i + 1].zCam) * 0.5;
      const isFront = midZ <= center;
      if (isFront === frontHalf) {
        if (!drawing) {
          ctx.moveTo(pts[i].sx, pts[i].sy);
          drawing = true;
        }
        ctx.lineTo(pts[i + 1].sx, pts[i + 1].sy);
      } else {
        drawing = false;
      }
    }
    ctx.stroke();
  };

  // Indices of the screen-leftmost and -rightmost points of a ring
  const extremaIdx = (pts: Projected[]) => {
    let left = 0;
    let right = 0;
    for (let i = 1; i < RING_SEGMENTS; i++) {
      if (pts[i].sx < pts[left].sx) left = i;
      if (pts[i].sx > pts[right].sx) right = i;
    }
    return { left, right };
  };

  // The half of a ring between two indices that lies lower (front) or higher
  // (back) on screen
  const arcBetween = (
    pts: Projected[],
    from: number,
    to: number,
    lower: boolean,
  ) => {
    const forward: Projected[] = [];
    const backward: Projected[] = [];
    for (let i = from; ; i = (i + 1) % RING_SEGMENTS) {
      forward.push(pts[i]);
      if (i === to) break;
    }
    for (let i = from; ; i = (i - 1 + RING_SEGMENTS) % RING_SEGMENTS) {
      backward.push(pts[i]);
      if (i === to) break;
    }
    const meanY = (arc: Projected[]) =>
      arc.reduce((sum, pt) => sum + pt.sy, 0) / arc.length;
    return meanY(forward) > meanY(backward) === lower ? forward : backward;
  };

  const strokeOf = (highlighted: boolean) =>
    highlighted ? '#ffd069' : 'rgba(14, 24, 36, 0.58)';

  const drawLego = (item: Item, yaw: number, highlighted: boolean) => {
    const verts = BRICK_VERTS.map((v) => projectLocal(item, v, yaw));
    const strokeColor = strokeOf(highlighted);
    const lineWidth = highlighted ? 1.4 : 0.9;

    let topVisible = false;

    for (const face of CUBE_FACES) {
      const p0 = verts[face.indices[0]];
      const p1 = verts[face.indices[1]];
      const p2 = verts[face.indices[2]];
      const p3 = verts[face.indices[3]];
      if (faceWinding(p0, p1, p2) >= 0) continue;

      if (face.isTop) topVisible = true;
      const ndotl = shadeNdotL(face.normal, item, yaw);
      const fill =
        ndotl > 0.55 ? item.light : ndotl > 0.12 ? item.color : item.dark;

      fillPoly(ctx, [p0, p1, p2, p3], fill, strokeColor, lineWidth);

      // Hollow underside of the brick
      if (face.isBottom) {
        fillPoly(
          ctx,
          [
            bilerpPt(p0, p1, p2, p3, 0.14, 0.14),
            bilerpPt(p0, p1, p2, p3, 0.86, 0.14),
            bilerpPt(p0, p1, p2, p3, 0.86, 0.86),
            bilerpPt(p0, p1, p2, p3, 0.14, 0.86),
          ],
          item.dark,
          'rgba(14, 24, 36, 0.4)',
          0.6,
        );
      }
    }

    if (!topVisible) return;

    const studs = STUD_RINGS.map((ring) => ({
      base: ring.base.map((v) => projectLocal(item, v, yaw)),
      top: ring.top.map((v) => projectLocal(item, v, yaw)),
      depth: projectLocal(item, ring.center, yaw).zCam,
    })).sort((a, b) => b.depth - a.depth);

    for (const { base, top } of studs) {
      for (let i = 0; i < STUD_SEGMENTS; i++) {
        const next = (i + 1) % STUD_SEGMENTS;
        const quad = [base[i], base[next], top[next], top[i]];
        if (faceWinding(quad[0], quad[1], quad[2]) >= 0) continue;
        // Stroke in the fill color hides hairline seams between segments
        fillPoly(ctx, quad, item.color, item.color, 0.6);
      }
      fillPoly(ctx, top, item.light, strokeColor, 0.6);
    }
  };

  const drawAbakule = (item: Item, yaw: number, highlighted: boolean) => {
    const center = projectPoint(item.x, item.y, item.z, yaw);
    const rPx = Math.max(3, item.halfSize * center.scale);
    const cap = projectLocal(item, { x: 0, y: 1.02, z: 0 }, yaw);
    const loop = projectLocal(item, { x: 0, y: 1.26, z: 0 }, yaw);
    const capInFront = cap.zCam <= center.zCam + item.halfSize * 0.25;

    const drawCap = () => {
      const capColor = item.accent ?? '#ffd069';
      ctx.strokeStyle = 'rgba(14, 24, 36, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cap.sx, cap.sy);
      ctx.lineTo(loop.sx, loop.sy);
      ctx.stroke();

      ctx.fillStyle = capColor;
      ctx.beginPath();
      ctx.arc(cap.sx, cap.sy, Math.max(1.8, rPx * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    if (!capInFront) drawCap();

    // Dark base sphere
    ctx.fillStyle = item.dark;
    ctx.beginPath();
    ctx.arc(center.sx, center.sy, rPx, 0, Math.PI * 2);
    ctx.fill();

    // Main midtone shifted toward upper-left light
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(
      center.sx - rPx * 0.1,
      center.sy - rPx * 0.1,
      rPx * 0.86,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Cel highlight
    ctx.fillStyle = item.light;
    ctx.beginPath();
    ctx.arc(
      center.sx - rPx * 0.28,
      center.sy - rPx * 0.28,
      rPx * 0.45,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Crisp specular glint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(
      center.sx - rPx * 0.36,
      center.sy - rPx * 0.36,
      Math.max(1.2, rPx * 0.16),
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Outer outline
    ctx.strokeStyle = highlighted ? '#ffd069' : 'rgba(14, 24, 36, 0.6)';
    ctx.lineWidth = highlighted ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(center.sx, center.sy, rPx, 0, Math.PI * 2);
    ctx.stroke();

    if (capInFront) drawCap();
  };

  const drawBeer = (item: Item, yaw: number, highlighted: boolean) => {
    const center = projectPoint(item.x, item.y, item.z, yaw);
    const bot = BEER_RING_BOT.map((v) => projectLocal(item, v, yaw));
    const mid = BEER_RING_MID.map((v) => projectLocal(item, v, yaw));
    const foamMid = BEER_RING_FOAM_MID.map((v) => projectLocal(item, v, yaw));
    const top = BEER_RING_TOP.map((v) => projectLocal(item, v, yaw));
    const handle = BEER_HANDLE_PTS.map((v) => projectLocal(item, v, yaw));
    const handleMidZ = (handle[1].zCam + handle[2].zCam) * 0.5;
    const strokeColor = strokeOf(highlighted);
    const lineWidth = highlighted ? 1.3 : 0.85;
    const foamColor = item.accent ?? '#f8f8f8';

    const drawHandle = () => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = highlighted ? '#ffd069' : 'rgba(14, 24, 36, 0.72)';
      ctx.lineWidth = Math.max(2.6, item.halfSize * center.scale * 0.3);
      ctx.beginPath();
      ctx.moveTo(handle[0].sx, handle[0].sy);
      ctx.lineTo(handle[1].sx, handle[1].sy);
      ctx.lineTo(handle[2].sx, handle[2].sy);
      ctx.lineTo(handle[3].sx, handle[3].sy);
      ctx.stroke();

      ctx.strokeStyle = '#dbe5ef';
      ctx.lineWidth = Math.max(1.2, item.halfSize * center.scale * 0.14);
      ctx.stroke();
    };

    if (handleMidZ > center.zCam) drawHandle();

    // Bottom glass cap
    if (faceWinding(bot[5], bot[4], bot[3]) < 0) {
      fillPoly(
        ctx,
        [bot[5], bot[4], bot[3], bot[2], bot[1], bot[0]],
        item.dark,
        strokeColor,
        lineWidth,
      );
    }

    // Amber beer side quads
    for (let i = 0; i < BEER_SIDES; i++) {
      const next = (i + 1) % BEER_SIDES;
      const p0 = bot[i];
      const p1 = bot[next];
      const p2 = mid[next];
      const p3 = mid[i];
      if (faceWinding(p0, p1, p2) >= 0) continue;

      const ndotl = shadeNdotL(BEER_SIDE_NORMALS[i], item, yaw);
      const fill =
        ndotl > 0.55 ? item.light : ndotl > 0.12 ? item.color : item.dark;
      fillPoly(ctx, [p0, p1, p2, p3], fill, strokeColor, lineWidth);
    }

    // Creamy foam collar side quads
    for (let i = 0; i < BEER_SIDES; i++) {
      const next = (i + 1) % BEER_SIDES;
      const p0 = foamMid[i];
      const p1 = foamMid[next];
      const p2 = top[next];
      const p3 = top[i];
      if (faceWinding(p0, p1, p2) >= 0) continue;

      const ndotl = shadeNdotL(BEER_SIDE_NORMALS[i], item, yaw);
      const fill = ndotl > 0.2 ? foamColor : '#dbe5ef';
      fillPoly(ctx, [p0, p1, p2, p3], fill, strokeColor, lineWidth);
    }

    // Top foam cap
    if (faceWinding(top[0], top[1], top[2]) < 0) {
      fillPoly(ctx, top, '#ffffff', strokeColor, lineWidth);
    }

    if (handleMidZ <= center.zCam) drawHandle();
  };

  const drawMedal = (item: Item, yaw: number, highlighted: boolean) => {
    const strokeColor = strokeOf(highlighted);
    const lineWidth = highlighted ? 1.4 : 0.8;
    const metal = METALS[item.id % METALS.length];
    const project = (pts: Vec3[]) => pts.map((v) => projectLocal(item, v, yaw));

    // Which side of the flat medal faces the camera
    const frontZ = projectLocal(item, { x: 0, y: 0, z: MEDAL_T }, yaw).zCam;
    const backZ = projectLocal(item, { x: 0, y: 0, z: -MEDAL_T }, yaw).zCam;
    const front = frontZ <= backZ;
    const z = front ? MEDAL_T : -MEDAL_T;
    const lit = shadeNdotL({ x: 0, y: 0, z: front ? 1 : -1 }, item, yaw) > 0.1;

    // Medal thickness: the far face peeks out as a darker rim
    fillPoly(ctx, project(medalDisc(MEDAL_R, -z)), metal.dark);

    // Striped ribbon (plain dark on the back)
    for (const [x0, x1, kind] of RIBBON_STRIPES) {
      const fill = !front
        ? item.dark
        : kind === 'edge'
          ? item.dark
          : kind === 'white'
            ? lit
              ? '#f2f2f2'
              : '#bdbdbd'
            : lit
              ? item.color
              : item.dark;
      fillPoly(ctx, project(ribbonBand(x0, x1, z)), fill, fill, 0.4);
    }
    fillPoly(
      ctx,
      project(ribbonBand(-RIBBON_W, RIBBON_W, z)),
      'rgba(0, 0, 0, 0)',
      strokeColor,
      lineWidth,
    );

    // Ring that holds the medal
    fillPoly(
      ctx,
      project(medalDisc(0.09, z, RIBBON_TIP - 0.08)),
      metal.light,
      metal.dark,
      0.6,
    );

    // Medal face with an embossed inner ring and a glint
    fillPoly(
      ctx,
      project(medalDisc(MEDAL_R, z)),
      lit ? metal.color : metal.dark,
      strokeColor,
      lineWidth,
    );
    fillPoly(
      ctx,
      project(medalDisc(MEDAL_R * 0.68, z)),
      lit ? metal.light : metal.color,
      metal.dark,
      0.6,
    );
    if (front) {
      const glint = projectLocal(
        item,
        { x: -0.14, y: MEDAL_Y + 0.14, z },
        yaw,
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(
        glint.sx,
        glint.sy,
        Math.max(0.7, item.halfSize * glint.scale * 0.09),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  };

  const drawGift = (item: Item, yaw: number, highlighted: boolean) => {
    const verts = CUBE_VERTS.map((v) => projectLocal(item, v, yaw));
    const strokeColor = strokeOf(highlighted);
    const lineWidth = highlighted ? 1.4 : 0.9;
    const ribbon = item.accent ?? '#ffd069';

    let topVisible = false;

    for (const face of CUBE_FACES) {
      const p0 = verts[face.indices[0]];
      const p1 = verts[face.indices[1]];
      const p2 = verts[face.indices[2]];
      const p3 = verts[face.indices[3]];
      if (faceWinding(p0, p1, p2) >= 0) continue;

      if (face.isTop) topVisible = true;
      const ndotl = shadeNdotL(face.normal, item, yaw);
      const fill =
        ndotl > 0.55 ? item.light : ndotl > 0.12 ? item.color : item.dark;

      fillPoly(ctx, [p0, p1, p2, p3], fill, strokeColor, lineWidth);

      // Crossed gift ribbon bands
      const uBand = [
        bilerpPt(p0, p1, p2, p3, 0.36, 0),
        bilerpPt(p0, p1, p2, p3, 0.64, 0),
        bilerpPt(p0, p1, p2, p3, 0.64, 1),
        bilerpPt(p0, p1, p2, p3, 0.36, 1),
      ];
      const vBand = [
        bilerpPt(p0, p1, p2, p3, 0, 0.36),
        bilerpPt(p0, p1, p2, p3, 1, 0.36),
        bilerpPt(p0, p1, p2, p3, 1, 0.64),
        bilerpPt(p0, p1, p2, p3, 0, 0.64),
      ];
      fillPoly(ctx, uBand, ribbon);
      fillPoly(ctx, vBand, ribbon);

      // Re-stroke outer face edge so ribbon ends sit cleanly inside border
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.closePath();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    if (topVisible) {
      const bowLeft = projectLocal(item, { x: -0.35, y: 1.15, z: 0 }, yaw);
      const bowRight = projectLocal(item, { x: 0.35, y: 1.15, z: 0 }, yaw);
      const bowCenter = projectLocal(item, { x: 0, y: 1.06, z: 0 }, yaw);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 0.8;
      ctx.fillStyle = ribbon;
      for (const loopPt of [bowLeft, bowRight]) {
        ctx.beginPath();
        ctx.arc(
          loopPt.sx,
          loopPt.sy,
          Math.max(1.6, item.halfSize * loopPt.scale * 0.25),
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(
        bowCenter.sx,
        bowCenter.sy,
        Math.max(1.4, item.halfSize * bowCenter.scale * 0.2),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
    }
  };

  const drawItem = (item: Item, yaw: number, highlighted: boolean) => {
    switch (item.shape) {
      case 'lego':
        drawLego(item, yaw, highlighted);
        break;
      case 'abakule':
        drawAbakule(item, yaw, highlighted);
        break;
      case 'beer':
        drawBeer(item, yaw, highlighted);
        break;
      case 'medal':
        drawMedal(item, yaw, highlighted);
        break;
      case 'gift':
        drawGift(item, yaw, highlighted);
        break;
    }
  };

  const draw = (state: State, dt: number) => {
    time += dt;
    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(backdrop, 0, 0);

    const round = ROUNDS[state.roundIndex];

    // Subtle snow in night sky
    if (!reducedMotion) {
      ctx.fillStyle = 'rgba(243, 247, 251, 0.65)';
      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        if (flake.y > COUNTER_Y - 2) {
          flake.y = 12;
          flake.x = Math.random() * WIDTH;
        }
        const fx = Math.round(flake.x + Math.sin(time * 1.4 + flake.sway) * 2);
        const fy = Math.round(flake.y);
        ctx.fillRect(fx, fy, 1, 1);
      }
    }

    // Abaku mascot standing on the left bar counter
    const happyHop =
      state.phase === 'reveal' &&
      state.lastResult &&
      state.lastResult.accuracy >= 80 &&
      !reducedMotion
        ? Math.abs(Math.sin(time * 7)) * 4
        : 0;
    const watchingDrop = state.items.some(
      (c) => c.spawned && c.y > state.glass.height,
    );
    ctx.drawImage(
      watchingDrop ? abakuLookUp : abakuLook,
      10,
      Math.round(COUNTER_Y - 30 - happyHop),
      32,
      32,
    );

    const { yaw, glass } = state;
    pivotY = glass.height * 0.45;

    const rings = glass.profile.map((pt) => ringPoints(pt.y, pt.r, yaw));
    const bottomRim = rings[0];
    const topRim = rings[rings.length - 1];
    const thickBottom = ringPoints(
      GLASS_FLOOR,
      glassRadius(glass, GLASS_FLOOR) + 0.015,
      yaw,
    );
    const sides = rings.map(extremaIdx);
    const leftSide = rings.map((ring, i) => ring[sides[i].left]);
    const rightSide = rings.map((ring, i) => ring[sides[i].right]);
    const bottomExt = sides[0];
    const topExt = sides[sides.length - 1];

    // 1. Glass back pass + counter contact shadow
    const baseCenter = projectPoint(0, 0, 0, yaw);
    ctx.fillStyle = 'rgba(10, 18, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      baseCenter.sx,
      baseCenter.sy + 3,
      Math.abs(rightSide[0].sx - leftSide[0].sx) * 0.52,
      8,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Tinted body: down the left side, along the front of the base, up the
    // right side and back along the far half of the rim
    const outline = [
      ...[...leftSide].reverse(),
      ...arcBetween(bottomRim, bottomExt.left, bottomExt.right, true),
      ...rightSide,
      ...arcBetween(topRim, topExt.right, topExt.left, false),
    ];
    ctx.fillStyle = round.glassTint;
    ctx.beginPath();
    ctx.moveTo(outline[0].sx, outline[0].sy);
    for (const pt of outline) ctx.lineTo(pt.sx, pt.sy);
    ctx.closePath();
    ctx.fill();

    drawRingSplit(bottomRim, false, 'rgba(191, 232, 250, 0.34)', 1.2);
    drawRingSplit(topRim, false, 'rgba(191, 232, 250, 0.42)', 1.2);

    // 2. Depth-sorted spawned items
    const spawnedWithDepth = state.items
      .filter((c) => c.spawned)
      .map((c) => ({
        item: c,
        depth: projectPoint(c.x, c.y, c.z, yaw).zCam,
      }))
      .sort((a, b) => b.depth - a.depth);

    const highlightedLimit =
      state.phase === 'reveal'
        ? Math.ceil(state.revealProgress * state.targetCount)
        : -1;

    for (const { item } of spawnedWithDepth) {
      drawItem(item, yaw, item.id < highlightedLimit);
    }

    // 3. Glass front pass (walls, thick glass base, specular streak, round etching)
    ctx.strokeStyle = 'rgba(215, 238, 252, 0.62)';
    ctx.lineWidth = 1.4;
    for (const side of [leftSide, rightSide]) {
      ctx.beginPath();
      ctx.moveTo(side[0].sx, side[0].sy);
      for (const pt of side) ctx.lineTo(pt.sx, pt.sy);
      ctx.stroke();
    }

    // Left glass highlight strip, following the glass curve
    const streak: { y: number; x0: number; x1: number }[] = [];
    const streakSteps = 10;
    for (let i = 0; i <= streakSteps; i++) {
      const y = GLASS_FLOOR + 0.2 + ((glass.height - 0.45) * i) / streakSteps;
      const ring = ringPoints(y, glassRadius(glass, y), yaw);
      const ext = extremaIdx(ring);
      const left = ring[ext.left];
      const width = ring[ext.right].sx - left.sx;
      streak.push({
        y: left.sy,
        x0: left.sx + width * 0.06,
        x1: left.sx + width * 0.1,
      });
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    streak.forEach((pt, i) =>
      i === 0 ? ctx.moveTo(pt.x0, pt.y) : ctx.lineTo(pt.x0, pt.y),
    );
    for (const pt of [...streak].reverse()) ctx.lineTo(pt.x1, pt.y);
    ctx.closePath();
    ctx.fill();

    drawRingSplit(thickBottom, true, 'rgba(191, 232, 250, 0.32)', 1);
    drawRingSplit(bottomRim, true, 'rgba(215, 238, 252, 0.68)', 1.4);
    drawRingSplit(topRim, true, 'rgba(235, 248, 255, 0.82)', 1.5);

    // Subtle frosted etching on glass front
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(round.glassLabel, baseCenter.sx, baseCenter.sy - 12);
    ctx.restore();

    // 4. Subtle in-canvas HUD hints
    if (
      state.phase === 'playing' &&
      !state.hasDragged &&
      state.roundIndex === 0
    ) {
      ctx.save();
      ctx.fillStyle = 'rgba(248, 248, 248, 0.72)';
      ctx.font = 'bold 7px "Courier New", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('◄ dra for å snu ►', WIDTH - 8, 28);
      ctx.restore();
    }

    if (state.phase === 'reveal') {
      const shownCount = Math.min(
        state.targetCount,
        Math.ceil(state.revealProgress * state.targetCount),
      );
      ctx.save();
      ctx.fillStyle = '#1a2028';
      ctx.fillRect(WIDTH - 78, 20, 70, 16);
      ctx.strokeStyle = '#ffd069';
      ctx.lineWidth = 1;
      ctx.strokeRect(WIDTH - 78, 20, 70, 16);
      ctx.fillStyle = '#ffd069';
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`FASIT: ${shownCount}`, WIDTH - 43, 31);
      ctx.restore();
    }
  };

  return { draw };
};
