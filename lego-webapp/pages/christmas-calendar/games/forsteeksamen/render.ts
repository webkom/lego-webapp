import { mulberry } from '../engine/math';
import { abakuSprite, mechaLive, mechaWreck, trimOf, tree } from './sprites';
import { EXAM_SEAT, MECHA, clockText } from './state';
import type { PlaceId, Scene } from './scenes';
import type { Hat } from './sprites';
import type { Game } from './state';
import type { Vec } from '../engine/math';

const PX = 16;
const ME = '#d1201b';

const PALETTE: Record<
  PlaceId,
  { wall: string; face: string; floor: [string, string] }
> = {
  hybel: { wall: '#c9b79c', face: '#9c8a70', floor: ['#b98b5a', '#a87a4b'] },
  ute: { wall: '#2e6b4a', face: '#245a3d', floor: ['#eef3fa', '#d5e0ee'] },
  realfag: { wall: '#b0bec5', face: '#78909c', floor: ['#cfd3c8', '#c2c7ba'] },
  a3: { wall: '#b0bec5', face: '#78909c', floor: ['#7f95b5', '#7489a8'] },
  kantina: { wall: '#d7ccc8', face: '#a1887f', floor: ['#e7d3b1', '#d8c09a'] },
  abakus: { wall: '#e0c9c9', face: '#a77b7b', floor: ['#8e3b3b', '#7e3030'] },
  byen: { wall: '#4a2c4f', face: '#2e1a31', floor: ['#5d4037', '#4e342e'] },
  sluppenUte: {
    wall: '#2e6b4a',
    face: '#245a3d',
    floor: ['#eef3fa', '#d5e0ee'],
  },
  lobby: { wall: '#cfd8dc', face: '#90a4ae', floor: ['#e6e1d6', '#d9d3c6'] },
  sluppen: { wall: '#cfd8dc', face: '#90a4ae', floor: ['#dfe3e6', '#d3d8dc'] },
  skogen: { wall: '#2e6b4a', face: '#245a3d', floor: ['#e6edf5', '#cdd8e6'] },
};

const BUILDINGS: Record<
  string,
  { wall: string; window: string; roof: string; name: string }
> = {
  M: {
    wall: '#9c5440',
    window: '#ffe082',
    roof: '#5d4037',
    name: 'Moholt studentby',
  },
  R: {
    wall: '#a8adb0',
    window: '#81d4fa',
    roof: '#607d8b',
    name: 'Realfagbygget',
  },
  S: {
    wall: '#546e7a',
    window: '#80cbc4',
    roof: '#37474f',
    name: 'Sluppen eksamenslokaler',
  },
};

const box = (
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

const cache = new Map<string, HTMLCanvasElement>();

const background = (g: Game) => {
  const s = g.scene;
  const examOn = s.id === 'sluppen' && !!g.exam;
  const key = `${s.id}:${g.d.day}:${s.id === 'a3' ? g.d.seats.join('') : ''}:${examOn}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const w = s.rows[0].length;
  const h = s.rows.length;
  const canvas = document.createElement('canvas');
  canvas.width = w * PX;
  canvas.height = h * PX;
  const c = canvas.getContext('2d')!;
  const p = PALETTE[s.id];
  const rand = mulberry(g.d.seed + g.d.day + w);
  const at = (x: number, y: number) => s.rows[y]?.[x] ?? '#';
  const trees: Vec[] = [];

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x * PX;
      const py = y * PX;
      const ch = at(x, y);
      if (s.floor === 'wood' || s.floor === 'dance') {
        box(c, p.floor[0], px, py, PX, PX);
        box(c, p.floor[1], px, py + (x % 2 ? 7 : 3), PX, 1);
        box(c, p.floor[1], px + ((y * 5) % 13), py, 1, 4);
      } else if (s.floor === 'tile') {
        box(c, (x + y) % 2 ? p.floor[0] : p.floor[1], px, py, PX, PX);
      } else {
        box(c, p.floor[0], px, py, PX, PX);
        if (rand() < 0.5)
          box(
            c,
            p.floor[1],
            px + Math.floor(rand() * 14),
            py + Math.floor(rand() * 14),
            2,
            2,
          );
      }
      if (ch === '#' || ch === 'w' || ch === 'T') {
        box(c, p.wall, px, py, PX, PX);
        if (!'#w'.includes(at(x, y + 1))) box(c, p.face, px, py + 10, PX, 6);
        if (ch === 'w') {
          box(c, '#9fd3f5', px + 2, py + 2, 12, 8);
          box(c, '#ffffff', px + 2, py + 7, 12, 3);
          box(c, p.face, px + 7, py + 2, 2, 8);
        }
        if (ch === 'T') {
          box(c, '#5d4037', px + 1, py + 1, 14, 14);
          box(c, '#eceff1', px + 4, py + 4, 8, 5);
          c.fillStyle = '#263238';
          c.font = 'bold 5px monospace';
          c.fillText('WC', px + 4, py + 8);
        }
      }
      if (ch === ',') {
        box(c, '#5f6670', px, py, PX, PX);
        if (at(x, y - 1) !== ',') box(c, '#cfd8dc', px, py, PX, 2);
        if (at(x, y + 1) !== ',') box(c, '#cfd8dc', px, py + 14, PX, 2);
        if (at(x, y + 1) === ',' && x % 3)
          box(c, '#f5f5f5', px + 2, py + 15, 10, 2);
      }
      if (ch === '_') {
        box(c, '#d8b45a', px, py, PX, PX);
        box(c, '#b8902f', px + 3, py + 3, 10, 10);
      }
      if (ch === '~') box(c, '#1b1b22', px, py, PX, PX);
      if (ch === 'D') {
        if (s.outdoors) {
          const b =
            BUILDINGS[at(x - 1, y)] ?? BUILDINGS[at(x + 1, y)] ?? BUILDINGS.R;
          box(c, b.wall, px, py, PX, PX);
          box(c, '#3e2723', px + 1, py + 2, 14, 14);
          box(c, '#ffe9a8', px + 3, py + 4, 10, 5);
          box(c, '#8d8d8d', px - 2, py + 14, PX + 4, 2);
        } else {
          box(c, '#4a4f57', px, py + 1, PX, 14);
          box(c, '#6b717b', px + 2, py + 3, PX - 4, 10);
        }
      }
      const b = BUILDINGS[ch];
      if (b) {
        box(c, b.wall, px, py, PX, PX);
        if (at(x, y - 1) !== ch) {
          box(c, b.roof, px, py, PX, 5);
          box(c, '#f4f8ff', px, py, PX, 3);
        } else if (at(x, y + 1) === ch) {
          box(c, '#37474f', px + 3, py + 4, 10, 8);
          box(c, (x * 3 + y) % 4 ? b.window : '#455a64', px + 4, py + 5, 8, 6);
        } else box(c, shadeWall(b.wall), px, py + 10, PX, 6);
      }
      if (ch === '*') trees.push({ x: px, y: py });
      if (ch === 'l') {
        box(c, '#37474f', px + 7, py + 2, 2, 14);
        box(c, '#263238', px + 5, py, 6, 3);
        box(c, '#fff59d', px + 6, py + 2, 4, 2);
      }
      if (ch === 'u') {
        box(c, '#455a64', px, py, PX, 3);
        box(c, 'rgba(179, 229, 252, 0.7)', px, py + 3, PX, 9);
        if (at(x - 1, y) !== 'u') box(c, '#455a64', px, py, 2, 16);
        if (at(x + 1, y) !== 'u') {
          box(c, '#455a64', px + 14, py, 2, 16);
          box(c, '#ffd54f', px + 10, py - 6, 6, 6);
          box(c, '#263238', px + 11, py - 4, 4, 2);
        }
        box(c, '#6d4c41', px + 1, py + 10, 14, 3);
      }
      if (ch === 'b') {
        box(c, '#eceff1', px, py, PX, PX);
        box(c, '#1e6fd9', px, py + (at(x, y - 1) === 'b' ? 0 : 6), PX, 10);
        if (at(x - 1, y) !== 'b') box(c, '#ffffff', px + 2, py + 1, 10, 5);
      }
      if (ch === 'n' || ch === 'i') {
        box(c, '#8d6e63', px + 1, py + 2, 14, 13);
        if (ch === 'n') {
          box(c, '#263238', px + 4, py + 4, 9, 5);
          box(c, '#ff5252', px + 5, py + 5, 7, 3);
        } else {
          box(c, '#6d4c41', px + 2, py + 6, 12, 1);
          box(c, '#6d4c41', px + 2, py + 10, 12, 1);
          box(c, '#d7ccc8', px + 7, py + 3, 2, 2);
        }
      }
      if (ch === 'f') {
        box(c, '#eceff1', px, py, PX, PX);
        box(c, '#b0bec5', px, py + 6, PX, 1);
        if (at(x + 1, y) === 'f') box(c, '#90a4ae', px + 13, py + 2, 2, 3);
      }
      if (ch === 'd') {
        const exam = s.id === 'sluppen';
        box(
          c,
          exam ? '#b0a58f' : s.id === 'a3' ? '#cfd8dc' : '#8d6e63',
          px,
          py + 2,
          PX,
          13,
        );
        box(
          c,
          exam ? '#c8bea8' : s.id === 'a3' ? '#eceff1' : '#a1887f',
          px,
          py + 2,
          PX,
          3,
        );
        if (exam || rand() < 0.45) {
          box(c, '#37474f', px + 3, py + 5, 10, 7);
          box(c, exam ? '#4fc3f7' : '#80deea', px + 4, py + 6, 8, 5);
        } else if (rand() < 0.5) {
          box(
            c,
            ['#c62828', '#1565c0', '#2e7d32'][Math.floor(rand() * 3)],
            px + 4,
            py + 6,
            7,
            6,
          );
        }
      }
      if (ch === 's') {
        box(c, '#455a64', px + 4, py + 4, 8, 7);
        box(c, '#37474f', px + 4, py + 2, 8, 3);
      }
      if (ch === 'k') {
        box(c, '#8d6e63', px, py + 2, PX, 13);
        box(c, '#bcaaa4', px, py + 2, PX, 3);
        if (x % 2)
          box(
            c,
            ['#ffcc80', '#a5d6a7', '#ef9a9a'][x % 3],
            px + 3,
            py + 6,
            10,
            5,
          );
      }
      if (ch === 't') {
        box(c, '#a1887f', px, py, PX, PX);
        box(c, '#bcaaa4', px, py, PX, 2);
        if ((x + y) % 2) box(c, '#fafafa', px + 4, py + 5, 6, 5);
      }
      if (ch === 'm') {
        box(c, at(x - 1, y) === 'm' ? '#1565c0' : '#c62828', px, py, PX, PX);
        box(c, '#e3f2fd', px + 3, py + 3, 10, 8);
        for (let i = 0; i < 3; i++)
          box(
            c,
            ['#ffd54f', '#66bb6a', '#ef5350'][i],
            px + 4 + i * 3,
            py + 5,
            2,
            4,
          );
      }
      if (ch === 'p') {
        box(c, '#eceff1', px + 1, py + 3, 14, 11);
        box(c, '#90a4ae', px + 3, py + 5, 10, 3);
        box(c, '#ffffff', px + 4, py + 1, 8, 4);
      }
      if (ch === 'h') {
        box(c, '#6d4c41', px, py + 2, PX, 13);
        for (let i = 0; i < 3; i++)
          box(c, '#263238', px + 2 + i * 5, py + 5, 3, 6);
      }
      if (ch === 'B') {
        box(c, '#3e2723', px, py + 2, PX, 13);
        box(c, '#6d4c41', px, py + 2, PX, 3);
        if (x % 2) box(c, '#81c784', px + 6, py - 2, 3, 6);
      }
      if (ch === 'K') {
        box(c, '#546e7a', px + 3, py + 3, 10, 12);
        box(c, '#78909c', px + 2, py + 2, 12, 3);
        box(c, '#455a64', px + 5, py + 7, 1, 6);
        box(c, '#455a64', px + 10, py + 7, 1, 6);
        box(c, '#e8c07a', px + 6, py, 5, 3);
      }
      if (ch === 'N') {
        box(c, '#6d4c41', px, py + 1, PX, 14);
        box(c, '#c8a27a', px + 1, py + 2, 14, 12);
        box(c, ['#fff59d', '#ffffff', '#f8bbd0'][x % 3], px + 2, py + 3, 5, 6);
        box(c, ['#ffffff', '#b3e5fc', '#fff59d'][x % 3], px + 8, py + 6, 6, 5);
        box(c, '#e53935', px + 4, py + 3, 1, 1);
      }
      if (ch === 'e') {
        box(c, '#795548', px, py + 5, PX, 3);
        box(c, '#795548', px, py + 9, PX, 3);
        box(c, '#4e342e', px + 2, py + 12, 2, 3);
        box(c, '#4e342e', px + 12, py + 12, 2, 3);
      }
      if (ch === 'P') {
        box(c, '#8d6e63', px + 4, py + 10, 8, 6);
        box(c, '#388e3c', px + 2, py + 1, 12, 10);
        box(c, '#66bb6a', px + 5, py + 3, 4, 4);
      }
      if (ch === 'o') {
        box(c, '#5e35b1', px, py + 1, PX, 14);
        box(c, '#7e57c2', px + 1, py + 5, 14, 9);
        if (at(x + 1, y) === 'o') box(c, '#4527a0', px + 15, py + 5, 1, 9);
      }
      if (ch === 'c') {
        box(c, '#424242', px + 1, py + 1, 14, 14);
        box(c, '#212121', px + 3, py + 3, 10, 5);
        box(c, '#ff5252', px + 11, py + 4, 1, 1);
        box(c, '#fafafa', px + 6, py + 10, 4, 4);
      }
      if (ch === 'a') {
        box(c, '#1a237e', px + 1, py, 14, PX);
        box(c, '#000000', px + 3, py + 2, 10, 7);
        box(c, ['#76ff03', '#ff4081'][x % 2], px + 5, py + 4, 4, 3);
        box(c, '#ffeb3b', px + 4, py + 11, 2, 2);
        box(c, '#f44336', px + 9, py + 11, 3, 2);
      }
      if (ch === 'y') {
        box(c, '#1b5e20', px, py + 1, PX, 14);
        if (at(x, y - 1) !== 'y') box(c, '#ffffff', px, py + 1, PX, 1);
        if (at(x, y + 1) !== 'y') box(c, '#ffffff', px, py + 14, PX, 1);
        if (at(x - 1, y) === 'y' && at(x + 1, y) === 'y')
          box(c, '#eceff1', px + 7, py, 2, PX);
      }
    }

  trees.forEach((t) => c.drawImage(tree(), t.x, t.y - 4, PX, PX + 4));

  if (examOn)
    s.objects
      .filter(
        (o) =>
          o.kind === 'examSeat' &&
          ![EXAM_SEAT, 16, 18].includes(Number(o.id.slice(4))),
      )
      .forEach((o, i) => {
        const look = {
          color: [
            '#1e6fd9',
            '#3c9a3c',
            '#8e44ad',
            '#e67e22',
            '#16a085',
            '#ec407a',
            '#607d8b',
          ][i % 7],
          hat: 'none' as Hat,
          trim: trimOf(i + 90),
          dx: 0,
          dy: -1,
        };
        c.drawImage(abakuSprite(look), o.x * PX - 8, o.y * PX - 10, 16, 16);
      });
  cache.set(key, canvas);
  return canvas;
};

const shadeWall = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.75);
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
};

const PARTY: {
  look: { color: string; hat: Hat; trim: string };
  spell: string;
}[] = [
  {
    look: { color: '#455a64', hat: 'crown', trim: '#ffd54f' },
    spell: '#cfd8dc',
  },
  {
    look: { color: '#3c9a3c', hat: 'antlers', trim: '#f2f2f2' },
    spell: '#81c784',
  },
  {
    look: { color: '#1e6fd9', hat: 'earmuffs', trim: '#f2f2f2' },
    spell: '#64b5f6',
  },
  {
    look: { color: '#e67e22', hat: 'santa', trim: '#f2f2f2' },
    spell: '#ffb74d',
  },
  {
    look: { color: '#8e44ad', hat: 'beanie', trim: '#f2f2f2' },
    spell: '#ba68c8',
  },
];

const PARTY_POS = (i: number, now: number) => {
  const a = (i / PARTY.length) * Math.PI * 2 + Math.sin(now * 0.8 + i) * 0.25;
  return {
    x: MECHA.x + Math.cos(a) * 3.3,
    y: MECHA.y + Math.sin(a) * 2.3 - 0.6,
  };
};

const SHOUTS = [
  'Mecha-Abakua: Laserfeiing! Hopp over strålen!',
  '«Healer, jeg trenger heal NÅ!»',
  'Mecha-Abakua: Reaktoren overopphetes! Spre dere!',
  '«Hvem er den kua i nissehua?!»',
  '«Ikke stå i laseren!»',
];

type Anim = { x: number; y: number; moving: number };
const anims = new Map<string, Anim>();

const person = (
  c: CanvasRenderingContext2D,
  id: string,
  pos: Vec,
  look: { color: string; hat: Hat; trim: string },
  face: Vec,
  now: number,
  dt: number,
) => {
  const a = anims.get(id) ?? { x: pos.x, y: pos.y, moving: 0 };
  const step = Math.hypot(pos.x - a.x, pos.y - a.y);
  a.moving =
    step > 0.003
      ? Math.min(1, a.moving + dt * 8)
      : Math.max(0, a.moving - dt * 5);
  a.x = pos.x;
  a.y = pos.y;
  anims.set(id, a);
  const phase = (id.length % 7) * 0.9 + (pos.x % 3);
  let lift = 0;
  let sy: number;
  if (a.moving > 0) {
    const hop = Math.abs(Math.sin(now * 11 + phase));
    lift = hop * 1.6 * a.moving;
    sy = 1 - (1 - hop) * 0.07 * a.moving;
  } else sy = 1 + Math.sin(now * 2.5 + phase) * 0.025;
  const sx = 2 - sy;
  const x = pos.x * PX;
  const feet = pos.y * PX + 6;
  c.fillStyle = 'rgba(20, 20, 30, 0.25)';
  c.beginPath();
  c.ellipse(Math.round(x), Math.round(feet), 5, 1.6, 0, 0, Math.PI * 2);
  c.fill();
  const sprite = abakuSprite({
    ...look,
    dx: Math.abs(face.x) > 0.4 ? Math.sign(face.x) : 0,
    dy: Math.abs(face.y) > 0.4 ? Math.sign(face.y) : 0,
  });
  const w = 16 * sx;
  const h = 16 * sy;
  c.drawImage(
    sprite,
    Math.round(x - w / 2),
    Math.round(feet - lift - h),
    Math.round(w),
    Math.round(h),
  );
};

const darkness = (clock: number) => {
  const h = (clock % 1440) / 60;
  if (h < 8 || h > 15.5) return 1;
  if (h < 10) return (10 - h) / 2;
  if (h > 13.5) return (h - 13.5) / 2;
  return 0;
};

export type View = { scale: number; ox: number; oy: number };

export const draw = (
  canvas: HTMLCanvasElement,
  g: Game,
  now: number,
  dt: number,
): View => {
  const c = canvas.getContext('2d')!;
  const s: Scene = g.scene;
  const w = s.rows[0].length * PX;
  const h = s.rows.length * PX;
  // Zoom in on small screens so you see about 11 tiles across, and follow the player
  const fit = Math.floor(Math.min(canvas.width / w, canvas.height / h));
  const across = canvas.width > canvas.height ? 16 : 11;
  const close = Math.min(
    Math.floor(canvas.width / (across * PX)),
    Math.floor(canvas.height / (9.5 * PX)),
  );
  // Portrait phones are taller than the scene: zoom in enough to fill the height
  const cover =
    canvas.width <= canvas.height
      ? Math.ceil(Math.max(canvas.width / w, canvas.height / h))
      : 0;
  const scale = Math.max(1, fit, close, cover);
  const follow = (size: number, view: number, at: number) =>
    size * scale <= view
      ? Math.floor((view - size * scale) / 2)
      : Math.round(
          Math.min(
            0,
            Math.max(view - size * scale, view / 2 - at * PX * scale),
          ),
        );
  const ox = follow(w, canvas.width, g.d.x);
  const oy = follow(h, canvas.height, g.d.y);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = s.outdoors ? '#1d3b2c' : '#10131c';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.setTransform(scale, 0, 0, scale, ox, oy);
  c.drawImage(background(g), 0, 0);

  if (s.id === 'byen')
    s.rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== '~') return;
        const hue = (x * 40 + y * 70 + Math.floor(now * 4) * 60) % 360;
        c.fillStyle = `hsla(${hue}, 80%, 55%, 0.55)`;
        c.fillRect(x * PX + 1, y * PX + 1, PX - 2, PX - 2);
      }),
    );
  if (s.id === 'sluppen' && g.mode !== 'exam' && g.mode !== 'result') {
    const seat = s.objects.find((o) => o.id === `seat${EXAM_SEAT}`)!;
    c.strokeStyle = `rgba(255, 213, 79, ${0.5 + Math.sin(now * 5) * 0.4})`;
    c.lineWidth = 2;
    c.strokeRect(seat.x * PX - 9, seat.y * PX - 14, 18, 22);
  }
  for (const bus of g.buses) {
    const x = bus.x * PX;
    const y = 8 * PX - 4;
    box(c, 'rgba(0, 0, 0, 0.25)', x + 2, y + 22, 48, 3);
    box(c, '#263238', x, y, 50, 22);
    box(c, '#cfd8dc', x + 1, y + 1, 48, 20);
    box(c, '#2e7d32', x + 1, y + 15, 48, 3);
    for (let k = 0; k < 5; k++) box(c, '#37474f', x + 4 + k * 9, y + 4, 7, 7);
    box(c, '#ffeb3b', x + 46, y + 4, 3, 3);
    if (!bus.moving) box(c, '#90a4ae', x + 14, y + 12, 8, 9);
  }
  if (s.id === 'skogen' && g.raidActive) {
    const mx = MECHA.x * PX;
    const my = MECHA.y * PX;
    const ang = now * 1.1;
    c.strokeStyle = 'rgba(255, 60, 60, 0.75)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(mx, my - 14);
    c.lineTo(mx + Math.cos(ang) * 110, my - 14 + Math.sin(ang) * 70);
    c.stroke();
    PARTY.forEach((m, i) => {
      const a =
        (i / PARTY.length) * Math.PI * 2 + Math.sin(now * 0.8 + i) * 0.25;
      const px = MECHA.x + Math.cos(a) * 3.3;
      const py = MECHA.y + Math.sin(a) * 2.3;
      const t = (now * 1.4 + i * 0.37) % 1;
      const to = i === 1 ? PARTY_POS(0, now) : { x: MECHA.x, y: MECHA.y - 0.9 };
      const sy = py - 0.6;
      c.fillStyle = m.spell;
      c.beginPath();
      c.arc(
        (px + (to.x - px) * t) * PX,
        (sy + (to.y - sy) * t) * PX,
        3,
        0,
        Math.PI * 2,
      );
      c.fill();
      person(
        c,
        `raid-${i}`,
        { x: px, y: py },
        m.look,
        { x: MECHA.x - px, y: MECHA.y - py },
        now,
        dt,
      );
    });
    const bob = Math.sin(now * 2) * 2;
    c.drawImage(mechaLive(), mx - 28, my - 50 + bob, 56, 56);
    c.fillStyle = `rgba(255, 77, 77, ${0.25 + Math.sin(now * 9) * 0.15})`;
    c.beginPath();
    c.arc(mx, my - 14 + bob, 14, 0, Math.PI * 2);
    c.fill();
  }
  if (s.id === 'skogen' && !g.raidActive) {
    const wx = 7 * PX;
    const wy = 6.5 * PX;
    for (const [gx, gy] of [
      [-30, 10],
      [26, -8],
      [34, 14],
      [-22, -14],
      [8, 20],
    ])
      box(c, '#6f7b86', wx + gx, wy + gy, 4, 4);
    c.save();
    c.translate(wx, wy);
    c.rotate(-Math.PI / 2.3);
    c.drawImage(mechaWreck(), -24, -24, 48, 48);
    c.restore();
    box(c, '#f4f8ff', wx - 26, wy + 10, 52, 6);
    if (Math.sin(now * 3) + Math.sin(now * 7.3) > 0.6) {
      c.fillStyle = 'rgba(255, 80, 60, 0.35)';
      c.beginPath();
      c.arc(wx + 4, wy - 2, 9, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 4; i++) {
      const t = (now * 0.4 + i / 4) % 1;
      c.fillStyle = `rgba(120, 120, 120, ${0.45 * (1 - t)})`;
      c.beginPath();
      c.arc(
        wx + 6 + Math.sin(now + i) * 4,
        wy - 10 - t * 30,
        3 + t * 6,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    c.fillStyle = '#9fb3c8';
    c.font = 'bold 7px monospace';
    c.fillText('GG', wx + 22, wy + 22);
  }
  if (s.id === 'hybel' && !g.d.wallet)
    box(c, '#6d4c41', 11.5 * PX - 4, 7.6 * PX - 3, 8, 6);
  if (s.id === 'hybel' && !g.d.charger && !g.d.talked.includes('q-lader')) {
    box(c, '#212121', 13.6 * PX - 3, 3.6 * PX - 2, 6, 4);
    box(c, '#212121', 13.6 * PX, 3.6 * PX + 2, 1, 5);
  }

  const people: {
    id: string;
    pos: Vec;
    look: { color: string; hat: Hat; trim: string };
    face: Vec;
  }[] = [
    ...g.npcs.map((n) => {
      const p = g.at(n);
      return {
        id: n.id,
        pos: { x: p.x, y: p.y },
        look: {
          color: n.color,
          hat: n.hat,
          trim: trimOf(n.id.length),
        },
        face: n.seated ? { x: 0, y: -1 } : p.dir,
      };
    }),
    ...(g.exam?.guards ?? []).map((gd) => ({
      id: gd.name,
      pos: { x: gd.x, y: gd.y },
      look: { color: '#37474f', hat: 'none' as Hat, trim: '#ffd54f' },
      face: gd.dir,
    })),
    {
      id: 'me',
      pos: { x: g.d.x, y: g.d.y },
      look: { color: ME, hat: 'santa' as Hat, trim: '#f2f2f2' },
      face: g.facing,
    },
  ];
  people
    .sort((a, b) => a.pos.y - b.pos.y)
    .forEach((p) => person(c, p.id, p.pos, p.look, p.face, now, dt));

  if (s.outdoors) {
    const dark = darkness(g.d.clock);
    if (dark > 0) {
      c.fillStyle = `rgba(12, 22, 60, ${0.5 * dark})`;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      s.rows.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch !== 'l') return;
          const glow = c.createRadialGradient(
            x * PX + 8,
            y * PX + 4,
            0,
            x * PX + 8,
            y * PX + 4,
            26,
          );
          glow.addColorStop(0, `rgba(255, 214, 120, ${0.3 * dark})`);
          glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
          c.fillStyle = glow;
          c.fillRect(x * PX - 18, y * PX - 22, 52, 52);
        }),
      );
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 90; i++) {
      const fall = 14 + (i % 5) * 4;
      const fx = (((i * 97.3) % w) + Math.sin(now * 0.8 + i) * 6 + w) % w;
      const fy = (((i * 53.7) % h) + now * fall) % h;
      c.fillRect(Math.round(fx), Math.round(fy), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
  }

  c.setTransform(1, 0, 0, 1, 0, 0);
  const label = (text: string, at: Vec, color = '#ffffff', size = 11) => {
    const x = ox + at.x * PX * scale;
    const y = oy + at.y * PX * scale;
    c.font = `bold ${Math.round(size * Math.max(1, scale / 2.4))}px monospace`;
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  if (s.outdoors) {
    const seen = new Set<string>();
    s.rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (!BUILDINGS[ch] || seen.has(ch)) return;
        seen.add(ch);
        const right = row.lastIndexOf(ch);
        label(
          BUILDINGS[ch].name,
          { x: (x + right + 1) / 2, y: y + 1.6 },
          '#fffde7',
          9,
        );
      }),
    );
  }
  s.doors
    .filter((d) => d.to !== 'skogen')
    .forEach((d) =>
      label(
        `${d.inward.x > 0 ? '◀' : d.inward.x < 0 ? '▶' : d.inward.y > 0 ? '▲' : '▼'} ${d.label}`,
        { x: d.x, y: d.y + (d.inward.y > 0 ? 0.35 : 0.2) },
        '#b3e5fc',
        8,
      ),
    );
  if (s.id === 'skogen' && g.raidActive) {
    label(
      SHOUTS[Math.floor(now / 2.6) % SHOUTS.length],
      { x: MECHA.x, y: MECHA.y - 4.2 },
      '#ff8a80',
      10,
    );
    label(
      'Mecha-Abakua · 12 %',
      { x: MECHA.x, y: MECHA.y - 3.4 },
      '#ffd54f',
      9,
    );
  }
  if (s.id === 'hybel' && g.d.alarm !== null)
    label(clockText(g.d.alarm), { x: 5.5, y: 2.8 }, '#ff8a80', 9);
  if (s.id === 'sluppen')
    s.objects
      .filter((o) => o.kind === 'examSeat')
      .forEach((o) => {
        const n = Number(o.id.slice(4));
        label(
          String(n),
          { x: o.x, y: o.y - 1.25 },
          n === EXAM_SEAT ? '#ffd54f' : '#cfd8dc',
          8,
        );
      });
  const t = g.mode === 'world' ? g.target : null;
  if (t) {
    const p = t.npc ? g.at(t.npc) : null;
    const at = p
      ? { x: p.x, y: p.y - 1.2 }
      : { x: t.obj!.x, y: t.obj!.y - 0.9 };
    label(t.npc ? t.npc.name : t.obj!.label, at, '#ffd54f', 10);
  }

  const fade = 1 - (g.time - g.fadeAt) / 0.45;
  if (fade > 0) {
    c.fillStyle = `rgba(0, 0, 0, ${Math.min(1, fade)})`;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  return { scale, ox, oy };
};
