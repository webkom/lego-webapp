import { Button, Icon } from '@webkom/lego-bricks';
import cx from 'classnames';
import { GraduationCap, Lock, Sparkles, Swords } from 'lucide-react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { screenToWorld } from '../engine/camera';
import { getMove, isMoveKey, runLoop } from '../engine/loop';
import { GradeInfo, KindInfo } from './Info';
import styles from './JuleRts.module.css';
import KindIcon from './KindIcon';
import { BUILDINGS, GRADES, STATS } from './data';
import {
  STORM_START,
  bonus,
  canAdvance,
  canBuild,
  canLearn,
  canTrain,
  getBase,
  getRoom,
  getSpots,
  getUnits,
  hasFreeElf,
  isBuilding,
  isSoldier,
  isUnlocked,
} from './game';
import { LEADERS, SKILL_GOLD } from './leaders';
import { HEIGHT, WIDTH } from './map';
import { draw, getMinimap, getZoom, isDrag } from './render';
import { GOLD, LOGS, SPRITES } from './sprites';
import {
  createVision,
  entityAt,
  isFree,
  nodeAt,
  revealMap,
  updateVision,
} from './vision';
import type { BuildingKind, Cost, Kind, Side, UnitKind } from './data';
import type { Action, Entity, Game } from './game';
import type { Skill } from './leaders';
import type { Match } from './match';
import type { Controls, Drag } from './render';
import type { View } from '../engine/camera';
import type { Vec } from '../engine/math';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';

const REFRESH_SECONDS = 0.2;
const CAMERA_SPEED = 700;
const LUKE_ARMY = 7;
/** The keys of the buttons, which are in the same order on the keyboard */
const SHORTCUTS = [...'123456zxcvbn'];

const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const getHint = (game: Game, side: Side, placing: BuildingKind | null) => {
  if (placing) {
    return `Trykk på kartet for å bygge. ${STATS[placing].name} ${STATS[placing].hint}.`;
  }
  if (!getUnits(game, side).some((e) => e.kind === 'elf')) {
    return 'Du har ingen nisser igjen! Tren nye gratis.';
  }
  const own = game.entities.filter((e) => e.side === side);
  if (!own.some((e) => e.kind === 'barracks')) {
    return 'Bygg en kaserne for å trene soldater.';
  }
  if (getUnits(game, side).length >= getRoom(game, side)) {
    return 'Det er fullt! Bygg en hytte.';
  }
  return 'Ingen i kø.';
};

/** Guides the player through the easy game, one step at a time */
const getGoal = (game: Game, side: Side) =>
  getUnits(game, side).filter(isSoldier).length < LUKE_ARMY
    ? `Tren julerobotter til du har ${LUKE_ARMY}`
    : 'Hæren er klar. Trykk på Angrip!';

const Price = ({ wood, gold }: Cost) => (
  <span className={styles.price}>
    {wood + gold === 0 && 'Gratis'}
    {wood > 0 && (
      <>
        {wood}
        <img src={LOGS.src} alt="ved" />
      </>
    )}
    {gold > 0 && (
      <>
        {gold}
        <img src={GOLD.src} alt="gull" />
      </>
    )}
  </span>
);

type Control = {
  label: string;
  icon: ReactNode;
  price?: ReactNode;
  info?: Kind | 'grade';
  isActive?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
};

/** Puts the info next to a point on the map, on the side with the most room */
const getInfoPosition = (view: View, at: Vec): CSSProperties => {
  const { width, height } = view.ctx.canvas;
  const x = 50 + (100 * (at.x - view.cx) * view.scale) / width;
  const y = 50 + (100 * (at.y - view.cy) * view.scale) / height;
  return {
    ...(x < 50 ? { left: `${x}%` } : { right: `${100 - x}%` }),
    ...(y < 50 ? { top: `${y}%` } : { bottom: `${100 - y}%` }),
  };
};

type SkillBranchProps = {
  game: Game;
  side: Side;
  skill: Skill;
  path: number[];
  onLearn: (path: number[]) => void;
};

/** A skill, and the paths that continue from it */
const SkillBranch = ({
  game,
  side,
  skill,
  path,
  onLearn,
}: SkillBranchProps) => {
  const taken = game.sides[side].skills;
  const isOpen = path.every((choice, i) => choice === (taken[i] ?? choice));
  const isLearned = isOpen && path.length <= taken.length;
  return (
    <div className={styles.branch}>
      <button
        type="button"
        className={cx(
          styles.skill,
          isLearned && styles.learned,
          !isOpen && styles.closed,
        )}
        disabled={!canLearn(game, side, path)}
        onClick={() => onLearn(path)}
      >
        <strong>{skill.name}</strong>
        <span>{skill.description}</span>
        {isLearned && <span>Lært!</span>}
        {!isOpen && <span>Stengt</span>}
        {isOpen && !isLearned && (
          <Price wood={0} gold={SKILL_GOLD[path.length - 1]} />
        )}
      </button>
      {skill.next && (
        <div className={styles.paths}>
          {skill.next.map((next, i) => (
            <SkillBranch
              key={next.name}
              game={game}
              side={side}
              skill={next}
              path={[...path, i]}
              onLearn={onLearn}
            />
          ))}
        </div>
      )}
    </div>
  );
};

type Props = {
  match: Match;
  onWin: () => void;
  onExit: () => void;
};

const GameView = ({ match, onWin, onExit }: Props) => {
  // The game object is mutated by the game loop, and refresh() shows the result
  const { game, side: me } = match;
  const [vision] = useState(() => createVision(me));
  const [placing, setPlacing] = useState<BuildingKind | null>(null);
  const [showSkills, setShowSkills] = useState(false);
  const [hovered, setHovered] = useState<Control['info'] | null>(null);
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Vec>({ x: 0, y: 0 });
  const view = useRef<View | null>(null);
  const selected = useRef<number[]>([]);
  const drag = useRef<Drag | null>(null);
  const marker = useRef<Controls['marker']>(null);
  const pointer = useRef<Vec | null>(null);
  const fingers = useRef(new Map<number, Vec>());
  const usingMinimap = useRef(false);
  const keys = useRef(new Set<string>());
  const shortcuts = useRef<Record<string, () => void>>({});
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  const isLuke = match.mode === 'luke';
  const isOut = !getBase(game, me);
  const playing = game.winner === null && !isOut;
  // Other players do not wait while someone reads about skills
  const paused = showSkills && match.mode === 'bot';

  const act = (action: Action) => {
    match.act(action);
    refresh();
  };

  useEffect(() => {
    const base = getBase(game, me);
    if (base) camera.current = { x: base.x, y: base.y };
  }, [game, me]);

  useEffect(() => {
    if (!playing) return;
    const pressed = keys.current;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (isMoveKey(key)) {
        e.preventDefault();
        pressed.add(key);
      } else if (!e.repeat) {
        shortcuts.current[key]?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => pressed.delete(e.key.toLowerCase());
    const onBlur = () => pressed.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      pressed.clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [playing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let refreshed = 0;
    let isOver = false;

    return runLoop((dt, now) => {
      if (!paused && !isOver) {
        match.update(dt);
        if (isLuke) revealMap(vision);
        else updateVision(vision, game);
        isOver = game.winner !== null;
        if (game.winner === vision.side) onWinRef.current();
        if (isOver || now - refreshed > REFRESH_SECONDS) {
          refreshed = now;
          refresh();
        }
      }

      const move = getMove(keys.current);
      view.current = draw(canvas, game, vision, {
        camera: {
          x: camera.current.x + move.x * CAMERA_SPEED * dt,
          y: camera.current.y + move.y * CAMERA_SPEED * dt,
        },
        selected: selected.current,
        drag: drag.current,
        marker: marker.current,
        placing,
        pointer: pointer.current,
      });
      // The view stops at the edge of the map
      camera.current = { x: view.current.cx, y: view.current.cy };
    });
  }, [match, game, vision, isLuke, paused, placing]);

  const toScreen = (e: PointerEvent<HTMLCanvasElement>): Vec => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const toMap = (e: PointerEvent<HTMLCanvasElement>) =>
    screenToWorld(view.current, e.currentTarget, e.clientX, e.clientY);

  const followMinimap = (e: PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toScreen(e);
    const minimap = getMinimap(e.currentTarget);
    const at = {
      x: (x - minimap.x) / minimap.width,
      y: (y - minimap.y) / minimap.height,
    };
    const isInside = at.x >= 0 && at.x <= 1 && at.y >= 0 && at.y <= 1;
    if (isInside || usingMinimap.current) {
      camera.current = { x: at.x * WIDTH, y: at.y * HEIGHT };
    }
    return isInside;
  };

  const order = (to: Vec) => {
    const units = getUnits(game, me).filter((e) =>
      selected.current.includes(e.id),
    );
    if (units.length === 0) return;
    act({
      type: 'order',
      units: units.map((e) => e.id),
      to,
      target: entityAt(game, vision, to)?.id,
      node: nodeAt(game, vision, to)?.id,
    });
    marker.current = { ...to, time: performance.now() };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const point = toMap(e);
    if (!playing || !point) return;
    if (e.button === 2) {
      if (placing) setPlacing(null);
      else order(point);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, toScreen(e));
    pointer.current = point;
    drag.current = null;
    if (fingers.current.size > 1) return;
    usingMinimap.current = followMinimap(e);
    if (!usingMinimap.current) drag.current = { from: point, to: point };
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const finger = fingers.current.get(e.pointerId);
    if (finger && fingers.current.size > 1) {
      // Two fingers move the map
      const { x, y } = toScreen(e);
      const zoom = getZoom(e.currentTarget) * fingers.current.size;
      camera.current = {
        x: camera.current.x - (x - finger.x) / zoom,
        y: camera.current.y - (y - finger.y) / zoom,
      };
      fingers.current.set(e.pointerId, { x, y });
      return;
    }
    const point = toMap(e);
    pointer.current = point;
    if (usingMinimap.current) followMinimap(e);
    else if (drag.current && point) drag.current.to = point;
  };

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    usingMinimap.current = false;
    if (!drag.current) return;
    const { from, to } = drag.current;
    if (placing) {
      const spots = getSpots(placing, from, to).filter((spot) =>
        isFree(game, vision, placing, spot),
      );
      if (spots.length > 0 && canBuild(game, me, placing)) {
        const builders = selected.current;
        act({ type: 'build', kind: placing, spots, builders });
        setPlacing(null);
      }
    } else if (isDrag(drag.current)) {
      const inside = getUnits(game, me).filter(
        (u) =>
          u.x > Math.min(from.x, to.x) - 8 &&
          u.x < Math.max(from.x, to.x) + 8 &&
          u.y > Math.min(from.y, to.y) - 8 &&
          u.y < Math.max(from.y, to.y) + 8,
      );
      // Keep the elves at work when a box also contains soldiers
      const soldiers = inside.filter(isSoldier);
      const units = soldiers.length > 0 ? soldiers : inside;
      selected.current = units.map((u) => u.id);
    } else {
      const hit = entityAt(game, vision, to);
      if (hit?.side === me && !isBuilding(hit)) selected.current = [hit.id];
      else order(to);
    }
    drag.current = null;
  };

  const onPointerCancel = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    usingMinimap.current = false;
    drag.current = null;
  };

  const { wood, gold, queue, grade, leader: own } = game.sides[me];
  const icons = SPRITES[own][grade];
  const { soldiers, special } = LEADERS[own];
  const units: UnitKind[] = ['elf', ...(isLuke ? [soldiers[0]] : soldiers)];
  const buildings = [...BUILDINGS, special];

  const select = (isWanted: (e: Entity) => boolean) => {
    const wanted = getUnits(game, me).filter(isWanted);
    selected.current = wanted.map((e) => e.id);
  };

  const describe = (kind: Kind) => ({
    label: STATS[kind].name,
    icon: <KindIcon kind={kind} icons={icons} />,
    price: !isUnlocked(game, me, kind) ? (
      <Icon iconNode={<Lock />} size={14} />
    ) : kind === 'elf' && hasFreeElf(game, me) ? (
      <Price wood={0} gold={0} />
    ) : (
      <Price {...STATS[kind].cost} />
    ),
    info: kind,
  });

  const allControls: Control[] = [
    ...units.map((kind) => ({
      ...describe(kind),
      isDisabled: !canTrain(game, me, kind),
      onPress: () => act({ type: 'train', kind }),
    })),
    {
      label: 'Marker hæren',
      icon: <Icon iconNode={<Swords />} size={24} />,
      onPress: () => select(isSoldier),
    },
    {
      label: 'Ferdigheter',
      icon: <Icon iconNode={<Sparkles />} size={24} />,
      onPress: () => setShowSkills(!showSkills),
    },
    ...buildings.map((kind) => ({
      ...describe(kind),
      isActive: placing === kind,
      isDisabled: !canBuild(game, me, kind),
      onPress: () => setPlacing(placing === kind ? null : kind),
    })),
    {
      label: 'Ta eksamen',
      icon: <Icon iconNode={<GraduationCap />} size={24} />,
      price: GRADES[grade + 1] && (
        <Price wood={0} gold={GRADES[grade + 1].gold} />
      ),
      info: 'grade',
      isDisabled: !canAdvance(game, me),
      onPress: () => act({ type: 'advance' }),
    },
  ];

  const attack = () => {
    const army = getUnits(game, me).filter(isSoldier);
    const target = game.entities.find(
      (e) => e.kind === 'base' && e.side !== me,
    );
    if (!target) return;
    act({
      type: 'order',
      units: army.map((e) => e.id),
      to: { x: target.x, y: target.y },
      target: target.id,
    });
  };

  const hasBarracks = game.entities.some(
    (e) => e.side === me && e.kind === 'barracks',
  );
  const controls: Control[] = isLuke
    ? [
        ...allControls.slice(0, units.length),
        {
          label: 'Angrip!',
          icon: <Icon iconNode={<Swords />} size={24} />,
          onPress: attack,
        },
        ...allControls.filter(
          ({ info }) => info === 'barracks' && !hasBarracks,
        ),
      ]
    : allControls;

  const escape = () => {
    setPlacing(null);
    setShowSkills(false);
  };
  // Only closing works while the skill tree covers the controls
  shortcuts.current = showSkills
    ? { escape }
    : {
        ...Object.fromEntries(
          controls.map(({ isDisabled, onPress }, i) => [
            SHORTCUTS[i],
            () => !isDisabled && onPress(),
          ]),
        ),
        q: () => select((e) => e.kind === 'elf'),
        h: () => {
          const base = getBase(game, me);
          if (base) camera.current = { x: base.x, y: base.y };
        },
        escape,
      };

  // A control can disappear while hovered, and then never gets the pointer leaving
  const info = controls.some((c) => c.info === hovered) ? hovered : null;

  const isDragging = drag.current !== null && isDrag(drag.current);
  const at = placing || showSkills || isDragging ? null : pointer.current;
  const pointed = at && playing ? entityAt(game, vision, at) : undefined;
  const winner = game.winner === null ? null : game.sides[game.winner];

  return (
    <div className={styles.game}>
      <div className={styles.status}>
        <span className={styles.price}>
          {wood}
          <img src={LOGS.src} alt="ved" />
          {!isLuke && (
            <>
              {Math.floor(gold)}
              <img src={GOLD.src} alt="gull" />
            </>
          )}
        </span>
        <span>
          {getUnits(game, me).length}/{getRoom(game, me)} abakuaer
        </span>
        <span>
          {game.time > STORM_START
            ? 'Snøstormen river ned verkstedene!'
            : isLuke
              ? getGoal(game, me)
              : `Snøstorm om ${formatTime(STORM_START - game.time)}`}
        </span>
      </div>

      <div className={styles.board}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={() => {
            pointer.current = null;
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
        {!playing && (
          <div className={styles.overlay}>
            <h2>
              {game.winner === me
                ? 'Du vant! Luken er fullført.'
                : 'Verkstedet ditt falt!'}
            </h2>
            {winner && game.winner !== me && (
              <p>{LEADERS[winner.leader].name} vant.</p>
            )}
            {!winner && (
              <p>
                De andre kjemper fortsatt.
                {match.mode === 'host' &&
                  ' Du er vert, så spillet stopper for dem hvis du går nå.'}
              </p>
            )}
            <Button dark onPress={onExit}>
              Tilbake til menyen
            </Button>
          </div>
        )}
        {playing && showSkills && (
          <div className={styles.overlay}>
            <p>Velg én vei gjennom treet. Da stenges den andre for godt.</p>
            <div className={styles.skillTree}>
              <SkillBranch
                game={game}
                side={me}
                skill={LEADERS[own].skills}
                path={[0]}
                onLearn={(path) => act({ type: 'learn', path })}
              />
            </div>
            <Button dark onPress={() => setShowSkills(false)}>
              Tilbake til kampen
            </Button>
          </div>
        )}
        {info && playing && (
          <div className={styles.info}>
            {info === 'grade' ? (
              <GradeInfo game={game} side={me} />
            ) : (
              <KindInfo game={game} side={me} kind={info} />
            )}
          </div>
        )}
        {!info && pointed && at && view.current && (
          <div
            className={styles.info}
            style={getInfoPosition(view.current, at)}
          >
            <KindInfo
              game={game}
              side={pointed.side}
              kind={pointed.kind}
              entity={pointed}
            />
          </div>
        )}
      </div>

      <div className={cx(styles.controls, isLuke && styles.simple)}>
        <div className={styles.queue}>
          {(placing || queue.length === 0) && getHint(game, me, placing)}
          {!placing &&
            queue.map(({ kind, progress }, i) => (
              <span key={i} className={styles.queued}>
                <KindIcon kind={kind} icons={icons} />
                {progress > 0 && (
                  <>
                    {Math.ceil(
                      ((1 - progress) * STATS[kind].seconds) /
                        bonus(game, me, 'training', kind),
                    )}{' '}
                    s
                    <progress aria-label="Trening" value={progress} />
                  </>
                )}
              </span>
            ))}
        </div>
        {controls.map(({ info, ...control }, i) => (
          <div
            key={control.label}
            className={styles.control}
            onPointerEnter={() => setHovered(info ?? null)}
            onPointerLeave={() => setHovered(null)}
          >
            <Button
              aria-label={control.label}
              aria-keyshortcuts={SHORTCUTS[i]}
              className={cx(styles.button, control.isActive && styles.active)}
              disabled={!playing || control.isDisabled}
              onPress={control.onPress}
            >
              {control.icon}
              <span className={styles.name}>{control.label}</span>
              {control.price}
            </Button>
            <kbd className={styles.key}>{SHORTCUTS[i].toUpperCase()}</kbd>
          </div>
        ))}
      </div>
      <p className={styles.keys}>
        <kbd>WASD</kbd> flytt kartet · <kbd>H</kbd> gå til verkstedet ·{' '}
        <kbd>Q</kbd> marker nissene · <kbd>Esc</kbd> avbryt
      </p>
    </div>
  );
};

export default GameView;
