import {
  Button,
  ButtonGroup,
  Card,
  Flex,
  Icon,
  Modal,
} from '@webkom/lego-bricks';
import cx from 'classnames';
import { Backpack, Gavel, LogOut, Palette, Swords, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import styles from './JuleRpg.module.css';
import {
  AuctionPanel,
  CustomizePanel,
  InventoryPanel,
  LooksPicker,
} from './Panels';
import {
  attack,
  createCharacter,
  critChance,
  haste,
  defense,
  loadCharacter,
  maxHp,
  saveCharacter,
} from './character';
import {
  BOSS,
  CLASS_INFO,
  CLASS_NAMES,
  COLORS,
  MAX_LEVEL,
  OVERWORLD,
  RARITY_COLORS,
  SKILLS,
  SLOT_NAMES,
  xpNext,
} from './data';
import { Game } from './game';
import { Relay } from './relay';
import { draw, previewSprite, screenToWorld } from './render';
import type { Character } from './character';
import type { Accessory, Cls, SkillKey, Slot } from './data';
import type { View } from './render';
import type { PointerEvent } from 'react';

type Props = {
  onComplete?: () => void;
};

type Panel = 'inventory' | 'auction' | 'customize' | null;

const KEYS: Record<string, [number, number]> = {
  w: [0, -1],
  arrowup: [0, -1],
  s: [0, 1],
  arrowdown: [0, 1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0],
};

const BOSS_BARS = 10;
const BAR_COLORS = [
  '#d1201b',
  '#e67e22',
  '#f2c94c',
  '#3c9a3c',
  '#1e6fd9',
  '#8e44ad',
];

const SKILL_KEYS: [SkillKey, string][] = [
  ['primary', 'V.klikk'],
  ['secondary', 'H.klikk'],
  ['q', 'Q'],
  ['e', 'E'],
  ['dodge', 'Space'],
];

const Preview = ({
  color,
  accessory,
}: {
  color: string;
  accessory: Accessory;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 96);
    ctx.drawImage(previewSprite(color, accessory), 0, 0, 96, 96);
  }, [color, accessory]);
  return <canvas ref={ref} width={96} height={96} className={styles.preview} />;
};

const CreateCharacter = ({
  onCreate,
}: {
  onCreate: (character: Character) => void;
}) => {
  const [cls, setCls] = useState<Cls>('damage');
  const [color, setColor] = useState(COLORS[0]);
  const [accessory, setAccessory] = useState<Accessory>('scarf');

  return (
    <div className={styles.create}>
      <h3>Lag din Abakua</h3>
      <Preview color={color} accessory={accessory} />
      <LooksPicker
        color={color}
        accessory={accessory}
        onChange={(c, a) => {
          setColor(c);
          setAccessory(a);
        }}
      />
      <div className={styles.classes}>
        {(Object.keys(CLASS_NAMES) as Cls[]).map((key) => (
          <button
            key={key}
            type="button"
            className={cx(styles.classCard, key === cls && styles.selected)}
            onClick={() => setCls(key)}
          >
            <strong>{CLASS_NAMES[key]}</strong>
            <span>{CLASS_INFO[key]}</span>
            <span className={styles.itemMeta}>
              {Object.values(SKILLS[key])
                .map(([name]) => name)
                .join(' · ')}
            </span>
          </button>
        ))}
      </div>
      <Button onPress={() => onCreate(createCharacter(cls, color, accessory))}>
        Start eventyret
      </Button>
    </div>
  );
};

const Joystick = ({ game }: { game: Game }) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const update = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const r = rect.width / 2;
    let dx = (e.clientX - rect.left - r) / r;
    let dy = (e.clientY - rect.top - r) / r;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    game.move = len < 0.2 ? { x: 0, y: 0 } : { x: dx, y: dy };
    setKnob({ x: dx * r * 0.6, y: dy * r * 0.6 });
  };
  const release = () => {
    game.move = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };
  return (
    <div
      className={styles.joystick}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className={styles.knob}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
};

const GameView = ({
  uid,
  name,
  token,
  character,
  onComplete,
}: {
  uid: number;
  name: string;
  token: string;
  character: Character;
  onComplete?: () => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [touch, setTouch] = useState(false);
  const [, setTick] = useState(0);
  const completed = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const relay = new Relay(token);
    const g = new Game(uid, name, character, relay);
    setGame(g);
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    return () => g.destroy();
  }, [uid, name, token, character]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
      if (!game || completed.current) return;
      if (game.raid?.state === 'won') {
        completed.current = true;
        onCompleteRef.current?.();
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [game]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!game || !canvas || !wrap) return;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const width = wrap.clientWidth;
      const height = width < 600 ? width * 1.1 : width * 0.6;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    let frame = 0;
    let last = performance.now() / 1000;
    const loop = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, now - last);
      last = now;
      game.update(dt, now);
      viewRef.current = draw(canvas, game, now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [game]);

  useEffect(() => {
    if (!game) return;
    const held = new Set<string>();
    const syncMove = () => {
      let x = 0;
      let y = 0;
      held.forEach((key) => {
        x += KEYS[key][0];
        y += KEYS[key][1];
      });
      game.move = { x, y };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      const key = e.key.toLowerCase();
      const now = performance.now() / 1000;
      if (KEYS[key]) {
        e.preventDefault();
        held.add(key);
        syncMove();
      } else if (key === ' ') {
        e.preventDefault();
        game.useSkill('dodge', now);
      } else if (key === 'q' || key === 'e') {
        game.useSkill(key, now);
      } else if (key === 'i') {
        setPanel((p) => (p === 'inventory' ? null : 'inventory'));
      } else if (key === 'h') {
        setPanel((p) => (p === 'auction' ? null : 'auction'));
      } else if (key === 'c') {
        setPanel((p) => (p === 'customize' ? null : 'customize'));
      } else if (key === 'r') {
        game.toggleQueue(now);
      } else if (key === 'escape') {
        setPanel(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (held.delete(key)) syncMove();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [game]);

  if (!game) return null;

  const now = performance.now() / 1000;
  const aimAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const point = screenToWorld(
      viewRef.current,
      e.currentTarget,
      e.clientX,
      e.clientY,
    );
    if (point) game.aim = point;
  };
  const pressSkill = (skill: SkillKey, down: boolean) => {
    if (touch) game.autoAim(skill);
    if (skill === 'secondary' && game.c.cls === 'tank') {
      game.block = down;
      return;
    }
    if (skill === 'primary') {
      game.holdPrimary = down;
      return;
    }
    if (down) game.useSkill(skill, performance.now() / 1000);
  };

  const raid = game.raid;
  const boss = raid?.boss;
  const hpMax = maxHp(game.c);
  const queueSize = game.queue.size;

  const queued = game.queuedSince !== null;

  return (
    <div className={styles.game}>
      <Card className={styles.sheet}>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          wrap
          gap="var(--spacing-md)"
        >
          <Flex column gap="var(--spacing-xs)">
            <h4 className={styles.sheetTitle}>
              {name} · {CLASS_NAMES[game.c.cls]} · nivå {game.c.level}
            </h4>
            <span className={styles.itemMeta}>
              Angrep {attack(game.c)} · Forsvar {defense(game.c)} · Liv {hpMax}{' '}
              · Krit {critChance(game.c).toFixed(1)}% · Angrepshastighet +
              {haste(game.c)}% ·{' '}
              <span className={styles.gold}>{game.c.gold} gull</span>
            </span>
            <span className={styles.itemMeta}>
              {raid
                ? 'Raid: Ond Abakua'
                : game.x > OVERWORLD.townX
                  ? 'Juleskogen: andre spillere kan angripe deg'
                  : 'Julebyen: her er du trygg'}
              {!game.connected &&
                (now - game.disconnectedSince > 4
                  ? ' · Ingen kontakt med spillserveren, du spiller alene'
                  : ' · Kobler til…')}
            </span>
          </Flex>
          <ButtonGroup>
            <Button onPress={() => setPanel('inventory')}>
              <Icon iconNode={<Backpack />} size={18} />
              Ryggsekk
            </Button>
            <Button onPress={() => setPanel('auction')}>
              <Icon iconNode={<Gavel />} size={18} />
              Auksjonshus
            </Button>
            <Button onPress={() => setPanel('customize')}>
              <Icon iconNode={<Palette />} size={18} />
              Tilpass
            </Button>
            {raid ? (
              <Button danger onPress={() => game.leaveRaid()}>
                <Icon iconNode={<LogOut />} size={18} />
                Forlat raid
              </Button>
            ) : (
              <>
                <Button
                  secondary={queued}
                  onPress={() => game.toggleQueue(performance.now() / 1000)}
                >
                  <Icon iconNode={<Swords />} size={18} />
                  {queued
                    ? `I kø (${queueSize}/4), trykk for å gå ut`
                    : 'Raid-kø'}
                </Button>
                <Button
                  onPress={() => game.startSolo(performance.now() / 1000)}
                >
                  <Icon iconNode={<User />} size={18} />
                  Start raid alene
                </Button>
              </>
            )}
          </ButtonGroup>
        </Flex>
        <ul className={styles.gearList} aria-label="Utstyr">
          {(Object.keys(game.c.equipment) as Slot[]).map((slot) => {
            const item = game.c.equipment[slot];
            return (
              <li key={slot}>
                <span className={styles.itemMeta}>{SLOT_NAMES[slot]}</span>
                <strong
                  style={{
                    color: item ? RARITY_COLORS[item.rarity] : undefined,
                  }}
                >
                  {item?.name ?? 'Ingenting'}
                </strong>
              </li>
            );
          })}
        </ul>
      </Card>

      <div ref={wrapRef} className={styles.stage}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse') aimAt(e);
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') return;
            aimAt(e);
            pressSkill(e.button === 2 ? 'secondary' : 'primary', true);
          }}
          onPointerUp={(e) => {
            if (e.pointerType !== 'mouse') return;
            pressSkill(e.button === 2 ? 'secondary' : 'primary', false);
          }}
          onPointerLeave={() => {
            game.holdPrimary = false;
            game.block = false;
          }}
          onContextMenu={(e) => e.preventDefault()}
        />

        <div className={styles.hudTop}>
          <div className={styles.card}>
            <div className={styles.bar}>
              <div
                className={styles.hpFill}
                style={{ width: `${(game.hp / hpMax) * 100}%` }}
              />
              <span>
                {Math.ceil(game.hp)} / {hpMax}
              </span>
            </div>
            <div className={cx(styles.bar, styles.thin)}>
              <div
                className={styles.xpFill}
                style={{
                  width:
                    game.c.level >= MAX_LEVEL
                      ? '100%'
                      : `${(game.c.xp / xpNext(game.c.level)) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>

        {raid &&
          boss &&
          (() => {
            const perBar = boss.maxHp / BOSS_BARS;
            const barsLeft = Math.max(0, Math.ceil(boss.hp / perBar));
            const fill = barsLeft
              ? (boss.hp - (barsLeft - 1) * perBar) / perBar
              : 0;
            const color =
              BAR_COLORS[
                (barsLeft - 1 + BAR_COLORS.length) % BAR_COLORS.length
              ];
            const under =
              barsLeft > 1
                ? BAR_COLORS[(barsLeft - 2) % BAR_COLORS.length]
                : '#1a1a1a';
            return (
              <div className={styles.bossFrame}>
                <div className={styles.bossTitle}>
                  <strong>{BOSS.name}</strong>
                  <span>Nivå {BOSS.level}</span>
                </div>
                <div className={styles.bossBar} style={{ background: under }}>
                  <div
                    className={styles.bossFill}
                    style={{ width: `${fill * 100}%`, background: color }}
                  />
                  <span className={styles.bossHp}>
                    {Math.ceil(boss.hp).toLocaleString('nb-NO')} /{' '}
                    {boss.maxHp.toLocaleString('nb-NO')}
                  </span>
                  <span className={styles.bossCount}>×{barsLeft}</span>
                </div>
                <div className={styles.bossStatus}>
                  {raid.state === 'countdown' &&
                    `Starter om ${Math.max(0, Math.ceil(raid.countdownUntil - now))} s`}
                  {boss.mechanic &&
                    `Stå i sirklene! ${Math.max(0, Math.ceil(boss.mechanic.until - now))} s`}
                  {raid.state === 'fight' &&
                    !boss.mechanic &&
                    `Tid igjen: ${Math.max(0, Math.ceil(BOSS.timeLimit - (now - raid.started)))} s`}
                </div>
              </div>
            );
          })()}
        {game.shout && <div className={styles.shout}>{game.shout.text}</div>}
        <div className={styles.toasts}>
          {game.toasts.map((toast) => (
            <div
              key={toast.text + toast.until}
              className={styles.toast}
              style={{
                borderColor: toast.rarity
                  ? RARITY_COLORS[toast.rarity]
                  : '#f2c94c',
                color: toast.rarity ? RARITY_COLORS[toast.rarity] : '#f2c94c',
              }}
            >
              {toast.text}
            </div>
          ))}
        </div>
        {game.dead && !raid && (
          <div className={styles.shout}>
            Du står opp igjen om {Math.max(0, Math.ceil(game.respawnAt - now))}{' '}
            s
          </div>
        )}

        <ul className={styles.log}>
          {game.log.map((entry) => (
            <li key={entry.at + entry.text}>{entry.text}</li>
          ))}
        </ul>

        {touch && <Joystick game={game} />}
        <div className={styles.skills}>
          {SKILL_KEYS.map(([skill, key]) => {
            const left = Math.max(0, (game.cds[skill] ?? 0) - now);
            const label =
              skill === 'dodge'
                ? 'Unnvik'
                : SKILLS[game.c.cls][skill as Exclude<SkillKey, 'dodge'>][0];
            return (
              <button
                key={skill}
                type="button"
                className={cx(styles.skill, left > 0 && styles.cooling)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  pressSkill(skill, true);
                }}
                onPointerUp={() => pressSkill(skill, false)}
                onPointerLeave={() => pressSkill(skill, false)}
              >
                <span>{label}</span>
                {!touch && <kbd>{key}</kbd>}
                {left > 0 && <em>{left.toFixed(1)}</em>}
              </button>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={panel !== null}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title={
          panel === 'inventory'
            ? 'Ryggsekk'
            : panel === 'auction'
              ? 'Auksjonshus'
              : 'Tilpass Abakua'
        }
      >
        {panel === 'inventory' && <InventoryPanel game={game} />}
        {panel === 'auction' && <AuctionPanel game={game} />}
        {panel === 'customize' && <CustomizePanel game={game} />}
      </Modal>

      {!touch && (
        <p className={styles.help}>
          WASD for å gå, musen sikter. Unnvik røde soner med Space. Snarveier: I
          ryggsekk, H auksjonshus, C tilpass, R raid-kø. I Juleskogen kan andre
          spillere angripe deg, og taper du mister du litt gull og en ting fra
          ryggsekken. Julebyen er trygg.
        </p>
      )}
    </div>
  );
};

const JuleRpg = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = Number(currentUser?.id);
  const [character, setCharacter] = useState<Character | null | undefined>(
    undefined,
  );

  useEffect(() => {
    if (uid) setCharacter(loadCharacter(uid));
  }, [uid]);

  if (!currentUser || !token) return <p>Logg inn for å spille Julerpg.</p>;
  if (character === undefined) return null;
  if (!character) {
    return (
      <CreateCharacter
        onCreate={(created) => {
          saveCharacter(uid, created);
          setCharacter(created);
        }}
      />
    );
  }
  return (
    <GameView
      uid={uid}
      name={currentUser.username}
      token={token}
      character={character}
      onComplete={onComplete}
    />
  );
};

export default JuleRpg;
