import { Button, Flex, Icon } from '@webkom/lego-bricks';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './Bodegaen.module.css';
import { createFight } from './fight';
import { WALK_IN_MS, createPit, drawFighter, paintWall } from './pit';
import { BOSS, ORGS, RADAR_AXES, ROSTER } from './roster';
import type { Fight } from './fight';
import type { Fighter } from './roster';
import type { CSSProperties } from 'react';

const PORTRAIT_CELLS = 20;
const CARD_PX = 4;
const STAGE_PX = 8;
const THUMB_PX = 2;
const BACKDROP_PX = 4;
const STAGE_FLOOR = 0.8;
const SWIPE_PX = 40;
const RADAR_R = 40;
const RADAR_RINGS = [2.5, 5, 7.5, 10];
const MAX_FRAME_MS = 100;
const PLAYER = 0;

type Hud = {
  attack: boolean;
  special: boolean;
  gated: boolean;
  result?: 'won' | 'lost';
};

type Slide = {
  index: number;
  from: number;
};

type Props = {
  onComplete?: () => void;
};

const colorsOf = (fighter: Fighter) => {
  const { color, dark, light } = ORGS[fighter.org];
  return {
    '--fighter': color,
    '--fighter-dark': dark,
    '--fighter-light': light,
  } as CSSProperties;
};

const statsOf = ({ stats }: Fighter) => [
  ['Liv', stats.maxHp.toLocaleString('nb-NO')],
  ['Skade', (stats.physical + stats.magic).toLocaleString('nb-NO')],
  ['Slag/sek', stats.attackSpeed.toLocaleString('nb-NO')],
  ['Rustning', stats.armor.toLocaleString('nb-NO')],
  ['Magivern', stats.resist.toLocaleString('nb-NO')],
  ['Krit', `${Math.round(stats.crit * 100)} %`],
];

const turn =
  (by: number) =>
  ({ index }: Slide): Slide => ({
    index: (index + by + ROSTER.length) % ROSTER.length,
    from: by,
  });

const radarPoint = (i: number, r: number) => {
  const angle = ((i * 60 - 90) * Math.PI) / 180;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
};

const radarPolygon = (values: number[]) =>
  values.map((v, i) => radarPoint(i, (v / 10) * RADAR_R).join(',')).join(' ');

const Portrait = ({ org, px }: { org: string; px: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = px * PORTRAIT_CELLS;

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size);
    drawFighter(ctx, org, px, 1);
  }, [org, px, size]);

  return (
    <canvas
      ref={canvas}
      width={size}
      height={size}
      className={styles.portrait}
      aria-hidden
    />
  );
};

const Backdrop = () => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      const wall = paintWall(
        el.clientWidth,
        el.clientHeight,
        el.clientHeight * STAGE_FLOOR,
        BACKDROP_PX,
      );
      el.width = wall.width;
      el.height = wall.height;
      el.getContext('2d')?.drawImage(wall, 0, 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={canvas} className={styles.backdrop} aria-hidden />;
};

const Radar = ({ values }: { values: number[] }) => (
  <svg className={styles.radar} viewBox="-86 -56 172 112" role="img">
    <title>
      {RADAR_AXES.map((axis, i) => `${axis} ${values[i]}`).join(', ')}
    </title>
    {RADAR_RINGS.map((ring) => (
      <polygon
        key={ring}
        className={styles.radarRing}
        points={radarPolygon(RADAR_AXES.map(() => ring))}
      />
    ))}
    {RADAR_AXES.map((axis, i) => {
      const [x, y] = radarPoint(i, RADAR_R);
      const [labelX, labelY] = radarPoint(i, RADAR_R + 7);
      return (
        <g key={axis}>
          <line className={styles.radarRing} x2={x} y2={y} />
          <text
            className={styles.radarLabel}
            x={labelX}
            y={labelY}
            textAnchor={
              Math.abs(labelX) < 1 ? 'middle' : labelX > 0 ? 'start' : 'end'
            }
            dominantBaseline={
              labelY < -RADAR_R
                ? 'auto'
                : labelY > RADAR_R
                  ? 'hanging'
                  : 'middle'
            }
          >
            {axis}
          </text>
        </g>
      );
    })}
    <polygon className={styles.radarShape} points={radarPolygon(values)} />
  </svg>
);

const FighterName = ({ fighter }: { fighter: Fighter }) => (
  <div>
    <h3 className={styles.name}>{fighter.name}</h3>
    <span className={styles.faint}>{ORGS[fighter.org].label}</span>
  </div>
);

const FighterSheet = ({ fighter }: { fighter: Fighter }) => (
  <>
    <div className={styles.summary}>
      <dl className={styles.stats}>
        {statsOf(fighter).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Radar values={fighter.radar} />
    </div>
    <p className={styles.faint}>{fighter.reputation}</p>
    <dl className={styles.kit}>
      {fighter.passives.map((passive) => (
        <div key={passive.name}>
          <dt>Passiv: {passive.name}</dt>
          <dd>{passive.text}</dd>
        </div>
      ))}
      <div>
        <dt>Spesial: {fighter.ability.name}</dt>
        <dd>{fighter.ability.text}</dd>
      </div>
    </dl>
  </>
);

const FighterCard = ({ fighter }: { fighter: Fighter }) => (
  <div className={styles.card} style={colorsOf(fighter)}>
    <Flex alignItems="center" gap="var(--spacing-md)">
      <Portrait org={fighter.org} px={CARD_PX} />
      <FighterName fighter={fighter} />
    </Flex>
    <FighterSheet fighter={fighter} />
  </div>
);

const Versus = () => (
  <p className={styles.versus}>
    <span>VS</span>
  </p>
);

const Selection = ({ onPick }: { onPick: (fighter: Fighter) => void }) => {
  const [slide, setSlide] = useState<Slide>({ index: 0, from: 0 });
  const swipeFrom = useRef(0);
  const fighter = ROSTER[slide.index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') setSlide(turn(-1));
      if (e.key === 'ArrowRight') setSlide(turn(1));
      if (e.key === 'Enter' && !target.closest('button, a')) onPick(fighter);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fighter, onPick]);

  return (
    <>
      <p className={styles.intro}>
        Velg en kjemper og slå {BOSS.name} fra Hovedstyret. Du angriper selv og
        bestemmer når spesialangrepet skal brukes.
        <span className={styles.hint}>
          {' '}
          Bla med piltastene og velg med Enter.
        </span>
      </p>

      <div className={styles.card} style={colorsOf(fighter)}>
        <div
          className={styles.stage}
          onPointerDown={(e) => {
            swipeFrom.current = e.clientX;
          }}
          onPointerUp={(e) => {
            const moved = e.clientX - swipeFrom.current;
            if (Math.abs(moved) > SWIPE_PX) setSlide(turn(moved < 0 ? 1 : -1));
          }}
        >
          <Backdrop />
          <div
            key={fighter.name}
            className={styles.stand}
            style={{ '--from': slide.from } as CSSProperties}
          >
            <Portrait org={fighter.org} px={STAGE_PX} />
          </div>
          <button
            type="button"
            className={`${styles.arrow} ${styles.prev}`}
            aria-label="Forrige kjemper"
            onClick={() => setSlide(turn(-1))}
          >
            <Icon iconNode={<ChevronLeft />} size={28} />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.next}`}
            aria-label="Neste kjemper"
            onClick={() => setSlide(turn(1))}
          >
            <Icon iconNode={<ChevronRight />} size={28} />
          </button>
          <span className={styles.count}>
            {slide.index + 1} / {ROSTER.length}
          </span>
        </div>

        <div className={styles.heading} aria-live="polite">
          <FighterName fighter={fighter} />
          <Button
            className={styles.pick}
            aria-label={`Velg ${fighter.name}`}
            onPress={() => onPick(fighter)}
          >
            Velg
          </Button>
        </div>
        <FighterSheet fighter={fighter} />
      </div>

      <div className={styles.strip}>
        {ROSTER.map((option, i) => (
          <button
            key={option.name}
            type="button"
            className={styles.thumb}
            style={colorsOf(option)}
            aria-label={option.name}
            aria-pressed={i === slide.index}
            onClick={() =>
              setSlide({ index: i, from: Math.sign(i - slide.index) })
            }
          >
            <Portrait org={option.org} px={THUMB_PX} />
          </button>
        ))}
      </div>

      <Versus />
      <FighterCard fighter={BOSS} />
    </>
  );
};

const Arena = ({
  fighter,
  onWin,
  onRematch,
  onBack,
}: {
  fighter: Fighter;
  onWin?: () => void;
  onRematch: () => void;
  onBack: () => void;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const fight = useRef<Fight>();
  const [hud, setHud] = useState<Hud>({
    attack: false,
    special: false,
    gated: false,
  });

  useEffect(() => {
    if (!canvas.current) return;
    const game = createFight([fighter.stats, BOSS.stats], [true, false]);
    const pit = createPit(
      canvas.current,
      game,
      [fighter.org, BOSS.org],
      [fighter.name, BOSS.name],
      [fighter.ability.name, BOSS.ability.name],
    );
    fight.current = game;
    canvas.current.scrollIntoView({ block: 'center' });
    let frame = 0;
    let last = performance.now();
    let entered = 0;
    let clock = 0;

    const loop = (now: number) => {
      const elapsed = Math.min(now - last, MAX_FRAME_MS);
      last = now;
      entered += elapsed;
      if (entered > WALK_IN_MS) clock += elapsed;
      game.advance(clock);
      const over = pit.draw(now, entered, clock);

      const status = game.status(PLAYER);
      const winner = game.winner();
      const ended = winner !== undefined;
      const charged = status.abilityCharge === 1;
      const next: Hud = {
        attack: !ended && status.attackCharge === 1,
        special: !ended && charged && status.abilityOpen,
        gated: charged && !status.abilityOpen,
        result: over ? (winner === PLAYER ? 'won' : 'lost') : undefined,
      };
      actions.current?.style.setProperty(
        '--attack',
        `${ended ? 0 : status.attackCharge}`,
      );
      actions.current?.style.setProperty(
        '--special',
        `${ended ? 0 : status.abilityCharge}`,
      );
      setHud((prev) =>
        prev.attack === next.attack &&
        prev.special === next.special &&
        prev.gated === next.gated &&
        prev.result === next.result
          ? prev
          : next,
      );
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === ' ') {
        e.preventDefault();
        game.attack(PLAYER);
      }
      if (e.key.toLowerCase() === 'e') game.cast(PLAYER);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      pit.dispose();
    };
  }, [fighter]);

  useEffect(() => {
    if (hud.result === 'won') onWin?.();
  }, [hud.result, onWin]);

  return (
    <>
      <div className={styles.board}>
        <canvas
          ref={canvas}
          className={styles.pit}
          role="img"
          aria-label={`${fighter.name} mot ${BOSS.name} i buret`}
        />
        {hud.result && (
          <div className={styles.result} role="status">
            <strong>
              {hud.result === 'won'
                ? 'Du vant! Luken er fullført.'
                : `${BOSS.name} vant. Saken er avgjort.`}
            </strong>
            <Flex wrap justifyContent="center" gap="var(--spacing-sm)">
              <Button onPress={onRematch}>Spill igjen</Button>
              <Button onPress={onBack}>Bytt kjemper</Button>
            </Flex>
          </div>
        )}
      </div>

      <div ref={actions} className={styles.actions} style={colorsOf(fighter)}>
        <Button
          className={`${styles.action} ${styles.attack}`}
          disabled={!!hud.result || !hud.attack}
          onPressStart={() => fight.current?.attack(PLAYER)}
        >
          Angrip <kbd className={styles.key}>Mellomrom</kbd>
        </Button>
        <Button
          className={`${styles.action} ${styles.special}`}
          disabled={!!hud.result || !hud.special}
          onPressStart={() => fight.current?.cast(PLAYER)}
        >
          {fighter.ability.name}
          {hud.gated ? (
            <span className={styles.waiting}>ikke ennå</span>
          ) : (
            <kbd className={styles.key}>E</kbd>
          )}
        </Button>
      </div>

      <div className={styles.fighters}>
        <FighterCard fighter={fighter} />
        <Versus />
        <FighterCard fighter={BOSS} />
      </div>
    </>
  );
};

const Bodegaen = ({ onComplete }: Props) => {
  const [fighter, setFighter] = useState<Fighter>();
  const [round, setRound] = useState(0);

  return (
    <div className={fighter ? styles.game : styles.selection}>
      <div>
        <h2 className={styles.title}>Bodegaen</h2>
        <p className={styles.muted}>
          Julefreden er brutt. To går inn i buret. Én går ut.
        </p>
      </div>

      {fighter ? (
        <Arena
          key={round}
          fighter={fighter}
          onWin={onComplete}
          onRematch={() => setRound(round + 1)}
          onBack={() => setFighter(undefined)}
        />
      ) : (
        <Selection onPick={setFighter} />
      )}
    </div>
  );
};

export default Bodegaen;
