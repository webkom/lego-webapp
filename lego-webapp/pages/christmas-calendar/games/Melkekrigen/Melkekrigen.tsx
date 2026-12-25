import { Button, Modal } from '@webkom/lego-bricks';
import { useEffect, useReducer, useRef, useState } from 'react';
import { TextInput } from '~/components/Form';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import BattleScene from './BattleScene';
import Chat from './Chat';
import FarmScene from './FarmScene';
import { BuildingSection, CowSection, DecorSection } from './FarmSections';
import Guide from './Guide';
import { Movements, Ranking, Reports, reportTitle } from './Lists';
import MapInfo from './MapInfo';
import MapView from './MapView';
import styles from './Melkekrigen.module.css';
import Splash from './Splash';
import StatsView from './Stats';
import TargetPanel from './TargetPanel';
import Wonder from './Wonder';
import { duration, number, percent } from './format';
import { PixelIcon } from './icons';
import { WONDER_OPENS, income, renameCost, tankRoom } from './rules';
import { NAME_LENGTH, cleanName } from './sim';
import { isMuted, play, setMuted } from './sound';
import { fertility } from './terrain';
import { useSounds } from './useSounds';
import { World } from './world';
import type { Vec } from '../engine/math';

type Props = {
  onComplete: () => void;
};

type Section = 'buildings' | 'cows' | 'decor' | 'wonder';

const TABS: [Section | 'map', string][] = [
  ['buildings', 'Bygninger'],
  ['cows', 'Kuer'],
  ['decor', 'Pynt'],
  ['wonder', 'Underverk'],
  ['map', 'Kart'],
];

const readSeen = (key: string) => {
  try {
    return Number(window.localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};

const saveSeen = (key: string, value: number) => {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    return;
  }
};

const Melkekrigen = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = currentUser ? Number(currentUser.id) : 0;
  const name = currentUser?.username ?? 'Deg';
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [world, setWorld] = useState<World | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [farmId, setFarmId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'farm' | 'map'>('farm');
  const [section, setSection] = useState<Section>('buildings');
  const [started, setStarted] = useState(false);
  const [spot, setSpot] = useState<Vec | null>(null);
  const [focus, setFocus] = useState<Vec | null>(null);
  const [newName, setNewName] = useState('');
  const [seen, setSeen] = useState(0);
  const [placing, setPlacing] = useState<number | null>(null);
  const [closedBattle, setClosedBattle] = useState(0);
  const [modal, setModal] = useState<
    'reports' | 'ranking' | 'help' | 'name' | 'player' | 'stats' | null
  >(null);
  const [visiting, setVisiting] = useState<string | null>(null);
  const [intro, setIntro] = useState(false);
  const [newHelp, setNewHelp] = useState(false);
  const [seenEnd, setSeenEnd] = useState(false);
  const [silent, setSilent] = useState(isMuted);
  useSounds(world, started);
  const seenKey = `melkekrigen-sett-${uid}`;
  const helpKey = `melkekrigen-hjelp-${uid}`;
  const endKey = `melkekrigen-slutt-${uid}`;

  useEffect(() => {
    const next = new World(uid, name, token || null, () =>
      onCompleteRef.current(),
    );
    next.onChange = redraw;
    next.tick();
    setWorld(next);
    setSeen(readSeen(`melkekrigen-sett-${uid}`));
    setNewHelp(!readSeen(`melkekrigen-hjelp-${uid}`));
    setSeenEnd(Boolean(readSeen(`melkekrigen-slutt-${uid}`)));
    const timer = window.setInterval(() => {
      next.tick();
      redraw();
    }, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') next.fetch();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      next.close();
    };
  }, [uid, name, token]);

  const announce =
    started &&
    newHelp &&
    modal === null &&
    Boolean(world?.online && world.me) &&
    (world?.now ?? 0) >= WONDER_OPENS;
  useEffect(() => {
    if (announce) setModal('help');
  }, [announce]);

  const showEnd =
    started &&
    !seenEnd &&
    !announce &&
    modal === null &&
    Boolean(world?.me && world.ended && !world.battle);
  useEffect(() => {
    if (!showEnd) return;
    setModal('stats');
    setSeenEnd(true);
    saveSeen(endKey, 1);
  }, [showEnd, endKey]);

  const farms = world?.me?.farms;
  const farm = farms?.find((f) => f.id === farmId) ?? farms?.[0];
  const homeX = farm?.x;
  const homeY = farm?.y;
  useEffect(() => {
    if (homeX !== undefined && homeY !== undefined) {
      setFocus((old) => old ?? { x: homeX, y: homeY });
    }
  }, [homeX, homeY]);

  if (!world) return null;

  const banners = (
    <>
      {world.outdated && (
        <div className={`${styles.goal} ${styles.update}`}>
          <span>Det er kommet en ny versjon av spillet.</span>
          <Button size="small" onPress={() => window.location.reload()}>
            Last inn på nytt
          </Button>
        </div>
      )}
      {world.winner && (
        <p className={styles.goal}>
          {world.winner} vant og bygde Melkeunderverket først.
        </p>
      )}
      {world.synced && !world.me?.attacked && (
        <p className={styles.goal}>
          Angrip en annen spiller for å fullføre luken.
        </p>
      )}
    </>
  );

  if (!started || !world.me || !farm || !farms) {
    return (
      <div className={styles.page}>
        {banners}
        <Splash
          ready={world.synced}
          playing={Boolean(world.me)}
          online={world.online}
          news={(world.me?.reports ?? [])
            .filter((r) => r.at > seen)
            .slice(0, 3)
            .map((r) => reportTitle(world, r))}
          onStart={() => {
            setStarted(true);
            if (world.me) return;
            world.act(['join']);
            setIntro(true);
            setModal('help');
          }}
        />
      </div>
    );
  }

  const { now, me, battle } = world;
  const target = world.places.find(
    (p) => p.id === selected && p.id !== farm.id,
  );
  const visited =
    view === 'map' && target && visiting === target.id
      ? world.visit(target.id)
      : null;
  const unread = me.reports.filter((r) => r.at > seen).length;
  const tank = tankRoom(farm);
  const ownSelected = selected === farm.id;
  const perMinute = income(farm);

  const focusOn = (id: string) => {
    const home = farms.find((f) => f.id === id);
    if (home) setFocus({ x: home.x, y: home.y });
  };
  const chooseFarm = (id: string) => {
    setPlacing(null);
    setFarmId(id);
    if (view === 'farm') focusOn(id);
    else if (ownSelected) setSelected(id);
  };
  const goHome = (id: string) => {
    chooseFarm(id);
    focusOn(id);
    setSelected(null);
    setSpot(null);
    setView('farm');
  };
  const showOnMap = (id: string) => {
    const place = world.places.find((p) => p.id === id);
    if (!place) return;
    setModal(null);
    setPlacing(null);
    setVisiting(null);
    setSpot(null);
    setSelected(id);
    setFocus({ x: place.x, y: place.y });
    setView('map');
  };
  const openSection = (id: Section) => {
    setPlacing(null);
    setSection(id);
  };
  const openReports = () => {
    const at = Math.ceil(now);
    setSeen(at);
    setModal('reports');
    saveSeen(seenKey, at);
  };
  const cleanedName = newName === me.name ? me.name : cleanName(newName);
  const namePrice = cleanedName === me.name ? 0 : renameCost(me.renames);
  const taken =
    modal === 'player' &&
    cleanedName !== me.name &&
    world.nameTaken(cleanedName);
  const saveName = (event: React.FormEvent) => {
    event.preventDefault();
    if (modal === 'name') world.act(['name', farm.id, newName]);
    else if (cleanedName !== me.name)
      world.act(['player', farm.id, cleanedName]);
    setModal(null);
  };
  const openPlayerName = () => {
    setNewName(me.name);
    setModal('player');
  };
  const closeModal = () => {
    if (modal === 'help' && intro) openPlayerName();
    else setModal(null);
    setIntro(false);
  };

  const tab = view === 'map' ? 'map' : section;
  const openTab = (id: Section | 'map') => {
    if (id === 'map') {
      setPlacing(null);
      setVisiting(null);
      setView('map');
      return;
    }
    if (view === 'map') goHome(farm.id);
    openSection(id);
  };
  const share = Math.min(1, farm.milk / tank);

  const onTap = (event: React.MouseEvent) => {
    if ((event.target as Element).closest('button')) play('tap');
  };

  return (
    <div className={styles.page}>
      {banners}
      <div
        className={`${styles.game} ${styles.skin}`}
        role="presentation"
        onClickCapture={onTap}
      >
        <header className={styles.top}>
          <div className={styles.topLine}>
            <div
              className={styles.gauge}
              role="progressbar"
              aria-label="Melketank"
              aria-valuemin={0}
              aria-valuemax={tank}
              aria-valuenow={Math.min(tank, Math.floor(farm.milk))}
            >
              <div
                className={styles.fill}
                style={{ width: `${share * 100}%` }}
              />
              <strong className={styles.milk}>
                <PixelIcon name="milk" />
                {number(farm.milk)}
                <small>av {number(tank)}</small>
              </strong>
            </div>
            <Button
              className={styles.square}
              aria-label={unread ? `Hendelser (${unread})` : 'Hendelser'}
              onPress={openReports}
            >
              <PixelIcon name="reports" />
              {unread > 0 && <span className={styles.badge}>{unread}</span>}
            </Button>
            <Button
              className={styles.square}
              aria-label="Toppliste"
              onPress={() => setModal('ranking')}
            >
              <PixelIcon name="ranking" />
            </Button>
            <Button
              className={styles.square}
              aria-label={newHelp ? 'Hjelp (1 ny)' : 'Hjelp'}
              onPress={() => setModal('help')}
            >
              <PixelIcon name="help" />
              {newHelp && <span className={styles.badge}>1</span>}
            </Button>
          </div>
          <div className={styles.facts}>
            <span>
              {number(perMinute * 60)} melk i timen, fruktbarhet{' '}
              {percent(fertility(farm))}
            </span>
            <span>
              {farm.milk >= tank
                ? 'Tanken er full'
                : `Full om ${duration(((tank - farm.milk) / perMinute) * 60_000)}`}
            </span>
          </div>
          {farms.length > 1 && (
            <div className={styles.farms}>
              {farms.map((f) => (
                <Button
                  key={f.id}
                  size="small"
                  dark={f.id === farm.id}
                  onPress={() => chooseFarm(f.id)}
                >
                  {f.name}
                </Button>
              ))}
              {view === 'farm' && (
                <Button
                  size="small"
                  onPress={() =>
                    showOnMap(
                      farms.find((f) => f.id !== farm.id)?.id ?? farm.id,
                    )
                  }
                >
                  Send mellom gårdene
                </Button>
              )}
            </div>
          )}
        </header>

        <div className={styles.view}>
          {view === 'farm' ? (
            <FarmScene
              key={farm.id}
              world={world}
              farm={farm}
              placing={placing}
              onPlace={(x, y) => {
                if (placing !== null)
                  world.act(['place', farm.id, placing, x, y]);
                setPlacing(null);
              }}
              onOpen={openSection}
            />
          ) : visited ? (
            <>
              <FarmScene
                key={visited.id}
                world={world}
                farm={visited}
                visiting
                placing={null}
                onPlace={() => {}}
                onOpen={() => {}}
              />
              <div className={styles.back}>
                <Button size="small" onPress={() => setVisiting(null)}>
                  Tilbake til kartet
                </Button>
              </div>
            </>
          ) : (
            <MapView
              world={world}
              selected={target?.id ?? farm.id}
              spot={spot}
              focus={focus ?? farm}
              onHome={() => setFocus({ x: farm.x, y: farm.y })}
              onSpot={(at) => {
                setSpot(at);
                setSelected(null);
              }}
              onSelect={(id) => {
                setSelected(id);
                setSpot(null);
              }}
            />
          )}
          <div className={styles.sound}>
            <Button
              className={styles.square}
              aria-label={silent ? 'Slå på lyd' : 'Slå av lyd'}
              onPress={() => {
                setMuted(!silent);
                setSilent(!silent);
              }}
            >
              <PixelIcon name={silent ? 'muted' : 'sound'} />
            </Button>
          </div>
          {world.online && <Chat world={world} />}
          {battle && battle.id !== closedBattle && (
            <BattleScene
              key={battle.id}
              world={world}
              battle={battle}
              onClose={() => setClosedBattle(battle.id)}
            />
          )}
        </div>

        <Movements
          world={world}
          showPail={view === 'map'}
          onShow={showOnMap}
          onDefend={(id) => {
            goHome(id);
            setSection('cows');
          }}
        />

        <nav className={styles.tabs}>
          {TABS.map(([id, title]) => (
            <Button
              key={id}
              className={tab === id ? styles.tabOpen : styles.tab}
              aria-pressed={tab === id}
              onPress={() => openTab(id)}
            >
              <PixelIcon name={id} />
              {title}
              {id === 'wonder' && world.invites.length > 0 && (
                <span className={styles.badge}>{world.invites.length}</span>
              )}
            </Button>
          ))}
        </nav>

        <div className={styles.tray}>
          {tab === 'decor' && (
            <DecorSection
              world={world}
              farm={farm}
              placing={placing}
              onMove={setPlacing}
              onRename={() => {
                setNewName(farm.name);
                setModal('name');
              }}
              onPlayerName={openPlayerName}
            />
          )}
          {tab === 'wonder' && (
            <Wonder world={world} farm={farm} onShow={showOnMap} />
          )}
          {tab === 'cows' && <CowSection world={world} farm={farm} />}
          {tab === 'buildings' && (
            <BuildingSection
              world={world}
              farm={farm}
              onSettle={() => {
                setSelected(null);
                setView('map');
                setSpot(null);
              }}
            />
          )}
          {view === 'farm' && me.protectedUntil > now && (
            <p className={styles.text}>
              Andre spillere kan ikke angripe deg de neste{' '}
              {duration(me.protectedUntil - now)}.
            </p>
          )}
          {view === 'map' && !visited && (
            <MapInfo
              world={world}
              farm={farm}
              spot={spot}
              selected={ownSelected ? farm.id : (target?.id ?? null)}
              onDone={() => setSpot(null)}
            />
          )}
          {view === 'map' && target && (
            <TargetPanel
              key={`${farm.id}-${target.id}`}
              world={world}
              farm={farm}
              target={target}
              visiting={Boolean(visited)}
              onVisit={() => setVisiting(target.id)}
            />
          )}
        </div>

        <Modal
          isOpen={modal !== null}
          onOpenChange={(open) => {
            if (!open) closeModal();
          }}
          title={
            modal === 'reports'
              ? 'Hendelser'
              : modal === 'ranking'
                ? 'Toppliste'
                : modal === 'name'
                  ? 'Hva skal gården hete?'
                  : modal === 'player'
                    ? 'Velg navn'
                    : modal === 'stats'
                      ? 'Takk for at du spilte, god jul'
                      : 'Slik spiller du'
          }
          contentClassName={`${styles.modal} ${styles.skin}`}
        >
          {modal === 'reports' && <Reports world={world} onShow={showOnMap} />}
          {modal === 'ranking' && <Ranking world={world} onShow={showOnMap} />}
          {modal === 'stats' && <StatsView world={world} />}
          {modal === 'help' && (
            <Guide
              onDone={closeModal}
              showNew={newHelp && !intro}
              onSeen={() => {
                setNewHelp(false);
                saveSeen(helpKey, 1);
              }}
            />
          )}
          {(modal === 'name' || modal === 'player') && (
            <form className={styles.nameForm} onSubmit={saveName}>
              <TextInput
                aria-label={modal === 'name' ? 'Navn på gården' : 'Spillernavn'}
                value={newName}
                maxLength={NAME_LENGTH}
                onChange={(event) => setNewName(event.target.value)}
              />
              {modal === 'player' && (
                <p className={styles.text}>
                  {taken
                    ? 'Navnet er opptatt.'
                    : me.renames
                      ? `Det koster ${number(renameCost(me.renames))} melk å bytte navn, og prisen dobles hver gang.`
                      : 'Alle ser dette navnet. Du kan bytte én gang gratis, etterpå koster det melk.'}
                </p>
              )}
              <Button
                dark
                submit
                disabled={
                  !cleanedName ||
                  (modal === 'player' && (taken || namePrice > farm.milk))
                }
              >
                Lagre
              </Button>
            </form>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default Melkekrigen;
