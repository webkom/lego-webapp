import {
  Button,
  ConfirmModal,
  Icon,
  Modal,
  Tooltip,
} from '@webkom/lego-bricks';
import cx from 'classnames';
import {
  Backpack,
  ChevronUp,
  CircleHelp,
  Coins,
  Crown,
  Keyboard,
  MessageSquare,
  Move,
  Shield,
  Smartphone,
  Sparkles,
  Sword,
  Wind,
  Gavel,
  Hourglass,
  GitFork,
  Lock,
  Pencil,
  Plus,
  Skull,
  Star,
  LogOut,
  Map as MapIcon,
  Newspaper,
  Maximize,
  Minimize,
  Palette,
  Store,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '~/redux/hooks';
import { useCurrentUser } from '~/redux/slices/auth';
import { screenToWorld } from '../engine/camera';
import { getMove, isMoveKey, runLoop } from '../engine/loop';
import { Relay } from '../engine/relay';
import styles from './JuleRpg.module.css';
import {
  AuctionPanel,
  ChatBox,
  ClassIcon,
  CustomizePanel,
  HelpPanel,
  InventoryPanel,
  LeaderboardPanel,
  LooksPicker,
  Minimap,
  PartyPanel,
  RaidMap,
  RaidsPanel,
  PatchNotesPanel,
  ArenaPanel,
  RenamePanel,
  BankPanel,
  InspectPanel,
  ShopPanel,
  WorldMap,
} from './Panels';
import { ItemSprite, PxIcon } from './PixelIcon';
import { Splash } from './Splash';
import { TalentTree } from './TalentTree';
import {
  activate,
  createCharacter,
  gearScore,
  looksOf,
  maxHp,
  normalizeCharacter,
  roster,
} from './character';
import {
  BLOCK_ENERGY,
  BLOCK_MIN_START,
  CLASS_COLORS,
  CLASS_WEAPON,
  CLASS_NAMES,
  DEFAULT_LOOKS,
  NAME_MAX,
  DRAGONS,
  MAX_COMBO,
  MAX_LEVEL,
  HARD,
  HJORT,
  pathOf,
  VILLMARK_RACE,
  RAID_DEFS,
  TROLL,
  RARITY_COLORS,
  ULT_LEVEL,
  ULT_MIN_COMBO,
  cleanName,
  VILLAGERS,
  isShopRole,
  isDragonRaid,
  makeWeapon,
  xpNext,
} from './data';
import { Game, partyGroups, rageFrom } from './game';
import { PATCH_NOTES } from './patchNotes';
import { isCoreIcon } from './pixelIcons';
import { draw, drawSelectScene, previewSprite } from './render';
import type { Character } from './character';
import type {
  BaseSkill,
  Cls,
  Item,
  Looks,
  RaidKind,
  SkillKey,
  VillagerRole,
} from './data';
import type { ChatLine, DebuffView, LeaderboardEntry } from './game';
import type { CoreIcon } from './pixelIcons';
import type { View } from './render';
import type { LucideIcon } from 'lucide-react';
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent,
  ReactNode,
} from 'react';

type Props = {
  onComplete?: () => void;
};

type Panel =
  | 'inventory'
  | 'auction'
  | 'customize'
  | 'party'
  | 'raids'
  | 'help'
  | 'map'
  | 'shop'
  | 'talents'
  | 'leaderboard'
  | 'arena'
  | 'rename'
  | 'bank'
  | 'inspect'
  | 'patch'
  | null;

const villagerPanel = (role: VillagerRole): Panel =>
  role === 'names'
    ? 'rename'
    : role === 'bank'
      ? 'bank'
      : role === 'arena'
        ? 'arena'
        : 'raids';

const MENU: [Exclude<Panel, null>, LucideIcon, string, string][] = [
  ['inventory', Backpack, 'Ryggsekk', 'I'],
  ['shop', Store, 'Handel', 'B'],
  ['auction', Gavel, 'Auksjonshus', 'U'],
  ['party', Users, 'Gruppe', 'G'],
  ['raids', Swords, 'Raids', 'H'],
  ['arena', Sword, 'Arena', 'P'],
  ['leaderboard', Trophy, 'Toppliste', 'V'],
  ['customize', Palette, 'Min karakter', 'C'],
  ['help', CircleHelp, 'Hjelp', '?'],
];

const CONTROLS: { keys: string; what: string; icon: ReactNode }[] = [
  { keys: 'WASD', what: 'Gå', icon: <Move /> },
  { keys: 'Venstreklikk', what: 'Angrep', icon: <Sword /> },
  { keys: 'Høyreklikk', what: 'Spesial / blokk', icon: <Shield /> },
  { keys: 'Q / E', what: 'Evner', icon: <Sparkles /> },
  { keys: 'R', what: 'Sterkeste evne', icon: <Star /> },
  { keys: '1 / 2 / 3', what: 'Evner fra talenttreet', icon: <Sparkles /> },
  { keys: 'Mellomrom', what: 'Unnvik', icon: <Wind /> },
  { keys: 'J / K', what: 'Tastatur', icon: <Keyboard /> },
  { keys: 'Enter', what: 'Chat', icon: <MessageSquare /> },
];

const FimbulHud = ({ game, now }: { game: Game; now: number }) => {
  const raid = game.raid;
  const f = raid?.fimbul;
  if (!raid || !f) return null;
  const def = RAID_DEFS[raid.kind];
  const dragons = raid.adds.filter(
    (add) => add.variant === 'dragon' && !add.dead,
  );
  const seals = raid.adds.filter((add) => add.variant === 'seal' && !add.dead);
  const boss = raid.boss;
  const bossFill = boss.maxHp
    ? Math.max(0, Math.min(1, boss.hp / boss.maxHp))
    : 0;
  return (
    <div className={styles.bossFrame}>
      <div className={styles.bossTitle}>
        <strong>{def.name}</strong>
        <span>
          Nivå {def.level} ·{' '}
          {f.phase === 'dragons'
            ? `Fase 1 · ${Math.min(4, f.killed.length)}/4 drager`
            : 'Fase 2'}
        </span>
      </div>
      {f.phase === 'dragons' ? (
        <div className={styles.dragonBars}>
          {dragons.map((dragon) => {
            const pct = Math.max(
              0,
              Math.min(100, (dragon.hp / dragon.maxHp) * 100),
            );
            const art = DRAGONS[dragon.dragon ?? 'frost'];
            return (
              <div key={dragon.id} className={styles.dragonBar}>
                <span className={styles.dragonName}>
                  <span>{dragon.displayName}</span>
                  <span>
                    {Math.ceil(dragon.hp).toLocaleString('nb-NO')} /{' '}
                    {dragon.maxHp.toLocaleString('nb-NO')}
                  </span>
                </span>
                <div
                  className={styles.dragonHp}
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${art.wing}, ${art.accent})`,
                  }}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.bossBar} style={{ background: '#1a1a1a' }}>
          <div
            className={styles.bossFill}
            style={{
              width: `${bossFill * 100}%`,
              background: f.finalStorm ? '#ff4d6d' : '#7fd8ff',
            }}
          />
          <span className={styles.bossHp}>
            {Math.ceil(boss.hp).toLocaleString('nb-NO')} /{' '}
            {boss.maxHp.toLocaleString('nb-NO')}
          </span>
        </div>
      )}
      <div
        className={cx(styles.fimbulMeter, f.meter >= 75 && styles.fimbulDanger)}
      >
        <div
          className={styles.fimbulFill}
          style={{ width: `${Math.max(0, Math.min(100, f.meter))}%` }}
        />
        <span>
          Vinterkraft {Math.round(f.meter)}%
          {f.meter >= 90 ? ' – gruppen slukes ved 100%!' : ''}
        </span>
      </div>
      <div className={styles.bossStatus}>
        {raid.state === 'countdown' &&
          `Starter om ${Math.max(0, Math.ceil(raid.countdownUntil - now))} s`}
        {raid.state === 'fight' && f.meter >= 75 && (
          <span className={styles.warning}>
            {f.meter >= 90
              ? 'Vinterkraften koker! 100% sluker hele gruppen!'
              : 'Vinterkraften er høy – fullfør mekanikken!'}
          </span>
        )}
        {raid.state === 'fight' && f.phase === 'dragons' && (
          <>
            {f.ice && (
              <span className={styles.warning}>
                En alliert er fanget! Gå inn i sirkelen!
              </span>
            )}
            {f.ember && (
              <span className={styles.warning}>
                Plukk opp gløden og bær den til midten!
              </span>
            )}
            {f.tethers.length > 0 && (
              <span className={styles.warning}>Hold dere nær partneren!</span>
            )}
            {f.runes.length > 0 && (
              <span className={styles.warning}>
                Stå på alle runene samtidig!
              </span>
            )}
          </>
        )}
        {raid.state === 'fight' && f.phase === 'merge' && (
          <>
            {seals.length > 0 && f.heartUntil > now && (
              <span className={styles.warning}>
                Dragen er sårbar! Angrip! {Math.ceil(f.heartUntil - now)} s
              </span>
            )}
            {seals.length > 0 && f.heartUntil <= now && (
              <span>Bryt seglene! {seals.length} igjen</span>
            )}
            {seals.length === 0 && (
              <span className={styles.warning}>Vinterdragen er sårbar!</span>
            )}
            {f.breathUntil > now && (
              <span className={styles.warning}>
                Vinterånde! Gjem dere! {Math.ceil(f.breathUntil - now)} s
              </span>
            )}
            {f.finalStorm && (
              <span className={styles.warning}>VINTERSTORM!</span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const memberClass = (game: Game, id: number): Cls | undefined =>
  id === game.uid
    ? game.c.cls
    : (game.party?.members.find((m) => m.id === id)?.cls ??
      game.remotes.get(id)?.cls);

const memberName = (game: Game, id: number) =>
  id === game.uid
    ? 'Deg'
    : (game.party?.members.find((m) => m.id === id)?.name ??
      game.remotes.get(id)?.name ??
      'Spiller');

const DpsMeter = ({ game, now }: { game: Game; now: number }) => {
  const raid = game.raid;
  const bam = raid ? null : game.bamFight;
  const source = raid
    ? { damage: raid.damage, started: raid.started }
    : bam
      ? { damage: bam.damage ?? {}, started: bam.engagedAt ?? now }
      : null;
  if (!source) return null;
  const elapsed = Math.max(1, now - source.started);
  const entries = Object.entries(source.damage)
    .map(([id, damage]) => ({ id: Number(id), damage }))
    .sort((a, b) => b.damage - a.damage);
  const total = entries.reduce((sum, entry) => sum + entry.damage, 0) || 1;
  const top = entries[0]?.damage || 1;
  const shown = entries.filter(
    (entry, i) => i < DPS_ROWS || entry.id === game.uid,
  );
  return (
    <div className={styles.dpsMeter}>
      <div className={styles.dpsHead}>
        <strong>{bam ? `DPS · ${bam.bam?.name}` : 'DPS'}</strong>
        <span>
          {Math.floor(elapsed / 60)}:
          {String(Math.floor(elapsed % 60)).padStart(2, '0')}
        </span>
      </div>
      {entries.length === 0 && (
        <span className={styles.dpsEmpty}>Ingen skade ennå</span>
      )}
      {shown.map((entry) => {
        const cls = memberClass(game, entry.id);
        return (
          <div
            key={entry.id}
            className={cx(styles.dpsRow, entry.id === game.uid && styles.dpsMe)}
          >
            <div
              className={styles.dpsFill}
              style={{
                width: `${(entry.damage / top) * 100}%`,
                background: cls ? CLASS_COLORS[cls] : '#607d8b',
              }}
            />
            {cls && <ClassIcon cls={cls} />}
            <span className={styles.dpsName}>{memberName(game, entry.id)}</span>
            <strong>
              {Math.round(entry.damage / elapsed).toLocaleString('nb-NO')}
            </strong>
            <em>{Math.round((entry.damage / total) * 100)}%</em>
          </div>
        );
      })}
    </div>
  );
};

const raidParty = (game: Game) => {
  const raid = game.raid;
  if (!raid?.hjort) return game.party;
  return {
    leader: game.party?.leader ?? raid.host,
    members: raid.members.map((id) => ({
      id,
      name:
        id === game.uid ? game.name : (game.remotes.get(id)?.name ?? 'Spiller'),
      cls:
        id === game.uid
          ? game.c.cls
          : (game.remotes.get(id)?.cls ?? ('damage' as const)),
    })),
  };
};

const PartyFrames = ({ game, now }: { game: Game; now: number }) => {
  const party = raidParty(game);
  if (!party) return null;
  const aurora = Boolean(game.raid?.hjort || game.raid?.hm);
  const raidSize = party.members.length > 6;
  const groups = raidSize
    ? partyGroups(party.members)
    : [party.members.filter((m) => m.id !== game.uid)];
  if (!groups[0].length) return null;
  const mine = game.groupIds;
  return (
    <div
      className={cx(
        styles.partyFrames,
        raidSize && styles.raidFrames,
        aurora && styles.auroraFrames,
      )}
    >
      {groups.map((group, i) => (
        <div
          key={i}
          className={cx(
            styles.frameGroup,
            raidSize &&
              group.some((m) => mine.includes(m.id)) &&
              styles.myGroup,
          )}
        >
          {raidSize && (
            <span className={styles.groupLabel}>Gruppe {i + 1}</span>
          )}
          {group.map((member) => {
            const self = member.id === game.uid;
            const remote = game.remotes.get(member.id);
            const away = !self && (!remote || remote.zone !== game.zone);
            const dead = self ? game.dead : Boolean(remote?.dead);
            const hp = self ? game.hp : (remote?.hp ?? 0);
            const max = self ? game.maxHp : (remote?.maxHp ?? 1);
            const frac = away || dead ? 0 : Math.max(0, Math.min(1, hp / max));
            const debuffs = away ? [] : game.playerDebuffs(member.id, now);
            return (
              <div
                key={member.id}
                className={cx(styles.frame, (away || dead) && styles.away)}
              >
                <div className={styles.frameTop}>
                  {dead ? <Skull size={11} /> : <ClassIcon cls={member.cls} />}
                  <span className={styles.frameName}>
                    {self ? 'Deg' : member.name}
                  </span>
                  {(self ? game.c.level : remote?.lvl) !== undefined && (
                    <span className={styles.frameGear}>
                      <ChevronUp size={10} />
                      {self ? game.c.level : remote?.lvl}
                    </span>
                  )}
                  {(self ? gearScore(game.c) : remote?.gl) !== undefined && (
                    <span className={styles.frameGear}>
                      <Shield size={10} />
                      {self ? gearScore(game.c) : remote?.gl}
                    </span>
                  )}
                  {party.leader === member.id && (
                    <Crown size={10} className={styles.frameLeader} />
                  )}
                  {!raidSize && !away && !dead && (
                    <span className={styles.framePct}>
                      {Math.round(frac * 100)}%
                    </span>
                  )}
                </div>
                <div className={styles.frameBar}>
                  <div
                    className={styles.frameFill}
                    style={{
                      width: `${frac * 100}%`,
                      background:
                        frac < 0.3
                          ? '#e53935'
                          : frac < 0.6
                            ? '#f2c94c'
                            : '#43a047',
                    }}
                  />
                </div>
                {debuffs.length > 0 && (
                  <div className={styles.frameAura}>
                    {debuffs.map((debuff) => (
                      <span
                        key={debuff.key}
                        className={styles.frameDebuff}
                        title={`${debuff.label}: ${debuff.tip}`}
                      >
                        <DebuffIcon debuff={debuff} size={14} />
                        {(debuff.stacks ?? 0) > 1 && <b>{debuff.stacks}</b>}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const DebuffIcon = ({ debuff, size }: { debuff: DebuffView; size: number }) =>
  debuff.icon ? (
    <PxIcon core={debuff.icon} size={size} />
  ) : (
    <i
      className={styles.debuffDot}
      style={{ background: debuff.color, width: size, height: size }}
    />
  );

/** Your own debuffs over the skill bar, each saying what to do */
const DebuffBar = ({ game, now }: { game: Game; now: number }) => {
  const debuffs = game.playerDebuffs(game.uid, now);
  const channel = (game.raid?.hjort?.channelUntil ?? 0) > now;
  if (!debuffs.length && !channel) return null;
  return (
    <div className={styles.debuffBar}>
      {debuffs.map((debuff) => (
        <Tooltip
          key={debuff.key}
          content={`${debuff.label}: ${debuff.tip}`}
          containerClassName={styles.tipLayer}
        >
          <span className={styles.debuff} style={{ borderColor: debuff.color }}>
            <DebuffIcon debuff={debuff} size={26} />
            {(debuff.stacks ?? 0) > 1 && <b>{debuff.stacks}</b>}
            {debuff.left !== undefined && debuff.left > 0 && (
              <em>{Math.ceil(debuff.left)}</em>
            )}
            <span>{debuff.label}</span>
          </span>
        </Tooltip>
      ))}
      {channel && <span className={styles.debuffNote}>Nordlys!</span>}
    </div>
  );
};

/** Prompts and progress for the things to do in Villmarka */
const VillmarkHints = ({
  game,
  now,
  hidden,
}: {
  game: Game;
  now: number;
  hidden: boolean;
}) => {
  if (hidden) return null;
  const ore = game.nearbyOre;
  const race = game.race;
  return (
    <>
      {race && (
        <div className={styles.hmFloat}>
          <strong>Villmarksløpet {(now - race.started).toFixed(1)} s</strong>
          <span>
            Sjekkpunkt {race.next + 1}/{VILLMARK_RACE.checkpoints.length}
          </span>
        </div>
      )}
      {game.mining ? (
        <span className={styles.villagerHint}>
          Hogger Stjernemalm… {game.miningLeft.toFixed(1)} s
        </span>
      ) : ore ? (
        <button
          type="button"
          className={styles.villagerHint}
          disabled={ore.wait > 0}
          onClick={() => game.mineOre(ore.i)}
        >
          {ore.wait > 0 ? (
            `Steinen er tom. Prøv igjen om ${Math.ceil(ore.wait)} s`
          ) : (
            <>
              Trykk <kbd>B</kbd> for å hogge Stjernemalm
            </>
          )}
        </button>
      ) : game.nearbyRaceStart ? (
        <button
          type="button"
          className={styles.villagerHint}
          onClick={() => game.startRace()}
        >
          Trykk <kbd>B</kbd> for å starte Villmarksløpet
        </button>
      ) : game.resting > 0 ? (
        <span className={styles.villagerHint}>
          Varmer deg ved bålet… {Math.round(game.resting * 100)} %
        </span>
      ) : null}
    </>
  );
};

/** Tindeørnen's temperature: Glød pushes it up, Frost pulls it down */
const TempBar = ({ game, now }: { game: Game; now: number }) => {
  const raid = game.raid;
  const r = raid?.hm?.redet;
  if (!raid || !r || raid.hm?.room !== 'main') return null;
  const ft = now - raid.started;
  const alive = game.raidPlayers.filter((p) => !p.dead);
  const glod = alive.filter((p) => game.elementOf(p.id) === 'glod').length;
  const frost = alive.filter((p) => game.elementOf(p.id) === 'frost').length;
  return (
    <div className={styles.tempWrap}>
      <div className={cx(styles.tempBar, r.edgeAt > 0 && styles.tempEdge)}>
        <i style={{ left: `${r.temp}%` }} />
      </div>
      <div className={styles.tempInfo}>
        <span style={{ color: '#7fd8ff' }}>Frost {frost}</span>
        <strong>
          Temperatur {Math.round(r.temp)}
          {glod !== frost &&
            ` (${glod > frost ? '+' : '−'}${Math.abs(glod - frost)}/s)`}
        </strong>
        <span style={{ color: '#ff7043' }}>Glød {glod}</span>
      </div>
      <div className={styles.tempInfo}>
        {r.hardened > 0 && <span>Herdet ×{r.hardened}</span>}
        {ft < r.rageUntil && <span className={styles.warning}>Rasende</span>}
        {ft < r.wrathUntil && (
          <span className={styles.warning}>+50 % skade</span>
        )}
        {r.phase === 'collapse' && (
          <span className={styles.warning}>
            Sammenbrudd {Math.max(0, Math.ceil(r.collapseAt - ft))} s
          </span>
        )}
      </div>
    </div>
  );
};

/** Hard mode health lock, deadline and enrage timer, under the boss bar */
const HmStatus = ({ game, now }: { game: Game; now: number }) => {
  const raid = game.raid;
  const hm = raid?.hm;
  if (!raid || !hm || raid.state !== 'fight') return null;
  const ft = now - raid.started;
  const limit = RAID_DEFS[raid.kind].hard?.timeLimit ?? 0;
  const from = rageFrom(raid);
  const rageIn = from === undefined ? undefined : from + limit - ft;
  return (
    <>
      {hm.room === 'mini' && <span>Forrommet</span>}
      {hm.room === 'main' && ft < hm.pauseUntil && (
        <span>Neste rom om {Math.ceil(hm.pauseUntil - ft)} s</span>
      )}
      {hm.floor > 0 && (
        <span className={styles.warning}>
          Låst ved {Math.round(hm.floor * 100)} %: løs mekanikken!
        </span>
      )}
      {hm.wipeAt > 0 && (
        <span className={styles.warning}>
          Frist: {Math.max(0, Math.ceil(hm.wipeAt - ft))} s
        </span>
      )}
      {hm.room === 'main' &&
        ft >= hm.pauseUntil &&
        (hm.berserk > 0 ? (
          <span className={styles.warning}>
            Raseri ×{hm.berserk}: bossen gjør +
            {Math.round(hm.berserk * HARD.berserkStep * 100)} % skade
          </span>
        ) : (
          rageIn !== undefined && (
            <span>
              Bossen blir sterkere om {Math.floor(rageIn / 60)}:
              {String(Math.max(0, Math.floor(rageIn % 60))).padStart(2, '0')}
            </span>
          )
        ))}
    </>
  );
};

const BOSS_BARS = 10;
const DPS_ROWS = 8;
const BAR_COLORS = [
  '#d1201b',
  '#e67e22',
  '#f2c94c',
  '#3c9a3c',
  '#1e6fd9',
  '#8e44ad',
];

const SKILL_KEYS: [SkillKey, string, string][] = [
  ['primary', 'VK', 'venstreklikk'],
  ['secondary', 'HK', 'høyreklikk'],
  ['q', 'Q', 'Q'],
  ['e', 'E', 'E'],
  ['ult', 'R', 'R'],
  ['s1', '1', '1'],
  ['s2', '2', '2'],
  ['s3', '3', '3'],
  ['dodge', 'Space', 'mellomrom'],
];

const SKILL_ICONS: Record<Cls, Record<BaseSkill, CoreIcon>> = {
  damage: {
    primary: 'hugg',
    secondary: 'motangrep',
    q: 'stormlop',
    e: 'bakhold',
    ult: 'sverdstorm',
  },
  tank: {
    primary: 'skjoldslag',
    secondary: 'blokk',
    q: 'han',
    e: 'skjoldstot',
    ult: 'vern',
  },
  healer: {
    primary: 'isbolt',
    secondary: 'frostring',
    q: 'velsignelse',
    e: 'gjenoppliv',
    ult: 'lysand',
  },
};

/** Tooltips pop up on stray taps on phones, so touch skips them */
const Hint = ({
  touch,
  content,
  children,
}: {
  touch: boolean;
  content: ReactNode;
  children: ReactNode;
}) => (touch ? children : <Tooltip content={content}>{children}</Tooltip>);

const PAD_X = 64;
const PAD_Y = 62;
/** Touch layout: [angle in degrees, distance] from the attack button */
const PAD: Record<string, [number, number]> = {
  primary: [0, 0],
  dodge: [180, 138],
  secondary: [157.5, 138],
  q: [135, 138],
  e: [112.5, 138],
  ult: [90, 138],
  s1: [172, 214],
  s2: [148, 214],
  s3: [124, 214],
};

const padStyle = (slot: string): CSSProperties => {
  const [deg, r] = PAD[slot];
  const a = (deg * Math.PI) / 180;
  return {
    right: PAD_X - Math.cos(a) * r,
    bottom: PAD_Y + Math.sin(a) * r,
  };
};

const IDLE_KICK = 60;
const IDLE_WARN = 15;

const LeaveRaid = ({ game, flat }: { game: Game; flat?: boolean }) => (
  <ConfirmModal
    title="Forlate raidet?"
    message="Du kommer ikke tilbake til denne raiden."
    confirmText="Forlat raid"
    onConfirm={() => game.leaveRaid()}
  >
    {({ openConfirmModal }) => (
      <Button flat={flat} danger onPress={openConfirmModal}>
        <Icon iconNode={<LogOut />} size={18} />
        Forlat raid
      </Button>
    )}
  </ConfirmModal>
);

const Preview = ({ looks }: { looks: Looks }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 96);
    ctx.drawImage(previewSprite(looks), 0, 0, 96, 96);
  }, [looks]);
  return <canvas ref={ref} width={96} height={96} className={styles.preview} />;
};

const clockTime = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const SkillTip = ({
  name,
  keyName,
  info,
  locked,
}: {
  name: string;
  keyName: string;
  info: { text: string; stats: [string, string][] };
  locked: boolean;
}) => (
  <div className={styles.skillTip}>
    <strong>
      {name} <kbd className={styles.skillTipKey}>{keyName}</kbd>
    </strong>
    {locked && (
      <span className={styles.bagFull}>Låses opp på nivå {ULT_LEVEL}</span>
    )}
    <p>{info.text}</p>
    <dl>
      {info.stats.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const CLASS_PICKS = Object.fromEntries(
  (Object.keys(CLASS_NAMES) as Cls[]).map((cls) => [
    cls,
    makeWeapon(CLASS_WEAPON[cls], 'epic'),
  ]),
) as Record<Cls, Item>;

const CLASS_ROLES: Record<Cls, string> = {
  damage: 'Skade',
  tank: 'Forsvar',
  healer: 'Støtte',
};

const CreateCharacter = ({
  defaultName,
  onCreate,
  fixedCls,
  onBack,
}: {
  defaultName: string;
  onCreate: (character: Character) => void;
  fixedCls?: Cls;
  onBack?: () => void;
}) => {
  const [cls, setCls] = useState<Cls>(fixedCls ?? 'damage');
  const [looks, setLooks] = useState<Looks>(DEFAULT_LOOKS);
  const [name, setName] = useState(cleanName(defaultName));

  return (
    <div className={styles.create}>
      <h3>Lag din abaku</h3>
      {!fixedCls && (
        <p className={styles.createHint}>
          Når du har laget abakuen din, er luken godkjent!
        </p>
      )}
      <Preview looks={looks} />
      <label className={styles.nameField}>
        <input
          className={styles.nameInput}
          value={name}
          maxLength={NAME_MAX}
          placeholder="Navn på helten"
          aria-label="Navn på helten"
          onChange={(e) => setName(e.target.value)}
        />
        <Pencil size={14} aria-hidden />
      </label>
      <LooksPicker looks={looks} onChange={setLooks} />
      <div className={styles.classes}>
        {(Object.keys(CLASS_NAMES) as Cls[])
          .filter((key) => !fixedCls || key === fixedCls)
          .map((key) => (
            <button
              key={key}
              type="button"
              className={styles.classCard}
              style={{ '--class': CLASS_COLORS[key] } as CSSProperties}
              onClick={() => setCls(key)}
              aria-pressed={key === cls}
            >
              <span className={styles.classArt}>
                <ItemSprite item={CLASS_PICKS[key]} size={56} />
              </span>
              <strong>{CLASS_NAMES[key]}</strong>
              <span className={styles.classRole}>{CLASS_ROLES[key]}</span>
            </button>
          ))}
      </div>
      <Button
        onPress={() =>
          onCreate(createCharacter(cls, looks, cleanName(name) || undefined))
        }
      >
        Start eventyret
      </Button>
      {onBack && (
        <Button flat onPress={onBack}>
          Tilbake
        </Button>
      )}
    </div>
  );
};

const SLOTS: Cls[] = ['damage', 'tank', 'healer'];

const SelectScene = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const paint = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      drawSelectScene(canvas);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={ref} className={styles.selectScene} aria-hidden />;
};

const CharacterSelect = ({
  list,
  fallbackName,
  onPick,
  onCreate,
}: {
  list: Character[];
  fallbackName: string;
  onPick: (index: number) => void;
  onCreate: (cls: Cls) => void;
}) => (
  <div className={styles.select}>
    <SelectScene />
    <div className={styles.selectList}>
      <strong>Karakterer</strong>
      {list.map((c, i) => (
        <button key={c.cls} type="button" onClick={() => onPick(i)}>
          <ClassIcon cls={c.cls} size={14} />
          <span>Nv {c.level}</span>
          {c.name ?? fallbackName}
        </button>
      ))}
      <span className={styles.selectFree}>
        {SLOTS.length - list.length} ledige plasser
      </span>
    </div>
    <div className={styles.podiums}>
      {SLOTS.map((cls) => {
        const index = list.findIndex((c) => c.cls === cls);
        const c = list[index];
        return (
          <button
            key={cls}
            type="button"
            className={cx(styles.podium, !c && styles.podiumEmpty)}
            style={{ '--class': CLASS_COLORS[cls] } as CSSProperties}
            onClick={() => (c ? onPick(index) : onCreate(cls))}
          >
            <span className={styles.podiumHero}>
              {c ? <Preview looks={looksOf(c)} /> : <Plus size={56} />}
            </span>
            <span className={styles.podiumStone} />
            <strong>
              {c ? (c.name ?? fallbackName) : `Ny ${CLASS_NAMES[cls]}`}
            </strong>
            <span>
              {c ? `Nv ${c.level} · ${CLASS_NAMES[cls]}` : CLASS_ROLES[cls]}
            </span>
          </button>
        );
      })}
    </div>
  </div>
);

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
  relay,
  character,
  chatHistory,
  leaderboard,
  onDelete,
  onIdle,
  onSwitch,
}: {
  uid: number;
  name: string;
  relay: Relay;
  character: Character;
  chatHistory: ChatLine[];
  leaderboard: LeaderboardEntry[];
  onDelete: (next: Character | null, chat: ChatLine[]) => void;
  onIdle: () => void;
  onSwitch: (chat: ChatLine[]) => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chatRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [shopVillager, setShopVillager] = useState<string | null>(null);
  const [lbKind, setLbKind] = useState<RaidKind>('abakua');
  const [touch, setTouch] = useState(false);
  const [full, setFull] = useState(false);
  const fullRef = useRef(false);
  fullRef.current = full;
  const [, setTick] = useState(0);
  const shiftHeld = useRef(false);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const lastInput = useRef(performance.now() / 1000);

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFull = () => {
    if (full) {
      if (document.fullscreenElement) void document.exitFullscreen();
      setFull(false);
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
      setFull(true);
    }
  };

  useEffect(() => {
    if (!touch && !full) return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previous;
    };
  }, [touch, full]);
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!game) return;
    const active = () => (lastInput.current = performance.now() / 1000);
    const events = ['keydown', 'pointerdown', 'pointermove', 'wheel'];
    events.forEach((event) => window.addEventListener(event, active));
    const id = window.setInterval(() => {
      if (game.myQueue || (game.dead && (game.raid || game.duel)))
        lastInput.current = performance.now() / 1000;
      if (performance.now() / 1000 - lastInput.current < IDLE_KICK) return;
      game.goodbye();
      onIdleRef.current();
    }, 1000);
    return () => {
      events.forEach((event) => window.removeEventListener(event, active));
      window.clearInterval(id);
    };
  }, [game]);

  useEffect(() => {
    const onShift = (e: KeyboardEvent) => (shiftHeld.current = e.shiftKey);
    const onBlur = () => (shiftHeld.current = false);
    window.addEventListener('keydown', onShift);
    window.addEventListener('keyup', onShift);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onShift);
      window.removeEventListener('keyup', onShift);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const g = new Game(uid, name, character, relay, chatHistory, leaderboard);
    setGame(g);
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    return () => g.destroy();
  }, [uid, name, relay, character, chatHistory, leaderboard]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!game || !canvas || !wrap) return;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = wrap.clientWidth;
      const fill =
        fullRef.current || window.matchMedia('(pointer: coarse)').matches;
      const height = fill
        ? wrap.clientHeight
        : width < 600
          ? Math.max(
              width * 1.1,
              Math.min(window.innerHeight * 0.74, width * 1.6),
            )
          : width * 0.6;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    const stop = runLoop((dt, now) => {
      game.update(dt, now);
      viewRef.current = draw(canvas, game, now);
    });
    return () => {
      stop();
      observer.disconnect();
    };
  }, [game]);

  useEffect(() => {
    if (!game) return;
    const held = new Set<string>();
    const syncMove = () => {
      game.move = getMove(held);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (
        (key === ' ' || key === 'enter') &&
        target.closest('button') &&
        !target.closest('[role="dialog"]')
      ) {
        e.stopPropagation();
        target.blur();
      }
      const now = performance.now() / 1000;
      if (isMoveKey(key)) {
        e.preventDefault();
        held.add(key);
        syncMove();
      } else if (key === ' ') {
        e.preventDefault();
        game.useSkill('dodge', now);
      } else if (['q', 'e', 'r', '1', '2', '3'].includes(key)) {
        game.keyboardAim = true;
        const skill = (
          { q: 'q', e: 'e', r: 'ult', '1': 's1', '2': 's2', '3': 's3' } as const
        )[key as 'q' | 'e' | 'r' | '1' | '2' | '3'];
        game.autoAim(skill);
        game.useSkill(skill, now);
      } else if (key === 'j') {
        e.preventDefault();
        if (!e.repeat) {
          game.keyboardAim = true;
          game.autoAim('primary');
          game.holdPrimary = true;
        }
      } else if (key === 'k') {
        e.preventDefault();
        if (e.repeat) return;
        game.keyboardAim = true;
        if (game.c.cls === 'tank') {
          game.setBlock(true, now);
        } else {
          game.autoAim('secondary');
          game.useSkill('secondary', now);
        }
      } else if (key === 'i') {
        setPanel((p) => (p === 'inventory' ? null : 'inventory'));
      } else if (key === 'u') {
        setPanel((p) => (p === 'auction' ? null : 'auction'));
      } else if (key === 'c') {
        setPanel((p) => (p === 'customize' ? null : 'customize'));
      } else if (key === 'h') {
        setPanel((p) => (p === 'raids' ? null : 'raids'));
      } else if (key === 'g') {
        setPanel((p) => (p === 'party' ? null : 'party'));
      } else if (key === 'm') {
        setPanel((p) => (p === 'map' ? null : 'map'));
      } else if (key === 'b') {
        const folk = game.nearbyFolk;
        const ore = game.nearbyOre;
        if (ore) {
          game.mineOre(ore.i);
        } else if (game.nearbyRaceStart) {
          game.startRace();
        } else if (folk && !game.nearbyVillager && !game.nearbyAuction) {
          game.talkTo(folk.i);
        } else if (game.nearbyAuction) {
          setPanel((p) => (p === 'auction' ? null : 'auction'));
        } else {
          const villager = game.nearbyVillager ?? VILLAGERS[0];
          if (!isShopRole(villager.role)) {
            const target = villagerPanel(villager.role);
            setPanel((p) => (p === target ? null : target));
          } else {
            setShopVillager(villager.id);
            setPanel((p) => (p === 'shop' ? null : 'shop'));
          }
        }
      } else if (key === 'p') {
        setPanel((p) => (p === 'arena' ? null : 'arena'));
      } else if (key === 'v') {
        setPanel((p) => (p === 'leaderboard' ? null : 'leaderboard'));
      } else if (key === 'y') {
        game.challengeNearest();
      } else if (key === 'enter') {
        e.preventDefault();
        held.clear();
        syncMove();
        chatRef.current?.focus();
      } else if (key === '?') {
        setPanel((p) => (p === 'help' ? null : 'help'));
      } else if (key === 't') {
        setPanel((p) => (p === 'talents' ? null : 'talents'));
      } else if (key === 'escape') {
        setPanel(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'j') game.holdPrimary = false;
      if (key === 'k' && game.c.cls === 'tank')
        game.setBlock(false, performance.now() / 1000);
      if (held.delete(key)) syncMove();
    };
    const onBlur = () => {
      held.clear();
      syncMove();
      game.holdPrimary = false;
      game.setBlock(false, performance.now() / 1000);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [game]);

  const wonKind = game?.raid?.state === 'won' ? game.raid.kind : null;
  useEffect(() => {
    if (!wonKind) return;
    setLbKind(wonKind);
    setPanel('leaderboard');
  }, [wonKind]);

  if (!game) return null;

  const now = performance.now() / 1000;
  const aimAt = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    game.keyboardAim = false;
    const point = screenToWorld(
      viewRef.current,
      e.currentTarget,
      e.clientX,
      e.clientY,
    );
    if (point) game.aim = point;
  };
  const pressSkill = (skill: SkillKey, down: boolean) => {
    if (touch) {
      game.keyboardAim = true;
      game.autoAim(skill);
    }
    if (skill === 'secondary' && game.c.cls === 'tank') {
      game.setBlock(down, performance.now() / 1000);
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
  const raidDef = raid ? RAID_DEFS[raid.kind] : null;
  const wild = !raid && !game.region.safe;
  const hpMax = maxHp(game.c);
  const bam = game.currentBam;
  const villager = game.nearbyVillager;
  const auction = game.nearbyAuction;
  const folk = game.nearbyFolk;
  const duelTarget = game.duelTarget;
  const hint =
    game.dead && !raid
      ? `Du reiser deg om ${Math.max(0, Math.ceil(game.respawnAt - now))} s.`
      : !raid && !villager
        ? auction
          ? 'Trykk B for å åpne auksjonshuset.'
          : duelTarget
            ? `Trykk Y for å utfordre ${duelTarget.name} til duell.`
            : null
        : null;

  return (
    <div
      className={cx(styles.game, touch && styles.touch, full && styles.full)}
    >
      <div className={styles.topbar}>
        <div className={styles.who}>
          <strong>{game.name}</strong>
          <span className={styles.tag}>{CLASS_NAMES[game.c.cls]}</span>
          <span className={styles.tag}>Nv {game.c.level}</span>
          <span className={styles.gold}>
            <Coins size={14} /> {game.c.gold} g
          </span>
          <span className={cx(styles.tag, styles.placeTag)}>
            {game.region.name}
            {!game.region.safe &&
              ` · Nv ${game.region.levels?.[0]}-${game.region.levels?.[1]}`}
          </span>
          <span className={cx(styles.tag, wild && styles.danger)}>
            {raid ? 'Raid' : wild ? 'PvP-sone' : 'Trygg sone'}
          </span>
          <span
            className={styles.tag}
            title="Pålogget"
            aria-label={`${game.onlineCount ?? '??'} pålogget`}
          >
            <Users size={12} /> {game.onlineCount ?? '??'}
          </span>
          {game.ping !== null && (
            <span className={styles.tag}>{Math.round(game.ping)} ms</span>
          )}
          {!game.connected && (
            <span className={cx(styles.tag, styles.danger)}>
              {now - game.disconnectedSince > 4 ? 'Frakoblet' : 'Kobler til…'}
            </span>
          )}
        </div>
        <div className={styles.tools}>
          <Hint touch={touch} content="Talenter (T)">
            <Button
              flat
              aria-label="Talenter"
              onPress={() => setPanel('talents')}
            >
              <PxIcon icon={GitFork} />
              {game.talentPoints > 0 && (
                <span className={cx(styles.count, styles.countNew)}>
                  {game.talentPoints}
                </span>
              )}
            </Button>
          </Hint>
          <Hint touch={touch} content="Kart (M)">
            <Button flat aria-label="Kart" onPress={() => setPanel('map')}>
              <PxIcon icon={MapIcon} />
            </Button>
          </Hint>
          <Hint touch={touch} content="Nytt i Juleverdenen">
            <Button
              flat
              aria-label="Nytt"
              onPress={() => {
                game.markPatchSeen(PATCH_NOTES[0].version);
                setPanel('patch');
              }}
            >
              <PxIcon icon={Newspaper} />
              {(game.c.patchSeen ?? 0) < PATCH_NOTES[0].version && (
                <span className={cx(styles.count, styles.countNew)}>!</span>
              )}
            </Button>
          </Hint>
          {MENU.filter(([key]) => !raid || key !== 'raids').map(
            ([key, icon, label, hotkey]) => (
              <Hint key={key} touch={touch} content={`${label} (${hotkey})`}>
                <Button
                  flat
                  aria-label={label}
                  onPress={() => {
                    if (key === 'shop') {
                      const nearby = game.nearbyVillager;
                      const villager =
                        nearby && isShopRole(nearby.role)
                          ? nearby
                          : VILLAGERS[0];
                      setShopVillager(villager.id);
                    }
                    setPanel(key);
                  }}
                >
                  <PxIcon icon={icon} />
                  {key === 'party' && game.party && (
                    <span className={styles.count}>
                      {game.party.members.length}
                    </span>
                  )}
                </Button>
              </Hint>
            ),
          )}
          {!touch && (
            <Hint
              touch={touch}
              content={full ? 'Avslutt fullskjerm' : 'Fullskjerm'}
            >
              <Button
                flat
                aria-label={full ? 'Avslutt fullskjerm' : 'Fullskjerm'}
                onPress={toggleFull}
              >
                <PxIcon icon={full ? Minimize : Maximize} />
              </Button>
            </Hint>
          )}
          {raid && <LeaveRaid game={game} />}
        </div>
      </div>

      {game.outdated && (
        <div className={styles.banner}>
          <Icon iconNode={<Sparkles />} size={18} />
          <span>Det er kommet en ny versjon av spillet.</span>
          <Button success onPress={() => window.location.reload()}>
            Last inn på nytt
          </Button>
        </div>
      )}
      {now - lastInput.current > IDLE_KICK - IDLE_WARN && (
        <div className={styles.banner}>
          <Icon iconNode={<Hourglass />} size={18} />
          <span>
            Er du der? Du sendes til menyen om{' '}
            {Math.max(0, Math.ceil(IDLE_KICK - (now - lastInput.current)))} s.
          </span>
        </div>
      )}
      {raid && game.dead && (
        <div className={styles.banner}>
          <Icon iconNode={<Skull />} size={18} />
          <span>Du er slått ut. En helbreder kan gjenopplive deg.</span>
          <LeaveRaid game={game} flat />
        </div>
      )}
      {game.myQueue && (
        <div className={styles.banner}>
          <Icon iconNode={<Hourglass />} size={18} />
          <span>
            I kø for{' '}
            <strong>
              {game.queueName(game.myQueue.kind)}
              {game.myQueue.hard ? ' (Ekspert)' : ''}
            </strong>{' '}
            · {game.queueCount(game.myQueue.kind, game.myQueue.hard)}/
            {game.queueTotal(game.myQueue.kind, game.myQueue.hard)} spillere ·{' '}
            {clockTime(Date.now() / 1000 - game.myQueue.since)}
          </span>
          <Button flat danger onPress={() => game.leaveQueue()}>
            Forlat kø
          </Button>
        </div>
      )}
      {game.duel && (
        <div className={styles.banner}>
          <Icon iconNode={<Swords />} size={18} />
          <span>
            {game.duel.mode === '1v1' ? (
              <>
                Duell mot <strong>{game.duel.opponent.name}</strong> ·{' '}
                {Math.round(game.duelElo)} Elo
              </>
            ) : (
              <>
                <strong>{game.duelName(game.duel.mode)}</strong> ·{' '}
                <span className={styles.teamRed}>
                  Rød {game.aliveIn(game.duel.teams[0], now).length}
                </span>{' '}
                ·{' '}
                <span className={styles.teamBlue}>
                  Blå {game.aliveIn(game.duel.teams[1], now).length}
                </span>{' '}
                i live · {clockTime(Math.max(0, game.duel.endAt - now))}
              </>
            )}
            {game.duel.state === 'countdown' &&
              ` · starter om ${Math.max(0, Math.ceil(game.duel.startsAt - now))} s`}
          </span>
          <Button danger onPress={() => game.forfeitDuel()}>
            Gi opp
          </Button>
        </div>
      )}
      <div ref={wrapRef} className={styles.stage}>
        {(game.duelInvites.length > 0 || game.invites.length > 0) && (
          <div className={styles.inviteLayer}>
            {game.duelInvites.map((invite) => (
              <div key={`duel-${invite.from}`} className={styles.invite}>
                <Icon iconNode={<Swords />} size={28} />
                <div>
                  <span>Duell</span>
                  <strong>{invite.name} utfordrer deg!</strong>
                </div>
                <Button success onPress={() => game.acceptDuel(invite)}>
                  Godta
                </Button>
                <Button flat onPress={() => game.declineDuel(invite)}>
                  Avslå
                </Button>
              </div>
            ))}
            {game.invites.map((invite) => (
              <div key={`party-${invite.from}`} className={styles.invite}>
                <Icon iconNode={<Users />} size={28} />
                <div>
                  <span>Gruppe</span>
                  <strong>{invite.name} inviterer deg!</strong>
                </div>
                <Button success onPress={() => game.acceptInvite(invite)}>
                  Bli med
                </Button>
                <Button flat onPress={() => game.declineInvite(invite)}>
                  Avslå
                </Button>
              </div>
            ))}
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const last = lastPointer.current;
            if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6)
              return;
            lastPointer.current = { x: e.clientX, y: e.clientY };
            aimAt(e);
          }}
          onMouseDown={(e) => {
            if (touch || (e.button !== 0 && e.button !== 2)) return;
            aimAt(e);
            pressSkill(e.button === 2 ? 'secondary' : 'primary', true);
          }}
          onMouseUp={(e) => {
            if (touch || (e.button !== 0 && e.button !== 2)) return;
            pressSkill(e.button === 2 ? 'secondary' : 'primary', false);
          }}
          onPointerLeave={() => {
            game.holdPrimary = false;
            game.setBlock(false, performance.now() / 1000);
          }}
          onContextMenu={(e) => e.preventDefault()}
        />

        <div className={styles.hudTop}>
          <div className={styles.card}>
            <span className={styles.cardName}>
              <ClassIcon cls={game.c.cls} />
              <strong>{game.name}</strong>
              <span className={styles.tag}>Nv {game.c.level}</span>
              <span className={cx(styles.tag, styles.gearTag)}>
                Utstyr {gearScore(game.c)}
              </span>
            </span>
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
          <PartyFrames game={game} now={now} />
        </div>

        <div className={styles.hudRight}>
          <DpsMeter game={game} now={now} />
        </div>

        {raid &&
          boss &&
          raidDef &&
          (!isDragonRaid(raid.kind) || raid.hm?.room === 'mini') &&
          raid.hm?.room !== 'path' &&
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
            const mecha = raid.mecha;
            const troll = raid.troll;
            const bots = raid.adds.filter(
              (add) => add.variant === 'mecha-bot' && !add.dead,
            );
            return (
              <div className={styles.bossFrame}>
                <div className={styles.bossTitle}>
                  <strong>{boss.displayName ?? raidDef.name}</strong>
                  <span>Nivå {boss.lvl}</span>
                  {raid.hard && <span className={styles.hmBadge}>Ekspert</span>}
                  {raid.bakeri && <span>Boss {raid.bakeri.stage + 1}/3</span>}
                  {troll && troll.greed > 0 && (
                    <span
                      className={styles.greed}
                      title={`Grådighet: +${Math.round(troll.greed * TROLL.greedDmg * 100)} % skade og +${Math.round(troll.greed * TROLL.greedSpeed * 100)} % angrepsfart`}
                    >
                      {troll.greed}x
                    </span>
                  )}
                  {raid.hjort && raid.hjort.stacks > 0 && (
                    <span
                      className={styles.greed}
                      title={`Nordlysmakt: +${Math.round(raid.hjort.stacks * HJORT.stackDmg * 100)} % skade og +${Math.round(raid.hjort.stacks * HJORT.stackSpeed * 100)} % fart`}
                    >
                      {raid.hjort.stacks}x
                    </span>
                  )}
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
                <TempBar game={game} now={now} />
                <div className={styles.bossStatus}>
                  <HmStatus game={game} now={now} />
                  {raid.state === 'countdown' &&
                    `Starter om ${Math.max(0, Math.ceil(raid.countdownUntil - now))} s`}
                  {boss.mechanic && raid.kind === 'abakua' && (
                    <span>
                      Stå i sirklene!{' '}
                      {Math.max(0, Math.ceil(boss.mechanic.until - now))} s
                    </span>
                  )}
                  {mecha && mecha.turretsUntil > now && (
                    <span className={styles.warning}>
                      Skyt ned sikkerhetsdronene!{' '}
                      {Math.max(0, Math.ceil(mecha.turretsUntil - now))} s
                    </span>
                  )}
                  {mecha && mecha.coresUntil > now && (
                    <span className={styles.warning}>
                      Ødelegg reaktorkjernene!{' '}
                      {Math.max(0, Math.ceil(mecha.coresUntil - now))} s
                    </span>
                  )}
                  {mecha?.split && (
                    <span className={styles.warning}>
                      Del dere 2/2/2 – drep alle tre!{' '}
                      {Math.max(0, Math.ceil(mecha.splitUntil - now))} s
                    </span>
                  )}
                  {raid.bakeri && raid.bakeri.shield > 0 && (
                    <span className={styles.warning}>
                      Ovnsdøra: {raid.bakeri.shield.toLocaleString('nb-NO')} ·{' '}
                      {Math.max(0, Math.ceil(raid.bakeri.shieldUntil - now))} s
                    </span>
                  )}
                  {game.stunUntil > now && (
                    <span className={styles.warning}>
                      Bedøvet! Du trenger healing.
                    </span>
                  )}
                  {game.heat > 0 && (
                    <span className={styles.warning}>Varme ×{game.heat}</span>
                  )}
                  {game.frostUntil > now && (
                    <span className={styles.warning}>
                      Frostbitt! Du trenger healing.
                    </span>
                  )}
                  {troll?.steal && (
                    <span className={styles.warning}>
                      Trollkongen stjeler styrke! Spre DPS!
                    </span>
                  )}
                  {troll?.conduit && (
                    <span className={styles.warning}>
                      Still dere på energilinjen!{' '}
                      {Math.max(0, Math.ceil(troll.conduit.until - now))} s
                    </span>
                  )}
                  {troll &&
                    raid.adds.some(
                      (add) => add.variant === 'goblin' && !add.dead,
                    ) && (
                      <span className={styles.warning}>
                        Bombegoblins går mot midten! Tank og healer kan stunne
                        dem.
                      </span>
                    )}
                  {troll && troll.rocks.length > 0 && (
                    <span className={styles.warning}>
                      Steinras! Spre dere i hver sin bane
                    </span>
                  )}
                  {troll && troll.stolenUntil > now && (
                    <span className={styles.warning}>
                      Styrke stjålet! Trollkongen gjør mer skade.
                    </span>
                  )}
                  {raid.state === 'fight' &&
                    !raid.hard &&
                    !boss.mechanic &&
                    !mecha?.turretsUntil &&
                    !mecha?.coresUntil &&
                    !mecha?.split &&
                    Number.isFinite(raidDef.timeLimit) &&
                    `Tid igjen: ${Math.max(0, Math.ceil(raidDef.timeLimit - (now - raid.started)))} s`}
                </div>
                {bots.length > 0 && (
                  <div className={styles.botBars}>
                    {bots.map((bot) => (
                      <div key={bot.id} className={styles.botBar}>
                        <span>{bot.displayName}</span>
                        <div className={styles.frameBar}>
                          <div
                            className={styles.frameFill}
                            style={{ width: `${(bot.hp / bot.maxHp) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        {raid?.fimbul && (!raid.hm || raid.hm.room === 'main') && (
          <FimbulHud game={game} now={now} />
        )}
        {raid?.hm?.goal && <div className={styles.hmGoal}>{raid.hm.goal}</div>}
        {raid?.hm?.room === 'path' && raid.state === 'fight' && (
          <div className={styles.hmFloat}>
            <strong>{pathOf(raid.kind, raid.bakeri?.stage)?.name}</strong>
            <span>
              {raid.hm.wave === 0
                ? 'Fiendene kommer…'
                : `Bølge ${raid.hm.wave}/${pathOf(raid.kind, raid.bakeri?.stage)?.waves.length ?? 3} · ${
                    raid.adds.filter((add) => !add.dead).length
                  } fiender igjen`}
            </span>
          </div>
        )}
        {raid?.fimbul && raid.hm?.room === 'main' && (
          <div className={styles.hmFloat}>
            <HmStatus game={game} now={now} />
          </div>
        )}
        {game.shout && <div className={styles.shout}>{game.shout.text}</div>}
        <div className={styles.toasts}>
          {game.toasts.map((toast) => {
            const color =
              toast.kind === 'fail'
                ? '#ff5252'
                : toast.kind === 'success'
                  ? '#f2c94c'
                  : toast.rarity
                    ? RARITY_COLORS[toast.rarity]
                    : '#f2c94c';
            return (
              <div
                key={toast.text + toast.until}
                className={styles.toast}
                style={{ borderColor: color, color }}
              >
                {toast.text}
              </div>
            );
          })}
        </div>
        {game.areaPopup && (
          <div key={game.areaPopup.until} className={styles.areaPopup}>
            {game.areaPopup.text}
          </div>
        )}
        {game.popup && (
          <div key={game.popup.until} className={styles[game.popup.kind]}>
            {game.popup.kind === 'perfect' && <Shield size={18} />}
            {game.popup.text}
          </div>
        )}
        {bam && bam.bam && (
          <div className={styles.bamFrame}>
            <div className={styles.bamTitle}>
              <strong>{bam.bam.name}</strong>
              <span>Nivå {bam.lvl}</span>
              {game.protectedByBam(game.x, game.y) && (
                <span className={styles.tagGood}>PvP av</span>
              )}
            </div>
            {bam.dead ? (
              <span className={styles.itemMeta}>
                Respawn om {Math.max(0, Math.ceil(bam.respawnAt - now))} s
              </span>
            ) : (
              <div className={styles.frameBar}>
                <div
                  className={styles.frameFill}
                  style={{ width: `${(bam.hp / bam.maxHp) * 100}%` }}
                />
              </div>
            )}
          </div>
        )}
        <VillmarkHints game={game} now={now} hidden={Boolean(panel)} />
        {!panel && !villager && !auction && folk && (
          <button
            type="button"
            className={styles.villagerHint}
            onClick={() => game.talkTo(folk.i)}
          >
            Trykk <kbd>B</kbd> for å snakke med {folk.name}
          </button>
        )}
        {!panel && !villager && auction && (
          <button
            type="button"
            className={styles.villagerHint}
            onClick={() => setPanel('auction')}
          >
            Trykk <kbd>B</kbd> for å åpne auksjonshuset
          </button>
        )}
        {!panel &&
          !villager &&
          !auction &&
          game.c.level >= 10 &&
          !game.c.raidHintSeen && (
            <button
              type="button"
              className={styles.villagerHint}
              onClick={() => {
                game.c.raidHintSeen = true;
                game.save();
              }}
            >
              Raids er låst opp! Trykk <kbd>H</kbd> for å finne en gruppe ✕
            </button>
          )}
        {!panel && villager && (
          <button
            type="button"
            className={styles.villagerHint}
            onClick={() => {
              if (!isShopRole(villager.role)) {
                setPanel(villagerPanel(villager.role));
              } else {
                setShopVillager(villager.id);
                setPanel('shop');
              }
            }}
          >
            {villager.role === 'raids' ? (
              <>
                Trykk <kbd>B</kbd> for å åpne raids
              </>
            ) : villager.role === 'arena' ? (
              <>
                Trykk <kbd>B</kbd> for å åpne arenaen
              </>
            ) : villager.role === 'names' ? (
              <>
                Trykk <kbd>B</kbd> for å bytte navn
              </>
            ) : villager.role === 'bank' ? (
              <>
                Trykk <kbd>B</kbd> for å åpne banken
              </>
            ) : (
              <>
                Trykk <kbd>B</kbd> for å handle med {villager.name}
              </>
            )}
          </button>
        )}
        <Minimap game={game} onExpand={() => setPanel('map')} />
        {game.tutorial && (
          <div className={styles.tutorial}>
            <span className={styles.tag}>
              Opplæring {game.tutorial.step + 1}/3
            </span>
            <strong>
              {
                [
                  touch ? 'Gå rundt med styrespaken' : 'Gå rundt med WASD',
                  touch
                    ? 'Rull unna med unnvik-knappen'
                    : 'Rull unna med mellomrom',
                  touch
                    ? 'Slå ned treningssnømannen med angrepsknappen'
                    : 'Slå ned treningssnømannen med venstreklikk eller J',
                ][game.tutorial.step]
              }
            </strong>
            <span className={styles.itemMeta}>Fullfør for å nå nivå 3</span>
            <Button
              flat
              onPress={() => game.endTutorial(false, performance.now() / 1000)}
            >
              Hopp over
            </Button>
          </div>
        )}
        {game.dead && !raid && (
          <div className={styles.shout}>
            Du står opp igjen om {Math.max(0, Math.ceil(game.respawnAt - now))}{' '}
            s
          </div>
        )}

        <ChatBox game={game} inputRef={chatRef} touch={touch} />

        {touch && <Joystick game={game} />}
        {touch && (
          <div className={styles.rotateHint}>
            <Smartphone size={56} />
            <strong>Snu telefonen</strong>
            <span>Spillet kan bare spilles liggende eller på PC.</span>
          </div>
        )}
        {game.hasCombo && (
          <div
            className={styles.combo}
            aria-label={`Combo ${Math.floor(game.combo)}`}
          >
            <span>Combo</span>
            {Array.from({ length: MAX_COMBO }, (_, i) => (
              <i key={i} className={cx(i < game.combo && styles.comboOn)} />
            ))}
          </div>
        )}
        {game.c.cls === 'tank' && (
          <div className={styles.combo} aria-label="Blokk-energi">
            <span>Energi</span>
            <b className={styles.energyBar}>
              <i
                className={cx(
                  game.blockEnergy < BLOCK_MIN_START && styles.energyLow,
                )}
                style={{ width: `${(game.blockEnergy / BLOCK_ENERGY) * 100}%` }}
              />
            </b>
          </div>
        )}
        <DebuffBar game={game} now={now} />
        <div className={cx(styles.skills, touch && styles.pad)}>
          {SKILL_KEYS.filter(
            ([skill]) =>
              !['s1', 's2', 's3'].includes(skill) || game.activeTalent(skill),
          ).map(([skill, key, keyName]) => {
            const talent = game.activeTalent(skill);
            const charges = skill === 'dodge' ? game.dodgeCharges(now) : 0;
            const left =
              skill === 'dodge' && charges > 0
                ? 0
                : Math.max(0, (game.cds[skill] ?? 0) - now);
            const label = game.skillName(skill);
            const total =
              skill === 'dodge'
                ? game.dodgeCooldown
                : game.cooldown(skill, now);
            const frac = total > 0 ? Math.min(1, left / total) : 0;
            const locked = skill === 'ult' && !game.ultUnlocked;
            const starved =
              skill === 'ult' && game.hasCombo && game.combo < ULT_MIN_COMBO;
            const chain =
              skill === 'primary' &&
              game.c.cls === 'damage' &&
              now - game.chainAt < 2
                ? game.chain
                : 0;
            return (
              <Hint
                key={skill}
                touch={touch}
                content={
                  shiftHeld.current ? (
                    <SkillTip
                      name={label}
                      keyName={keyName}
                      info={game.skillInfo(skill, now)}
                      locked={locked}
                    />
                  ) : locked ? (
                    `${label}: låses opp på nivå ${ULT_LEVEL} · Shift for detaljer`
                  ) : (
                    `${label} (${keyName}) · Shift for detaljer`
                  )
                }
              >
                <Button
                  className={cx(
                    styles.skill,
                    touch && skill === 'primary' && styles.padMain,
                    skill === 'ult' && styles.ult,
                    skill === 'ult' &&
                      !locked &&
                      !starved &&
                      left === 0 &&
                      styles.ultReady,
                    (locked || starved) && styles.skillDim,
                  )}
                  style={{
                    color: CLASS_COLORS[game.c.cls],
                    ...(touch ? padStyle(skill) : {}),
                  }}
                  aria-label={label}
                  onPressStart={() => !locked && pressSkill(skill, true)}
                  onPressEnd={() => !locked && pressSkill(skill, false)}
                >
                  {locked ? (
                    <PxIcon icon={Lock} />
                  ) : skill === 'dodge' ? (
                    <PxIcon core="dodge" />
                  ) : talent && isCoreIcon(talent.id) ? (
                    <PxIcon
                      core={talent.id}
                      scale={touch && skill === 'primary' ? 2 : 1}
                    />
                  ) : talent ? (
                    <PxIcon icon={talent.icon} />
                  ) : (
                    <PxIcon
                      core={SKILL_ICONS[game.c.cls][skill as BaseSkill]}
                      scale={touch && skill === 'primary' ? 2 : 1}
                    />
                  )}
                  {!touch && <kbd className={styles.key}>{key}</kbd>}
                  {skill === 'dodge' && (
                    <span className={styles.charges}>{charges}</span>
                  )}
                  {chain > 0 && (
                    <span className={styles.chain}>
                      {[1, 2, 3].map((n) => (
                        <i
                          key={n}
                          className={cx(n <= chain && styles.chainOn)}
                        />
                      ))}
                    </span>
                  )}
                  {left > 0 && !locked && (
                    <em
                      className={styles.cd}
                      style={{
                        background: `linear-gradient(to top, rgba(0, 0, 0, 0.65) ${frac * 100}%, rgba(0, 0, 0, 0.15) 0)`,
                      }}
                    >
                      {left < 10 ? left.toFixed(1) : Math.ceil(left)}
                    </em>
                  )}
                </Button>
              </Hint>
            );
          })}
        </div>
      </div>

      {hint && <p className={styles.gameHint}>{hint}</p>}
      <div className={cx(styles.controlsBar, (touch || full) && styles.hidden)}>
        <span className={styles.controlsTitle}>Kontroller</span>
        {CONTROLS.map(({ keys, what, icon }) => (
          <span key={keys} className={styles.control}>
            <span className={styles.controlIcon}>{icon}</span>
            <kbd>{keys}</kbd>
            <span>{what}</span>
          </span>
        ))}
        <Button
          flat
          className={styles.controlsHelp}
          onPress={() => setPanel('help')}
        >
          Alle kontroller (?)
        </Button>
      </div>

      <Modal
        isOpen={panel !== null}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        contentClassName={cx(
          styles.pxModal,
          touch && styles.touchModal,
          panel === 'auction' || panel === 'talents' || panel === 'leaderboard'
            ? styles.auctionModal
            : panel === 'inventory' || panel === 'bank'
              ? styles.invModal
              : panel === 'customize'
                ? styles.characterModal
                : panel === 'raids' || panel === 'arena'
                  ? styles.raidsModal
                  : undefined,
        )}
        title={
          {
            inventory: 'Ryggsekk',
            auction: 'Auksjonshus',
            customize: 'Min karakter',
            party: 'Gruppe',
            raids: 'Raids',
            help: 'Hjelp',
            map: 'Kart over Juleverdenen',
            talents: `Talenter for ${CLASS_NAMES[game.c.cls]}`,
            leaderboard: 'Toppliste',
            arena: 'PvP-arena',
            rename: 'Bytt navn',
            bank: 'Bank',
            inspect: 'Inspiser',
            patch: 'Nytt i Juleverdenen',
            shop: `Handel med ${
              VILLAGERS.find((villager) => villager.id === shopVillager)
                ?.name ?? VILLAGERS[0].name
            }`,
          }[panel ?? 'inventory']
        }
      >
        {panel === 'inventory' && <InventoryPanel game={game} />}
        {panel === 'leaderboard' && (
          <LeaderboardPanel key={lbKind} game={game} initialKind={lbKind} />
        )}
        {panel === 'talents' && <TalentTree game={game} />}
        {panel === 'shop' && (
          <ShopPanel game={game} villagerId={shopVillager ?? VILLAGERS[0].id} />
        )}
        {panel === 'auction' && <AuctionPanel game={game} />}
        {panel === 'customize' && (
          <CustomizePanel
            game={game}
            onDelete={() => {
              const next = game.deleteCharacter();
              game.goodbye();
              setPanel(null);
              onDelete(next, game.chat);
            }}
            onSwitch={() => {
              game.goodbye();
              setPanel(null);
              onSwitch(game.chat);
            }}
          />
        )}
        {panel === 'party' && (
          <PartyPanel
            game={game}
            onInspect={(uid) => {
              game.inspect(uid);
              setPanel('inspect');
            }}
          />
        )}
        {panel === 'inspect' && <InspectPanel game={game} />}
        {panel === 'patch' && <PatchNotesPanel />}
        {panel === 'help' && <HelpPanel onClose={() => setPanel(null)} />}
        {panel === 'map' &&
          (game.raid ? (
            <RaidMap game={game} large />
          ) : (
            <WorldMap game={game} large />
          ))}
        {panel === 'arena' && <ArenaPanel game={game} />}
        {panel === 'bank' && <BankPanel game={game} />}
        {panel === 'rename' && (
          <RenamePanel game={game} onDone={() => setPanel(null)} />
        )}
        {panel === 'raids' && (
          <RaidsPanel
            game={game}
            onStart={(kind, hard) => {
              game.startRaid(performance.now() / 1000, kind, hard);
              setPanel(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
};

type Loaded = {
  character: Character | null;
  chat: ChatLine[];
  leaderboard: LeaderboardEntry[];
};

const JuleRpg = ({ onComplete }: Props) => {
  const currentUser = useCurrentUser();
  const token = useAppSelector((state) => state.auth.token);
  const uid = Number(currentUser?.id);
  const [relay, setRelay] = useState<Relay | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [slow, setSlow] = useState(false);
  const [started, setStarted] = useState(false);
  const [idled, setIdled] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [creating, setCreating] = useState<Cls | null>(null);
  const completed = useRef(false);

  useEffect(() => {
    if (!token) return;
    const r = new Relay(token);
    r.onStatus = (connected) => {
      if (connected) r.get();
    };
    r.onServer = ({ user, shared }) => {
      const leaderboard: LeaderboardEntry[] = [];
      Object.entries(shared)
        .filter(([key]) => key.startsWith('lb-'))
        .flatMap(([, list]) => list)
        .forEach(({ from, name, value }) => {
          const entry = value as {
            mode?: LeaderboardEntry['mode'];
            kind?: RaidKind;
            hard?: unknown;
            value?: unknown;
            name?: unknown;
            at?: unknown;
          } | null;
          if (
            !entry ||
            !entry.mode ||
            !['elo', 'time', 'dps', 'arena3', 'arena5', 'race'].includes(
              entry.mode,
            ) ||
            typeof entry.value !== 'number' ||
            !Number.isFinite(entry.value)
          )
            return;
          const kind =
            entry.kind && entry.kind in RAID_DEFS ? entry.kind : undefined;
          if ((entry.mode === 'time' || entry.mode === 'dps') && !kind) return;
          leaderboard.push({
            mode: entry.mode,
            kind,
            hard: entry.hard === true || undefined,
            value: entry.value,
            name: cleanName(entry.name) || name,
            uid: from,
            at: typeof entry.at === 'number' ? entry.at : 0,
          });
        });
      setLoaded({
        character: user ? normalizeCharacter(user as Character) : null,
        chat: (shared.chat ?? []).map((entry) => ({
          from: entry.from,
          name:
            cleanName((entry.value as { nick?: string } | null)?.nick) ||
            entry.name,
          text: String((entry.value as { text?: string } | null)?.text ?? ''),
          time:
            Number((entry.value as { at?: number } | null)?.at) || undefined,
        })),
        leaderboard,
      });
    };
    setRelay(r);
    const timer = window.setTimeout(() => setSlow(true), 5000);
    return () => {
      window.clearTimeout(timer);
      r.close();
    };
  }, [token]);

  useEffect(() => {
    if (!loaded?.character || completed.current) return;
    completed.current = true;
    onComplete?.();
  }, [loaded?.character, onComplete]);

  if (!started || !currentUser || !token) {
    const character = loaded?.character;
    return (
      <Splash
        disabled={!currentUser || !token}
        onPlay={() => {
          setIdled(false);
          setChosen(false);
          setCreating(null);
          setStarted(true);
        }}
        status={
          !currentUser || !token
            ? 'Logg inn for å spille'
            : idled
              ? 'Du ble sendt til menyen fordi du var inaktiv i ett minutt'
              : character
                ? `Fortsett som ${CLASS_NAMES[character.cls]} · nivå ${character.level}`
                : loaded
                  ? 'Lag din abaku for å godkjenne luken'
                  : slow
                    ? 'Får ikke kontakt med spillserveren'
                    : 'Kobler til…'
        }
      />
    );
  }
  if (!relay || !loaded) {
    return (
      <p>
        {slow
          ? 'Får ikke kontakt med spillserveren. Prøv igjen litt senere.'
          : 'Henter karakteren din…'}
      </p>
    );
  }
  const enter = (character: Character) => {
    relay.set(character);
    setLoaded({ ...loaded, character });
    setCreating(null);
    setChosen(true);
  };
  if (!loaded.character || creating) {
    const others = loaded.character ? roster(loaded.character) : [];
    return (
      <CreateCharacter
        defaultName={currentUser.username}
        fixedCls={creating ?? undefined}
        onBack={creating ? () => setCreating(null) : undefined}
        onCreate={(created) =>
          enter(others.length ? activate([created, ...others], 0) : created)
        }
      />
    );
  }
  if (!chosen) {
    const list = roster(loaded.character);
    return (
      <CharacterSelect
        list={list}
        fallbackName={currentUser.username}
        onPick={(index) => enter(activate(list, index))}
        onCreate={setCreating}
      />
    );
  }
  return (
    <GameView
      uid={uid}
      name={currentUser.username}
      relay={relay}
      character={loaded.character}
      chatHistory={loaded.chat}
      onDelete={(next, chat) => {
        setLoaded({ ...loaded, character: next, chat });
        setChosen(false);
      }}
      onSwitch={(chat) => {
        setLoaded({ ...loaded, chat });
        setChosen(false);
      }}
      onIdle={() => {
        setIdled(true);
        setStarted(false);
      }}
      leaderboard={loaded.leaderboard}
    />
  );
};

export default JuleRpg;
