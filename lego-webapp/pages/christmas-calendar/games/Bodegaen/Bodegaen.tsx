import { BaseCard, Button, Flex } from '@webkom/lego-bricks';
import { useEffect, useRef, useState } from 'react';
import styles from './Bodegaen.module.css';
import { createFight } from './fight';
import { WALK_IN_MS, createPit, drawFighter } from './pit';
import { BOSS, ORGS, ROSTER } from './roster';
import type { Fight } from './fight';
import type { Fighter } from './roster';
import type { CSSProperties } from 'react';

const PORTRAIT_PX = 4;
const PORTRAIT_SIZE = PORTRAIT_PX * 20;
const MAX_FRAME_MS = 100;
const PLAYER = 0;

type Hud = {
  cooldown: number;
  open: boolean;
  result?: 'won' | 'lost';
};

type Props = {
  onComplete?: () => void;
};

const Portrait = ({ org }: { org: string }) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, PORTRAIT_SIZE / 2, PORTRAIT_SIZE);
    drawFighter(ctx, org, PORTRAIT_PX, 1);
  }, [org]);

  return (
    <canvas
      ref={canvas}
      width={PORTRAIT_SIZE}
      height={PORTRAIT_SIZE}
      className={styles.portrait}
      aria-hidden
    />
  );
};

const FighterCard = ({
  fighter,
  onPick,
}: {
  fighter: Fighter;
  onPick?: () => void;
}) => {
  const org = ORGS[fighter.org];
  const { stats } = fighter;

  return (
    <BaseCard
      className={styles.fighter}
      style={
        { '--fighter': org.color, '--fighter-dark': org.dark } as CSSProperties
      }
    >
      <Flex alignItems="center" gap="var(--spacing-md)">
        <Portrait org={fighter.org} />
        <div>
          <h3 className={styles.name}>{fighter.name}</h3>
          <span className={styles.muted}>{org.label}</span>
        </div>
      </Flex>
      <p className={styles.muted}>{fighter.reputation}</p>
      <dl className={styles.stats}>
        <dt>Liv</dt>
        <dd>{stats.maxHp}</dd>
        <dt>Skade</dt>
        <dd>{(stats.physical + stats.magic).toLocaleString('nb-NO')}</dd>
        <dt>Slag per sek</dt>
        <dd>{stats.attackSpeed.toLocaleString('nb-NO')}</dd>
      </dl>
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
      {onPick && (
        <Button className={styles.pick} onPress={onPick}>
          Velg {fighter.name}
        </Button>
      )}
    </BaseCard>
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
  const fight = useRef<Fight>();
  const [hud, setHud] = useState<Hud>({ cooldown: 0, open: false });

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
      pit.draw(now, entered, clock);

      const status = game.status(PLAYER);
      const winner = game.winner();
      const next: Hud = {
        cooldown: Math.ceil(status.abilityInMs / 1000),
        open: status.abilityOpen,
        result:
          winner === undefined ? undefined : winner === PLAYER ? 'won' : 'lost',
      };
      setHud((prev) =>
        prev.cooldown === next.cooldown &&
        prev.open === next.open &&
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

  const waiting =
    hud.cooldown > 0 ? `${hud.cooldown} s` : hud.open ? undefined : 'ikke ennå';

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

      <Flex wrap justifyContent="center" gap="var(--spacing-md)">
        <Button
          dark
          className={styles.action}
          disabled={!!hud.result}
          onPressStart={() => fight.current?.attack(PLAYER)}
        >
          Angrip <kbd className={styles.key}>Mellomrom</kbd>
        </Button>
        <Button
          secondary
          className={styles.action}
          disabled={!!hud.result || hud.cooldown > 0 || !hud.open}
          onPressStart={() => fight.current?.cast(PLAYER)}
        >
          {fighter.ability.name}
          {waiting ? (
            <span className={styles.waiting}>{waiting}</span>
          ) : (
            <kbd className={styles.key}>E</kbd>
          )}
        </Button>
      </Flex>

      <div className={styles.fighters}>
        <FighterCard fighter={fighter} />
        <FighterCard fighter={BOSS} />
      </div>
    </>
  );
};

const Bodegaen = ({ onComplete }: Props) => {
  const [fighter, setFighter] = useState<Fighter>();
  const [round, setRound] = useState(0);

  return (
    <div className={styles.game}>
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
        <>
          <p>
            Velg en kjemper og slå {BOSS.name} fra Hovedstyret. Du angriper selv
            og bestemmer når spesialangrepet skal brukes.
          </p>
          <div className={styles.fighters}>
            {ROSTER.map((option) => (
              <FighterCard
                key={option.name}
                fighter={option}
                onPick={() => setFighter(option)}
              />
            ))}
          </div>
          <h3>Motstanderen</h3>
          <div className={styles.fighters}>
            <FighterCard fighter={BOSS} />
          </div>
        </>
      )}
    </div>
  );
};

export default Bodegaen;
