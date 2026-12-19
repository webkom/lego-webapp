import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { useEffect, useRef, useState } from 'react';
import { runLoop } from '../engine/loop';
import styles from './Pepperkakebyen.module.css';
import { SPRITE_H, SPRITE_W, framesOf, icon } from './art';
import {
  COLS,
  DOUGHS,
  ICING,
  ICING_NAMES,
  ROWS,
  blank,
  cellIndex,
  decode,
  encode,
  icedCount,
  inShape,
  mirrorX,
} from './figure';
import type { Design } from './figure';
import type { CSSProperties, PointerEvent } from 'react';

const CELL = 16;
const BOARD_W = SPRITE_W * CELL;
const BOARD_H = SPRITE_H * CELL;
const HISTORY = 40;
const GRID = 'rgb(58 31 16 / 22%)';
const AXIS = '#e0352b';
const PREVIEW_W = SPRITE_W + 6;
const PREVIEW_H = SPRITE_H + 4;

type Cell = { x: number; y: number };

type Props = {
  initial: Design;
  shared: boolean;
  onSave: (design: Design) => void;
  onCancel: () => void;
};

const swatch = (color: string) => ({ '--swatch': color }) as CSSProperties;

/** Every cell on the way from a to b, so a fast stroke leaves no gaps */
const line = (a: Cell, b: Cell) => {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
  return Array.from({ length: steps + 1 }, (_, i) => ({
    x: Math.round(a.x + ((b.x - a.x) * i) / steps),
    y: Math.round(a.y + ((b.y - a.y) * i) / steps),
  }));
};

const Editor = ({ initial, shared, onSave, onCancel }: Props) => {
  const [design, setDesign] = useState<Design>(initial);
  const [color, setColor] = useState(2);
  const [mirror, setMirror] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [hover, setHover] = useState<Cell | null>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const designRef = useRef(design);
  designRef.current = design;
  const last = useRef<Cell | null>(null);

  const remember = () =>
    setHistory((h) => [...h.slice(-HISTORY + 1), encode(designRef.current)]);

  const undo = () => {
    const previous = history.at(-1);
    const restored = previous ? decode(previous) : null;
    if (!restored) return;
    setHistory((h) => h.slice(0, -1));
    setDesign(restored);
  };

  const clear = () => {
    remember();
    setDesign(blank(design.bake));
  };

  const bake = (level: number) => {
    if (level === design.bake) return;
    remember();
    setDesign({ bake: level, cells: [...design.cells] });
  };

  const paintCells = (cells: Cell[]) =>
    setDesign((current) => {
      const next = { bake: current.bake, cells: [...current.cells] };
      let changed = false;
      cells.forEach(({ x, y }) => {
        const both = mirror ? [x, mirrorX(x)] : [x];
        both.forEach((px) => {
          if (!inShape(px, y)) return;
          const i = cellIndex(px, y);
          if (next.cells[i] === color) return;
          next.cells[i] = color;
          changed = true;
        });
      });
      return changed ? next : current;
    });

  const cellAt = (e: PointerEvent<HTMLCanvasElement>): Cell => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - rect.left) / rect.width) * SPRITE_W) - 1,
      y: Math.floor(((e.clientY - rect.top) / rect.height) * SPRITE_H) - 1,
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = cellAt(e);
    remember();
    last.current = cell;
    paintCells([cell]);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const cell = cellAt(e);
    if (e.pointerType === 'mouse') {
      setHover((h) => (h?.x === cell.x && h?.y === cell.y ? h : cell));
    }
    if (!last.current) return;
    paintCells(line(last.current, cell));
    last.current = cell;
  };

  const onPointerUp = () => {
    last.current = null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const ctx = board.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#eef3f8';
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    ctx.drawImage(framesOf(design)[0], 0, 0, BOARD_W, BOARD_H);
    ctx.fillStyle = GRID;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!inShape(x, y)) continue;
        if (inShape(x - 1, y))
          ctx.fillRect((x + 1) * CELL, (y + 1) * CELL, 1, CELL);
        if (inShape(x, y - 1))
          ctx.fillRect((x + 1) * CELL, (y + 1) * CELL, CELL, 1);
      }
    }
    if (mirror) {
      ctx.fillStyle = AXIS;
      const ax = Math.round((1 + COLS / 2) * CELL) - 1;
      for (let y = CELL / 2; y < BOARD_H - CELL / 2; y += 8) {
        ctx.fillRect(ax, y, 2, 4);
      }
    }
    if (hover && inShape(hover.x, hover.y)) {
      const cells = mirror ? [hover.x, mirrorX(hover.x)] : [hover.x];
      cells.forEach((x) => {
        ctx.strokeStyle = '#1a2028';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          (x + 1) * CELL + 1,
          (hover.y + 1) * CELL + 1,
          CELL - 2,
          CELL - 2,
        );
      });
    }
  }, [design, hover, mirror]);

  useEffect(() => {
    const ctx = preview.current?.getContext('2d');
    if (!ctx) return;
    const shadow = icon('shadow');
    return runLoop((_, now) => {
      const frames = framesOf(designRef.current);
      const step = Math.floor(now * 4) % 2 === 0 ? 1 : 2;
      ctx.fillStyle = '#eef3f8';
      ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);
      ctx.drawImage(
        shadow,
        Math.round((PREVIEW_W - shadow.width) / 2),
        PREVIEW_H - 4,
      );
      ctx.drawImage(frames[step], 3, 1);
    });
  }, []);

  const iced = icedCount(design);

  return (
    <div className={styles.editor}>
      <div className={styles.dialog}>
        <div className={styles.status}>
          <strong>Bak din egen</strong>
          <strong>{iced} prikker glasur</strong>
        </div>
        <p>
          Tegn med glasur rett på kaken.{' '}
          {shared
            ? 'Når du sender den ut, går den tur i byen og kan bli etterlyst hos de andre.'
            : 'Logg inn for å dele den med de andre i byen.'}
        </p>
      </div>

      <div className={styles.workbench}>
        <div className={styles.board}>
          <canvas
            ref={board}
            className={styles.boardCanvas}
            width={BOARD_W}
            height={BOARD_H}
            role="img"
            aria-label="Pepperkakemannen du tegner"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => setHover(null)}
          />
        </div>

        <div className={styles.tools}>
          <div className={styles.previewBox}>
            <canvas
              ref={preview}
              className={styles.previewCanvas}
              width={PREVIEW_W}
              height={PREVIEW_H}
              aria-hidden
            />
          </div>

          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>Glasur</span>
            <div className={styles.swatches}>
              {ICING.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  className={cx(
                    styles.swatch,
                    color === i + 1 && styles.chosen,
                  )}
                  style={swatch(c)}
                  aria-label={ICING_NAMES[i]}
                  aria-pressed={color === i + 1}
                  onClick={() => setColor(i + 1)}
                />
              ))}
              <button
                type="button"
                className={cx(
                  styles.swatch,
                  styles.eraser,
                  color === 0 && styles.chosen,
                )}
                aria-label="Viskelær"
                aria-pressed={color === 0}
                onClick={() => setColor(0)}
              />
            </div>
          </div>

          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>Deig</span>
            <div className={styles.swatches}>
              {DOUGHS.map((d, i) => (
                <button
                  key={d.name}
                  type="button"
                  className={cx(
                    styles.swatch,
                    design.bake === i && styles.chosen,
                  )}
                  style={swatch(d.base)}
                  aria-label={d.name}
                  aria-pressed={design.bake === i}
                  onClick={() => bake(i)}
                />
              ))}
            </div>
          </div>

          <div className={styles.toolRow}>
            <button
              type="button"
              className={cx(styles.tool, mirror && styles.toolOn)}
              aria-pressed={mirror}
              onClick={() => setMirror((m) => !m)}
            >
              Speil
            </button>
            <button
              type="button"
              className={styles.tool}
              disabled={!history.length}
              onClick={undo}
            >
              Angre
            </button>
            <button type="button" className={styles.tool} onClick={clear}>
              Tøm
            </button>
          </div>
        </div>
      </div>

      <div className={styles.controls}>
        <Button onPress={onCancel}>Avbryt</Button>
        <Button dark onPress={() => onSave(design)}>
          Send ut i byen
        </Button>
      </div>
    </div>
  );
};

export default Editor;
