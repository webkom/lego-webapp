import { Button, Tab, TabContainer } from '@webkom/lego-bricks';
import { useState } from 'react';
import styles from './JuleRpg.module.css';
import { canEquip } from './character';
import {
  ACCESSORIES,
  CLASS_NAMES,
  ACCESSORY_NAMES,
  COLORS,
  INVENTORY_SIZE,
  MAX_LISTINGS,
  RARITY_COLORS,
  RARITY_NAMES,
  SLOT_NAMES,
  itemClass,
} from './data';
import type { Accessory, Item, Slot } from './data';
import type { Game } from './game';
import type { ReactNode } from 'react';

const ItemName = ({ item }: { item: Item }) => (
  <span
    className={styles.itemName}
    style={{ color: RARITY_COLORS[item.rarity] }}
  >
    {item.name}
  </span>
);

const stats = (item: Item) =>
  [
    `nivå ${item.level ?? 1}`,
    itemClass(item) && `kun ${CLASS_NAMES[itemClass(item)!]}`,
    item.atk && `+${item.atk} angrep`,
    item.def && `+${item.def} forsvar`,
    item.hp && `+${item.hp} liv`,
    item.crit && `+${item.crit} krit`,
    item.haste && `+${item.haste}% angrepshastighet`,
  ]
    .filter(Boolean)
    .join(', ');

const score = (item: Item | null) =>
  item
    ? item.atk * 10 +
      item.def * 8 +
      item.hp +
      (item.crit ?? 0) * 6 +
      (item.haste ?? 0) * 6
    : 0;

const ItemLine = ({ item, children }: { item: Item; children?: ReactNode }) => (
  <li className={styles.itemLine}>
    <div>
      <ItemName item={item} />
      <div className={styles.itemMeta}>
        {RARITY_NAMES[item.rarity]} {SLOT_NAMES[item.slot].toLowerCase()} ·{' '}
        {stats(item)}
      </div>
    </div>
    <div className={styles.itemActions}>{children}</div>
  </li>
);

export const InventoryPanel = ({ game }: { game: Game }) => {
  const [selling, setSelling] = useState<string | null>(null);
  const [price, setPrice] = useState('50');
  const c = game.c;

  return (
    <div className={styles.panelBody}>
      <h4>Utstyrt nå</h4>
      <ul className={styles.itemList}>
        {(Object.keys(c.equipment) as Slot[]).map((slot) => {
          const item = c.equipment[slot];
          return item ? (
            <ItemLine key={slot} item={item}>
              {slot !== 'weapon' && (
                <Button onPress={() => game.unequip(slot)}>Ta av</Button>
              )}
            </ItemLine>
          ) : (
            <li key={slot} className={styles.itemLine}>
              <span className={styles.itemMeta}>{SLOT_NAMES[slot]}: tomt</span>
            </li>
          );
        })}
      </ul>
      <h4>
        Ryggsekk ({c.inventory.length}/{INVENTORY_SIZE})
      </h4>
      {c.inventory.length === 0 && (
        <p className={styles.itemMeta}>Ryggsekken er tom.</p>
      )}
      <ul className={styles.itemList}>
        {c.inventory.map((item) => (
          <ItemLine key={item.id} item={item}>
            {canEquip(c, item) &&
              score(item) > score(c.equipment[item.slot]) && (
                <span className={styles.better}>↑ Bedre</span>
              )}
            {canEquip(c, item) && (
              <Button onPress={() => game.equip(item.id)}>Ta på</Button>
            )}
            {selling === item.id ? (
              <>
                <input
                  className={styles.priceInput}
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  aria-label="Pris i gull"
                />
                <Button
                  onPress={() => {
                    game.listItem(item.id, Number(price));
                    setSelling(null);
                  }}
                >
                  Legg ut
                </Button>
              </>
            ) : (
              <Button onPress={() => setSelling(item.id)}>Selg</Button>
            )}
          </ItemLine>
        ))}
      </ul>
    </div>
  );
};

export const AuctionPanel = ({ game }: { game: Game }) => {
  const [tab, setTab] = useState<'buy' | 'mine'>('buy');
  const offers = [...game.market.entries()].flatMap(([sellerId, seller]) =>
    seller.listings.map((listing) => ({
      sellerId,
      seller: seller.name,
      ...listing,
    })),
  );

  return (
    <div className={styles.panelBody}>
      <TabContainer>
        <Tab active={tab === 'buy'} onPress={() => setTab('buy')}>
          Kjøp
        </Tab>
        <Tab active={tab === 'mine'} onPress={() => setTab('mine')}>
          Mine varer ({game.c.listings.length}/{MAX_LISTINGS})
        </Tab>
      </TabContainer>
      {tab === 'buy' ? (
        <>
          <p className={styles.itemMeta}>
            Bare varer fra spillere som er pålogget vises. Du har {game.c.gold}{' '}
            gull.
          </p>
          {offers.length === 0 && <p>Ingen varer til salgs akkurat nå.</p>}
          <ul className={styles.itemList}>
            {offers.map((offer) => (
              <ItemLine key={offer.id} item={offer.item}>
                <span className={styles.itemMeta}>{offer.seller}</span>
                <Button
                  onPress={() => game.buy(offer.sellerId, offer.id)}
                  disabled={
                    game.c.gold < offer.price || game.pendingBuy !== null
                  }
                >
                  Kjøp {offer.price} g
                </Button>
              </ItemLine>
            ))}
          </ul>
        </>
      ) : (
        <>
          {game.c.listings.length === 0 && (
            <p>Du har ingenting ute. Selg ting fra ryggsekken.</p>
          )}
          <ul className={styles.itemList}>
            {game.c.listings.map((listing) => (
              <ItemLine key={listing.id} item={listing.item}>
                <span className={styles.itemMeta}>{listing.price} g</span>
                <Button onPress={() => game.cancelListing(listing.id)}>
                  Trekk tilbake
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
