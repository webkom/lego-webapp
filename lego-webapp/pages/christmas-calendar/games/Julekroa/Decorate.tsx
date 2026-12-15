import { Button } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import { Room, decorStyle } from './Counter';
import { DecorArt } from './DecorArt';
import styles from './Julekroa.module.css';
import {
  bonusOf,
  decorById,
  fits,
  nearestSlot,
  percent,
  slotsFor,
} from './decor';
import type { DecorId, Shop } from './decor';
import type { PointerEvent as ReactPointerEvent } from 'react';

/*
 * Her flytter du pynten rundt i kroa. Dra fra lageret og inn i kroa for å
 * sette noe ut, dra rundt for å flytte, og dra ut av kroa for å ta det ned.
 * Pynten fester seg i nærmeste ledige rute: plakater og kranser på veggen,
 * resten på gulvet inntil veggen.
 */

type Drag = {
  id: DecorId;
  // Hvor på tingen du tok tak, målt fra midt nede på tingen (piksler)
  grab: { x: number; y: number };
  pointer: { x: number; y: number };
};

type Props = {
  shop: Shop;
  onChange: (shop: Shop) => void;
  onShop: () => void;
  onDone: () => void;
};

const Decorate = ({ shop, onChange, onShop, onDone }: Props) => {
  const scene = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // Lytterne på vinduet leser alltid de nyeste verdiene herfra
  const latest = useRef({ shop, drag, onChange });
  latest.current = { shop, drag, onChange };
  const dragging = !!drag;

  const stored = shop.owned.filter(
    (id) => !shop.placed.some((p) => p.id === id),
  );
  const bonus = bonusOf(shop.placed);

  // Hvor i kroa tingen havner hvis du slipper nå (null = utenfor kroa)
  const targetFor = (current: Drag) => {
    const room = scene.current?.getBoundingClientRect();
    if (!room) return null;
    const x = current.pointer.x - current.grab.x;
    const y = current.pointer.y + current.grab.y;
    const inside =
      current.pointer.x >= room.left &&
      current.pointer.x <= room.right &&
      current.pointer.y >= room.top &&
      current.pointer.y <= room.bottom;
    if (!inside) return null;
    const others = latest.current.shop.placed.filter(
      (p) => p.id !== current.id,
    );
    return {
      others,
      width: room.width,
      slot: nearestSlot(
        current.id,
        {
          x: ((x - room.left) / room.width) * 100,
          y: ((room.bottom - y) / room.height) * 100,
        },
        others,
        room.width,
      ),
    };
  };

  const start = (id: DecorId, e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    // Fra lageret er tegningen mindre, så vi later som du tok tak i midten
    const fromStorage = !shop.placed.some((p) => p.id === id);
    setDrag({
      id,
      grab: fromStorage
        ? { x: 0, y: decorById(id).width * 0.5 }
        : {
            x: e.clientX - (box.left + box.width / 2),
            y: box.bottom - e.clientY,
          },
      pointer: { x: e.clientX, y: e.clientY },
    });
  };

  // Lytt på hele vinduet, så det går fint å dra fort eller utenfor kroa
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) =>
      setDrag((d) => d && { ...d, pointer: { x: e.clientX, y: e.clientY } });
    const drop = () => {
      const { shop, drag, onChange } = latest.current;
      if (!drag) return;
      const target = targetFor(drag);
      if (!target) {
        // Sluppet utenfor kroa: tilbake på lageret
        onChange({
          ...shop,
          placed: shop.placed.filter((p) => p.id !== drag.id),
        });
      } else if (target.slot) {
        onChange({
          ...shop,
          placed: [...target.others, { id: drag.id, ...target.slot }],
        });
      }
      // Ingen ledig rute: tingen blir stående der den var
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', drop);
    };
  }, [dragging]);

  const target = drag ? targetFor(drag) : null;

  return (
    <div className={styles.game}>
      <div className={styles.decorHeader}>
        <h3 className={styles.outlined}>Pynt kroa</h3>
        <p>
          Dra pynt fra lageret inn i kroa. Plakater og kranser henger på veggen,
          resten står langs veggen. Dra ut av kroa for å ta ned. Bare pynt som
          står ute gir bonus.
        </p>
        <span className={styles.bonusLine}>
          Ventetid <b>{percent(bonus.patience)}</b> · Tips{' '}
          <b>{percent(bonus.tips)}</b>
        </span>
      </div>

      <div className={styles.station}>
        <div ref={scene} className={`${styles.scene} ${styles.editing}`}>
          <Room>
            {/* Rutene tingen du drar kan havne i */}
            {drag &&
              slotsFor(drag.id)
                .filter((slot) =>
                  fits(
                    { id: drag.id, ...slot },
                    shop.placed.filter((p) => p.id !== drag.id),
                    scene.current?.getBoundingClientRect().width,
                  ),
                )
                .map((slot) => (
                  <span
                    key={`${slot.x}-${slot.y}`}
                    className={styles.gridDot}
                    style={{
                      left: `${slot.x}%`,
                      // På veggen vises prikken midt på tingen, på gulvet der den står
                      bottom:
                        decorById(drag.id).place === 'wall'
                          ? `calc(${slot.y}% + ${decorById(drag.id).height / 2}px)`
                          : `${slot.y}%`,
                    }}
                  />
                ))}
            {target?.slot && drag && (
              <span
                className={`${styles.decor} ${styles.snapGhost}`}
                style={decorStyle({ id: drag.id, ...target.slot })}
              >
                <DecorArt id={drag.id} />
              </span>
            )}
            {shop.placed.map((item) => (
              <span
                key={item.id}
                className={`${styles.decor} ${styles.movable} ${
                  drag?.id === item.id ? styles.lifted : ''
                }`}
                style={decorStyle(item)}
                onPointerDown={(e) => start(item.id, e)}
                title={decorById(item.id).name}
              >
                <DecorArt id={item.id} />
              </span>
            ))}
          </Room>
        </div>
      </div>

      <div className={styles.storage}>
        <span className={styles.storageTitle}>Lageret</span>
        {stored.length === 0 ? (
          <span className={styles.muted}>
            {shop.owned.length
              ? 'Alt står ute i kroa.'
              : 'Lageret er tomt. Kjøp pynt i julebutikken!'}
          </span>
        ) : (
          stored.map((id) => (
            <span
              key={id}
              className={`${styles.storageItem} ${
                drag?.id === id ? styles.lifted : ''
              }`}
              onPointerDown={(e) => start(id, e)}
              title={decorById(id).name}
            >
              <DecorArt id={id} scale={0.6} />
              <span>{decorById(id).name}</span>
            </span>
          ))
        )}
      </div>

      <div className={styles.decorButtons}>
        <Button size="large" onPress={onShop}>
          Til julebutikken
        </Button>
        <Button dark size="large" onPress={onDone}>
          Ferdig
        </Button>
      </div>

      {/* Tingen følger musa til den finner en ledig rute i kroa */}
      {drag && !target?.slot && (
        <span
          className={`${styles.dragging} ${target ? styles.noRoom : ''}`}
          style={{
            left: drag.pointer.x - drag.grab.x,
            top: drag.pointer.y + drag.grab.y,
          }}
        >
          <DecorArt id={drag.id} />
        </span>
      )}
    </div>
  );
};

export default Decorate;
