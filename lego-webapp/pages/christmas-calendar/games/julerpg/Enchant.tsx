import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { ArrowLeft, Coins } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './JuleRpg.module.css';
import { ItemSprite } from './PixelIcon';
import {
  FAIL_STACK_BONUS,
  RARITY_COLORS,
  baseUpgradeChance,
  canUpgrade,
  statsAt,
  upgradeChance,
  upgradeCost,
} from './data';
import type { Item, ItemStats } from './data';
import type { Game } from './game';
import type { CSSProperties } from 'react';

const CHARGE_MS = 1300;
const RESULT_MS = 2200;

const STAT_LABELS: [keyof ItemStats, string][] = [
  ['atk', 'Angrep'],
  ['def', 'Forsvar'],
  ['hp', 'Liv'],
  ['crit', 'Teknikk'],
  ['haste', 'Fart'],
];

type Phase = 'idle' | 'charging' | 'success' | 'fail';

export const Enchant = ({
  game,
  item,
  onBack,
}: {
  game: Game;
  item: Item;
  onBack: () => void;
}) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState(0);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const plus = item.upgrade ?? 0;
  const maxed = !canUpgrade(item);
  const cost = upgradeCost(item);
  const chance = upgradeChance(item);
  const base = baseUpgradeChance(item);
  const fails = item.fails ?? 0;
  const current = statsAt(item, plus);
  const next = statsAt(item, plus + 1);
  const busy = phase === 'charging';

  const start = () => {
    setPhase('charging');
    setRun((n) => n + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const result = game.upgrade(item);
      if (result === null) {
        setPhase('idle');
        return;
      }
      setPhase(result ? 'success' : 'fail');
      timer.current = window.setTimeout(() => setPhase('idle'), RESULT_MS);
    }, CHARGE_MS);
  };

  return (
    <div className={styles.enchant}>
      <div className={styles.enchantHead}>
        <Button flat onPress={onBack} disabled={busy}>
          <ArrowLeft size={16} /> Tilbake
        </Button>
        <strong style={{ color: RARITY_COLORS[item.rarity] }}>
          {item.name}
          {plus > 0 && ` +${plus}`}
        </strong>
      </div>

      <div
        key={run}
        className={cx(styles.forge, styles[`forge-${phase}`])}
        style={{ '--rarity': RARITY_COLORS[item.rarity] } as CSSProperties}
      >
        <svg className={styles.forgeRing} viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="46" />
          <circle cx="50" cy="50" r="46" className={styles.forgeCharge} />
        </svg>
        <div className={styles.forgeRays} />
        <div className={styles.forgeItem}>
          <ItemSprite item={item} size={88} />
        </div>
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            className={styles.forgeSpark}
            style={{ '--a': `${i * 30}deg` } as CSSProperties}
          />
        ))}
        {phase === 'success' && (
          <strong className={styles.forgePop}>+{plus}!</strong>
        )}
        {phase === 'fail' && (
          <strong className={styles.forgeFailText}>
            Mislyktes
            <span>+{FAIL_STACK_BONUS}% neste gang</span>
          </strong>
        )}
      </div>

      {maxed ? (
        <p className={styles.enchantMaxed}>Gjenstanden er fullt oppgradert.</p>
      ) : (
        <>
          <div className={styles.enchantLevels}>
            <span>+{plus}</span>
            <span>→</span>
            <span className={styles.enchantNext}>+{plus + 1}</span>
          </div>
          <div className={styles.enchantStats}>
            {STAT_LABELS.filter(([key]) => next[key] > 0).map(
              ([key, label]) => (
                <div key={key}>
                  <span>{label}</span>
                  <span>{current[key]}</span>
                  <span
                    className={cx(
                      next[key] > current[key] && styles.enchantNext,
                    )}
                  >
                    {next[key]}
                    {next[key] > current[key] &&
                      ` (+${next[key] - current[key]})`}
                  </span>
                </div>
              ),
            )}
          </div>

          <div className={styles.enchantChance}>
            <div className={styles.chanceHead}>
              <span>Sjanse</span>
              <strong>{chance}%</strong>
            </div>
            <div className={styles.chanceBar}>
              <i style={{ width: `${Math.min(100, base)}%` }} />
              <i
                className={styles.chanceStack}
                style={{
                  width: `${Math.min(100, chance) - Math.min(100, base)}%`,
                }}
              />
            </div>
            <span className={styles.itemMeta}>
              Grunnsjanse {base}%
              {fails > 0 &&
                ` · +${fails * FAIL_STACK_BONUS}% fra ${fails} ${fails === 1 ? 'feil' : 'feil på rad'}`}
            </span>
          </div>

          <Button
            className={styles.enchantButton}
            disabled={busy || game.c.gold < cost}
            onPress={start}
          >
            <Coins size={16} />
            {busy ? 'Smir…' : `Oppgrader for ${cost.toLocaleString('nb-NO')} g`}
          </Button>
          {game.c.gold < cost && (
            <span className={styles.itemMeta}>
              Du har {game.c.gold.toLocaleString('nb-NO')} g
            </span>
          )}
        </>
      )}
    </div>
  );
};
