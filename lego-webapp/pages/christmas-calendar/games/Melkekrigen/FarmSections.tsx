import { Button } from '@webkom/lego-bricks';
import { useState } from 'react';
import Art from './Art';
import styles from './Melkekrigen.module.css';
import { wallColor } from './buildings';
import { count, duration, number, percent } from './format';
import { Price } from './icons';
import { CowIcon, Meter, Wait } from './parts';
import {
  BARN_COLORS,
  BUILDING_IDS,
  COWS,
  COW_IDS,
  DECOR,
  DECOR_SPOTS,
  MAX_LEVEL,
  MAX_STALLS,
  attackOf,
  barnRoom,
  bonusOf,
  buildingCost,
  defenceOf,
  fenceBonus,
  income,
  queueEnd,
  stallCount,
  stallLevel,
  tankRoom,
  trainMs,
  trainShare,
  carryOf,
  herd,
} from './rules';
import { MAX_QUEUE, aliveIn } from './sim';
import type { Bonus, Building, Cow, Farm } from './rules';
import type { World } from './world';

const BUILDINGS: Record<
  Building,
  {
    name: string;
    desc: string;
    unit: string;
    value: (farm: Farm) => string;
  }
> = {
  dairy: {
    name: 'Fjøs',
    desc: 'Lager melk, og kuene herfra bærer mer',
    unit: 'melk i timen',
    value: (farm) => number(income(farm) * 60),
  },
  tank: {
    name: 'Melketank',
    desc: 'Når tanken er full, stopper melken',
    unit: 'melk',
    value: (farm) => number(tankRoom(farm)),
  },
  barn: {
    name: 'Stall',
    desc: 'Gir plass til kuer og trener dem raskere',
    unit: 'kuer',
    value: (farm) => number(barnRoom(farm.barn)),
  },
  fence: {
    name: 'Gjerde',
    desc: 'Hjelper kuene med å forsvare gården',
    unit: 'forsvar',
    value: (farm) => `+${Math.round((fenceBonus(farm.fence) - 1) * 100)} %`,
  },
};

const shorter = (barn: number) => percent(1 - trainShare(barn));

type SectionProps = { world: World; farm: Farm };

export const BuildingSection = ({
  world,
  farm,
  onSettle,
}: SectionProps & { onSettle: () => void }) => {
  const cost = world.nextFarmCost;
  const full = Math.min(1, farm.milk / tankRoom(farm));
  return (
    <section className={styles.buildings}>
      {BUILDING_IDS.map((id, i) => {
        const { name, desc, unit, value } = BUILDINGS[id];
        const price = buildingCost(id, farm[id]);
        const level = id === 'barn' ? stallLevel(farm.barn) : farm[id];
        const stalls = stallCount(farm.barn);
        const newStall = id === 'barn' && stallCount(farm.barn + 1) > stalls;
        return (
          <div key={id} className={`${styles.panel} ${styles.building}`}>
            <Art
              key={level}
              kind={id}
              level={level}
              color={farm.color}
              fill={Math.round(full * 50) / 50}
            />
            <div className={styles.stack}>
              <div>
                <strong className={styles.name}>
                  {id === 'barn' ? `${name} ${stalls} av ${MAX_STALLS}` : name}
                </strong>
                <span className={styles.level}>nivå {level}</span>
                <span className={styles.note}>{desc}</span>
                {id === 'barn' && stalls < MAX_STALLS && (
                  <span className={styles.note}>
                    Hver gård kan ha {MAX_STALLS} staller. Du kan bygge en ny
                    når denne er på nivå {MAX_LEVEL}.
                  </span>
                )}
              </div>
              <span>
                {value(farm)}
                {price && (
                  <>
                    <span aria-label="blir"> → </span>
                    <strong>{value({ ...farm, [id]: farm[id] + 1 })}</strong>
                  </>
                )}{' '}
                {unit}
              </span>
              {id === 'barn' && (
                <span>
                  {shorter(farm.barn)}
                  {shorter(farm.barn + 1) !== shorter(farm.barn) && (
                    <>
                      <span aria-label="blir"> → </span>
                      <strong>{shorter(farm.barn + 1)}</strong>
                    </>
                  )}{' '}
                  kortere treningstid
                </span>
              )}
              <div className={styles.buy}>
                <Button
                  success
                  aria-label={newStall ? 'Bygg ny stall' : `Oppgrader ${name}`}
                  disabled={!price || farm.milk < price}
                  onPress={() => world.act(['upgrade', farm.id, i])}
                >
                  {price ? (
                    <>
                      {newStall ? 'Bygg ny stall' : 'Oppgrader'}
                      <Price milk={price} />
                    </>
                  ) : (
                    'Høyeste nivå'
                  )}
                </Button>
                {price && <Wait farm={farm} cost={price} />}
              </div>
            </div>
          </div>
        );
      })}
      {cost && (
        <div className={`${styles.panel} ${styles.building}`}>
          <Art kind="dairy" level={1} color={farm.color} />
          <div className={styles.stack}>
            <div>
              <strong className={styles.name}>Ny gård</strong>
              <span className={styles.note}>
                Lager sin egen melk. Velg plass på kartet
              </span>
            </div>
            <div className={styles.buy}>
              <Button success disabled={farm.milk < cost} onPress={onSettle}>
                Bygg
                <Price milk={cost} />
              </Button>
              <Wait farm={farm} cost={cost} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const TrainForm = ({ world, farm, cow }: SectionProps & { cow: Cow }) => {
  const [wanted, setWanted] = useState(1);
  const c = COWS[cow];
  const carries = (id: Cow) =>
    carryOf({ ...herd(), [id]: 1 }, farm.decor, farm.dairy);
  const room = world.room(farm);
  const queueFull = farm.queue.length >= MAX_QUEUE;
  const max = queueFull ? 0 : Math.min(room, Math.floor(farm.milk / c.cost));
  const n = Math.max(1, Math.min(wanted, max));
  const time = n * trainMs(cow, farm);
  const wait = queueEnd(farm, world.now) - world.now;
  return (
    <div className={styles.train}>
      <div className={styles.stack}>
        <span>{c.desc}</span>
        <dl className={styles.stats}>
          <Meter name="Angrep" value={c.attack} max={22} />
          <Meter name="Forsvar" value={c.defence} max={16} />
          <Meter name="Fart" value={c.speed} max={60} />
          <Meter name="Bærer" value={carries(cow)} max={carries('raider')} />
        </dl>
      </div>
      <div className={styles.stack}>
        <div className={styles.amount}>
          <Button
            aria-label={`Én ${c.name.toLowerCase()} mindre`}
            disabled={n <= 1}
            onPress={() => setWanted(n - 1)}
          >
            -
          </Button>
          <input
            className={styles.wide}
            type="range"
            aria-label={`Antall ${c.plural}`}
            min={1}
            max={Math.max(1, max)}
            value={n}
            disabled={max < 2}
            onChange={(event) => setWanted(Number(event.target.value))}
          />
          <Button
            aria-label={`Én ${c.name.toLowerCase()} mer`}
            disabled={n >= max}
            onPress={() => setWanted(n + 1)}
          >
            +
          </Button>
          <Button
            aria-label={`Så mange ${c.plural} som mulig`}
            disabled={n >= max}
            onPress={() => setWanted(max)}
          >
            Maks
          </Button>
        </div>
        <dl className={styles.total}>
          <div>
            <dt>Pris</dt>
            <dd>
              <Price milk={n * c.cost} />
            </dd>
          </div>
          <div>
            <dt>Treningstid</dt>
            <dd>{duration(time)}</dd>
          </div>
          <div>
            <dt>Ferdig om</dt>
            <dd>{duration(wait + time)}</dd>
          </div>
        </dl>
        <Button
          success
          disabled={!max}
          onPress={() => {
            world.act(['train', farm.id, COW_IDS.indexOf(cow), n]);
            setWanted(1);
          }}
        >
          Tren {count(cow, n)}
        </Button>
        {queueFull ? (
          <span className={styles.note}>Køen er full</span>
        ) : !room ? (
          <span className={styles.note}>Stallen er full</span>
        ) : (
          <Wait farm={farm} cost={c.cost} />
        )}
      </div>
    </div>
  );
};

const TrainingQueue = ({ world, farm }: SectionProps) => {
  const { now } = world;
  if (!farm.queue.length) return null;
  return (
    <section className={`${styles.panel} ${styles.stack}`}>
      <div className={styles.sendTop}>
        <h3 className={styles.heading}>Trener nå</h3>
        <span>
          Alle ferdig om{' '}
          <strong className={styles.timer}>
            {duration(queueEnd(farm, now) - now)}
          </strong>
        </span>
      </div>
      <ol className={styles.queue}>
        {farm.queue.map((batch, i) => (
          <li key={i}>
            <CowIcon cow={batch.cow} />
            <div>
              <strong>{count(batch.cow, batch.n)}</strong>
              {i ? (
                <span className={styles.note}>I kø</span>
              ) : (
                <span className={styles.meter}>
                  <span
                    style={{
                      width: `${Math.min(1, (now - batch.from) / batch.each) * 100}%`,
                    }}
                  />
                </span>
              )}
            </div>
            <span className={styles.timer}>
              {duration(batch.from + batch.n * batch.each - now)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export const CowSection = ({ world, farm }: SectionProps) => {
  const [chosen, setChosen] = useState<Cow>('raider');
  const places = barnRoom(farm.barn);
  const away = (cow: Cow) =>
    world.raids
      .filter((r) => (r.kind === 'help' ? r.target : r.farm) === farm.id)
      .reduce((sum, r) => sum + aliveIn(r)[cow], 0);
  return (
    <section className={styles.stack}>
      <div className={`${styles.panel} ${styles.stack}`}>
        <div className={styles.herd}>
          {COW_IDS.map((cow) => (
            <Button
              key={cow}
              className={cow === chosen ? styles.picked : styles.pick}
              aria-pressed={cow === chosen}
              onPress={() => setChosen(cow)}
            >
              <CowIcon cow={cow} />
              <span>
                {COWS[cow].name} <strong>({farm.cows[cow]})</strong>
                {away(cow) > 0 && <small>{away(cow)} på tur</small>}
              </span>
            </Button>
          ))}
        </div>
        <div className={styles.herdFacts}>
          <span>
            Plass i stallen:{' '}
            <strong>
              {number(places - world.room(farm))} av {number(places)}
            </strong>
          </span>
          <span>
            Angrep: <strong>{number(attackOf(farm.cows, farm.decor))}</strong>
          </span>
          <span>
            Forsvar:{' '}
            <strong>
              {number(defenceOf(farm.pail ? { ...farm, fence: 1 } : farm))}
            </strong>
          </span>
        </div>
        <TrainForm
          key={`${farm.id}-${chosen}`}
          world={world}
          farm={farm}
          cow={chosen}
        />
      </div>
      <TrainingQueue world={world} farm={farm} />
    </section>
  );
};

const BONUSES: Record<Bonus, (n: number) => string> = {
  milk: (n) => `${n} % mer melk`,
  attack: (n) => `${n} % sterkere angrep`,
  defence: (n) => `${n} % sterkere forsvar`,
  speed: (n) => `${n} % raskere kuer`,
  carry: (n) => `Kuene bærer ${n} % mer`,
  train: (n) => `${n} % raskere trening`,
  tank: (n) => `${n} % større melketank`,
  safe: (n) => `${n} melk mer er trygg mot tyver`,
  spy: (n) => `Andre må sende ${n} speider mer`,
};
const BONUS_IDS = Object.keys(BONUSES) as Bonus[];
const WARES = DECOR.map((item, i) => ({ ...item, i })).sort(
  (a, b) => a.cost - b.cost,
);

export const DecorSection = ({
  world,
  farm,
  placing,
  onMove,
  onRename,
  onPlayerName,
}: SectionProps & {
  placing: number | null;
  onMove: (id: number | null) => void;
  onRename: () => void;
  onPlayerName: () => void;
}) => (
  <section className={styles.stack}>
    <div className={styles.buildings}>
      <div className={`${styles.panel} ${styles.building}`}>
        <Art kind="dairy" level={farm.dairy} color={farm.color} />
        <div className={styles.stack}>
          <div>
            <strong>Farge på fjøset</strong>
            <span className={styles.note}>Vises også på kartet</span>
          </div>
          <div className={styles.colors}>
            {BARN_COLORS.map((name, i) => (
              <button
                key={name}
                type="button"
                className={styles.color}
                style={{ background: wallColor(i) }}
                aria-label={name}
                aria-pressed={farm.color === i}
                onClick={() => world.act(['color', farm.id, i])}
              />
            ))}
          </div>
        </div>
      </div>
      <div className={`${styles.panel} ${styles.stack}`}>
        <div className={styles.head}>
          <div>
            <strong>{farm.name}</strong>
            <span className={styles.note}>Navnet på gården</span>
          </div>
          <Button size="small" aria-label="Endre gårdsnavn" onPress={onRename}>
            Endre
          </Button>
        </div>
        <div className={styles.head}>
          <div>
            <strong>{world.me?.name}</strong>
            <span className={styles.note}>Navnet ditt</span>
          </div>
          <Button
            size="small"
            aria-label="Endre spillernavn"
            onPress={onPlayerName}
          >
            Endre
          </Button>
        </div>
      </div>
    </div>
    <p className={styles.text}>
      {farm.decor.length
        ? `Bonus på ${farm.name}: ${BONUS_IDS.filter((id) =>
            bonusOf(farm.decor, id),
          )
            .map((id) => BONUSES[id](bonusOf(farm.decor, id)).toLowerCase())
            .join(', ')}.`
        : 'Pynten gir bonus til gården den står på.'}
    </p>
    <div className={styles.shop}>
      {WARES.map(({ i, ...item }) => {
        const owned = farm.decor.includes(i);
        const name = item.name.toLowerCase();
        return (
          <div key={item.name} className={`${styles.panel} ${styles.ware}`}>
            <Art kind="decor" id={i} />
            <div className={styles.wareText}>
              <strong>{item.name}</strong>
              <span className={styles.note}>
                {BONUSES[item.bonus](item.amount)}
              </span>
            </div>
            {owned && i < DECOR_SPOTS.length ? (
              <Button
                size="small"
                aria-label={`${placing === i ? 'Avbryt flytting av' : 'Flytt'} ${name}`}
                onPress={() => onMove(placing === i ? null : i)}
              >
                {placing === i ? 'Avbryt' : 'Flytt'}
              </Button>
            ) : (
              <Button
                success
                aria-label={`Kjøp ${name}`}
                disabled={owned || farm.milk < item.cost}
                onPress={() => world.act(['decor', farm.id, i])}
              >
                {owned ? 'Kjøpt' : <Price milk={item.cost} />}
              </Button>
            )}
            {!owned && <Wait farm={farm} cost={item.cost} />}
          </div>
        );
      })}
    </div>
  </section>
);
