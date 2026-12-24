import { Button } from '@webkom/lego-bricks';
import styles from './Melkekrigen.module.css';
import { herdText, number, percent } from './format';
import { Wait } from './parts';
import { RING } from './render';
import { defenceOf } from './rules';
import { LEGEND, fertility, landAt } from './terrain';
import type { Farm } from './rules';
import type { World } from './world';
import type { Vec } from '../engine/math';

type Props = {
  world: World;
  farm: Farm;
  spot: Vec | null;
  selected: string | null;
  onDone: () => void;
};

/** What the colours mean, and what is on the spot that was tapped */
const MapInfo = ({ world, farm, spot, selected, onDone }: Props) => {
  const land = spot && landAt(spot);
  const newFarmCost = world.nextFarmCost;
  return (
    <>
      <ul className={styles.legend}>
        <li>
          <span className={styles.ring} style={{ borderColor: RING.me }} />
          Dine gårder
        </li>
        <li>
          <span className={styles.ring} style={{ borderColor: RING.player }} />
          Andre spillere
        </li>
        {world.team?.name && (
          <li>
            <span className={styles.ring} style={{ borderColor: RING.mate }} />
            Alliansen din
          </li>
        )}
        <li>
          <span className={styles.ring} style={{ background: '#ffcd28' }} />
          Gullspannet
        </li>
        <li>
          <span className={styles.ring} style={{ borderColor: RING.wonder }} />
          Melkeunderverket
        </li>
        {LEGEND.map(([color, name]) => (
          <li key={name}>
            <span style={{ background: color }} />
            {name}
          </li>
        ))}
      </ul>
      {spot && (
        <div className={styles.panel}>
          <strong>
            {land?.ground === 'water'
              ? 'Vann'
              : land?.ground === 'mountain'
                ? 'Fjell'
                : `Fruktbarhet: ${percent(fertility(spot))}`}
          </strong>
          <p className={styles.text}>
            {!land?.soil
              ? land?.ground === 'water'
                ? 'Her kan du ikke bygge, men jorda rundt vannet er god.'
                : 'Her kan du ikke bygge, og jorda rundt fjellene er dårlig.'
              : !world.canSettle(spot)
                ? 'Her kan du ikke bygge. Det er for nær en annen gård eller kanten av kartet.'
                : newFarmCost
                  ? 'Her er det ledig.'
                  : 'Du har så mange gårder som du kan ha.'}
          </p>
          {newFarmCost && world.canSettle(spot) && (
            <>
              <Wait farm={farm} cost={newFarmCost} />
              <Button
                dark
                disabled={farm.milk < newFarmCost}
                onPress={() => {
                  world.act(['settle', farm.id, spot.x, spot.y]);
                  onDone();
                }}
              >
                {`Bygg gård her: ${number(newFarmCost)}`}
              </Button>
            </>
          )}
        </div>
      )}
      {!spot && selected === farm.id && (
        <div className={styles.panel}>
          <strong>{farm.name}</strong>
          <p className={styles.note}>Fruktbarhet: {percent(fertility(farm))}</p>
          <p className={styles.text}>
            {number(farm.milk)} melk, {herdText(farm.cows)}. Forsvar:{' '}
            {Math.ceil(defenceOf(world.defended(farm)))}.
          </p>
        </div>
      )}
      {!spot && !selected && (
        <p className={styles.text}>
          Trykk på en gård for å speide eller angripe. Trykk på et tomt sted for
          å se fruktbarheten eller bygge en ny gård.
        </p>
      )}
    </>
  );
};

export default MapInfo;
