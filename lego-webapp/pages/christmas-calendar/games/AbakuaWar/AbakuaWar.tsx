import cx from 'classnames';
import { memo, useEffect, useRef, useState } from 'react';
import styles from './AbakuaWar.module.css';
import {
  AGES,
  BASE_HP,
  CORPSE_TIME,
  MESSAGE_TIME,
  FIELD,
  SLOT_COSTS,
  SLOT_Y,
  TURRETS,
  UNITS,
  advanceAge,
  build,
  buy,
  buySlot,
  canAdvance,
  canBuild,
  canBuy,
  canBuySlot,
  castSpecial,
  createWorld,
  currentSpecial,
  currentTurret,
  dirOf,
  sell,
  sellValue,
  specialReady,
  step,
  xpToNext,
} from './abakuaWarLogic';
import {
  LEADER_SPRITES,
  TURRET_SPRITES,
  UNIT_SPRITES,
} from './abakuaWarSprites';
import type { Projectile, Side, World } from './abakuaWarLogic';
import type { PointerEvent as ReactPointerEvent } from 'react';

type Props = {
  onComplete?: () => void;
};

const HEIGHT = 100;
const SCALE = 0.8; // unit sprites are drawn at 80 %
const RIDER_SCALE = 0.95; // the big cow should look bigger than the others

// On narrow screens the whole field gets tiny, so we show a zoomed-in part
// of it and let a camera follow the front line (drag to look around)
const NARROW_QUERY = '(width <= 520px)';
const NARROW_VIEW = 160; // how much of the 240 wide field we show on mobile
const DRAG_PAUSE = 3000; // ms before the camera follows the fight again
const CAMERA_SPEED = 2.5;

const clampCamera = (x: number) =>
  Math.max(0, Math.min(FIELD.width - NARROW_VIEW, x));

// Where the camera wants to be: between the two front cows
const cameraTarget = (world: World) => {
  let front = FIELD.playerBase;
  let enemyFront = FIELD.enemyBase;
  for (const u of world.units) {
    if (u.side === 'player') front = Math.max(front, u.x);
    else enemyFront = Math.min(enemyFront, u.x);
  }
  return clampCamera((front + enemyFront) / 2 - NARROW_VIEW / 2);
};

const useNarrow = () => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
};

const AbakuaWar = ({ onComplete }: Props) => {
  const worldRef = useRef<World>(createWorld());
  const [runId, setRunId] = useState(0);
  const [, setFrame] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const narrow = useNarrow();
  const camera = useRef({ x: clampCamera(FIELD.width / 2), pausedUntil: 0 });
  const drag = useRef<{ pointerX: number; cameraX: number } | null>(null);

  const rerender = () => setFrame((f) => f + 1);

  // Game loop: advance the world every animation frame while playing
  useEffect(() => {
    if (worldRef.current.status !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // Clamp dt so a hidden tab doesn't make everything teleport
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const world = worldRef.current;
      step(world, dt);
      // Glide the camera towards the fight, unless the player just dragged
      if (now > camera.current.pausedUntil) {
        const target = cameraTarget(world);
        camera.current.x +=
          (target - camera.current.x) * Math.min(1, dt * CAMERA_SPEED);
      }
      if (world.status === 'won') onCompleteRef.current?.();
      setFrame((f) => f + 1);
      if (world.status === 'playing') raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [runId]);

  // Keyboard shortcuts: 1-3 buy cows, Q special attack, E next age
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable]')) return;
      // Cmd/Ctrl+1 switches browser tabs, don't buy a cow then
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const world = worldRef.current;
      const key = e.key.toLowerCase();
      const unit = AGES[world.age.player].units[Number(key) - 1];
      if (unit) buy(world, unit);
      else if (key === 'q') castSpecial(world);
      else if (key === 'e') advanceAge(world);
      else return;
      setFrame((f) => f + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const start = () => {
    worldRef.current = createWorld('playing');
    camera.current = { x: clampCamera(FIELD.width / 2), pausedUntil: 0 };
    setRunId((r) => r + 1);
  };

  const world = worldRef.current;
  const age = AGES[world.age.player];
  const nextAge = AGES[world.age.player + 1];
  const xpNeeded = xpToNext(world, 'player');
  const prevNeeded =
    world.age.player > 0 ? AGES[world.age.player - 1].xpToNext! : 0;
  // XP is counted from the start of the current age, so the bar and the
  // numbers both start at 0 after a new age
  const xpInAge = Math.floor(world.xp.player - prevNeeded);
  const xpForAge = xpNeeded === null ? null : xpNeeded - prevNeeded;
  const xpShare = xpForAge === null ? 1 : Math.min(1, xpInAge / xpForAge);
  const special = currentSpecial(world);
  const viewX = narrow ? camera.current.x : 0;
  const viewW = narrow ? NARROW_VIEW : FIELD.width;

  // Dragging sideways moves the camera (mobile only)
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!narrow) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { pointerX: e.clientX, cameraX: camera.current.x };
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const perPixel = NARROW_VIEW / e.currentTarget.clientWidth;
    camera.current.x = clampCamera(
      drag.current.cameraX - (e.clientX - drag.current.pointerX) * perPixel,
    );
    camera.current.pausedUntil = performance.now() + DRAG_PAUSE;
    rerender();
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const specialIn = Math.ceil(world.specialReadyAt - world.time);

  return (
    <div className={styles.game}>
      <div className={styles.sceneWrap}>
        <svg
          viewBox={`${viewX} 0 ${viewW} ${HEIGHT}`}
          className={styles.scene}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          shapeRendering="crispEdges"
        >
          <Background />
          {(['player', 'enemy'] as Side[]).map((side) => {
            // A base that takes damage shakes a little
            const shaking = world.shake[side] > 0;
            const dx = shaking ? Math.sin(world.time * 90) * 0.8 : 0;
            return (
              <g key={side} transform={`translate(${dx} 0)`}>
                <Base side={side} age={world.age[side]} />
                <Towers world={world} side={side} />
              </g>
            );
          })}

          <HpBar
            x={viewX + 3}
            label="Abakua"
            hp={world.baseHp.player}
            color="#e8524a"
            age={AGES[world.age.player].name}
          />
          <HpBar
            x={viewX + viewW - 63}
            label="Thildekua"
            hp={world.baseHp.enemy}
            color="#6aa0f0"
            age={AGES[world.age.enemy].name}
          />

          {world.corpses.map((c) => {
            const sprite = UNIT_SPRITES[c.side][c.type];
            const scale = UNITS[c.type].rider ? RIDER_SCALE : SCALE;
            const w = sprite.w * scale;
            const h = sprite.h * scale;
            const t = c.age / CORPSE_TIME;
            // Fall over backwards, then fade away
            const angle = -dirOf(c.side) * 90 * Math.min(1, t * 3);
            return (
              <image
                key={c.id}
                href={sprite.url}
                x={c.x - sprite.center * scale}
                y={FIELD.ground - h}
                width={w}
                height={h}
                preserveAspectRatio="none"
                opacity={1 - t}
                transform={`rotate(${angle} ${c.x} ${FIELD.ground})`}
                className={styles.pixel}
              />
            );
          })}

          {world.units.map((u) => {
            const sprite = UNIT_SPRITES[u.side][u.type];
            const dir = dirOf(u.side);
            const scale = UNITS[u.type].rider ? RIDER_SCALE : SCALE;
            const w = sprite.w * scale;
            const h = sprite.h * scale;
            const lunge = u.anim > 0 ? dir * 2 : 0;
            const bob = Math.floor(world.time * 6 + u.id) % 2 ? 0.8 : 0;
            const x = u.x - sprite.center * scale + lunge;
            const y = FIELD.ground - h - bob;
            const top = FIELD.ground - h - 3;
            const maxHp = UNITS[u.type].hp;
            return (
              <g key={u.id}>
                <image
                  href={sprite.url}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  preserveAspectRatio="none"
                  className={cx(styles.pixel, u.hit > 0 && styles.hit)}
                />
                <rect
                  x={u.x - 5}
                  y={top}
                  width={10}
                  height={1.2}
                  fill="#3a0d0d"
                />
                <rect
                  x={u.x - 5}
                  y={top}
                  width={10 * Math.max(0, u.hp / maxHp)}
                  height={1.2}
                  fill={u.side === 'player' ? '#5bd16b' : '#f2994a'}
                />
              </g>
            );
          })}

          {world.projectiles.map((p) => (
            <ProjectileSprite key={p.id} p={p} />
          ))}

          {world.rain?.drops.map((dropX, i) => (
            <rect
              key={i}
              x={dropX}
              y={-10 + (world.rain!.age / 0.8) * 96 - (i % 4) * 6}
              width={world.rain!.color === '#9aa3ad' ? 2 : 0.8}
              height={world.rain!.color === '#9aa3ad' ? 2 : 4}
              fill={world.rain!.color}
            />
          ))}

          {world.effects.map((e) => (
            <text
              key={e.id}
              x={e.x}
              y={e.y - e.age * 8}
              opacity={1 - e.age}
              fill="#f2c94c"
              fontSize={5}
              fontFamily="monospace"
              textAnchor="middle"
            >
              {e.text}
            </text>
          ))}
        </svg>

        {world.message && world.status === 'playing' && (
          <div
            key={world.message.id}
            className={cx(
              styles.banner,
              world.message.side === 'enemy' && styles.bannerEnemy,
            )}
            style={{
              // fade out during the last half second
              opacity: Math.min(1, (MESSAGE_TIME - world.message.age) / 0.5),
            }}
          >
            {world.message.text}
          </div>
        )}

        {world.status !== 'playing' && (
          <div className={styles.overlay}>
            {world.status === 'ready' && (
              <>
                <strong>Julekrigen på låvene</strong>
                <p>
                  Thildekua vil ta over julen! Start i steinalderen med klubber
                  og sprettert, samle erfaring og gå videre til nye tidsaldre
                  med bedre våpen. Knus låven til Thildekua før den knuser din.
                </p>
                <p className={styles.hint}>
                  {narrow
                    ? 'Dra i bildet for å se deg rundt på slagmarken'
                    : 'Taster: 1-3 kjøper kuer, Q = spesialangrep, E = neste tidsalder'}
                </p>
              </>
            )}
            {world.status === 'won' && (
              <>
                <strong>Seier!</strong>
                <p>
                  Låven til Thildekua har falt. Julen er reddet! Luken er
                  fullført.
                </p>
              </>
            )}
            {world.status === 'lost' && (
              <>
                <strong>Låven din falt ...</strong>
                <p>Thildekua vant denne gangen. Prøv en annen taktikk!</p>
              </>
            )}
            {world.status !== 'ready' && <EndStats world={world} />}
            <button type="button" className={styles.bigButton} onClick={start}>
              {world.status === 'ready'
                ? 'Start'
                : world.status === 'won'
                  ? 'Spill igjen'
                  : 'Prøv igjen'}
            </button>
          </div>
        )}
      </div>

      <div className={styles.hud}>
        <div className={styles.gold}>
          Gull: <strong>{Math.floor(world.gold)}</strong>
          <span className={styles.income}> (+{age.income}/s)</span>
        </div>
        <div className={styles.queue} aria-label="Kø">
          {world.queue.player.map((q, i) => (
            <div key={i} className={styles.queueItem}>
              <img
                src={UNIT_SPRITES.player[q.type].url}
                alt={UNITS[q.type].name}
              />
              {i === 0 && (
                <span
                  className={styles.progress}
                  style={{
                    width: `${(q.progress / UNITS[q.type].trainTime) * 100}%`,
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.ageBar}>
        <span>
          <strong>{age.name}</strong>
        </span>
        <div className={styles.xpTrack}>
          <span
            className={styles.xpFill}
            style={{ width: `${xpShare * 100}%` }}
          />
        </div>
        <span className={styles.xpText}>
          {xpForAge === null ? 'Maks' : `${xpInAge} / ${xpForAge} XP`}
        </span>
      </div>

      <div className={styles.shop}>
        {age.units.map((type, i) => {
          const stats = UNITS[type];
          return (
            <button
              key={type}
              type="button"
              className={styles.shopButton}
              disabled={!canBuy(world, type)}
              onClick={() => {
                buy(world, type);
                rerender();
              }}
              title={`Liv ${stats.hp}, skade ${stats.damage}${
                stats.projectile ? ', skyter langt' : ''
              }`}
            >
              <img
                src={UNIT_SPRITES.player[type].url}
                alt=""
                className={cx(stats.rider && styles.riderIcon)}
              />
              <span>
                {stats.name} <kbd>{i + 1}</kbd>
              </span>
              <span className={styles.cost}>{stats.cost} g</span>
            </button>
          );
        })}
      </div>

      <div className={styles.towers}>
        {[0, 1, 2].map((index) => (
          <TowerSlot
            key={index}
            world={world}
            index={index}
            onChange={rerender}
          />
        ))}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={cx(
            styles.actionButton,
            specialReady(world) && styles.ready,
          )}
          disabled={!specialReady(world)}
          onClick={() => {
            castSpecial(world);
            rerender();
          }}
        >
          {special.name} <kbd>Q</kbd>
          <span className={styles.cost}>
            {specialReady(world)
              ? 'Klar!'
              : world.status === 'playing'
                ? `${specialIn} s`
                : ''}
          </span>
        </button>
        <button
          type="button"
          className={cx(styles.actionButton, canAdvance(world) && styles.ready)}
          disabled={!canAdvance(world)}
          onClick={() => {
            advanceAge(world);
            rerender();
          }}
        >
          {nextAge ? `Gå til ${nextAge.name.toLowerCase()}` : 'Siste tidsalder'}{' '}
          <kbd>E</kbd>
          <span className={styles.cost}>
            {xpForAge === null ? '' : `${xpForAge} XP`}
          </span>
        </button>
      </div>
    </div>
  );
};

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const EndStats = ({ world }: { world: World }) => {
  const rows: [string, string | number][] = [
    ['Tid', formatTime(world.time)],
    ['Tidsalder', AGES[world.age.player].name],
    ['Fiender drept', world.stats.kills],
    ['Kuer sendt ut', world.stats.sent],
    ['Kuer mistet', world.stats.lost],
    ['Gull tjent', Math.floor(world.stats.goldEarned)],
  ];
  return (
    <dl className={styles.stats}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const TowerSlot = ({
  world,
  index,
  onChange,
}: {
  world: World;
  index: number;
  onChange: () => void;
}) => {
  const owned = index < world.slots.player.length;
  const turret = owned ? world.slots.player[index] : null;
  const neededAge = AGES.findIndex((a) => a.maxSlots > index);
  const act = (fn: () => void) => () => {
    fn();
    onChange();
  };

  if (!owned) {
    const isNext = index === world.slots.player.length;
    const locked = world.age.player < neededAge;
    return (
      <button
        type="button"
        className={cx(styles.slotButton, styles.slotLocked)}
        disabled={!isNext || !canBuySlot(world)}
        onClick={act(() => buySlot(world))}
      >
        <span>Tårnplass {index + 1}</span>
        <span className={styles.cost}>
          {locked
            ? `Krever ${AGES[neededAge].name.toLowerCase()}`
            : `Kjøp plass · ${SLOT_COSTS[index]} g`}
        </span>
      </button>
    );
  }

  if (!turret) {
    const type = currentTurret(world, 'player');
    return (
      <button
        type="button"
        className={styles.slotButton}
        disabled={!canBuild(world, index)}
        onClick={act(() => build(world, index))}
        title="Tårn gjør dobbel skade mot ryttere"
      >
        <img src={TURRET_SPRITES.player[type]} alt="" />
        <span>Bygg {TURRETS[type].name.toLowerCase()}</span>
        <span className={styles.cost}>{TURRETS[type].cost} g</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={cx(styles.slotButton, styles.slotSell)}
      disabled={world.status !== 'playing'}
      onClick={act(() => sell(world, index))}
    >
      <img src={TURRET_SPRITES.player[turret.type]} alt="" />
      <span>{TURRETS[turret.type].name}</span>
      <span className={styles.cost}>Selg · +{sellValue(turret.type)} g</span>
    </button>
  );
};

const Towers = ({ world, side }: { world: World; side: Side }) => {
  // Platforms stick out of the wall that faces the enemy
  const x = side === 'player' ? FIELD.playerBase - 4 : FIELD.enemyBase - 4;
  const postX = side === 'player' ? FIELD.playerBase - 3 : FIELD.enemyBase - 2;
  const postTop = SLOT_Y[0];
  return (
    <>
      {/* the wooden tower the weapons stand on */}
      <rect
        x={postX}
        y={postTop}
        width={5}
        height={FIELD.ground - postTop}
        fill="#6b4a2f"
      />
      {Array.from(
        { length: Math.floor((FIELD.ground - postTop) / 4) },
        (_, i) => (
          <rect
            key={i}
            x={postX}
            y={postTop + 3 + i * 4}
            width={5}
            height={0.6}
            fill="#4a3220"
          />
        ),
      )}
      {world.slots[side].map((turret, index) => (
        <g key={index}>
          <rect x={x} y={SLOT_Y[index]} width={8} height={1.5} fill="#5c3b23" />
          <rect
            x={side === 'player' ? x : x + 6}
            y={SLOT_Y[index] + 1.5}
            width={2}
            height={1.5}
            fill="#3d2616"
          />
          {turret && (
            <image
              href={TURRET_SPRITES[side][turret.type]}
              x={x}
              y={SLOT_Y[index] - 8}
              width={8}
              height={8}
              className={styles.pixel}
            />
          )}
        </g>
      ))}
    </>
  );
};

const ProjectileSprite = ({ p }: { p: Projectile }) => {
  const forward = p.side === 'player' ? 1 : -1;
  const span = p.targetX - p.startX || 1;
  const t = Math.min(1, Math.max(0, (p.x - p.startX) / span));
  const endY = FIELD.ground - 9;
  // Shots from towers start high up and come down towards the target
  const baseY = p.fromY === undefined ? endY : p.fromY + (endY - p.fromY) * t;
  if (p.kind === 'laser') {
    return (
      <g>
        <rect
          x={p.x - 3}
          y={baseY - 0.3}
          width={6}
          height={1.4}
          fill="#d4fdff"
          opacity={0.5}
        />
        <rect x={p.x - 3} y={baseY} width={6} height={0.8} fill="#5cf2ff" />
      </g>
    );
  }
  const y = baseY - Math.sin(Math.PI * t) * 8;
  if (p.kind === 'stone') {
    const r = p.fromY === undefined ? 0.8 : 1.4; // catapult stones are bigger
    return (
      <rect x={p.x - r} y={y - r} width={r * 2} height={r * 2} fill="#9aa3ad" />
    );
  }
  const tipX = forward === 1 ? p.x + 1.5 : p.x - 2.5;
  return (
    <g>
      <rect x={p.x - 2} y={y} width={4} height={0.8} fill="#7a4a21" />
      <rect x={tipX} y={y - 0.2} width={1} height={1.2} fill="#cfd8e0" />
    </g>
  );
};

const HpBar = ({
  x,
  label,
  hp,
  color,
  age,
}: {
  x: number;
  label: string;
  hp: number;
  color: string;
  age: string;
}) => (
  <g>
    <rect x={x} y={3} width={60} height={6} fill="#0d1526" />
    <rect x={x + 1} y={4} width={58 * (hp / BASE_HP)} height={4} fill={color} />
    <text
      x={x + 30}
      y={7.4}
      fontSize={3.6}
      fontFamily="monospace"
      fill="#ffffff"
      textAnchor="middle"
    >
      {label} {Math.ceil(hp)}
    </text>
    <text
      x={x + 30}
      y={13}
      fontSize={3.4}
      fontFamily="monospace"
      fill="#c9d6e3"
      textAnchor="middle"
    >
      {age}
    </text>
  </g>
);

// Static parts are memoized so they don't re-render every frame
const Background = memo(function Background() {
  const stars = [
    [70, 14],
    [84, 22],
    [96, 12],
    [110, 26],
    [128, 16],
    [142, 24],
    [156, 13],
    [168, 20],
    [40, 20],
    [196, 18],
  ];
  const trees = [44, 66, 92, 150, 176, 198];
  return (
    <>
      <rect x={0} y={0} width={FIELD.width} height={HEIGHT} fill="#1d2b4a" />
      {stars.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={1}
          height={1}
          fill="#f2f2f2"
        />
      ))}
      {/* moon */}
      <rect x={117} y={4} width={6} height={6} fill="#f6f1d3" />
      <rect x={116} y={5} width={8} height={4} fill="#f6f1d3" />
      <rect x={120} y={5} width={2} height={2} fill="#e2dbb5" />
      {/* hills */}
      <rect x={0} y={68} width={FIELD.width} height={18} fill="#2c3e63" />
      <rect x={30} y={64} width={60} height={4} fill="#2c3e63" />
      <rect x={140} y={62} width={70} height={6} fill="#2c3e63" />
      {/* pine trees */}
      {trees.map((x) => (
        <g key={x}>
          <rect x={x + 3} y={60} width={2} height={2} fill="#1f5135" />
          <rect x={x + 2} y={62} width={4} height={3} fill="#1f5135" />
          <rect x={x + 1} y={65} width={6} height={3} fill="#1f5135" />
          <rect x={x} y={68} width={8} height={4} fill="#1f5135" />
          <rect x={x + 3} y={72} width={2} height={3} fill="#5c3b23" />
          <rect x={x + 2} y={62} width={4} height={1} fill="#e8eef5" />
          <rect x={x + 1} y={65} width={2} height={1} fill="#e8eef5" />
        </g>
      ))}
      {/* snowy ground */}
      <rect x={0} y={75} width={FIELD.width} height={11} fill="#3a4f7a" />
      <rect
        x={0}
        y={FIELD.ground}
        width={FIELD.width}
        height={HEIGHT - FIELD.ground}
        fill="#e8eef5"
      />
      <rect
        x={0}
        y={FIELD.ground}
        width={FIELD.width}
        height={1}
        fill="#ffffff"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x={6 + i * 20}
          y={93}
          width={9}
          height={1}
          fill="#c9d6e3"
        />
      ))}
    </>
  );
});

const TEAM: Record<Side, { main: string; dark: string }> = {
  player: { main: '#d1201b', dark: '#8e0f0c' },
  enemy: { main: '#2f6fd6', dark: '#1b3f8a' },
};

type BuildingProps = { x: number; side: Side };

// Each building returns its pixels and the y where the leader stands
const Cave = ({ x, side }: BuildingProps) => (
  <>
    {/* rocky hill */}
    <rect x={x + 8} y={54} width={10} height={3} fill="#7d746b" />
    <rect x={x + 5} y={57} width={16} height={3} fill="#7d746b" />
    <rect x={x + 3} y={60} width={20} height={4} fill="#7d746b" />
    <rect x={x + 1} y={64} width={24} height={4} fill="#7d746b" />
    <rect x={x} y={68} width={26} height={18} fill="#7d746b" />
    {/* shading and highlights so it looks like stone */}
    {[
      [6, 58, 3],
      [16, 61, 4],
      [3, 66, 3],
      [20, 70, 4],
      [2, 76, 3],
      [21, 79, 3],
    ].map(([dx, y, w]) => (
      <rect
        key={`${dx}-${y}`}
        x={x + dx}
        y={y}
        width={w}
        height={1.5}
        fill="#5e5650"
      />
    ))}
    {[
      [10, 56, 3],
      [5, 62, 2],
      [18, 66, 2],
    ].map(([dx, y, w]) => (
      <rect
        key={`${dx}-${y}`}
        x={x + dx}
        y={y}
        width={w}
        height={1}
        fill="#9a9188"
      />
    ))}
    {/* snow on top */}
    <rect x={x + 8} y={54} width={10} height={1} fill="#ffffff" />
    <rect x={x + 5} y={57} width={3} height={1} fill="#ffffff" />
    <rect x={x + 18} y={57} width={3} height={1} fill="#ffffff" />
    {/* cave opening */}
    <rect x={x + 10} y={70} width={6} height={1} fill="#1a1410" />
    <rect x={x + 8} y={71} width={10} height={2} fill="#1a1410" />
    <rect x={x + 7} y={73} width={12} height={13} fill="#1a1410" />
    {/* campfire by the entrance */}
    <rect x={x + 20} y={84} width={5} height={1} fill="#5c3b23" />
    <rect x={x + 21} y={85} width={3} height={1} fill="#4e2c10" />
    <rect x={x + 21} y={81} width={3} height={3} fill="#ff8a3d" />
    <rect x={x + 22} y={79} width={1} height={2} fill="#f2c94c" />
    <rect x={x + 22} y={82} width={1} height={2} fill="#f2c94c" />
    {/* team flag on a stick */}
    <rect x={x + 3} y={63} width={1} height={8} fill="#5c3b23" />
    <rect x={x + 4} y={63} width={4} height={3} fill={TEAM[side].main} />
    <rect x={x + 4} y={66} width={2} height={1} fill={TEAM[side].main} />
  </>
);

const Castle = ({ x, side }: BuildingProps) => (
  <>
    {/* stone keep */}
    <rect x={x + 2} y={58} width={22} height={28} fill="#8d99a6" />
    {[61, 66, 71, 76, 81].map((y, row) =>
      [0, 1, 2, 3].map((i) => (
        <rect
          key={`${y}-${i}`}
          x={x + 3 + i * 5 + (row % 2) * 2}
          y={y}
          width={3}
          height={1}
          fill="#6f7a86"
        />
      )),
    )}
    {/* battlements */}
    {[2, 7, 12, 17, 21].map((dx) => (
      <rect key={dx} x={x + dx} y={55} width={3} height={3} fill="#8d99a6" />
    ))}
    {[2, 7, 12, 17, 21].map((dx) => (
      <rect key={dx} x={x + dx} y={55} width={3} height={1} fill="#ffffff" />
    ))}
    {/* gate with portcullis */}
    <rect x={x + 10} y={70} width={6} height={1} fill="#2a2a2a" />
    <rect x={x + 9} y={71} width={8} height={1} fill="#2a2a2a" />
    <rect x={x + 8} y={72} width={10} height={14} fill="#2a2a2a" />
    {[9, 11, 13, 15].map((dx) => (
      <rect key={dx} x={x + dx} y={72} width={0.8} height={14} fill="#5d6670" />
    ))}
    {/* arrow slits */}
    <rect x={x + 6} y={63} width={1} height={3} fill="#2a2a2a" />
    <rect x={x + 19} y={63} width={1} height={3} fill="#2a2a2a" />
    {/* hanging team banners */}
    {[3, 20].map((dx) => (
      <g key={dx}>
        <rect x={x + dx} y={59} width={3} height={8} fill={TEAM[side].main} />
        <rect
          x={x + dx + 1}
          y={67}
          width={1}
          height={1}
          fill={TEAM[side].main}
        />
        <rect x={x + dx + 1} y={61} width={1} height={1} fill="#f2c94c" />
      </g>
    ))}
  </>
);

const FutureBase = ({ x, side }: BuildingProps) => (
  <>
    {/* glass dome */}
    <rect x={x + 9} y={52} width={8} height={2} fill="#566782" />
    <rect x={x + 6} y={54} width={14} height={3} fill="#566782" />
    <rect x={x + 3} y={57} width={20} height={3} fill="#566782" />
    <rect x={x + 10} y={53} width={3} height={1} fill="#c8fbff" />
    <rect x={x + 7} y={55} width={2} height={1} fill="#c8fbff" />
    {/* metal body */}
    <rect x={x + 2} y={60} width={22} height={26} fill="#3c4a5e" />
    <rect x={x + 2} y={63} width={22} height={0.8} fill="#5cf2ff" />
    <rect x={x + 2} y={65} width={22} height={2} fill={TEAM[side].main} />
    <rect x={x + 2} y={68} width={22} height={0.8} fill="#5cf2ff" />
    {/* rivets */}
    {[4, 21].map((dx) =>
      [72, 77, 82].map((y) => (
        <rect
          key={`${dx}-${y}`}
          x={x + dx}
          y={y}
          width={1}
          height={1}
          fill="#8d99a6"
        />
      )),
    )}
    {/* glowing door */}
    <rect x={x + 8} y={72} width={10} height={14} fill="#5cf2ff" />
    <rect x={x + 9} y={73} width={8} height={13} fill="#0e1622" />
    <rect x={x + 12.5} y={73} width={1} height={13} fill="#1f3550" />
  </>
);

const BUILDINGS = [Cave, Castle, FutureBase];
// Where the leader stands on top of each building
const ROOF_TOP = [54, 55, 52];

const Base = memo(function Base({ side, age }: { side: Side; age: number }) {
  const x = side === 'player' ? 0 : FIELD.enemyBase;
  const Building = BUILDINGS[age];
  return (
    <g>
      <Building x={x} side={side} />
      {/* the leader on the roof */}
      <image
        href={LEADER_SPRITES[side]}
        x={x + 5}
        y={ROOF_TOP[age] - 15}
        width={16}
        height={16}
        className={styles.pixel}
      />
    </g>
  );
});

export default AbakuaWar;
