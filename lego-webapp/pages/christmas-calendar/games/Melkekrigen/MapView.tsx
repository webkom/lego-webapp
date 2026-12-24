import { Button } from '@webkom/lego-bricks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { screenToWorld } from '../engine/camera';
import { clamp, nearest } from '../engine/math';
import styles from './Melkekrigen.module.css';
import { PixelIcon } from './icons';
import { UNIT, mapDpr, renderMap } from './render';
import { MAP_SIZE } from './rules';
import { runScene } from './scene';
import type { Camera, Only } from './render';
import type { World } from './world';
import type { View } from '../engine/camera';
import type { Vec } from '../engine/math';

const MIN_UNITS = 14;
const TAP_PX = 8;
const FILTERS: [NonNullable<Only>, string][] = [
  ['mates', 'Bare allierte'],
  ['wonders', 'Bare underverk'],
];

type Props = {
  world: World;
  selected: string | null;
  spot: Vec | null;
  focus: Vec;
  onSelect: (id: string) => void;
  onSpot: (spot: Vec) => void;
  onHome: () => void;
};

const MapView = (props: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [only, setOnly] = useState<Only>(null);
  const onlyRef = useRef(only);
  onlyRef.current = only;
  const viewRef = useRef<View | null>(null);
  const cameraRef = useRef<Camera>({ ...props.focus, units: 30 });
  const sized = useRef(false);
  const pointers = useRef(new Map<number, Vec>());
  const travelled = useRef(0);

  const move = useCallback((dx: number, dy: number, zoom = 1) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const camera = cameraRef.current;
    const ratio = canvas.height / canvas.width;
    camera.units = clamp(
      camera.units * zoom,
      MIN_UNITS,
      MAP_SIZE / Math.max(1, ratio),
    );
    const halfW = camera.units / 2;
    const halfH = halfW * ratio;
    camera.x = clamp(camera.x + dx, halfW, MAP_SIZE - halfW);
    camera.y = clamp(camera.y + dy, halfH, MAP_SIZE - halfH);
  }, []);

  const { focus } = props;
  useEffect(() => {
    const { units } = cameraRef.current;
    cameraRef.current = { ...focus, units: Math.min(units, 30) };
    move(0, 0);
  }, [focus, move]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const resize = () => {
      const dpr = mapDpr();
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (!sized.current && canvas.clientWidth < 500)
        cameraRef.current.units = 18;
      sized.current = true;
      move(0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      move(0, 0, event.deltaY > 0 ? 1.12 : 1 / 1.12);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    const stop = runScene(canvas, () => {
      const { world, selected, spot } = propsRef.current;
      viewRef.current = renderMap(canvas, {
        world,
        selected,
        only: onlyRef.current,
        places: world.places,
        spot,
        spotFree: Boolean(spot && world.canSettle(spot)),
        camera: cameraRef.current,
      });
    });
    return () => {
      stop();
      observer.disconnect();
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [move]);

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const before = spread();
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    travelled.current += Math.hypot(dx, dy);
    const count = pointers.current.size;
    const units = cameraRef.current.units / event.currentTarget.clientWidth;
    const after = spread();
    move(
      (-dx * units) / count,
      (-dy * units) / count,
      before && after ? before / after : 1,
    );
  };

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const known = pointers.current.delete(event.pointerId);
    if (!known || pointers.current.size || travelled.current > TAP_PX) return;
    const point = screenToWorld(
      viewRef.current,
      event.currentTarget,
      event.clientX,
      event.clientY,
    );
    if (!point) return;
    const at = { x: point.x / UNIT, y: point.y / UNIT };
    const place = nearest(props.world.places, at);
    const reach = Math.max(
      1.2,
      (18 * cameraRef.current.units) / event.currentTarget.clientWidth,
    );
    if (place && Math.hypot(place.x - at.x, place.y - at.y) <= reach) {
      props.onSelect(place.id);
      return;
    }
    props.onSpot({
      x: clamp(Math.round(at.x), 0, MAP_SIZE),
      y: clamp(Math.round(at.y), 0, MAP_SIZE),
    });
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        aria-label="Kart over gårdene"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          if (!pointers.current.size) travelled.current = 0;
          else travelled.current = TAP_PX + 1;
          pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          });
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
      />
      <div className={styles.filters}>
        {FILTERS.map(([id, title]) => (
          <span key={id} title={title}>
            <Button
              className={
                only === id
                  ? `${styles.square} ${styles.pressed}`
                  : styles.square
              }
              aria-label={title}
              aria-pressed={only === id}
              onPress={() => setOnly(only === id ? null : id)}
            >
              <PixelIcon name={id === 'mates' ? 'mates' : 'wonder'} />
            </Button>
          </span>
        ))}
      </div>
      <div className={styles.zoom}>
        <Button
          className={styles.square}
          aria-label="Til min gård"
          onPress={props.onHome}
        >
          <PixelIcon name="home" />
        </Button>
        <Button
          className={styles.square}
          aria-label="Zoom inn"
          onPress={() => move(0, 0, 1 / 1.4)}
        >
          +
        </Button>
        <Button
          className={styles.square}
          aria-label="Zoom ut"
          onPress={() => move(0, 0, 1.4)}
        >
          -
        </Button>
      </div>
    </>
  );
};

export default MapView;
