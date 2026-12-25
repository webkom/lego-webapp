import { Button } from '@webkom/lego-bricks';
import { Fragment, useId, useState } from 'react';
import { TextInput } from '~/components/Form';
import styles from './Melkekrigen.module.css';
import WonderScene from './WonderScene';
import {
  EMBLEMS,
  EMBLEM_COLORS,
  PATTERNS,
  emblemOf,
  emblemSprite,
  packEmblem,
  unpackEmblem,
} from './emblem';
import { clock, duration, herdText, number, percent } from './format';
import {
  TEAM_CLOSES,
  TEAM_SIZE,
  WONDER_LEVELS,
  WONDER_OPENS,
  defenceOf,
  herdSize,
  income,
  tankRoom,
  wonderBuildMs,
  wonderCost,
} from './rules';
import { urlOf } from './scene';
import { NAME_LENGTH, nextLevelOf, wonderNeeds } from './sim';
import { healthOf, lookOf } from './wonderArt';
import type { Emblem } from './emblem';
import type { Farm } from './rules';
import type { Wonder as WonderState } from './sim';
import type { World } from './world';

type Props = { world: World; farm: Farm };

const Deliver = ({ world, farm, needs }: Props & { needs: number }) => {
  const [wanted, setWanted] = useState(Infinity);
  const max = Math.min(needs, Math.floor(farm.milk));
  const milk = Math.min(wanted, max);
  return (
    <div className={styles.stack}>
      <input
        className={styles.wide}
        type="range"
        aria-label="Melk til Melkeunderverket"
        min={0}
        max={max}
        value={milk}
        disabled={!max}
        onChange={(event) => setWanted(Number(event.target.value))}
      />
      <Button
        success
        disabled={!milk}
        onPress={() => world.act(['give', farm.id, milk])}
      >
        {`Lever ${number(milk)} melk`}
      </Button>
    </div>
  );
};

export const WonderHealth = ({
  world,
  wonder,
}: {
  world: World;
  wonder: WonderState;
}) => {
  const { now } = world;
  const left = healthOf(wonder, now);
  if (!wonder.level) return null;
  return (
    <div>
      <span>Styrke: {percent(Math.max(0.01, left))}</span>
      <div className={`${styles.meter} ${styles.health}`}>
        <span style={{ width: `${left * 100}%` }} />
      </div>
    </div>
  );
};

/** What only the alliance gets to know about the farm with Melkeunderverket */
export const WonderStatus = ({ world }: { world: World }) => {
  const farm = world.wonderFarm;
  const wonder = world.team?.wonder;
  if (!farm || !wonder) return null;
  const tank = tankRoom(farm);
  const host = Number(farm.id.split('-')[0]);
  const helpers = Object.entries(wonder.guests)
    .map(([uid, cows]) => ({ uid: Number(uid), cows }))
    .filter(({ cows }) => herdSize(cows) > 0);
  return (
    <dl className={styles.battleFacts}>
      <dt>Forsvar</dt>
      <dd>{number(Math.ceil(defenceOf(world.defended(farm))))}</dd>
      <dt>Gjerde</dt>
      <dd>Nivå {farm.fence}</dd>
      <dt>Melketank</dt>
      <dd>
        {number(farm.milk)} av {number(tank)}
        <div className={`${styles.meter} ${styles.delivered}`}>
          <span style={{ width: `${Math.min(1, farm.milk / tank) * 100}%` }} />
        </div>
      </dd>
      <dd className={styles.fallen}>
        {farm.milk >= tank
          ? 'Tanken er full'
          : `Full om ${duration(((tank - farm.milk) / income(farm)) * 60_000)}`}
      </dd>
      {[{ uid: host, cows: farm.cows }, ...helpers].map(({ uid, cows }) => (
        <Fragment key={uid}>
          <dt>{world.playerName(uid)}</dt>
          <dd>{herdText(cows)}</dd>
        </Fragment>
      ))}
    </dl>
  );
};

export const NextLevel = ({
  wonder,
  now,
}: {
  wonder?: WonderState | null;
  now: number;
}) => {
  const next = nextLevelOf(wonder);
  const cost = wonderCost(next);
  const needs = wonder ? wonderNeeds(wonder) : cost;
  const left = wonder?.until ? wonder.until - now : 0;
  return (
    <>
      {left > 0 && (
        <div>
          <span>
            Nivå {next - 1} bygges nå, ferdig om{' '}
            <strong className={styles.time}>{duration(left)}</strong>
          </span>
          <div className={`${styles.meter} ${styles.construction}`}>
            <span
              style={{
                width: `${Math.max(0, 1 - left / wonderBuildMs(next - 1)) * 100}%`,
              }}
            />
          </div>
        </div>
      )}
      {next <= WONDER_LEVELS &&
        (needs > 0 ? (
          <div>
            <span>
              Melk til nivå {next}: {number(cost - needs)} av {number(cost)}
            </span>
            <div className={`${styles.meter} ${styles.delivered}`}>
              <span style={{ width: `${(1 - needs / cost) * 100}%` }} />
            </div>
          </div>
        ) : (
          <p className={styles.text}>
            Nivå {next} er ferdig betalt og bygges etterpå.
            {next < WONDER_LEVELS &&
              ` Melk til nivå ${next + 1} kan leveres når nivå ${next - 1} er ferdig.`}
          </p>
        ))}
    </>
  );
};

const Building = ({
  world,
  farm,
  onShow,
}: Props & { onShow: (id: string) => void }) => {
  const { now, team } = world;
  const wonder = team?.wonder;
  const guests = wonder?.guests[world.uid];
  const needs = wonder ? wonderNeeds(wonder) : wonderCost(1);
  const next = nextLevelOf(wonder);
  const here = wonder?.farm === farm.id;
  return (
    <section className={`${styles.panel} ${styles.stack}`}>
      <WonderScene {...lookOf(wonder, now)} />
      <div className={styles.stack}>
        <div>
          <strong className={styles.name}>Melkeunderverket</strong>
          <span className={styles.level}>
            nivå {wonder?.level ?? 0} av {WONDER_LEVELS}
          </span>
          <span className={styles.note}>
            {wonder
              ? `Står på ${world.placeName(wonder.farm)}`
              : 'Først til nivå 15 vinner'}
          </span>
        </div>
        {wonder && <WonderHealth world={world} wonder={wonder} />}
        {now >= WONDER_OPENS && <NextLevel wonder={wonder} now={now} />}
        {now < WONDER_OPENS ? (
          <p className={styles.text}>
            Du kan begynne å bygge 25. desember kl. {clock(WONDER_OPENS)}, om{' '}
            {duration(WONDER_OPENS - now)}.
          </p>
        ) : (
          <>
            {!wonder && (
              <p className={styles.text}>
                Det bygges på {farm.name} og kan ikke flyttes.
              </p>
            )}
            {(!wonder || here) && next <= WONDER_LEVELS && (
              <Deliver world={world} farm={farm} needs={needs} />
            )}
            {wonder && !here && (
              <div>
                {needs > 0 && (
                  <p className={styles.text}>
                    Send melk til {world.placeName(wonder.farm)} med trillebår
                    eller kuer
                    {wonder.farm.startsWith(`${world.uid}-`)
                      ? ', og lever den derfra.'
                      : '. Den går rett til underverket.'}
                  </p>
                )}
                <Button onPress={() => onShow(wonder.farm)}>
                  Send melk eller kuer
                </Button>
              </div>
            )}
          </>
        )}
        <WonderStatus world={world} />
        {guests && herdSize(guests) > 0 && (
          <div>
            <span>Dine kuer der: {herdText(guests)}</span>
            <Button
              size="small"
              disabled={!world.room(farm)}
              onPress={() => world.act(['recall', farm.id])}
            >
              {world.room(farm)
                ? `Hent dem til ${farm.name}`
                : 'Ikke plass i stallen'}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

const NameField = ({
  label,
  button,
  problem,
  suggestions = [],
  onSave,
}: {
  label: string;
  button: string;
  suggestions?: string[];
  problem: (text: string) => string | null;
  onSave: (text: string) => void;
}) => {
  const [text, setText] = useState('');
  const listId = useId();
  const typing = suggestions.some((name) =>
    name.toLowerCase().includes(text.trim().toLowerCase()),
  );
  const wrong = text.trim() ? problem(text) : null;
  return (
    <form
      className={styles.stack}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text);
        setText('');
      }}
    >
      <div className={styles.inline}>
        <TextInput
          aria-label={label}
          placeholder={label}
          value={text}
          maxLength={NAME_LENGTH}
          list={listId}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
        <datalist id={listId}>
          {suggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <Button dark submit disabled={!text.trim() || Boolean(wrong)}>
          {button}
        </Button>
      </div>
      {wrong && !typing && <span className={styles.note}>{wrong}</span>}
    </form>
  );
};

const EMBLEM_PARTS: [keyof Emblem, string, string[]][] = [
  ['sign', 'Symbol', EMBLEMS.map(([name]) => name)],
  ['color', 'Farge', EMBLEM_COLORS.map(([name]) => name)],
  ['pattern', 'Mønster', PATTERNS.map(([name]) => name)],
];

const EmblemPicker = ({
  code,
  onSave,
}: {
  code: number;
  onSave: (code: number) => void;
}) => {
  const [emblem, setEmblem] = useState(unpackEmblem(code));
  return (
    <div className={styles.stack}>
      {EMBLEM_PARTS.map(([part, title, options]) => (
        <div key={part} role="group" aria-label={title}>
          <span className={styles.note}>{title}</span>
          <div className={styles.emblems}>
            {options.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={emblem[part] === i}
                onClick={() => setEmblem({ ...emblem, [part]: i })}
              >
                <img
                  src={urlOf(
                    emblemSprite(packEmblem({ ...emblem, [part]: i })),
                  )}
                  alt=""
                />
              </button>
            ))}
          </div>
        </div>
      ))}
      <div>
        <Button success onPress={() => onSave(packEmblem(emblem))}>
          Lagre merket
        </Button>
      </div>
    </div>
  );
};

const Alliance = ({ world, farm }: Props) => {
  const { team, invites, uid } = world;
  const [leaving, setLeaving] = useState(false);
  const [styling, setStyling] = useState(false);
  const locked = Boolean(team && world.isLocked(team));
  if (locked && !team?.name) return null;
  if (!team?.name) {
    return (
      <section className={`${styles.panel} ${styles.stack}`}>
        <h3 className={styles.heading}>Allianse</h3>
        {invites.length > 0 && (
          <ul className={styles.list}>
            {invites.map((t) => (
              <li key={t.id}>
                <span>
                  <strong>{t.name}</strong> har invitert deg
                  <span className={styles.note}>
                    {t.members.map((id) => world.playerName(id)).join(', ')}
                  </span>
                </span>
                <Button
                  size="small"
                  onPress={() => {
                    if (team) world.act(['leave', farm.id, uid]);
                    world.act(['accept', farm.id, t.id]);
                  }}
                >
                  Bli med
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.text}>
          Bygg sammen med opptil {TEAM_SIZE - 1} andre, eller alene. De i samme
          allianse kan ikke angripe hverandre.
          {team &&
            ' Blir du med i en annen allianse, forsvinner det du har bygget.'}
        </p>
        <NameField
          label="Navn på alliansen"
          button="Lag allianse"
          problem={(text) =>
            world.teams.some(
              (t) => t.name.toLowerCase() === text.trim().toLowerCase(),
            )
              ? 'Navnet er opptatt.'
              : null
          }
          onSave={(text) => world.act(['ally', farm.id, text])}
        />
      </section>
    );
  }
  const leader = team.members[0] === uid;
  const wonderHost = team.wonder?.farm.split('-')[0];
  const host = wonderHost === String(uid);
  return (
    <section className={`${styles.panel} ${styles.stack}`}>
      <div className={styles.head}>
        <img
          className={styles.bigEmblem}
          src={urlOf(emblemSprite(emblemOf(team)))}
          alt=""
        />
        <strong className={styles.name}>{team.name}</strong>
        {leader && !styling && (
          <Button size="small" onPress={() => setStyling(true)}>
            Endre merke
          </Button>
        )}
      </div>
      {styling && (
        <EmblemPicker
          code={emblemOf(team)}
          onSave={(code) => {
            world.act(['emblem', farm.id, code]);
            setStyling(false);
          }}
        />
      )}
      <ul className={styles.list}>
        {team.members.map((id) => (
          <li key={id} className={id === uid ? styles.self : undefined}>
            <span>{world.playerName(id)}</span>
            {!locked &&
              (id === uid || (leader && wonderHost !== String(id))) && (
                <Button
                  size="small"
                  aria-label={
                    id === uid ? undefined : `Fjern ${world.playerName(id)}`
                  }
                  onPress={() =>
                    id === uid && !leaving
                      ? setLeaving(true)
                      : world.act(['leave', farm.id, id])
                  }
                >
                  {id !== uid ? 'Fjern' : leaving ? 'Ja, gå ut' : 'Gå ut'}
                </Button>
              )}
          </li>
        ))}
        {team.invited.map((id) => (
          <li key={id}>
            <span className={styles.note}>
              {world.playerName(id)}: invitert
            </span>
          </li>
        ))}
      </ul>
      {leaving && !locked && (
        <p className={styles.text}>
          {host
            ? 'Underverket står på gården din, så det forsvinner for hele alliansen.'
            : 'Kuene dine på underverket går hjem.'}{' '}
          <Button size="small" onPress={() => setLeaving(false)}>
            Bli i alliansen
          </Button>
        </p>
      )}
      {(locked || (!world.isOpen(team) && team.members.length < TEAM_SIZE)) && (
        <p className={styles.note}>
          {locked
            ? 'Underverket er ferdig, så ingen kan bli med eller gå ut.'
            : `Ingen nye kan bli med når underverket er på nivå ${TEAM_CLOSES} eller høyere.`}
        </p>
      )}
      {world.isOpen(team) && (
        <NameField
          label="Navn på spilleren"
          button="Inviter"
          suggestions={world.invitable}
          problem={(text) => {
            const player = world.findPlayer(text);
            if (!player) return 'Fant ingen spiller med det navnet.';
            return team.members.includes(player.uid)
              ? 'Er allerede med i alliansen.'
              : null;
          }}
          onSave={(text) => {
            const player = world.findPlayer(text);
            if (player) world.act(['invite', farm.id, player.uid]);
          }}
        />
      )}
    </section>
  );
};

const Wonder = (props: Props & { onShow: (id: string) => void }) => (
  <div className={styles.columns}>
    <Building key={props.farm.id} {...props} />
    <Alliance key={props.world.team?.id ?? 0} {...props} />
  </div>
);

export default Wonder;
