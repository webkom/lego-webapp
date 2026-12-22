import { memo, useRef, useState } from 'react';
import styles from './AbakuaSmash.module.css';
import type { InputFrame } from './types';
import type { PointerEvent as ReactPointerEvent } from 'react';

export type TouchActionKey = 'jump' | 'normal' | 'power' | 'shield' | 'grab';
export type TouchStickDirs = Pick<InputFrame, 'left' | 'right' | 'up' | 'down'>;

type Props = {
  forced: boolean;
  onStickChange: (dirs: TouchStickDirs) => void;
  onSmashChange: (dirs: TouchStickDirs | null) => void;
  onActionChange: (key: TouchActionKey, pressed: boolean) => void;
};

const NO_DIRS: TouchStickDirs = {
  left: false,
  right: false,
  up: false,
  down: false,
};

const Stick = ({
  className,
  label,
  testId,
  single = false,
  onChange,
}: {
  className: string;
  label: string;
  testId: string;
  single?: boolean;
  onChange: (dirs: TouchStickDirs) => void;
}) => {
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const reach = rect.width / 2;
    const dx = e.clientX - rect.left - reach;
    const dy = e.clientY - rect.top - reach;
    const dist = Math.hypot(dx, dy);
    const scale = dist > reach * 0.6 ? (reach * 0.6) / dist : 1;
    setKnob({ x: dx * scale, y: dy * scale });
    const dead = reach * 0.28;
    const sideways = Math.abs(dx) >= Math.abs(dy);
    const useX = !single || sideways;
    const useY = !single || !sideways;
    onChange({
      left: useX && dx < -dead,
      right: useX && dx > dead,
      up: useY && dy < -dead * 1.3,
      down: useY && dy > dead * 1.3,
    });
  };

  const release = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(NO_DIRS);
  };

  return (
    <div
      className={`${styles.stick} ${className}`}
      role="group"
      aria-label={label}
      data-testid={testId}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => pointer.current === e.pointerId && update(e)}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <div
        className={styles.knob}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      >
        {single && 'Kraft'}
      </div>
    </div>
  );
};

const BUTTONS: { key: TouchActionKey; label: string; className: string }[] = [
  { key: 'normal', label: 'Slag', className: styles.padA },
  { key: 'power', label: 'Spesial', className: styles.padB },
  { key: 'jump', label: 'Hopp', className: styles.padX },
  { key: 'grab', label: 'Grep', className: styles.padZ },
];

const TouchControls = ({
  forced,
  onStickChange,
  onSmashChange,
  onActionChange,
}: Props) => {
  const [pressed, setPressed] = useState<TouchActionKey | null>(null);

  const bind = (key: TouchActionKey) => {
    const release = () => {
      setPressed((cur) => (cur === key ? null : cur));
      onActionChange(key, false);
    };
    return {
      type: 'button' as const,
      'data-testid': `touch-btn-${key}`,
      'data-pressed': pressed === key,
      onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(key);
        onActionChange(key, true);
        navigator.vibrate?.(8);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
    };
  };

  return (
    <div
      className={`${styles.pad} ${forced ? styles.padForced : ''}`}
      data-testid="mobile-touch-controls"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={styles.padLeft}>
        <button
          {...bind('shield')}
          className={`${styles.padBtn} ${styles.padL}`}
        >
          Blokk
        </button>
        <Stick
          className={styles.stickMain}
          label="Styrespak"
          testId="touch-stick"
          onChange={onStickChange}
        />
      </div>
      <div className={styles.padRight}>
        {BUTTONS.map(({ key, label, className }) => (
          <button
            key={key}
            {...bind(key)}
            className={`${styles.padBtn} ${className}`}
          >
            {label}
          </button>
        ))}
        <Stick
          single
          className={styles.stickSmash}
          label="Kraftslag, dra i retningen du vil slå"
          testId="touch-smash-stick"
          onChange={(dirs) =>
            onSmashChange(Object.values(dirs).some(Boolean) ? dirs : null)
          }
        />
      </div>
    </div>
  );
};

export default memo(TouchControls);
