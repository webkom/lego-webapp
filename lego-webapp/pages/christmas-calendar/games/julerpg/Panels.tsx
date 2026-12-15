import { Button, ConfirmModal, Modal, Tooltip } from '@webkom/lego-bricks';
import cx from 'classnames';
import {
  Backpack,
  CircleArrowUp,
  Coins,
  Cross,
  Crosshair,
  Crown,
  Gift,
  Heart,
  Hourglass,
  Info,
  ChevronUp,
  Dices,
  Eye,
  Shield,
  Store,
  Sword,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Enchant } from './Enchant';
import styles from './JuleRpg.module.css';
import { LootReveal } from './LootBag';
import { Honor, ItemSprite, PxIcon } from './PixelIcon';
import { CompareTable, STAT_COLORS, StatLines } from './StatLines';
import {
  attack,
  canEquip,
  gearLevelRequired,
  gearScore,
  maxGearLevel,
  forMyClass,
  critChance,
  defense,
  haste,
  maxHp,
  looksOf,
} from './character';
import {
  ACCESSORIES,
  BANK_SIZE,
  cleanName,
  NAME_MAX,
  FACES,
  FACE_NAMES,
  HATS,
  HAT_NAMES,
  TRIMS,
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
  ARENA_DEFS,
  ARMOR_SLOTS,
  gearLevel,
  relevelCost,
  PORTALS,
  REGIONS,
  obstaclesIn,
  regionOutline,
  SETS,
  VILLAGERS,
  canUpgrade,
  canReroll,
  rerollCost,
  RARITY_COLORS,
  RARITY_NAMES,
  SLOT_NAMES,
  SLOT_LABEL,
  isGear,
  itemClass,
  setPieceCount,
  upgradeChance,
  vendorBuyPrice,
  vendorSellPrice,
} from './data';
import { PARTY_SIZE, partyGroups } from './game';
import { PATCH_NOTES } from './patchNotes';
import { previewSprite, raidBossSprite } from './render';
import type {
  ArenaKind,
  Cls,
  DuelMode,
  Item,
  Looks,
  MaterialKind,
  RaidKind,
  SetId,
  Slot,
} from './data';
import type { ChatChannel, Game, LeaderboardMode } from './game';
import type {
  CSSProperties,
  MouseEvent,
  PointerEvent,
  ReactNode,
  RefObject,
} from 'react';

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
    {(item.amount ?? 1) > 1 && ` ×${item.amount}`}
  </span>
);

const Stats = ({ item }: { item: Item }) => <StatLines item={item} />;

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
      (item.haste ?? 0) * 6 +
      (item.block ?? 0) * 8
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
    <span
      className={styles.itemTile}
      style={{ '--rarity': RARITY_COLORS[item.rarity] } as CSSProperties}
    >
      <ItemSprite item={item} size={36} />
      {(item.upgrade ?? 0) > 0 && (
        <span className={styles.cellUpgrade}>+{item.upgrade}</span>
      )}
    </span>
    <div className={styles.itemBody}>
      <div className={styles.itemTitle}>
        <ItemName item={item} />
        <span className={styles.itemMeta}>
          {SLOT_LABEL(item)}
          {isGear(item) && ` · Nv ${item.level ?? 1}`}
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
            {SLOT_LABEL(item)}
            {isGear(item) && ` · Nivå ${item.level ?? 1}`} ·{' '}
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
      {isGear(item) && <StatLines item={item} compare={compare} tiles />}
      {itemDescription(item) && (
        <p className={styles.itemMeta}>{itemDescription(item)}</p>
      )}
      <div className={styles.detailActions}>{children}</div>
    </div>
  );
};

const RerollButton = ({ game, item }: { game: Game; item: Item }) => {
  if (!isGear(item) || !canReroll(item)) return null;
  const cost = rerollCost(item);
  return (
    <Tooltip
      containerClassName={styles.tipLayer}
      content="Rull bonusene på nytt med en gang"
    >
      <Button disabled={game.c.gold < cost} onPress={() => game.reroll(item)}>
        <Dices size={16} />
        Rull bonus · {cost} g
      </Button>
    </Tooltip>
  );
};

const UpgradeButton = ({
  item,
  onOpen,
}: {
  item: Item;
  onOpen: () => void;
}) => {
  if (
    !isGear(item) ||
    (item.type === 'charm' && !canUpgrade(item) && !canReroll(item))
  )
    return null;
  const plus = item.upgrade ?? 0;
  const label = canUpgrade(item)
    ? `Oppgrader til +${plus + 1} · ${upgradeChance(item)}%`
    : canReroll(item)
      ? 'Rull bonus på nytt'
      : 'Fullt oppgradert';
  return (
    <Tooltip containerClassName={styles.tipLayer} content={label}>
      <Button aria-label={label} onPress={onOpen}>
        <CircleArrowUp size={16} />
        {canUpgrade(item)
          ? `Oppgrader til +${plus + 1}`
          : canReroll(item)
            ? 'Rull bonus på nytt'
            : 'Fullt oppgradert'}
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

const AuctionStatGrid = ({ item }: { item: Item }) => <StatLines item={item} />;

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
            {SLOT_LABEL(item)}
            {isGear(item) && ` · Nv ${item.level ?? 1}`}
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
  if (!isGear(item)) {
    return (
      <aside className={styles.auctionCompare}>
        <div className={styles.sectionHead}>
          <strong>{item.name}</strong>
          <span className={styles.itemMeta}>{SLOT_LABEL(item)}</span>
        </div>
        <p className={styles.itemMeta}>
          {itemDescription(item)}
          {item.amount && item.amount > 1 ? ` · ×${item.amount}` : ''}
        </p>
      </aside>
    );
  }
  const equipped = item.slot ? game.c.equipment[item.slot] : null;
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
      label: 'Angreps\u00adhastighet',
      value: item.haste ?? 0,
      own: equipped?.haste ?? 0,
      color: STAT_COLORS.haste,
      suffix: '%',
    },
    {
      label: 'Blokk',
      value: item.block ?? 0,
      own: equipped?.block ?? 0,
      color: STAT_COLORS.block,
    },
  ];
  return (
    <aside className={styles.auctionCompare}>
      <div className={styles.sectionHead}>
        <strong>Sammenlign</strong>
        <span className={styles.itemMeta}>{SLOT_LABEL(item)}</span>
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
  const stats: [string, string | number, string, ReactNode][] = [
    ['Angrep', attack(game.c), STAT_COLORS.atk, <Sword key="atk" />],
    ['Forsvar', defense(game.c), STAT_COLORS.def, <Shield key="def" />],
    ['Liv', maxHp(game.c), STAT_COLORS.hp, <Heart key="hp" />],
    [
      'Teknikk',
      `${critChance(game.c).toFixed(1)}%`,
      STAT_COLORS.crit,
      <Crosshair key="crit" />,
    ],
    [
      'Angrepshastighet',
      `+${haste(game.c)}%`,
      STAT_COLORS.haste,
      <Zap key="haste" />,
    ],
  ];
  return (
    <>
      <div className={styles.statTiles}>
        {stats.map(([label, value, color, icon]) => (
          <div key={label} className={styles.statTile} style={{ color }}>
            {icon}
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      {activeSets.map((entry) => (
        <span key={entry.id} className={styles.setLine}>
          {SETS[entry.id].name} {entry.count}/4
        </span>
      ))}
    </>
  );
};

const itemDescription = (item: Item) =>
  item.type === 'lootbag'
    ? `Fra ${item.source ? RAID_DEFS[item.source].name : 'en raid'}. Åpne den for å se hva du fikk.`
    : item.type === 'scroll'
      ? 'Gjør neste oppgradering garantert vellykket. Bruk den i smien.'
      : item.type === 'material' && item.material
        ? MATERIAL_USE[item.material]
        : null;

const MATERIAL_USE: Record<MaterialKind, string> = {
  himmelsplint:
    'Oppgraderer Guddommelig utstyr og trengs for å opphøye Himmelsk +9. Dropper fra Ekspert-raids.',
  tindehjerte:
    'Opphøyer et Himmelsk nivå 80-plagg på +9 til Guddommelig. Dropper fra Det forbannede redet.',
  redet:
    'Opphøyer et Himmelsk nivå 80-plagg på +9 til Guddommelig. Dropper fra Det forbannede redet.',
  abakua: 'Oppgraderer legendarisk utstyr. Dropper fra Ond Abakua.',
  mecha:
    'Oppgraderer mytiske våpen til +6 og mytisk rustning til +7 og +8. Dropper fra Mecha-Abakua.',
  troll:
    'Oppgraderer mytiske våpen fra +7 til +9 og mytisk rustning til +9. Dropper fra Trollkongen.',
  bakeri:
    'Oppgraderer episk utstyr fra +7 til +9 og utstyr fra Pepperkakebakeriet. Dropper fra Pepperkakebakeriet.',
  dragon6:
    'Oppgraderer himmelsk utstyr og alt utstyr fra Vinterdragen. Dropper fra Vinterdragen.',
  dragon20:
    'Oppgraderer himmelsk utstyr og alt utstyr fra Vinterdragen. Dropper fra Vinterdragen.',
  hjort: 'Oppgraderer Nordlysstjerne. Dropper fra Nordlyshallen.',
};

const ItemTip = ({
  item,
  cls,
  compare,
}: {
  item: Item;
  cls: Cls;
  compare?: Item | null;
}) => (
  <div className={styles.tip}>
    <ItemName item={item} />
    <span className={styles.itemMeta}>
      {SLOT_LABEL(item)}
      {isGear(item) && ` · Nv ${item.level ?? 1}`}
    </span>
    {item.set && SETS[item.set] && (
      <span className={styles.itemMeta}>{SETS[item.set].name}</span>
    )}
    <ClassBadge item={item} cls={cls} />
    {compare ? (
      <StatLines item={item} compare={compare} />
    ) : (
      <Stats item={item} />
    )}
    {itemDescription(item) && (
      <span className={styles.itemMeta}>{itemDescription(item)}</span>
    )}
  </div>
);

/** The hovered item measured against what you wear in that slot */
const CompareTip = ({
  item,
  cls,
  equipped,
}: {
  item: Item;
  cls: Cls;
  equipped?: Item | null;
}) =>
  equipped && equipped !== item ? (
    <div className={styles.tip}>
      <ItemName item={item} />
      <span className={styles.itemMeta}>
        {SLOT_LABEL(item)} · Nv {item.level ?? 1}
        {item.set && SETS[item.set] && ` · ${SETS[item.set].name}`}
      </span>
      <span className={styles.itemMeta}>
        På deg: {equipped.name} · Nv {equipped.level ?? 1}
      </span>
      <ClassBadge item={item} cls={cls} />
      <CompareTable item={item} compare={equipped} />
    </div>
  ) : (
    <ItemTip item={item} cls={cls} />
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
  equipped,
}: {
  item: Item | null;
  slot: Slot | null;
  cls: Cls;
  equipped?: Item | null;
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
      {item && isGear(item) && (
        <span className={styles.cellLevel}>{item.level ?? 1}</span>
      )}
      {item && (item.amount ?? 1) > 1 && (
        <span className={styles.cellLevel}>×{item.amount}</span>
      )}
      {item && (item.upgrade ?? 0) > 0 && (
        <span className={styles.cellUpgrade}>+{item.upgrade}</span>
      )}
      {better && <span className={styles.cellBetter}>↑</span>}
    </button>
  );
  return item ? (
    <Tooltip
      containerClassName={styles.tipLayer}
      content={<CompareTip item={item} cls={cls} equipped={equipped} />}
    >
      {cell}
    </Tooltip>
  ) : (
    cell
  );
};

const Avatar = ({ game }: { game: Game }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { color, accessory, hat, face, trim } = looksOf(game.c);
  const head = game.c.equipment.head?.rarity ?? null;
  const chest = game.c.equipment.chest?.rarity ?? null;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 112, 112);
    ctx.drawImage(
      previewSprite({ color, accessory, hat, face, trim }, { head, chest }),
      0,
      0,
      112,
      112,
    );
  }, [color, accessory, hat, face, trim, head, chest]);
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
  const [revealing, setRevealing] = useState<{
    sack: Item;
    items: Item[];
  } | null>(null);
  const [price, setPrice] = useState('50');
  const [enchantId, setEnchantId] = useState<string | null>(null);
  const [enchantFrom, setEnchantFrom] = useState<DOMRect | null>(null);
  const openForge = (id: string) => {
    const cell = layoutRef.current?.querySelector(`[data-item-id="${id}"]`);
    setEnchantFrom(cell?.getBoundingClientRect() ?? null);
    setEnchantId(id);
  };
  const panelRef = useRef<HTMLElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const grabAt = useRef({ x: 0, y: 0 });
  const c = game.c;
  const equippedAt = (item: Item | null) =>
    item?.slot ? (c.equipment[item.slot] ?? null) : null;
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

  const openSack = (sack: Item) => {
    const items = game.openLootBag(sack.id);
    if (!items) return;
    done();
    setRevealing({ sack, items });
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
      <section className={cx(styles.invCard, styles.charCard)}>
        <header className={styles.cardHead}>
          <ClassIcon cls={c.cls} size={16} />
          <strong>{CLASS_NAMES[c.cls]}</strong>
          <span className={styles.tag}>Nivå {c.level}</span>
          <Tooltip
            containerClassName={styles.tipLayer}
            content="Utstyrsnivå: snittet av våpen og rustning"
          >
            <span className={styles.tag}>Utstyr {gearScore(c)}</span>
          </Tooltip>
        </header>
        <div className={styles.doll}>
          <div className={styles.dollColumn}>
            {(['head', 'chest', 'legs'] as Slot[]).map((slot) => (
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
            {(['weapon', 'charm', 'feet'] as Slot[]).map((slot) => (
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
        <Sheet game={game} />
      </section>
      <section ref={panelRef} className={styles.invCard}>
        <header className={styles.cardHead}>
          <Backpack size={16} />
          <strong>Ryggsekk</strong>
          <span
            className={cx(
              styles.tag,
              c.inventory.length >= INVENTORY_SIZE && styles.bagFull,
            )}
          >
            {c.inventory.length}/{INVENTORY_SIZE}
          </span>
          <span className={styles.goldTag}>
            <Coins size={14} /> {c.gold.toLocaleString('nb-NO')}
          </span>
          {(c.honor ?? 0) > 0 && <Honor amount={c.honor ?? 0} />}
          <Tooltip
            containerClassName={styles.tipLayer}
            content="Klikk for detaljer · dobbeltklikk for å ta på · shift+klikk for å velge flere og dra dem ut for å kaste"
          >
            <Info size={16} className={styles.cardHint} />
          </Tooltip>
        </header>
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
              equipped={equippedAt(item)}
              selected={selection?.from === 'bag' && selection.id === item?.id}
              multiSelected={!!item && checked.has(item.id)}
              better={
                !!item &&
                canEquip(c, item) &&
                score(item) > score(equippedAt(item))
              }
              onSelect={() => {
                if (suppressClick.current) return;
                setChecked(new Set());
                if (item) setSelection({ from: 'bag', id: item.id });
              }}
              onDoubleClick={() => {
                if (item?.type === 'lootbag') {
                  openSack(item);
                  return;
                }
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
        {(dragging ||
          checked.size > 0 ||
          c.inventory.length >= INVENTORY_SIZE) && (
          <p
            className={cx(
              styles.itemMeta,
              !dragging && !checked.size && styles.bagFull,
            )}
          >
            {dragging
              ? 'Slipp utenfor for å kaste.'
              : checked.size
                ? `${checked.size} valgt · dra ut for å kaste.`
                : 'Ryggsekken er full. Nye funn fra monstre blir liggende.'}
          </p>
        )}
        {revealing && (
          <LootReveal
            sack={revealing.sack}
            items={revealing.items}
            onDone={() => setRevealing(null)}
          />
        )}
        {selected && !revealing && (
          <ItemDetail
            item={selected}
            cls={c.cls}
            equipped={selection?.from === 'equipped'}
            compare={selection?.from === 'bag' ? equippedAt(selected) : null}
            setCount={
              selected.set
                ? setPieceCount(Object.values(c.equipment), selected.set)
                : undefined
            }
          >
            {selection?.from === 'equipped' ? (
              <>
                {selected.slot !== 'weapon' && (
                  <Tooltip
                    containerClassName={styles.tipLayer}
                    content={`Ta av ${selected.name}`}
                  >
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
                <RerollButton game={game} item={selected} />
              </>
            ) : (
              <>
                {selected.type === 'lootbag' && (
                  <Button onPress={() => openSack(selected)}>
                    <Gift size={16} /> Åpne sekken
                  </Button>
                )}
                {isGear(selected) && (
                  <>
                    {canEquip(c, selected) ? (
                      <Tooltip
                        containerClassName={styles.tipLayer}
                        content={`Ta på ${selected.name}`}
                      >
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
                    <RerollButton game={game} item={selected} />
                  </>
                )}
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
                  <Tooltip
                    containerClassName={styles.tipLayer}
                    content="Legg ut på auksjonshuset"
                  >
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
                <Tooltip containerClassName={styles.tipLayer} content="Kast">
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
        {!selected && !revealing && (
          <p className={styles.detailEmpty}>
            Velg en gjenstand for å se detaljer.
          </p>
        )}
      </section>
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
                        score(
                          offer.item.slot
                            ? game.c.equipment[offer.item.slot]
                            : null,
                        )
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
                <Tooltip
                  containerClassName={styles.tipLayer}
                  content={`Trekk tilbake ${listing.item.name}`}
                >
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
  const sellable = game.c.inventory.filter(isGear);
  const total = sellable.reduce((sum, item) => sum + vendorSellPrice(item), 0);
  const unusable = game.c.inventory.filter(
    (item) => isGear(item) && !canEquip(game.c, item),
  );
  const unusableTotal = unusable.reduce(
    (sum, item) => sum + vendorSellPrice(item),
    0,
  );
  return (
    <div className={styles.panelBody}>
      <div className={styles.cardHead}>
        <Store size={16} />
        <strong>{villager.name}</strong>
        <span className={styles.tag}>
          {villager.role === 'weapons'
            ? 'Våpen'
            : villager.role === 'armor'
              ? 'Rustning'
              : 'Blandet'}
        </span>
        <span className={styles.goldTag}>
          <Coins size={14} /> {game.c.gold.toLocaleString('nb-NO')}
        </span>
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
            Du kan bruke utstyr opp til nivå {maxGearLevel(game.c.level)}.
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
                    score(item) >
                      score(item.slot ? game.c.equipment[item.slot] : null)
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
                    {locked ? (
                      `Krever nivå ${gearLevelRequired(item.level)}`
                    ) : (
                      <>
                        <Coins size={14} /> {price}
                      </>
                    )}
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
              flat
              disabled={unusable.length === 0}
              onPress={() => game.sellUnusable()}
            >
              Selg alt du ikke kan bruke ({unusableTotal} g)
            </Button>
            <Button
              danger
              disabled={sellable.length === 0}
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
                  <Coins size={14} /> {vendorSellPrice(item)}
                </Button>
              </ItemLine>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

const Swatches = ({
  label,
  colors,
  value,
  onPick,
  custom,
}: {
  label: string;
  colors: string[];
  value: string;
  onPick: (color: string) => void;
  custom?: boolean;
}) => (
  <div className={styles.looksRow}>
    <span className={styles.itemMeta}>{label}</span>
    <div className={styles.swatches} role="radiogroup" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === value}
          aria-label={c}
          className={styles.swatch}
          style={{
            background: c,
            outlineColor: c === value ? 'var(--color-gray-5)' : 'transparent',
          }}
          onClick={() => onPick(c)}
        />
      ))}
      {custom && (
        <input
          type="color"
          className={styles.swatchCustom}
          value={value}
          aria-label={`Egen ${label.toLowerCase()}`}
          onChange={(e) => onPick(e.target.value)}
        />
      )}
    </div>
  </div>
);

const Choices = <T extends string>({
  label,
  options,
  names,
  value,
  onPick,
  note,
}: {
  label: string;
  options: readonly T[];
  names: Record<T, string>;
  value: T;
  onPick: (value: T) => void;
  note?: string;
}) => (
  <div className={styles.looksRow}>
    <span className={styles.itemMeta}>{label}</span>
    {note && <span className={styles.looksNote}>{note}</span>}
    <div className={styles.tabs}>
      {options.map((option) => (
        <Button
          key={option}
          onPress={() => onPick(option)}
          secondary={option === value}
        >
          {names[option]}
        </Button>
      ))}
    </div>
  </div>
);

export const LooksPicker = ({
  looks,
  onChange,
}: {
  looks: Looks;
  onChange: (looks: Looks) => void;
}) => {
  const set = (patch: Partial<Looks>) => onChange({ ...looks, ...patch });
  return (
    <div className={styles.looks}>
      <Swatches
        label="Farge"
        colors={COLORS}
        value={looks.color}
        onPick={(color) => set({ color })}
        custom
      />
      <Choices
        label="Hode"
        options={HATS}
        names={HAT_NAMES}
        value={looks.hat}
        onPick={(hat) => set({ hat })}
        note="Skjules når du har på deg en hjelm"
      />
      <Choices
        label="Ansikt"
        options={FACES}
        names={FACE_NAMES}
        value={looks.face}
        onPick={(face) => set({ face })}
      />
      <Choices
        label="Hals"
        options={ACCESSORIES}
        names={ACCESSORY_NAMES}
        value={looks.accessory}
        onPick={(accessory) => set({ accessory })}
      />
      <Swatches
        label="Detaljfarge"
        colors={TRIMS}
        value={looks.trim}
        onPick={(trim) => set({ trim })}
        custom
      />
    </div>
  );
};

const INSPECT_SLOTS: [Slot, string][] = [
  ['weapon', 'Våpen'],
  ['head', 'Hode'],
  ['chest', 'Bryst'],
  ['legs', 'Bein'],
  ['feet', 'Føtter'],
  ['charm', 'Smykke'],
];

export const InspectPanel = ({ game }: { game: Game }) => {
  const target = game.inspected;
  if (!target) return null;
  return (
    <div className={styles.panelBody}>
      <div className={styles.sectionHead}>
        <ClassIcon cls={target.cls} size={16} />
        <strong>{target.name}</strong>
        <span className={styles.tag}>{CLASS_NAMES[target.cls]}</span>
        <span className={styles.tag}>Nv {target.lvl}</span>
        <span className={styles.tag}>Utstyr {target.gl}</span>
      </div>
      {!target.equipment ? (
        <p className={styles.itemMeta}>
          {Date.now() - target.askedAt > 5000
            ? 'Fikk ikke svar. Spilleren er kanskje ikke pålogget lenger.'
            : 'Henter utstyret…'}
        </p>
      ) : (
        <div className={styles.inspectGrid}>
          {INSPECT_SLOTS.map(([slot, label]) => (
            <div key={slot} className={styles.inspectSlot}>
              <Cell
                slot={slot}
                item={target.equipment![slot]}
                cls={target.cls}
                selected={false}
                onSelect={() => {}}
              />
              <span className={styles.itemMeta}>{label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const BankPanel = ({ game }: { game: Game }) => {
  const c = game.c;
  const bank = c.bank ?? [];
  if (!game.atBank)
    return (
      <p className={styles.itemMeta}>Gå til Bankieren for å bruke banken.</p>
    );
  const grid = (items: Item[], size: number, toBank: boolean) => (
    <div className={styles.bag}>
      {Array.from({ length: Math.max(size, items.length) }, (_, i) => {
        const item = items[i] ?? null;
        return (
          <Cell
            key={item?.id ?? `empty-${i}`}
            slot={null}
            item={item}
            cls={c.cls}
            selected={false}
            onSelect={() => item && game.moveBank(item.id, toBank)}
          />
        );
      })}
    </div>
  );
  return (
    <div className={cx(styles.panelBody, styles.bankLayout)}>
      <section>
        <div className={styles.sectionHead}>
          <strong>Bank</strong>
          <span className={styles.tag}>
            {bank.length}/{BANK_SIZE}
          </span>
          <span className={styles.itemMeta}>Delt mellom karakterene dine</span>
        </div>
        {grid(bank, BANK_SIZE, false)}
      </section>
      <section>
        <div className={styles.sectionHead}>
          <strong>Ryggsekk</strong>
          <span className={styles.tag}>
            {c.inventory.length}/{INVENTORY_SIZE}
          </span>
          <span className={styles.itemMeta}>
            Klikk en ting for å flytte den
          </span>
        </div>
        {grid(c.inventory, INVENTORY_SIZE, true)}
      </section>
    </div>
  );
};

export const RenamePanel = ({
  game,
  onDone,
}: {
  game: Game;
  onDone: () => void;
}) => {
  const [value, setValue] = useState(game.name);
  const cost = game.renameCost;
  const name = cleanName(value);
  const valid = Boolean(name) && name !== game.name;
  return (
    <div className={styles.panelBody}>
      <p className={styles.itemMeta}>
        {cost
          ? `Å bytte navn koster ${cost} gull. Prisen dobles hver gang.`
          : 'Første navnebytte er gratis. Etter det koster det gull, og prisen dobles hver gang.'}
      </p>
      <form
        className={styles.renameForm}
        onSubmit={(e) => {
          e.preventDefault();
          if (valid && game.rename(value)) onDone();
        }}
      >
        <input
          className={styles.nameInput}
          value={value}
          maxLength={NAME_MAX}
          aria-label="Nytt navn"
          onChange={(e) => setValue(e.target.value)}
        />
        <Button
          disabled={!valid || game.c.gold < cost}
          onPress={() => {
            if (valid && game.rename(value)) onDone();
          }}
        >
          {cost ? `Bytt navn · ${cost} gull` : 'Bytt navn · gratis'}
        </Button>
      </form>
    </div>
  );
};

export const CustomizePanel = ({
  game,
  onDelete,
  onSwitch,
}: {
  game: Game;
  onDelete: () => void;
  onSwitch: () => void;
}) => {
  const looks = looksOf(game.c);
  const deleteText = game.c.alts?.length
    ? 'Nivå, utstyr og talenter forsvinner for godt. Gull og ærestegn går til de andre karakterene dine.'
    : 'Nivå, utstyr, gull og talenter forsvinner for godt. Du lager en ny helt etterpå.';
  return (
    <div className={styles.panelBody}>
      <div className={styles.looksPreview}>
        <Avatar game={game} />
      </div>
      <LooksPicker looks={looks} onChange={(next) => game.customize(next)} />
      <div className={styles.dangerZone}>
        <div>
          <strong>Bytt karakter</strong>
          <span className={styles.itemMeta}>
            Du kan ha én karakter av hver klasse.
          </span>
        </div>
        <Button
          flat
          disabled={Boolean(game.raid || game.duel)}
          onPress={onSwitch}
        >
          <Users size={16} /> Karaktervalg
        </Button>
      </div>
      <div className={styles.dangerZone}>
        <div>
          <strong>Bytt klasse</strong>
          <span className={styles.itemMeta}>
            Koster {game.classChangeCost} gull. Våpen og smykke går i sekken, og
            talentene nullstilles.
          </span>
        </div>
        {(Object.keys(CLASS_NAMES) as Cls[])
          .filter((cls) => cls !== game.c.cls)
          .map((cls) => (
            <ConfirmModal
              key={cls}
              title={`Bli ${CLASS_NAMES[cls]}?`}
              message={`Koster ${game.classChangeCost} gull. Du får et nytt startvåpen, og talentene nullstilles.`}
              confirmText="Bytt klasse"
              onConfirm={() => game.changeClass(cls)}
            >
              {({ openConfirmModal }) => (
                <Button
                  flat
                  disabled={!game.canChangeClass(cls)}
                  onPress={openConfirmModal}
                >
                  <ClassIcon cls={cls} size={16} /> {CLASS_NAMES[cls]}
                </Button>
              )}
            </ConfirmModal>
          ))}
      </div>
      <div className={styles.dangerZone}>
        <div>
          <strong>Slett helten</strong>
          <span className={styles.itemMeta}>{deleteText}</span>
        </div>
        <ConfirmModal
          title={`Slette ${game.name}?`}
          message={deleteText}
          confirmText="Slett helten"
          onConfirm={onDelete}
        >
          {({ openConfirmModal }) => (
            <Button danger flat onPress={openConfirmModal}>
              <Trash2 size={16} /> Slett og start på nytt
            </Button>
          )}
        </ConfirmModal>
      </div>
    </div>
  );
};

export const PartyPanel = ({
  game,
  onInspect,
}: {
  game: Game;
  onInspect: (uid: number) => void;
}) => {
  const [search, setSearch] = useState('');
  const [invited, setInvited] = useState<number[]>([]);
  const party = game.party;
  const inParty = new Set(party?.members.map((m) => m.id) ?? []);
  const isLeader = !party || party.leader === game.uid;
  const full = (party?.members.length ?? 1) >= PARTY_SIZE;
  const online = game.onlinePlayers.filter(
    (r) =>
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
          <Button
            flat
            danger
            className={styles.sectionAction}
            onPress={() => game.leaveParty()}
          >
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
              {group.map((member) => {
                const self = member.id === game.uid;
                const remote = game.remotes.get(member.id);
                const online = self || remote?.zone === game.zone;
                const level = self ? game.c.level : remote?.lvl;
                const gear = self ? gearScore(game.c) : remote?.gl;
                return (
                  <li
                    key={member.id}
                    className={cx(styles.member, self && styles.memberSelf)}
                    style={
                      { '--cls': CLASS_COLORS[member.cls] } as CSSProperties
                    }
                  >
                    <span className={styles.memberAvatar}>
                      <ClassIcon cls={member.cls} size={18} />
                    </span>
                    <span className={styles.memberInfo}>
                      <span className={styles.memberName}>
                        <span className={styles.memberNameText}>
                          {self ? 'Deg' : member.name}
                        </span>
                        {party.leader === member.id && (
                          <Crown size={12} className={styles.memberCrown} />
                        )}
                      </span>
                      <span className={styles.itemMeta}>
                        {online ? CLASS_NAMES[member.cls] : 'Frakoblet'}
                      </span>
                    </span>
                    <span className={styles.memberGear}>
                      {level !== undefined && (
                        <span>
                          <ChevronUp size={12} />
                          {level}
                        </span>
                      )}
                      {gear !== undefined && (
                        <span>
                          <Shield size={12} />
                          {gear}
                        </span>
                      )}
                    </span>
                    {!self && online && (
                      <Button
                        flat
                        aria-label={`Inspiser ${member.name}`}
                        onPress={() => onInspect(member.id)}
                      >
                        <Eye size={14} />
                      </Button>
                    )}
                  </li>
                );
              })}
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
              <span className={styles.memberGear}>
                <span>
                  <ChevronUp size={12} />
                  {player.lvl}
                </span>
                {player.gl !== undefined && (
                  <span>
                    <Shield size={12} />
                    {player.gl}
                  </span>
                )}
              </span>
            </span>
            <Button flat onPress={() => onInspect(player.id)}>
              Inspiser
            </Button>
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

const LB_MODES: { id: LeaderboardMode; label: string }[] = [
  { id: 'time', label: 'Raskeste raid' },
  { id: 'dps', label: 'Mest DPS' },
  { id: 'elo', label: 'Duell' },
  { id: 'arena3', label: '3v3' },
  { id: 'arena5', label: '5v5' },
  { id: 'race', label: 'Villmarksløpet' },
];

const PVP_MODES: Partial<Record<LeaderboardMode, DuelMode>> = {
  elo: '1v1',
  arena3: '3v3',
  arena5: '5v5',
};

export const LeaderboardPanel = ({
  game,
  initialKind = 'abakua',
}: {
  game: Game;
  initialKind?: RaidKind;
}) => {
  const [mode, setMode] = useState<LeaderboardMode>('time');
  const [kind, setKind] = useState<RaidKind>(initialKind);
  const [hardPick, setHard] = useState(false);
  const hard =
    Boolean(RAID_DEFS[kind].hardOnly) ||
    (hardPick && Boolean(RAID_DEFS[kind].hard));
  const pvp = PVP_MODES[mode];
  const race = mode === 'race';
  const rows =
    pvp || race
      ? game.leaderboardTop(mode)
      : game.leaderboardTop(mode, kind, hard);
  const own =
    mode === 'time' || mode === 'dps'
      ? game.personalBest(kind, mode, hard)
      : race
        ? rows.find((entry) => entry.uid === game.uid)?.value
        : undefined;
  const target = game.duelTarget;
  const value = (entry: number) =>
    pvp
      ? `${Math.round(entry)} ${pvp === '1v1' ? 'Elo' : 'rating'}`
      : race
        ? `${entry.toFixed(1)} s`
        : mode === 'time'
          ? clearTime(entry)
          : `${Math.round(entry)} DPS`;

  return (
    <div className={styles.panelBody}>
      <div className={styles.lbTabs}>
        {LB_MODES.map((tab) => (
          <Button
            key={tab.id}
            flat={mode !== tab.id}
            onPress={() => setMode(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      {pvp ? (
        <div className={styles.lbOwn}>
          <span>
            Din rating: <strong>{Math.round(game.rating(pvp))}</strong>
          </span>
          {pvp === '1v1' ? (
            <Button disabled={!target} onPress={() => game.challengeNearest()}>
              {target
                ? `Utfordre ${target.name} (Y)`
                : 'Ingen spillere i nærheten'}
            </Button>
          ) : (
            <span className={styles.itemMeta}>
              Still i kø hos Arenamesteren (P)
            </span>
          )}
        </div>
      ) : race ? (
        <p className={styles.itemMeta}>
          Start ved flagget ved inngangen til Villmarka og løp gjennom alle
          sjekkpunktene.
        </p>
      ) : (
        <div className={styles.lbTabs}>
          {(Object.keys(RAID_DEFS) as RaidKind[]).map((id) => (
            <Button key={id} flat={kind !== id} onPress={() => setKind(id)}>
              {RAID_DEFS[id].name}
            </Button>
          ))}
        </div>
      )}
      {!pvp && !race && RAID_DEFS[kind].hard && !RAID_DEFS[kind].hardOnly && (
        <div className={styles.lbTabs}>
          <Button flat={hard} onPress={() => setHard(false)}>
            Normal
          </Button>
          <Button flat={!hard} onPress={() => setHard(true)}>
            Ekspert
          </Button>
        </div>
      )}
      {rows.length === 0 ? (
        <p className={styles.itemMeta}>
          {pvp === '1v1'
            ? 'Ingen har duellert ennå.'
            : pvp
              ? 'Ingen har spilt denne arenaen ennå.'
              : race
                ? 'Ingen har løpt Villmarksløpet ennå.'
                : 'Ingen har klart denne raiden ennå.'}
        </p>
      ) : (
        <ul className={styles.itemList}>
          {rows.slice(0, 20).map((entry, i) => (
            <li
              key={`${entry.uid}-${entry.mode}-${entry.kind ?? 'elo'}-${entry.hard ? 'hm' : ''}`}
              className={cx(
                styles.itemLine,
                entry.uid === game.uid && styles.lbMe,
              )}
            >
              <span className={styles.tag}>#{i + 1}</span>
              <strong>{entry.name}</strong>
              <span className={styles.lbValue}>{value(entry.value)}</span>
            </li>
          ))}
        </ul>
      )}
      {own !== undefined && (
        <p className={styles.itemMeta}>
          {mode === 'time' ? 'Din beste tid' : 'Din beste DPS'}: {value(own)}
        </p>
      )}
    </div>
  );
};

const clearTime = (time: number) => {
  const total = Math.max(0, Math.round(time));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const RAID_THEME: Record<
  RaidKind,
  { title: string; boss: string; color: string }
> = {
  abakua: {
    title: 'Ond Abakuas isslott',
    boss: 'Ond Abakua',
    color: '#5bb8f0',
  },
  mecha: {
    title: 'Mecha-Abakuas verksted',
    boss: 'Mecha-Abakua',
    color: '#ff9f43',
  },
  bakeri: {
    title: 'Pepperkakebakeriet',
    boss: 'Deigmesteren, Glasurheksa & Ovnen',
    color: '#c98a4b',
  },
  troll: {
    title: 'Trollkongens hule',
    boss: 'Trollkongen',
    color: '#7cb342',
  },
  dragon6: {
    title: 'Vinterdragen (6 spillere)',
    boss: 'Vinterdragen',
    color: '#8e7bff',
  },
  dragon20: {
    title: 'Vinterdragen (20 spillere)',
    boss: 'Vinterdragen',
    color: '#ff5252',
  },
  hjort: {
    title: 'Nordlyshallen',
    boss: 'Nordlyshjorten',
    color: '#5fe0a0',
  },
  redet: {
    title: 'Det forbannede redet',
    boss: 'Tindeørnen',
    color: '#ff7043',
  },
};

const RaidBossIcon = ({ kind }: { kind: RaidKind }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(raidBossSprite(kind), 0, 0);
  }, [kind]);
  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      className={styles.pixelSprite}
      aria-hidden
    />
  );
};

const ARENA_KINDS: ArenaKind[] = ['arena3', 'arena5'];

/** Team arena queues and the shop for the arena set */
const ArenaSection = ({ game }: { game: Game }) => {
  const honor = game.c.honor ?? 0;
  const target = gearLevel(game.c.level);
  return (
    <>
      {ARENA_KINDS.map((kind) => {
        const def = ARENA_DEFS[kind];
        const inQueue = game.myQueue?.kind === kind;
        const tooBig = game.raidGroup.length > def.size;
        const queued = game.queueCount(kind);
        return (
          <div
            key={kind}
            className={styles.raid}
            style={{ '--raid': '#f2c94c' } as CSSProperties}
          >
            <span className={styles.raidIcon}>
              <PxIcon core="motangrep" scale={2} />
            </span>
            <div className={styles.raidInfo}>
              <strong className={styles.raidTitle}>PvP-arena {def.mode}</strong>
              <span className={styles.raidBoss}>
                Siste lag som står vinner. Helbredere kan gjenopplive
                lagkamerater.
              </span>
              <div className={styles.raidTags}>
                <span className={styles.tag}>
                  Rating {Math.round(game.rating(def.mode))}
                </span>
                <span className={styles.tag}>
                  <Users size={12} /> {def.size} mot {def.size}
                </span>
                <span className={cx(styles.tag, queued > 0 && styles.tagGood)}>
                  <Hourglass size={12} /> {queued} i kø
                </span>
              </div>
            </div>
            <div className={styles.raidActions}>
              {inQueue ? (
                <Button danger onPress={() => game.leaveQueue()}>
                  Forlat kø
                </Button>
              ) : (
                <Button
                  success
                  disabled={!game.canStartRaid(kind) || !!game.myQueue}
                  onPress={() => game.joinQueue(kind)}
                >
                  {tooBig
                    ? `Gruppen er for stor (maks ${def.size})`
                    : game.party
                      ? 'Still i kø med gruppe'
                      : 'Still i kø'}
                </Button>
              )}
            </div>
          </div>
        );
      })}
      <div className={styles.arenaShop}>
        <div className={styles.sectionHead}>
          <strong>Arenabutikk</strong>
          <Honor amount={honor} />
        </div>
        <span className={styles.itemMeta}>
          Arenarustning får du bare her: 3 ærestegn for seier, 1 for uavgjort og
          1 for vunnet duell. Delene lages på ditt nivå og kan løftes senere.
          Våpenet teller som en del av settet, og settet virker også i raids.
        </span>
        <ul className={styles.arenaBonuses}>
          {SETS.arena.bonuses.map((bonus) => (
            <li key={bonus.pieces}>
              <strong>{bonus.pieces} deler:</strong> {bonus.text}
            </li>
          ))}
        </ul>
        <div className={styles.arenaOffers}>
          {(['weapon', ...ARMOR_SLOTS] as const).map((slot) => {
            const item = game.arenaOffer(slot);
            const price = game.arenaPrice(slot);
            return (
              <Tooltip
                key={slot}
                containerClassName={styles.tipLayer}
                content={
                  <CompareTip
                    item={item}
                    cls={game.c.cls}
                    equipped={game.c.equipment[slot]}
                  />
                }
              >
                <div
                  className={styles.arenaOffer}
                  style={
                    { '--rarity': RARITY_COLORS[item.rarity] } as CSSProperties
                  }
                >
                  <div className={styles.arenaOfferHead}>
                    <ItemSprite item={item} size={48} />
                    <div>
                      <strong>{item.name}</strong>
                      <span className={styles.itemMeta}>
                        Nv {item.level} · {SLOT_NAMES[slot]}
                      </span>
                    </div>
                  </div>
                  <StatLines item={item} compare={game.c.equipment[slot]} />
                  <Button
                    success
                    disabled={honor < price}
                    onPress={() => game.buyArenaPiece(slot)}
                  >
                    Kjøp · <Honor amount={price} />
                  </Button>
                </div>
              </Tooltip>
            );
          })}
        </div>
        {game.arenaPieces.length > 0 && (
          <ul className={styles.itemList}>
            {game.arenaPieces.map((item) => {
              const cost = relevelCost(item, target);
              return (
                <li key={item.id} className={styles.arenaPiece}>
                  <ItemSprite item={item} size={32} />
                  <strong>{item.name}</strong>
                  <span className={styles.tag}>Nv {item.level}</span>
                  {game.canRelevel(item) ? (
                    <Button
                      disabled={honor < cost}
                      onPress={() => game.relevelArenaPiece(item.id)}
                    >
                      Løft til nivå {target} · <Honor amount={cost} />
                    </Button>
                  ) : (
                    <span className={styles.itemMeta}>På ditt nivå</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
};

export const ArenaPanel = ({ game }: { game: Game }) => (
  <div className={cx(styles.panelBody, styles.raidList)}>
    {game.raid || game.duel ? (
      <p className={styles.itemMeta}>Du er allerede i en kamp.</p>
    ) : (
      <ArenaSection game={game} />
    )}
  </div>
);

const RaidRow = ({
  game,
  kind,
  onStart,
}: {
  game: Game;
  kind: RaidKind;
  onStart: (kind: RaidKind, hard: boolean) => void;
}) => {
  const [hardPick, setHard] = useState(false);
  const def = RAID_DEFS[kind];
  const hard = Boolean(def.hardOnly) || (hardPick && Boolean(def.hard));
  const theme = RAID_THEME[kind];
  const canStart = game.canStartRaid(kind, hard);
  const [lo, hi] = def.recommended;
  const queued = game.queueCount(kind, hard);
  const inQueue = game.myQueue?.kind === kind && game.myQueue.hard === hard;
  const min = game.raidMinLevel(kind, hard);
  const max = game.queueCap(kind, hard);
  return (
    <div
      className={cx(styles.raid, hard && styles.raidHard)}
      style={{ '--raid': theme.color } as CSSProperties}
    >
      <span className={styles.raidIcon}>
        <RaidBossIcon kind={kind} />
      </span>
      <div className={styles.raidInfo}>
        <strong className={styles.raidTitle}>
          {theme.title}
          {hard && <span className={styles.hmBadge}>Ekspert</span>}
        </strong>
        <span className={styles.raidBoss}>{theme.boss}</span>
        <div className={styles.raidTags}>
          {!hard && (
            <span className={styles.tag}>
              Anbefalt {lo}–{hi}
            </span>
          )}
          <span
            className={cx(
              styles.tag,
              !game.groupMeetsLevel(kind, hard) && styles.danger,
            )}
          >
            Krever nivå {min}
          </span>
          <span className={styles.tag}>
            Anbefalt utstyr {hard ? def.hard?.gear : def.gear}
          </span>
          {hard && (
            <span
              className={cx(
                styles.tag,
                !game.groupMeetsGear(kind, hard) && styles.danger,
              )}
            >
              Kø krever utstyr {game.raidMinGear(kind, hard)}
            </span>
          )}
          <span className={styles.tag}>
            <Users size={12} /> Maks {max}
          </span>
          <span className={cx(styles.tag, queued > 0 && styles.tagGood)}>
            <Hourglass size={12} /> {queued} i kø
          </span>
        </div>
        {def.hard && !def.hardOnly && (
          <div className={styles.raidModes}>
            <Button flat={hard} onPress={() => setHard(false)}>
              Normal
            </Button>
            <Button flat={!hard} onPress={() => setHard(true)}>
              Ekspert
            </Button>
          </div>
        )}
      </div>
      <div className={styles.raidActions}>
        {inQueue ? (
          <Button danger onPress={() => game.leaveQueue()}>
            Forlat kø
          </Button>
        ) : (
          <Tooltip
            containerClassName={styles.tipLayer}
            content={
              !game.groupMeetsLevel(kind, hard)
                ? `Alle i gruppen må være minst nivå ${min}.`
                : !game.groupMeetsGear(kind, hard)
                  ? `Alle i gruppen må ha minst ${game.raidMinGear(kind, hard)} i utstyr.`
                  : 'Finn andre spillere til raiden'
            }
          >
            <Button
              success
              disabled={!canStart || !game.canQueue(kind, hard)}
              onPress={() => game.joinQueue(kind, hard)}
            >
              Still i kø
            </Button>
          </Tooltip>
        )}
        <Button disabled={!canStart} onPress={() => onStart(kind, hard)}>
          {game.party ? 'Start med gruppe' : 'Start alene'}
        </Button>
      </div>
    </div>
  );
};

export const RaidsPanel = ({
  game,
  onStart,
}: {
  game: Game;
  onStart: (kind: RaidKind, hard: boolean) => void;
}) => (
  <div className={cx(styles.panelBody, styles.raidList)}>
    {(Object.keys(RAID_DEFS) as RaidKind[]).map((kind) => (
      <RaidRow key={kind} game={game} kind={kind} onStart={onStart} />
    ))}
    {!game.raid && game.party && game.party.leader !== game.uid && (
      <p className={cx(styles.itemMeta, styles.note)}>
        Bare gruppelederen kan starte raids.
      </p>
    )}
    {!game.raid &&
      (Object.keys(RAID_DEFS) as RaidKind[])
        .filter((kind) => game.raidGroup.length > RAID_DEFS[kind].maxPlayers)
        .map((kind) => (
          <p key={kind} className={cx(styles.itemMeta, styles.note)}>
            {`${RAID_DEFS[kind].name}: gruppen er for stor. Maks ${RAID_DEFS[kind].maxPlayers} spillere.`}
          </p>
        ))}
  </div>
);

const ChatTime = ({ time }: { time?: number }) =>
  time ? (
    <span className={styles.chatTime}>
      {new Date(time).toLocaleTimeString('nb-NO', {
        hour: '2-digit',
        minute: '2-digit',
      })}{' '}
    </span>
  ) : null;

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
  const [view, setView] = useState<'chat' | 'system'>('chat');
  const [seenSystem, setSeenSystem] = useState(0);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const system = view === 'system';
  const lines = system
    ? game.log.map((entry) => ({
        key: `log-${entry.at}-${entry.text}`,
        time: entry.time,
        log: entry.text,
      }))
    : game.chat.slice(-40).map((message) => ({
        key: message.id,
        time: message.time,
        message,
      }));
  const unread = game.log.filter((entry) => entry.time > seenSystem).length;
  useEffect(() => {
    if (system) setSeenSystem(Date.now());
  }, [system, game.log.length]);
  const party = channel === 'party' && game.party !== null;

  const newest = lines.at(-1)?.key;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [newest]);

  return (
    <div className={cx(styles.chatOverlay, touch && styles.chatTop)}>
      <div className={styles.chatTabs}>
        {(['chat', 'system'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={cx(view === tab && styles.chatTabOn)}
            onClick={() => setView(tab)}
          >
            {tab === 'chat' ? 'Chat' : 'System'}
            {tab === 'system' && !system && unread > 0 && (
              <span className={styles.chatUnread}>{unread}</span>
            )}
          </button>
        ))}
      </div>
      <ul ref={listRef} className={styles.chatLines}>
        {lines.map((line) =>
          'log' in line ? (
            <li key={line.key} className={styles.logLine}>
              <ChatTime time={line.time} />
              {line.log}
            </li>
          ) : (
            <li key={line.key}>
              <ChatTime time={line.time} />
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
          inputRef.current?.blur();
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
          placeholder={
            touch ? 'Trykk for å chatte' : 'Trykk Enter for å chatte'
          }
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
  { keys: 'R', what: 'Sterkeste evne (nivå 10)' },
  { keys: '1 / 2 / 3', what: 'Evner fra talenttreet (nivå 20, 30, 50)' },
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
  { keys: 'V', what: 'Rangering' },
  { keys: 'Y', what: 'Utfordre nærmeste til duell' },
  { keys: 'P', what: 'PvP-arena 3v3 og 5v5' },
  {
    keys: 'B',
    what: 'Snakk med kjøpmann eller åpne auksjonshuset du står ved',
  },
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
    (p) =>
      game.hasSeen(p.a) !== game.hasSeen(p.b) &&
      p.a !== 'skumring' &&
      p.b !== 'skumring',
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
      {(game.party?.members ?? [])
        .map((member) => game.remotes.get(member.id))
        .filter((remote) => remote && remote.zone === game.zone)
        .map((remote) => (
          <span
            key={remote!.id}
            className={styles.mapParty}
            title={remote!.name}
            style={{
              left: pct(remote!.x, OVERWORLD.w),
              top: pct(remote!.y, OVERWORLD.h),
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

export const PatchNotesPanel = () => {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={cx(styles.panelBody, styles.patchNotes)}>
      {PATCH_NOTES.map((note) => (
        <section key={note.version}>
          <strong className={styles.helpHeading}>
            Versjon {note.version}: {note.title}
          </strong>
          <span className={styles.itemMeta}>{note.date}</span>
          <ul>
            {note.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {note.raids?.map((raid) => {
            const key = `${note.version}-${raid.name}`;
            return (
              <div key={key}>
                <Button flat onPress={() => setOpen(open === key ? null : key)}>
                  {open === key ? '▾' : '▸'} {raid.name}
                </Button>
                {open === key && (
                  <ul>
                    {raid.mechanics.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
};
