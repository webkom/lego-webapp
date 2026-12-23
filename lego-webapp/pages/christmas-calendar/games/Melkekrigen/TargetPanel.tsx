import { Button, Flex } from '@webkom/lego-bricks';
import { useState } from 'react';
import styles from './Melkekrigen.module.css';
import { duration, herdText, number, percent } from './format';
import { CowIcon } from './parts';
import { barrowSprite } from './render';
import {
  ABAKUA,
  COWS,
  COW_IDS,
  attackOf,
  barrowLoad,
  barrowSpeed,
  carryOf,
  defenceOf,
  defencePower,
  fight,
  herd,
  herdSize,
  mapHerd,
  raidMs,
  travelMs,
} from './rules';
import { urlOf } from './scene';
import { fertility } from './terrain';
import type { Farm, Herd } from './rules';
import type { Place, World } from './world';

const TargetPanel = ({
  world,
  farm,
  target,
  visiting,
  onVisit,
}: {
  world: World;
  farm: Farm;
  target: Place;
  visiting: boolean;
  onVisit: () => void;
}) => {
  const [chosen, setChosen] = useState<Herd>(herd());
  const [wanted, setWanted] = useState(Infinity);
  const { now } = world;
  const cows = mapHerd(chosen, (n, cow) => Math.min(n, farm.cows[cow]));
  const pail = world.hasPail(target.id);
  const seen = world.me?.intel.find((i) => i.target === target.id);
  const intel = seen && pail ? { ...seen, fence: 1 } : seen;
  const isProtected = target.protectedUntil > now;
  const attack = attackOf(cows, farm.decor);
  const carry = carryOf(cows, farm.decor, farm.dairy);
  const own = world.me?.farms.find((f) => f.id === target.id);
  const sendable = { ...farm.cows, speider: own ? farm.cows.speider : 0 };
  const room = own ? world.room(own) : 0;
  const guess =
    intel && attack && !own ? fight(cows, intel, farm.decor, farm.dairy) : null;
  const barrowMax = Math.min(barrowLoad(farm.dairy), Math.floor(farm.milk));
  const barrow = Math.min(wanted, barrowMax);
  const barrowAway = world.barrowOut(farm);
  const load = Math.floor(Math.min(carry, farm.milk));
  const send = (kind: 'raid' | 'scout' | 'help') => {
    const herds = COW_IDS.map((cow) => cows[cow]);
    world.act(
      kind === 'raid'
        ? [kind, farm.id, target.id, ...herds, 'more']
        : [kind, farm.id, target.id, ...herds],
    );
    setChosen(herd());
  };
  return (
    <div className={styles.columns}>
      <section className={styles.panel}>
        <h3 className={styles.heading}>
          {target.name}
          {target.player && ` (${target.player})`}
        </h3>
        {target.size && <p className={styles.note}>{target.size}</p>}
        <p className={styles.note}>Fruktbarhet: {percent(fertility(target))}</p>
        {pail && !own && (
          <p className={styles.text}>
            Gullspannet står her. Vinner du, tar kuene det med hjem. Gjerdet
            hjelper ikke gården så lenge den har det.
          </p>
        )}
        {target.owner === 'npc' && (
          <p className={styles.text}>
            {target.id === ABAKUA.id
              ? 'Alle angriper de samme kuene her, så gå gjerne sammen.'
              : 'Alle deler denne gården, så andre kan ha tatt melken før deg.'}
          </p>
        )}
        {own ? (
          <p className={styles.text}>
            {number(own.milk)} melk, {herdText(own.cows)}. Forsvar:{' '}
            {Math.ceil(defenceOf(pail ? { ...own, fence: 1 } : own))}.
          </p>
        ) : intel ? (
          <>
            <p className={styles.text}>
              {number(intel.milk)} melk, {herdText(intel.cows)}. Forsvar:{' '}
              {Math.ceil(defenceOf(intel))}.
            </p>
            <p className={styles.note}>
              Speidet for {duration(now - intel.at)} siden
            </p>
          </>
        ) : (
          <p className={styles.text}>
            Send en speider for å se hva som er på gården, eller angrip med en
            gang.
          </p>
        )}
        {target.owner === 'player' && !visiting && (
          <Button size="small" onPress={onVisit}>
            Besøk gården
          </Button>
        )}
        {isProtected && !own && (
          <p className={styles.text}>
            Ny spiller. Kan angripes om {duration(target.protectedUntil - now)}.
          </p>
        )}
      </section>
      <div className={styles.stack}>
        {own && (
          <section className={`${styles.panel} ${styles.head}`}>
            <img
              className={styles.cow}
              src={urlOf(barrowSprite(barrow))}
              alt=""
            />
            <div>
              <strong>Trillebår</strong>
              <span className={styles.note}>
                {barrowAway
                  ? 'Er ute og må hjem før du kan sende den igjen.'
                  : `${number(barrow)} melk, fremme om ${duration(travelMs(farm, target, barrowSpeed(farm.dairy)))}. Høyere nivå på fjøset gir plass til mer og høyere fart.`}
              </span>
              {!barrowAway && (
                <input
                  className={styles.wide}
                  type="range"
                  aria-label="Melk i trillebåra"
                  min={0}
                  max={barrowMax}
                  value={barrow}
                  onChange={(event) => setWanted(Number(event.target.value))}
                />
              )}
            </div>
            <Button
              size="small"
              aria-label="Send trillebåra"
              disabled={barrowAway || !barrow}
              onPress={() => world.act(['barrow', farm.id, target.id, barrow])}
            >
              Send
            </Button>
          </section>
        )}
        <section className={`${styles.panel} ${styles.stack}`}>
          <div className={styles.sendTop}>
            <h3 className={styles.heading}>Send kuer</h3>
            <Button
              size="small"
              disabled={!herdSize(sendable)}
              onPress={() => setChosen(sendable)}
            >
              Velg alle
            </Button>
          </div>
          {COW_IDS.map((cow) => (
            <label key={cow} className={styles.head}>
              <CowIcon cow={cow} />
              <span>
                {COWS[cow].name}: {cows[cow]} av {farm.cows[cow]}
              </span>
              <input
                className={styles.slider}
                type="range"
                min={0}
                max={farm.cows[cow]}
                value={cows[cow]}
                disabled={!farm.cows[cow]}
                onChange={(event) =>
                  setChosen({ ...cows, [cow]: Number(event.target.value) })
                }
              />
            </label>
          ))}
          <p className={styles.note}>
            {herdSize(cows)
              ? `Fremme om ${duration(raidMs(farm, target, cows, target.owner === 'player'))}. ${own ? `Forsvar ${defencePower(cows)}, kan bære ${number(carry)} melk` : `Angrep ${number(attack)}, kan bære ${number(carry)} melk`}.`
              : 'Velg hvor mange du vil sende.'}
          </p>
          {guess && (
            <p className={styles.text}>
              {guess.won
                ? `Nok til å vinne og ta ${number(guess.loot)} melk, hvis gården er som da du speidet.`
                : 'For få til å vinne, hvis gården er som da du speidet.'}
            </p>
          )}
          {own && (
            <p className={styles.note}>
              Send melk: kuene leverer melken og går hjem. Send hjelp: kuene
              flytter dit og forsvarer gården, som har {room} ledige plasser.
            </p>
          )}
          <Flex gap="var(--spacing-sm)">
            {own ? (
              <>
                <Button
                  disabled={!load}
                  onPress={() => {
                    world.act([
                      'milk',
                      farm.id,
                      target.id,
                      ...COW_IDS.map((cow) => cows[cow]),
                      load,
                      'more',
                    ]);
                    setChosen(herd());
                  }}
                >
                  {load ? `Send ${number(load)} melk` : 'Send melk'}
                </Button>
                <Button
                  dark
                  disabled={!herdSize(cows) || herdSize(cows) > room}
                  onPress={() => send('help')}
                >
                  {herdSize(cows) > room
                    ? 'Ikke plass i stallen'
                    : 'Send hjelp'}
                </Button>
              </>
            ) : (
              <>
                <Button disabled={!cows.speider} onPress={() => send('scout')}>
                  Speid
                </Button>
                <Button
                  dark
                  disabled={!attack || isProtected}
                  onPress={() => send('raid')}
                >
                  Angrip
                </Button>
              </>
            )}
          </Flex>
        </section>
      </div>
    </div>
  );
};

export default TargetPanel;
