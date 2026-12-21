import { FIGHTERS } from './fighters';
import { STAGES } from './stage';
import type { MapId } from './stage';
import type { FighterId, FighterState } from './types';

export type CheatViolation = {
  code:
    | 'INVALID_STOCK_GAIN'
    | 'INVALID_STOCK_DROP'
    | 'IMPOSSIBLE_DAMAGE'
    | 'ILLEGAL_HEAL'
    | 'SPEED_OR_TELEPORT'
    | 'STAT_TAMPER'
    | 'FAKE_WINNER'
    | 'CLOCK_SPEEDHACK'
    | 'INPUT_FLOOD'
    | 'MACRO_SPAM'
    | 'PROTOCOL_TAMPER';
  severity: 'warn' | 'critical';
  message: string;
};

export type AuditedPlayerState = {
  fighterId: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  stocks: number;
  shieldHp: number;
  state: FighterState;
  invulnFrames: number;
  ammo: number;
  maxAmmo: number;
};

export type AuditedSnapshot = {
  frame: number;
  phase: 'countdown' | 'playing' | 'finished';
  winner: number | null;
  mapId?: MapId;
  me?: number;
  players: AuditedPlayerState[];
};

const VALID_INPUT_MASK = 0xfff; // 12 buttons

// Mask to 12 valid buttons and enforce SOCD cleaning (opposite directions cancel out)
export const sanitizeInputBits = (raw: unknown): number => {
  const num = typeof raw === 'number' && Number.isFinite(raw) ? raw | 0 : 0;
  let bits = num & VALID_INPUT_MASK;
  // Left (1) + Right (2) simultaneously -> cancel both
  if ((bits & 3) === 3) bits &= ~3;
  // Up (4) + Down (8) simultaneously -> cancel both
  if ((bits & 12) === 12) bits &= ~12;
  return bits;
};

const HEAL_CAPABLE_FIGHTERS = new Set<FighterId>([
  'webkom', // Hotfix overclock lifesteal
  'bedkom', // Pizzapause
  'backup', // Backup-spoling + Backup counter
  'bankkom', // Overføring + Renters rente
]);

const MAX_PACKETS_PER_SEC = 105;
const MAX_ACTION_EDGES_PER_SEC = 26;
const STRIKES_TO_KICK = 3;

type PeerRateWindow = {
  windowStart: number;
  packets: number;
  actionEdges: number;
  lastBits: number;
  strikes: number;
};

// Host-side guard against guest input floods, macro/turbo scripts, and protocol forgery
export class GuestInputGuard {
  private peers = new Map<number, PeerRateWindow>();

  resetPeer(uid: number) {
    this.peers.delete(uid);
  }

  clear() {
    this.peers.clear();
  }

  recordProtocolViolation(uid: number): {
    kick: boolean;
    violation: CheatViolation;
  } {
    const w = this.getWindow(uid, Date.now());
    w.strikes += STRIKES_TO_KICK;
    return {
      kick: true,
      violation: {
        code: 'PROTOCOL_TAMPER',
        severity: 'critical',
        message: 'Ulovlig pakketype sendt av gjest.',
      },
    };
  }

  validateInput(
    uid: number,
    rawBits: unknown,
    nowMs = Date.now(),
  ): {
    accepted: boolean;
    bits: number;
    kick: boolean;
    violation?: CheatViolation;
  } {
    const bits = sanitizeInputBits(rawBits);
    const w = this.getWindow(uid, nowMs);

    if (nowMs - w.windowStart >= 1000) {
      w.windowStart = nowMs;
      w.packets = 0;
      w.actionEdges = 0;
    }

    w.packets++;
    // Count newly pressed action buttons (jump, normal, power, smash, shield, grab = bits 16..512)
    const actionMask = 0x3f0;
    const newlyPressed = bits & ~w.lastBits & actionMask;
    w.lastBits = bits;
    if (newlyPressed !== 0) {
      let n = newlyPressed;
      while (n) {
        w.actionEdges += n & 1;
        n >>= 1;
      }
    }

    if (w.packets > MAX_PACKETS_PER_SEC) {
      w.strikes++;
      return {
        accepted: false,
        bits,
        kick: w.strikes >= STRIKES_TO_KICK,
        violation: {
          code: 'INPUT_FLOOD',
          severity: w.strikes >= STRIKES_TO_KICK ? 'critical' : 'warn',
          message: 'For mange trykk per sekund.',
        },
      };
    }

    if (w.actionEdges > MAX_ACTION_EDGES_PER_SEC) {
      w.strikes++;
      return {
        accepted: false,
        bits: bits & 0x0f, // strip spammed action buttons while keeping movement
        kick: w.strikes >= STRIKES_TO_KICK,
        violation: {
          code: 'MACRO_SPAM',
          severity: w.strikes >= STRIKES_TO_KICK ? 'critical' : 'warn',
          message: 'Umenneskelig rask knapping.',
        },
      };
    }

    return { accepted: true, bits, kick: false };
  }

  private getWindow(uid: number, nowMs: number): PeerRateWindow {
    let w = this.peers.get(uid);
    if (!w) {
      w = {
        windowStart: nowMs,
        packets: 0,
        actionEdges: 0,
        lastBits: 0,
        strikes: 0,
      };
      this.peers.set(uid, w);
    }
    return w;
  }
}

// Guest-side auditor that checks host snapshots for physics, stock, damage, stat, and clock tampering
export class HostSnapshotAuditor {
  private prev: AuditedSnapshot | null = null;
  private clockAnchorFrame: number | null = null;
  private clockAnchorMs = 0;
  private warnScore = 0;
  public tainted = false;
  public lastViolation: CheatViolation | null = null;

  reset() {
    this.prev = null;
    this.clockAnchorFrame = null;
    this.clockAnchorMs = 0;
    this.warnScore = 0;
    this.tainted = false;
    this.lastViolation = null;
  }

  audit(next: AuditedSnapshot, nowMs = Date.now()): CheatViolation | null {
    const violations: CheatViolation[] = [];

    // 1. Winner validity check
    if (next.phase === 'finished') {
      const alive = next.players.filter((p) => p.stocks > 0);
      if (alive.length > 1) {
        violations.push({
          code: 'FAKE_WINNER',
          severity: 'critical',
          message:
            'Verten avsluttet kampen mens flere spillere hadde liv igjen.',
        });
      }
      if (
        next.winner !== null &&
        next.players[next.winner] &&
        next.players[next.winner].stocks <= 0
      ) {
        violations.push({
          code: 'FAKE_WINNER',
          severity: 'critical',
          message: 'Verten kåret en vinner med 0 liv.',
        });
      }
    }

    // 2. Per-player hard stat bounds
    for (const p of next.players) {
      if (p.damage < 0 || p.damage > 999 || !Number.isFinite(p.damage)) {
        violations.push({
          code: 'IMPOSSIBLE_DAMAGE',
          severity: 'critical',
          message: 'Ugyldig skadeprosent i kampdata.',
        });
      }
      if (p.shieldHp > 102 || p.invulnFrames > 125 || p.ammo > p.maxAmmo) {
        violations.push({
          code: 'STAT_TAMPER',
          severity: 'critical',
          message: 'Manipulert skjold, uovervinnelighet eller ammunisjon.',
        });
      }
    }

    // 2b. Wall-clock speed-hack anchor (set on first snapshot, checked over >= 2.5s windows)
    if (this.clockAnchorFrame === null) {
      this.clockAnchorFrame = next.frame;
      this.clockAnchorMs = nowMs;
    } else {
      const elapsedMs = nowMs - this.clockAnchorMs;
      if (elapsedMs >= 2500) {
        const avgFps =
          ((next.frame - this.clockAnchorFrame) * 1000) / elapsedMs;
        if (avgFps > 88) {
          violations.push({
            code: 'CLOCK_SPEEDHACK',
            severity: 'critical',
            message: `Vertens spillklokke går unormalt raskt (${Math.round(avgFps)} FPS).`,
          });
        }
        this.clockAnchorFrame = next.frame;
        this.clockAnchorMs = nowMs;
      }
    }

    // 3. Delta checks against previous snapshot
    if (this.prev && this.prev.players.length === next.players.length) {
      const dtFrames = next.frame - this.prev.frame;

      if (dtFrames < 0) {
        violations.push({
          code: 'CLOCK_SPEEDHACK',
          severity: 'critical',
          message: 'Kampklokken ble spolt bakover av verten.',
        });
      }

      const stepFrames = Math.max(1, dtFrames);

      for (let i = 0; i < next.players.length; i++) {
        const a = this.prev.players[i];
        const b = next.players[i];

        // Stocks can never increase
        if (b.stocks > a.stocks) {
          violations.push({
            code: 'INVALID_STOCK_GAIN',
            severity: 'critical',
            message: 'En spiller fikk ekstra liv midt i kampen.',
          });
        }

        // Stocks cannot drop by more than 1 in a short window, nor vanish from center stage
        if (b.stocks < a.stocks) {
          const disconnectedElim = b.stocks === 0 && b.x < -4000;
          if (!disconnectedElim && a.stocks - b.stocks > 1 && stepFrames < 95) {
            violations.push({
              code: 'INVALID_STOCK_DROP',
              severity: 'critical',
              message: 'Flere liv forsvant samtidig uten gyldig KO.',
            });
          }
          // Check if player was plausibly near a blast zone or launched fast (skip if player left -> x=-9999 handled cleanly)
          const blast = STAGES[next.mapId ?? 'battlefield'].blast;
          const wasNearEdge =
            a.x < blast.left + 440 ||
            a.x > blast.right - 440 ||
            a.y < blast.top + 380 ||
            a.y > blast.bottom - 380 ||
            Math.hypot(a.vx, a.vy) > 520;
          // A real KO starts near an edge, and we cannot have disconnected while snapshots keep arriving
          if (
            disconnectedElim &&
            i === next.me &&
            !wasNearEdge &&
            stepFrames < 60
          ) {
            violations.push({
              code: 'INVALID_STOCK_DROP',
              severity: 'critical',
              message: 'Verten slo deg ut selv om du var tilkoblet.',
            });
          }
          if (!wasNearEdge && !disconnectedElim && stepFrames < 25) {
            violations.push({
              code: 'INVALID_STOCK_DROP',
              severity: 'warn',
              message: 'Liv forsvant uten at spilleren var nær kanten.',
            });
          }
        }

        // Damage jump & illegal heal checks (when not respawning)
        const justRespawned = b.stocks < a.stocks || b.state === 'respawn';
        if (!justRespawned && b.stocks > 0 && a.stocks > 0) {
          const dmgDelta = b.damage - a.damage;
          // Max realistic burst even in 8-player chaos over stepFrames
          if (dmgDelta > 55 + stepFrames * 2.5) {
            violations.push({
              code: 'IMPOSSIBLE_DAMAGE',
              severity: 'critical',
              message: `Urealistisk skadehopp (+${Math.round(dmgDelta)}%).`,
            });
          }
          if (dmgDelta < -1.5) {
            const canHeal = HEAL_CAPABLE_FIGHTERS.has(b.fighterId);
            if (!canHeal || dmgDelta < -22) {
              violations.push({
                code: 'ILLEGAL_HEAL',
                severity: 'critical',
                message: `${FIGHTERS[b.fighterId].name} mistet ulovlig skadeprosent.`,
              });
            }
          }

          // Position teleport / speed-hack check (allow teleport recovery up to 280px + max launch speed 2600px/s)
          if (a.x > -4000 && b.x > -4000 && a.state !== 'respawn') {
            const moved = Math.hypot(b.x - a.x, b.y - a.y);
            const hasTeleport = Boolean(
              FIGHTERS[b.fighterId].moves.powerUp.teleportDist,
            );
            const maxAllowed = (hasTeleport ? 300 : 110) + stepFrames * 48;
            if (moved > maxAllowed) {
              violations.push({
                code: 'SPEED_OR_TELEPORT',
                severity: 'warn',
                message: 'Ulovlig forflytning eller teleportering oppdaget.',
              });
            }
          }
        }
      }
    }

    this.prev = next;

    if (violations.length === 0) return null;

    const critical = violations.find((v) => v.severity === 'critical');
    if (critical) {
      this.tainted = true;
      this.lastViolation = critical;
      return critical;
    }

    this.warnScore += violations.length;
    if (this.warnScore >= 3) {
      this.tainted = true;
      this.lastViolation = violations[0];
      return violations[0];
    }
    return null;
  }
}
