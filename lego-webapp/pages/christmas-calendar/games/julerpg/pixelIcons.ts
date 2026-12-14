import { paint } from '../engine/sprites';

const N = 24;
type Grid = string[][];

const PALETTE: Record<string, string> = {
  o: '#121318',
  w: '#f4f7fb',
  s: '#b9c4d0',
  d: '#7f8ea3',
  y: '#f2c94c',
  Y: '#c8961c',
  h: '#7a4a22',
  r: '#e53935',
  R: '#a31c1c',
  f: '#ff8a3d',
  b: '#5f8fd6',
  B: '#3b62a3',
  i: '#9fd8f3',
  I: '#4fa3d8',
  p: '#9b7bff',
  P: '#6446c9',
  g: '#69f0ae',
  G: '#2fae6e',
  m: '#8d96a6',
};

const grid = (): Grid => Array.from({ length: N }, () => Array(N).fill('.'));

const put = (g: Grid, x: number, y: number, c: string) => {
  const cx = Math.round(x);
  const cy = Math.round(y);
  if (cx >= 0 && cy >= 0 && cx < N && cy < N) g[cy][cx] = c;
};

const rect = (
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) => {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) put(g, i, j, c);
};

const line = (
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: string,
  w = 1,
) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  const lo = -Math.floor((w - 1) / 2);
  for (let s = 0; s <= steps; s++) {
    const x = x0 + ((x1 - x0) * s) / steps;
    const y = y0 + ((y1 - y0) * s) / steps;
    for (let dy = lo; dy < lo + w; dy++)
      for (let dx = lo; dx < lo + w; dx++) put(g, x + dx, y + dy, c);
  }
};

const disc = (g: Grid, cx: number, cy: number, r: number, c: string) => {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6) put(g, x, y, c);
};

const arc = (
  g: Grid,
  cx: number,
  cy: number,
  r: number,
  w: number,
  from: number,
  to: number,
  c: string,
) => {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - cx, y - cy);
      let a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
      if (a < from) a += 360;
      if (d <= r + 0.5 && d > r - w + 0.5 && a >= from && a <= to)
        put(g, x, y, c);
    }
};

const poly = (g: Grid, pts: [number, number][], c: string) => {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (
          yi > y + 0.5 !== yj > y + 0.5 &&
          x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi
        )
          inside = !inside;
      }
      if (inside) put(g, x, y, c);
    }
};

/** A sword from the handle point toward the tip, with guard and grip */
const sword = (g: Grid, hx: number, hy: number, tx: number, ty: number) => {
  const len = Math.hypot(tx - hx, ty - hy);
  const dx = (tx - hx) / len;
  const dy = (ty - hy) / len;
  line(g, hx - dx * 4, hy - dy * 4, hx, hy, 'h', 2);
  line(g, hx + dx, hy + dy, tx, ty, 's', 2);
  line(g, hx + dx * 2 - dy, hy + dy * 2 + dx, tx - dy, ty + dx, 'w');
  line(g, hx - dy * 4, hy + dx * 4, hx + dy * 4, hy - dx * 4, 'y', 2);
};

const shield = (
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) =>
  poly(
    g,
    [
      [x, y],
      [x + w, y],
      [x + w, y + h * 0.5],
      [x + w / 2, y + h],
      [x, y + h * 0.5],
    ],
    c,
  );

/** Dark outline around the shape and a darker bottom edge for depth */
const finish = (g: Grid) => {
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < N && y < N && g[y][x] !== '.' && g[y][x] !== 'o';
  const edge: [number, number][] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (
        g[y][x] === '.' &&
        (filled(x + 1, y) ||
          filled(x - 1, y) ||
          filled(x, y + 1) ||
          filled(x, y - 1))
      )
        edge.push([x, y]);
  edge.forEach(([x, y]) => (g[y][x] = 'o'));
  return g.map((row) => row.join(''));
};

const DRAW: Record<string, (g: Grid) => void> = {
  hugg: (g) => sword(g, 7, 17, 20, 3),
  motangrep: (g) => {
    sword(g, 6, 18, 20, 3);
    sword(g, 18, 18, 4, 3);
    disc(g, 12, 10, 1, 'w');
  },
  stormlop: (g) => {
    (
      [
        [2, 'd'],
        [8, 's'],
        [14, 'w'],
      ] as const
    ).forEach(([x, c]) => {
      line(g, x, 5, x + 6, 12, c, 3);
      line(g, x + 6, 12, x, 19, c, 3);
    });
  },
  bakhold: (g) => {
    disc(g, 12, 9, 7, 'p');
    rect(g, 5, 9, 15, 9, 'p');
    [5, 9, 13, 17].forEach((x) => rect(g, x, 18, 3, 3, 'P'));
    rect(g, 8, 8, 2, 3, 'w');
    rect(g, 14, 8, 2, 3, 'w');
    line(g, 13, 13, 21, 21, 's', 2);
    line(g, 10, 15, 14, 11, 'y', 2);
  },
  sverdstorm: (g) => {
    arc(g, 12, 12, 10, 3, 200, 330, 'y');
    arc(g, 12, 12, 10, 3, 20, 150, 'Y');
    arc(g, 12, 12, 6, 2, 270, 400, 'w');
    arc(g, 12, 12, 6, 2, 90, 220, 's');
    disc(g, 12, 12, 1.5, 'y');
  },
  storhugg: (g) => {
    line(g, 4, 21, 15, 8, 'h', 2);
    poly(
      g,
      [
        [11, 2],
        [21, 4],
        [22, 14],
        [15, 12],
      ],
      's',
    );
    line(g, 21, 4, 22, 14, 'w', 2);
    line(g, 13, 6, 16, 11, 'd', 2);
  },
  kampform: (g) => {
    poly(
      g,
      [
        [12, 1],
        [19, 9],
        [20, 16],
        [16, 22],
        [8, 22],
        [4, 16],
        [5, 9],
        [9, 12],
      ],
      'R',
    );
    poly(
      g,
      [
        [12, 6],
        [17, 12],
        [17, 17],
        [14, 21],
        [10, 21],
        [7, 17],
        [8, 12],
        [10, 14],
      ],
      'r',
    );
    poly(
      g,
      [
        [12, 11],
        [15, 16],
        [13, 20],
        [11, 20],
        [9, 16],
      ],
      'y',
    );
  },
  skjoldslag: (g) => {
    shield(g, 4, 2, 16, 20, 'b');
    shield(g, 6, 4, 12, 16, 'B');
    line(g, 12, 5, 12, 17, 'y', 2);
    line(g, 7, 9, 17, 9, 'y', 2);
  },
  blokk: (g) => {
    shield(g, 4, 2, 16, 20, 'b');
    poly(
      g,
      [
        [12, 2],
        [20, 2],
        [20, 12],
        [12, 22],
      ],
      'B',
    );
    line(g, 6, 4, 6, 11, 'w');
  },
  han: (g) => {
    poly(
      g,
      [
        [5, 9],
        [15, 4],
        [15, 20],
        [5, 15],
      ],
      'y',
    );
    rect(g, 2, 9, 3, 6, 'Y');
    arc(g, 15, 12, 4, 1, -50, 50, 'w');
    arc(g, 15, 12, 7, 1, -50, 50, 'w');
  },
  skjoldstot: (g) => {
    shield(g, 10, 3, 12, 17, 'b');
    shield(g, 12, 5, 8, 12, 'B');
    line(g, 1, 7, 7, 7, 'w');
    line(g, 0, 11, 7, 11, 'w');
    line(g, 2, 15, 7, 15, 'w');
  },
  vern: (g) => {
    [
      [1, 4],
      [22, 4],
      [1, 15],
      [22, 15],
      [12, 0],
    ].forEach(([x, y]) => put(g, x, y, 'y'));
    shield(g, 4, 2, 16, 20, 'y');
    shield(g, 6, 4, 12, 16, 'Y');
    rect(g, 11, 6, 2, 10, 'w');
    rect(g, 8, 9, 8, 2, 'w');
  },
  isbolt: (g) => {
    line(g, 12, 2, 12, 21, 'i', 2);
    line(g, 3, 12, 21, 12, 'i', 2);
    line(g, 5, 5, 19, 19, 'I', 2);
    line(g, 19, 5, 5, 19, 'I', 2);
    disc(g, 12, 12, 2, 'w');
    [
      [12, 2],
      [12, 21],
      [2, 12],
      [21, 12],
    ].forEach(([x, y]) => disc(g, x, y, 1, 'w'));
  },
  frostring: (g) => {
    arc(g, 12, 12, 10, 3, 0, 360, 'i');
    arc(g, 12, 12, 10, 1, 200, 320, 'w');
    disc(g, 12, 12, 2, 'I');
  },
  velsignelse: (g) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 4.5 : 11;
      pts.push([12 + Math.cos(a) * r, 12.5 + Math.sin(a) * r]);
    }
    poly(g, pts, 'y');
    disc(g, 12, 12, 2, 'w');
  },
  gjenoppliv: (g) => {
    disc(g, 8, 8, 4.5, 'r');
    disc(g, 16, 8, 4.5, 'r');
    poly(
      g,
      [
        [3, 10],
        [21, 10],
        [12, 21],
      ],
      'r',
    );
    rect(g, 11, 6, 2, 9, 'w');
    rect(g, 8, 9, 8, 2, 'w');
  },
  lysand: (g) => {
    poly(
      g,
      [
        [7, 12],
        [17, 12],
        [15, 18],
        [12, 22],
        [10, 18],
      ],
      'G',
    );
    disc(g, 12, 9, 6, 'g');
    rect(g, 9, 8, 2, 3, 'o');
    rect(g, 13, 8, 2, 3, 'o');
    put(g, 9, 6, 'w');
    put(g, 10, 5, 'w');
  },
  snoskred: (g) => {
    poly(
      g,
      [
        [1, 21],
        [10, 5],
        [19, 21],
      ],
      'm',
    );
    poly(
      g,
      [
        [7, 10],
        [10, 5],
        [13, 10],
        [10, 9],
      ],
      'w',
    );
    disc(g, 18, 15, 3, 'w');
    disc(g, 21, 20, 2, 'i');
  },
  aerestegn: (g) => {
    poly(
      g,
      [
        [5, 1],
        [11, 1],
        [13, 9],
        [9, 11],
      ],
      'r',
    );
    poly(
      g,
      [
        [13, 1],
        [19, 1],
        [15, 11],
        [11, 9],
      ],
      'b',
    );
    disc(g, 12, 15, 7.5, 'y');
    disc(g, 12, 15, 5.5, 'Y');
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 1.6 : 4;
      pts.push([12 + Math.cos(a) * r, 15.3 + Math.sin(a) * r]);
    }
    poly(g, pts, 'w');
  },
  glod: (g) => {
    poly(
      g,
      [
        [12, 1],
        [19, 11],
        [19, 17],
        [15, 22],
        [9, 22],
        [5, 17],
        [5, 11],
        [9, 6],
        [10, 11],
      ],
      'f',
    );
    poly(
      g,
      [
        [12, 9],
        [16, 15],
        [15, 20],
        [9, 20],
        [8, 15],
      ],
      'y',
    );
    disc(g, 12, 18, 1.5, 'w');
  },
  frost: (g) => {
    line(g, 12, 2, 12, 21, 'i', 2);
    line(g, 3, 7, 21, 17, 'i', 2);
    line(g, 3, 17, 21, 7, 'i', 2);
    [
      [12, 2],
      [12, 21],
      [3, 7],
      [21, 17],
      [3, 17],
      [21, 7],
    ].forEach(([x, y]) => disc(g, x, y, 1, 'w'));
    disc(g, 12, 12, 2, 'w');
  },
  snylter: (g) => {
    arc(g, 9, 12, 6, 3, 180, 360, 'g');
    arc(g, 15, 12, 6, 3, 0, 180, 'G');
    disc(g, 20, 13, 2, 'g');
    put(g, 21, 12, 'o');
  },
  blodning: (g) => {
    poly(
      g,
      [
        [12, 2],
        [18, 13],
        [6, 13],
      ],
      'r',
    );
    disc(g, 12, 15, 6, 'r');
    disc(g, 12, 16, 3.5, 'R');
    rect(g, 9, 12, 2, 3, 'w');
  },
  hevn: (g) => {
    disc(g, 12, 10, 8, 'w');
    rect(g, 8, 16, 8, 5, 'w');
    disc(g, 9, 10, 2, 'o');
    disc(g, 15, 10, 2, 'o');
    put(g, 12, 14, 'o');
    [9, 11, 13, 15].forEach((x) => rect(g, x, 18, 1, 3, 'd'));
  },
  merke: (g) => {
    arc(g, 12, 12, 10, 2, 0, 360, 'r');
    arc(g, 12, 12, 6, 2, 0, 360, 'r');
    disc(g, 12, 12, 2, 'w');
    line(g, 12, 0, 12, 4, 'w');
    line(g, 12, 20, 12, 23, 'w');
    line(g, 0, 12, 4, 12, 'w');
    line(g, 20, 12, 23, 12, 'w');
  },
  band: (g) => {
    arc(g, 8, 12, 6, 3, 0, 360, 's');
    arc(g, 16, 12, 6, 3, 0, 360, 'd');
    arc(g, 8, 12, 6, 1, 200, 320, 'w');
  },
  steinhud: (g) => {
    shield(g, 4, 2, 16, 20, 'd');
    shield(g, 6, 4, 12, 16, 'm');
    line(g, 9, 6, 12, 12, 'o');
    line(g, 12, 12, 10, 17, 'o');
    line(g, 12, 12, 16, 10, 'o');
  },
  dodge: (g) => {
    line(g, 2, 7, 14, 7, 'w', 2);
    arc(g, 15, 5, 2, 2, -90, 90, 'w');
    line(g, 4, 12, 19, 12, 's', 2);
    arc(g, 19, 15, 3, 2, -90, 90, 's');
    line(g, 2, 17, 12, 17, 'w', 2);
  },
};

export type CoreIcon = keyof typeof DRAW;

export const isCoreIcon = (id: string): id is CoreIcon => id in DRAW;

export const coreIcon = (id: CoreIcon) => {
  const g = grid();
  DRAW[id](g);
  return paint(`px-${id}`, finish(g), PALETTE);
};
