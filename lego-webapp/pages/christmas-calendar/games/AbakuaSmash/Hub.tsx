import {
  Button,
  Card,
  Flex,
  LoadingIndicator,
  Modal,
} from '@webkom/lego-bricks';
import { memo, useEffect, useRef, useState } from 'react';
import styles from './AbakuaSmash.module.css';
import { FIGHTERS, FIGHTER_LIST } from './fighters';
import {
  MAX_LOBBY_PLAYERS,
  MIN_LOBBY_PLAYERS,
  getMapLabel,
} from './multiplayer';
import { START_RATING, sortRatings } from './rating';
import { renderSplashBanner, renderStagePreview } from './render';
import { FighterPortrait, MovesModal } from './shared';
import { STAGE_LIST } from './stage';
import type { LobbySession } from './multiplayer';
import type { MapId } from './stage';
import type { Difficulty, FighterId } from './types';
import type { CSSProperties, ReactNode } from 'react';

export type BotSetup = {
  opponent: FighterId | 'random';
  difficulty: Difficulty;
  stocks: number;
  mapId: MapId;
  orbs: boolean;
};

type Props = {
  session: LobbySession | null;
  canPlayOnline: boolean;
  completed: boolean;
  fighter: FighterId;
  onFighterChange: (id: FighterId) => void;
  botSetup: BotSetup;
  onBotSetupChange: (setup: BotSetup) => void;
  onStartBot: () => void;
};

const LEADERBOARD_SIZE = 10;

const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Lett' },
  { value: 'medium', label: 'Middels' },
  { value: 'hard', label: 'Vanskelig' },
];

const ORBS = [
  { value: 1, label: 'På' },
  { value: 0, label: 'Av' },
];

const STOCKS = [1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }));

const CONTROLS: { keys: string[]; text: string }[] = [
  { keys: ['WASD', 'Piler'], text: 'Gå, hopp, dukk og fall raskere' },
  { keys: ['Space'], text: 'Hopp, og hopp igjen i lufta' },
  { keys: ['J', 'Z'], text: 'Slag. Hold inne med en retning for kraftslag' },
  { keys: ['K', 'X'], text: 'Spesial. Opp + Spesial redder deg tilbake' },
  { keys: ['H', 'Q'], text: 'Kraftslag. Hold inne for å lade' },
  { keys: ['L', 'Shift'], text: 'Blokk. Med retning ruller du unna' },
  { keys: ['U', 'E'], text: 'Grep. Trykk en retning for å kaste' },
  {
    keys: ['F'],
    text: 'Hold inne og trykk en retning for å slå dit uten å hoppe, gå eller lade',
  },
];

export const ControlsList = memo(function ControlsList() {
  return (
    <ul className={styles.controls}>
      {CONTROLS.map(({ keys, text }) => (
        <li key={text}>
          <span className={styles.keys}>
            {keys.map((k) => (
              <kbd key={k} className={styles.kbd}>
                {k}
              </kbd>
            ))}
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
});

const SplashBanner = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      renderSplashBanner(ctx, canvas.width, canvas.height, 24);
      return;
    }
    let frame = 0;
    let rafId = requestAnimationFrame(function draw() {
      renderSplashBanner(ctx, canvas.width, canvas.height, frame++);
      rafId = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={ref}
      width={880}
      height={220}
      className={styles.splash}
      data-testid="splash-banner-canvas"
      aria-label="Abakuaer i slåsskamp"
    />
  );
};

const StageThumb = ({ mapId }: { mapId: MapId }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) renderStagePreview(ctx, mapId);
  }, [mapId]);
  return (
    <canvas
      ref={ref}
      width={1280}
      height={720}
      className={styles.stageThumb}
      aria-hidden
    />
  );
};

const Choice = <T extends string | number>({
  label,
  options,
  value,
  testId,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; disabled?: boolean }[];
  value: T;
  testId: string;
  onChange: (value: T) => void;
}) => (
  <div className={styles.setting}>
    <span className={styles.settingLabel}>{label}</span>
    <div className={styles.segments} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          disabled={o.disabled}
          data-testid={`${testId}-${o.value}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

const StageChoice = ({
  value,
  testId,
  onChange,
}: {
  value: MapId;
  testId: string;
  onChange: (id: MapId) => void;
}) => (
  <div className={styles.stageGrid} role="group" aria-label="Bane">
    {STAGE_LIST.map((st) => (
      <button
        key={st.id}
        type="button"
        className={styles.stageTile}
        aria-pressed={st.id === value}
        data-testid={`${testId}-${st.id}`}
        onClick={() => onChange(st.id)}
      >
        <StageThumb mapId={st.id} />
        {st.name}
      </button>
    ))}
  </div>
);

const CardHeader = ({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) => (
  <div className={styles.cardHeader}>
    <h3 className={styles.heading}>{title}</h3>
    {children}
  </div>
);

const FighterCard = ({
  fighter,
  onChange,
}: {
  fighter: FighterId;
  onChange: (id: FighterId) => void;
}) => {
  const [showMoves, setShowMoves] = useState(false);
  const f = FIGHTERS[fighter];
  const stats: [string, number][] = [
    ['Fart', f.ratings.speed],
    ['Kraft', f.ratings.power],
    ['Vekt', f.ratings.weight],
    ['Redning', f.ratings.recovery],
  ];

  return (
    <Card className={styles.card}>
      <CardHeader title="Velg kjemper">
        <Button size="small" secondary onPress={() => setShowMoves(true)}>
          Se angrep
        </Button>
      </CardHeader>
      <div className={styles.roster} data-testid="roster-picker">
        {FIGHTER_LIST.map((o) => (
          <button
            key={o.id}
            type="button"
            className={styles.rosterTile}
            aria-pressed={o.id === fighter}
            aria-label={o.name}
            title={o.name}
            data-testid={`roster-tile-${o.id}`}
            onClick={() => onChange(o.id)}
          >
            <FighterPortrait org={o.id} px={3} size={56} />
          </button>
        ))}
      </div>
      <div
        className={styles.fighterInfo}
        style={{ '--fighter-color': f.color } as CSSProperties}
      >
        <div>
          <strong className={styles.fighterName}>{f.name}</strong>
          <span className={styles.meta}>{f.archetype}</span>
          <p className={styles.tagline}>{f.tagline}</p>
        </div>
        <div className={styles.stats}>
          {stats.map(([label, val]) => (
            <div key={label} className={styles.stat}>
              <span>{label}</span>
              <div className={styles.statTrack}>
                <div
                  className={styles.statFill}
                  style={{ width: `${val * 10}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <MovesModal
        start={fighter}
        isOpen={showMoves}
        onOpenChange={setShowMoves}
      />
    </Card>
  );
};

const Loading = ({ children }: { children: ReactNode }) => (
  <Flex alignItems="center" gap="var(--spacing-sm)">
    <LoadingIndicator small loading />
    <span className={styles.meta}>{children}</span>
  </Flex>
);

const OnlineCard = ({
  session,
  canPlayOnline,
  fighter,
}: Pick<Props, 'session' | 'canPlayOnline' | 'fighter'>) => {
  const lobbies = session?.openLobbies ?? [];
  return (
    <Card className={styles.card} data-testid="mode-card-online">
      <CardHeader title="Spill mot andre">
        <Button
          dark={lobbies.length === 0}
          secondary={lobbies.length > 0}
          size="small"
          disabled={!session?.connected}
          data-testid="create-lobby-btn"
          onPress={() => session?.create(fighter)}
        >
          Lag lobby
        </Button>
      </CardHeader>
      {session?.notice && (
        <p className={styles.tagline} role="status">
          {session.notice}
        </p>
      )}
      {!canPlayOnline || !session ? (
        <p className={styles.tagline}>Logg inn for å spille mot andre.</p>
      ) : !session.lobbiesReady ? (
        <div data-testid="lobbies-loading">
          <Loading>
            {session.connected
              ? 'Leter etter åpne lobbyer...'
              : 'Kobler til spillserveren...'}
          </Loading>
        </div>
      ) : lobbies.length === 0 ? (
        <p className={styles.tagline} data-testid="lobbies-empty">
          Ingen åpne lobbyer akkurat nå. Lag en, så dukker den opp hos alle
          andre.
        </p>
      ) : (
        <>
          <span className={styles.meta}>
            {lobbies.length === 1
              ? '1 åpen lobby'
              : `${lobbies.length} åpne lobbyer`}
          </span>
          <ul className={styles.lobbies} data-testid="lobbies-list">
            {lobbies.map((lobby) => (
              <li key={lobby.room} className={styles.lobby}>
                <div className={styles.lobbyStage}>
                  <StageThumb mapId={lobby.mapId} />
                </div>
                <div className={styles.grow}>
                  <strong>Lobbyen til {lobby.hostName}</strong>
                  <div className={styles.meta}>
                    {Math.trunc(session.ratingOf(lobby.host).rating)} i rating
                  </div>
                  <div className={styles.meta}>
                    {getMapLabel(lobby.mapId)}, {lobby.stocks} liv
                  </div>
                </div>
                <div className={styles.lobbyJoin}>
                  <span className={styles.meta}>
                    {lobby.players} av {lobby.maxPlayers} spillere
                  </span>
                  <Button
                    dark
                    size="small"
                    disabled={lobby.players >= lobby.maxPlayers}
                    data-testid={`join-lobby-${lobby.room}`}
                    onPress={() => session.join(lobby, fighter)}
                  >
                    {lobby.players >= lobby.maxPlayers ? 'Full' : 'Bli med'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
};

const BotCard = ({
  setup,
  onChange,
  onStart,
}: {
  setup: BotSetup;
  onChange: (setup: BotSetup) => void;
  onStart: () => void;
}) => (
  <Card className={styles.card} data-testid="mode-card-bot">
    <CardHeader title="Spill mot bot">
      <Button dark size="small" data-testid="smash-start-btn" onPress={onStart}>
        Start kamp
      </Button>
    </CardHeader>
    <div className={styles.setting}>
      <span className={styles.settingLabel}>Motstander</span>
      <select
        className={styles.select}
        aria-label="Motstander"
        value={setup.opponent}
        onChange={(e) =>
          onChange({
            ...setup,
            opponent: e.target.value as BotSetup['opponent'],
          })
        }
      >
        <option value="random">Tilfeldig</option>
        {FIGHTER_LIST.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
    </div>
    <Choice
      label="Nivå"
      testId="bot-level"
      options={DIFFICULTIES}
      value={setup.difficulty}
      onChange={(difficulty) => onChange({ ...setup, difficulty })}
    />
    <Choice
      label="Liv"
      testId="bot-stocks"
      options={STOCKS}
      value={setup.stocks}
      onChange={(stocks) => onChange({ ...setup, stocks })}
    />
    <Choice
      label="Superkule"
      testId="bot-orbs"
      options={ORBS}
      value={Number(setup.orbs)}
      onChange={(orbs) => onChange({ ...setup, orbs: Boolean(orbs) })}
    />
    <StageChoice
      testId="bot-map"
      value={setup.mapId}
      onChange={(mapId) => onChange({ ...setup, mapId })}
    />
  </Card>
);

const LobbyCard = ({ session }: { session: LobbySession }) => {
  const { settings, members, isHost } = session;
  const humans = members.filter((m) => !m.isCpu).length;
  return (
    <Card className={styles.card} data-testid="abakua-smash-lobby-room">
      <CardHeader title={`Lobbyen til ${session.hostName}`}>
        <Flex gap="var(--spacing-sm)">
          <Button size="small" secondary onPress={() => session.leave()}>
            Forlat
          </Button>
          {isHost && (
            <Button
              dark
              size="small"
              disabled={members.length < MIN_LOBBY_PLAYERS}
              data-testid="lobby-start-btn"
              onPress={() => session.startMatch()}
            >
              Start kamp
            </Button>
          )}
        </Flex>
      </CardHeader>

      {members.length === 0 ? (
        <Loading>Kobler til lobbyen...</Loading>
      ) : (
        <ul className={styles.members}>
          {members.map((m) => (
            <li key={m.id} className={styles.listRow}>
              <FighterPortrait org={m.fighterId} px={2} size={44} />
              <div className={styles.grow}>
                <strong>{m.name}</strong>
                {m.id === session.hostId && (
                  <span className={styles.meta}> vert</span>
                )}
                <div className={styles.meta}>{FIGHTERS[m.fighterId].name}</div>
              </div>
              {!m.isCpu ? (
                <strong data-testid={`lobby-rating-${m.id}`}>
                  {Math.trunc(session.ratingOf(m.id).rating)}{' '}
                  <span className={styles.meta}>rating</span>
                </strong>
              ) : (
                isHost && (
                  <Button
                    size="small"
                    flat
                    onPress={() => session.removeBot(m.id)}
                  >
                    Fjern
                  </Button>
                )
              )}
            </li>
          ))}
        </ul>
      )}

      <Flex
        alignItems="center"
        justifyContent="space-between"
        gap="var(--spacing-md)"
      >
        <span className={styles.meta}>
          {!isHost
            ? 'Venter på at verten starter.'
            : humans < MIN_LOBBY_PLAYERS
              ? 'Venter på flere spillere. Bare boter gir ikke rating.'
              : 'Kampen teller på ratingen til alle spillerne.'}
        </span>
        {isHost && members.length < settings.maxPlayers && (
          <Button
            size="small"
            secondary
            data-testid="lobby-add-bot-btn"
            onPress={() => session.addBot()}
          >
            Legg til bot
          </Button>
        )}
      </Flex>

      {isHost ? (
        <>
          <Choice
            label="Plasser"
            testId="lobby-max"
            options={Array.from(
              { length: MAX_LOBBY_PLAYERS - MIN_LOBBY_PLAYERS + 1 },
              (_, i) => {
                const n = MIN_LOBBY_PLAYERS + i;
                return {
                  value: n,
                  label: String(n),
                  disabled: n < members.length,
                };
              },
            )}
            value={settings.maxPlayers}
            onChange={(maxPlayers) => session.updateSettings({ maxPlayers })}
          />
          <Choice
            label="Liv"
            testId="lobby-stocks"
            options={STOCKS}
            value={settings.stocks}
            onChange={(stocks) => session.updateSettings({ stocks })}
          />
          <Choice
            label="Superkule"
            testId="lobby-orbs"
            options={ORBS}
            value={Number(settings.orbs)}
            onChange={(orbs) => session.updateSettings({ orbs: Boolean(orbs) })}
          />
          <StageChoice
            testId="lobby-map"
            value={settings.mapId}
            onChange={(mapId) => session.updateSettings({ mapId })}
          />
        </>
      ) : (
        <p className={styles.tagline}>
          {getMapLabel(settings.mapId)}, {settings.stocks} liv, {members.length}
          /{settings.maxPlayers} spillere
        </p>
      )}
    </Card>
  );
};

const Leaderboard = ({ session }: { session: LobbySession | null }) => {
  const all = session ? sortRatings(session.ratings) : [];
  const mine = all.findIndex((p) => p.uid === session?.uid);
  const rows = all
    .map((p, i) => ({ ...p, place: i + 1 }))
    .filter((_, i) => i < LEADERBOARD_SIZE || i === mine);

  return (
    <Card
      className={`${styles.card} ${styles.leaderboard}`}
      data-testid="leaderboard"
    >
      <CardHeader title="Toppliste">
        {session?.ratingsReady && (
          <span className={styles.meta}>
            Din rating{' '}
            <strong>{Math.trunc(session.ratingOf(session.uid).rating)}</strong>
          </span>
        )}
      </CardHeader>
      {!session ? (
        <p className={styles.tagline}>Logg inn for å se topplisten.</p>
      ) : !session.ratingsReady ? (
        <Loading>Henter topplisten...</Loading>
      ) : rows.length === 0 ? (
        <p className={styles.tagline}>
          Ingen har spilt ennå. Alle starter med {START_RATING} i rating.
        </p>
      ) : (
        <ol className={styles.list}>
          {rows.map((p) => (
            <li
              key={p.uid}
              className={styles.rankRow}
              data-me={p.uid === session.uid}
            >
              <span className={styles.meta}>{p.place}</span>
              <span className={styles.rankName}>{p.name}</span>
              <span className={styles.meta}>
                {p.wins} av {p.games} vunnet
              </span>
              <strong>
                {Math.trunc(p.rating)}{' '}
                <span className={styles.meta}>rating</span>
              </strong>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};

const Hub = ({
  session,
  canPlayOnline,
  completed,
  fighter,
  onFighterChange,
  botSetup,
  onBotSetupChange,
  onStartBot,
}: Props) => {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className={styles.wrapper} data-testid="abakua-smash-mode-select">
      <div className={styles.cardHeader}>
        <h2 className={styles.title}>Bodega-bråk</h2>
        <Button
          size="small"
          secondary
          data-testid="help-btn"
          onPress={() => setShowHelp(true)}
        >
          Hjelp
        </Button>
      </div>

      {!completed && (
        <p className={styles.goal} data-testid="unlock-rule-banner">
          Vinn én kamp mot en annen spiller eller mot bot for å fullføre luken.
        </p>
      )}

      <SplashBanner />

      <div className={styles.hub}>
        <div className={styles.column}>
          <FighterCard fighter={fighter} onChange={onFighterChange} />
          <Leaderboard session={session} />
        </div>
        <div className={styles.column}>
          {session?.room ? (
            <LobbyCard session={session} />
          ) : (
            <>
              <OnlineCard
                session={session}
                canPlayOnline={canPlayOnline}
                fighter={fighter}
              />
              <BotCard
                setup={botSetup}
                onChange={onBotSetupChange}
                onStart={onStartBot}
              />
            </>
          )}
        </div>
      </div>

      <Modal
        isOpen={showHelp}
        onOpenChange={setShowHelp}
        title="Slik spiller du"
        contentClassName={styles.helpModal}
      >
        <div className={styles.column} data-testid="help-modal-content">
          <p className={styles.tagline}>
            Slå motstanderne ut av banen. Jo høyere prosent en spiller har, jo
            lenger flyr de. Sist igjen med liv vinner.
          </p>
          <ControlsList />
          <p className={styles.tagline}>
            Blokker du akkurat idet slaget treffer, blir motstanderen lammet et
            øyeblikk. På mobil styrer du med spaken til venstre, og drar i den
            gule spaken for kraftslag.
          </p>
          <h4 className={styles.heading}>Superkule</h4>
          <p className={styles.tagline}>
            Av og til svever det en gullkule over banen. Den tåler flere slag,
            og den som gir det siste, får superkraft og lyser gull. Trykk
            Spesial for å bruke superangrepet. Holder du opp samtidig, får du
            det vanlige hoppet i stedet. Du mister superkraften hvis du ryker
            ut. Kula kan slås av før kampen.
          </p>
          <h4 className={styles.heading}>Baner med farer</h4>
          <p className={styles.tagline}>
            På Juleekspressen spretter du opp fra skinnene og tar mer skade for
            hver gang. På Sjørøverskuta kan du svømme, men du drukner etter fem
            sekunder, og baugen kjører deg over. Pass på storm og kanonkuler. På
            Juvbrua ryker brua når den har fått nok juling.
          </p>
          <h4 className={styles.heading}>Rating</h4>
          <p className={styles.tagline}>
            Alle starter med {START_RATING} i rating. Det du vinner, tas fra dem
            du slår. Alle kamper mot andre spillere teller, og du får mer for å
            slå noen som er rangert over deg. Ratingen svinger mest de første
            kampene, og mange omkamper mot samme spiller gir stadig mindre.
            Forlater du en kamp, taper du den. Boter teller ikke.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default Hub;
