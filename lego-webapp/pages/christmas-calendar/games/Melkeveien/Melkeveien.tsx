import { Button, ButtonGroup, Flex, Modal } from '@webkom/lego-bricks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import { Relay } from '../engine/relay';
import styles from './Melkeveien.module.css';
import { JumpAudio } from './audio';
import {
  MOBILE_WORLD_H,
  MOBILE_WORLD_W,
  WORLD_H,
  WORLD_W,
  addTapRipple,
  createWorld,
  fireMilkShot,
  steerByDrag,
  stepWorld,
  triggerMilkWave,
} from './engine';
import {
  LB_PREFIX,
  LB_ROOM,
  LB_SHARDS,
  buildLeaderboardPayload,
  isBetterScore,
  sortLeaderboard,
  verifyLeaderboardEntry,
} from './leaderboard';
import { getBottleRect, renderWorld } from './render';
import { getAbakuaDataUrl } from './sprites';
import {
  UPGRADE_LIST,
  countAffordableUpgrades,
  loadSave,
  persistSave,
  upgradeCost,
} from './upgrades';
import type { LeaderboardEntry, LeaderboardPayload } from './leaderboard';
import type { GameWorld, InputState, SaveData, UpgradeId } from './types';
import type { PointerEvent as ReactPointerEvent } from 'react';

type Props = {
  onComplete: () => void;
};

type HudSnapshot = {
  phase: GameWorld['phase'];
  height: number;
  wonThisRun: boolean;
};

const FLICK_MS = 300;
const NARROW_QUERY = '(width <= 540px)';

const useNarrow = () => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const q = window.matchMedia(NARROW_QUERY);
    const update = () => setNarrow(q.matches);
    update();
    q.addEventListener('change', update);
    return () => q.removeEventListener('change', update);
  }, []);
  return narrow;
};

const Melkeveien = ({ onComplete }: Props) => {
  const narrow = useNarrow();
  const canvasW = narrow ? MOBILE_WORLD_W : WORLD_W;
  const canvasH = narrow ? MOBILE_WORLD_H : WORLD_H;

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const worldRef = useRef<GameWorld>(
    createWorld(save.upgrades, 'menu', canvasW, canvasH),
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<JumpAudio | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    shoot: false,
    autoShoot: false,
    aimX: null,
    pointerSteerX: null,
    tiltX: 0,
  });

  const gestureRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    flickX: number;
    flickY: number;
    flickAt: number;
    moved: boolean;
    swipedDown: boolean;
  } | null>(null);

  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = currentUser ? Number(currentUser.id) : 0;
  const myName = currentUser?.username || 'Deg';
  const slot = Number(usePageContext().routeParams.gameId);
  const slotCompleted = currentUser
    ? Boolean(currentUser.christmasSlots?.includes(slot))
    : save.won;

  const [muted, setMuted] = useState(false);
  const [autoShoot, setAutoShoot] = useState(false);
  const [tiltOn, setTiltOn] = useState(false);
  const [panel, setPanel] = useState<'none' | 'shop' | 'leaderboard'>('none');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'menu',
    height: 0,
    wonThisRun: false,
  });

  const relayRef = useRef<Relay | null>(null);
  const lbMapRef = useRef<Map<number, LeaderboardEntry>>(new Map());
  const pendingLbRef = useRef<LeaderboardPayload | null>(null);

  const flushLeaderboard = useCallback(() => {
    const relay = relayRef.current;
    const payload = pendingLbRef.current;
    if (!relay?.connected || !payload || !uid) return;
    relay.push(`${LB_PREFIX}${uid % LB_SHARDS}`, payload);
    relay.send(LB_ROOM, { t: 'lb', p: payload });
    pendingLbRef.current = null;
  }, [uid]);

  useEffect(() => {
    if (!token || !uid) return;
    const relay = new Relay(token);
    relayRef.current = relay;
    relay.onStatus = (connected) => {
      if (!connected) return;
      relay.get();
      relay.join(LB_ROOM);
      flushLeaderboard();
    };
    relay.onServer = ({ shared }) => {
      const next = new Map<number, LeaderboardEntry>();
      Object.entries(shared)
        .filter(([key]) => key.startsWith(LB_PREFIX))
        .forEach(([, list]) => {
          list.forEach((raw) => {
            const entry = verifyLeaderboardEntry(raw.from, raw.name, raw.value);
            if (entry && isBetterScore(entry, next.get(entry.uid))) {
              next.set(entry.uid, entry);
            }
          });
        });
      lbMapRef.current = next;
      setLeaderboard(sortLeaderboard(next));
    };
    relay.onMessage = (message) => {
      if (message.room !== LB_ROOM || message.data.t !== 'lb') return;
      const entry = verifyLeaderboardEntry(
        message.from,
        message.name,
        message.data.p,
      );
      if (!entry) return;
      if (isBetterScore(entry, lbMapRef.current.get(entry.uid))) {
        lbMapRef.current.set(entry.uid, entry);
        setLeaderboard(sortLeaderboard(lbMapRef.current));
      }
    };
    return () => {
      relay.close();
      relayRef.current = null;
    };
  }, [flushLeaderboard, token, uid]);

  useEffect(() => {
    const a = new JumpAudio();
    audioRef.current = a;
    return () => a.dispose();
  }, []);

  useEffect(() => {
    inputRef.current.autoShoot = autoShoot;
  }, [autoShoot]);

  const commitRunProgress = useCallback(
    (w: GameWorld, submitScore = false) => {
      const cur = saveRef.current;
      const next: SaveData = {
        abakuler: cur.abakuler + w.runAbakuler,
        bestHeight: Math.max(cur.bestHeight, w.maxHeight),
        bossesBeaten: cur.bossesBeaten + w.runBosses,
        won: cur.won || w.wonThisRun,
        tutorialDone: cur.tutorialDone || w.tutorialStep >= 2,
        upgrades: { ...cur.upgrades },
      };
      w.runAbakuler = 0;
      w.runBosses = 0;
      saveRef.current = next;
      setSave(next);
      persistSave(next);

      if (submitScore && uid > 0) {
        const payload = buildLeaderboardPayload(uid, w, currentUser?.username);
        if (!payload) return;
        const verified = verifyLeaderboardEntry(uid, myName, payload);
        if (!verified) return;
        if (isBetterScore(verified, lbMapRef.current.get(uid))) {
          lbMapRef.current.set(uid, verified);
          setLeaderboard(sortLeaderboard(lbMapRef.current));
          pendingLbRef.current = payload;
          flushLeaderboard();
        }
      }
    },
    [currentUser?.username, flushLeaderboard, myName, uid],
  );

  // Keep menu world dimensions synced with mobile vs desktop viewport
  useEffect(() => {
    if (
      worldRef.current.phase === 'menu' &&
      (worldRef.current.width !== canvasW ||
        worldRef.current.height !== canvasH)
    ) {
      worldRef.current = createWorld(
        saveRef.current.upgrades,
        'menu',
        canvasW,
        canvasH,
      );
    }
  }, [canvasW, canvasH]);

  const startRun = useCallback(() => {
    const cur = saveRef.current;
    setPanel('none');
    worldRef.current = createWorld(
      cur.upgrades,
      'playing',
      canvasW,
      canvasH,
      undefined,
      !cur.tutorialDone,
    );
    inputRef.current.pointerSteerX = null;
    inputRef.current.aimX = null;
    setHud({ phase: 'playing', height: 0, wonThisRun: false });
    stageRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [canvasW, canvasH]);

  const buyUpgrade = (id: UpgradeId) => {
    const cur = saveRef.current;
    const lv = cur.upgrades[id];
    const cost = upgradeCost(id, lv);
    if (cost === null || cur.abakuler < cost) return;
    const next: SaveData = {
      ...cur,
      abakuler: cur.abakuler - cost,
      upgrades: {
        ...cur.upgrades,
        [id]: lv + 1,
      },
    };
    saveRef.current = next;
    setSave(next);
    persistSave(next);
    audioRef.current?.playUpgrade();
    worldRef.current.upgrades = { ...next.upgrades };
  };

  const toggleTilt = async () => {
    if (tiltOn) {
      setTiltOn(false);
      inputRef.current.tiltX = 0;
      return;
    }
    try {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (devOri?.requestPermission) {
        const res = await devOri.requestPermission();
        if (res !== 'granted') return;
      }
      setTiltOn(true);
    } catch {
      setTiltOn(true);
    }
  };

  useEffect(() => {
    if (!tiltOn) return;
    const input = inputRef.current;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number') {
        input.tiltX = Math.max(-1, Math.min(1, e.gamma / 24));
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      window.removeEventListener('deviceorientation', onOrient);
      input.tiltX = 0;
    };
  }, [tiltOn]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea')) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        inputRef.current.left = true;
        inputRef.current.pointerSteerX = null;
      } else if (k === 'arrowright' || k === 'd') {
        inputRef.current.right = true;
        inputRef.current.pointerSteerX = null;
      } else if (k === ' ' || k === 'arrowup' || k === 'w') {
        if (worldRef.current.phase === 'playing') {
          e.preventDefault();
          inputRef.current.shoot = true;
          inputRef.current.aimX = null;
        } else if (panel === 'none' && !t?.closest('button')) {
          e.preventDefault();
          startRun();
        }
      } else if (k === 'enter') {
        if (
          (worldRef.current.phase === 'menu' ||
            worldRef.current.phase === 'gameover') &&
          panel === 'none' &&
          !t?.closest('button')
        ) {
          e.preventDefault();
          startRun();
        }
      } else if (k === 'e' || k === 'arrowdown' || k === 's' || k === 'shift') {
        if (worldRef.current.phase === 'playing') {
          e.preventDefault();
          triggerMilkWave(worldRef.current);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') inputRef.current.left = false;
      else if (k === 'arrowright' || k === 'd') inputRef.current.right = false;
      else if (k === ' ' || k === 'arrowup' || k === 'w')
        inputRef.current.shoot = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startRun, panel]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const w = worldRef.current;

      const prevPhase = w.phase;
      stepWorld(w, inputRef.current, dt);

      for (const ev of w.events) {
        audioRef.current?.playEvent(ev);
        if (ev === 'win') {
          onCompleteRef.current();
          commitRunProgress(w, true);
        }
      }

      if (
        w.phase === 'playing' &&
        w.tutorialStep >= 3 &&
        !saveRef.current.tutorialDone
      ) {
        const next: SaveData = { ...saveRef.current, tutorialDone: true };
        saveRef.current = next;
        setSave(next);
        persistSave(next);
      }

      if (prevPhase !== 'gameover' && w.phase === 'gameover') {
        commitRunProgress(w, true);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== w.width) canvas.width = w.width;
        if (canvas.height !== w.height) canvas.height = w.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cur = saveRef.current;
          renderWorld(ctx, w, cur.abakuler + w.runAbakuler, cur.bestHeight);
        }
      }

      if (prevPhase !== w.phase) {
        setHud({
          phase: w.phase,
          height: w.maxHeight,
          wonThisRun: w.wonThisRun,
        });
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [commitRunProgress]);

  const toCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const w = worldRef.current;
    return {
      x: ((e.clientX - rect.left) / rect.width) * w.width,
      y: ((e.clientY - rect.top) / rect.height) * w.height,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (worldRef.current.phase !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasPoint(e);
    gestureRef.current = {
      id: e.pointerId,
      startX: pt.x,
      startY: pt.y,
      lastX: pt.x,
      flickX: pt.x,
      flickY: pt.y,
      flickAt: e.timeStamp,
      moved: false,
      swipedDown: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g || g.id !== e.pointerId || worldRef.current.phase !== 'playing')
      return;
    const pt = toCanvasPoint(e);
    const dx = pt.x - g.startX;
    const dy = pt.y - g.startY;
    const step = pt.x - g.lastX;
    g.lastX = pt.x;
    if (e.timeStamp - g.flickAt > FLICK_MS) {
      g.flickY = pt.y;
      g.flickAt = e.timeStamp;
      g.flickX = pt.x;
    }
    const flickX = pt.x - g.flickX;
    const flickY = pt.y - g.flickY;

    if (!g.swipedDown && flickY > 44 && flickY > Math.abs(flickX) * 1.15) {
      g.swipedDown = true;
      g.moved = true;
      triggerMilkWave(worldRef.current);
      return;
    }

    if (Math.abs(dx) > 7 || Math.abs(dy) > 7) {
      g.moved = true;
      if (e.pointerType === 'mouse') inputRef.current.pointerSteerX = pt.x;
      else steerByDrag(worldRef.current, inputRef.current, step);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g || g.id !== e.pointerId) return;
    const pt = toCanvasPoint(e);
    if (!g.moved && !g.swipedDown && worldRef.current.phase === 'playing') {
      const br = getBottleRect(worldRef.current.height);
      const hitBottle =
        pt.x >= br.x - 8 &&
        pt.x <= br.x + br.w + 10 &&
        pt.y >= br.y - 8 &&
        pt.y <= br.y + br.h + 8;
      if (hitBottle && worldRef.current.player.milkTank >= 100) {
        triggerMilkWave(worldRef.current);
      } else {
        if (fireMilkShot(worldRef.current, pt.x)) {
          addTapRipple(worldRef.current, pt.x, pt.y);
        }
      }
    }
    inputRef.current.pointerSteerX = null;
    gestureRef.current = null;
  };

  const bestDisplay = Math.max(save.bestHeight, hud.height);
  const affordableCount = countAffordableUpgrades(save);

  return (
    <div className={styles.game}>
      <div ref={stageRef} className={styles.stage}>
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className={styles.canvas}
          style={{ aspectRatio: `${canvasW} / ${canvasH}` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {/* Direct dark-scrim overlay for Menu & Game Over (hidden during play & dying) */}
        {(hud.phase === 'menu' || hud.phase === 'gameover') && (
          <div className={styles.overlay}>
            {hud.phase === 'menu' ? (
              <>
                <img
                  src={getAbakuaDataUrl()}
                  alt="Abakua"
                  className={styles.mascot}
                />
                <strong className={styles.title}>Melkeveien</strong>
                <p className={styles.lead}>
                  {slotCompleted
                    ? 'Hopp oppover med Abakua, sprut melk på fiender og klatre så høyt du klarer.'
                    : 'Nå 1200m og beseir den første bossen for å fullføre luken.'}
                </p>
                <ButtonGroup centered justifyContent="center">
                  <Button dark size="large" onPress={startRun}>
                    Start hopp
                  </Button>
                </ButtonGroup>
                <ButtonGroup centered justifyContent="center">
                  <Button secondary onPress={() => setPanel('shop')}>
                    Butikk ({affordableCount})
                  </Button>
                  <Button secondary onPress={() => setPanel('leaderboard')}>
                    Toppliste
                  </Button>
                </ButtonGroup>
              </>
            ) : (
              <>
                <strong className={styles.title}>
                  {hud.wonThisRun ? 'Boss beseiret!' : 'Abakua falt ned'}
                </strong>
                {hud.wonThisRun && (
                  <p className={styles.winNote}>Luke 22 fullført</p>
                )}
                <dl className={styles.stats}>
                  <div>
                    <dt>Høyde</dt>
                    <dd>{hud.height}m</dd>
                  </div>
                  <div>
                    <dt>Rekord</dt>
                    <dd>{bestDisplay}m</dd>
                  </div>
                  <div>
                    <dt>Abakuler</dt>
                    <dd>{save.abakuler}</dd>
                  </div>
                </dl>
                <ButtonGroup centered justifyContent="center">
                  <Button dark size="large" onPress={startRun}>
                    Hopp igjen
                  </Button>
                </ButtonGroup>
                <ButtonGroup centered justifyContent="center">
                  <Button secondary onPress={() => setPanel('shop')}>
                    Butikk ({affordableCount})
                  </Button>
                  <Button secondary onPress={() => setPanel('leaderboard')}>
                    Toppliste
                  </Button>
                </ButtonGroup>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer built with lego-bricks Flex & Button */}
      <Flex
        wrap
        alignItems="center"
        justifyContent="space-between"
        gap="var(--spacing-sm)"
        className={styles.foot}
      >
        <span className={styles.hintText}>
          A/D eller dra for å styre. Space/klikk for melk. Sveip ned eller E med
          full flaske.
        </span>
        <Flex
          justifyContent="center"
          gap="var(--spacing-xs)"
          className={styles.toggles}
        >
          <Button
            size="small"
            dark={autoShoot}
            aria-pressed={autoShoot}
            onPress={() => setAutoShoot((v) => !v)}
          >
            Auto-melk
          </Button>
          {narrow && (
            <Button
              size="small"
              dark={tiltOn}
              aria-pressed={tiltOn}
              onPress={() => {
                void toggleTilt();
              }}
            >
              Tilt
            </Button>
          )}
          <Button
            size="small"
            dark={!muted}
            aria-pressed={!muted}
            onPress={() => {
              const next = !muted;
              setMuted(next);
              if (audioRef.current) audioRef.current.muted = next;
            }}
          >
            {muted ? 'Lyd av' : 'Lyd på'}
          </Button>
        </Flex>
      </Flex>

      {/* Meieri-butikk modal (lego-bricks Modal) */}
      <Modal
        isOpen={panel === 'shop'}
        onOpenChange={(open) => {
          if (!open) setPanel('none');
        }}
        title="Meieri-butikk"
        contentClassName={styles.modalContent}
      >
        <Flex column gap="var(--spacing-md)">
          <span className={styles.modalBalance}>
            Du har <strong>{save.abakuler}</strong> Abakuler
          </span>
          <div className={styles.shopList}>
            {UPGRADE_LIST.map((u) => {
              const lv = save.upgrades[u.id];
              const cost = upgradeCost(u.id, lv);
              const maxed = cost === null;
              const canAfford = !maxed && save.abakuler >= cost;

              return (
                <Flex
                  key={u.id}
                  alignItems="center"
                  justifyContent="space-between"
                  gap="var(--spacing-md)"
                  className={styles.shopRow}
                >
                  <Flex column gap="3px">
                    <Flex alignItems="center" gap="var(--spacing-xs)">
                      <strong>{u.name}</strong>
                      <span
                        className={styles.orbs}
                        aria-label={`${lv} av ${u.maxLevel}`}
                      >
                        {Array.from({ length: u.maxLevel }, (_, idx) => (
                          <span
                            key={idx}
                            className={
                              idx < lv
                                ? `${styles.orb} ${styles.orbFilled}`
                                : styles.orb
                            }
                          />
                        ))}
                      </span>
                    </Flex>
                    <span className={styles.shopDesc}>{u.desc(lv)}</span>
                  </Flex>
                  <Button
                    size="small"
                    dark={canAfford}
                    disabled={!canAfford}
                    onPress={() => buyUpgrade(u.id)}
                  >
                    {maxed ? 'Maks' : `${cost}`}
                  </Button>
                </Flex>
              );
            })}
          </div>
          <ButtonGroup
            justifyContent="flex-end"
            className={styles.modalActions}
          >
            <Button onPress={() => setPanel('none')}>Lukk</Button>
            <Button dark onPress={startRun}>
              {hud.phase === 'gameover' ? 'Hopp igjen' : 'Start hopp'}
            </Button>
          </ButtonGroup>
        </Flex>
      </Modal>

      {/* Toppliste modal (lego-bricks Modal) */}
      <Modal
        isOpen={panel === 'leaderboard'}
        onOpenChange={(open) => {
          if (!open) setPanel('none');
        }}
        title="Toppliste"
        contentClassName={styles.modalContent}
      >
        <Flex column gap="var(--spacing-md)">
          {uid <= 0 ? (
            <p className={styles.modalNote}>
              Logg inn på Abakus for å se og lagre poeng på topplisten.
            </p>
          ) : leaderboard.length === 0 ? (
            <p className={styles.modalNote}>
              Ingen rekorder registrert ennå. Bli den første!
            </p>
          ) : (
            <>
              <span className={styles.modalBalance}>
                Din rekord: <strong>{bestDisplay}m</strong>
              </span>
              <ol className={styles.lbList}>
                {leaderboard.map((entry, idx) => (
                  <li
                    key={entry.uid}
                    className={
                      entry.uid === uid
                        ? `${styles.lbRow} ${styles.lbSelf}`
                        : styles.lbRow
                    }
                  >
                    <span className={styles.lbRank}>#{idx + 1}</span>
                    <span className={styles.lbName}>{entry.name}</span>
                    <span className={styles.lbScore}>{entry.height}m</span>
                  </li>
                ))}
              </ol>
            </>
          )}
          <ButtonGroup
            justifyContent="flex-end"
            className={styles.modalActions}
          >
            <Button onPress={() => setPanel('none')}>Lukk</Button>
            <Button dark onPress={startRun}>
              {hud.phase === 'gameover' ? 'Hopp igjen' : 'Start hopp'}
            </Button>
          </ButtonGroup>
        </Flex>
      </Modal>
    </div>
  );
};

export default Melkeveien;
