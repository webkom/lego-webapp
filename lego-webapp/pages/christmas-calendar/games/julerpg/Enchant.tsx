import { Button } from '@webkom/lego-bricks';
import cx from 'classnames';
import { Coins, Hammer, RotateCw, Scroll, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from './JuleRpg.module.css';
import { ItemSprite } from './PixelIcon';
import { ROLLED_COLOR, STAT_NAMES, statValue } from './StatLines';
import {
  ASCEND_COST,
  FAIL_STACK_BONUS,
  MATERIAL_NAMES,
  RARITY_NAMES,
  canAscend,
  materialSource,
  makeMaterial,
  RARITY_COLORS,
  baseUpgradeChance,
  canUpgrade,
  countMaterial,
  itemBaseStats,
  itemBonusStats,
  canReroll,
  rerollCost,
  upgradeChance,
  upgradeCost,
  upgradeMaterials,
} from './data';
import type { Item, ItemStats } from './data';
import type { Game } from './game';
import type { CSSProperties } from 'react';

const CHARGE_MS = 1300;
const RESULT_MS = 2200;

type Phase = 'idle' | 'charging' | 'success' | 'fail';

const PHASE_CLASS: Record<Phase, string | undefined> = {
  idle: undefined,
  charging: styles.phaseCharging,
  success: styles.phaseSuccess,
  fail: styles.phaseFail,
};

export const Enchant = ({
  game,
  item,
  from,
  onClose,
}: {
  game: Game;
  item: Item;
  from: DOMRect | null;
  onClose: () => void;
}) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<'upgrade' | 'reroll'>('upgrade');
  const [change, setChange] = useState<{
    before: ItemStats;
    after: ItemStats;
  } | null>(null);
  const timer = useRef<number>();
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    const target = slot.current?.getBoundingClientRect();
    if (!from || !target || !slot.current?.animate) return;
    const dx = from.left + from.width / 2 - (target.left + target.width / 2);
    const dy = from.top + from.height / 2 - (target.top + target.height / 2);
    slot.current.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${from.width / target.width})`,
          opacity: 0.6,
        },
        { transform: 'translate(0, 0) scale(1.12)', opacity: 1, offset: 0.8 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.3, 0.9, 0.4, 1)' },
    );
  }, [item.id, from]);

  const plus = item.upgrade ?? 0;
  const maxed = !canUpgrade(item);
  const cost = upgradeCost(item);
  const chance = upgradeChance(item);
  const base = baseUpgradeChance(item);
  const fails = item.fails ?? 0;
  const busy = phase === 'charging';
  const material = upgradeMaterials(item);
  const owned = material ? countMaterial(game.c.inventory, material.kind) : 0;
  const short = !!material && owned < material.amount;
  const scrolls = game.c.inventory.reduce(
    (sum, entry) => sum + (entry.type === 'scroll' ? (entry.amount ?? 1) : 0),
    0,
  );
  const reroll = rerollCost(item);
  const rerollable = canReroll(item);
  const rolledNow = itemBonusStats(item);
  const baseNow = itemBaseStats(item);
  const nextBase = itemBaseStats({ ...item, upgrade: plus + 1 });
  const nextRolled = itemBonusStats({ ...item, upgrade: plus + 1 });

  const start = (guaranteed = false) => {
    setMode('upgrade');
    setChange(null);
    setPhase('charging');
    setRun((n) => n + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const result = game.upgrade(item, performance.now() / 1000, guaranteed);
      if (result === null) {
        setPhase('idle');
        return;
      }
      setPhase(result ? 'success' : 'fail');
      timer.current = window.setTimeout(() => setPhase('idle'), RESULT_MS);
    }, CHARGE_MS);
  };

  const startReroll = () => {
    setMode('reroll');
    setChange(null);
    setPhase('charging');
    setRun((n) => n + 1);
    const before = itemBonusStats(item);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const result = game.reroll(item);
      if (result) setChange({ before, after: itemBonusStats(item) });
      setPhase(result ? 'success' : 'fail');
      timer.current = window.setTimeout(() => setPhase('idle'), RESULT_MS);
    }, CHARGE_MS);
  };

  return (
    <aside className={styles.enchant}>
      <div className={styles.enchantHead}>
        <Hammer size={18} />
        <strong>Smie</strong>
        <Button flat aria-label="Lukk smien" disabled={busy} onPress={onClose}>
          <X size={18} />
        </Button>
      </div>
      <div className={styles.enchantName}>
        <strong style={{ color: RARITY_COLORS[item.rarity] }}>
          {plus > 0 && `+${plus} `}
          {item.name}
        </strong>
        <span className={styles.itemMeta}>Nivå {item.level}</span>
      </div>

      <div className={styles.forgeStage}>
        <span className={styles.forgePlus}>+{plus}</span>
        <div
          key={run}
          className={cx(styles.forge, PHASE_CLASS[phase])}
          style={{ '--rarity': RARITY_COLORS[item.rarity] } as CSSProperties}
        >
          <svg className={styles.forgeRing} viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="46" />
            <circle cx="50" cy="50" r="46" className={styles.forgeCharge} />
          </svg>
          <div className={styles.forgeRays} />
          <div ref={slot} className={styles.forgeItem}>
            <ItemSprite item={item} size={64} />
          </div>
          {Array.from({ length: 12 }, (_, i) => (
            <i
              key={i}
              className={styles.forgeSpark}
              style={{ '--a': `${i * 30}deg` } as CSSProperties}
            />
          ))}
          {phase === 'success' && mode === 'upgrade' && (
            <strong className={styles.forgePop}>+{plus}!</strong>
          )}
          {phase === 'success' && mode === 'reroll' && (
            <strong className={styles.forgePop}>Nye stats!</strong>
          )}
          {phase === 'fail' && mode === 'upgrade' && (
            <strong className={styles.forgeFailText}>
              Mislyktes
              <span>+{FAIL_STACK_BONUS}% neste gang</span>
            </strong>
          )}
        </div>
        <span className={cx(styles.forgePlus, styles.forgePlusNext)}>
          {maxed ? 'Maks' : `+${plus + 1}`}
        </span>
      </div>

      {mode === 'reroll' && change && (
        <div className={styles.rerollChanges}>
          {STAT_NAMES.filter(
            ([key]) => change.before[key] > 0 || change.after[key] > 0,
          ).map(([key, label]) => {
            const before = change.before[key];
            const after = change.after[key];
            return (
              <div
                key={key}
                className={cx(
                  after > before && styles.diffUp,
                  after < before && styles.diffDown,
                )}
              >
                <span>{label}</span>
                <span>{before ? `+${statValue(key, before)}` : '–'}</span>
                <span>→</span>
                <strong>{after ? `+${statValue(key, after)}` : '–'}</strong>
              </div>
            );
          })}
        </div>
      )}

      {maxed && canAscend(item) ? (
        <Ascend game={game} item={item} busy={busy} />
      ) : maxed ? (
        <p className={styles.enchantMaxed}>Gjenstanden er fullt oppgradert.</p>
      ) : (
        <>
          <div className={styles.enchantStats}>
            {[
              ...STAT_NAMES.filter(([key]) => nextBase[key] > 0).map(
                ([key, label]) => ({
                  key,
                  label,
                  now: baseNow[key],
                  next: nextBase[key],
                  rolled: false,
                }),
              ),
              ...STAT_NAMES.filter(([key]) => nextRolled[key] > 0).map(
                ([key, label]) => ({
                  key,
                  label,
                  now: rolledNow[key],
                  next: nextRolled[key],
                  rolled: true,
                }),
              ),
            ].map(({ key, label, now, next: after, rolled }) => (
              <div
                key={`${key}-${rolled}`}
                style={rolled ? { color: ROLLED_COLOR } : undefined}
              >
                <span>{label}</span>
                <span>{statValue(key, now)}</span>
                <span className={cx(after > now && styles.enchantNext)}>
                  {statValue(key, after)}
                  {after > now && ` (+${after - now})`}
                </span>
              </div>
            ))}
          </div>

          {material && (
            <div
              className={cx(styles.materialNeed, short && styles.materialShort)}
            >
              <ItemSprite item={makeMaterial(material.kind, 1)} size={32} />
              <div>
                <strong>
                  Krever {material.amount} × {MATERIAL_NAMES[material.kind]} per
                  forsøk
                </strong>
                <span>
                  Du har {owned} · dropper fra {materialSource(material.kind)}
                </span>
              </div>
            </div>
          )}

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
            disabled={busy || game.c.gold < cost || short}
            onPress={() => start()}
          >
            <Coins size={16} />
            {busy
              ? 'Smir…'
              : short && material
                ? `Mangler ${MATERIAL_NAMES[material.kind]}`
                : `Oppgrader for ${cost.toLocaleString('nb-NO')} g`}
          </Button>
          {scrolls > 0 && item.rarity !== 'divine' && (
            <Button
              className={styles.enchantButton}
              disabled={busy || game.c.gold < cost}
              onPress={() => start(true)}
            >
              <Scroll size={16} />
              Bruk skriftrull, garantert ({scrolls})
            </Button>
          )}
          {game.c.gold < cost && (
            <span className={styles.itemMeta}>
              Du har {game.c.gold.toLocaleString('nb-NO')} g
            </span>
          )}
        </>
      )}
      {rerollable && (
        <Button
          className={styles.enchantButton}
          disabled={busy || game.c.gold < reroll}
          onPress={startReroll}
        >
          <RotateCw size={16} />
          Rull på nytt · {reroll.toLocaleString('nb-NO')} g
        </Button>
      )}
      {rerollable && game.c.gold < reroll && (
        <span className={styles.itemMeta}>
          Du har {game.c.gold.toLocaleString('nb-NO')} g
        </span>
      )}
    </aside>
  );
};

/** Raises a +9 Himmelsk piece to Guddommelig +0 */
const Ascend = ({
  game,
  item,
  busy,
}: {
  game: Game;
  item: Item;
  busy: boolean;
}) => {
  const needs = (['tindehjerte', 'himmelsplint'] as const).map((kind) => ({
    kind,
    amount: ASCEND_COST[kind],
    owned: countMaterial(game.c.inventory, kind),
  }));
  const short = needs.some((need) => need.owned < need.amount);
  const poor = game.c.gold < ASCEND_COST.gold;
  return (
    <>
      <p className={styles.enchantMaxed}>
        Fullt oppgradert. Den kan opphøyes til{' '}
        <strong style={{ color: RARITY_COLORS.divine }}>
          {RARITY_NAMES.divine}
        </strong>{' '}
        +0, som er sterkere enn +9 {RARITY_NAMES.celestial}. Bonusstatsene
        beholdes.
      </p>
      {needs.map((need) => (
        <div
          key={need.kind}
          className={cx(
            styles.materialNeed,
            need.owned < need.amount && styles.materialShort,
          )}
        >
          <ItemSprite item={makeMaterial(need.kind, 1)} size={32} />
          <div>
            <strong>
              Krever {need.amount} × {MATERIAL_NAMES[need.kind]}
            </strong>
            <span>
              Du har {need.owned} · dropper fra {materialSource(need.kind)}
            </span>
          </div>
        </div>
      ))}
      <Button
        className={styles.enchantButton}
        disabled={busy || short || poor}
        onPress={() => game.ascend(item)}
      >
        <Coins size={16} />
        Opphøy for {ASCEND_COST.gold.toLocaleString('nb-NO')} g
      </Button>
    </>
  );
};
