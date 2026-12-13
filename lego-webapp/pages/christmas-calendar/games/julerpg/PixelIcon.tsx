import cx from 'classnames';
import { useEffect, useRef } from 'react';
import styles from './JuleRpg.module.css';
import { RARITY_ORDER } from './data';
import { ghostSprite, itemSprite } from './pixelArt';
import { coreIcon } from './pixelIcons';
import type { Item, Slot } from './data';
import type { CoreIcon } from './pixelIcons';
import type { LucideIcon } from 'lucide-react';

export const ItemSprite = ({
  item,
  slot,
  size = 34,
}: {
  item: Item | null;
  slot?: Slot | null;
  size?: number;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    const sprite = item ? itemSprite(item) : slot ? ghostSprite(slot) : null;
    if (sprite) ctx.drawImage(sprite, 0, 0);
  }, [item, slot]);
  if (!item && !slot) return null;
  const stars = item?.rarity ? RARITY_ORDER.indexOf(item.rarity) : 0;
  return (
    <span className={styles.itemIcon} style={{ width: size, height: size }}>
      <canvas
        ref={ref}
        width={16}
        height={16}
        className={cx(styles.pixelSprite, !item && styles.itemSpriteGhost)}
        style={{ width: size, height: size }}
        aria-hidden
      />
      {stars > 0 && (
        <span
          className={styles.itemStars}
          style={{ fontSize: Math.max(7, Math.round(size * 0.24)) }}
          aria-label={`${stars} stjerner`}
        >
          {'★'.repeat(stars)}
        </span>
      )}
    </span>
  );
};

const GLYPH = 24;
const glyphs = new Map<string, HTMLCanvasElement>();
const waiting = new Map<string, ((glyph: HTMLCanvasElement) => void)[]>();

/** Rasterizes a line icon onto a 24x24 grid: hard pixels, a darker bottom edge and a dark outline */
const pixelate = (
  svg: SVGSVGElement,
  color: string,
  key: string,
  done: (glyph: HTMLCanvasElement) => void,
) => {
  const cached = glyphs.get(key);
  if (cached) return done(cached);
  const queue = waiting.get(key);
  if (queue) return void queue.push(done);
  waiting.set(key, [done]);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(GLYPH));
  clone.setAttribute('height', String(GLYPH));
  clone.setAttribute('stroke', '#000');
  const img = new Image();
  img.onload = () => {
    const src = document.createElement('canvas');
    src.width = GLYPH;
    src.height = GLYPH;
    const sctx = src.getContext('2d')!;
    sctx.drawImage(img, 0, 0, GLYPH, GLYPH);
    const alpha = sctx.getImageData(0, 0, GLYPH, GLYPH).data;
    const on = (x: number, y: number) =>
      x >= 0 &&
      y >= 0 &&
      x < GLYPH &&
      y < GLYPH &&
      alpha[(y * GLYPH + x) * 4 + 3] > 90;
    const out = document.createElement('canvas');
    out.width = GLYPH + 2;
    out.height = GLYPH + 2;
    const ctx = out.getContext('2d')!;
    const [r, g, b] = (color.match(/\d+/g) ?? ['200', '200', '200']).map(
      Number,
    );
    const dark = `rgb(${r * 0.65}, ${g * 0.65}, ${b * 0.65})`;
    for (let y = -1; y <= GLYPH; y++) {
      for (let x = -1; x <= GLYPH; x++) {
        if (on(x, y)) ctx.fillStyle = on(x, y + 1) ? color : dark;
        else if (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))
          ctx.fillStyle = '#121318';
        else continue;
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
    }
    glyphs.set(key, out);
    waiting.get(key)?.forEach((cb) => cb(out));
    waiting.delete(key);
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(clone),
  )}`;
};

/** A pixel-art icon: a hand-drawn core icon, or any line icon turned into pixels */
export const PxIcon = ({
  icon: Icon,
  core,
  scale = 1,
  size,
}: {
  icon?: LucideIcon;
  core?: CoreIcon;
  scale?: number;
  /** Display size in pixels, overriding scale */
  size?: number;
}) => {
  const hidden = useRef<HTMLSpanElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const draw = (glyph: HTMLCanvasElement) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(glyph, core ? 1 : 0, core ? 1 : 0);
    };
    if (core) return draw(coreIcon(core));
    const svg = hidden.current?.querySelector('svg');
    if (!svg || !Icon) return;
    const color = getComputedStyle(canvas).color;
    pixelate(svg, color, `${Icon.displayName}:${color}`, draw);
  });
  return (
    <>
      {Icon && !core && (
        <span ref={hidden} hidden>
          <Icon size={GLYPH} strokeWidth={2.4} />
        </span>
      )}
      <canvas
        ref={ref}
        width={GLYPH + 2}
        height={GLYPH + 2}
        className={styles.pixelSprite}
        style={{
          width: size ?? (GLYPH + 2) * scale,
          height: size ?? (GLYPH + 2) * scale,
        }}
        aria-hidden
      />
    </>
  );
};

/** Ærestegn with its medal icon */
export const Honor = ({ amount }: { amount: number }) => (
  <span className={styles.honor}>
    <PxIcon core="aerestegn" size={18} />
    {amount}
  </span>
);
