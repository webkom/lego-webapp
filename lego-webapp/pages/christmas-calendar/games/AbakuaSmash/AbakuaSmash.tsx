import { Button, ButtonGroup, Card, Flex } from '@webkom/lego-bricks';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import styles from './AbakuaSmash.module.css';
import Hub, { ControlsList } from './Hub';
import TouchControls from './TouchControls';
import { computeCpuInput, createCpuMemory } from './ai';
import { SmashAudio } from './audio';
import {
  DEFAULT_STOCKS,
  DT,
  EMPTY_INPUT,
  createWorld,
  getHudSnapshot,
  stepWorld,
} from './engine';
import { FIGHTER_LIST } from './fighters';
import { LobbySession, MIN_LOBBY_PLAYERS } from './multiplayer';
import { renderWorld } from './render';
import { FighterPortrait, MovesModal } from './shared';
import { WORLD_H, WORLD_W } from './stage';
import type { BotSetup } from './Hub';
import type { TouchActionKey, TouchStickDirs } from './TouchControls';
import type { FighterId, HudSnapshot, InputFrame, SmashWorld } from './types';
import type { CSSProperties } from 'react';

type Props = {
  onComplete?: () => void;
};

const damageColor = (dmg: number) => {
  if (dmg >= 110) return '#d91c1c';
  if (dmg >= 70) return '#d96b00';
  if (dmg >= 35) return '#b57c00';
  return 'var(--lego-font-color)';
};

const readInputFromKeys = (keys: Set<string>): InputFrame => {
  const has = (...codes: string[]) => codes.some((c) => keys.has(c));

  return {
    left: has('KeyA', 'ArrowLeft'),
    right: has('KeyD', 'ArrowRight'),
    up: has('KeyW', 'ArrowUp'),
    down: has('KeyS', 'ArrowDown'),
    jump: has('Space'),
    normal: has('KeyJ', 'KeyZ'),
    power: has('KeyK', 'KeyX'),
    smash: has('KeyH', 'KeyQ'),
    shield: has('KeyL', 'KeyC', 'ShiftLeft', 'ShiftRight'),
    grab: has('KeyU', 'KeyI', 'KeyE', 'KeyV'),
    tilt: has('KeyF'),
    stickUp: false,
  };
};

const GAME_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyJ',
  'KeyK',
  'KeyH',
  'KeyQ',
  'KeyL',
  'KeyU',
  'KeyI',
  'KeyZ',
  'KeyX',
  'KeyC',
  'KeyV',
  'KeyE',
  'KeyF',
  'ShiftLeft',
  'ShiftRight',
]);

const AbakuaSmash = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const canPlayOnline = Boolean(currentUser && token);

  const slot = Number(usePageContext().routeParams.gameId);
  const completed = Boolean(currentUser?.christmasSlots?.includes(slot));

  const [inBotMatch, setInBotMatch] = useState(false);
  const [fighter, setFighter] = useState<FighterId>('readme');
  const [botSetup, setBotSetup] = useState<BotSetup>({
    opponent: 'random',
    difficulty: 'medium',
    stocks: DEFAULT_STOCKS,
    mapId: 'battlefield',
    orbs: true,
  });
  const [muted, setMuted] = useState(false);
  const [showMoves, setShowMoves] = useState(false);
  const [touchVisible, setTouchVisible] = useState(false);
  const [, forceSessionRender] = useReducer((n: number) => n + 1, 0);

  const sessionRef = useRef<LobbySession | null>(null);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const localWorldRef = useRef<SmashWorld | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const latchedKeysRef = useRef<Set<string>>(new Set());
  const touchInputRef = useRef<InputFrame>({ ...EMPTY_INPUT });
  const latchedTouchRef = useRef<Set<TouchActionKey>>(new Set());
  const smashStickRef = useRef<{ held: boolean; dirs: TouchStickDirs | null }>({
    held: false,
    dirs: null,
  });
  const outOrderRef = useRef<number[]>([]);
  const cpuMemRef = useRef(createCpuMemory());
  const audioRef = useRef<SmashAudio | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const pausedRef = useRef(false);
  pausedRef.current = showMoves;
  const completedSentRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(() =>
    getHudSnapshot(createWorld('readme', 'bedkom', 'cpu', 'medium')),
  );

  // Maintain live Relay lobby session when logged in (so menu & lobby browser show live open lobbies immediately)
  useEffect(() => {
    if (!currentUser || !tokenRef.current) {
      sessionRef.current?.close();
      sessionRef.current = null;
      forceSessionRender();
      return;
    }
    const created = new LobbySession(
      Number(currentUser.id),
      currentUser.username,
      tokenRef.current,
      forceSessionRender,
    );
    sessionRef.current = created;
    forceSessionRender();
    return () => {
      created.close();
      sessionRef.current = null;
    };
  }, [currentUser]);

  const session = sessionRef.current;
  const onlineWorld = session?.world ?? null;
  const inMatch = inBotMatch || onlineWorld !== null;

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new SmashAudio();
    }
    audioRef.current.muted = muted;
    return audioRef.current;
  }, [muted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  const resetControls = useCallback(() => {
    keysRef.current.clear();
    latchedKeysRef.current.clear();
    touchInputRef.current = { ...EMPTY_INPUT };
    latchedTouchRef.current.clear();
    smashStickRef.current = { held: false, dirs: null };
    outOrderRef.current = [];
    setShowMoves(false);
    ensureAudio();
    requestAnimationFrame(() => canvasRef.current?.focus());
  }, [ensureAudio]);

  const startBotMatch = () => {
    const others = FIGHTER_LIST.filter((f) => f.id !== fighter);
    const opponent =
      botSetup.opponent === 'random'
        ? others[Math.floor(Math.random() * others.length)].id
        : botSetup.opponent;
    const world = createWorld(
      fighter,
      opponent,
      'cpu',
      botSetup.difficulty,
      botSetup.stocks,
      botSetup.mapId,
      botSetup.orbs,
    );
    world.players[0].playerName = currentUser?.username ?? 'Deg';
    localWorldRef.current = world;
    cpuMemRef.current = createCpuMemory();
    setHud(getHudSnapshot(world));
    setInBotMatch(true);
    resetControls();
  };

  // Refocus canvas whenever an online match starts
  useEffect(() => {
    if (onlineWorld) {
      setInBotMatch(false);
      setHud(getHudSnapshot(onlineWorld));
      resetControls();
    }
  }, [onlineWorld, resetControls]);

  // On touch screens the match covers the page, so the page behind must not scroll
  useEffect(() => {
    if (!inMatch || !window.matchMedia('(pointer: coarse)').matches) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [inMatch]);

  // Keyboard listeners during match (both bot & online)
  useEffect(() => {
    if (!inMatch) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || e.ctrlKey || e.metaKey) return;
      if (GAME_KEYS.has(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      if (!e.repeat) {
        latchedKeysRef.current.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      latchedKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown, {
      capture: true,
      passive: false,
    });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [inMatch]);

  // Fixed-timestep 60Hz game loop (Bot mode, Online Host, or Online Guest)
  useEffect(() => {
    if (!inMatch) return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTick = 0;
    let hudKey = '';
    let drawn = false;

    const frameLoop = (now: number) => {
      const sess = sessionRef.current;
      const isOnline = Boolean(sess?.world);
      const world = isOnline ? sess?.world : localWorldRef.current;
      const canvas = canvasRef.current;
      if (!world || !canvas) {
        rafId = requestAnimationFrame(frameLoop);
        return;
      }

      let delta = Math.min(0.05, (now - lastTime) / 1000);
      // A 60 Hz screen gets exactly one step per frame
      if (Math.abs(delta - DT) < 0.0003) delta = DT;
      lastTime = now;
      if (isOnline || !pausedRef.current) accumulator += delta;

      const audio = audioRef.current;

      while (accumulator >= DT - 1e-6) {
        drawn = false;
        const mergedKeys = new Set(keysRef.current);
        latchedKeysRef.current.forEach((code) => mergedKeys.add(code));
        latchedKeysRef.current.clear();

        const kbP1 = readInputFromKeys(mergedKeys);
        const t = touchInputRef.current;
        const lt = latchedTouchRef.current;
        const smashStick = smashStickRef.current;
        const dirs = smashStick.dirs ?? t;
        if (!smashStick.held) smashStick.dirs = null;
        const localInput: InputFrame = {
          left: kbP1.left || dirs.left,
          right: kbP1.right || dirs.right,
          up: kbP1.up || dirs.up,
          down: kbP1.down || dirs.down,
          jump: kbP1.jump || t.jump || lt.has('jump'),
          normal: kbP1.normal || t.normal || lt.has('normal'),
          power: kbP1.power || t.power || lt.has('power'),
          smash: kbP1.smash || dirs !== t,
          shield: kbP1.shield || t.shield || lt.has('shield'),
          grab: kbP1.grab || t.grab || lt.has('grab'),
          tilt: kbP1.tilt,
          stickUp: !kbP1.up && dirs.up,
        };
        lt.clear();

        if (isOnline && sess) {
          if (sess.isHost) {
            const events = sess.stepHostFrame(localInput);
            if (audio) {
              for (const ev of events) audio.play(ev);
            }
          } else {
            sess.stepGuestFrame(localInput);
            if (audio && sess.pendingGuestEvents.length > 0) {
              for (const ev of sess.pendingGuestEvents) audio.play(ev);
              sess.pendingGuestEvents = [];
            }
          }

          if (
            world.phase === 'finished' &&
            !completedSentRef.current &&
            !sess.matchTainted &&
            world.winner !== null &&
            world.players[world.winner]?.uid === sess.uid
          ) {
            completedSentRef.current = true;
            onCompleteRef.current?.();
          }
        } else {
          const p2Input = computeCpuInput(world, 1, cpuMemRef.current);
          stepWorld(world, [localInput, p2Input]);

          if (audio) {
            for (const ev of world.events) audio.play(ev);
          }

          if (
            world.phase === 'finished' &&
            !completedSentRef.current &&
            world.winner === 0
          ) {
            completedSentRef.current = true;
            onCompleteRef.current?.();
          }
        }

        accumulator -= DT;
        for (const p of world.players) {
          if (p.stocks <= 0 && !outOrderRef.current.includes(p.slot)) {
            outOrderRef.current.push(p.slot);
          }
        }
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx && !drawn) {
        renderWorld(ctx, world);
        drawn = true;
        hudTick++;
        if (hudTick % 3 === 0 || world.phase === 'finished') {
          const next = getHudSnapshot(world);
          const key = JSON.stringify(next);
          if (key !== hudKey) {
            hudKey = key;
            setHud(next);
          }
        }
      }

      rafId = requestAnimationFrame(frameLoop);
    };

    rafId = requestAnimationFrame(frameLoop);
    return () => cancelAnimationFrame(rafId);
  }, [inMatch]);

  const handleTouchStick = useCallback((dirs: TouchStickDirs) => {
    touchInputRef.current.left = dirs.left;
    touchInputRef.current.right = dirs.right;
    touchInputRef.current.up = dirs.up;
    touchInputRef.current.down = dirs.down;
  }, []);

  const handleTouchAction = useCallback(
    (key: TouchActionKey, pressed: boolean) => {
      touchInputRef.current[key] = pressed;
      if (pressed) {
        latchedTouchRef.current.add(key);
      }
    },
    [],
  );

  const handleSmashStick = useCallback((dirs: TouchStickDirs | null) => {
    if (dirs) smashStickRef.current = { held: true, dirs };
    else smashStickRef.current.held = false;
  }, []);

  if (!inMatch) {
    return (
      <Hub
        session={session}
        canPlayOnline={canPlayOnline}
        completed={completed}
        fighter={fighter}
        onFighterChange={(id) => {
          setFighter(id);
          session?.pickFighter(id);
        }}
        botSetup={botSetup}
        onBotSetupChange={setBotSetup}
        onStartBot={startBotMatch}
      />
    );
  }

  const online = onlineWorld ? session : null;
  const winner = hud.winner !== null ? hud.players[hud.winner] : null;
  const standings = [...hud.players].sort(
    (a, b) =>
      Number(b.slot === hud.winner) - Number(a.slot === hud.winner) ||
      outOrderRef.current.indexOf(b.slot) - outOrderRef.current.indexOf(a.slot),
  );
  const exitMatch = () => {
    online?.leave();
    setInBotMatch(false);
  };
  const soundLabel = muted ? 'Lyd av' : 'Lyd på';

  return (
    <div
      className={styles.wrapper}
      data-testid="abakua-smash-match"
      data-pause-snow
      data-phase={hud.phase}
    >
      <div className={styles.arena}>
        <div className={styles.touchMenu}>
          <button type="button" onClick={exitMatch}>
            Avslutt
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)}>
            {soundLabel}
          </button>
          <span className={styles.rotateHint}>Snu mobilen for større bane</span>
        </div>

        <canvas
          ref={canvasRef}
          width={WORLD_W}
          height={WORLD_H}
          className={styles.canvas}
          tabIndex={0}
          aria-label="Bodega-bråk spillarena"
        />

        <div className={styles.hud} data-crowded={hud.players.length > 4}>
          {hud.players.map((pl) => (
            <div
              key={pl.slot}
              className={`${styles.hudPlayer} ${pl.hitShake ? styles.hudShake : ''}`}
              style={{ '--fighter-color': pl.slotColor } as CSSProperties}
              data-out={pl.stocks <= 0}
              data-super={pl.hasSuper}
              data-testid={`smash-hud-p${pl.slot + 1}`}
              data-damage={pl.damage}
              data-stocks={pl.stocks}
              data-state={pl.state}
              data-move={pl.lastMoveLabel}
            >
              <FighterPortrait
                org={pl.id}
                px={2}
                size={44}
                altIndex={pl.altPaletteIndex}
              />
              <div className={styles.hudInfo}>
                <span className={styles.hudName}>{pl.playerName}</span>
                <div className={styles.pips} aria-label={`${pl.stocks} liv`}>
                  {Array.from({ length: pl.maxStocks }, (_, i) => (
                    <span key={i} data-lost={i >= pl.stocks} />
                  ))}
                </div>
                <div className={styles.shield} aria-label="Skjold">
                  <div style={{ width: `${pl.shieldRatio * 100}%` }} />
                </div>
              </div>
              <strong
                className={styles.damage}
                style={
                  { '--damage-color': damageColor(pl.damage) } as CSSProperties
                }
              >
                {pl.damage}%
              </strong>
            </div>
          ))}
        </div>

        {hud.phase !== 'finished' && (
          <TouchControls
            forced={touchVisible}
            onStickChange={handleTouchStick}
            onSmashChange={handleSmashStick}
            onActionChange={handleTouchAction}
          />
        )}

        {hud.phase === 'finished' && (
          <div className={styles.result} data-testid="smash-result">
            <Card className={styles.resultCard}>
              <h3 className={styles.heading}>
                {winner ? `${winner.playerName} vant!` : 'Uavgjort'}
              </h3>
              <ol className={styles.list}>
                {standings.map((pl, i) => {
                  const change = online?.ratingChange(pl.uid);
                  return (
                    <li key={pl.slot} className={styles.listRow}>
                      <span className={styles.meta}>{i + 1}</span>
                      <FighterPortrait
                        org={pl.id}
                        px={2}
                        size={44}
                        altIndex={pl.altPaletteIndex}
                      />
                      <div className={styles.grow}>
                        <strong>{pl.playerName}</strong>
                        <div className={styles.meta}>{pl.name}</div>
                      </div>
                      {change && (
                        <span
                          className={styles.ratingChange}
                          data-testid={`rating-change-${pl.uid}`}
                        >
                          <span>
                            <strong>{Math.trunc(change.rating)}</strong>{' '}
                            <span className={styles.meta}>rating</span>
                          </span>
                          <strong
                            className={
                              change.delta < 0 ? styles.loss : styles.gain
                            }
                          >
                            {change.delta < 0 ? '' : '+'}
                            {change.delta}
                          </strong>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              {online && !online.isHost && (
                <p className={styles.tagline}>
                  Verten kan starte omkamp eller ta dere tilbake til lobbyen.
                </p>
              )}
              <ButtonGroup>
                {online?.isHost && (
                  <Button
                    dark
                    disabled={online.members.length < MIN_LOBBY_PLAYERS}
                    onPress={() => {
                      online.returnToLobby();
                      online.startMatch();
                    }}
                  >
                    Omkamp
                  </Button>
                )}
                {online?.isHost && (
                  <Button secondary onPress={() => online.returnToLobby()}>
                    Til lobbyen
                  </Button>
                )}
                {!online && (
                  <Button dark onPress={startBotMatch}>
                    Spill igjen
                  </Button>
                )}
                <Button secondary onPress={exitMatch}>
                  {online ? 'Forlat' : 'Tilbake'}
                </Button>
              </ButtonGroup>
            </Card>
          </div>
        )}
      </div>

      <Card className={`${styles.card} ${styles.desktopOnly}`}>
        <Flex justifyContent="space-between" wrap gap="var(--spacing-sm)">
          <ButtonGroup>
            <Button size="small" secondary onPress={() => setShowMoves(true)}>
              {online ? 'Angrep' : 'Pause og se angrep'}
            </Button>
            <Button
              size="small"
              secondary
              onPress={() => {
                setMuted((m) => !m);
                canvasRef.current?.focus();
              }}
            >
              {soundLabel}
            </Button>
            <Button
              size="small"
              secondary
              data-testid="toggle-touch-btn"
              onPress={() => {
                setTouchVisible((v) => !v);
                canvasRef.current?.focus();
              }}
            >
              {touchVisible ? 'Skjul skjermknapper' : 'Vis skjermknapper'}
            </Button>
          </ButtonGroup>
          <Button size="small" secondary onPress={exitMatch}>
            {online ? 'Forlat kampen' : 'Avslutt'}
          </Button>
        </Flex>
        {online && !online.isHost && (
          <span className={styles.meta} data-testid="online-net-status">
            Forsinkelse:{' '}
            {online.pingMs === null ? 'måler...' : `${online.pingMs} ms`}
          </span>
        )}
        <ControlsList />
      </Card>

      <MovesModal
        start={
          (online && hud.players.find((p) => p.uid === online.uid)?.id) ||
          hud.players[0].id
        }
        isOpen={showMoves}
        onOpenChange={setShowMoves}
      />
    </div>
  );
};

export default AbakuaSmash;
