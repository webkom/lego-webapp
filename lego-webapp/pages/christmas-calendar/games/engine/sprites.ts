const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

/** The colors of an Abakua, for the rows in iceTowerSprites */
export const abakuPalette = (color: string): Record<string, string> => ({
  R: color,
  D: shade(color, -0.35),
  S: shade(color, 0.25),
  W: '#f2f2f2',
  H: '#bdbdbd',
  K: '#111111',
});

export const setPixels = (
  rows: string[],
  pixels: [number, number, string][],
) => {
  const grid = rows.map((row) => row.split(''));
  pixels.forEach(([r, c, ch]) => {
    if (grid[r]?.[c] !== undefined) grid[r][c] = ch;
  });
  return grid.map((row) => row.join(''));
};

const sprites = new Map<string, HTMLCanvasElement>();

export const getSprite = (key: string) => sprites.get(key);

/** Each sprite is only painted once, and then found again by its key */
export const paint = (
  key: string,
  rows: string[],
  palette: Record<string, string>,
) => {
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(x, y, 1, 1);
      }
    }),
  );
  sprites.set(key, canvas);
  return canvas;
};
