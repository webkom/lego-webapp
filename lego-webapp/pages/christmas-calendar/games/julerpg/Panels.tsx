import { Button, Modal, Tooltip } from '@webkom/lego-bricks';
import cx from 'classnames';
import {
  Bot,
  CircleArrowUp,
  Coins,
  Cross,
  Crown,
  Flame,
  Shield,
  Snowflake,
  Sword,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Enchant } from './Enchant';
import styles from './JuleRpg.module.css';
import { ItemSprite } from './PixelIcon';
import {
  attack,
  canEquip,
  gearLevelRequired,
  maxGearLevel,
  forMyClass,
  critChance,
  defense,
  haste,
  maxHp,
} from './character';
import {
  ACCESSORIES,
  ARENA,
  CLASS_COLORS,
  CLASS_NAMES,
  ACCESSORY_NAMES,
  COLORS,
  INVENTORY_SIZE,
  MAX_LISTINGS,
  MECHA_HAZARDS,
  MECHA_OBSTACLES,
  OVERWORLD,
  RAID_DEFS,
  PORTALS,
  REGIONS,
  obstaclesIn,
  regionOutline,
  SETS,
  VILLAGERS,
  canUpgrade,
  RARITY_COLORS,
  RARITY_NAMES,
  SLOT_NAMES,
  itemClass,
  setPieceCount,
  upgradeChance,
  vendorBuyPrice,
  vendorSellPrice,
} from './data';
import { PARTY_SIZE, WORLD, partyGroups } from './game';
import { previewSprite } from './render';
import type { Accessory, Cls, Item, RaidKind, SetId, Slot } from './data';
import type { ChatChannel, Game } from './game';
import type { MouseEvent, PointerEvent, ReactNode, RefObject } from 'react';

const CLASS_ICONS: Record<Cls, typeof Sword> = {
  damage: Sword,
  tank: Shield,
  healer: Cross,
};

export const ClassIcon = ({ cls, size = 12 }: { cls: Cls; size?: number }) => {
  const Icon = CLASS_ICONS[cls];
  return (
    <Icon
      size={size}
      color={CLASS_COLORS[cls]}
      strokeWidth={3}
      aria-label={CLASS_NAMES[cls]}
      style={{ flexShrink: 0 }}
    />
  );
};

const ItemName = ({ item }: { item: Item }) => (
  <span
    className={styles.itemName}
    style={{
      color: item.rarity === 'common' ? undefined : RARITY_COLORS[item.rarity],
    }}
  >
    {item.name}
    {(item.upgrade ?? 0) > 0 && ` +${item.upgrade}`}
  </span>
);

const STAT_COLORS = {
  atk: '#e5533d',
  def: '#4fa3ff',
  hp: '#43a047',
  crit: '#e0a800',
  haste: '#17a2b8',
};

const Stats = ({ item }: { item: Item }) => (
  <span className={styles.stats}>
    {item.atk > 0 && (
      <span style={{ color: STAT_COLORS.atk }}>+{item.atk} angrep</span>
    )}
    {item.def > 0 && (
      <span style={{ color: STAT_COLORS.def }}>+{item.def} forsvar</span>
    )}
    {item.hp > 0 && (
      <span style={{ color: STAT_COLORS.hp }}>+{item.hp} liv</span>
    )}
    {(item.crit ?? 0) > 0 && (
      <span style={{ color: STAT_COLORS.crit }}>+{item.crit} teknikk</span>
    )}
    {(item.haste ?? 0) > 0 && (
      <span style={{ color: STAT_COLORS.haste }}>
        +{item.haste}% angrepshastighet
      </span>
    )}
  </span>
);

const ClassBadge = ({ item, cls }: { item: Item; cls: Cls }) => {
  const forClass = itemClass(item);
  if (!forClass) return null;
  return (
    <span className={forClass === cls ? styles.usable : styles.unusable}>
      Kun {CLASS_NAMES[forClass]}
    </span>
  );
};

const score = (item: Item | null) =>
  item
    ? item.atk * 10 +
      item.def * 8 +
      item.hp +
      (item.crit ?? 0) * 6 +
      (item.haste ?? 0) * 6
    : 0;

const ItemLine = ({
  item,
  cls,
  equipped,
  setCount,
  better,
  children,
}: {
  item: Item;
  cls: Cls;
  equipped?: boolean;
  setCount?: number;
  better?: boolean;
  children?: ReactNode;
}) => (
  <li className={styles.itemLine}>
    <ItemSprite item={item} size={32} />
    <div className={styles.itemBody}>
      <div className={styles.itemTitle}>
        <ItemName item={item} />
        <span className={styles.itemMeta}>
          {SLOT_NAMES[item.slot]} · Nv {item.level ?? 1}
        </span>
        {equipped && <span className={styles.equipped}>Utstyrt</span>}
        {better && <span className={styles.better}>↑ Bedre</span>}
        {item.set && SETS[item.set] && (
          <span className={styles.setTag}>
            {SETS[item.set].name}
            {setCount !== undefined && ` · ${setCount}/4`}
          </span>
        )}
        <ClassBadge item={item} cls={cls} />
      </div>
      <Stats item={item} />
    </div>
    <div className={styles.itemActions}>{children}</div>
  </li>
);

const DETAIL_STATS: [keyof typeof STAT_COLORS, string][] = [
  ['atk', 'Angrep'],
  ['def', 'Forsvar'],
  ['hp', 'Liv'],
  ['crit', 'Teknikk'],
  ['haste', 'Fart'],
];

const ItemDetail = ({
  item,
  cls,
  equipped,
  setCount,
  compare,
  children,
}: {
  item: Item;
  cls: Cls;
  equipped: boolean;
  setCount?: number;
  compare: Item | null;
  children: ReactNode;
}) => {
  const color = RARITY_COLORS[item.rarity];
  const stats = DETAIL_STATS.filter(
    ([key]) => (item[key] ?? 0) > 0 || (compare?.[key] ?? 0) > 0,
  );
  return (
    <div className={styles.detail}>
      <div className={styles.detailHead}>
        <div className={styles.detailIcon} style={{ borderColor: color }}>
          <ItemSprite item={item} size={48} />
        </div>
        <div className={styles.detailTitle}>
          <strong style={{ color }}>
            {(item.upgrade ?? 0) > 0 && `+${item.upgrade} `}
            {item.name}
          </strong>
          <span className={styles.itemMeta}>
            {SLOT_NAMES[item.slot]} · Nivå {item.level ?? 1} ·{' '}
            {RARITY_NAMES[item.rarity]}
          </span>
          <span className={styles.detailTags}>
            {equipped && <span className={styles.equipped}>Utstyrt</span>}
            <ClassBadge item={item} cls={cls} />
            {item.set && SETS[item.set] && (
              <span className={styles.setTag}>
                {SETS[item.set].name}
                {setCount !== undefined && ` · ${setCount}/4`}
              </span>
            )}
          </span>
        </div>
      </div>
      {stats.length > 0 && (
        <div className={styles.detailStats}>
          {stats.map(([key, label]) => {
            const diff = compare ? (item[key] ?? 0) - (compare[key] ?? 0) : 0;
            return (
              <div key={key}>
                <span>{label}</span>
                <strong style={{ color: STAT_COLORS[key] }}>
                  {item[key] ?? 0}
                  {key === 'haste' && '%'}
                </strong>
                {compare && diff !== 0 && (
                  <em className={diff > 0 ? styles.diffUp : styles.diffDown}>
                    {diff > 0 ? `+${diff}` : diff}
                  </em>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className={styles.detailActions}>{children}</div>
    </div>
  );
};

const UpgradeButton = ({
  item,
  onOpen,
}: {
  item: Item;
  onOpen: () => void;
}) => {
  if (item.type === 'charm') return null;
  const plus = item.upgrade ?? 0;
  const label = canUpgrade(item)
    ? `Oppgrader til +${plus + 1} · ${upgradeChance(item)}%`
    : 'Fullt oppgradert';
  return (
    <Tooltip content={label}>
      <Button aria-label={label} onPress={onOpen}>
        <CircleArrowUp size={16} />
        {canUpgrade(item) ? `Oppgrader til +${plus + 1}` : 'Fullt oppgradert'}
      </Button>
    </Tooltip>
  );
};

type AuctionOffer = {
  sellerId: number;
  seller: string;
  id: string;
  item: Item;
  price: number;
};

const AuctionStatGrid = ({ item }: { item: Item }) => (
  <div className={styles.auctionStats}>
    {[
      { label: 'Angrep', value: item.atk, color: STAT_COLORS.atk },
      { label: 'Forsvar', value: item.def, color: STAT_COLORS.def },
      { label: 'Liv', value: item.hp, color: STAT_COLORS.hp },
      { label: 'Teknikk', value: item.crit ?? 0, color: STAT_COLORS.crit },
      {
        label: 'Fart',
        value: item.haste ?? 0,
        color: STAT_COLORS.haste,
        suffix: '%',
      },
    ]
      .filter((stat) => stat.value > 0)
      .map((stat) => (
        <span key={stat.label} className={styles.auctionStat}>
          <span>{stat.label}</span>
          <strong style={{ color: stat.color }}>
            {stat.value}
            {stat.suffix ?? ''}
          </strong>
        </span>
      ))}
  </div>
);

const AuctionCard = ({
  game,
  offer,
  active,
  better,
  onHover,
}: {
  game: Game;
  offer: AuctionOffer;
  active: boolean;
  better: boolean;
  onHover: () => void;
}) => {
  const item = offer.item;
  return (
    <li
      className={cx(styles.auctionCard, active && styles.auctionCardActive)}
      style={{ borderColor: RARITY_COLORS[item.rarity] }}
      onMouseEnter={onHover}
    >
      <div className={styles.auctionSprite}>
        <ItemSprite item={item} size={44} />
      </div>
      <div className={styles.auctionMain}>
        <div className={styles.itemTitle}>
          <ItemName item={item} />
          <span className={styles.itemMeta}>
            {SLOT_NAMES[item.slot]} · Nv {item.level ?? 1}
          </span>
          {better && <span className={styles.better}>↑ Bedre</span>}
          {item.set && SETS[item.set] && (
            <span className={styles.setTag}>{SETS[item.set].name}</span>
          )}
          <ClassBadge item={item} cls={game.c.cls} />
        </div>
        <AuctionStatGrid item={item} />
        <span className={styles.itemMeta}>Selger {offer.seller}</span>
      </div>
      <div className={styles.auctionBuy}>
        <strong>{offer.price} g</strong>
        <Button
          aria-label={`Kjøp ${item.name} fra ${offer.seller} for ${offer.price} gull`}
          disabled={game.c.gold < offer.price || game.pendingBuy !== null}
          onFocus={onHover}
          onPress={() => game.buy(offer.sellerId, offer.id)}
        >
          Kjøp
        </Button>
      </div>
    </li>
  );
};

const AuctionCompare = ({
  game,
  offer,
}: {
  game: Game;
  offer: AuctionOffer | null;
}) => {
  if (!offer) {
    return (
      <aside className={styles.auctionCompare}>
        <div className={styles.sectionHead}>
          <strong>Sammenlign</strong>
        </div>
        <p className={styles.itemMeta}>
          Hold over en vare for å se den ved siden av utstyret ditt.
        </p>
      </aside>
    );
  }
  const item = offer.item;
  const equipped = game.c.equipment[item.slot];
  const rows = [
    {
      label: 'Angrep',
      value: item.atk,
      own: equipped?.atk ?? 0,
      color: STAT_COLORS.atk,
    },
    {
      label: 'Forsvar',
      value: item.def,
      own: equipped?.def ?? 0,
      color: STAT_COLORS.def,
    },
    {
      label: 'Liv',
      value: item.hp,
      own: equipped?.hp ?? 0,
      color: STAT_COLORS.hp,
    },
    {
      label: 'Teknikk',
      value: item.crit ?? 0,
      own: equipped?.crit ?? 0,
      color: STAT_COLORS.crit,
    },
    {
      label: 'Fart',
      value: item.haste ?? 0,
      own: equipped?.haste ?? 0,
      color: STAT_COLORS.haste,
      suffix: '%',
    },
  ];
  return (
    <aside className={styles.auctionCompare}>
      <div className={styles.sectionHead}>
        <strong>Sammenlign</strong>
        <span className={styles.itemMeta}>{SLOT_NAMES[item.slot]}</span>
      </div>
      <div className={styles.compareNames}>
        <div>
          <span className={styles.itemMeta}>Varen</span>
          <span className={styles.compareItem}>
            <ItemSprite item={item} size={24} />
            <ItemName item={item} />
          </span>
        </div>
        <div>
          <span className={styles.itemMeta}>Du har</span>
          {equipped ? (
            <span className={styles.compareItem}>
              <ItemSprite item={equipped} size={24} />
              <ItemName item={equipped} />
            </span>
          ) : (
            <span className={styles.itemMeta}>Tom plass</span>
          )}
        </div>
      </div>
      <div className={styles.compareTable}>
        <div className={cx(styles.compareRow, styles.compareHeadRow)}>
          <span>Stat</span>
          <span>Vare</span>
          <span>Din</span>
          <span>Diff</span>
        </div>
        {rows.map((row) => {
          const diff = row.value - row.own;
          return (
            <div key={row.label} className={styles.compareRow}>
              <span className={styles.compareLabel}>{row.label}</span>
              <span style={{ color: row.color }}>
                {row.value}
                {row.suffix ?? ''}
              </span>
              <span>
                {row.own}
                {row.suffix ?? ''}
              </span>
              <span
                className={cx(
                  styles.compareDiff,
                  diff > 0 && styles.compareUp,
                  diff < 0 && styles.compareDown,
                )}
              >
                {diff === 0 ? '–' : `${diff > 0 ? '+' : ''}${diff}`}
                {diff !== 0 ? (row.suffix ?? '') : ''}
              </span>
            </div>
          );
        })}
      </div>
      <div className={styles.compareFoot}>
        <span className={styles.itemMeta}>Selger {offer.seller}</span>
        <strong>{offer.price} g</strong>
      </div>
    </aside>
  );
};

const Sheet = ({ game }: { game: Game }) => {
  const activeSets = (Object.keys(SETS) as SetId[])
    .map((id) => ({
      id,
      count: setPieceCount(Object.values(game.c.equipment), id),
    }))
    .filter((entry) => entry.count >= 2);
  return (
    <div>
      <div className={styles.sheetStats}>
        <span style={{ color: STAT_COLORS.atk }}>Angrep {attack(game.c)}</span>
        <span style={{ color: STAT_COLORS.def }}>
          Forsvar {defense(game.c)}
        </span>
        <span style={{ color: STAT_COLORS.hp }}>Liv {maxHp(game.c)}</span>
        <span style={{ color: STAT_COLORS.crit }}>
          Teknikk {critChance(game.c).toFixed(1)}%
        </span>
        <span style={{ color: STAT_COLORS.haste }}>Fart +{haste(game.c)}%</span>
      </div>
      {activeSets.length > 0 && (
        <span className={styles.itemMeta}>
          {activeSets
            .map((entry) => `${SETS[entry.id].name} ${entry.count}/4`)
            .join(' · ')}
        </span>
      )}
    </div>
  );
};

const ItemTip = ({ item, cls }: { item: Item; cls: Cls }) => (
  <div className={styles.tip}>
    <ItemName item={item} />
    <span className={styles.itemMeta}>
      {SLOT_NAMES[item.slot]} · Nv {item.level ?? 1}
    </span>
    {item.set && SETS[item.set] && (
      <span className={styles.itemMeta}>{SETS[item.set].name}</span>
    )}
    <ClassBadge item={item} cls={cls} />
    <Stats item={item} />
  </div>
);

const Cell = ({
  item,
  slot,
  cls,
  selected,
  multiSelected,
  better,
  onSelect,
  onDoubleClick,
  onShiftClick,
  onGrab,
}: {
  item: Item | null;
  slot: Slot | null;
  cls: Cls;
  selected: boolean;
  multiSelected?: boolean;
  better?: boolean;
  onSelect: () => void;
  onDoubleClick?: () => void;
  onShiftClick?: () => void;
  onGrab?: (event: PointerEvent<HTMLButtonElement>) => void;
}) => {
  const clickTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(clickTimer.current), []);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (onShiftClick && event.shiftKey) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = undefined;
      onShiftClick();
      return;
    }
    if (!onDoubleClick) {
      onSelect();
      return;
    }
    if (clickTimer.current !== undefined) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = undefined;
      onDoubleClick();
      return;
    }
    clickTimer.current = window.setTimeout(() => {
      clickTimer.current = undefined;
      onSelect();
    }, 250);
  };

  const cell = (
    <button
      type="button"
      className={cx(
        styles.cell,
        !item && styles.emptyCell,
        selected && styles.selectedCell,
        multiSelected && styles.multiSelectedCell,
        onGrab && styles.draggableCell,
      )}
      style={
        item
          ? {
              borderColor: RARITY_COLORS[item.rarity],
              color: RARITY_COLORS[item.rarity],
            }
          : undefined
      }
      aria-label={item?.name ?? (slot ? SLOT_NAMES[slot] : 'Tom plass')}
      data-item-id={item?.id}
      disabled={!item}
      onClick={handleClick}
      onPointerDown={onGrab}
    >
      {item ? (
        <ItemSprite item={item} />
      ) : (
        slot && <ItemSprite item={null} slot={slot} />
      )}
      {item && <span className={styles.cellLevel}>{item.level ?? 1}</span>}
      {item && (item.upgrade ?? 0) > 0 && (
        <span className={styles.cellUpgrade}>+{item.upgrade}</span>
      )}
      {better && <span className={styles.cellBetter}>↑</span>}
    </button>
  );
  return item ? (
    <Tooltip content={<ItemTip item={item} cls={cls} />}>{cell}</Tooltip>
  ) : (
    cell
  );
};

const Avatar = ({ game }: { game: Game }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { color, accessory, equipment } = game.c;
  const head = equipment.head?.rarity ?? null;
  const chest = equipment.chest?.rarity ?? null;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 112, 112);
    ctx.drawImage(
      previewSprite(color, accessory, { head, chest }),
      0,
      0,
      112,
      112,
    );
  }, [color, accessory, head, chest]);
  return (
    <canvas ref={ref} width={112} height={112} className={styles.avatar} />
  );
};

type Selection =
  | { from: 'bag'; id: string }
  | { from: 'equipped'; slot: Slot }
  | null;

export const InventoryPanel = ({ game }: { game: Game }) => {
  const [selection, setSelection] = useState<Selection>(null);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [dragging, setDragging] = useState<string[] | null>(null);
  const [discarding, setDiscarding] = useState<Item[]>([]);
  const [price, setPrice] = useState('50');
  const [enchantId, setEnchantId] = useState<string | null>(null);
  const [enchantFrom, setEnchantFrom] = useState<DOMRect | null>(null);
  const openForge = (id: string) => {
    const cell = panelRef.current?.querySelector(`[data-item-id="${id}"]`);
    setEnchantFrom(cell?.getBoundingClientRect() ?? null);
    setEnchantId(id);
  };
  const panelRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const grabAt = useRef({ x: 0, y: 0 });
  const c = game.c;
  const selected =
    selection?.from === 'bag'
      ? (c.inventory.find((i) => i.id === selection.id) ?? null)
      : selection
        ? c.equipment[selection.slot]
        : null;
  const done = () => {
    setSelection(null);
    setChecked(new Set());
  };
  const toggleChecked = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const grabBag = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0 || event.shiftKey) return;
    const ids = checked.has(id) ? [...checked] : [id];
    const sx = event.clientX;
    const sy = event.clientY;
    let active = false;
    const move = (e: globalThis.PointerEvent) => {
      grabAt.current = { x: e.clientX + 12, y: e.clientY + 12 };
      if (!active && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) {
        active = true;
        setDragging(ids);
      }
      if (active && ghostRef.current) {
        ghostRef.current.style.transform = `translate(${grabAt.current.x}px, ${grabAt.current.y}px)`;
      }
    };
    const stop = (e: globalThis.PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      if (!active) return;
      setDragging(null);
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false));
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (e.type === 'pointerup' && !layoutRef.current?.contains(target)) {
        setDiscarding(c.inventory.filter((item) => ids.includes(item.id)));
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  const confirmDiscard = () => {
    discarding.forEach((item) => game.discard(item.id));
    setDiscarding([]);
    done();
  };

  const enchanting = enchantId
    ? [...c.inventory, ...Object.values(c.equipment)].find(
        (item) => item?.id === enchantId,
      )
    : null;

  return (
    <div ref={layoutRef} className={styles.invLayout}>
      <div ref={panelRef} className={styles.panelBody}>
        <Sheet game={game} />
        <p className={styles.itemMeta}>
          {dragging
            ? 'Slipp utenfor ryggsekken for å kaste.'
            : checked.size
              ? `${checked.size} valgt · dra ut av ryggsekken for å kaste.`
              : 'Klikk for detaljer · dobbeltklikk for å ta på · shift+klikk for å velge flere.'}
        </p>
        <div className={styles.inv}>
          <div className={styles.doll}>
            <div className={styles.dollColumn}>
              {(['head', 'chest', 'legs', 'feet'] as Slot[]).map((slot) => (
                <Cell
                  key={slot}
                  slot={slot}
                  item={c.equipment[slot]}
                  cls={c.cls}
                  selected={
                    selection?.from === 'equipped' && selection.slot === slot
                  }
                  onSelect={() => setSelection({ from: 'equipped', slot })}
                />
              ))}
            </div>
            <Avatar game={game} />
            <div className={styles.dollColumn}>
              {(['weapon', 'charm'] as Slot[]).map((slot) => (
                <Cell
                  key={slot}
                  slot={slot}
                  item={c.equipment[slot]}
                  cls={c.cls}
                  selected={
                    selection?.from === 'equipped' && selection.slot === slot
                  }
                  onSelect={() => setSelection({ from: 'equipped', slot })}
                />
              ))}
            </div>
          </div>
          <div>
            <div className={styles.bag}>
              {Array.from(
                { length: Math.max(INVENTORY_SIZE, c.inventory.length) },
                (_, i) => c.inventory[i] ?? null,
              ).map((item, i) => (
                <Cell
                  key={item?.id ?? `empty-${i}`}
                  slot={null}
                  item={item}
                  cls={c.cls}
                  selected={
                    selection?.from === 'bag' && selection.id === item?.id
                  }
                  multiSelected={!!item && checked.has(item.id)}
                  better={
                    !!item &&
                    canEquip(c, item) &&
                    score(item) > score(c.equipment[item.slot])
                  }
                  onSelect={() => {
                    if (suppressClick.current) return;
                    setChecked(new Set());
                    if (item) setSelection({ from: 'bag', id: item.id });
                  }}
                  onDoubleClick={() => {
                    if (item && canEquip(c, item)) {
                      game.equip(item.id);
                      done();
                    }
                  }}
                  onShiftClick={() => {
                    if (item) toggleChecked(item.id);
                  }}
                  onGrab={item ? (event) => grabBag(event, item.id) : undefined}
                />
              ))}
            </div>
            <span
              className={cx(
                styles.itemMeta,
                c.inventory.length >= INVENTORY_SIZE && styles.bagFull,
              )}
            >
              {c.inventory.length}/{INVENTORY_SIZE}
              {c.inventory.length >= INVENTORY_SIZE &&
                ' · full, nye funn fra monstre blir liggende'}
            </span>
          </div>
        </div>

        {selected && (
          <ItemDetail
            item={selected}
            cls={c.cls}
            equipped={selection?.from === 'equipped'}
            compare={
              selection?.from === 'bag'
                ? (c.equipment[selected.slot] ?? null)
                : null
            }
            setCount={
              selected.set
                ? setPieceCount(Object.values(c.equipment), selected.set)
                : undefined
            }
          >
            {selection?.from === 'equipped' ? (
              <>
                {selected.slot !== 'weapon' && (
                  <Tooltip content={`Ta av ${selected.name}`}>
                    <Button
                      onPress={() => {
                        game.unequip(selected.slot as Exclude<Slot, 'weapon'>);
                        done();
                      }}
                    >
                      Ta av
                    </Button>
                  </Tooltip>
                )}
                <UpgradeButton
                  item={selected}
                  onOpen={() => openForge(selected.id)}
                />
              </>
            ) : (
              <>
                {canEquip(c, selected) ? (
                  <Tooltip content={`Ta på ${selected.name}`}>
                    <Button
                      onPress={() => {
                        game.equip(selected.id);
                        done();
                      }}
                    >
                      Ta på
                    </Button>
                  </Tooltip>
                ) : (
                  forMyClass(c, selected) && (
                    <Button disabled>
                      Krever nivå {gearLevelRequired(selected.level)}
                    </Button>
                  )
                )}
                <UpgradeButton
                  item={selected}
                  onOpen={() => openForge(selected.id)}
                />
                <span className={styles.detailSpacer} />
                <span className={styles.sellGroup}>
                  <input
                    className={styles.priceInput}
                    type="number"
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    aria-label="Pris i gull"
                  />
                  <Tooltip content="Legg ut på auksjonshuset">
                    <Button
                      flat
                      onPress={() => {
                        game.listItem(selected.id, Number(price));
                        done();
                      }}
                    >
                      <Coins size={16} /> Selg
                    </Button>
                  </Tooltip>
                </span>
                <Tooltip content="Kast">
                  <Button
                    flat
                    danger
                    aria-label="Kast"
                    onPress={() => setDiscarding([selected])}
                  >
                    <Trash2 size={16} />
                  </Button>
                </Tooltip>
              </>
            )}
          </ItemDetail>
        )}
      </div>
      {enchanting && (
        <Enchant
          game={game}
          item={enchanting}
          from={enchantFrom}
          onClose={() => setEnchantId(null)}
        />
      )}
      {dragging &&
        createPortal(
          <div
            ref={ghostRef}
            className={styles.dragGhost}
            style={{
              transform: `translate(${grabAt.current.x}px, ${grabAt.current.y}px)`,
            }}
          >
            <Trash2 size={14} /> {dragging.length}
          </div>,
          document.body,
        )}
      <Modal
        isOpen={discarding.length > 0}
        onOpenChange={(open) => !open && setDiscarding([])}
        title={
          discarding.length === 1
            ? 'Kaste gjenstand?'
            : `Kaste ${discarding.length} gjenstander?`
        }
      >
        <div className={styles.discardBody}>
          <ul className={styles.discardList}>
            {discarding.map((item) => (
              <li key={item.id} style={{ color: RARITY_COLORS[item.rarity] }}>
                {item.name}
                {(item.upgrade ?? 0) > 0 && ` +${item.upgrade}`}
                <span className={styles.itemMeta}> nivå {item.level ?? 1}</span>
              </li>
            ))}
          </ul>
          <p className={styles.itemMeta}>Dette kan ikke angres.</p>
          <div className={styles.discardActions}>
            <Button flat onPress={() => setDiscarding([])}>
              Avbryt
            </Button>
            <Button danger onPress={confirmDiscard}>
              <Trash2 size={16} /> Kast
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const AuctionPanel = ({ game }: { game: Game }) => {
  const [tab, setTab] = useState<'buy' | 'mine'>('buy');
  const [myClassOnly, setMyClassOnly] = useState(false);
  const [sort, setSort] = useState<'default' | 'atk' | 'hp'>('default');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const listings = game.c.listings ?? [];
  const offers: AuctionOffer[] = [...game.market.entries()].flatMap(
    ([sellerId, seller]) =>
      sellerId === game.uid
        ? []
        : seller.listings.map((listing) => ({
            sellerId,
            seller: seller.name,
            ...listing,
          })),
  );
  const filtered = offers.filter(
    (offer) => !myClassOnly || forMyClass(game.c, offer.item),
  );
  const visible = [...filtered].sort((a, b) => {
    if (sort === 'atk')
      return b.item.atk - a.item.atk || score(b.item) - score(a.item);
    if (sort === 'hp')
      return b.item.hp - a.item.hp || score(b.item) - score(a.item);
    return 0;
  });
  const compare =
    visible.find((offer) => offer.id === hoveredId) ?? visible[0] ?? null;

  return (
    <div className={styles.panelBody}>
      <div className={styles.tabs}>
        <Button secondary={tab === 'buy'} onPress={() => setTab('buy')}>
          Kjøp
        </Button>
        <Button secondary={tab === 'mine'} onPress={() => setTab('mine')}>
          Mine varer ({listings.length}/{MAX_LISTINGS})
        </Button>
      </div>
      {tab === 'buy' ? (
        <>
          <div className={styles.auctionToolbar}>
            <div className={styles.auctionFilters}>
              <span className={styles.filterLabel}>Klasse</span>
              <Button
                secondary={!myClassOnly}
                onPress={() => setMyClassOnly(false)}
              >
                Alle
              </Button>
              <Button
                secondary={myClassOnly}
                onPress={() => setMyClassOnly(true)}
              >
                Min klasse
              </Button>
              <span className={styles.filterDivider} />
              <span className={styles.filterLabel}>Sorter</span>
              <Button
                secondary={sort === 'default'}
                onPress={() => setSort('default')}
              >
                Standard
              </Button>
              <Button secondary={sort === 'atk'} onPress={() => setSort('atk')}>
                Mest skade
              </Button>
              <Button secondary={sort === 'hp'} onPress={() => setSort('hp')}>
                Mest liv
              </Button>
            </div>
            <span className={styles.itemMeta}>
              {filtered.length} varer · Du har {game.c.gold} gull
            </span>
          </div>
          <div className={styles.auctionLayout}>
            <div>
              {offers.length === 0 && <p>Ingen varer til salgs akkurat nå.</p>}
              {offers.length > 0 && filtered.length === 0 && (
                <p className={styles.itemMeta}>
                  Ingen varer for din klasse.{' '}
                  <Button flat onPress={() => setMyClassOnly(false)}>
                    Vis alle
                  </Button>
                </p>
              )}
              <ul className={styles.auctionList}>
                {visible.map((offer) => (
                  <AuctionCard
                    key={offer.id}
                    game={game}
                    offer={offer}
                    active={compare?.id === offer.id}
                    better={
                      canEquip(game.c, offer.item) &&
                      score(offer.item) >
                        score(game.c.equipment[offer.item.slot])
                    }
                    onHover={() => setHoveredId(offer.id)}
                  />
                ))}
              </ul>
            </div>
            <AuctionCompare game={game} offer={compare} />
          </div>
        </>
      ) : (
        <>
          {listings.length === 0 && (
            <p>Du har ingenting ute. Selg ting fra ryggsekken.</p>
          )}
          <ul className={styles.itemList}>
            {listings.map((listing) => (
              <ItemLine key={listing.id} item={listing.item} cls={game.c.cls}>
                <span className={styles.itemMeta}>{listing.price} g</span>
                <Tooltip content={`Trekk tilbake ${listing.item.name}`}>
                  <Button onPress={() => game.cancelListing(listing.id)}>
                    Trekk tilbake
                  </Button>
                </Tooltip>
              </ItemLine>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export const ShopPanel = ({
  game,
  villagerId,
}: {
  game: Game;
  villagerId: string;
}) => {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const villager =
    VILLAGERS.find((entry) => entry.id === villagerId) ?? VILLAGERS[0];
  useEffect(() => {
    game.refreshVendor(villagerId);
  }, [game, game.c.level, villagerId]);
  const stock = game.getVendorStock(villagerId);
  const total = game.c.inventory.reduce(
    (sum, item) => sum + vendorSellPrice(item),
    0,
  );
  return (
    <div className={styles.panelBody}>
      <div className={styles.sectionHead}>
        <strong>{villager.name}</strong>
      </div>
      <div className={styles.tabs}>
        <Button secondary={tab === 'buy'} onPress={() => setTab('buy')}>
          Kjøp
        </Button>
        <Button secondary={tab === 'sell'} onPress={() => setTab('sell')}>
          Selg
        </Button>
      </div>
      {tab === 'buy' ? (
        <>
          <p className={styles.itemMeta}>
            {villager.role === 'weapons'
              ? 'Våpen'
              : villager.role === 'armor'
                ? 'Rustning'
                : 'Blandet utstyr'}
            . Vanlig og sjelden kvalitet. Du har {game.c.gold} gull og kan bruke
            utstyr opp til nivå {maxGearLevel(game.c.level)}.
          </p>
          <ul className={styles.itemList}>
            {stock.map((item) => {
              const price = vendorBuyPrice(item);
              const locked = item.level > maxGearLevel(game.c.level);
              return (
                <ItemLine
                  key={item.id}
                  item={item}
                  cls={game.c.cls}
                  better={
                    canEquip(game.c, item) &&
                    score(item) > score(game.c.equipment[item.slot])
                  }
                >
                  <Button
                    disabled={
                      locked ||
                      game.c.gold < price ||
                      game.c.inventory.length >= INVENTORY_SIZE
                    }
                    onPress={() => game.buyVendor(villagerId, item.id)}
                  >
                    {locked
                      ? `Krever nivå ${gearLevelRequired(item.level)}`
                      : `Kjøp ${price} g`}
                  </Button>
                </ItemLine>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <div className={styles.sectionHead}>
            <strong>Selg til {villager.name}</strong>
            <Button
              danger
              disabled={game.c.inventory.length === 0}
              onPress={() => game.sellAllVendor()}
            >
              Selg alt ({total} g)
            </Button>
          </div>
          {game.c.inventory.length === 0 && (
            <p className={styles.itemMeta}>Ryggsekken er tom.</p>
          )}
          <ul className={styles.itemList}>
            {game.c.inventory.map((item) => (
              <ItemLine key={item.id} item={item} cls={game.c.cls}>
                <Button onPress={() => game.sellVendor(item.id)}>
                  Selg {vendorSellPrice(item)} g
                </Button>
              </ItemLine>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export const LooksPicker = ({
  color,
  accessory,
  onChange,
}: {
  color: string;
  accessory: Accessory;
  onChange: (color: string, accessory: Accessory) => void;
}) => (
  <div className={styles.looks}>
    <div className={styles.swatches} role="radiogroup" aria-label="Farge">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === color}
          aria-label={c}
          className={styles.swatch}
          style={{
            background: c,
            outlineColor: c === color ? '#fff' : 'transparent',
          }}
          onClick={() => onChange(c, accessory)}
        />
      ))}
    </div>
    <div className={styles.tabs}>
      {ACCESSORIES.map((a) => (
        <Button
          key={a}
          onPress={() => onChange(color, a)}
          secondary={a === accessory}
        >
          {ACCESSORY_NAMES[a]}
        </Button>
      ))}
    </div>
  </div>
);

export const CustomizePanel = ({ game }: { game: Game }) => (
  <div className={styles.panelBody}>
    <LooksPicker
      color={game.c.color}
      accessory={game.c.accessory}
      onChange={(color, accessory) => game.customize(color, accessory)}
    />
  </div>
);

export const PartyPanel = ({ game }: { game: Game }) => {
  const [search, setSearch] = useState('');
  const [invited, setInvited] = useState<number[]>([]);
  const party = game.party;
  const inParty = new Set(party?.members.map((m) => m.id) ?? []);
  const isLeader = !party || party.leader === game.uid;
  const full = (party?.members.length ?? 1) >= PARTY_SIZE;
  const online = [...game.remotes.values()].filter(
    (r) =>
      r.zone === WORLD &&
      !inParty.has(r.id) &&
      r.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className={styles.panelBody}>
      <div className={styles.sectionHead}>
        <strong>Din gruppe</strong>
        <span className={styles.tag}>
          {party?.members.length ?? 1}/{PARTY_SIZE}
        </span>
        {party && (
          <Button flat danger onPress={() => game.leaveParty()}>
            Forlat
          </Button>
        )}
      </div>
      {party ? (
        partyGroups(party.members).map((group, i, groups) => (
          <div key={i}>
            {groups.length > 1 && (
              <span className={styles.itemMeta}>Gruppe {i + 1}</span>
            )}
            <ul className={styles.memberGrid}>
              {group.map((member) => (
                <li key={member.id} className={styles.member}>
                  <ClassIcon cls={member.cls} size={14} />
                  <strong>
                    {member.id === game.uid ? 'Deg' : member.name}
                  </strong>
                  {party.leader === member.id && (
                    <Crown size={14} color="#e0a800" />
                  )}
                  <span className={styles.itemMeta}>
                    {CLASS_NAMES[member.cls]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))
      ) : (
        <p className={styles.itemMeta}>
          Du er ikke i en gruppe. Inviter noen under.
        </p>
      )}

      <div className={styles.sectionHead}>
        <strong>Inviter spillere</strong>
      </div>
      {!isLeader && (
        <p className={styles.itemMeta}>Bare lederen kan invitere.</p>
      )}
      <input
        className={styles.search}
        value={search}
        placeholder="Søk etter navn"
        aria-label="Søk etter spillere"
        onChange={(e) => setSearch(e.target.value)}
      />
      {online.length === 0 && (
        <p className={styles.itemMeta}>Ingen å invitere.</p>
      )}
      <ul className={styles.itemList}>
        {online.map((player) => (
          <li key={player.id} className={styles.itemLine}>
            <span className={styles.member}>
              <ClassIcon cls={player.cls} size={14} />
              <strong>{player.name}</strong>
              <span className={styles.itemMeta}>
                {CLASS_NAMES[player.cls]} · Nv {player.lvl}
              </span>
            </span>
            <Button
              disabled={!isLeader || full || invited.includes(player.id)}
              onPress={() => {
                game.invite(player.id);
                setInvited([...invited, player.id]);
              }}
            >
              {invited.includes(player.id) ? 'Invitert ✓' : 'Inviter'}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};

const clearTime = (time: number) => {
  const total = Math.max(0, Math.round(time));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export const RaidsPanel = ({
  game,
  onStart,
}: {
  game: Game;
  onStart: (kind: RaidKind) => void;
}) => (
  <div className={cx(styles.panelBody, styles.raidList)}>
    {(Object.keys(RAID_DEFS) as RaidKind[]).map((kind) => {
      const def = RAID_DEFS[kind];
      const canStart = game.canStartRaid(kind);
      const best = game.bestTimes[kind];
      return (
        <div key={kind} className={styles.raid}>
          <div className={styles.raidInfo}>
            <div className={styles.raidTitle}>
              <span
                className={styles.raidIcon}
                style={{
                  color:
                    kind === 'dragon20'
                      ? '#ff5252'
                      : kind === 'dragon6'
                        ? '#8fd4ff'
                        : kind === 'troll'
                          ? '#8bc34a'
                          : kind === 'mecha'
                            ? '#ffb74d'
                            : '#8fd4ff',
                }}
              >
                {kind === 'dragon20' ? (
                  <Flame size={20} />
                ) : kind === 'troll' ? (
                  <Crown size={20} />
                ) : kind === 'mecha' ? (
                  <Bot size={20} />
                ) : (
                  <Snowflake size={20} />
                )}
              </span>
              <strong>
                {kind === 'abakua'
                  ? 'Ond Abakuas isslott'
                  : kind === 'mecha'
                    ? 'Mecha-Abakuas verksted'
                    : kind === 'troll'
                      ? 'Trollkongens hule'
                      : kind === 'dragon6'
                        ? 'Vinterdragen – 6 spillere'
                        : 'Vinterdragen – 20 spillere'}
              </strong>
            </div>
            <div className={styles.raidTags}>
              <span className={styles.tag}>
                Anbefalt nivå {def.recommended[0]}–{def.recommended[1]}
              </span>
              <span className={styles.tag}>Maks {def.maxPlayers} spillere</span>
              <span className={cx(styles.tag, styles.tagGood)}>
                Valgfri raid
              </span>
            </div>
            <span className={styles.raidBest}>
              <Crown size={12} />
              <span>
                {best
                  ? `Raskeste: ${clearTime(best.time)} · ${best.names.join(', ')}`
                  : 'Raskeste: ingen fullført ennå'}
              </span>
            </span>
          </div>
          <Button disabled={!canStart} onPress={() => onStart(kind)}>
            Start raid
          </Button>
        </div>
      );
    })}
    {!game.raid &&
      (Object.keys(RAID_DEFS) as RaidKind[]).map((kind) => {
        const def = RAID_DEFS[kind];
        if (game.canStartRaid(kind)) return null;
        return (
          <p key={kind} className={cx(styles.itemMeta, styles.note)}>
            {game.raidGroup.length > def.maxPlayers
              ? `${def.name}: gruppen er for stor. Maks ${def.maxPlayers} spillere.`
              : `${def.name}: bare gruppelederen kan starte.`}
          </p>
        );
      })}
  </div>
);

export const ChatBox = ({
  game,
  inputRef,
  touch,
}: {
  game: Game;
  inputRef: RefObject<HTMLInputElement>;
  touch: boolean;
}) => {
  const [channel, setChannel] = useState<ChatChannel>('world');
  const [text, setText] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const lines = [
    ...game.log.map((entry) => ({
      key: `log-${entry.at}-${entry.text}`,
      at: entry.at,
      log: entry.text,
    })),
    ...game.chat.map((message) => ({
      key: message.id,
      at: message.at,
      message,
    })),
  ]
    .sort((a, b) => a.at - b.at)
    .slice(-40);
  const party = channel === 'party' && game.party !== null;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [lines.length]);

  return (
    <div className={cx(styles.chatOverlay, touch && styles.chatTop)}>
      <ul ref={listRef} className={styles.chatLines}>
        {lines.map((line) =>
          'log' in line ? (
            <li key={line.key} className={styles.logLine}>
              {line.log}
            </li>
          ) : (
            <li key={line.key}>
              {line.message.ch === 'party' && (
                <span className={styles.chatParty}>[G] </span>
              )}
              <strong>
                {line.message.from === game.uid ? 'Deg' : line.message.name}:
              </strong>{' '}
              {line.message.text}
            </li>
          ),
        )}
      </ul>
      <form
        className={styles.chatForm}
        onSubmit={(e) => {
          e.preventDefault();
          game.sendChat(party ? 'party' : 'world', text);
          setText('');
        }}
      >
        <button
          type="button"
          className={cx(styles.channel, party && styles.channelParty)}
          disabled={!game.party}
          onClick={() => setChannel(party ? 'world' : 'party')}
        >
          {party ? 'Gruppe' : 'Alle'}
        </button>
        <input
          ref={inputRef}
          value={text}
          maxLength={200}
          placeholder="Trykk Enter for å chatte"
          aria-label="Chatmelding"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.blur();
          }}
        />
      </form>
    </div>
  );
};

type HelpKey = {
  keys: string;
  what: string;
};

const HELP_COMMON: HelpKey[] = [
  { keys: 'WASD', what: 'Gå' },
  { keys: 'Q / E', what: 'Evner' },
  { keys: 'R', what: 'Ultimate (nivå 10)' },
  { keys: 'Mellomrom', what: 'Unnvik (to ganger på rad)' },
];

const HELP_KEYBOARD: HelpKey[] = [
  { keys: 'J', what: 'Angrep' },
  { keys: 'K', what: 'Spesial / blokk' },
];

const HELP_MOUSE: HelpKey[] = [
  { keys: 'Mus', what: 'Sikt' },
  { keys: 'Venstreklikk', what: 'Angrep' },
  { keys: 'Høyreklikk', what: 'Spesial / blokk' },
];

const HELP_OTHER: HelpKey[] = [
  { keys: 'Enter', what: 'Chat' },
  { keys: 'M', what: 'Kart' },
  { keys: 'I', what: 'Ryggsekk' },
  { keys: 'T', what: 'Talenter' },
  { keys: 'H', what: 'Raids' },
  { keys: 'U', what: 'Auksjonshus' },
  { keys: '?', what: 'Hjelp' },
];

export const RaidMap = ({
  game,
  large = false,
}: {
  game: Game;
  large?: boolean;
}) => {
  const raid = game.raid;
  if (!raid) return null;
  const boss = raid.boss;
  const def = RAID_DEFS[raid.kind];
  const left = (x: number) => `${(x / ARENA.w) * 100}%`;
  const top = (y: number) => `${(y / ARENA.h) * 100}%`;
  return (
    <div
      className={cx(
        styles.worldMap,
        styles.raidMap,
        large && styles.worldMapLarge,
      )}
    >
      <span className={styles.raidRing} />
      {raid.kind === 'mecha' &&
        MECHA_HAZARDS.map((hazard) => (
          <span
            key={`hazard-${hazard.x}-${hazard.y}`}
            className={styles.mapHazard}
            style={{
              left: left(hazard.x),
              top: top(hazard.y),
              width: `${(hazard.r * 2 * 100) / ARENA.w}%`,
            }}
          />
        ))}
      {raid.kind === 'mecha' &&
        MECHA_OBSTACLES.map((obstacle) => (
          <span
            key={`obstacle-${obstacle.x}-${obstacle.y}`}
            className={styles.mapObstacle}
            style={{
              left: left(obstacle.x),
              top: top(obstacle.y),
              width: `${(obstacle.r * 2 * 100) / ARENA.w}%`,
            }}
          />
        ))}
      {raid.fimbul?.covers.map((cover) => (
        <span
          key={`cover-${cover.x}-${cover.y}`}
          className={styles.mapObstacle}
          style={{
            left: left(cover.x),
            top: top(cover.y),
            width: `${(44 * 2 * 100) / ARENA.w}%`,
          }}
        />
      ))}
      {raid.adds
        .filter((add) => !add.dead)
        .map((add) => (
          <span
            key={add.id}
            className={cx(
              styles.mapAdd,
              add.variant === 'dragon' && styles.mapDragon,
              add.variant === 'seal' && styles.mapSeal,
            )}
            style={{ left: left(add.x), top: top(add.y) }}
          />
        ))}
      <span
        className={styles.mapBoss}
        style={{
          left: left(boss.x),
          top: top(boss.y),
          opacity: boss.dead ? 0.3 : 1,
        }}
      />
      <span
        className={styles.mapPlayer}
        style={{ left: left(game.x), top: top(game.y) }}
      />
      {large && <span className={styles.raidMapLabel}>{def.name}</span>}
    </div>
  );
};

const outlinePoints = (region: (typeof REGIONS)[number]) =>
  regionOutline(region)
    .map((p) => `${Math.round(p.x)},${Math.round(p.y)}`)
    .join(' ');

export const WorldMap = ({
  game,
  large = false,
}: {
  game: Game;
  large?: boolean;
}) => {
  const seen = REGIONS.filter((region) => game.hasSeen(region.id));
  const unknownExits = PORTALS.filter(
    (p) => game.hasSeen(p.a) !== game.hasSeen(p.b),
  );
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div className={cx(styles.worldMap, large && styles.worldMapLarge)}>
      <svg
        className={styles.mapSvg}
        viewBox={`0 0 ${OVERWORLD.w} ${OVERWORLD.h}`}
        aria-hidden
      >
        {seen.map((region) =>
          region.safe ? (
            <rect
              key={region.id}
              x={region.x}
              y={region.y}
              width={region.w}
              height={region.h}
              fill={region.ground}
            />
          ) : (
            <polygon
              key={region.id}
              points={outlinePoints(region)}
              fill={region.ground}
              stroke="rgba(40, 55, 75, 0.35)"
              strokeWidth={20}
            />
          ),
        )}
        {seen.flatMap((region) =>
          obstaclesIn(region.id)
            .filter((o) => o.kind === 'river')
            .map((o, k) => (
              <circle
                key={`${region.id}-${k}`}
                cx={o.x}
                cy={o.y}
                r={o.r}
                fill="#3f7fa8"
              />
            )),
        )}
        {seen
          .filter((region) => region.id === game.region.id && !region.safe)
          .map((region) => (
            <polygon
              key="current"
              points={outlinePoints(region)}
              fill="none"
              stroke="#d1201b"
              strokeWidth={40}
            />
          ))}
      </svg>
      {large &&
        seen.map((region) => (
          <span
            key={region.id}
            className={styles.mapLabel}
            style={{
              left: pct(region.x + region.w / 2, OVERWORLD.w),
              top: pct(region.y + region.h / 2, OVERWORLD.h),
            }}
          >
            {region.name}
            {region.levels && ` · ${region.levels[0]}-${region.levels[1]}`}
          </span>
        ))}
      {large &&
        unknownExits.map((p, k) => (
          <span
            key={k}
            className={styles.mapFogLabel}
            style={{
              left: pct(p.x, OVERWORLD.w),
              top: pct(p.y, OVERWORLD.h),
            }}
          >
            ?
          </span>
        ))}
      {game.bams
        .filter((bam) => !bam.dead && bam.bam && game.hasSeen(bam.bam.region))
        .map((bam) => (
          <span
            key={bam.id}
            className={styles.mapBam}
            title={bam.bam!.name}
            style={{
              left: pct(bam.x, OVERWORLD.w),
              top: pct(bam.y, OVERWORLD.h),
            }}
          />
        ))}
      <span
        className={styles.mapPlayer}
        style={{
          left: pct(game.x, OVERWORLD.w),
          top: pct(game.y, OVERWORLD.h),
        }}
      />
    </div>
  );
};

export const Minimap = ({
  game,
  onExpand,
}: {
  game: Game;
  onExpand: () => void;
}) => (
  <button
    type="button"
    className={styles.minimap}
    aria-label="Åpne kart"
    onClick={onExpand}
  >
    {game.raid ? <RaidMap game={game} /> : <WorldMap game={game} />}
    <span className={styles.mapHint}>Kart · M</span>
  </button>
);

const HelpList = ({ rows }: { rows: HelpKey[] }) => (
  <ul className={styles.helpKeys}>
    {rows.map(({ keys, what }) => (
      <li key={keys}>
        <kbd>{keys}</kbd>
        <span>{what}</span>
      </li>
    ))}
  </ul>
);

export const HelpPanel = ({ onClose }: { onClose?: () => void }) => (
  <div className={styles.panelBody}>
    <strong className={styles.helpHeading}>Alt</strong>
    <HelpList rows={HELP_COMMON} />
    <hr className={styles.helpDivider} />
    <strong className={styles.helpHeading}>Uten mus</strong>
    <HelpList rows={HELP_KEYBOARD} />
    <hr className={styles.helpDivider} />
    <strong className={styles.helpHeading}>Med mus</strong>
    <HelpList rows={HELP_MOUSE} />
    <hr className={styles.helpDivider} />
    <strong className={styles.helpHeading}>Annet</strong>
    <HelpList rows={HELP_OTHER} />
    {onClose && (
      <div className={styles.helpActions}>
        <Button onPress={onClose}>Kom i gang</Button>
      </div>
    )}
  </div>
);
