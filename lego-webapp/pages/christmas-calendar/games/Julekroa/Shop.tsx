import { Button } from '@webkom/lego-bricks';
import { useState } from 'react';
import { DecorArt } from './DecorArt';
import styles from './Julekroa.module.css';
import { DECOR } from './decor';
import { OUTFITS, SLOT_NAMES } from './outfits';
import { Abaku } from './parts';
import { Coin } from './ui';
import type { Decor, Shop as ShopState } from './decor';
import type { Outfit, OutfitSlot } from './outfits';

/*
 * Julebutikken: her bruker du tipsen fra kroa på julepynt.
 * Det du kjøper havner på lageret til du setter det ut i kroa.
 */

type Props = {
  shop: ShopState;
  onChange: (shop: ShopState) => void;
  onDecorate: () => void;
  onBack: () => void;
};

const bonusText = ({ bonus }: Decor) =>
  [
    bonus.patience && `+${bonus.patience} % ventetid`,
    bonus.tips && `+${bonus.tips} % tips`,
  ]
    .filter(Boolean)
    .join(' · ');

const SLOTS = Object.keys(SLOT_NAMES) as OutfitSlot[];

const Shop = ({ shop, onChange, onDecorate, onBack }: Props) => {
  // Julepynt til kroa, eller klær og frisyrer til Abaku
  const [tab, setTab] = useState<'pynt' | 'garderobe'>('pynt');

  const buyOutfit = (outfit: Outfit) => {
    if (shop.money < outfit.price || shop.wardrobe.includes(outfit.id)) return;
    // Det du kjøper tar Abaku på seg med en gang
    onChange({
      ...shop,
      money: shop.money - outfit.price,
      wardrobe: [...shop.wardrobe, outfit.id],
      worn: { ...shop.worn, [outfit.slot]: outfit.id },
    });
  };

  const toggleOutfit = (outfit: Outfit) => {
    const worn = { ...shop.worn };
    if (worn[outfit.slot] === outfit.id) delete worn[outfit.slot];
    else worn[outfit.slot] = outfit.id;
    onChange({ ...shop, worn });
  };

  const buy = (decor: Decor) => {
    if (shop.money < decor.price || shop.owned.includes(decor.id)) return;
    onChange({
      ...shop,
      money: shop.money - decor.price,
      owned: [...shop.owned, decor.id],
    });
  };

  return (
    <div className={styles.game}>
      <div className={styles.shop}>
        <div className={styles.shopHeader}>
          <h3 className={styles.outlined}>Julebutikken</h3>
          <span className={styles.coins}>
            <Coin size={28} /> <b>{shop.money} kr</b>
          </span>
        </div>
        <div className={styles.shopTabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pynt'}
            className={tab === 'pynt' ? styles.shopTabOn : ''}
            onClick={() => setTab('pynt')}
          >
            Julepynt
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'garderobe'}
            className={tab === 'garderobe' ? styles.shopTabOn : ''}
            onClick={() => setTab('garderobe')}
          >
            Garderoben din
          </button>
        </div>

        {tab === 'pynt' ? (
          <>
            <p className={styles.shopIntro}>
              <b>Ventetid</b> betyr at gjestene orker å vente lenger før de blir
              sure. <b>Tips</b> betyr mer penger per gjest. Pynten virker bare
              når den står ute i kroa.
            </p>

            <div className={styles.shelf}>
              {[...DECOR]
                .sort((a, b) => a.price - b.price)
                .map((decor) => {
                  const owned = shop.owned.includes(decor.id);
                  const out = shop.placed.some((p) => p.id === decor.id);
                  return (
                    <div
                      key={decor.id}
                      className={`${styles.ware} ${owned ? styles.sold : ''}`}
                    >
                      <span className={styles.wareArt}>
                        <DecorArt
                          id={decor.id}
                          scale={Math.min(1, 80 / decor.width)}
                        />
                      </span>
                      <b>{decor.name}</b>
                      <span className={styles.wareAbout}>{decor.about}</span>
                      <span
                        className={`${styles.bonusTag} ${
                          decor.bonus.patience ? '' : styles.tipsTag
                        }`}
                      >
                        {bonusText(decor)}
                      </span>
                      {owned ? (
                        <span className={styles.wareOwned}>
                          {out ? 'Står i kroa ✓' : 'På lageret'}
                        </span>
                      ) : (
                        <Button
                          dark
                          disabled={shop.money < decor.price}
                          onPress={() => buy(decor)}
                        >
                          Kjøp · {decor.price} kr
                        </Button>
                      )}
                    </div>
                  );
                })}
            </div>
          </>
        ) : (
          <>
            <div className={styles.mirror}>
              <Abaku size={128} />
              <p className={styles.shopIntro}>
                Klær og frisyrer er bare for stilens skyld, de gir ingen bonus.
                Trykk på noe du eier for å ta det på eller av.
              </p>
            </div>
            {SLOTS.map((slot) => (
              <section key={slot} className={styles.closet}>
                <h4>{SLOT_NAMES[slot]}</h4>
                <div className={styles.shelf}>
                  {OUTFITS.filter((outfit) => outfit.slot === slot).map(
                    (outfit) => {
                      const owned = shop.wardrobe.includes(outfit.id);
                      const on = shop.worn[slot] === outfit.id;
                      return (
                        <div
                          key={outfit.id}
                          className={`${styles.ware} ${on ? styles.sold : ''}`}
                        >
                          {/* Prøv på: Abaku med det han har på seg, pluss dette */}
                          <Abaku
                            size={72}
                            worn={{ ...shop.worn, [slot]: outfit.id }}
                          />
                          <b>{outfit.name}</b>
                          {owned ? (
                            <Button onPress={() => toggleOutfit(outfit)}>
                              {on ? 'Ta av' : 'Ta på'}
                            </Button>
                          ) : (
                            <Button
                              dark
                              disabled={shop.money < outfit.price}
                              onPress={() => buyOutfit(outfit)}
                            >
                              Kjøp · {outfit.price} kr
                            </Button>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
              </section>
            ))}
          </>
        )}

        <div className={styles.decorButtons}>
          <Button size="large" onPress={onBack}>
            Tilbake til tavla
          </Button>
          <Button dark size="large" onPress={onDecorate}>
            Pynt kroa
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Shop;
